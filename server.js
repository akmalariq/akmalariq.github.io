// Sopo Intel server: static files plus rooms held in memory. No dependencies, Node 20+.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { newGame, act, view, leave, expire, present, MIN, MAX } from './public/engine.js';
import { nickname, tidy, refuse, says } from './chat.js';

const PORT = process.env.PORT || 3000;
const PUBLIC = process.env.PUBLIC === 'on';      // rooms with strangers
const PACE = Number(process.env.PACE) || 1;      // tests run the clocks faster
const HOLD = 25_000;          // how long a poll waits for news
const AWAY = 40_000;          // private rooms: a phone unseen this long shows as offline
const QUIET = 30_000;         // public rooms: a phone unseen this long loses its seat
const IDLE = 3 * 3600_000;    // private rooms close after three quiet hours
const BARRED = 3600_000;      // how long someone removed by reports stays out
const MAX_ROOMS = 1000;
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

// Public rooms: seconds to wait at each step. The lobby depends on how many people are there.
const WAIT = { reveal: 20, clues: 30, discuss: 90, vote: 30, tie: 15, guess: 30, result: 20, over: 30 };
const lobbyWait = n => n < MIN ? 0 : n < 5 ? 60 : n < MAX ? 20 : 5;

const file = (name, type) => ({ type, body: readFileSync(new URL(`./public/${name}`, import.meta.url)) });
const FILES = {
  '/': file('index.html', 'text/html; charset=utf-8'),
  '/engine.js': file('engine.js', 'text/javascript; charset=utf-8'),
};
// The page offers rooms with strangers only when they are switched on.
if (PUBLIC) FILES['/'].body = String(FILES['/'].body).replace('<html lang="en">', '<html lang="en" data-public>');
const HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'",
};

const rooms = new Map();
const hits = new Map();
const barred = new Map();     // phones removed by reports, until when
const no = (message, status = 409) => { throw Object.assign(new Error(message), { status }); };

// A budget per address for each kind of request, renewed every ten minutes.
function limited(ip, kind, max) {
  const now = Date.now(), key = `${kind} ${ip}`;
  let h = hits.get(key);
  if (!h || h.until < now) hits.set(key, h = { n: 0, until: now + 10 * 60_000 });
  return ++h.n > max;
}

/* ---------- rooms ---------- */
function openRoom(game) {
  if (rooms.size >= MAX_ROOMS) no('All rooms are busy. Try again later.', 503);
  let code;
  do code = [...crypto.getRandomValues(new Uint8Array(4))].map(b => LETTERS[b % LETTERS.length]).join(''); while (rooms.has(code));
  const room = {
    code, game, seen: new Map(), waiting: new Set(), used: Date.now(), was: '',
    // Public rooms only: the chat, the running clock, and who reported or lost their seat.
    chat: [], n: 0, step: '', ends: 0, said: new Map(), reports: new Map(), out: new Map(),
  };
  rooms.set(code, room);
  return room;
}

const online = (room, ms) => client => [...room.waiting].some(w => w.client === client) || Date.now() - (room.seen.get(client) || 0) < ms;
const seated = (room, client) => present(room.game).find(p => p.client === client);
const wake = room => { for (const w of [...room.waiting]) w.done(); };

function show(room, client, since) {
  const v = { code: room.code, ...view(room.game, client, online(room, AWAY)) };
  if (v.open) {
    v.out = room.out.get(client);
    if (seated(room, client)) {
      v.wait = room.ends ? Math.max(0, room.ends - Date.now()) : null;
      v.chat = room.chat.filter(m => m.n > (since || 0));
    }
  }
  return v;
}

/* ---------- public rooms ---------- */
function post(room, message) {
  room.chat.push({ n: ++room.n, ...message });
  if (room.chat.length > 60) room.chat.shift();
}
const tell = (room, text) => post(room, { sys: true, text });

// Every change goes through here, so the chat, the clock and the phones stay in step.
function change(room, fn) {
  const g = room.game, was = { phase: g.phase, round: g.round, clues: g.r?.clues.length || 0 };
  fn();
  if (g.open) { narrate(room, was); schedule(room); }
  wake(room);
}

function narrate(room, was) {
  const g = room.game, r = g.r, who = id => g.players.find(p => p.id === id);
  if (!r) return;
  const fresh = g.round !== was.round;
  if (fresh) tell(room, `Round ${g.round}. ${r.blind ? 'One of you has a different word, and nobody knows who.' : 'One of you is the intel and knows it.'}`);
  for (const c of r.clues.slice(fresh ? 0 : was.clues)) {
    const p = who(c.id);
    if (c.word) post(room, { clue: true, from: p.id, name: p.name, color: p.color, text: c.word });
    else if (!p.gone) tell(room, `${p.name} gave no clue.`);
  }
  if (g.phase === was.phase && !fresh) return;
  if (g.phase === 'discuss') tell(room, 'All the clues are in. Who is the intel?');
  if (g.phase === 'vote') tell(room, 'Time to vote.');
  if (r.outcome) tell(room, `${who(r.imp).name} was the intel. The word was ${view(g, '').r.word}.`);
}

