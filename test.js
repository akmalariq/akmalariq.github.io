import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { refuse, says, tidy, nickname } from './chat.js';
import { TOPICS, PAIRS, CATS, MIN, MAX, LAPS, PROMPTS, CARD, ENOUGH, newGame, resume, act, view, leave, expire, present } from './public/engine.js';
import { FACTS } from './public/facts.js';
import { SITE, PAGES, PAPER } from './pages.js';

// The server writes feedback to a folder. Tests give it a throwaway one.
const DATA = mkdtempSync(join(tmpdir(), 'sopointel-'));
process.on('exit', () => rmSync(DATA, { recursive: true, force: true }));
const env = more => ({ ...process.env, DATA, ...more });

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
// Plays the clues up to the vote. After the first lap, `more` says for each extra lap whether the word is swapped.
function toVote(g, more = []) {
  act(g, 'p1', { type: 'start' });
  lookAll(g); clueAll(g);
  for (const fresh of more) { act(g, 'p1', { type: 'more', fresh }); if (fresh) lookAll(g); clueAll(g); }
  act(g, 'p1', { type: 'vote-open' });
}
const voteAll = (g, target) => { for (const id of g.r.order) act(g, owner(g, id), { type: 'vote', id, for: id === target ? g.r.order.find(x => x !== id) : target }); };

test('scoring: escaped, stolen, caught', () => {
  let g = table(4); toVote(g);
  voteAll(g, g.r.order.find(i => i !== g.r.imp));
  assert.equal(g.r.outcome, 'escaped');
  assert.deepEqual(g.players.map(p => p.score), g.players.map(p => p.id === g.r.imp ? 2 : 0));

  // A caught intel who names the word gets a point.
  g = table(4); toVote(g); voteAll(g, g.r.imp);
  assert.equal(g.phase, 'guess');
  const say = word => act(g, owner(g, g.r.imp), { type: 'guess', word });
  say(g.r.secrets[0]);
  assert.equal(g.r.outcome, 'stolen');
  assert.deepEqual(g.players.map(p => p.score), g.players.map(p => p.id === g.r.imp ? 1 : 0));

  // One mistake is the end.
  const wrong = () => [...Array(16).keys()].find(i => !g.r.secrets.includes(i) && !g.r.guesses.includes(i));
  g = table(4); toVote(g); voteAll(g, g.r.imp);
  say(wrong());
  assert.equal(g.r.outcome, 'caught');
  assert.deepEqual(g.players.map(p => p.score), g.players.map(p => p.id === g.r.imp ? 0 : 2));

  // If the word was swapped, every word counts, in order.
  g = table(4); toVote(g, [true]); voteAll(g, g.r.imp);
  say(g.r.secrets[0]);
  assert.equal(g.phase, 'guess', 'one down, one to go');
  assert.deepEqual(view(g, 'p1').r.named, [g.r.secrets[0]]);
  assert.throws(() => say(g.r.secrets[0]), /kata lain/, 'not the same word twice');
  say(g.r.secrets[1]);
  assert.equal(g.r.outcome, 'stolen');
  g = table(4); toVote(g, [true]); voteAll(g, g.r.imp);
  say(g.r.secrets[1]);
  assert.equal(g.r.outcome, 'caught', 'the right words in the wrong order');

  // With three players there are few clues to go on, so one mistake is allowed over the whole round.
  g = table(3); toVote(g, [true]); voteAll(g, g.r.imp);
  say(wrong());
  assert.equal(g.phase, 'guess');
  say(g.r.secrets[0]);
  assert.equal(g.phase, 'guess');
  say(wrong());
  assert.deepEqual(g.players.map(p => p.score), g.players.map(p => p.id === g.r.imp ? 0 : 2));
});

test('the secret word stays from lap to lap, and every lap starts with someone else', () => {
  for (const mode of ['classic', 'blind']) {
    const g = table(5); act(g, 'p1', { type: 'mode', mode }); act(g, 'p1', { type: 'start' });
    const cards = () => g.r.order.map(id => view(g, owner(g, id)).r.cards[id]), dealt = cards(), first = [];
    assert.equal(g.r.secrets.length, 1);
    assert.throws(() => act(g, 'p1', { type: 'more' }), /lanjut/, 'not before the clues');
    lookAll(g);
    for (let n = 1; n <= LAPS; n++) {
      assert.equal(g.phase, 'clues');
      assert.throws(() => act(g, 'p1', { type: 'more' }), /lanjut/, 'not in the middle of a lap');
      first.push(turnOf(g));
      const early = g.r.order.find(id => id !== turnOf(g));
      assert.throws(() => act(g, owner(g, early), { type: 'clue', id: early, word: 'x' }), /giliran/);
      assert.equal(view(g, 'p2').r.lap, n);
      clueAll(g);
      assert.equal(g.phase, 'discuss', 'every lap stops for the host to choose');
      assert.equal(view(g, 'p2').r.lap, n);
      assert.equal(g.r.clues.length, 5 * n);
      for (const id of g.r.order) assert.equal(g.r.clues.filter(c => c.id === id).length, n, 'everyone gets one a lap');
      assert.throws(() => act(g, 'p2', { type: 'more' }), /host/);
      if (n < LAPS) act(g, 'p1', { type: 'more' });
    }
    assert.deepEqual(cards(), dealt, 'the same cards all along');
    assert.deepEqual(first, g.r.order.slice(0, LAPS));
    for (const fresh of [false, true]) assert.throws(() => act(g, 'p1', { type: 'more', fresh }), /cukup/);
  }
});

