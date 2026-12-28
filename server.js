// Sopo Intel server: static files plus rooms held in memory. No dependencies, Node 20+.
import { createServer } from 'node:http';
import { readFileSync, readdirSync, mkdirSync, writeFileSync, renameSync, statSync } from 'node:fs';
import { appendFile, readFile, stat } from 'node:fs/promises';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { newGame, act, view, leave, expire, present, MIN, MAX, CATS, TOPICS, PAIRS } from './public/engine.js';
import { nickname, tidy, refuse, says } from './chat.js';
import { pages } from './pages.js';

const PORT = process.env.PORT || 3000;
const PUBLIC = process.env.PUBLIC === 'on';      // rooms with strangers
const PACE = Number(process.env.PACE) || 1;      // tests run the clocks faster
const HOLD = 25_000;          // how long a poll waits for news
const AWAY = 40_000;          // private rooms: a phone unseen this long shows as offline
const QUIET = 30_000;         // public rooms: a phone unseen this long loses its seat
const IDLE = 3 * 3600_000;    // private rooms close after three quiet hours
const BARRED = 3600_000;      // how long someone removed by reports stays out
const MAX_ROOMS = 1000;
const DATA = resolve(process.env.DATA || fileURLToPath(new URL('./data', import.meta.url)));   // the only place this app writes to
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

// Public rooms: seconds to wait at each step. The lobby depends on how many people are there.
const WAIT = { pick: 12, reveal: 20, clues: 30, discuss: 90, vote: 30, tie: 15, guess: 30, result: 20, over: 30 };
const lobbyWait = n => n < MIN ? 0 : n < 5 ? 60 : n < MAX ? 20 : 5;

// Everything in public/ is read once at start and served from memory. Nothing else can be reached.
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', woff2: 'font/woff2', svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', webmanifest: 'application/manifest+json', txt: 'text/plain; charset=utf-8' };
const root = new URL('./public/', import.meta.url), FILES = new Map();
for (const f of readdirSync(root, { recursive: true })) {
  const ext = f.split('.').pop();
  if (TYPES[ext]) FILES.set('/' + f.replaceAll('\\', '/'), { type: TYPES[ext], body: readFileSync(new URL(f, root)), cache: /^(html|js)$/.test(ext) ? 'no-cache' : 'public, max-age=86400' });
}
// Browsers keep scripts for four hours: Cloudflare tells them to, whatever we ask. So the page calls each script by an address
// with its fingerprint in it, and a new page never runs with scripts from the version before.
const print = js => createHash('sha256').update(FILES.get(js).body).digest('hex').slice(0, 10);
for (const f of FILES.values()) if (f.type === TYPES.html) f.body = String(f.body).replace(/ from '\.(\/[\w-]+\.js)'/g, (_, js) => ` from '.${js}?v=${print(js)}'`);
FILES.set('/', FILES.get('/index.html'));
FILES.set('/masukan', FILES.get('/masukan.html'));
// The rules and the list of words, written from the game's own tables, and the sitemap that names them.
for (const [path, f] of pages(new Date(Math.max(...['pages.js', 'public/index.html', 'public/engine.js'].map(f => statSync(new URL(f, import.meta.url)).mtimeMs))).toISOString().slice(0, 10))) FILES.set(path, f);
// The page offers rooms with strangers only when they are switched on.
if (PUBLIC) FILES.get('/').body = String(FILES.get('/').body).replace('<html lang="id">', '<html lang="id" data-public>');
const HEADERS = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'content-security-policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'",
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
  if (rooms.size >= MAX_ROOMS) no('Room lagi penuh semua. Coba lagi nanti.', 503);
  let code;
  do code = [...crypto.getRandomValues(new Uint8Array(4))].map(b => LETTERS[b % LETTERS.length]).join(''); while (rooms.has(code));
  const room = {
    code, game, seen: new Map(), waiting: new Set(), used: Date.now(), was: '',
    // The chat of any room. The running clock, reports and lost seats are for public rooms only.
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
  if (v.open) v.out = room.out.get(client);
  if (seated(room, client)) {
    if (v.open) v.wait = room.ends ? Math.max(0, room.ends - Date.now()) : null;
    v.chat = room.chat.filter(m => m.n > (since || 0));
  }
  return v;
}

