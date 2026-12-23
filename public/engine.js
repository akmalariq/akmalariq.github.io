// Game rules. Runs unchanged in the browser (one phone) and on the server (rooms).
// A "client" is a phone. A phone can hold one player or several.

export const MIN = 3, MAX = 10, TARGET = 5;

export const CATS = {
  sekolah: 'Anak sekolah', kampus: 'Anak kuliahan', kantor: 'Karjimut', jajan: 'Jajan & nongkrong',
  jakarta: 'Jakarta banget', pop: 'Pop culture', internet: 'Internet & meme', cinta: 'Cinta-cintaan',
  horor: 'Horor lokal', nusantara: 'Nusantara', sejarah: 'Sejarah', keluarga: 'Keluarga & hari raya', nostalgia: 'Nostalgia',
};

const T = (cat, name, words) => ({ cat, name, words: words.split(',') });
// Sixteen words each, short enough for a phone. Change EDITION below if you reorder or remove any.
export const TOPICS = [
  T('sekolah', 'Drama SMA', 'Upacara,Kantin,Remedial,Bolos,Nyontek,Guru BK,OSIS,Piket,Rapor,Ekskul,MPLS,Study tour,Wali kelas,PR,Class meeting,Seragam'),
  T('sekolah', 'Mata pelajaran', 'Matematika,Fisika,Kimia,Biologi,Sejarah,Geografi,Ekonomi,Sosiologi,PJOK,Seni budaya,PPKn,Bahasa Inggris,Agama,Informatika,Prakarya,Bahasa Jepang'),
  T('sekolah', 'Isi tas sekolah', 'Tipe-X,LKS,Tumbler,Powerbank,Bekal,Penggaris,Tisu,Parfum,Cermin,Jas hujan,Earphone,Buku tulis,Uang kas,Sisir,Kunci motor,Kartu pelajar'),
  T('sekolah', 'Alasan telat', 'Macet,Ban bocor,Ketiduran,Hujan,Sakit perut,Lupa hari,Bensin habis,Ditilang,Alarm mati,Nyasar,Antre mandi,Banjir,KRL gangguan,Dompet tinggal,Nganter adik,Kucing lahiran'),
  T('sekolah', 'Ekskul', 'Basket,Futsal,Pramuka,Paskibra,Padus,Teater,Band,Modern dance,Silat,PMR,Jurnalistik,Robotik,Voli,Fotografi,KIR,Cheerleader'),

  T('kampus', 'Hidup mahasiswa', 'Skripsi,Dosen,Kating,War KRS,IPK,UTS,Titip absen,Revisi,Sidang,Wisuda,KKN,Magang,Beasiswa,Kelas pagi,Presentasi,Organisasi'),
  T('kampus', 'Anak kos', 'Indomie,Galon,Ibu kos,Jemuran,Token listrik,Akhir bulan,Rice cooker,Kasur,Wi-Fi,Kipas,Kunci kamar,Laundry,Tetangga,Kecoa,Telur,Jam malam'),
  T('kampus', 'Tugas kelompok', 'Beban,Ketua,PPT,Google Docs,Deadline,Grup WA,Ngilang,Print,Revisi,Begadang,Referensi,AI,Presentasi,Jilid,Kerkom,Alasan'),
  T('kampus', 'Jurusan kuliah', 'Kedokteran,Hukum,Teknik,Psikologi,DKV,Sastra,Akuntansi,Ilkom,Farmasi,Arsitektur,Manajemen,Pertanian,HI,Filsafat,Perfilman,Matematika'),

  T('kantor', 'Derita karjimut', 'Gajian,Tanggal tua,Lembur,UMR,BPJS,Slip gaji,Potongan,Paylater,Resign,THR,Cicilan,Promo,Bekal,Kasbon,Reimburse,Naik gaji'),
  T('kantor', 'Drama kantor', 'Meeting,Bos,HRD,Deadline,Revisi,Pantry,Absen,Gosip,Cuti,Zoom,Printer,Kopi,Grup kantor,Makan siang,Tenggo,Budak korporat'),
  T('kantor', 'Cari kerja', 'Interview,CV,LinkedIn,Psikotes,Loker,Walk in,Magang,Portofolio,Kontrak,Probation,Orang dalam,Gaji,MCU,Job fair,Ditolak,Surat lamaran'),
  T('kantor', 'Bahasa anak Jaksel', 'Which is,Literally,Basically,Healing,Overthink,Prefer,Insecure,Toxic,Vibes,Random,Anyway,Relate,Bestie,Deep talk,Burnout,Honestly'),
  T('kantor', 'Bahasa chat kantor', 'Noted,Follow up,ASAP,Mohon arahan,Terlampir,Izin cuti,Reminder,CC,Reschedule,Feedback,Approval,Best regards,Mohon maaf,Brief,Urgent,Siap Pak'),
  T('kantor', 'Kerja sampingan', 'Ojol,Jastip,Dropship,Barista,Les privat,Desain,Affiliate,Live jualan,Jual takjil,Fotografer,MC,Thrifting,Admin olshop,Freelance,Penulis,Edit video'),

  T('jajan', 'Jajanan pinggir jalan', 'Cilok,Seblak,Cireng,Batagor,Siomay,Telur gulung,Sempol,Cimol,Basreng,Martabak,Gorengan,Es teh,Corndog,Takoyaki,Dimsum,Rujak'),
  T('jajan', 'Warung pecel lele', 'Lele,Ayam,Bebek,Tahu,Tempe,Sambal,Lalapan,Nasi uduk,Kobokan,Es jeruk,Tenda,Pengamen,Usus,Kol goreng,Kerupuk,Tisu gulung'),
  T('jajan', 'Ngopi cantik', 'Matcha,Kopi susu,Croissant,Colokan,Wi-Fi,Laptop,Playlist,Barista,Oat milk,OOTD,Tumbler,Antre,Rooftop,Cheesecake,Americano,Struk'),
  T('jajan', 'Nongkrong', 'Wacana,Patungan,Telat,Otw,Gitar,UNO,Curhat,Gosip,Karaoke,Gorengan,Nobar,Biliar,Photobox,Hujan,Pulang duluan,Split bill'),
  T('jajan', 'Warteg', 'Orek,Telur balado,Sayur sop,Kangkung,Kerupuk,Es teh,Etalase,Kuah,Sambal,Bakwan,Tongkol,Nasi setengah,Perkedel,Semur,Kursi panjang,Ngutang'),
  T('jajan', 'Minimarket', 'Kasir,Promo,Struk,Kresek,Tebus murah,Es krim,Parkir,Roti,Pulsa,Sabun,Kembalian,Member,Kopi,Sosis,Mi instan,Donasi'),

  T('jakarta', 'Tempat di Jakarta', 'Monas,Ancol,Blok M,Kota Tua,SCBD,Tebet,Kemang,Senopati,PIK,Ragunan,Tanah Abang,Glodok,GBK,Bundaran HI,TMII,Pasar Senen'),
  T('jakarta', 'Pejuang KRL', 'Manggarai,Transit,Gerbong,Peron,Eskalator,Kartu,Kursi,Satpam,Ketiduran,Payung,Ransel,Bogor,Bekasi,Telat,Rebutan,Gangguan'),
  T('jakarta', 'Transportasi', 'Ojol,KRL,MRT,LRT,Busway,Angkot,Bajaj,Taksi,Kereta cepat,Bemo,Opang,Kopaja,Skuter,Damri,Jalan kaki,Kapal feri'),
  T('jakarta', 'Paling Jakarta', 'Macet,Banjir,Polusi,Klakson,Pak Ogah,Parkir liar,Demo,CFD,Gedung,Mal,Ganjil genap,Pengamen,Galian,Panas,Ondel-ondel,Flyover'),
  T('jakarta', 'Betawi', 'Ondel-ondel,Kerak telor,Lenong,Bir pletok,Soto Betawi,Roti buaya,Palang pintu,Abang None,Tanjidor,Silat,Kebaya encim,Gambang kromong,Dodol,Si Pitung,Petasan,Gabus pucung'),
  T('jakarta', 'Weekend di Jakarta', 'CFD,Lari pagi,Padel,Blok M,Museum,GBK,Pilates,Mal,Konser,Brunch,Tebet Eco Park,Tidur,Kondangan,Nobar,Bioskop,Staycation'),

  T('pop', 'Podcast', 'Host,Bintang tamu,Mikrofon,Headphone,Sponsor,Studio,Clickbait,Deep talk,Spill,Cerita horor,Klarifikasi,Klip viral,Kopi,Subscribe,Nangis,Dua jam'),
  T('pop', 'Event Jakarta', 'PRJ,Java Jazz,We The Fest,Synchronize,JakCloth,Comic Con,Comifuro,GIIAS,CFD,Art Jakarta,Big Bad Wolf,Lebaran Betawi,Fashion Week,Pensi,Maraton,Tahun baruan'),
  T('pop', 'War tiket konser', 'Lightstick,Calo,VIP,Festival,Fancam,Setlist,Encore,Photocard,Fanchant,Merch,Antrean,Jas hujan,Bias,Pingsan,Serak,Nabung'),
  T('pop', 'Genre musik', 'Dangdut,Koplo,Indie,K-pop,Keroncong,Campursari,Metal,Jazz,Hip hop,Punk,Qasidah,Funkot,Pop Melayu,Gambus,Akustik,Remix'),
  T('pop', 'Anak skena', 'Totebag,Tumbler,Kopi,Gigs,Vinyl,Analog,Thrifting,Kaos band,Zine,Kacamata,Kumis,Blok M,Poster,Headphone,Fixie,Playlist'),
  T('pop', 'Nonton bioskop', 'Popcorn,Trailer,Horor,Spoiler,Kursi pojok,Tiket,Midnight,Subtitle,Antre,AC dingin,Post credit,Anak kecil,Sekuel,Main HP,Nangis,Studio'),
  T('pop', 'Anak olahraga', 'Lari pagi,Padel,Pilates,Hyrox,Strava,Gym,Medali,Sepatu lari,Race pack,Fun run,CFD,GBK,Pace,Kram,Tumbler,Garis finis'),

  T('internet', 'Anak TikTok', 'FYP,POV,Duet,Live,Filter,Sound,Spill,Keranjang,Endorse,Challenge,Viral,Komen,Joget,Ring light,Algoritma,Streak'),
  T('internet', 'Istilah gaul', 'Aura,Rizz,Kicep,Gercep,Gabut,Mager,Baper,Salting,Healing,Red flag,FOMO,Cringe,Kalcer,Nolep,NPC,Sus'),
  T('internet', 'Meme +62', 'Kucing oren,Emak matic,Sein kiri,Tukang parkir,Rojali,Rohana,Sound horeg,Aura farming,Netizen,Bang jago,Intel bakso,Tung tung sahur,Jaket ojol,Kang cilok,Orang dalam,Pak Ogah'),
  T('internet', 'Belanja online', 'Checkout,COD,Paylater,Ongkir,Kurir,Paket,Rating,Live,Voucher,Flash sale,Bubble wrap,Refund,Unboxing,Tanggal kembar,Keranjang,Resi'),
  T('internet', 'Grup WA', 'Stiker,Hoaks,Centang biru,Salah kirim,Voice note,Read doang,Admin,Keluar grup,Polling,Status,Arsip,Mute,Tag semua,Foto profil,Japri,Selamat pagi'),
  T('internet', 'Anak gamer', 'Mobile Legends,Roblox,Free Fire,Push rank,AFK,Top up,Skin,Noob,Lag,Mabar,Warnet,Valorant,Comeback,Headset,Voice chat,Begadang'),

  T('cinta', 'Tahap PDKT', 'Gebetan,Chat,Seen,Story,Stalking,Jalan bareng,Nembak,Ditolak,Friendzone,Ghosting,HTS,Baper,Kode,Modus,Jadian,Backstreet'),
  T('cinta', 'Habis putus', 'Mantan,Balikan,Blokir,Move on,Nangis,Lagu galau,LDR,Bosan,Barang mantan,Unfollow,Karma,Restu,Curhat,Ketemu lagi,Story galau,Es krim'),
  T('cinta', 'Kencan hemat', 'Nasi goreng,Taman,Bioskop,Naik motor,Es krim,Mal,Museum,Photobox,Sunset,Angkringan,Perpus,Bakso,Toko buku,CFD,Ragunan,Split bill'),
  T('cinta', 'Sinetron', 'Amnesia,Tertukar,Mertua,Azab,Warisan,Tabrakan,Kembar,Koma,Nyamar,Tampar,Orang kaya,Nangis,Racun,Penjara,Balas dendam,Zoom muka'),
  T('cinta', 'Red flag', 'Posesif,Gengsi,Slow respon,Anak mama,Playing victim,Bahas mantan,Love bombing,Pelit,Bohong,Cek HP,Ngilang,Cemburuan,Kasar,Toxic,Ngatur,Silent treatment'),

  T('horor', 'Hantu lokal', 'Pocong,Kuntilanak,Tuyul,Genderuwo,Leak,Sundel bolong,Suster ngesot,Wewe gombel,Kuyang,Babi ngepet,Jelangkung,Palasik,Banaspati,Jenglot,Siluman,Begu ganjang'),
  T('horor', 'Tempat angker', 'Jeruk Purut,Jembatan Ancol,Rumah Kentang,Casablanca,Toko Merah,Kuburan,Toilet sekolah,Rumah kosong,Beringin,Gudang,Sumur tua,Rumah sakit,Lift kosong,Gunung,Basement,Kamar hotel'),
  T('horor', 'Uji nyali', 'Senter,Kamera,Merinding,Bau melati,Suara,Lorong,Malam Jumat,Kesurupan,Doa,Kabur,Boneka,Mati lampu,Bayangan,Dingin,Ketawa,Nangis'),
  T('horor', 'Kata orang tua', 'Potong kuku,Duduk di pintu,Siul malam,Kupu-kupu,Kedutan,Hujan panas,Foto bertiga,Nasi sisa,Nyapu malam,Buka payung,Magrib,Kucing hitam,Gerhana,Mimpi gigi,Duduk di bantal,Angka 13'),

  T('nusantara', 'Cerita rakyat', 'Malin Kundang,Bawang Merah,Timun Mas,Sangkuriang,Roro Jonggrang,Lutung Kasarung,Si Kancil,Danau Toba,Keong Mas,Si Pitung,Jaka Tarub,Ande Ande Lumut,Calon Arang,Nyi Blorong,Joko Kendil,Cindelaras'),
  T('nusantara', 'Tari daerah', 'Saman,Kecak,Jaipong,Piring,Pendet,Reog,Tor-tor,Serimpi,Barong,Cakalele,Zapin,Topeng,Kuda lumping,Gandrung,Poco-poco,Sajojo'),
  T('nusantara', 'Makanan daerah', 'Rendang,Pempek,Gudeg,Rawon,Papeda,Coto,Betutu,Bika ambon,Soto Banjar,Tinutuan,Mie Aceh,Nasi liwet,Karedok,Rujak cingur,Lumpia,Sei sapi'),
  T('nusantara', 'Tradisi daerah', 'Ngaben,Rambu Solo,Lompat batu,Pacu jalur,Karapan sapi,Sekaten,Ogoh-ogoh,Tabuik,Pasola,Siraman,Tedak siten,Bakar batu,Debus,Seren taun,Palang pintu,Nyepi'),
  T('nusantara', 'Alat musik', 'Angklung,Gamelan,Sasando,Kolintang,Tifa,Kendang,Suling,Saluang,Rebab,Gong,Bonang,Kecapi,Rebana,Talempong,Ceng-ceng,Serunai'),
  T('nusantara', 'Panggilan daerah', 'Mas,Mbak,Teteh,Akang,Abang,Mpok,Uda,Uni,Bli,Cak,Ning,Lae,Ito,Daeng,Pace,Mace'),
  T('nusantara', 'Tempat wisata', 'Borobudur,Bromo,Raja Ampat,Danau Toba,Ubud,Komodo,Dieng,Malioboro,Prambanan,Kuta,Lombok,Rinjani,Bunaken,Toraja,Puncak,Belitung'),

  T('sejarah', 'Sejarah Indonesia', 'Proklamasi,Sumpah Pemuda,VOC,Majapahit,Sriwijaya,Borobudur,Romusha,Bambu runcing,Kartini,Diponegoro,Pancasila,Gajah Mada,Batavia,Rempah,Merah Putih,Tanam paksa'),
  T('sejarah', 'Kerajaan Nusantara', 'Majapahit,Sriwijaya,Mataram,Demak,Kutai,Banjar,Singasari,Kediri,Pajajaran,Samudra Pasai,Ternate,Tidore,Gowa,Banten,Aceh,Cirebon'),
  T('sejarah', 'Jakarta tempo dulu', 'Batavia,Jayakarta,Trem,Oplet,Becak,Delman,Sunda Kelapa,Kota Tua,Fatahillah,Si Pitung,Si Jagur,VOC,Kanal,Pasar Baru,Glodok,Nyai Dasima'),

  T('keluarga', 'Lebaran', 'Mudik,Ketupat,THR,Takbiran,Nastar,Baju baru,Halalbihalal,Sarung,Macet,Zakat,Opor,Bedug,Sungkeman,Kapan nikah,Petasan,Khong Guan'),
  T('keluarga', 'Bulan puasa', 'Sahur,Bukber,War takjil,Kolak,Imsak,Ngabuburit,Tarawih,Es buah,Kurma,Begadang,Mudik,Petasan,Sarung,Haus,Azan Magrib,Gorengan'),
  T('keluarga', 'Kondangan', 'Prasmanan,Amplop,Pelaminan,Batik,Kebaya,Souvenir,Penghulu,Organ tunggal,Undangan,Janur,Mantan,Antre,Es buah,Kambing guling,Siomay,Foto'),
  T('keluarga', 'Pertanyaan tante', 'Kapan lulus,Kapan nikah,Kerja di mana,Gaji berapa,Gemukan ya,Pacar mana,Ranking berapa,Kuliah apa,Kok diem,Umur berapa,Anak siapa,Kok kurus,Ingat Tante,Kapan nyusul,Kok sendiri,Udah makan'),
  T('keluarga', 'Tujuh belasan', 'Balap karung,Panjat pinang,Makan kerupuk,Tarik tambang,Upacara,Bendera,Tumpeng,Karnaval,Kelereng,Egrang,Joget balon,Umbul-umbul,Gapura,Pak RT,Hadiah,Jalan sehat'),
  T('keluarga', 'Hari raya', 'Lebaran,Natal,Nyepi,Imlek,Waisak,Angpao,Ketupat,Pohon Natal,Barongsai,Ogoh-ogoh,THR,Lampion,Kue keranjang,Nastar,Kurban,Baju baru'),

  T('nostalgia', 'Mainan bocah', 'Layangan,Kelereng,Tamiya,Beyblade,Tazos,Bekel,Congklak,PS2,Yoyo,Sepeda,Petak umpet,Gasing,Lompat tali,Monopoli,Tamagotchi,Egrang'),
  T('nostalgia', 'Jajanan SD', 'Cilok,Permen karet,Telur gulung,Es lilin,Cakwe,Arum manis,Kue cubit,Mi lidi,Gulali,Es mambo,Cokelat koin,Makaroni,Es potong,Rambut nenek,Permen susu,Kerupuk'),
  T('nostalgia', 'Zaman BBM', 'SMS,Miscall,Nokia,BBM,Invite PIN,Nada dering,Pulsa,Snake,Bluetooth,Antena,Casing,Infrared,Friendster,Facebook,Warnet,MP3'),
];