test('the host can swap the secret word at the end of any lap', () => {
  for (const mode of ['classic', 'blind']) for (const plan of [[true], [false, true], [true, false], [true, true]]) {
    const g = table(4); act(g, 'p1', { type: 'mode', mode }); act(g, 'p1', { type: 'start' }); lookAll(g); clueAll(g);
    const topic = g.r.topic, imp = g.r.imp, from = [1];
    assert.throws(() => act(g, 'p2', { type: 'more', fresh: true }), /host/);
    plan.forEach((fresh, i) => {
      act(g, 'p1', { type: 'more', fresh });
      assert.equal(g.phase, fresh ? 'reveal' : 'clues', 'a new word has to be looked at first');
      if (fresh) { from.push(i + 2); assert.throws(() => act(g, 'p2', { type: 'clue', id: 2, word: 'x' }), /lanjut/); lookAll(g); }
      assert.equal(view(g, 'p1').r.lap, i + 2);
      assert.deepEqual(view(g, 'p3').r.from, from);
      clueAll(g);
    });
    assert.equal(g.r.topic, topic); assert.equal(g.r.imp, imp, 'still the same intel');
    const n = from.length, views = g.r.order.map(id => view(g, owner(g, id)).r.cards[id]), warga = views.filter((_, i) => g.r.order[i] !== imp), spy = views[g.r.order.indexOf(imp)];
    assert.equal(new Set(warga.map(c => JSON.stringify(c))).size, 1, 'the warga hold the same words');
    if (mode === 'classic') { assert.deepEqual(spy, { imp: true }); assert.equal(new Set(warga[0].secrets).size, n); }
    else {
      assert.equal(new Set([...warga[0].words, ...spy.words]).size, 2 * n);
      warga[0].words.forEach((w, i) => assert.ok(PAIRS.some(p => p.cat === PAIRS[topic].cat && p.words.includes(w) && p.words.includes(spy.words[i])), 'each pair belongs together, in the same category'));
    }
    act(g, 'p1', { type: 'vote-open' }); voteAll(g, g.r.order.find(i => i !== imp));
    const end = view(g, 'p1').r;
    assert.equal(end.answers.length, n); assert.equal(end.decoys.length, mode === 'blind' ? n : 0);
  }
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
  const port = 3999, s = spawn(process.execPath, ['server.js'], { env: env({ PORT: port }) });
  t.after(() => s.kill());
  await new Promise(r => s.stdout.once('data', r));
  const post = async (path, d) => { const r = await fetch(`http://127.0.0.1:${port}/api/${path}`, { method: 'POST', body: JSON.stringify(d) }); return { status: r.status, ...await r.json() }; };
  const A = 'a'.repeat(32), B = 'b'.repeat(32);
  const file = async path => { const r = await fetch(`http://127.0.0.1:${port}${path}`); await r.arrayBuffer(); return [r.status, r.headers.get('content-type')]; };
  assert.deepEqual(await file('/'), [200, 'text/html; charset=utf-8']);
  assert.deepEqual(await file('/art.js'), [200, 'text/javascript; charset=utf-8']);
  assert.deepEqual(await file('/fonts/lettering.woff2'), [200, 'font/woff2']);
  assert.deepEqual(await file('/share.jpg'), [200, 'image/jpeg']);
  for (const path of ['/server.js', '/pages.js', '/blocklist.txt', '/../server.js', '/%2e%2e/server.js', '/fonts/', '/fonts', '/data/key.txt', '/key.txt', '/feedback.jsonl']) assert.equal((await file(path))[0], 404, path);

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

  // Friends can talk: seated phones only, unfiltered, but never the word on the card.
  const say = (token, text) => post('act', { token, code: room.code, action: { type: 'chat', text } });
  const wait = () => new Promise(r => setTimeout(r, 650));
  const sent = await say(A, 'wa: 0812345678 gue curiga Budi');
  assert.equal(sent.status, 200);
  assert.deepEqual(sent.chat.map(m => m.sys ? m.text : `${m.name}: ${m.text}`), ['Ronde 1', 'Ana: wa: 0812345678 gue curiga Budi']);
  assert.equal((await post('poll', { token: B, code: room.code, rev: 0 })).chat.length, 2);
  const out = 'd'.repeat(32);
  assert.equal((await say(out, 'halo')).status, 409, 'outsiders can’t talk');
  assert.equal((await post('poll', { token: out, code: room.code, rev: 0 })).chat, undefined, 'or listen');
  const words = (await post('poll', { token: A, code: room.code, rev: 0 })).r.words;
  await wait();
  for (const token of [A, B]) assert.match((await say(token, `pasti ${words[3]}`)).error, /ada di kartu/);
  assert.equal((await say(A, '   ')).status, 409);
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
  // The last version gave every lap its own word. A round saved halfway through one of those starts over too.
  const mid = resume({ edition: 3, host: 'local', open: false, rev: 9, phase: 'clues', mode: 'classic', laps: 2, cats: [], choose: 'vote', nextId: 4, round: 1, used: [3], usedPairs: [], dealer: 1, pick: null,
    players: old.players, r: { blind: false, laps: 2, topic: 3, secrets: [4, 9], imp: 2, order: [1, 2, 3], seen: [1, 2, 3], clues: [{ id: 1, word: 'x' }], ready: [], votes: {}, tied: [], accused: null, named: 0, guesses: [], left: 2, outcome: null, points: {} } });
  assert.equal(mid.phase, 'lobby'); assert.deepEqual(mid.players.map(p => p.score), [2, 4, 0]);
});