/* ---------- chat and public rooms ---------- */
function post(room, message) {
  room.chat.push({ n: ++room.n, ...message });
  if (room.chat.length > 60) room.chat.shift();
}
const tell = (room, text) => post(room, { sys: true, text });

// Every change goes through here, so the chat, the clock and the phones stay in step.
function change(room, fn) {
  const g = room.game, was = { phase: g.phase, round: g.round, clues: g.r?.clues.length || 0, draws: g.pick?.draws || 0 };
  fn();
  // Count each finished round once. Points back at zero means a new game.
  if (!g.round) room.begun = false;
  if (g.r?.outcome && room.counted !== g.r) {
    room.counted = g.r;
    if (tally({ where: g.open ? 'public' : g.screen ? 'screen' : 'room', players: g.r.order.length, mode: g.mode, topic: view(g, '').r.topic, outcome: g.r.outcome, first: !room.begun })) room.begun = true;
  }
  if (g.open) { narrate(room, was); schedule(room); }
  else if (g.r && g.round !== was.round) tell(room, `Ronde ${g.round}`);
  wake(room);
}

function narrate(room, was) {
  const g = room.game, r = g.r, who = id => g.players.find(p => p.id === id);
  if (g.pick?.draws > was.draws) tell(room, 'Topiknya dikocok ulang.');
  if (!r) return;
  const fresh = g.round !== was.round;
  if (fresh) tell(room, `Ronde ${g.round}: ${r.blind ? `topik ${CATS[PAIRS[r.topic].cat]}. Kata satu orang beda tipis, dan nggak ada yang tahu siapa.` : `topik ${TOPICS[r.topic].name}. Satu orang di sini intel.`}`);
  for (const c of r.clues.slice(fresh ? 0 : was.clues)) {
    const p = who(c.id);
    if (c.word) post(room, { clue: true, from: p.id, name: p.name, color: p.color, text: c.word });
    else if (!p.gone) tell(room, `${p.name} nggak kasih petunjuk.`);
  }
  const lap = n => Math.floor(n / r.order.length);
  if (g.phase === 'clues' && !fresh && lap(r.clues.length) > lap(was.clues)) tell(room, `Putaran ${lap(r.clues.length) + 1}. Katanya tetap sama.`);
  if (g.phase === was.phase && !fresh) return;
  if (g.phase === 'discuss') tell(room, 'Semua petunjuk udah masuk. Siapa intelnya?');
  if (g.phase === 'vote') tell(room, 'Waktunya voting.');
  if (r.outcome) tell(room, `${who(r.imp).name} intelnya. Katanya: ${view(g, '').r.answers.join(' dan ')}.`);
}

// A new step starts a new clock. More people arriving can only bring the start forward.
function schedule(room) {
  const g = room.game, n = present(g).length;
  const step = g.phase === 'lobby' ? `lobby ${lobbyWait(n)}` : [g.phase, g.round, g.pick?.draws, g.r?.clues.length, g.r?.named, g.r?.guesses.length].join(' ');
  if (step === room.step) return;
  const wait = (g.phase === 'lobby' ? lobbyWait(n) : WAIT[g.phase]) * 1000 * PACE;
  const sooner = g.phase === 'lobby' && room.step.startsWith('lobby') && room.ends || Infinity;
  room.ends = wait && Math.min(Date.now() + wait, sooner);
  room.step = step;
}

function drop(room, p, why) {
  if (why) room.out.set(p.client, why);
  tell(room, `${p.name} ${{ away: 'kelamaan diem, jadi kursinya dikosongin', reported: 'dikeluarin karena dilaporin' }[why] || 'cabut'}.`);
  leave(room.game, p.id);
}

// Fill a waiting room first, then one already playing, before opening another.
function match(client, code) {
  let room = [...rooms.values()].find(r => r.game.open && seated(r, client));
  if (room) return room;
  if ((barred.get(client) || 0) > Date.now()) no('Lo dikeluarin dari room publik karena dilaporin. Coba lagi sejam lagi.', 403);
  if (code) {
    room = rooms.get(code);
    if (!room?.game.open) no('Room itu udah tutup. Tap lagi buat cari yang lain.', 404);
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
    tell(room, `${name} gabung.`);
  });
  return room;
}

