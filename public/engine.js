// Game rules. Runs unchanged in the browser (one phone) and on the server (rooms).
// A "client" is a phone. A phone can hold one player or several.

export const MIN = 3, MAX = 10, TARGET = 5;

export const CATS = {
  food: 'Food and drink', places: 'Places', daily: 'Everyday life', nature: 'Nature',
  fun: 'Fun and parties', spooky: 'Spooky', drama: 'Love and drama',
};

const T = (pack, cat, name, words) => ({ pack, cat, name, words: words.split(',') });
// New topics go at the end: saved games refer to topics by position.
export const TOPICS = [
  T('en', 'food', 'Breakfast', 'Toast,Omelette,Cereal,Pancake,Bacon,Yoghurt,Porridge,Waffle,Bagel,Coffee,Jam,Banana,Croissant,Sausage,Honey,Smoothie'),
  T('en', 'places', 'At the airport', 'Passport,Runway,Pilot,Suitcase,Gate,Delay,Customs,Duty free,Window seat,Security,Trolley,Jet lag,Taxi,Boarding,Turbulence,Lounge'),
  T('en', 'daily', 'Jobs', 'Dentist,Chef,Judge,Farmer,Barber,Firefighter,Teacher,Plumber,Actor,Nurse,Lifeguard,Tailor,Referee,Librarian,Detective,Astronaut'),
  T('en', 'nature', 'Animals', 'Penguin,Giraffe,Octopus,Tiger,Hedgehog,Dolphin,Owl,Camel,Bat,Kangaroo,Crocodile,Snail,Peacock,Sloth,Shark,Rabbit'),
  T('en', 'daily', 'Around the house', 'Sofa,Fridge,Mirror,Pillow,Ladder,Curtain,Kettle,Doorbell,Carpet,Lamp,Broom,Shower,Clock,Bookshelf,Iron,Attic'),
  T('en', 'fun', 'Sports', 'Tennis,Boxing,Surfing,Golf,Archery,Swimming,Cycling,Karate,Rugby,Bowling,Skiing,Badminton,Fencing,Marathon,Climbing,Basketball'),
  T('en', 'nature', 'Weather and sky', 'Rainbow,Thunder,Fog,Snow,Sunset,Hurricane,Drought,Moon,Comet,Breeze,Hail,Eclipse,Cloud,Flood,Star,Heatwave'),
  T('en', 'fun', 'Celebrations', 'Wedding,Birthday,Halloween,New Year,Graduation,Carnival,Christmas,Baby shower,Funeral,Prom,Eid,Reunion,Parade,Diwali,Easter,Picnic'),
  T('en', 'places', 'Places in a city', 'Museum,Hospital,Cinema,Library,Zoo,Bank,Harbour,Prison,Gym,Market,School,Stadium,Bakery,Cemetery,Casino,Hotel'),
  T('en', 'fun', 'Instruments', 'Guitar,Drums,Violin,Flute,Harp,Piano,Trumpet,Banjo,Cello,Triangle,Saxophone,Bagpipes,Ukulele,Tambourine,Organ,Accordion'),
  T('en', 'daily', 'Things with wheels', 'Bicycle,Tractor,Skateboard,Ambulance,Pram,Train,Wheelchair,Scooter,Bus,Go-kart,Limousine,Unicycle,Tank,Caravan,Forklift,Roller skate'),
  T('en', 'spooky', 'Fears', 'Spiders,Heights,Clowns,Darkness,Needles,Ghosts,Snakes,Crowds,Lifts,Flying,Exams,Dentists,Germs,Thunder,Failure,Deep water'),
  T('en', 'daily', 'Inventions', 'Telephone,Light bulb,Printer,Camera,Internet,Compass,Zip,Microwave,Robot,Umbrella,Battery,Television,Parachute,Satellite,Paper,Vaccine'),
  T('en', 'places', 'At the beach', 'Sandcastle,Sunscreen,Umbrella,Seagull,Towel,Wave,Crab,Bikini,Coconut,Sunburn,Shell,Snorkel,Ice cream,Volleyball,Lighthouse,Hammock'),
  T('id', 'food', 'Makanan', 'Rendang,Bakso,Sate,Gado-gado,Rawon,Pempek,Soto,Nasi goreng,Gudeg,Ketoprak,Mie ayam,Siomay,Pecel lele,Martabak,Lontong,Opor'),
  T('id', 'food', 'Jajanan dan minuman', 'Cendol,Klepon,Es teh,Cilok,Seblak,Onde-onde,Kerupuk,Bajigur,Risoles,Es campur,Lemper,Boba,Wedang jahe,Pisang goreng,Kopi susu,Rujak'),
  T('id', 'daily', 'Transportasi', 'Ojek,Angkot,Becak,MRT,Bajaj,Kereta,Delman,Pesawat,Feri,Truk,KRL,Sepeda,Busway,Bemo,Taksi,Perahu'),
  T('id', 'places', 'Jakarta', 'Monas,Ancol,Macet,Banjir,Kota Tua,Blok M,Sudirman,Ragunan,Car free day,Tanah Abang,Kemang,Senayan,Glodok,TMII,PIK,Tebet'),
  T('id', 'fun', 'Lebaran', 'Mudik,Ketupat,THR,Takbiran,Nastar,Baju baru,Halalbihalal,Sarung,Macet,Zakat,Opor,Bedug,Sungkeman,Kue lapis,Petasan,Kapan nikah'),
  T('id', 'spooky', 'Hantu dan legenda', 'Pocong,Kuntilanak,Tuyul,Genderuwo,Leak,Sundel bolong,Nyi Blorong,Dukun,Kuyang,Babi ngepet,Santet,Jelangkung,Keris,Sesajen,Kemenyan,Wewe gombel'),
  T('id', 'places', 'Tempat wisata', 'Borobudur,Bromo,Raja Ampat,Danau Toba,Ubud,Komodo,Dieng,Malioboro,Prambanan,Kuta,Lombok,Rinjani,Bunaken,Tana Toraja,Puncak,Belitung'),
  T('id', 'daily', 'Sekolah', 'Upacara,Kantin,Seragam,Ujian,Guru BK,Pramuka,Bolos,Rapor,Nyontek,Wali kelas,OSIS,Piket,PR,Study tour,Ekskul,Remedial'),
  T('id', 'fun', 'Permainan', 'Congklak,Layangan,Kelereng,Petak umpet,Gasing,Bekel,Gundu,Egrang,Catur,Lompat tali,Ular tangga,Monopoli,Karambol,Panjat pinang,Balap karung,Gobak sodor'),
  T('id', 'fun', 'Kondangan', 'Prasmanan,Amplop,Pelaminan,Batik,Kebaya,Souvenir,Penghulu,Organ tunggal,Undangan,Janur,Foto,Mantan,Antre,Es buah,Kambing guling,Mahar'),
  T('en', 'food', 'Desserts', 'Tiramisu,Brownie,Ice cream,Cheesecake,Donut,Pudding,Macaron,Apple pie,Cupcake,Churros,Jelly,Mochi,Sorbet,Crepe,Cookie,Fudge'),
  T('en', 'food', 'Fast food', 'Burger,Fries,Pizza,Ketchup,Nuggets,Drive-thru,Hot dog,Milkshake,Taco,Kebab,Onion rings,Free toy,Soda,Mayo,Delivery,Coupon'),
  T('en', 'nature', 'In the jungle', 'Vine,Monkey,Waterfall,Mosquito,Machete,Mud,Parrot,Python,Swamp,Tent,River,Orchid,Leech,Explorer,Campfire,Canopy'),
  T('en', 'spooky', 'In a horror film', 'Basement,Doll,Mirror,Phone call,Cabin,Chainsaw,Mask,Scream,Fog,Priest,Attic,Clown,Curse,Flashlight,Hospital,Twins'),
  T('en', 'spooky', 'Monsters', 'Vampire,Zombie,Werewolf,Mummy,Witch,Dragon,Ghost,Yeti,Kraken,Demon,Alien,Skeleton,Goblin,Mermaid,Cyclops,Banshee'),
  T('en', 'drama', 'First date', 'Perfume,Silence,The bill,Ex,Small talk,Ghosting,Flowers,Late,Cinema,Butterflies,Dinner,Selfie,First kiss,Bad joke,Blind date,Goodbye'),
  T('en', 'drama', 'Things you lie about', 'Age,Salary,On my way,Terms read,A gift,Weight,Diet,Feeling fine,Chores,Reading,Exercise,Snoring,Screen time,Sick day,Cooking,Height'),
  T('en', 'drama', 'Bad roommates', 'Dishes,Loud music,Stolen food,Rent,Snoring,Hair,Guests,Smell,Laundry,Parties,Thermostat,Borrowing,Bathroom,Trash,Alarm,Lights'),
  T('en', 'fun', 'Superpowers', 'Flying,Invisible,Telepathy,Time travel,Strength,Speed,Healing,X-ray eyes,Ice,Fire,Stretching,Shrinking,Teleport,Cloning,Night sight,Magnetism'),
  T('en', 'daily', 'Things in a bag', 'Charger,Receipt,Lipstick,Keys,Tissues,Mints,Wallet,Earphones,Pen,Perfume,Mirror,Snack,Umbrella,Coins,Notebook,Sunglasses'),
  T('id', 'nature', 'Hewan', 'Komodo,Orangutan,Cicak,Kucing,Ayam,Kerbau,Tokek,Nyamuk,Badak,Kecoa,Bebek,Kambing,Buaya,Lele,Monyet,Kelinci'),
  T('id', 'nature', 'Kebun dan buah', 'Durian,Rambutan,Mangga,Salak,Pepaya,Nangka,Manggis,Melati,Kelapa,Bambu,Cabai,Duku,Jambu,Anggrek,Singkong,Alpukat'),
  T('id', 'spooky', 'Uji nyali', 'Rumah tua,Kuburan,Pohon,Senter,Merinding,Suara,Kamera,Malam,Boneka,Lorong,Doa,Kesurupan,Bayangan,Melati,Sumur,Kabur'),
  T('id', 'drama', 'Alasan telat', 'Macet,Ban bocor,Ketiduran,Hujan,Sakit perut,Lupa,Bensin,Tilang,Alarm mati,Nyasar,Mandi,Banjir,KRL,Dompet,Antre,Hewan sakit'),
  T('id', 'drama', 'Sinetron', 'Amnesia,Tertukar,Mertua,Azab,Warisan,Tabrakan,Kembar,Selingkuh,Koma,Pembantu,Tampar,Orang kaya,Nangis,Racun,Penjara,Balas dendam'),
  T('id', 'drama', 'Percintaan', 'PDKT,Mantan,LDR,Baper,Gebetan,Friendzone,Ditolak,Cemburu,Balikan,Bucin,Kencan,Lamaran,Ghosting,Jomblo,Selingkuh,Restu'),
  T('id', 'daily', 'Grup WA keluarga', 'Stiker,Hoaks,Salah kirim,Voice note,Centang,Tante,Arisan,Foto bayi,Ulang tahun,Doa,Diskon,Resep,Keluar grup,Admin,Meme,Video lucu'),
  T('id', 'daily', 'Anak kos', 'Indomie,Galon,Ibu kos,Jemuran,Token,Akhir bulan,Rice cooker,Kasur,Wi-Fi,Kipas,Kunci,Laundry,Tetangga,Kecoa,Telur,Jam malam'),
  T('id', 'daily', 'Kantor', 'Lembur,Meeting,Gajian,Resign,Cuti,Bos,Deadline,Revisi,Kopi,Lift,Absen,HRD,Printer,Bonus,Gosip,Makan siang'),
  T('id', 'places', 'Warung dan minimarket', 'Permen,Rokok,Pulsa,Parkir,Promo,Kasbon,Kasir,Es krim,Galon,Gas,Kresek,Telur,Sabun,Roti,Beras,Kembalian'),
  T('id', 'fun', 'Nongkrong', 'Patungan,Wacana,Gorengan,Wi-Fi,Gitar,Kopi,Gosip,Karaoke,Main kartu,Colokan,Martabak,Bola,Foto,Curhat,Pulang,Telat'),
];

