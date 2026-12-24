import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { refuse, says, tidy, nickname } from './chat.js';
import { TOPICS, PAIRS, CATS, MAX, newGame, resume, act, view, leave, expire, present } from './public/engine.js';
import { FACTS } from './public/facts.js';

test('every topic has 16 different words, and every category has enough to choose from', () => {
  for (const t of TOPICS) assert.equal(new Set(t.words.map(w => w.toLowerCase())).size, 16, t.name);
  assert.equal(new Set(TOPICS.map(t => t.name)).size, TOPICS.length, 'no two topics share a name');
  for (const p of PAIRS) assert.ok(p.words.length === 2 && p.words[0] !== p.words[1] && Object.hasOwn(CATS, p.cat), p.words.join());
  for (const cat of Object.keys(CATS)) assert.ok(TOPICS.filter(t => t.cat === cat).length >= 3 && PAIRS.some(p => p.cat === cat), cat);
  assert.ok(TOPICS.every(t => Object.hasOwn(CATS, t.cat)));
});

test('there is something to know after every round', () => {
  const all = Object.values(FACTS).flatMap(t => Object.values(t));
  assert.equal(new Set(all).size, all.length, 'nothing twice');
  for (const f of all) assert.ok(f.length <= 170 && /[.?!"”]$/.test(f), f);
  for (const t of TOPICS) {
    const words = Object.keys(FACTS[t.name] || {});
    assert.ok(words.length >= 3, t.name);
    for (const w of words) assert.ok(w === '*' || t.words.includes(w), `${t.name}: ${w}`);
  }
  for (const p of PAIRS) assert.ok(p.words.some(w => Object.values(FACTS).some(t => t[w])), p.words.join());
});

// Each player on their own phone, with topics drawn at random unless a test wants the vote.
function table(n, choose = 'random') {
  const g = newGame('p1');
  for (let i = 1; i <= n; i++) act(g, 'p' + i, { type: 'add', name: 'P' + i });
  act(g, 'p1', { type: 'choose', by: choose });
  return g;
}
const owner = (g, id) => g.players.find(p => p.id === id).client;
const turnOf = g => view(g, 'nobody').r.turn;
const lookAll = g => { for (const id of g.r.order) act(g, owner(g, id), { type: 'seen', id }); };
const clueAll = g => { while (g.phase === 'clues') act(g, owner(g, turnOf(g)), { type: 'clue', id: turnOf(g), word: 'x' }); };
function toVote(g) {
  act(g, 'p1', { type: 'start' });
  lookAll(g); clueAll(g);
  act(g, 'p1', { type: 'vote-open' });
}
const voteAll = (g, target) => { for (const id of g.r.order) act(g, owner(g, id), { type: 'vote', id, for: id === target ? g.r.order.find(x => x !== id) : target }); };

test('scoring: escaped, stolen, caught', () => {
  let g = table(4); toVote(g);
  voteAll(g, g.r.order.find(i => i !== g.r.imp));
  assert.equal(g.r.outcome, 'escaped');
  assert.deepEqual(g.players.map(p => p.score), g.players.map(p => p.id === g.r.imp ? 2 : 0));

  // A caught intel has to name the word of every lap.
  g = table(4); toVote(g); voteAll(g, g.r.imp);
  assert.equal(g.phase, 'guess');
  const say = word => act(g, owner(g, g.r.imp), { type: 'guess', word });
  say(g.r.secrets[0]);
  assert.equal(g.phase, 'guess', 'one down, one to go');
  assert.deepEqual(view(g, 'p1').r.named, [g.r.secrets[0]]);
  assert.throws(() => say(g.r.secrets[0]), /kata lain/, 'not the same word twice');
  say(g.r.secrets[1]);
  assert.equal(g.r.outcome, 'stolen');
  assert.deepEqual(g.players.map(p => p.score), g.players.map(p => p.id === g.r.imp ? 1 : 0));

  // The right words in the wrong order don't count.
  g = table(4); toVote(g); voteAll(g, g.r.imp);
  say(g.r.secrets[1]);
  assert.equal(g.r.outcome, 'caught');
  assert.deepEqual(g.players.map(p => p.score), g.players.map(p => p.id === g.r.imp ? 0 : 2));

  // With three players there are few clues to go on, so one mistake is allowed over the whole round.
  g = table(3); toVote(g); voteAll(g, g.r.imp);
  const wrong = () => [...Array(16).keys()].find(i => !g.r.secrets.includes(i) && !g.r.guesses.includes(i));
  say(wrong());
  assert.equal(g.phase, 'guess');
  say(g.r.secrets[0]);
  assert.equal(g.phase, 'guess');
  say(wrong());
  assert.deepEqual(g.players.map(p => p.score), g.players.map(p => p.id === g.r.imp ? 0 : 2));
});

test('every lap of clues has its own word, and starts with someone else', () => {
  for (const laps of [1, 2, 3]) {
    const g = table(5);
    assert.throws(() => act(g, 'p2', { type: 'laps', n: laps }), /host/);
    act(g, 'p1', { type: 'laps', n: laps });
    act(g, 'p1', { type: 'start' });
    assert.equal(new Set(g.r.secrets).size, laps, 'all different');
    for (const id of g.r.order) assert.deepEqual(view(g, owner(g, id)).r.cards[id], id === g.r.imp ? { imp: true } : { secrets: g.r.secrets });
    lookAll(g);
    const first = [];
    for (let i = 0; g.phase === 'clues'; i++) {
      const v = view(g, 'p1').r;
      assert.equal(v.lap, Math.floor(i / 5) + 1);
      if (i % 5 === 0) first.push(v.turn);
      assert.throws(() => act(g, owner(g, g.r.order.find(id => id !== v.turn)), { type: 'clue', id: g.r.order.find(id => id !== v.turn), word: 'x' }), /giliran/);
      act(g, owner(g, v.turn), { type: 'clue', id: v.turn, word: 'x' });
    }
    assert.equal(g.r.clues.length, 5 * laps);
    for (const id of g.r.order) assert.equal(g.r.clues.filter(c => c.id === id).length, laps, 'everyone gets one a lap');
    assert.deepEqual(first, g.r.order.slice(0, laps));
  }
  const g = table(3);
  for (const n of [0, 4, '2', null]) { act(g, 'p1', { type: 'laps', n }); assert.equal(g.laps, 2); }
});

test('the host can ask for one more lap, up to three', () => {
  let g = table(4); act(g, 'p1', { type: 'start' }); lookAll(g);
  assert.throws(() => act(g, 'p1', { type: 'more' }), /lanjut/, 'not in the middle of one');
  clueAll(g);
  assert.throws(() => act(g, 'p2', { type: 'more' }), /host/);
  const had = [...g.r.secrets];
  act(g, 'p1', { type: 'more' });
  assert.equal(g.phase, 'reveal', 'there is a new word to look at');
  assert.equal(g.r.secrets.length, 3); assert.deepEqual(g.r.secrets.slice(0, 2), had); assert.equal(new Set(g.r.secrets).size, 3);
  lookAll(g);
  assert.equal(view(g, 'p1').r.lap, 3);
  clueAll(g);
  assert.equal(g.phase, 'discuss'); assert.equal(g.r.clues.length, 12);
  assert.throws(() => act(g, 'p1', { type: 'more' }), /cukup/);

  // When nobody knows who the intel is, the words stay the same and the clues carry straight on.
  g = table(4); act(g, 'p1', { type: 'mode', mode: 'blind' }); act(g, 'p1', { type: 'laps', n: 1 }); act(g, 'p1', { type: 'start' }); lookAll(g); clueAll(g);
  const card = view(g, 'p2').r.cards;
  act(g, 'p1', { type: 'more' });
  assert.equal(g.phase, 'clues'); assert.deepEqual(view(g, 'p2').r.cards, card);
  clueAll(g);
  assert.equal(g.r.clues.length, 8);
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
    toVote(h); voteAll(h, h.r.order.find(x => x !== h.r.imp));
  }
  assert.equal(h.phase, 'over');
  assert.ok(Math.max(...h.players.map(p => p.score)) >= 5);
});

test('no phone is told another phone’s secret', () => {
  const g = table(4); act(g, 'p1', { type: 'start' });
  const v = view(g, owner(g, g.r.imp));
  assert.deepEqual(v.r.cards, { [g.r.imp]: { imp: true } });
  assert.equal(v.r.secret, undefined); assert.equal(v.r.imp, undefined);
  assert.equal(v.r.secrets, undefined); assert.equal(v.r.answers, undefined); assert.deepEqual(v.r.named, []);
  assert.deepEqual(view(g, 'stranger').r.cards, {});
  assert.ok(!/p[1-4]"/.test(JSON.stringify(v)), 'no phone tokens');
});

test('rooms over http', async t => {
  const port = 3999, s = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: port } });
  t.after(() => s.kill());
  await new Promise(r => s.stdout.once('data', r));
  const post = async (path, d) => { const r = await fetch(`http://127.0.0.1:${port}/api/${path}`, { method: 'POST', body: JSON.stringify(d) }); return { status: r.status, ...await r.json() }; };
  const A = 'a'.repeat(32), B = 'b'.repeat(32);
  const file = async path => { const r = await fetch(`http://127.0.0.1:${port}${path}`); await r.arrayBuffer(); return [r.status, r.headers.get('content-type')]; };
  assert.deepEqual(await file('/'), [200, 'text/html; charset=utf-8']);
  assert.deepEqual(await file('/art.js'), [200, 'text/javascript; charset=utf-8']);
  assert.deepEqual(await file('/fonts/lettering.woff2'), [200, 'font/woff2']);
  assert.deepEqual(await file('/share.jpg'), [200, 'image/jpeg']);
  for (const path of ['/server.js', '/blocklist.txt', '/../server.js', '/%2e%2e/server.js', '/fonts/', '/fonts']) assert.equal((await file(path))[0], 404, path);

  const room = await post('create', { token: A, name: 'Ana' });
  const waiting = post('poll', { token: A, code: room.code, rev: room.rev });
  await post('act', { token: B, code: room.code, action: { type: 'add', name: 'Budi' } });
  assert.equal((await waiting).players.length, 2, 'the waiting phone hears about the new player');
  await post('act', { token: B, code: room.code, action: { type: 'add', name: 'Citra' } });
  assert.equal((await post('act', { token: B, code: room.code, action: { type: 'start' } })).status, 409, 'only the host starts');
  assert.equal((await post('act', { token: A, code: room.code, action: { type: 'start' } })).phase, 'pick');
  assert.equal((await post('act', { token: B, code: room.code, action: { type: 'pick', n: 1 } })).phase, 'pick', 'phone B votes for both its players');
  assert.equal((await post('act', { token: A, code: room.code, action: { type: 'pick', n: 1 } })).phase, 'reveal');
  assert.equal(Object.keys((await post('poll', { token: B, code: room.code, rev: 0 })).r.cards).length, 2, 'two players share phone B');
  assert.equal((await post('poll', { token: A, code: 'ZZZZ' })).status, 404);
});