// A new step starts a new clock. More people arriving can only bring the start forward.
function schedule(room) {
  const g = room.game, n = present(g).length;
  const step = g.phase === 'lobby' ? `lobby ${lobbyWait(n)}` : [g.phase, g.round, g.r.clues.length, g.r.guesses.length].join(' ');
  if (step === room.step) return;
  const wait = (g.phase === 'lobby' ? lobbyWait(n) : WAIT[g.phase]) * 1000 * PACE;
  const sooner = g.phase === 'lobby' && room.step.startsWith('lobby') && room.ends || Infinity;
  room.ends = wait && Math.min(Date.now() + wait, sooner);
  room.step = step;
}

function drop(room, p, why) {
  if (why) room.out.set(p.client, why);
  tell(room, `${p.name} ${{ away: 'went quiet and lost their seat', reported: 'was removed after reports' }[why] || 'left'}.`);
  leave(room.game, p.id);
}

// Fill a waiting room first, then one already playing, before opening another.
function match(client, code) {
  let room = [...rooms.values()].find(r => r.game.open && seated(r, client));
  if (room) return room;
  if ((barred.get(client) || 0) > Date.now()) no('You were removed from a public room after reports. Try again in an hour.', 403);
  if (code) {
    room = rooms.get(code);
    if (!room?.game.open) no('That room has closed. Tap again to find another.', 404);
  } else {
    const fullest = (waiting, max) => [...rooms.values()]
      .filter(r => r.game.open && (r.game.phase === 'lobby') === waiting && present(r.game).length < max)
      .sort((a, b) => present(b.game).length - present(a.game).length)[0];
    room = fullest(true, MAX) || fullest(false, 8) || openRoom(newGame(null, true));
  }
  change(room, () => {
    const name = nickname(room.game.players.map(p => p.name));
    act(room.game, client, { type: 'add', name });
    room.out.delete(client);
    room.seen.set(client, Date.now());
    tell(room, `${name} joined.`);
  });
  return room;
}

// Nobody may type a word from the card, whoever they are, so a refusal gives nothing away.
// In blind rounds there is no card, and each player is only kept from their own word.
function spoils(room, client, text) {
  const v = view(room.game, client);
  if (!v.r || v.r.outcome) return;
  const words = v.r.blind ? Object.values(v.r.cards).map(c => c.word) : v.r.words;
  if (words.some(w => says(text, w))) return v.r.blind ? 'That’s your secret word. Hint at it instead.' : 'That word is on the card. Hint at it instead.';
}

function tooFast(room, client, text) {
  const now = Date.now(), recent = (room.said.get(client) || []).filter(s => now - s.at < 10_000);
  if (recent.length >= 5 || now - (recent.at(-1)?.at || 0) < 600) return 'Slow down a little.';
  if (recent.some(s => s.text === text)) return 'You just said that.';
  room.said.set(client, [...recent, { at: now, text }]);
}

function publicMove(room, client, a) {
  const g = room.game, me = seated(room, client) || no('You’re no longer in this room.');
  switch (a?.type) {
    case 'chat': {
      if (g.phase === 'guess') no('Chat is paused while the intel guesses.');
      const text = tidy(a.text, 140) || no('Type something first.');
      const why = refuse(text) || spoils(room, client, text) || tooFast(room, client, text);
      if (why) no(why);
      post(room, { from: me.id, name: me.name, color: me.color, text });
      return wake(room);
    }
    case 'clue': {
      const word = tidy(a.word, 24) || no('Type one word first.');
      const why = refuse(word) || spoils(room, client, word);
      if (why) no(why);
      return change(room, () => act(g, client, { type: 'clue', id: a.id, word }));
    }
    case 'report': {
      const p = present(g).find(p => p.id === a.id);
      if (!p || p === me) no('That player has already left.');
      const by = room.reports.get(p.client) || new Set();
      if (by.has(client)) no('You already reported them.');
      room.reports.set(p.client, by.add(client));
      // The log is the only place chat is kept, and only for people who get reported.
      console.log(JSON.stringify({ report: new Date().toISOString(), room: room.code, player: p.name, reports: by.size, said: room.chat.filter(m => m.from === p.id).slice(-8).map(m => m.text) }));
      if (by.size < Math.max(2, Math.ceil((present(g).length - 1) / 2))) return;
      barred.set(p.client, Date.now() + BARRED);
      return change(room, () => drop(room, p, 'reported'));
    }
    case 'leave': return change(room, () => drop(room, me));
    case 'seen': case 'ready': case 'vote': case 'tie': case 'guess': return change(room, () => act(g, client, a));
    default: no('Unknown move.');
  }
}