// Nobody may type a word from the card, whoever they are, so a refusal gives nothing away.
// In blind rounds there is no card, and each player is only kept from their own word.
function spoils(room, client, text) {
  const v = view(room.game, client);
  if (!v.r || v.r.outcome) return;
  const words = v.r.blind ? Object.values(v.r.cards).flatMap(c => c.words) : v.r.words;
  if (words.some(w => says(text, w))) return v.r.blind ? 'Itu kata rahasia lo. Kasih petunjuk aja.' : 'Kata itu ada di kartu. Kasih petunjuk aja.';
}

function tooFast(room, client, text) {
  const now = Date.now(), recent = (room.said.get(client) || []).filter(s => now - s.at < 10_000);
  if (recent.length >= 5 || now - (recent.at(-1)?.at || 0) < 600) return 'Pelan-pelan dong.';
  if (recent.some(s => s.text === text)) return 'Barusan lo udah bilang itu.';
  room.said.set(client, [...recent, { at: now, text }]);
}

// Friends talk as they like. Strangers are also filtered. Nobody may type the word, and nobody talks while the intel guesses.
function chat(room, client, a) {
  const g = room.game, me = seated(room, client) || no('Lo udah nggak ada di room ini.');
  if (g.phase === 'guess') no('Chat dijeda selama intel nebak.');
  const text = tidy(a.text, 140) || no('Tulis sesuatu dulu.');
  const why = (g.open ? refuse(text) || spoils(room, client, text) : spoils(room, client, text) && 'Kata itu ada di kartu. Jangan disebut di chat.') || tooFast(room, client, text);
  if (why) no(why);
  post(room, { from: me.id, name: me.name, color: me.color, text });
  wake(room);
}

