import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, test } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';

const projectId = 'demo-dyno-flow-wolwik';
const orderId = 'order-under-test';
const operatorUid = 'approved-operator';
const orderData = {
  uid: 'customer-uid',
  nomeCliente: 'Cliente de teste',
  modeloCarro: 'Carro de teste',
  status: 'pendente',
  valorPecas: 0,
  valorMaoDeObra: 0,
  pecasUtilizadas: [],
};
const budgetUpdate = {
  pecasUtilizadas: [
    { descricao: 'Filtro', quantidade: 2, valorUnitario: 25.5 },
  ],
  valorPecas: 51,
  valorMaoDeObra: 100,
};

let testEnv;

before(async () => {
  const rules = await readFile(
    new URL('../firestore.rules', import.meta.url),
    'utf8',
  );
  testEnv = await initializeTestEnvironment({
    projectId,
    firestore: {
      host: '127.0.0.1',
      port: 8080,
      rules,
    },
  });
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

after(async () => {
  await testEnv?.cleanup();
});

async function seedProfile(uid, role, status = 'liberado') {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(doc(context.firestore(), 'users', uid), {
      uid,
      role,
      status,
    });
  });
}

async function seedOrder() {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    await setDoc(
      doc(context.firestore(), 'ordens_de_servico', orderId),
      orderData,
    );
  });
}

function orderRef(uid) {
  return doc(
    testEnv.authenticatedContext(uid).firestore(),
    'ordens_de_servico',
    orderId,
  );
}

test('operador aprovado consegue salvar os campos do orçamento', async () => {
  await seedProfile(operatorUid, 'operador');
  await seedOrder();

  await assertSucceeds(updateDoc(orderRef(operatorUid), budgetUpdate));

  await testEnv.withSecurityRulesDisabled(async (context) => {
    const savedOrder = await getDoc(
      doc(context.firestore(), 'ordens_de_servico', orderId),
    );
    assert.deepEqual(
      savedOrder.data().pecasUtilizadas,
      budgetUpdate.pecasUtilizadas,
    );
    assert.equal(savedOrder.data().valorPecas, budgetUpdate.valorPecas);
    assert.equal(savedOrder.data().valorMaoDeObra, budgetUpdate.valorMaoDeObra);
  });
});

test('administrador aprovado também consegue salvar o orçamento', async () => {
  await seedProfile('approved-admin', 'admin');
  await seedOrder();

  await assertSucceeds(updateDoc(orderRef('approved-admin'), budgetUpdate));
});

test('cliente aprovado não consegue alterar o orçamento', async () => {
  await seedProfile('approved-client', 'cliente');
  await seedOrder();

  await assertFails(updateDoc(orderRef('approved-client'), budgetUpdate));
});

test('usuário sem perfil autorizado não consegue alterar o orçamento', async () => {
  await seedOrder();
  const unauthorizedDb = testEnv
    .authenticatedContext('unregistered-user')
    .firestore();

  await assertFails(
    updateDoc(
      doc(unauthorizedDb, 'ordens_de_servico', orderId),
      budgetUpdate,
    ),
  );
  await assertFails(
    updateDoc(
      doc(
        testEnv.unauthenticatedContext().firestore(),
        'ordens_de_servico',
        orderId,
      ),
      budgetUpdate,
    ),
  );
});

test(
  'operador pendente não consegue salvar nem liberar o próprio perfil',
  async () => {
    await seedProfile('pending-operator', 'operador', 'pendente');
    await seedOrder();
    const db = testEnv.authenticatedContext('pending-operator').firestore();

    await assertFails(
      updateDoc(doc(db, 'ordens_de_servico', orderId), budgetUpdate),
    );
    await assertFails(
      updateDoc(doc(db, 'users', 'pending-operator'), { status: 'liberado' }),
    );
  },
);

test(
  'cliente pendente não consegue alterar o próprio status ou papel',
  async () => {
    await seedProfile('pending-client', 'cliente', 'pendente');
    const db = testEnv.authenticatedContext('pending-client').firestore();
    const profileRef = doc(db, 'users', 'pending-client');

    await assertFails(updateDoc(profileRef, { role: 'operador' }));
    await assertFails(updateDoc(profileRef, { status: 'liberado' }));
    await assertFails(
      updateDoc(profileRef, {
        role: 'operador',
        status: 'liberado',
      }),
    );
  },
);

test(
  'operador não consegue alterar status, UID ou dados do cliente ao salvar',
  async () => {
    await seedProfile(operatorUid, 'operador');
    await seedOrder();

    for (const [field, value] of [
      ['status', 'aprovado'],
      ['uid', 'different-customer'],
      ['nomeCliente', 'Outro cliente'],
    ]) {
      await assertFails(
        updateDoc(orderRef(operatorUid), {
          ...budgetUpdate,
          [field]: value,
        }),
      );
    }
  },
);

test('a regra não concede criação ou exclusão de ordens ao operador', async () => {
  await seedProfile(operatorUid, 'operador');
  const db = testEnv.authenticatedContext(operatorUid).firestore();

  await assertFails(
    setDoc(doc(db, 'ordens_de_servico', 'new-order'), orderData),
  );

  await seedOrder();
  await assertFails(
    deleteDoc(doc(db, 'ordens_de_servico', orderId)),
  );
});