function tick(room) {
  const g = room.game, here = online(room, QUIET * PACE);
  for (const p of present(g)) if (!here(p.client)) change(room, () => drop(room, p, 'away'));
  if (!present(g).length) { rooms.delete(room.code); return wake(room); }
  if (room.ends && Date.now() >= room.ends) change(room, () => { for (const p of expire(g)) drop(room, p, 'away'); });
}
setInterval(() => {
  for (const room of rooms.values()) if (room.game.open) {
    try { tick(room); } catch (e) { console.error(e); rooms.delete(room.code); wake(room); }
  }
}, 1000 * PACE).unref();

/* ---------- requests ---------- */
function send(res, status, body) {
  if (res.writableEnded || res.destroyed) return;
  res.writeHead(status, { ...HEADERS, 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

async function body(req) {
  let s = '';
  for await (const chunk of req) {
    s += chunk;
    if (s.length > 4096) no('Too much data.', 400);
  }
  try { return JSON.parse(s); } catch { no('Bad request.', 400); }
}

async function api(path, req, res) {
  const ip = req.headers['cf-connecting-ip'] || req.socket.remoteAddress;
  const q = await body(req), client = String(q?.token ?? '');
  if (!/^[a-f0-9]{32}$/.test(client)) no('Bad request.', 400);
  const code = String(q.code ?? '').toUpperCase();

  if (path === '/api/create') {
    if (limited(ip, 'create', 30)) no('Too many rooms from here. Try again in ten minutes.', 429);
    const game = newGame(client);
    act(game, client, { type: 'add', name: q.name });
    const room = openRoom(game);
    room.seen.set(client, Date.now());
    return send(res, 200, show(room, client));
  }

  if (path === '/api/match') {
    if (!PUBLIC) no('Public rooms are closed right now.', 403);
    if (limited(ip, 'match', 120)) no('Too many tries from here. Wait ten minutes.', 429);
    return send(res, 200, show(match(client, code), client));
  }

  const room = rooms.get(code);
  if (!room) {
    if (limited(ip, 'code', 60)) no('Too many wrong codes. Try again in ten minutes.', 429);
    no('No room has that code. It may have closed.', 404);
  }
  const here = () => { if (seated(room, client)) room.seen.set(client, Date.now()); };

  if (path === '/api/act') {
    if (room.game.open) publicMove(room, client, q.action);
    else change(room, () => act(room.game, client, q.action));
    room.used = Date.now();
    here();
    return send(res, 200, show(room, client, q.chat));
  }

  // Long poll: answer now if this phone is behind, otherwise wait for a change.
  here();
  if (room.game.rev !== q.rev || (room.n > (q.chat || 0) && seated(room, client))) return send(res, 200, show(room, client, q.chat));
  if (room.waiting.size > 40) no('This room is too busy.', 503);
  const w = {
    client,
    done() {
      clearTimeout(timer);
      if (!room.waiting.delete(w)) return;
      here();
      send(res, 200, show(room, client, q.chat));
    },
  };
  const timer = setTimeout(w.done, HOLD);
  room.waiting.add(w);
  res.on('close', () => { clearTimeout(timer); if (room.waiting.delete(w)) here(); });
}

setInterval(() => {
  const now = Date.now();
  for (const m of [hits, barred]) for (const [key, v] of m) if ((v.until ?? v) < now) m.delete(key);
  for (const [code, room] of rooms) {
    if (room.game.open) continue;
    if (now - room.used > IDLE) { rooms.delete(code); wake(room); continue; }
    const g = room.game, on = online(room, AWAY);
    // If the host's phone is gone, hand hosting to someone who is here.
    if (!on(g.host)) {
      const next = g.players.find(p => on(p.client));
      if (next) g.host = next.client;
    }
    const is = g.host + g.players.map(p => +on(p.client)).join('');
    if (room.was && room.was !== is) { g.rev++; wake(room); }
    room.was = is;
  }
}, 5000).unref();

const server = createServer((req, res) => {
  const path = req.url.split('?')[0];
  if (req.method === 'POST' && ['/api/create', '/api/match', '/api/act', '/api/poll'].includes(path)) {
    return void api(path, req, res).catch(e => {
      // The engine and `no` throw plain Errors meant for players. Anything else is a bug.
      if (e.constructor !== Error) console.error(e);
      send(res, e.constructor === Error ? e.status || 409 : 500, { error: e.constructor === Error ? e.message : 'Something broke on the server.' });
    });
  }
  if (path === '/api/public') {
    const open = [...rooms.values()].filter(r => r.game.open);
    return send(res, 200, { open: PUBLIC, people: open.reduce((n, r) => n + present(r.game).length, 0) });
  }
  if (path === '/health') return send(res, 200, { ok: true, rooms: rooms.size });
  const f = (req.method === 'GET' || req.method === 'HEAD') && FILES[path];
  if (!f) return send(res, 404, { error: 'Not found.' });
  res.writeHead(200, { ...HEADERS, 'content-type': f.type, 'cache-control': 'no-cache' });
  res.end(req.method === 'HEAD' ? undefined : f.body);
});
server.listen(PORT, process.env.HOST, () => console.log(`Sopo Intel on http://localhost:${PORT}`));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => process.exit(0));