function publicMove(room, client, a) {
  const g = room.game, me = seated(room, client) || no('Lo udah nggak ada di room ini.');
  switch (a?.type) {
    case 'clue': {
      const word = tidy(a.word, 24) || no('Tulis satu kata dulu.');
      const why = refuse(word) || spoils(room, client, word);
      if (why) no(why);
      return change(room, () => act(g, client, { type: 'clue', id: a.id, word }));
    }
    case 'report': {
      const p = present(g).find(p => p.id === a.id);
      if (!p || p === me) no('Pemain itu udah cabut.');
      const by = room.reports.get(p.client) || new Set();
      if (by.has(client)) no('Lo udah ngelaporin dia.');
      room.reports.set(p.client, by.add(client));
      // The log is the only place chat is kept, and only for people who get reported.
      console.log(JSON.stringify({ report: new Date().toISOString(), room: room.code, player: p.name, reports: by.size, said: room.chat.filter(m => m.from === p.id).slice(-8).map(m => m.text) }));
      if (by.size < Math.max(2, Math.ceil((present(g).length - 1) / 2))) return;
      barred.set(p.client, Date.now() + BARRED);
      return change(room, () => drop(room, p, 'reported'));
    }
    case 'leave': return change(room, () => drop(room, me));
    case 'pick': case 'redraw': case 'seen': case 'ready': case 'vote': case 'tie': case 'guess': return change(room, () => act(g, client, a));
    default: no('Langkahnya nggak dikenal.');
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

/* ---------- feedback ---------- */
// What players write goes into one file, a line each: their answers, the last round and the time. No names, addresses or phone tokens.
// /masukan shows it to whoever has the key. The key is made on the first start and kept next to the file.
const BOX = join(DATA, 'feedback.jsonl'), BOX_FULL = 2_000_000;
let KEY = '';
try {
  mkdirSync(DATA, { recursive: true, mode: 0o700 });
  try { KEY = readFileSync(join(DATA, 'key.txt'), 'utf8').trim(); } catch {}
  if (KEY.length < 20) writeFileSync(join(DATA, 'key.txt'), (KEY = randomBytes(18).toString('base64url')) + '\n', { mode: 0o600 });
} catch (e) { console.error(`Feedback can't be saved: ${e.message}`); }

async function feedback(q) {
  const rate = [1, 2, 3].includes(q.rate) ? q.rate : 0, text = tidy(q.text, 600), about = tidy(q.about, 160);
  if (!rate && !text) no('Pilih satu atau tulis sesuatu dulu.', 400);
  if ((await stat(BOX).catch(() => ({ size: 0 }))).size > BOX_FULL) no('Kotak masukannya lagi penuh. Coba lagi lain kali.', 503);
  await appendFile(BOX, JSON.stringify({ at: new Date().toISOString(), rate, text, about }) + '\n', { mode: 0o600 })
    .catch(e => { console.error(`Feedback wasn't saved: ${e.message}`); no('Masukannya gagal kesimpen. Coba lagi nanti.', 500); });
}
async function allFeedback(key) {
  const a = Buffer.from(String(key ?? '')), b = Buffer.from(KEY);
  if (!KEY || a.length !== b.length || !timingSafeEqual(a, b)) no('Kuncinya salah.', 403);
  const lines = (await readFile(BOX, 'utf8').catch(() => '')).split('\n').filter(Boolean);
  return lines.flatMap(l => { try { return [JSON.parse(l)]; } catch { return []; } }).reverse();
}

/* ---------- how much it is played ---------- */
// Totals per day in Jakarta, and nothing about who: no names, addresses, phone tokens or room codes.
const BOOK = join(DATA, 'stats.json'), NAMES = new Set(TOPICS.map(t => t.name));
let days = {}, unsaved = null;
try { days = JSON.parse(readFileSync(BOOK, 'utf8')); } catch (e) {
  // A damaged file is set aside, not written over.
  if (e.code !== 'ENOENT') { console.error(`Stats can't be read: ${e.message}`); try { renameSync(BOOK, `${BOOK}.${Date.now()}.bad`); } catch {} }
}
function save() {
  if (!unsaved) return;
  clearTimeout(unsaved); unsaved = null;
  try { writeFileSync(BOOK + '.new', JSON.stringify(days), { mode: 0o600 }); renameSync(BOOK + '.new', BOOK); } catch (e) { console.error(`Stats weren't saved: ${e.message}`); }
}
// One finished round. Only values from these lists are ever kept. Rounds that broke off are not counted.
function tally({ where, players, mode, topic, outcome, first }) {
  if (!['phone', 'room', 'screen', 'public'].includes(where) || !['classic', 'blind', 'custom'].includes(mode) || !['escaped', 'stolen', 'caught'].includes(outcome)
    || !Number.isInteger(players) || players < MIN || players > MAX || (mode === 'classic' && !NAMES.has(topic))) return false;
  const day = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Jakarta' });
  const d = days[day] ??= { games: {}, rounds: {}, players: {}, modes: {}, outcomes: {}, topics: {} }, add = (part, key) => { d[part][key] = (d[part][key] || 0) + 1; };
  if (first) { add('games', where); add('players', players); }
  add('rounds', where); add('modes', mode); add('outcomes', outcome);
  if (mode === 'classic') add('topics', topic);
  unsaved ??= setTimeout(save, 3000);
  return true;
}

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
    if (s.length > 4096) no('Datanya kebanyakan.', 400);
  }
  try { return JSON.parse(s); } catch { no('Permintaannya nggak valid.', 400); }
}