// Blind mode: two words close enough that the odd one out may not notice.
const pairs = (pack, cat, list) => list.split(',').map(p => ({ pack, cat, words: p.split('/') }));
export const PAIRS = [
  ...pairs('en', 'food', 'Pancake/Waffle,Coffee/Tea,Burger/Sandwich,Donut/Bagel,Jam/Honey,Ice cream/Yoghurt'),
  ...pairs('en', 'places', 'Hotel/Hostel,Beach/Swimming pool,Museum/Library,Airport/Train station,Cinema/Theatre,Zoo/Farm'),
  ...pairs('en', 'daily', 'Shower/Bath,Pillow/Blanket,Laptop/Tablet,Bicycle/Motorbike,Dentist/Doctor,Umbrella/Raincoat'),
  ...pairs('en', 'nature', 'Crocodile/Lizard,Dolphin/Shark,Butterfly/Moth,River/Lake,Owl/Eagle,Lightning/Thunder'),
  ...pairs('en', 'fun', 'Karaoke/Concert,Birthday/Wedding,Badminton/Tennis,Magician/Clown,Chess/Cards,Guitar/Ukulele'),
  ...pairs('en', 'spooky', 'Vampire/Zombie,Ghost/Demon,Graveyard/Haunted house,Nightmare/Horror film,Witch/Fortune teller,Spider/Snake'),
  ...pairs('en', 'drama', 'First date/Job interview,Ex/Crush,Break-up/Divorce,Love letter/Text message,Jealousy/Envy,Best friend/Sibling'),
  ...pairs('id', 'food', 'Bakso/Mie ayam,Rendang/Semur,Es teh/Es jeruk,Cilok/Cireng,Nasi goreng/Nasi uduk,Martabak/Terang bulan'),
  ...pairs('id', 'places', 'Warteg/Restoran Padang,Indomaret/Pasar,Ancol/Dufan,Puncak/Bandung,Kosan/Apartemen,Blok M/Tanah Abang'),
  ...pairs('id', 'daily', 'Ojek online/Taksi,KRL/MRT,Lembur/Meeting,Gajian/THR,Macet/Banjir,Grup keluarga/Grup kantor'),
  ...pairs('id', 'nature', 'Cicak/Tokek,Durian/Nangka,Nyamuk/Lalat,Kambing/Sapi,Bebek/Ayam,Melati/Mawar'),
  ...pairs('id', 'fun', 'Kondangan/Arisan,Lebaran/Tahun baru,Layangan/Balon,Catur/Karambol,Nobar/Konser,Mudik/Liburan'),
  ...pairs('id', 'spooky', 'Pocong/Kuntilanak,Dukun/Ustaz,Santet/Pelet,Tuyul/Babi ngepet,Kuburan/Rumah kosong,Kesurupan/Ketindihan'),
  ...pairs('id', 'drama', 'Mantan/Gebetan,Mertua/Orang tua,Jomblo/LDR,Lamaran/Tunangan,Bucin/Baper,Cemburu/Curiga'),
];

