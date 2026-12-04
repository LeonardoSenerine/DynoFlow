import { readFile } from 'node:fs/promises';
import {
  initializeTestEnvironment,
} from '@firebase/rules-unit-testing';
import { doc, setDoc } from 'firebase/firestore';

const projectId = 'demo-dyno-flow-wolwik';
const email = 'operator.test@dyno-flow.invalid';
const password = 'TesteLocal2026!';
const authUrl =
  'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts';

async function requestAuth(path, body) {
  const response = await fetch(
    `${authUrl}:${path}?key=demo-api-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  );
  const result = await response.json();
  return { response, result };
}

async function getOperatorUid() {
  const signup = await requestAuth('signUp', {
    email,
    password,
    returnSecureToken: true,
  });

  if (signup.response.ok) return signup.result.localId;

  if (signup.result.error?.message !== 'EMAIL_EXISTS') {
    throw new Error(
      `Could not create the emulator account: ${
        signup.result.error?.message ?? signup.response.status
      }`,
    );
  }

  const signin = await requestAuth('signInWithPassword', {
    email,
    password,
    returnSecureToken: true,
  });
  if (!signin.response.ok) {
    throw new Error(
      `Could not sign in to the emulator account: ${
        signin.result.error?.message ?? signin.response.status
      }`,
    );
  }
  return signin.result.localId;
}

const rules = await readFile(new URL('../firestore.rules', import.meta.url), 'utf8');
const uid = await getOperatorUid();
const testEnv = await initializeTestEnvironment({
  projectId,
  firestore: {
    host: '127.0.0.1',
    port: 8080,
    rules,
  },
});

try {
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, 'users', uid), {
      uid,
      email,
      role: 'operador',
      status: 'liberado',
    });
    await setDoc(doc(db, 'ordens_de_servico', 'ui-budget-test'), {
      uid: 'customer-ui-test',
      nomeCliente: 'Cliente de teste',
      modeloCarro: 'Veículo de teste',
      status: 'pendente',
      valorPecas: 0,
      valorMaoDeObra: 0,
      pecasUtilizadas: [],
    });
  });
} finally {
  await testEnv.cleanup();
}

console.log(`Test operator: ${email}`);
console.log(`Test password: ${password}`);
console.log('Order ID: ui-budget-test');