test('blind mode: similar words, and nobody is told who the intel is', () => {
  for (const caught of [true, false]) {
    const g = table(4); act(g, 'p1', { type: 'mode', mode: 'blind' }); act(g, 'p1', { type: 'start' });
    const views = g.r.order.map(id => view(g, owner(g, id)));
    const shape = v => JSON.stringify({ ...v.r, cards: Object.keys(Object.values(v.r.cards)[0]) });
    assert.equal(new Set(views.map(shape)).size, 1, 'the intel’s phone gets nothing different but the word');
    for (const k of ['imp', 'secrets', 'answers', 'decoys', 'words']) assert.equal(views[0].r[k], undefined, k);
    assert.ok(Object.values(CATS).includes(views[0].r.topic), 'only the category is shown');
    const got = views.map(v => Object.values(v.r.cards)[0].words[0]), imp = g.r.imp;
    assert.equal(new Set(got).size, 2);
    assert.equal(got.filter(w => w === got[g.r.order.indexOf(imp)]).length, 1);
    lookAll(g); clueAll(g);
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
    const s = spawn(process.execPath, ['server.js'], { env: env({ PORT: port, PUBLIC }) }), at = `http://127.0.0.1:${port}`;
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
  const port = 3998, s = spawn(process.execPath, ['server.js'], { env: env({ PORT: port, PACE: '0.05', PUBLIC: 'on' }) });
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
  await late.until(v => v.r?.cards[late.me.id]?.words, 'the latecomer gets a word');
  assert.match((await late.say(`punya gue ${late.v.r.cards[late.me.id].words[0]}`)).error, /kata rahasia lo/);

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

test('feedback is kept without a trace of who wrote it, and only the key opens it', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'sopointel-fb-')), at = 'http://127.0.0.1:3995';
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const boot = async more => { const s = spawn(process.execPath, ['server.js'], { env: env({ PORT: 3995, DATA: join(dir, 'box'), ...more }) }); t.after(() => s.kill()); await new Promise(r => s.stdout.once('data', r)); return () => new Promise(r => { s.once('exit', r); s.kill(); }); };
  const post = async (path, d, ip = '203.0.113.7') => { const r = await fetch(`${at}/api/${path}`, { method: 'POST', headers: { 'cf-connecting-ip': ip }, body: JSON.stringify(d) }); return { status: r.status, ...await r.json() }; };
  let stop = await boot();
  const key = readFileSync(join(dir, 'box', 'key.txt'), 'utf8').trim(), file = join(dir, 'box', 'feedback.jsonl');
  assert.ok(key.length >= 20); assert.equal(statSync(join(dir, 'box', 'key.txt')).mode & 0o77, 0, 'other users on the server can’t read the key');
  assert.deepEqual((await post('masukan', { key })).all, []);

  const token = 'c'.repeat(32);
  assert.deepEqual(await post('feedback', { token, rate: 3, text: '  Topik\u202E warteg\nseru!  ', about: 'Warteg, intel sadar, 5 pemain' }), { status: 200, ok: true });
  assert.equal((await post('feedback', { rate: 1 })).status, 200, 'a rating alone will do');
  assert.equal((await post('feedback', { text: 'x'.repeat(900) })).status, 200, 'or just words');
  for (const bad of [{}, { rate: 9 }, { rate: '3' }, { text: '   ' }, null]) assert.equal((await post('feedback', bad)).status, 400, JSON.stringify(bad));
  const saved = readFileSync(file, 'utf8');
  assert.ok(!saved.includes(token) && !saved.includes('203.0.113.7'), 'no phone token, no address');
  for (const line of saved.trim().split('\n')) assert.deepEqual(Object.keys(JSON.parse(line)), ['at', 'rate', 'text', 'about']);

  const { all } = await post('masukan', { key });
  assert.deepEqual(all.map(f => [f.rate, f.text.length]), [[0, 600], [1, 0], [3, 18]], 'newest first');
  assert.equal(all[2].text, 'Topik warteg seru!'); assert.ok(Date.now() - Date.parse(all[2].at) < 60_000);
  for (const wrong of [undefined, '', 'x', key.slice(1), key + 'x', key.toLowerCase() + '!', [key], { key }]) { const r = await post('masukan', { key: wrong }); assert.ok(Array.isArray(wrong) || r.status === 403, String(wrong)); }
  const page = await fetch(at + '/masukan'); assert.equal(page.status, 200); assert.ok(!(await page.text()).includes(key));

  // One address can't flood it, and a broken line doesn't hide the rest.
  for (let i = 0; i < 30; i++) await post('feedback', { rate: 2 }, '203.0.113.8');
  assert.equal((await post('feedback', { rate: 2 }, '203.0.113.8')).status, 429); assert.equal((await post('feedback', { rate: 2 }, '203.0.113.9')).status, 200);
  writeFileSync(file, readFileSync(file, 'utf8') + '{"at":\n'); assert.ok((await post('masukan', { key })).all.length > 3);
  // It survives a restart, key included, and stops before it fills the disk.
  await stop(); stop = await boot();
  assert.ok((await post('masukan', { key })).all.length > 3);
  writeFileSync(file, 'x'.repeat(2_000_001)); assert.equal((await post('feedback', { rate: 3 })).status, 503);

  // If the folder can't be written to, the player is told, and the game goes on.
  await stop(); writeFileSync(join(dir, 'flat'), ''); await boot({ DATA: join(dir, 'flat', 'box') });
  const lost = await post('feedback', { rate: 3 }); assert.equal(lost.status, 500); assert.match(lost.error, /gagal kesimpen/); assert.ok(!lost.error.includes(dir));
  assert.equal((await post('masukan', { key: '' })).status, 403, 'no key means closed, not open');
  assert.equal((await post('create', { token, name: 'Ana' })).status, 200);
});