const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const pick = a => a[rnd(a.length)];
const fail = m => { throw new Error(m); };
const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().replace(/\s+/g, ' ').slice(0, n);

// An open game is a public room: it has no host, and the server moves it along on a clock.
export const newGame = (host, open = false) => ({
  host, open, rev: 1, phase: 'lobby', mode: 'classic', pack: 'both', cats: [], players: [], nextId: 1, round: 0, used: [], dealer: null, r: null,
});

export const present = g => g.players.filter(p => !p.gone);
const isGone = (g, id) => !present(g).some(p => p.id === id);
const isDone = g => g.phase === 'result' || g.phase === 'over';
const turn = r => r.order[r.clues.length % r.order.length];

// A random entry from the chosen categories, with no repeats until they run out.
function draw(g, all, key) {
  let used = g[key] || [];
  const pool = [...all.keys()].filter(i => (g.pack === 'both' || all[i].pack === g.pack) && (!g.cats?.length || g.cats.includes(all[i].cat)));
  let left = pool.filter(i => !used.includes(i));
  if (!left.length) { used = used.filter(i => !pool.includes(i)); left = pool; }
  const i = pick(left);
  g[key] = [...used, i];
  return i;
}

function deal(g) {
  g.players = present(g);
  if (g.players.length < MIN) fail(`You need at least ${MIN} players.`);
  const blind = g.mode === 'blind', topic = draw(g, blind ? PAIRS : TOPICS, blind ? 'usedPairs' : 'used');
  const at = Math.max(0, g.players.findIndex(p => p.id === g.dealer));
  const from = g.round === 0 ? rnd(g.players.length) : at;
  const order = g.players.map((_, i) => g.players[(from + i) % g.players.length].id);
  g.dealer = order[0];
  g.round++;
  g.r = {
    // Classic: secret is the word's place in the topic. Blind: which of the pair the warga hold.
    blind, laps: blind && g.players.length < 7 ? 2 : 1, topic, secret: rnd(blind ? 2 : 16), imp: pick(g.players).id, order, seen: [], clues: [], ready: [], votes: {},
    tied: [], accused: null, guesses: [], left: g.players.length === 3 ? 2 : 1, outcome: null, points: {},
  };
  g.phase = 'reveal';
}

