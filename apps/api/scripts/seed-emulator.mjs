// Cria contas e dados de exemplo nos EMULADORES do Firebase.
// Nunca roda contra produção: exige as variáveis dos emuladores.
//
//   npm run emulators          (em um terminal)
//   npm run seed -w @dyno-flow/api   (em outro)

import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore, Timestamp, FieldValue } from 'firebase-admin/firestore';

process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099';
process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080';
const projectId = 'demo-dyno-flow';

if (!projectId.startsWith('demo-')) {
  throw new Error('O seed só roda em projetos demo-* dos emuladores.');
}

initializeApp({ projectId });
const auth = getAuth();
const db = getFirestore();

// Senhas só para os emuladores locais.
const PASSWORD = 'dynoflow-local';
const people = [
  { email: 'admin@dynoflow.test', name: 'Admin Local', role: 'admin', status: 'liberado' },
  { email: 'operador@dynoflow.test', name: 'Operador Local', role: 'operador', status: 'liberado' },
  { email: 'cliente@dynoflow.test', name: 'Cliente Local', role: 'cliente', status: 'liberado', plate: 'ABC1D23' },
  { email: 'pendente@dynoflow.test', name: 'Pessoa Pendente', role: 'cliente', status: 'pendente', plate: 'XYZ4E56' },
];

async function upsertUser(person) {
  let uid;
  try {
    uid = (await auth.getUserByEmail(person.email)).uid;
  } catch {
    uid = (await auth.createUser({ email: person.email, password: PASSWORD, displayName: person.name })).uid;
  }
  await db.collection('users').doc(uid).set({
    uid,
    email: person.email,
    display_name: person.name,
    phone_number: '(11) 99999-0000',
    role: person.role,
    status: person.status,
    created_time: FieldValue.serverTimestamp(),
    ...(person.plate ? { vehicle_plate: person.plate } : {}),
  });
  return uid;
}

const uids = {};
for (const person of people) uids[person.role + person.status] = await upsertUser(person);

const inDays = (days, hour) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return Timestamp.fromDate(d);
};

const orders = [
  { id: 'ordem-1', nomeCliente: 'Cliente Local', modeloCarro: 'Hatch 1.0 turbo', placa: 'ABC1D23', tipoCombustivel: 'Gasolina', servicoExecutar: 'Teste de dinamômetro + acerto de mapa', status: 'pendente', when: inDays(1, 14) },
  { id: 'ordem-2', nomeCliente: 'Segundo Cliente', modeloCarro: 'Sedan 2.0 aspirado', placa: 'XYZ9K87', tipoCombustivel: 'Etanol', servicoExecutar: 'Medição de potência', status: 'pendente', when: inDays(2, 9) },
  { id: 'ordem-3', nomeCliente: 'Cliente Aprovado', modeloCarro: 'Pickup 2.8 diesel', placa: 'JKL2M34', tipoCombustivel: 'Diesel', servicoExecutar: 'Teste de dinamômetro', status: 'aprovado', when: inDays(-1, 11) },
];
for (const o of orders) {
  await db.collection('ordens_de_servico').doc(o.id).set({
    uid: uids.clienteliberado,
    nomeCliente: o.nomeCliente,
    modeloCarro: o.modeloCarro,
    placa: o.placa,
    tipoCombustivel: o.tipoCombustivel,
    servicoExecutar: o.servicoExecutar,
    status: o.status,
    dataAgendamento: o.when,
    criadoEm: FieldValue.serverTimestamp(),
    valorPecas: 0,
    valorMaoDeObra: 0,
  });
}

const budgets = [
  { id: 'orc-1', client: 'Cliente de exemplo', vehicle: 'Hatch 1.0 turbo', service: 'Remap stage 1', labor: '450', status: 'awaitingValues' },
  { id: 'orc-2', client: 'Segundo cliente', vehicle: 'Sedan 2.0 aspirado', service: 'Teste de dinamômetro + acerto', labor: '980', status: 'waitingClient' },
  { id: 'orc-3', client: 'Terceiro cliente', vehicle: 'Pickup 2.8 diesel', service: 'Diagnóstico completo', labor: '320', status: 'approved' },
];
for (const { id, ...data } of budgets) await db.collection('budgets').doc(id).set(data);

console.log('\nEmuladores preparados. Contas (senha: %s):', PASSWORD);
for (const p of people) console.log(`  ${p.role.padEnd(9)} ${p.status.padEnd(9)} ${p.email}`);