test('played rounds are counted without a trace of who played', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'sopointel-st-')), at = 'http://127.0.0.1:3994', book = join(dir, 'stats.json');
  let s;
  t.after(() => { s.kill('SIGKILL'); rmSync(dir, { recursive: true, force: true }); });
  const boot = async () => { s = spawn(process.execPath, ['server.js'], { env: env({ PORT: 3994, DATA: dir }) }); await new Promise(r => s.stdout.once('data', r)); };
  const stop = () => new Promise(r => { s.once('exit', r); s.kill(); });
  const post = async (path, d) => { const r = await fetch(`${at}/api/${path}`, { method: 'POST', headers: { 'cf-connecting-ip': '203.0.113.7' }, body: JSON.stringify(d) }); return { status: r.status, ...await r.json() }; };
  await boot();
  const key = readFileSync(join(dir, 'key.txt'), 'utf8').trim(), read = () => post('masukan', { key });
  assert.deepEqual((await read()).days, {}); assert.equal((await post('masukan', { key: 'x' })).days, undefined);

  // Three phones play three rounds in a room, then start over.
  const T = ['a', 'b', 'c'].map(c => c.repeat(32)), code = (await post('create', { token: T[0], name: 'Zubaidah' })).code;
  const move = (i, action) => post('act', { token: T[i], code, action });
  await move(1, { type: 'add', name: 'Budiman' }); await move(2, { type: 'add', name: 'Citrawati' });
  await move(0, { type: 'choose', by: 'random' });
  let rounds = 0, games = 0, v = await move(0, { type: 'start' });
  const topics = [];
  while (rounds < 9) {
    const n = v.round; topics.push(v.r.topic); if (n === 1) games++;
    for (const i of [0, 1, 2]) await move(i, { type: 'seen', id: i + 1 });
    for (let k = 0; k < 3; k++) { const up = (await post('poll', { token: T[0], code, rev: 0 })).r.turn; await move(up - 1, { type: 'clue', id: up, word: 'hm' }); }
    await move(0, { type: 'vote-open' });
    for (const i of [0, 1, 2]) v = await move(i, { type: 'vote', id: i + 1, for: i === 0 ? 2 : 1 });
    for (let w = 0; v.phase === 'guess'; w++) for (const i of [0, 1, 2]) { const r = await move(i, { type: 'guess', word: w }); if (r.status === 200) v = r; }
    rounds++;
    v = await move(0, { type: v.phase === 'over' ? 'again' : 'start' }); if (v.phase === 'lobby') v = await move(0, { type: 'start' });
  }
  const sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  let [d, ...rest] = Object.values((await read()).days);
  assert.equal(rest.length, 0); assert.deepEqual(d.rounds, { room: 9 }); assert.deepEqual(d.games, { room: games }); assert.ok(games > 1); assert.deepEqual(d.players, { 3: games });
  assert.equal(sum(d.outcomes), 9); assert.deepEqual(Object.keys(d.topics).sort(), [...new Set(topics)].sort());
  assert.equal((await read()).now.players, 3);

  // One phone reports for itself, and can only add things that exist.
  const good = { players: 5, mode: 'classic', topic: TOPICS[0].name, outcome: 'caught', first: true };
  assert.equal((await post('count', good)).status, 200); assert.equal((await post('count', { ...good, mode: 'blind', topic: '<b>x</b>', first: false })).status, 200);
  for (const bad of [{}, null, { players: 2 }, { players: 99 }, { players: '5' }, { topic: '__proto__' }, { topic: '<b>x</b>' }, { mode: 'constructor' }, { outcome: 'void' }]) assert.equal((await post('count', bad && Object.keys(bad).length ? { ...good, ...bad } : bad)).status, 400, JSON.stringify(bad));
  await stop();
  const saved = readFileSync(book, 'utf8');
  for (const secret of [...T, code, '203.0.113.7', 'Zubaidah', 'Budiman', '<b>']) assert.ok(!saved.includes(secret), secret);
  assert.equal(statSync(book).mode & 0o77, 0);

  // Kept over a restart. A damaged file doesn't stop the game.
  await boot(); [d] = Object.values((await read()).days); assert.deepEqual(d.rounds, { room: 9, phone: 2 }); assert.equal(d.games.phone, 1); assert.deepEqual(d.modes, { classic: 10, blind: 1 });
  for (let i = 0; i < 70; i++) await post('count', good); assert.equal((await post('count', good)).status, 429);
  await stop(); writeFileSync(book, '{"2026'); await boot(); assert.deepEqual((await read()).days, {});
});