// Intel nggak sadar: two words close enough that the odd one out may not notice.
const pairs = (cat, list) => list.split(',').map(p => ({ cat, words: p.split('/') }));
export const PAIRS = [
  ...pairs('sekolah', 'Guru BK/Wali kelas,Bolos/Izin,Remedial/Susulan,Kantin/Koperasi,Study tour/Kemah,OSIS/Pramuka,PR/Ulangan,Upacara/Senam pagi'),
  ...pairs('kampus', 'Skripsi/Tesis,UTS/UAS,Kating/Maba,KKN/Magang,Kosan/Kontrakan,Wisuda/Sidang,Dosen/Guru,Perpus/Kafe'),
  ...pairs('kantor', 'Gajian/THR,Bos/HRD,Resign/Cuti,Lembur/Begadang,UMR/Uang saku,Kasbon/Paylater,Zoom/Video call,Interview/Sidang,CV/Portofolio'),
  ...pairs('jajan', 'Cilok/Cimol,Cireng/Bakwan,Bakso/Siomay,Matcha/Thai tea,Kopi susu/Americano,Pecel lele/Ayam geprek,Warteg/Nasi Padang,Es teh/Es jeruk,Martabak/Kue cubit,Seblak/Mi ayam'),
  ...pairs('jakarta', 'KRL/MRT,Blok M/SCBD,Ancol/Dufan,Ojol/Taksi,Macet/Banjir,Monas/Bundaran HI,Angkot/Bajaj,Tanah Abang/Pasar Senen,Ondel-ondel/Badut,Satpam/Tukang parkir'),
  ...pairs('pop', 'Podcast/Radio,Konser/Festival,Lightstick/Senter,Padel/Tenis,Pilates/Yoga,Dangdut/Koplo,Bioskop/Nobar,PRJ/Pasar malam,Stand up/Teater,Fun run/Maraton'),
  ...pairs('internet', 'TikTok/Reels,Mabar/Push rank,Voice note/Telepon,Stiker/Emoji,Flash sale/Tanggal kembar,COD/Paylater,Roblox/Minecraft,Live/Story,Netizen/Fans,Stalking/Scrolling'),
  ...pairs('cinta', 'Mantan/Gebetan,PDKT/HTS,Jomblo/LDR,Bucin/Baper,Nembak/Melamar,Cemburu/Posesif,Ghosting/Putus,Move on/Healing,Kencan/Nongkrong'),
  ...pairs('horor', 'Pocong/Kuntilanak,Tuyul/Babi ngepet,Kuburan/Rumah kosong,Kesurupan/Ketindihan,Santet/Pelet,Dukun/Peramal,Mimpi buruk/Film horor,Jelangkung/Boneka'),
  ...pairs('nusantara', 'Rendang/Gulai,Pempek/Otak-otak,Rawon/Soto,Angklung/Gamelan,Batik/Songket,Bromo/Rinjani,Barong/Reog,Malin Kundang/Sangkuriang,Kuta/Ancol,Wayang/Ondel-ondel'),
  ...pairs('sejarah', 'Majapahit/Sriwijaya,Borobudur/Prambanan,Proklamasi/Sumpah Pemuda,Batavia/Jayakarta,Kartini/Cut Nyak Dien,Keris/Bambu runcing,Becak/Delman'),
  ...pairs('keluarga', 'Mudik/Liburan,Kondangan/Arisan,Ketupat/Lontong,THR/Angpao,Batik/Kebaya,Nastar/Kastengel,Amplop/Kado,Sahur/Bukber,Takjil/Gorengan,Lebaran/Natal'),
  ...pairs('nostalgia', 'Layangan/Pesawat kertas,Kelereng/Bekel,Warnet/Rental PS,Congklak/Monopoli,Petak umpet/Polisi maling,SMS/BBM,Tamiya/Beyblade,Permen karet/Gulali'),
];