test('rounds draw only from the chosen categories', () => {
  const g = table(3), drawn = new Set();
  assert.throws(() => act(g, 'p2', { type: 'cat', cat: 'horor' }), /host/);
  act(g, 'p1', { type: 'cat', cat: 'horor' }); act(g, 'p1', { type: 'cat', cat: 'jajan' });
  act(g, 'p1', { type: 'cat', cat: 'toString' }); act(g, 'p1', { type: 'cat', cat: 'nope' });
  assert.deepEqual(g.cats, ['horor', 'jajan']);
  const pool = TOPICS.filter(t => ['horor', 'jajan'].includes(t.cat));
  for (let i = 0; i < pool.length; i++) { act(g, 'p1', { type: 'start' }); drawn.add(g.r.topic); act(g, 'p1', { type: 'lobby' }); }
  assert.deepEqual([...drawn].map(i => TOPICS[i].name).sort(), pool.map(t => t.name).sort(), 'each once before any repeats');
  act(g, 'p1', { type: 'cat', cat: 'all' });
  assert.deepEqual(g.cats, []);
});

test('the table votes for a topic', () => {
  let g = table(4, 'vote');
  act(g, 'p1', { type: 'start' });
  assert.equal(g.phase, 'pick');
  assert.equal(g.pick.options.length, 3);
  assert.equal(new Set(g.pick.options.map(o => TOPICS[o].cat)).size, 3, 'from three different categories');
  assert.equal(view(g, 'p2').pick.options[0].cat, CATS[TOPICS[g.pick.options[0]].cat]);
  for (const n of [3, -1, 1.5, '1', 'length', undefined]) assert.throws(() => act(g, 'p1', { type: 'pick', n }), /topik/, String(n));
  assert.throws(() => act(g, 'stranger', { type: 'pick', n: 0 }));
  assert.throws(() => act(g, 'p2', { type: 'pick-close' }), /host/);
  const want = g.pick.options[2];
  for (const [p, n] of [['p1', 0], ['p1', 2], ['p2', 2], ['p3', 1]]) act(g, p, { type: 'pick', n });
  assert.equal(g.phase, 'pick', 'one vote still to come');
  act(g, 'p4', { type: 'pick', n: 0 });
  assert.equal(g.phase, 'reveal');
  assert.equal(g.r.topic, want, 'most votes wins, and a changed mind counts once');

  // A tie is settled between the tied topics. No votes at all: any of the three.
  const seen = new Set();
  for (let i = 0; i < 60; i++) {
    g = table(4, 'vote'); act(g, 'p1', { type: 'start' });
    const options = g.pick.options;
    act(g, 'p1', { type: 'pick', n: 0 }); act(g, 'p2', { type: 'pick', n: 1 }); act(g, 'p1', { type: 'pick-close' });
    seen.add(options.indexOf(g.r.topic));
  }
  assert.deepEqual([...seen].sort(), [0, 1]);
  g = table(3, 'vote'); act(g, 'p1', { type: 'start' }); act(g, 'p1', { type: 'pick-close' });
  assert.equal(g.phase, 'reveal');

  // On one phone a single tap decides. When nobody knows who the intel is, only categories are offered.
  g = newGame('local');
  for (const name of ['Ana', 'Budi', 'Citra']) act(g, 'local', { type: 'add', name });
  act(g, 'local', { type: 'mode', mode: 'blind' }); act(g, 'local', { type: 'start' });
  assert.ok(view(g, 'local').pick.options.every(o => Object.values(CATS).includes(o.name) && !o.cat));
  const cat = g.pick.options[1];
  act(g, 'local', { type: 'pick', n: 1 });
  assert.equal(PAIRS[g.r.topic].cat, cat);
  act(g, 'local', { type: 'lobby' }); act(g, 'local', { type: 'cat', cat: 'horor' }); act(g, 'local', { type: 'start' });
  assert.equal(g.phase, 'reveal', 'nothing to vote on with a single category');

  // Someone leaving mid-vote never leaves it stuck.
  g = table(4, 'vote'); act(g, 'p1', { type: 'start' });
  for (const p of ['p1', 'p2', 'p3']) act(g, p, { type: 'pick', n: 0 });
  leave(g, 4);
  assert.equal(g.phase, 'reveal');
});