// Fills in the whole card, two players' words at a time never the same.
const fillAll = g => { for (const p of present(g)) for (let i = 0; g.phase === 'fill' && i < g.fill.need; i++) act(g, p.client, { type: 'put', id: p.id, text: `Kata ${p.id} ${i}` }); };
function homemade(n) { const g = table(n); act(g, 'p1', { type: 'mode', mode: 'custom' }); act(g, 'p1', { type: 'start' }); return g; }

test('homemade cards: everyone fills in, then the round is played on those words', () => {
  assert.equal(new Set(PROMPTS).size, PROMPTS.length);
  for (let n = 3; n <= MAX; n++) {
    const g = homemade(n);
    assert.equal(g.phase, 'fill');
    assert.ok(g.fill.need * n >= ENOUGH && g.fill.need <= 6, `${n} players write ${g.fill.need}`);
    fillAll(g);
    assert.equal(g.phase, 'reveal', 'the last word deals the cards');
    const v = view(g, 'p1'), size = Math.min(CARD, n * g.fill?.need || g.card.words.length);
    assert.equal(v.r.words.length, size); assert.equal(new Set(v.r.words).size, size);
    const per = g.players.map(p => g.r.by.filter(id => id === p.id).length);
    assert.ok(Math.max(...per) - Math.min(...per) <= 1, 'everyone gets about as many words on the card');
    const spy = g.players.find(p => p.id === g.r.imp);
    assert.deepEqual(view(g, spy.client).r.cards[spy.id], { imp: true });
    assert.equal(view(g, 'p1').r.by, undefined, 'who wrote it stays quiet until the end');
    lookAll(g); clueAll(g);
    act(g, 'p1', { type: 'more', fresh: true }); assert.notEqual(g.r.secrets[0], g.r.secrets[1]); lookAll(g); clueAll(g);
    act(g, 'p1', { type: 'vote-open' }); voteAll(g, g.r.imp);
    assert.equal(g.phase, 'guess');
    assert.throws(() => act(g, spy.client, { type: 'guess', word: g.r.words.length }), /kata lain/);
    for (const s of [...g.r.secrets]) act(g, spy.client, { type: 'guess', word: s });
    assert.equal(g.r.outcome, 'stolen');
    const end = view(g, 'p2').r;
    assert.deepEqual(end.answers, g.r.secrets.map(s => g.r.words[s])); assert.deepEqual(end.by, g.r.secrets.map(s => g.r.by[s]));
  }
});

test('homemade cards: what can be written, and by whom', () => {
  const g = homemade(4), put = (p, id, text) => act(g, p, { type: 'put', id, text }), topic = g.fill.topic;
  assert.equal(g.fill.need, 4);
  put('p1', 1, ' Kopi  Tuku , Anomali');
  assert.deepEqual(view(g, 'p1').fill.words[1], ['Kopi Tuku', 'Anomali']);
  assert.equal(view(g, 'p2').fill.words[1], undefined, 'others only see how many');
  assert.equal(view(g, 'p2').fill.got[1], 2);
  assert.throws(() => put('p2', 2, 'KOPI-TUKU'), /udah ada/);
  assert.throws(() => put('p2', 2, 'Djournal, anomali'), /udah ada/); assert.equal(view(g, 'p2').fill.got[2], 0, 'all of it or none');
  assert.throws(() => put('p2', 1, 'Curang'), /bukan di HP/); assert.throws(() => put('p2', 2, ' , '), /Tulis/); assert.throws(() => put('p2', 2, '???'), /huruf/);
  assert.throws(() => put('p2', 2, 'Supercalifragilistic'), /kepanjangan/); assert.throws(() => put('p1', 1, 'a,b,c'), /tinggal 2/);
  act(g, 'p1', { type: 'unput', id: 1, n: 0 }); assert.deepEqual(g.fill.words[1], ['Anomali']);
  assert.throws(() => act(g, 'p2', { type: 'topic' }), /host/); assert.throws(() => act(g, 'p2', { type: 'fill-close' }), /host/); assert.throws(() => act(g, 'p1', { type: 'fill-close' }), /Minimal/);
  act(g, 'p1', { type: 'topic' }); assert.notEqual(g.fill.topic, topic); assert.deepEqual(g.fill.words, {});
  act(g, 'p1', { type: 'topic', name: ' Warung di Tebet ' }); assert.equal(g.fill.topic, 'Warung di Tebet');
  for (let i = 0; i < 100; i++) act(g, 'p1', { type: 'topic' });
  put('p1', 1, 'a,b,c,d'); put('p2', 2, 'e,f,g,h');
  act(g, 'p1', { type: 'fill-close' }); assert.equal(g.phase, 'reveal'); assert.equal(g.r.words.length, 8, 'the host need not wait for everyone');
});

