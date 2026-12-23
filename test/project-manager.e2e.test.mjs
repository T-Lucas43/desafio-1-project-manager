import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import test from 'node:test';

const api = new URL(process.env.API_BASE_URL ?? 'http://127.0.0.1:3000');
const missingId = '000000000000000000000000';

async function request(method, path, input) {
  const response = await fetch(new URL(path, api), {
    method,
    headers: input === undefined ? undefined : { 'content-type': 'application/json' },
    body: input === undefined ? undefined : JSON.stringify(input),
    signal: AbortSignal.timeout(8000),
  });
  const text = await response.text();
  return { status: response.status, data: text ? JSON.parse(text) : null };
}

async function expectStatus(method, path, expected, input) {
  const { status, data } = await request(method, path, input);
  assert.equal(status, expected, method + ' ' + path + ' respondeu ' + JSON.stringify(data));
  return data;
}

function uniqueEmail() {
  return randomUUID() + '@example.com';
}

function registerUser(name, photoUrl) {
  return expectStatus('POST', '/users', 201, { name, email: uniqueEmail(), photoUrl });
}

async function createTask(t, input) {
  const task = await expectStatus('POST', '/tasks', 201, input);
  t.after(async () => {
    const { status } = await request('DELETE', '/tasks/' + task.id);
    assert.ok(status === 204 || status === 404, 'Não foi possível remover a tarefa de teste');
  });
  return task;
}

test('GET /health responde quando a API está conectada ao MongoDB', async () => {
  assert.deepEqual(await expectStatus('GET', '/health', 200), { status: 'ok' });
});

test('cadastra, lista, consulta e atualiza usuários e impede e-mails duplicados', async () => {
  const email = uniqueEmail();
  const input = { name: ' Ana Silva ', email: ' ' + email.toUpperCase() + ' ' };
  const attempts = await Promise.all([
    request('POST', '/users', input),
    request('POST', '/users', input),
  ]);
  assert.deepEqual(attempts.map(({ status }) => status).sort(), [201, 409]);
  const user = attempts.find(({ status }) => status === 201).data;
  const path = '/users/' + user.id;

  assert.equal(user.name, 'Ana Silva');
  assert.equal(user.email, email);
  assert.equal(user.photoUrl, null);
  assert.ok((await expectStatus('GET', '/users', 200)).some(({ id }) => id === user.id));
  assert.deepEqual(await expectStatus('GET', path, 200), user);
  await expectStatus('POST', '/users', 400, { name: 'Ana', email: 'inválido' });
  await expectStatus('GET', '/users/id-invalido', 400);
  await expectStatus('GET', '/users/' + missingId, 404);
  await expectStatus('PATCH', path, 400, {});

  const photoUrl = 'https://example.com/ana.jpg';
  const updated = await expectStatus('PATCH', path, 200, { name: 'Ana Souza', photoUrl });
  assert.equal(updated.name, 'Ana Souza');
  assert.equal(updated.email, email);
  assert.equal(updated.photoUrl, photoUrl);
  assert.equal(updated.createdAt, user.createdAt);
});

test('cria, consulta, move e exclui um cartão com participantes cadastrados', async (t) => {
  const creator = await registerUser('Ana');
  const participant = await registerUser('Bruno', 'https://example.com/bruno.jpg');
  const input = { title: 'Preparar a entrega', description: 'Revisar o quadro', creatorId: creator.id };

  await expectStatus('POST', '/tasks', 400, { ...input, creatorId: undefined });
  await expectStatus('POST', '/tasks', 404, { ...input, creatorId: missingId });
  const task = await createTask(t, input);
  const path = '/tasks/' + task.id;
  assert.equal(task.status, 'To Do');
  assert.equal(task.priority, 'medium');
  assert.equal(task.progress, 0);
  assert.equal(task.startDate, null);
  assert.equal(task.endDate, null);
  assert.deepEqual(task.creator, { id: creator.id, name: creator.name, photoUrl: null });
  assert.deepEqual(task.participants, []);
  assert.ok((await expectStatus('GET', '/tasks', 200)).some(({ id }) => id === task.id));
  assert.deepEqual(await expectStatus('GET', path, 200), task);

  const current = await expectStatus('PATCH', path, 200, {
    status: 'In Progress',
    priority: 'high',
    progress: 45.5,
    participantIds: [participant.id],
    startDate: '2027-01-10T09:00:00-03:00',
    endDate: '2027-01-11',
  });
  assert.equal(current.status, 'In Progress');
  assert.equal(current.priority, 'high');
  assert.equal(current.progress, 45.5);
  assert.equal(current.startDate, '2027-01-10T12:00:00.000Z');
  assert.equal(current.endDate, '2027-01-11T00:00:00.000Z');
  assert.deepEqual(current.participants, [
    { id: participant.id, name: participant.name, photoUrl: participant.photoUrl },
  ]);

  await expectStatus('PATCH', path, 400, { status: 'Blocked' });
  await expectStatus('PATCH', path, 400, { progress: -1 });
  await expectStatus('PATCH', path, 400, { progress: 101 });
  await expectStatus('PATCH', path, 400, { participantIds: [participant.id, participant.id] });
  await expectStatus('PATCH', path, 404, { participantIds: [missingId] });
  await expectStatus('PATCH', path, 400, { creatorId: participant.id });
  await expectStatus('PATCH', path, 400, { endDate: '2027-01-09' });
  assert.deepEqual(await expectStatus('GET', path, 200), current);

  const done = await expectStatus('PATCH', path, 200, {
    status: 'Done',
    progress: 100,
    participantIds: [],
  });
  assert.equal(done.status, 'Done');
  assert.equal(done.progress, 100);
  assert.deepEqual(done.participants, []);
  assert.equal(done.createdAt, task.createdAt);
  assert.equal(await expectStatus('DELETE', path, 204), null);
  await expectStatus('GET', path, 404);
});

test('edições simultâneas não persistem uma data de término anterior à de início', async (t) => {
  const creator = await registerUser('Ana');
  const task = await createTask(t, {
    title: 'Revisar cronograma',
    description: 'Verificar o intervalo de execução',
    creatorId: creator.id,
  });
  const path = '/tasks/' + task.id;
  const attempts = await Promise.all([
    request('PATCH', path, { startDate: '2027-01-12' }),
    request('PATCH', path, { endDate: '2027-01-11' }),
  ]);

  assert.equal(attempts.filter(({ status }) => status === 200).length, 1);
  assert.ok(attempts.some(({ status }) => status === 400 || status === 409));
  const saved = await expectStatus('GET', path, 200);
  assert.ok(saved.startDate === null || saved.endDate === null);
});