test('topics nobody likes are redrawn: by the host at once, by the others together', () => {
  let g = table(5, 'vote'); act(g, 'p1', { type: 'start' });
  const names = () => g.pick.options.join(), first = [...g.pick.options];
  act(g, 'p2', { type: 'pick', n: 1 });
  act(g, 'p1', { type: 'redraw' });
  assert.equal(g.phase, 'pick');
  assert.ok(g.pick.options.every(o => !first.includes(o)), 'three others');
  assert.equal(new Set(g.pick.options.map(o => TOPICS[o].cat)).size, 3);
  assert.deepEqual(g.pick.votes, {}, 'everyone votes again');

  // Two of five is not enough, three is. A changed mind counts once.
  let was = names();
  act(g, 'p2', { type: 'redraw' }); act(g, 'p3', { type: 'redraw' }); act(g, 'p3', { type: 'redraw' });
  assert.equal(names(), was);
  act(g, 'p3', { type: 'pick', n: 0 }); act(g, 'p4', { type: 'redraw' });
  assert.equal(names(), was);
  act(g, 'p5', { type: 'redraw' });
  assert.notEqual(names(), was);
  assert.throws(() => act(g, 'stranger', { type: 'redraw' }));

  // If fewer want others, the votes for a topic decide.
  const want = g.pick.options[2];
  act(g, 'p2', { type: 'redraw' }); act(g, 'p3', { type: 'redraw' });
  for (const p of ['p1', 'p4', 'p5']) act(g, p, { type: 'pick', n: 2 });
  assert.equal(g.r.topic, want);

  // A small category keeps going round, starting with what wasn't on the table.
  g = table(3, 'vote'); act(g, 'p1', { type: 'cat', cat: 'sejarah' }); act(g, 'p1', { type: 'start' });
  const all = [...TOPICS.keys()].filter(i => TOPICS[i].cat === 'sejarah');
  for (let i = 0; i < 6; i++) {
    const missing = all.filter(t => !g.pick.options.includes(t));
    assert.ok(view(g, 'p2').pick.more);
    act(g, 'p1', { type: 'redraw' });
    assert.equal(g.pick.options.length, 3); assert.equal(new Set(g.pick.options).size, 3);
    assert.ok(missing.every(t => g.pick.options.includes(t)), 'the one left out comes up');
  }
  // With only three left there is nothing to redraw.
  g.used.push(g.pick.options[0]); act(g, 'p1', { type: 'lobby' }); act(g, 'p1', { type: 'start' });
  assert.equal(view(g, 'p1').pick.more, false);
  assert.throws(() => act(g, 'p1', { type: 'redraw' }), /dikocok/);

  // One phone, and rounds where only categories are offered.
  g = newGame('local');
  for (const name of ['Ana', 'Budi', 'Citra']) act(g, 'local', { type: 'add', name });
  act(g, 'local', { type: 'mode', mode: 'blind' }); act(g, 'local', { type: 'start' });
  was = [...g.pick.options];
  act(g, 'local', { type: 'redraw' });
  assert.ok(g.pick.options.every(o => !was.includes(o)));

  // Strangers get two redraws a round, then have to choose.
  g = newGame(null, true);
  for (let i = 1; i <= 3; i++) act(g, 'c' + i, { type: 'add', name: 'N' + i });
  expire(g);
  for (let i = 0; i < 2; i++) for (const c of ['c1', 'c2']) act(g, c, { type: 'redraw' });
  assert.equal(g.pick.draws, 2);
  assert.throws(() => act(g, 'c1', { type: 'redraw' }), /dikocok/);
});