test('homemade cards: the same card again brings another word, and leaving never leaves it stuck', () => {
  const g = homemade(3); fillAll(g); const words = g.card.words, had = new Set();
  for (let i = 0; i < words.length; i++) {
    had.add(g.r.secrets[0]); lookAll(g); clueAll(g); act(g, 'p1', { type: 'vote-open' }); voteAll(g, g.r.order.find(x => x !== g.r.imp));
    if (g.phase === 'over') { act(g, 'p1', { type: 'again' }); }
    act(g, 'p1', { type: 'start', same: true }); assert.equal(g.phase, 'reveal'); assert.deepEqual(g.r.words, words);
  }
  assert.equal(had.size, words.length, 'every word gets its turn before one comes back');
  act(g, 'p1', { type: 'swap' }); assert.equal(g.phase, 'fill', 'a new topic starts an empty card'); assert.deepEqual(g.fill.words, {});
  assert.deepEqual(resume(JSON.parse(JSON.stringify(g))), g);
  let h = homemade(4); for (const p of present(h).slice(0, 3)) act(h, p.client, { type: 'put', id: p.id, text: [1, 2, 3, 4].map(i => `${p.id}x${i}`).join() });
  leave(h, 4); assert.equal(h.phase, 'reveal'); h = homemade(3); leave(h, 3); assert.equal(h.phase, 'lobby');
  h = table(3); act(h, 'p1', { type: 'mode', mode: 'custom' }); act(h, 'p1', { type: 'start', same: true }); assert.equal(h.phase, 'fill', 'no card yet, so make one');
});

test('whoever comes in halfway watches the round, and plays the next one', () => {
  const g = table(3); act(g, 'p1', { type: 'start' });
  act(g, 'p4', { type: 'add', name: 'Telat' });
  assert.deepEqual(view(g, 'p4').r.cards, {}, 'no card'); assert.ok(!g.r.order.includes(4)); assert.equal(g.r.order.length, 3);
  lookAll(g); clueAll(g); act(g, 'p1', { type: 'vote-open' });
  assert.throws(() => act(g, 'p4', { type: 'vote', id: 4, for: 1 }), /ronde berikutnya/);
  voteAll(g, g.r.order.find(i => i !== g.r.imp));
  assert.equal(g.players[3].score, 0, 'and no points');
  act(g, 'p1', { type: 'start' }); assert.ok(g.r.order.includes(4)); assert.ok(view(g, 'p4').r.cards[4]);
  // Halfway through a vote or a card everyone writes, there is still a place.
  let h = table(3, 'vote'); act(h, 'p1', { type: 'start' }); act(h, 'p4', { type: 'add', name: 'Telat' }); act(h, 'p4', { type: 'pick', n: 0 }); assert.equal(h.phase, 'pick');
  h = homemade(3); act(h, 'p4', { type: 'add', name: 'Telat' }); assert.equal(h.phase, 'fill'); fillAll(h); assert.equal(h.phase, 'reveal'); assert.equal(h.r.order.length, 4);
});

test('the host can go on without someone whose phone is gone, and they can come back', () => {
  const g = table(5); act(g, 'p1', { type: 'start' }); lookAll(g);
  while (turnOf(g) === g.r.imp || turnOf(g) === 1) act(g, owner(g, turnOf(g)), { type: 'clue', id: turnOf(g), word: 'x' });
  const lost = turnOf(g), phone = owner(g, lost), name = g.players.find(p => p.id === lost).name;
  assert.throws(() => act(g, 'p' + (lost === 2 ? 3 : 2), { type: 'drop', id: lost }), /host/); assert.throws(() => act(g, 'p1', { type: 'drop', id: 1 }), /pemain lain/); assert.throws(() => act(g, 'p1', { type: 'drop', id: 99 }), /pemain lain/);
  act(g, 'p1', { type: 'drop', id: lost });
  assert.equal(g.phase, 'clues'); assert.notEqual(turnOf(g), lost, 'the next one is up'); assert.equal(present(g).length, 4);
  const had = g.players.find(p => p.id === lost).score = 1;
  assert.throws(() => act(g, 'other', { type: 'add', name }), /udah dipakai/, 'nobody else can take the name');
  act(g, phone, { type: 'add', name: name.toUpperCase() });
  assert.equal(g.players.length, 5); assert.equal(present(g).find(p => p.id === lost).score, had, 'same seat, same points');
  // Without the intel there is nothing left to find.
  const h = table(4); do { act(h, 'p1', { type: 'start' }); if (h.r.imp === 1) act(h, 'p1', { type: 'lobby' }); } while (h.phase === 'lobby');
  act(h, 'p1', { type: 'drop', id: h.r.imp }); assert.equal(h.r.outcome, 'void'); assert.ok(h.players.every(p => !p.score));
});

test('the prizes at the end: only what stands out, and a new game starts without them', () => {
  const g = table(5), count = { sharp: {}, blamed: {}, slick: {} }, plus = (kind, id) => { count[kind][id] = (count[kind][id] || 0) + 1; }; act(g, 'p1', { type: 'start' });
  for (let i = 0; g.phase !== 'over'; i++) {   // everyone always blames whoever came first, or second if they are first
    if (i) act(g, 'p1', { type: 'start' });
    lookAll(g); clueAll(g); act(g, 'p1', { type: 'vote-open' });
    assert.equal(view(g, 'p1').awards, undefined, 'not before the end');
    for (const id of g.r.order) { const on = id === 1 ? 2 : 1; if (on === g.r.imp) plus('sharp', id); else plus('blamed', on); act(g, owner(g, id), { type: 'vote', id, for: on }); }
    while (g.phase === 'guess') act(g, owner(g, g.r.imp), { type: 'guess', word: [...Array(16).keys()].find(w => !g.r.secrets.includes(w) && !g.r.guesses.includes(w)) });
    if (g.r.outcome === 'escaped') plus('slick', g.r.imp);
  }
  const got = Object.fromEntries(view(g, 'p3').awards.map(a => [a.kind, a]));
  for (const [kind, least] of [['sharp', 2], ['blamed', 2], ['slick', 1]]) {   // the same sums, made here
    const n = Math.max(0, ...Object.values(count[kind])), ids = Object.keys(count[kind]).filter(id => count[kind][id] === n).map(Number);
    assert.deepEqual(got[kind], n >= least && ids.length <= 2 ? { kind, n, ids } : undefined, kind);
  }
  assert.ok(!got.slick?.ids.includes(1), 'nobody slips away with four votes against them');
  act(g, 'p1', { type: 'again' }); assert.ok(g.players.every(p => !p.deeds && !p.score)); assert.equal(view(g, 'p1').awards, undefined);
});

