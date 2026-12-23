// Game rules. Runs unchanged in the browser (one phone) and on the server (rooms).
// A "client" is a phone. A phone can hold one player or several.

export const MIN = 3, MAX = 8, TARGET = 5;

const T = (pack, name, words) => ({ pack, name, words: words.split(',') });
export const TOPICS = [
  T('en', 'Breakfast', 'Toast,Omelette,Cereal,Pancake,Bacon,Yoghurt,Porridge,Waffle,Bagel,Coffee,Jam,Banana,Croissant,Sausage,Honey,Smoothie'),
  T('en', 'At the airport', 'Passport,Runway,Pilot,Suitcase,Gate,Delay,Customs,Duty free,Window seat,Security,Trolley,Jet lag,Taxi,Boarding,Turbulence,Lounge'),
  T('en', 'Jobs', 'Dentist,Chef,Judge,Farmer,Barber,Firefighter,Teacher,Plumber,Actor,Nurse,Lifeguard,Tailor,Referee,Librarian,Detective,Astronaut'),
  T('en', 'Animals', 'Penguin,Giraffe,Octopus,Tiger,Hedgehog,Dolphin,Owl,Camel,Bat,Kangaroo,Crocodile,Snail,Peacock,Sloth,Shark,Rabbit'),
  T('en', 'Around the house', 'Sofa,Fridge,Mirror,Pillow,Ladder,Curtain,Kettle,Doorbell,Carpet,Lamp,Broom,Shower,Clock,Bookshelf,Iron,Attic'),
  T('en', 'Sports', 'Tennis,Boxing,Surfing,Golf,Archery,Swimming,Cycling,Karate,Rugby,Bowling,Skiing,Badminton,Fencing,Marathon,Climbing,Basketball'),
  T('en', 'Weather and sky', 'Rainbow,Thunder,Fog,Snow,Sunset,Hurricane,Drought,Moon,Comet,Breeze,Hail,Eclipse,Cloud,Flood,Star,Heatwave'),
  T('en', 'Celebrations', 'Wedding,Birthday,Halloween,New Year,Graduation,Carnival,Christmas,Baby shower,Funeral,Prom,Eid,Reunion,Parade,Diwali,Easter,Housewarming'),
  T('en', 'Places in a city', 'Museum,Hospital,Cinema,Library,Zoo,Bank,Harbour,Prison,Gym,Market,School,Stadium,Bakery,Cemetery,Casino,Hotel'),
  T('en', 'Instruments', 'Guitar,Drums,Violin,Flute,Harp,Piano,Trumpet,Banjo,Cello,Triangle,Saxophone,Bagpipes,Ukulele,Tambourine,Organ,Accordion'),
  T('en', 'Things with wheels', 'Bicycle,Tractor,Skateboard,Ambulance,Pram,Train,Wheelchair,Scooter,Bus,Go-kart,Limousine,Unicycle,Tank,Caravan,Forklift,Roller skate'),
  T('en', 'Fears', 'Spiders,Heights,Clowns,Darkness,Needles,Ghosts,Snakes,Crowds,Lifts,Flying,Exams,Dentists,Germs,Thunder,Failure,Deep water'),
  T('en', 'Inventions', 'Telephone,Light bulb,Printer,Camera,Internet,Compass,Zip,Microwave,Robot,Umbrella,Battery,Television,Parachute,Satellite,Paper,Vaccine'),
  T('en', 'At the beach', 'Sandcastle,Sunscreen,Umbrella,Seagull,Towel,Wave,Crab,Bikini,Coconut,Sunburn,Shell,Snorkel,Ice cream,Volleyball,Lighthouse,Hammock'),
  T('id', 'Makanan', 'Rendang,Bakso,Sate,Gado-gado,Rawon,Pempek,Soto,Nasi goreng,Gudeg,Ketoprak,Mie ayam,Siomay,Pecel lele,Martabak,Lontong,Opor'),
  T('id', 'Jajanan dan minuman', 'Cendol,Klepon,Es teh,Cilok,Seblak,Onde-onde,Kerupuk,Bajigur,Risoles,Es campur,Lemper,Boba,Wedang jahe,Pisang goreng,Kopi susu,Rujak'),
  T('id', 'Transportasi', 'Ojek,Angkot,Becak,MRT,Bajaj,Kereta,Delman,Pesawat,Feri,Truk,KRL,Sepeda,Busway,Bemo,Taksi,Perahu'),
  T('id', 'Jakarta', 'Monas,Ancol,Macet,Banjir,Kota Tua,Blok M,Sudirman,Ragunan,Car free day,Tanah Abang,Kemang,Senayan,Glodok,TMII,PIK,Tebet'),
  T('id', 'Lebaran', 'Mudik,Ketupat,THR,Takbiran,Nastar,Baju baru,Halalbihalal,Sarung,Macet,Zakat,Opor,Bedug,Sungkeman,Kue lapis,Petasan,Kapan nikah'),
  T('id', 'Hantu dan legenda', 'Pocong,Kuntilanak,Tuyul,Genderuwo,Leak,Sundel bolong,Nyi Blorong,Dukun,Kuyang,Babi ngepet,Santet,Jelangkung,Keris,Sesajen,Kemenyan,Wewe gombel'),
  T('id', 'Tempat wisata', 'Borobudur,Bromo,Raja Ampat,Danau Toba,Ubud,Komodo,Dieng,Malioboro,Prambanan,Kuta,Lombok,Rinjani,Bunaken,Tana Toraja,Puncak,Belitung'),
  T('id', 'Sekolah', 'Upacara,Kantin,Seragam,Ujian,Guru BK,Pramuka,Bolos,Rapor,Nyontek,Wali kelas,OSIS,Piket,PR,Study tour,Ekskul,Remedial'),
  T('id', 'Permainan', 'Congklak,Layangan,Kelereng,Petak umpet,Gasing,Bekel,Gundu,Egrang,Catur,Lompat tali,Ular tangga,Monopoli,Karambol,Panjat pinang,Balap karung,Gobak sodor'),
  T('id', 'Kondangan', 'Prasmanan,Amplop,Pelaminan,Batik,Kebaya,Souvenir,Penghulu,Organ tunggal,Undangan,Janur,Foto,Mantan,Antre,Es buah,Kambing guling,Mahar'),
];

