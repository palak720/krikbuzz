// Runs against a running server: BASE_URL=https://... npm run test:contract
import test from 'node:test';
import assert from 'node:assert/strict';

const BASE = (process.env.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const match = '/api/matches/demo';

async function call(path, body, token) {
  const res = await fetch(BASE + path, {
    method: body ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

const user = { name: 'Contract Test', email: `test-${Date.now()}@example.com`, password: 'secret123' };
let token;

test('health', async () => assert.deepEqual((await call('/api/health')).body, { status: 'ok' }));

test('signup gives a fan token, even if admin is requested', async () => {
  const res = await call('/api/auth/signup', { ...user, role: 'admin' });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.role, 'fan');
  token = res.body.token;
});

test('login works, wrong password is rejected', async () => {
  assert.ok((await call('/api/auth/login', user)).body.token);
  assert.equal((await call('/api/auth/login', { ...user, password: 'wrong123' })).status, 401);
});

test('balls after seq come in order', async () => {
  const { lastSeq } = (await call('/api/matches')).body.matches[0];
  const since = Math.max(0, lastSeq - 10);
  const seqs = (await call(`${match}/balls?since=${since}`)).body.balls.map((b) => b.seq);
  assert.ok(seqs.length > 0);
  seqs.forEach((seq, i) => assert.equal(seq, since + 1 + i));
});

test('websocket replays missed balls in order', { timeout: 15000 }, async () => {
  const { lastSeq } = (await call('/api/matches')).body.matches[0];
  const since = Math.max(0, lastSeq - 5);
  const ws = new WebSocket(`${BASE.replace(/^http/, 'ws')}/ws?matchId=demo&since=${since}`);
  const seqs = await new Promise((resolve, reject) => {
    const got = [];
    ws.onerror = () => reject(new Error('socket failed'));
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.type === 'ball' && got.push(m.seq) === 7) resolve(got);
    };
  });
  ws.close();
  seqs.forEach((seq, i) => assert.equal(seq, since + 1 + i));
});

test('one prediction per over', async (t) => {
  const { open } = (await call('/api/matches')).body.matches[0];
  if (!open) return t.skip('no over open right now');
  const body = { innings: open.innings, over: open.over, bucket: '6-10' };
  assert.equal((await call(`${match}/predictions`, body)).status, 401);
  assert.equal((await call(`${match}/predictions`, body, token)).status, 201);
  assert.equal((await call(`${match}/predictions`, body, token)).status, 409);
});

test('fan cannot simulate', async () =>
  assert.equal((await call(`${match}/simulate`, {}, token)).status, 403));

test('leaderboard is public', async () =>
  assert.ok(Array.isArray((await call(`${match}/leaderboard`)).body.leaderboard)));

test('ask answers from data and refuses the rest', async () => {
  assert.match((await call(`${match}/ask`, { question: 'What is the score?' }, token)).body.answer, /\d+\/\d+/);
  assert.match((await call(`${match}/ask`, { question: 'Who will win?' }, token)).body.answer, /can't answer/);
});

test('chat blocks abuse and limits to 5 per 10 seconds', async () => {
  assert.equal((await call(`${match}/chat`, { text: 'you idiot' }, token)).status, 422);
  const codes = [];
  for (let i = 0; i < 5; i++) codes.push((await call(`${match}/chat`, { text: 'idiot' }, token)).status);
  assert.deepEqual(codes, [422, 422, 422, 422, 429]); // blocked words, so nothing is posted
});