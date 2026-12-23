// Pura-pura tahu server: static files plus rooms held in memory. No dependencies, Node 20+.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { newGame, act, view } from './public/engine.js';

const PORT = process.env.PORT || 3000;
const HOLD = 25_000;          // how long a poll waits for news
const AWAY = 40_000;          // a phone unseen this long counts as offline
const IDLE = 3 * 3600_000;    // rooms close after three quiet hours
const MAX_ROOMS = 1000;
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

const file = (name, type) => ({ type, body: readFileSync(new URL(`./public/${name}`, import.meta.url)) });
const FILES = {
  '/': file('index.html', 'text/html; charset=utf-8'),
  '/engine.js': file('engine.js', 'text/javascript; charset=utf-8'),
};
const HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'",
};

const rooms = new Map();
const hits = new Map();

// Shared budget per address for making rooms and for wrong codes, so codes can't be scanned.
function limited(ip, cost) {
  const now = Date.now();
  let h = hits.get(ip);
  if (!h || h.until < now) hits.set(ip, h = { n: 0, until: now + 10 * 60_000 });
  h.n += cost;
  return h.n > 60;
}

function roomCode() {
  for (;;) {
    const c = [...crypto.getRandomValues(new Uint8Array(4))].map(b => LETTERS[b % LETTERS.length]).join('');
    if (!rooms.has(c)) return c;
  }
}

const online = room => client => Date.now() - (room.seen.get(client) || 0) < AWAY;
const show = (room, client) => ({ code: room.code, ...view(room.game, client, online(room)) });
function wake(room) {
  for (const w of [...room.waiting]) w();
}

function send(res, status, body) {
  if (res.writableEnded || res.destroyed) return;
  res.writeHead(status, { ...HEADERS, 'content-type': 'application/json', 'cache-control': 'no-store' });
  res.end(JSON.stringify(body));
}

async function body(req) {
  let s = '';
  for await (const chunk of req) {
    s += chunk;
    if (s.length > 4096) throw new Error('Too much data.');
  }
  return JSON.parse(s);
}

async function api(path, req, res) {
  const ip = req.headers['cf-connecting-ip'] || req.socket.remoteAddress;
  let q;
  try { q = await body(req); } catch { return send(res, 400, { error: 'Bad request.' }); }
  const client = String(q?.token ?? '');
  if (!/^[a-f0-9]{32}$/.test(client)) return send(res, 400, { error: 'Bad request.' });

  if (path === '/api/create') {
    if (limited(ip, 3)) return send(res, 429, { error: 'Too many rooms from here. Try again in ten minutes.' });
    if (rooms.size >= MAX_ROOMS) return send(res, 503, { error: 'All rooms are busy. Try again later.' });
    const room = { code: roomCode(), game: newGame(client), seen: new Map([[client, Date.now()]]), waiting: new Set(), used: Date.now(), was: '' };
    try { act(room.game, client, { type: 'add', name: q.name }); } catch (e) { return send(res, 409, { error: e.message }); }
    rooms.set(room.code, room);
    return send(res, 200, show(room, client));
  }

  const room = rooms.get(String(q.code ?? '').toUpperCase());
  if (!room) {
    if (limited(ip, 1)) return send(res, 429, { error: 'Too many wrong codes. Try again in ten minutes.' });
    return send(res, 404, { error: 'No room has that code. It may have closed.' });
  }
  const member = () => room.game.players.some(p => p.client === client);

  if (path === '/api/act') {
    try { act(room.game, client, q.action); } catch (e) { return send(res, 409, { error: e.message }); }
    room.used = Date.now();
    if (member()) room.seen.set(client, Date.now());
    send(res, 200, show(room, client));
    return wake(room);
  }

  // Long poll: answer now if this phone is behind, otherwise wait for a change.
  if (member()) room.seen.set(client, Date.now());
  if (room.game.rev !== q.rev) return send(res, 200, show(room, client));
  if (room.waiting.size > 40) return send(res, 503, { error: 'This room is too busy.' });
  const done = () => {
    clearTimeout(timer);
    room.waiting.delete(done);
    if (member()) room.seen.set(client, Date.now());
    send(res, 200, show(room, client));
  };
  const timer = setTimeout(done, HOLD);
  room.waiting.add(done);
  res.on('close', () => { clearTimeout(timer); room.waiting.delete(done); });
}

setInterval(() => {
  const now = Date.now();
  for (const [ip, h] of hits) if (h.until < now) hits.delete(ip);
  for (const [code, room] of rooms) {
    if (now - room.used > IDLE) { rooms.delete(code); wake(room); continue; }
    const g = room.game, on = online(room);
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
  if (req.method === 'POST' && ['/api/create', '/api/act', '/api/poll'].includes(path)) {
    return void api(path, req, res).catch(e => { console.error(e); send(res, 500, { error: 'Something broke on the server.' }); });
  }
  if (path === '/health') return send(res, 200, { ok: true, rooms: rooms.size });
  const f = (req.method === 'GET' || req.method === 'HEAD') && FILES[path];
  if (!f) return send(res, 404, { error: 'Not found.' });
  res.writeHead(200, { ...HEADERS, 'content-type': f.type, 'cache-control': 'no-cache' });
  res.end(req.method === 'HEAD' ? undefined : f.body);
});
server.listen(PORT, process.env.HOST, () => console.log(`Pura-pura tahu on http://localhost:${PORT}`));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => process.exit(0));