test('a shared screen: no seat, no secrets, and it can run the game', async t => {
  const port = 3993, dir = mkdtempSync(join(tmpdir(), 'sopointel-tv-')), s = spawn(process.execPath, ['server.js'], { env: env({ PORT: port, DATA: dir }) });
  t.after(() => { s.kill(); rmSync(dir, { recursive: true, force: true }); });
  await new Promise(r => s.stdout.once('data', r));
  const post = async (path, d) => { const r = await fetch(`http://127.0.0.1:${port}/api/${path}`, { method: 'POST', body: JSON.stringify(d) }); return { status: r.status, ...await r.json() }; };
  const TV = 'e'.repeat(32), T = ['a', 'b', 'c', 'd'].map(c => c.repeat(32)), open = await post('create', { token: TV, screen: true }), { code } = open;
  assert.equal(open.status, 200); assert.deepEqual(open.players, []); assert.ok(open.tv && open.screen && open.host);
  const move = (token, action) => post('act', { token, code, action }), look = token => post('poll', { token, code, rev: 0 });
  assert.equal((await move(TV, { type: 'start' })).status, 409, 'not without players');
  for (const [i, name] of ['Ana', 'Budi', 'Citra', 'Dedi'].entries()) await move(T[i], { type: 'add', name });
  let v = await look(T[0]); assert.ok(v.host && v.screen && !v.tv, 'the first phone is the host too'); assert.ok(!(await look(T[1])).host);
  assert.equal((await move(T[1], { type: 'choose', by: 'random' })).status, 409); assert.equal((await move(TV, { type: 'choose', by: 'vote' })).status, 200);
  v = await move(TV, { type: 'start' }); assert.equal(v.phase, 'pick'); assert.equal((await move(TV, { type: 'pick', n: 0 })).status, 409, 'it has no vote');
  assert.equal((await move(TV, { type: 'redraw' })).status, 200, 'but it can ask for other topics');
  v = await move(TV, { type: 'pick-close' }); assert.equal(v.phase, 'reveal');
  // Nothing on the big screen gives anybody away, from the deal to the vote.
  const clean = v => { assert.deepEqual(v.r.cards, {}); for (const k of ['imp', 'secrets', 'secret', 'answers', 'decoys', 'votes', 'by']) assert.equal(v.r[k], undefined, k); assert.ok(!T.some(x => JSON.stringify(v).includes(x))); };
  clean(v); for (const [i, id] of [1, 2, 3, 4].entries()) assert.equal((await move(T[i], { type: 'seen', id })).status, 200);
  assert.equal((await move(TV, { type: 'seen', id: 1 })).status, 409, 'and it can’t play for anyone');
  for (v = await look(TV); v.phase === 'clues'; v = await look(TV)) { clean(v); await move(T[v.r.turn - 1], { type: 'clue', id: v.r.turn, word: 'hm' }); }
  clean(v); v = await move(TV, { type: 'vote-open' }); for (const i of [0, 1, 2]) await move(T[i], { type: 'vote', id: i + 1, for: i ? 1 : 2 }); v = await look(TV); clean(v); assert.deepEqual([...v.r.voted].sort(), [1, 2, 3]);
  await move(T[3], { type: 'vote', id: 4, for: 1 }); v = await look(TV);
  if (v.phase === 'guess') for (let w = 0; (v = await look(TV)).phase === 'guess'; w++) await move(T[v.r.imp - 1], { type: 'guess', word: w });
  assert.ok(v.r.outcome); assert.equal((await move(TV, { type: 'start' })).status, 200);
  // Another laptop may look in as well, and sees no more than the first.
  v = await look('f'.repeat(32)); assert.ok(!v.tv && !v.host); if (v.r) clean(v);
  const key = readFileSync(join(dir, 'key.txt'), 'utf8').trim(), [d] = Object.values((await post('masukan', { key })).days); assert.deepEqual(d.rounds, { screen: 1 }); assert.deepEqual(d.games, { screen: 1 });
  // Everybody out? The next phone in is the host.
  await move(TV, { type: 'lobby' }); for (const [i, id] of [1, 2, 3, 4].entries()) await move(T[i], { type: 'remove', id }); await move(T[2], { type: 'add', name: 'Citra' }); assert.ok((await look(T[2])).host);
});

test('the code on the big screen leads to the room', async () => {
  const { dots, qr } = await import('./public/qr.js'), rows = dots('https://sopointel.akmalariq.dev/#ABCD');
  assert.equal(createHash('sha256').update(rows.map(r => r.join('')).join('')).digest('hex'), '7e7a0067fe28e1c715d9846399d68436641d3c7f814c31252a024661a57ca5cb');
  assert.match(qr('https://sopointel.akmalariq.dev/#ABCD', 'Kode <QR>'), /^<svg[^>]*role="img"/); assert.notDeepEqual(dots('https://sopointel.akmalariq.dev/#ABCE'), rows);
});