// escaped, stolen, caught, or void when the round can't go on.
function finish(g, outcome) {
  const r = g.r;
  r.outcome = outcome;
  for (const p of g.players) {
    if (outcome === 'void' || p.gone || !r.order.includes(p.id)) continue;
    const isImp = p.id === r.imp;
    const pts = outcome === 'escaped' ? (isImp ? 2 : 0) : outcome === 'stolen' ? (isImp ? 1 : 0) : (isImp ? 0 : 2);
    r.points[p.id] = pts;
    p.score += pts;
  }
  g.dealer = r.imp;
  g.phase = present(g).some(p => p.score >= TARGET) ? 'over' : 'result';
}

function accuse(g, id) {
  g.r.accused = id;
  if (id !== g.r.imp) finish(g, 'escaped');
  else if (g.r.blind) finish(g, 'caught');
  else g.phase = 'guess';
}

function count(g) {
  const r = g.r, n = {};
  for (const v of Object.values(r.votes)) if (!isGone(g, v)) n[v] = (n[v] || 0) + 1;
  const top = Math.max(0, ...Object.values(n));
  r.tied = r.order.filter(id => top && n[id] === top);
  if (!top) finish(g, 'escaped'); else if (r.tied.length === 1) accuse(g, r.tied[0]); else g.phase = 'tie';
}

