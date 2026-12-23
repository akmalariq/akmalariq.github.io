import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { TOPICS, newGame, act, view } from './public/engine.js';

test('every topic has 16 different words', () => {
  for (const t of TOPICS) assert.equal(new Set(t.words).size, 16, t.name);
});

function table(n) {
  const g = newGame('p1');
  for (let i = 1; i <= n; i++) act(g, 'p' + i, { type: 'add', name: 'P' + i });
  return g;
}
const owner = (g, id) => g.players.find(p => p.id === id).client;
function toVote(g) {
  act(g, 'p1', { type: 'start' });
  for (const id of g.r.order) act(g, owner(g, id), { type: 'seen', id });
  for (const id of g.r.order) act(g, owner(g, id), { type: 'clue', id, word: 'x' });
  act(g, 'p1', { type: 'vote-open' });
}
const voteAll = (g, target) => { for (const id of g.r.order) act(g, owner(g, id), { type: 'vote', id, for: id === target ? g.r.order.find(x => x !== id) : target }); };

test('scoring: escaped, stolen, caught', () => {
  let g = table(4); toVote(g);
  voteAll(g, g.r.order.find(i => i !== g.r.cham));
  assert.equal(g.r.outcome, 'escaped');
  assert.deepEqual(g.players.map(p => p.score), g.players.map(p => p.id === g.r.cham ? 2 : 0));

  g = table(4); toVote(g); voteAll(g, g.r.cham);
  assert.equal(g.phase, 'guess');
  act(g, owner(g, g.r.cham), { type: 'guess', word: g.r.secret });
  assert.deepEqual(g.players.map(p => p.score), g.players.map(p => p.id === g.r.cham ? 1 : 0));

  g = table(3); toVote(g); voteAll(g, g.r.cham);
  const c = owner(g, g.r.cham), wrong = [...Array(16).keys()].filter(i => i !== g.r.secret);
  act(g, c, { type: 'guess', word: wrong[0] });
  assert.equal(g.phase, 'guess', 'three players: a second guess');
  act(g, c, { type: 'guess', word: wrong[1] });
  assert.deepEqual(g.players.map(p => p.score), g.players.map(p => p.id === g.r.cham ? 0 : 2));
});

test('a tie goes to the dealer, and the game ends at five points', () => {
  const g = table(4); toVote(g);
  const [a, b, c, d] = g.r.order;
  for (const [id, f] of [[a, b], [b, a], [c, a], [d, b]]) act(g, owner(g, id), { type: 'vote', id, for: f });
  assert.equal(g.phase, 'tie');
  assert.throws(() => act(g, owner(g, b), { type: 'tie', for: a }));
  act(g, owner(g, a), { type: 'tie', for: b });
  const h = table(5);
  for (let i = 0; i < 30 && h.phase !== 'over'; i++) {
    toVote(h); voteAll(h, h.r.order.find(x => x !== h.r.cham));
  }
  assert.equal(h.phase, 'over');
  assert.ok(Math.max(...h.players.map(p => p.score)) >= 5);
});

test('no phone is told another phone’s secret', () => {
  const g = table(4); act(g, 'p1', { type: 'start' });
  const v = view(g, owner(g, g.r.cham));
  assert.deepEqual(v.r.cards, { [g.r.cham]: { cham: true } });
  assert.equal(v.r.secret, undefined); assert.equal(v.r.cham, undefined);
  assert.deepEqual(view(g, 'stranger').r.cards, {});
  assert.ok(!/p[1-4]"/.test(JSON.stringify(v)), 'no phone tokens');
});

test('rooms over http', async t => {
  const port = 3999, s = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: port } });
  t.after(() => s.kill());
  await new Promise(r => s.stdout.once('data', r));
  const post = async (path, d) => { const r = await fetch(`http://127.0.0.1:${port}/api/${path}`, { method: 'POST', body: JSON.stringify(d) }); return { status: r.status, ...await r.json() }; };
  const A = 'a'.repeat(32), B = 'b'.repeat(32);
  const room = await post('create', { token: A, name: 'Ana' });
  const waiting = post('poll', { token: A, code: room.code, rev: room.rev });
  await post('act', { token: B, code: room.code, action: { type: 'add', name: 'Budi' } });
  assert.equal((await waiting).players.length, 2, 'the waiting phone hears about the new player');
  await post('act', { token: B, code: room.code, action: { type: 'add', name: 'Citra' } });
  assert.equal((await post('act', { token: B, code: room.code, action: { type: 'start' } })).status, 409, 'only the host starts');
  assert.equal((await post('act', { token: A, code: room.code, action: { type: 'start' } })).phase, 'reveal');
  assert.equal(Object.keys((await post('poll', { token: B, code: room.code, rev: 0 })).r.cards).length, 2, 'two players share phone B');
  assert.equal((await post('poll', { token: A, code: 'ZZZZ' })).status, 404);
});