test('the pages to read: true numbers, links that lead somewhere, and nothing that spoils the game', async t => {
  const port = 3990, s = spawn(process.execPath, ['server.js'], { env: env({ PORT: port }) });
  t.after(() => s.kill());
  await new Promise(r => s.stdout.once('data', r));
  const seen = new Map(), get = async path => {
    if (!seen.has(path)) { const r = await fetch(`http://127.0.0.1:${port}${path}`, { redirect: 'manual' }); seen.set(path, { status: r.status, type: r.headers.get('content-type'), to: r.headers.get('location'), text: await r.text() }); }
    return seen.get(path);
  };
  // The sitemap names every page to read and nothing else, and robots.txt says where it is.
  const map = await get('/sitemap.xml'), listed = [...map.text.matchAll(/<loc>([^<]+)<\/loc><lastmod>\d{4}-\d\d-\d\d<\/lastmod>/g)].map(m => m[1]);
  assert.equal(map.type, 'application/xml; charset=utf-8'); assert.deepEqual(listed, ['/', ...Object.keys(PAGES)].map(p => SITE + p));
  assert.ok((await get('/robots.txt')).text.includes(`Sitemap: ${SITE}/sitemap.xml`));
  assert.match((await get('/masukan')).text, /<meta name="robots" content="noindex/, 'the private page stays out of it');

  const titles = [];
  for (const url of listed) {
    const path = url.slice(SITE.length), { status, type, text } = await get(path), one = re => { const m = [...text.matchAll(re)]; assert.equal(m.length, 1, `${path} ${re}`); return m[0][1]; };
    assert.equal(status, 200); assert.equal(type, 'text/html; charset=utf-8');
    const title = one(/<title>([^<]+)<\/title>/g), about = one(/<meta name="description" content="([^"]+)"/g);
    assert.ok(title.length <= 65 && about.length >= 90 && about.length <= 170, `${path}: ${title.length}, ${about.length}`); titles.push(title);
    assert.equal(one(/<link rel="canonical" href="([^"]+)"/g), url);
    for (const [, json] of text.matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g)) assert.equal(JSON.parse(json)['@context'], 'https://schema.org');
    for (const [, to] of text.matchAll(/ href="(\/[^"]*)"/g)) assert.equal((await get(to)).status, 200, `${path} to ${to}`);
    if (path === '/') continue;
    one(/<h1[^>]*>([^<]+)</g); assert.ok(!/undefined|NaN|\[object|%other%/.test(text), path); assert.ok(text.includes('url("data:image/svg'), 'the lights are still found in index.html');
    for (const [, id] of text.matchAll(/ href="#([^"]+)"/g)) assert.equal(text.split(` id="${id}"`).length, 2, id);
    assert.deepEqual([(await get(path + '/')).status, (await get(path + '/')).to], [301, path]);
  }
  assert.equal(new Set(titles).size, 3);

  // The first page says what this is before any script has run, with the real numbers.
  const first = (await get('/')).text, still = first.slice(first.indexOf('<div id="app">'), first.indexOf('<script type="module">'));
  for (const p of Object.keys(PAGES)) assert.ok(still.includes(` href="${p}"`), p);
  for (const [, n] of first.matchAll(/(\d+) topik/g)) assert.equal(+n, TOPICS.length);
  for (const [, a, b] of first.matchAll(/(\d+) sampai (\d+) orang/g)) assert.deepEqual([+a, +b], [MIN, MAX]);

  // Every word is on the list. The pairs are other ones than in the game, so nobody can look up their opponent's word.
  const list = (await get('/kata-impostor')).text, plain = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), both = ws => ws.map(w => w.toLowerCase()).sort().join('/'), secret = new Set(PAIRS.map(p => both(p.words)));
  for (const x of TOPICS) for (const i of [0, 4, 8, 12]) assert.ok(list.includes(`<li>${x.words.slice(i, i + 4).map(plain).join(', ')}</li>`), x.name);
  assert.deepEqual(Object.keys(PAPER).sort(), Object.keys(CATS).sort());
  const paper = Object.values(PAPER).flat(); assert.equal(new Set(paper.map(both)).size, paper.length, 'no pair twice');
  for (const p of paper) assert.ok(p.length === 2 && p[0] !== p[1] && !secret.has(both(p)), p.join());
  assert.ok(list.includes(`>${paper.length} pasangan kata undercover<`));
});

test('a new page never runs with old scripts: each is called by its fingerprint', async t => {
  const port = 3989, at = `http://127.0.0.1:${port}`, s = spawn(process.execPath, ['server.js'], { env: env({ PORT: port }) });
  t.after(() => s.kill());
  await new Promise(r => s.stdout.once('data', r));
  const used = [...(await (await fetch(at)).text()).matchAll(/ from '\.(\/[^']+)'/g)].map(m => m[1]);
  assert.ok(used.some(u => u.startsWith('/engine.js?v=')), used.join());
  for (const u of used) {
    const r = await fetch(at + u), js = await r.text();
    assert.equal(r.status, 200, u); assert.equal(u.split('?v=')[1], createHash('sha256').update(js).digest('hex').slice(0, 10), u);
    assert.doesNotMatch(js, /^import\b|\bimport\(/m, `${u} loads another script, whose address would need a fingerprint too`);
  }
});