// Move on as soon as nobody still at the table is being waited for.
function settle(g) {
  const r = g.r, here = r.order.filter(id => !isGone(g, id));
  if (g.phase === 'reveal' && here.every(id => r.seen.includes(id))) g.phase = 'clues';
  if (g.phase === 'clues') {
    const total = r.order.length * (r.laps || 1);
    while (r.clues.length < total && isGone(g, turn(r))) r.clues.push({ id: turn(r), word: null, skip: true });
    if (r.clues.length >= total) g.phase = 'discuss';
  }
  if (g.phase === 'discuss' && g.open && r.ready.filter(id => here.includes(id)).length * 2 > here.length) g.phase = 'vote';
  if (g.phase === 'vote' && here.every(id => r.votes[id])) count(g);
  if (g.phase === 'tie' && isGone(g, r.order[0])) finish(g, 'escaped');
}

// Someone walked away. Mid-round their seat stays, marked gone, so turns and votes still add up.
export function leave(g, id) {
  const p = present(g).find(p => p.id === id), r = g.r;
  if (!p) return;
  g.rev++;
  if (!r?.order.includes(id)) { g.players = g.players.filter(x => x !== p); return; }
  p.gone = true;
  if (isDone(g)) return;
  if (id === r.imp || r.order.filter(i => !isGone(g, i)).length < MIN) finish(g, 'void'); else settle(g);
}

// An open game's clock ran out. Returns players who missed two moves in a row.
export function expire(g) {
  const r = g.r, idle = [];
  switch (g.phase) {
    case 'reveal': r.seen = [...r.order]; break;
    case 'clues': idle.push(turn(r)); r.clues.push({ id: turn(r), word: null, skip: true }); break;
    case 'discuss': g.phase = 'vote'; break;
    case 'vote': idle.push(...r.order.filter(id => !r.votes[id])); count(g); break;
    case 'tie': idle.push(r.order[0]); finish(g, 'escaped'); break;
    case 'guess': idle.push(r.imp); finish(g, 'caught'); break;
    default: // Waiting, or between rounds: deal again if enough people are here.
      if (g.phase === 'over') for (const p of g.players) p.score = 0;
      if (present(g).length < MIN) { g.players = present(g); g.phase = 'lobby'; g.r = null; break; }
      g.mode = g.round % 2 ? 'blind' : 'classic';
      deal(g);
  }
  if (g.r && !isDone(g)) settle(g);
  g.rev++;
  return present(g).filter(p => idle.includes(p.id) && (p.idle = (p.idle || 0) + 1) >= 2);
}