test('the host can swap the topic after the cards are out', () => {
  for (const choose of ['vote', 'random']) for (const stop of ['reveal', 'clues', 'discuss']) {
    const g = table(4, choose), deal = () => { act(g, 'p1', { type: 'start' }); if (choose === 'vote') for (let i = 1; i <= 4; i++) act(g, 'p' + i, { type: 'pick', n: 0 }); };
    deal();
    const topic = g.r.topic, round = g.round, starts = g.r.order[0];
    if (stop !== 'reveal') lookAll(g);
    if (stop === 'discuss') clueAll(g);
    assert.equal(g.phase, stop);
    assert.throws(() => act(g, 'p2', { type: 'swap' }), /host/);
    act(g, 'p1', { type: 'swap' });
    if (choose === 'vote') { assert.equal(g.phase, 'pick'); assert.ok(!g.pick.options.includes(topic)); for (let i = 1; i <= 4; i++) act(g, 'p' + i, { type: 'pick', n: 0 }); }
    assert.equal(g.phase, 'reveal');
    assert.notEqual(g.r.topic, topic); assert.notEqual(g.round, round, 'phones see it as a new deal');
    assert.equal(g.r.order[0], starts, 'the same person starts');
    assert.ok(g.players.every(p => p.score === 0));
    lookAll(g); clueAll(g); act(g, 'p1', { type: 'vote-open' });
    assert.throws(() => act(g, 'p1', { type: 'swap' }), /lanjut/, 'too late once the vote is open');
  }
});