const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const pick = a => a[rnd(a.length)];
const shuffle = a => a.map(v => [rnd(1e9), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const fail = m => { throw new Error(m); };
const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().replace(/\s+/g, ' ').slice(0, n);

// Goes up whenever TOPICS changes, so a game saved on a phone never points at the wrong words.
const EDITION = 2;

// An open game is a public room: it has no host, and the server moves it along on a clock.
export const newGame = (host, open = false) => ({
  edition: EDITION, host, open, rev: 1, phase: 'lobby', mode: 'classic', cats: [], choose: 'vote', players: [], nextId: 1, round: 0,
  used: [], usedPairs: [], dealer: null, pick: null, r: null,
});

// Carry on with a saved game. If the topics have changed since, keep the players and scores and start a new round.
export function resume(g) {
  if (g?.edition === EDITION) return g;
  const n = newGame(g?.host ?? 'local');
  for (const p of g?.players || []) if (!p.gone && n.players.length < MAX) n.players.push({ id: p.id, name: p.name, client: p.client, score: p.score || 0, color: p.color % MAX });
  n.nextId = Math.max(0, ...n.players.map(p => p.id)) + 1;
  return n;
}

export const present = g => g.players.filter(p => !p.gone);
const isGone = (g, id) => !present(g).some(p => p.id === id);
const isDone = g => g.phase === 'result' || g.phase === 'over';
const turn = r => r.order[r.clues.length % r.order.length];
const cats = g => g.cats.length ? g.cats : Object.keys(CATS);
const freeColors = g => [...Array(MAX).keys()].filter(c => !g.players.some(p => p.color === c));

// Entries nobody has had yet, starting over once they run out.
function unused(g, key, all, cat) {
  const pool = [...all.keys()].filter(i => cat.includes(all[i].cat));
  let left = pool.filter(i => !g[key].includes(i));
  if (!left.length) { g[key] = g[key].filter(i => !pool.includes(i)); left = pool; }
  return left;
}

// Up to three things to vote on: topics, or just categories when a topic name would give too much away.
function offers(g) {
  if (g.mode === 'blind') return shuffle(cats(g)).slice(0, 3);
  const mixed = shuffle(unused(g, 'used', TOPICS, cats(g)));
  const fresh = mixed.filter((t, i) => mixed.findIndex(u => TOPICS[u].cat === TOPICS[t].cat) === i);
  return [...fresh, ...mixed.filter(t => !fresh.includes(t))].slice(0, 3);
}

function start(g) {
  g.players = present(g);
  if (g.players.length < MIN) fail(`Butuh minimal ${MIN} pemain.`);
  g.r = null;
  const options = offers(g);
  if (g.choose === 'random' || options.length < 2) return deal(g, options[0]);
  g.pick = { options, votes: {} };
  g.phase = 'pick';
}

// Most votes wins. A tie, or no votes at all, is settled at random.
function decide(g) {
  const { options, votes } = g.pick, n = options.map((_, i) => Object.values(votes).filter(v => v === i).length);
  deal(g, options[pick(n.flatMap((v, i) => v === Math.max(...n) ? [i] : []))]);
}

function deal(g, choice) {
  const blind = g.mode === 'blind', topic = blind ? pick(unused(g, 'usedPairs', PAIRS, [choice])) : choice;
  g[blind ? 'usedPairs' : 'used'].push(topic);
  g.players = present(g);
  const at = Math.max(0, g.players.findIndex(p => p.id === g.dealer));
  const from = g.round === 0 ? rnd(g.players.length) : at;
  const order = g.players.map((_, i) => g.players[(from + i) % g.players.length].id);
  g.pick = null;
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
  if (g.phase === 'pick') {
    if (present(g).length < MIN) { g.phase = 'lobby'; g.pick = null; }
    else if (present(g).every(p => g.pick.votes[p.id] != null)) decide(g);
    return;
  }
  const r = g.r, here = r.order.filter(id => !isGone(g, id));
  if (g.phase === 'reveal' && here.every(id => r.seen.includes(id))) g.phase = 'clues';
  if (g.phase === 'clues') {
    const total = r.order.length * r.laps;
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
  if (!r?.order.includes(id)) {
    g.players = g.players.filter(x => x !== p);
    if (g.phase === 'pick') settle(g);
    return;
  }
  p.gone = true;
  if (isDone(g)) return;
  if (id === r.imp || r.order.filter(i => !isGone(g, i)).length < MIN) finish(g, 'void'); else settle(g);
}

// An open game's clock ran out. Returns players who missed two moves in a row.
export function expire(g) {
  const r = g.r, idle = [];
  switch (g.phase) {
    case 'pick': decide(g); break;
    case 'reveal': r.seen = [...r.order]; break;
    case 'clues': idle.push(turn(r)); r.clues.push({ id: turn(r), word: null, skip: true }); break;
    case 'discuss': g.phase = 'vote'; break;
    case 'vote': idle.push(...r.order.filter(id => !r.votes[id])); count(g); break;
    case 'tie': idle.push(r.order[0]); finish(g, 'escaped'); break;
    case 'guess': idle.push(r.imp); finish(g, 'caught'); break;
    default: // Waiting, or between rounds: go again if enough people are here.
      if (g.phase === 'over') for (const p of g.players) p.score = 0;
      if (present(g).length < MIN) { g.players = present(g); g.phase = 'lobby'; g.r = null; break; }
      g.mode = g.round % 2 ? 'blind' : 'classic';
      start(g);
  }
  if (g.r && !isDone(g)) settle(g);
  g.rev++;
  return present(g).filter(p => idle.includes(p.id) && (p.idle = (p.idle || 0) + 1) >= 2);
}

export function act(g, client, a) {
  const r = g.r, isHost = client === g.host;
  const host = () => isHost || fail('Cuma host yang bisa.');
  const phase = (...p) => p.includes(g.phase) || fail('Gamenya udah lanjut.');
  const mine = id => {
    const p = present(g).find(p => p.id === id);
    return p && p.client === client ? p : fail('Pemain itu bukan di HP ini.');
  };
  // For moves in a round. People who arrive mid-round watch until the next one.
  const seat = id => {
    const p = mine(id);
    if (!r.order.includes(id)) fail('Lo ikut mulai ronde berikutnya.');
    p.idle = 0;
  };
  switch (a?.type) {
    case 'add': {
      if (!g.open && !['lobby', 'result', 'over'].includes(g.phase)) fail('Lagi main. Masuknya nanti, pas rondenya selesai.');
      if (present(g).length >= MAX) fail(`Udah penuh, maksimal ${MAX} pemain.`);
      const name = clean(a.name, g.open ? 24 : 14) || fail('Isi namanya dulu.');
      if (g.players.some(p => p.name.toLowerCase() === name.toLowerCase())) fail('Namanya udah dipakai. Ganti yang lain.');
      g.players.push({ id: g.nextId++, name, client, score: 0, color: freeColors(g)[0] ?? g.nextId % MAX });
      break;
    }
    case 'remove': {
      phase('lobby');
      if (!isHost) mine(a.id);
      g.players = g.players.filter(p => p.id !== a.id);
      if (g.players.length && !g.players.some(p => p.client === g.host)) g.host = g.players[0].client;
      break;
    }
    // Swap a player's character for the next one nobody is using.
    case 'skin': {
      phase('lobby');
      const p = isHost ? g.players.find(p => p.id === a.id) || fail('Pilih pemain lain.') : mine(a.id), free = freeColors(g);
      p.color = free.find(c => c > p.color) ?? free[0] ?? p.color;
      break;
    }
    case 'mode': host(); phase('lobby', 'result'); g.mode = a.mode === 'blind' ? 'blind' : 'classic'; break;
    case 'choose': host(); phase('lobby', 'result'); g.choose = a.by === 'random' ? 'random' : 'vote'; break;
    // Tap to add or remove a category. An empty list means all of them.
    case 'cat': {
      host(); phase('lobby', 'result');
      if (a.cat === 'all') g.cats = [];
      else if (Object.hasOwn(CATS, a.cat)) g.cats = g.cats.includes(a.cat) ? g.cats.filter(x => x !== a.cat) : [...g.cats, a.cat];
      break;
    }
    case 'start': host(); phase('lobby', 'result'); start(g); break;
    // One tap votes for everyone sharing the phone, so on a single phone it decides straight away.
    case 'pick': {
      phase('pick');
      const own = present(g).filter(p => p.client === client);
      if (!own.length || !Number.isInteger(a.n) || !(a.n in g.pick.options)) fail('Pilih salah satu topik.');
      for (const p of own) { g.pick.votes[p.id] = a.n; p.idle = 0; }
      settle(g);
      break;
    }
    case 'pick-close': host(); phase('pick'); decide(g); break;
    case 'seen': phase('reveal'); seat(a.id); if (!r.seen.includes(a.id)) r.seen.push(a.id); settle(g); break;
    case 'clue': {
      phase('clues'); seat(a.id);
      if (turn(r) !== a.id) fail('Belum giliran lo.');
      r.clues.push({ id: a.id, word: a.aloud ? null : clean(a.word, 24) || fail('Tulis satu kata dulu.') });
      settle(g);
      break;
    }
    case 'vote-open': host(); phase('discuss'); g.phase = 'vote'; break;
    // In open games the vote starts once more than half are ready.
    case 'ready': {
      phase('discuss'); seat(a.id);
      if (!g.open) fail('Host yang buka voting.');
      if (!r.ready.includes(a.id)) r.ready.push(a.id);
      settle(g);
      break;
    }
    case 'vote': {
      phase('vote'); seat(a.id);
      if (a.id === a.for || !r.order.includes(a.for) || isGone(g, a.for)) fail('Pilih pemain lain.');
      r.votes[a.id] = a.for;
      settle(g);
      break;
    }
    case 'tie': phase('tie'); seat(r.order[0]); r.tied.includes(a.for) && !isGone(g, a.for) || fail('Pilih salah satu yang seri.'); accuse(g, a.for); break;
    case 'guess': {
      phase('guess'); seat(r.imp);
      if (!Number.isInteger(a.word) || a.word < 0 || a.word > 15 || r.guesses.includes(a.word)) fail('Pilih kata lain.');
      r.guesses.push(a.word); r.left--;
      if (a.word === r.secret) finish(g, 'stolen'); else if (!r.left) finish(g, 'caught');
      break;
    }
    case 'lobby': host(); g.phase = 'lobby'; g.r = null; g.pick = null; break;
    case 'again': host(); phase('over'); g.players.forEach(p => { p.score = 0; }); g.phase = 'lobby'; g.r = null; g.round = 0; break;
    default: fail('Langkahnya nggak dikenal.');
  }
  g.rev++;
}

// What one phone is allowed to know. Secrets for other phones never leave the server.
export function view(g, client, online = () => true) {
  const r = g.r, done = isDone(g);
  const v = {
    rev: g.rev, phase: g.phase, open: !!g.open, mode: g.mode, cats: g.cats, choose: g.choose, round: g.round, host: client === g.host,
    players: g.players.map(p => ({ id: p.id, name: p.name, score: p.score, color: p.color, mine: p.client === client && !p.gone, host: p.client === g.host, gone: !!p.gone, online: !p.gone && online(p.client) })),
  };
  if (g.pick) v.pick = {
    options: g.pick.options.map(o => g.mode === 'blind' ? { name: CATS[o] } : { name: TOPICS[o].name, cat: CATS[TOPICS[o].cat] }),
    votes: g.pick.votes,
  };
  if (!r) return v;
  const cards = {}, pair = r.blind && PAIRS[r.topic].words, topic = !r.blind && TOPICS[r.topic];
  for (const p of present(g)) if (p.client === client && r.order.includes(p.id)) cards[p.id] = pair ? { word: pair[p.id === r.imp ? 1 - r.secret : r.secret] } : p.id === r.imp ? { imp: true } : { secret: r.secret };
  v.r = {
    // In blind mode nothing here may hint at whose word is the odd one. The category is known to all.
    ...(pair ? { blind: true, topic: CATS[PAIRS[r.topic].cat] } : { topic: topic.name, words: topic.words }),
    turn: turn(r), lap: Math.floor(r.clues.length / r.order.length) + 1, laps: r.laps, order: r.order, seen: r.seen, clues: r.clues, ready: r.ready, cards,
    voted: Object.keys(r.votes).map(Number), tied: r.tied, accused: r.accused, guesses: r.guesses, left: r.left,
  };
  if (g.phase === 'guess' || done) v.r.imp = r.imp;
  if (done) Object.assign(v.r, { word: pair ? pair[r.secret] : topic.words[r.secret], decoy: pair ? pair[1 - r.secret] : null, votes: r.votes, outcome: r.outcome, points: r.points });
  return v;
}