export function act(g, client, a) {
  const r = g.r, isHost = client === g.host;
  const host = () => isHost || fail('Only the host can do that.');
  const phase = (...p) => p.includes(g.phase) || fail('The game has already moved on.');
  const mine = id => {
    const p = present(g).find(p => p.id === id);
    return p && p.client === client ? p : fail('That player is not on this phone.');
  };
  // For moves in a round. People who arrive mid-round watch until the next one.
  const seat = id => {
    const p = mine(id);
    if (!r.order.includes(id)) fail('You join in the next round.');
    p.idle = 0;
  };
  switch (a?.type) {
    case 'add': {
      if (!g.open && !['lobby', 'result', 'over'].includes(g.phase)) fail('A round is being played. You can join when it ends.');
      if (present(g).length >= MAX) fail(`The table is full (${MAX} players).`);
      const name = clean(a.name, g.open ? 24 : 14) || fail('Type a name first.');
      if (g.players.some(p => p.name.toLowerCase() === name.toLowerCase())) fail('That name is taken. Try another.');
      const free = [...Array(MAX).keys()].filter(c => !g.players.some(p => p.color === c));
      g.players.push({ id: g.nextId++, name, client, score: 0, color: free[0] ?? g.nextId % MAX });
      break;
    }
    case 'remove': {
      phase('lobby');
      if (!isHost) mine(a.id);
      g.players = g.players.filter(p => p.id !== a.id);
      if (g.players.length && !g.players.some(p => p.client === g.host)) g.host = g.players[0].client;
      break;
    }
    case 'mode': host(); phase('lobby', 'result'); g.mode = a.mode === 'blind' ? 'blind' : 'classic'; break;
    case 'pack': host(); phase('lobby', 'result'); g.pack = ['en', 'id', 'both'].includes(a.pack) ? a.pack : 'both'; break;
    // Tap to add or remove a category. An empty list means all of them.
    case 'cat': {
      host(); phase('lobby', 'result');
      const c = g.cats || [];
      if (a.cat === 'all') g.cats = [];
      else if (Object.hasOwn(CATS, a.cat)) g.cats = c.includes(a.cat) ? c.filter(x => x !== a.cat) : [...c, a.cat];
      break;
    }
    case 'start': host(); phase('lobby', 'result'); deal(g); break;
    case 'seen': phase('reveal'); seat(a.id); if (!r.seen.includes(a.id)) r.seen.push(a.id); settle(g); break;
    case 'clue': {
      phase('clues'); seat(a.id);
      if (turn(r) !== a.id) fail('It is not your turn yet.');
      r.clues.push({ id: a.id, word: a.aloud ? null : clean(a.word, 24) || fail('Type one word first.') });
      settle(g);
      break;
    }
    case 'vote-open': host(); phase('discuss'); g.phase = 'vote'; break;
    // In open games the vote starts once more than half are ready.
    case 'ready': {
      phase('discuss'); seat(a.id);
      if (!g.open) fail('The host opens the vote.');
      if (!r.ready.includes(a.id)) r.ready.push(a.id);
      settle(g);
      break;
    }
    case 'vote': {
      phase('vote'); seat(a.id);
      if (a.id === a.for || !r.order.includes(a.for) || isGone(g, a.for)) fail('Pick another player.');
      r.votes[a.id] = a.for;
      settle(g);
      break;
    }
    case 'tie': phase('tie'); seat(r.order[0]); r.tied.includes(a.for) && !isGone(g, a.for) || fail('Pick one of the tied players.'); accuse(g, a.for); break;
    case 'guess': {
      phase('guess'); seat(r.imp);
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
  const r = g.r, done = isDone(g);
  const v = {
    rev: g.rev, phase: g.phase, open: !!g.open, mode: g.mode || 'classic', pack: g.pack, cats: g.cats || [], round: g.round, host: client === g.host,
    players: g.players.map(p => ({ id: p.id, name: p.name, score: p.score, color: p.color, mine: p.client === client && !p.gone, host: p.client === g.host, gone: !!p.gone, online: !p.gone && online(p.client) })),
  };
  if (!r) return v;
  const cards = {}, pair = r.blind && PAIRS[r.topic].words;
  for (const p of present(g)) if (p.client === client && r.order.includes(p.id)) cards[p.id] = pair ? { word: pair[p.id === r.imp ? 1 - r.secret : r.secret] } : p.id === r.imp ? { imp: true } : { secret: r.secret };
  v.r = {
    // In blind mode nothing here may hint at whose word is the odd one.
    ...(pair ? { blind: true } : { topic: TOPICS[r.topic].name, words: TOPICS[r.topic].words }),
    turn: turn(r), lap: Math.floor(r.clues.length / r.order.length) + 1, laps: r.laps || 1, order: r.order, seen: r.seen, clues: r.clues, ready: r.ready || [], cards,
    voted: Object.keys(r.votes).map(Number), tied: r.tied, accused: r.accused, guesses: r.guesses, left: r.left,
  };
  if (g.phase === 'guess' || done) v.r.imp = r.imp;
  if (done) Object.assign(v.r, { word: pair ? pair[r.secret] : TOPICS[r.topic].words[r.secret], decoy: pair ? pair[1 - r.secret] : null, votes: r.votes, outcome: r.outcome, points: r.points });
  return v;
}