test('everyone gets their own character and can swap it', () => {
  const g = table(MAX - 1);
  assert.equal(new Set(g.players.map(p => p.color)).size, MAX - 1);
  const was = g.players[0].color;
  act(g, 'p1', { type: 'skin', id: 1 });
  assert.notEqual(g.players[0].color, was);
  assert.equal(new Set(g.players.map(p => p.color)).size, MAX - 1, 'still all different');
  assert.throws(() => act(g, 'p2', { type: 'skin', id: 1 }), /HP ini/);
  act(g, 'p' + MAX, { type: 'add', name: 'Last' });
  const full = g.players.map(p => p.color);
  act(g, 'p1', { type: 'skin', id: 1 });
  assert.deepEqual(g.players.map(p => p.color), full, 'nothing free when the table is full');
});

test('a game saved by an older version keeps its players and scores', () => {
  const old = { host: 'local', phase: 'clues', mode: 'classic', pack: 'id', cats: ['spooky'], nextId: 4, round: 3, used: [70], usedPairs: [], r: { topic: 999, order: [1, 2, 3] },
    players: [{ id: 1, name: 'Ana', client: 'local', score: 2, color: 0 }, { id: 2, name: 'Budi', client: 'local', score: 4, color: 7 }, { id: 3, name: 'Citra', client: 'local', score: 0, color: 9 }] };
  const g = resume(old);
  assert.equal(g.phase, 'lobby');
  assert.deepEqual(view(g, 'local').players.map(p => [p.name, p.score, p.mine]), [['Ana', 2, true], ['Budi', 4, true], ['Citra', 0, true]]);
  act(g, 'local', { type: 'add', name: 'Dewi' }); act(g, 'local', { type: 'start' }); act(g, 'local', { type: 'pick', n: 0 });
  assert.equal(g.phase, 'reveal');
  assert.equal(resume(g), g, 'a current game carries on untouched');
});

test('blind mode: similar words, and nobody is told who the intel is', () => {
  for (const caught of [true, false]) {
    const g = table(4); act(g, 'p1', { type: 'mode', mode: 'blind' }); act(g, 'p1', { type: 'start' });
    const views = g.r.order.map(id => view(g, owner(g, id)));
    const shape = v => JSON.stringify({ ...v.r, cards: Object.keys(Object.values(v.r.cards)[0]) });
    assert.equal(new Set(views.map(shape)).size, 1, 'the intel’s phone gets nothing different but the word');
    for (const k of ['imp', 'secrets', 'answers', 'decoy', 'words']) assert.equal(views[0].r[k], undefined, k);
    assert.ok(Object.values(CATS).includes(views[0].r.topic), 'only the category is shown');
    const got = views.map(v => Object.values(v.r.cards)[0].word), imp = g.r.imp;
    assert.equal(new Set(got).size, 2);
    assert.equal(got.filter(w => w === got[g.r.order.indexOf(imp)]).length, 1);
    lookAll(g); clueAll(g);
    assert.equal(g.r.clues.length, 8, 'two laps');
    act(g, 'p1', { type: 'vote-open' });
    voteAll(g, caught ? imp : g.r.order.find(i => i !== imp));
    assert.equal(g.phase, 'result');
    assert.deepEqual(g.players.map(p => p.score), g.players.map(p => caught ? (p.id === imp ? 0 : 2) : (p.id === imp ? 2 : 0)));
  }
});

/* ---------- public rooms ---------- */
const any = list => list[Math.floor(Math.random() * list.length)];