const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const pick = a => a[rnd(a.length)];
const fail = m => { throw new Error(m); };
const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().replace(/\s+/g, ' ').slice(0, n);

export const newGame = host => ({
  host, rev: 1, phase: 'lobby', pack: 'both', players: [], nextId: 1, round: 0, used: [], dealer: null, r: null,
});

function deal(g) {
  if (g.players.length < MIN) fail(`You need at least ${MIN} players.`);
  const inPack = TOPICS.map((t, i) => i).filter(i => g.pack === 'both' || TOPICS[i].pack === g.pack);
  let left = inPack.filter(i => !g.used.includes(i));
  if (!left.length) { g.used = g.used.filter(i => !inPack.includes(i)); left = inPack; }
  const topic = pick(left);
  g.used.push(topic);
  const at = Math.max(0, g.players.findIndex(p => p.id === g.dealer));
  const from = g.round === 0 ? rnd(g.players.length) : at;
  const order = g.players.map((_, i) => g.players[(from + i) % g.players.length].id);
  g.dealer = order[0];
  g.round++;
  g.r = {
    topic, secret: rnd(16), cham: pick(g.players).id, order, seen: [], clues: [], votes: {},
    tied: [], accused: null, guesses: [], left: g.players.length === 3 ? 2 : 1, outcome: null, points: {},
  };
  g.phase = 'reveal';
}

function finish(g, outcome) {
  const r = g.r;
  r.outcome = outcome;
  for (const p of g.players) {
    const isCham = p.id === r.cham;
    const pts = outcome === 'escaped' ? (isCham ? 2 : 0) : outcome === 'stolen' ? (isCham ? 1 : 0) : (isCham ? 0 : 2);
    r.points[p.id] = pts;
    p.score += pts;
  }
  g.dealer = r.cham;
  g.phase = g.players.some(p => p.score >= TARGET) ? 'over' : 'result';
}

function accuse(g, id) {
  g.r.accused = id;
  if (id === g.r.cham) g.phase = 'guess'; else finish(g, 'escaped');
}