async function api(path, req, res) {
  const ip = req.headers['cf-connecting-ip'] || req.socket.remoteAddress;
  const q = await body(req);
  if (path === '/api/feedback') {
    if (limited(ip, 'feedback', 20)) no('Kebanyakan masukan dari sini. Coba lagi sepuluh menit lagi.', 429);
    await feedback(q ?? {});
    return send(res, 200, { ok: true });
  }
  if (path === '/api/masukan') {
    if (limited(ip, 'masukan', 60)) no('Kebanyakan nyoba dari sini. Tunggu sepuluh menit.', 429);
    const all = await allFeedback(q?.key), open = [...rooms.values()];
    return send(res, 200, { all, days, topics: TOPICS.length, now: { rooms: open.length, players: open.reduce((n, r) => n + present(r.game).filter(p => online(r, AWAY)(p.client)).length, 0) } });
  }
  // One-phone games never touch the server, so the page reports each finished round itself.
  if (path === '/api/count') {
    if (limited(ip, 'count', 60)) no('Kebanyakan dari sini.', 429);
    const ok = tally({ where: 'phone', players: q?.players, mode: q?.mode, topic: q?.topic, outcome: q?.outcome, first: q?.first === true });
    return send(res, ok ? 200 : 400, { ok });
  }
  const client = String(q?.token ?? '');
  if (!/^[a-f0-9]{32}$/.test(client)) no('Permintaannya nggak valid.', 400);
  const code = String(q.code ?? '').toUpperCase();

  if (path === '/api/create') {
    if (limited(ip, 'create', 30)) no('Kebanyakan bikin room dari sini. Coba lagi sepuluh menit lagi.', 429);
    // A shared screen opens a room without sitting in it. The first phone to join is the host.
    const game = q.screen === true ? newGame(null, false, client) : newGame(client);
    if (!game.screen) act(game, client, { type: 'add', name: q.name });
    const room = openRoom(game);
    room.seen.set(client, Date.now());
    return send(res, 200, show(room, client));
  }

  if (path === '/api/match') {
    if (!PUBLIC) no('Room publik lagi ditutup.', 403);
    if (limited(ip, 'match', 120)) no('Kebanyakan nyoba dari sini. Tunggu sepuluh menit.', 429);
    return send(res, 200, show(match(client, code), client));
  }

  const room = rooms.get(code);
  if (!room) {
    if (limited(ip, 'code', 60)) no('Kebanyakan salah kode. Coba lagi sepuluh menit lagi.', 429);
    no('Nggak ada room dengan kode itu. Mungkin udah tutup.', 404);
  }
  const here = () => { if (seated(room, client) || client === room.game.screen) room.seen.set(client, Date.now()); };

  if (path === '/api/act') {
    if (q.action?.type === 'chat') chat(room, client, q.action);
    else if (room.game.open) publicMove(room, client, q.action);
    else change(room, () => act(room.game, client, q.action));
    room.used = Date.now();
    here();
    return send(res, 200, show(room, client, q.chat));
  }

  // Long poll: answer now if this phone is behind, otherwise wait for a change.
  here();
  if (room.game.rev !== q.rev || (room.n > (q.chat || 0) && seated(room, client))) return send(res, 200, show(room, client, q.chat));
  if (room.waiting.size > 40) no('Room ini lagi terlalu rame.', 503);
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
  if (req.method === 'POST' && ['/api/create', '/api/match', '/api/act', '/api/poll', '/api/feedback', '/api/masukan', '/api/count'].includes(path)) {
    return void api(path, req, res).catch(e => {
      // The engine and `no` throw plain Errors meant for players. Anything else is a bug.
      if (e.constructor !== Error) console.error(e);
      send(res, e.constructor === Error ? e.status || 409 : 500, { error: e.constructor === Error ? e.message : 'Servernya lagi error. Coba lagi.' });
    });
  }
  if (path === '/api/public') {
    const open = [...rooms.values()].filter(r => r.game.open);
    return send(res, 200, { open: PUBLIC, people: open.reduce((n, r) => n + present(r.game).length, 0) });
  }
  if (path === '/health') return send(res, 200, { ok: true, rooms: rooms.size });
  const f = (req.method === 'GET' || req.method === 'HEAD') && FILES.get(path);
  if (!f && path !== '/' && FILES.has(path.replace(/\/$/, ''))) return void res.writeHead(301, { ...HEADERS, location: path.slice(0, -1) }).end();
  if (!f) return send(res, 404, { error: 'Nggak ketemu.' });
  res.writeHead(200, { ...HEADERS, 'content-type': f.type, 'cache-control': f.cache });
  res.end(req.method === 'HEAD' ? undefined : f.body);
});
server.listen(PORT, process.env.HOST, () => console.log(`Sopo Intel on http://localhost:${PORT}`));
for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { save(); process.exit(0); });