test('open games survive anyone leaving, joining or doing nothing, at any moment', () => {
  const outcomes = {}, biggest = { n: 0 };
  for (let run = 0; run < 1500; run++) {
    const g = newGame(null, true);
    let made = 0;
    const join = () => act(g, 'c' + ++made, { type: 'add', name: 'N' + made });
    for (let i = 0; i < 3 + run % 8; i++) join();
    for (let step = 0; step < 120; step++) {
      const had = new Map(g.players.map(p => [p.id, p.score])), wasGone = new Set(g.players.filter(p => p.gone).map(p => p.id)), was = g.phase, r = g.r, dice = Math.random();
      if (dice < .04 && present(g).length < MAX) join();
      else if (dice < .08 && present(g).length) leave(g, any(present(g)).id);
      else if (dice < .3 || ['lobby', 'result', 'over'].includes(g.phase)) for (const p of expire(g)) leave(g, p.id);
      else {
        const p = any(present(g)), id = p.id;
        const move = {
          pick: () => Math.random() < .3 ? { type: 'redraw' } : { type: 'pick', n: Math.floor(Math.random() * 4) }, reveal: () => ({ type: 'seen', id }),
          clues: () => ({ type: 'clue', id: view(g, p.client).r.turn, word: 'x' }), discuss: () => ({ type: 'ready', id }),
          vote: () => ({ type: 'vote', id, for: any(r.order) }), tie: () => ({ type: 'tie', for: any(r.tied) }),
          guess: () => ({ type: 'guess', word: Math.random() < .7 ? r.secrets[r.named] : Math.floor(Math.random() * 16) }),
        }[g.phase]();
        // Only the right person's move may work. Anything else must be refused, not crash.
        try { act(g, p.client, move); } catch (e) { assert.equal(e.constructor, Error, e.stack); }
      }
      biggest.n = Math.max(biggest.n, present(g).length);
      assert.ok(present(g).length <= MAX);
      if (['lobby', 'pick'].includes(g.phase)) { assert.equal(g.r, null); assert.equal(!!g.pick, g.phase === 'pick'); continue; }
      if (['result', 'over'].includes(g.phase) && !['result', 'over'].includes(was)) {
        outcomes[g.r.outcome] = (outcomes[g.r.outcome] || 0) + 1;
        for (const p of g.players) {
          const won = p.score - (had.get(p.id) ?? 0);
          if (g.r.outcome === 'void' || wasGone.has(p.id) || !g.r.order.includes(p.id)) assert.equal(won, 0, 'no points for watching, leaving or a void round');
        }
      }
      // Nobody still playing learns who the intel is before the end.
      if (!g.r.outcome && g.phase !== 'guess') for (const p of present(g)) {
        const v = view(g, p.client);
        assert.equal(v.r.imp, undefined); assert.equal(v.r.answers, undefined);
        assert.equal(Object.keys(v.r.cards).length, g.r.order.includes(p.id) ? 1 : 0);
      }
    }
  }
  assert.deepEqual(Object.keys(outcomes).sort(), ['caught', 'escaped', 'stolen', 'void'], 'every ending was reached');
  assert.equal(biggest.n, MAX);
});

test('an open game left alone keeps moving, and people who never move lose their seat', () => {
  // With seven or more there is one lap of clues, so nobody has missed two moves before the discussion.
  for (const [n, steps] of [[5, ['pick', 'reveal', 'clues']], [8, ['pick', 'reveal', 'clues', 'discuss', 'vote']]]) {
    const g = newGame(null, true);
    for (let i = 1; i <= n; i++) act(g, 'c' + i, { type: 'add', name: 'N' + i });
    const seen = [];
    let lost = 0;
    for (let i = 0; i < 60 && present(g).length; i++) { for (const p of expire(g)) { leave(g, p.id); lost++; } seen.push(g.phase); }
    assert.ok(steps.every(p => seen.includes(p)), seen.join());
    assert.ok(lost >= 3);
    expire(g);
    assert.equal(g.phase, 'lobby');
  }
});

test('the vote opens once more than half are ready, but only in open games', () => {
  const g = newGame(null, true);
  for (let i = 1; i <= 5; i++) act(g, 'c' + i, { type: 'add', name: 'N' + i });
  expire(g); assert.equal(g.phase, 'pick');
  expire(g); assert.equal(g.phase, 'reveal');
  assert.throws(() => act(g, 'c1', { type: 'start' }), /host/);
  assert.throws(() => act(g, null, { type: 'clue' }));
  expire(g);
  clueAll(g);
  assert.equal(g.r.clues.length, 10, 'two laps with fewer than seven strangers');
  const [a, b, c] = g.r.order;
  act(g, owner(g, a), { type: 'ready', id: a }); act(g, owner(g, a), { type: 'ready', id: a }); act(g, owner(g, b), { type: 'ready', id: b });
  assert.equal(g.phase, 'discuss');
  act(g, owner(g, c), { type: 'ready', id: c });
  assert.equal(g.phase, 'vote');
});