export function act(g, client, a) {
  const r = g.r, isHost = client === g.host;
  const host = () => isHost || fail('Only the host can do that.');
  const phase = (...p) => p.includes(g.phase) || fail('The game has already moved on.');
  const mine = id => {
    const p = g.players.find(p => p.id === id);
    return p && p.client === client ? p : fail('That player is not on this phone.');
  };
  switch (a?.type) {
    case 'add': {
      if (!['lobby', 'result', 'over'].includes(g.phase)) fail('A round is being played. You can join when it ends.');
      if (g.players.length >= MAX) fail(`The table is full (${MAX} players).`);
      const name = clean(a.name, 14) || fail('Type a name first.');
      if (g.players.some(p => p.name.toLowerCase() === name.toLowerCase())) fail('That name is taken. Try another.');
      const free = [...Array(MAX).keys()].filter(c => !g.players.some(p => p.color === c));
      g.players.push({ id: g.nextId++, name, client, score: 0, color: free[0] });
      break;
    }
    case 'remove': {
      phase('lobby');
      if (!isHost) mine(a.id);
      g.players = g.players.filter(p => p.id !== a.id);
      if (g.players.length && !g.players.some(p => p.client === g.host)) g.host = g.players[0].client;
      break;
    }
    case 'pack': host(); phase('lobby'); g.pack = ['en', 'id', 'both'].includes(a.pack) ? a.pack : 'both'; break;
    case 'start': host(); phase('lobby', 'result'); deal(g); break;
    case 'seen': phase('reveal'); mine(a.id);
      if (!r.seen.includes(a.id)) r.seen.push(a.id);
      if (r.seen.length === r.order.length) g.phase = 'clues';
      break;
    case 'clue': {
      phase('clues'); mine(a.id);
      if (r.order[r.clues.length] !== a.id) fail('It is not your turn yet.');
      r.clues.push({ id: a.id, word: a.aloud ? null : clean(a.word, 24) || fail('Type one word first.') });
      if (r.clues.length === r.order.length) g.phase = 'discuss';
      break;
    }
    case 'vote-open': host(); phase('discuss'); g.phase = 'vote'; break;
    case 'vote': {
      phase('vote'); mine(a.id);
      if (a.id === a.for || !r.order.includes(a.for)) fail('Pick another player.');
      r.votes[a.id] = a.for;
      if (Object.keys(r.votes).length < r.order.length) break;
      const n = {};
      for (const v of Object.values(r.votes)) n[v] = (n[v] || 0) + 1;
      const top = Math.max(...Object.values(n));
      r.tied = r.order.filter(id => n[id] === top);
      if (r.tied.length === 1) accuse(g, r.tied[0]); else g.phase = 'tie';
      break;
    }
    case 'tie': phase('tie'); mine(r.order[0]); r.tied.includes(a.for) || fail('Pick one of the tied players.'); accuse(g, a.for); break;
    case 'guess': {
      phase('guess'); mine(r.cham);
      if (!Number.isInteger(a.word) || a.word < 0 || a.word > 15 || r.guesses.includes(a.word)) fail('Pick another word.');
      r.guesses.push(a.word); r.left--;
      if (a.word === r.secret) finish(g, 'stolen'); else if (!r.left) finish(g, 'caught');
      break;
    }
    case 'lobby': host(); g.phase = 'lobby'; g.r = null; break;
    case 'again': host(); phase('over'); g.players.forEach(p => { p.score = 0; }); g.phase = 'lobby'; g.r = null; g.round = 0; break;
    default: fail('Unknown move.');
  }
  g.rev++;
}

// What one phone is allowed to know. Secrets for other phones never leave the server.
export function view(g, client, online = () => true) {
  const r = g.r, done = g.phase === 'result' || g.phase === 'over';
  const v = {
    rev: g.rev, phase: g.phase, pack: g.pack, round: g.round, host: client === g.host,
    players: g.players.map(p => ({ id: p.id, name: p.name, score: p.score, color: p.color, mine: p.client === client, host: p.client === g.host, online: online(p.client) })),
  };
  if (!r) return v;
  const cards = {};
  for (const p of g.players) if (p.client === client && r.order.includes(p.id)) cards[p.id] = p.id === r.cham ? { cham: true } : { secret: r.secret };
  v.r = {
    topic: TOPICS[r.topic].name, words: TOPICS[r.topic].words, order: r.order, seen: r.seen, clues: r.clues, cards,
    voted: Object.keys(r.votes).map(Number), tied: r.tied, accused: r.accused, guesses: r.guesses, left: r.left,
  };
  if (g.phase === 'guess' || done) v.r.cham = r.cham;
  if (done) Object.assign(v.r, { secret: r.secret, votes: r.votes, outcome: r.outcome, points: r.points });
  return v;
}