test('the chat filter', () => {
  const listed = readFileSync(new URL('./blocklist.txt', import.meta.url), 'utf8').split('\n').filter(l => l && l[0] !== '#').map(l => l.replace('*', ''));
  for (const w of listed) {
    assert.ok(refuse(`eh ${w} lo`), 'listed'); assert.ok(refuse(w.toUpperCase() + '!!'), 'capitals');
    if (!w.includes(' ')) assert.ok(refuse([...w].join('.')), 'spaced out');
    assert.ok(refuse(w.slice(0, -1) + w.at(-1).repeat(5)), 'stretched');
  }
  for (const t of ['cek www.contoh.com', 'join https://x.y', 'bit.ly/abc', 'gue di contoh.id nih']) assert.match(refuse(t), /Link/);
  for (const t of ['0812 3456 7890', 'nomor 08123-456-789', 'aku@surat.co', 'cari @akungue', 'ig: akungue', 'WA gue = nol delapan']) assert.ok(refuse(t), t);
  // Ordinary chat, and real words that happen to contain or resemble listed ones.
  for (const t of ['Gue warga!', 'Mencurigakan…', 'Jelasin clue lo', 'wkwkwkwk', 'clue lo aneh, pedas doang?', 'anjing itu hewan', 'kontrol kualitas', 'memekik', 'jembatan', 'peacock', 'Niger', 'grup WA keluarga', 'jam 7.30 di kos', 'umur 17 tahun', 'broccoli', 'asus rog', 'line up konser', 'hmm... me too', 'es teh 5000'])
    assert.equal(refuse(t), undefined, t);
  assert.ok(says('kayaknya RENDANG deh', 'Rendang')); assert.ok(says('r e n d a n g', 'Rendang')); assert.ok(says('itu nasi-goreng!', 'Nasi goreng'));
  assert.ok(!says('manage', 'Age')); assert.ok(!says('nasi', 'Nasi goreng')); assert.ok(says('my age', 'Age'));
  assert.equal(tidy('  a\u202Eb\u200B \n c ', 9), 'ab c'); assert.equal(tidy('x'.repeat(99), 24).length, 24);
  assert.ok(!refuse(nickname([])));
});

test('rooms with strangers are closed, and not offered, unless switched on', async t => {
  for (const [port, PUBLIC] of [[3996, ''], [3997, 'on']]) {
    const s = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: port, PUBLIC } }), at = `http://127.0.0.1:${port}`;
    t.after(() => s.kill());
    await new Promise(r => s.stdout.once('data', r));
    const on = PUBLIC === 'on', body = JSON.stringify({ token: 'a'.repeat(32), name: 'Ana' });
    assert.equal((await fetch(at + '/api/public').then(r => r.json())).open, on);
    assert.equal((await fetch(at + '/api/match', { method: 'POST', body })).status, on ? 200 : 403);
    assert.equal((await fetch(at + '/api/create', { method: 'POST', body })).status, 200, 'private rooms always work');
    assert.equal((await fetch(at).then(r => r.text())).includes('<html lang="id" data-public>'), on);
  }
});

test('strangers: matched together, moved along by the clock, chat, reports', async t => {
  const port = 3998, s = spawn(process.execPath, ['server.js'], { env: { ...process.env, PORT: port, PACE: '0.05', PUBLIC: 'on' } });
  let log = '';
  s.stdout.on('data', d => { log += d; });
  t.after(() => s.kill());
  await new Promise(r => s.stdout.once('data', r));
  const post = async (path, d, signal) => { const r = await fetch(`http://127.0.0.1:${port}/api/${path}`, { method: 'POST', body: JSON.stringify(d), signal }); return { status: r.status, ...await r.json() }; };
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // A phone: keeps polling like the real page does, and remembers what it was told.
  class Phone {
    constructor(n) { this.token = String(n).repeat(32).slice(0, 32); this.chat = []; this.line = new AbortController(); }
    take(v) { if (v.status === 200) { this.v = v; this.chat.push(...(v.chat || []).filter(m => m.n > (this.chat.at(-1)?.n || 0))); } return v; }
    get last() { return this.chat.at(-1)?.n || 0; }
    get me() { return this.v.players.find(p => p.mine); }
    async join(code) { const v = this.take(await post('match', { token: this.token, code })); if (v.status === 200) { this.on = true; this.loop(); } return v; }
    async loop() { while (this.on) { try { this.take(await post('poll', { token: this.token, code: this.v.code, rev: this.v.rev, chat: this.last }, this.line.signal)); } catch { return; } if (!this.me) this.on = false; } }
    hangUp() { this.on = false; this.line.abort(); }
    act(action) { return post('act', { token: this.token, code: this.v.code, action, chat: this.last }).then(v => this.take(v)); }
    say(text) { return this.act({ type: 'chat', text }); }
    async until(ok, what) { for (let i = 0; i < 1500; i++) { if (ok(this.v)) return this.v; await sleep(20); } assert.fail(`never happened: ${what} (${this.v.phase})`); }
  }
  t.after(() => all.forEach(p => p.hangUp()));

  const secret = await post('create', { token: 'f'.repeat(32), name: 'Ana' });
  const all = [1, 2, 3, 4, 5, 6].map(n => new Phone(n));
  for (const p of all.slice(0, 5)) await p.join();
  assert.equal(new Set(all.slice(0, 5).map(p => p.v.code)).size, 1, 'all five are in one room');
  assert.notEqual(all[0].v.code, secret.code, 'and not in somebody’s private room');
  assert.equal((await fetch(`http://127.0.0.1:${port}/api/public`).then(r => r.json())).people, 5);
  assert.equal((await post('act', { token: '9'.repeat(32), code: all[0].v.code, action: { type: 'chat', text: 'hi' } })).status, 409, 'outsiders can’t talk');
  assert.equal((await post('poll', { token: '9'.repeat(32), code: all[0].v.code, rev: 0 })).chat, undefined, 'or listen');

  // Chat reaches everyone, once.
  assert.equal((await all[0].say('Halo semua!')).status, 200);
  for (const p of all.slice(0, 5)) await p.until(() => p.chat.some(m => m.text === 'Halo semua!'), 'the message arrives');
  for (const p of all.slice(0, 5)) assert.equal(p.chat.filter(m => m.text === 'Halo semua!').length, 1);
  assert.match((await all[1].say('add ig: akungue')).error, /orang asing/);

  // Nobody presses start. The topic goes to a vote first.
  await all[0].until(v => v.pick, 'the topics come up');
  for (const p of all.slice(0, 5)) p.act({ type: 'pick', n: 0 });
  for (const p of all.slice(0, 5)) await p.until(v => v.r?.cards[p.me.id], 'the round starts by itself');
  const cards = all.slice(0, 5).map(p => p.v.r.cards[p.me.id]);
  assert.equal(cards.filter(c => c.imp).length, 1);
  // The intel and a warga get the same refusal for any word on the card, so it reveals nothing.
  const intel = all[cards.findIndex(c => c.imp)], warga = all[cards.findIndex(c => !c.imp)];
  await sleep(700);
  const word = all[0].v.r.words[cards.find(c => !c.imp).secrets[0]], other = all[0].v.r.words.find(w => w !== word);
  const said = [];
  for (const p of [intel, warga]) for (const w of [word, other]) said.push((await p.say(`apa itu ${w}?`)).error);
  assert.equal(new Set(said).size, 1); assert.match(said[0], /ada di kartu/);

  // Someone who turns up now watches, and plays the next round.
  const late = all[5]; await late.join();
  assert.equal(late.v.code, all[0].v.code); assert.deepEqual(late.v.r.cards, {});

  // Two of five others is not enough to remove someone. Three is.
  const bad = warga, others = all.filter(p => p !== bad);
  await others[0].act({ type: 'report', id: bad.me.id });
  assert.match((await others[0].act({ type: 'report', id: bad.me.id })).error, /udah ngelaporin/);
  await others[1].act({ type: 'report', id: bad.me.id });
  assert.ok(present({ players: others[0].v.players }).some(p => p.name === bad.me?.name), 'still there after two');
  const badName = bad.me.name;
  await others[2].act({ type: 'report', id: others[2].v.players.find(p => p.name === badName).id });
  await bad.until(() => !bad.me, 'the reported phone is told');
  assert.equal(bad.v.out, 'reported');
  assert.equal((await post('match', { token: bad.token })).status, 403);
  assert.ok(log.includes(`"player":"${badName}"`) && !log.includes(bad.token), 'the report is logged, without the phone’s token');

  // Left to the clock, the round finishes and another begins in the other mode, with the latecomer in it.
  const watcher = others.find(p => p !== late && p.me);
  for (const p of others) p.keen = setInterval(() => {       // nobody goes idle
    if (!p.me || !p.v.r?.cards[p.me.id]) return;
    const id = p.me.id, r = p.v.r, go = a => p.act(a).catch(() => {});       // the server may be stopping
    if (p.v.phase === 'clues' && r.turn === id) go({ type: 'clue', id, word: 'hmm' });
    if (p.v.phase === 'discuss' && !r.ready.includes(id)) go({ type: 'ready', id });
    if (p.v.phase === 'vote' && !r.voted.includes(id)) go({ type: 'vote', id, for: r.order.find(i => i !== id && !p.v.players.find(q => q.id === i).gone) });
  }, 60);
  t.after(() => others.forEach(p => clearInterval(p.keen)));
  await watcher.until(v => v.round === 2, 'the next round');
  assert.equal(watcher.v.mode, 'blind');
  await late.until(v => v.r?.cards[late.me.id]?.word, 'the latecomer gets a word');
  assert.match((await late.say(`punya gue ${late.v.r.cards[late.me.id].word}`)).error, /kata rahasia lo/);

  // A phone that goes dark loses its seat after a while. Leaving frees it at once.
  const dark = others.find(p => p !== watcher && p !== late && p.me), darkName = dark.me.name;
  clearInterval(dark.keen); dark.hangUp();
  await watcher.until(v => v.players.every(p => p.name !== darkName || p.gone), 'the dark phone’s seat is freed');
  assert.ok(watcher.chat.some(m => m.sys && m.text.startsWith(darkName) && m.text.includes('kelamaan diem')));
  clearInterval(late.keen);
  await late.act({ type: 'leave' });
  assert.equal(late.me, undefined);
  assert.ok(!JSON.stringify(watcher.v).includes(late.token));
});
