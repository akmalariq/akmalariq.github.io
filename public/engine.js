// Game rules. Runs unchanged in the browser (one phone) and on the server (rooms).
// A "client" is a phone. A phone can hold one player or several.

export const MIN = 3, MAX = 10, TARGET = 5, LAPS = 3;

export const CATS = {
  sekolah: 'Anak sekolah', kampus: 'Anak kuliahan', kantor: 'Karjimut', jajan: 'Jajan & nongkrong',
  jakarta: 'Jakarta banget', pop: 'Pop culture', internet: 'Internet & meme', cinta: 'Cinta-cintaan',
  horor: 'Horor lokal', nusantara: 'Nusantara', sejarah: 'Sejarah', keluarga: 'Keluarga & hari raya', nostalgia: 'Nostalgia',
};

const T = (cat, name, words) => ({ cat, name, words: words.split(/, ?/) });
// Four rows of four look-alikes, so that one clue fits several words and nobody gives the word away by accident.
// Keep words short enough for a phone. Change EDITION below if you reorder or remove any.
export const TOPICS = [
  T('sekolah', 'Drama SMA', 'Remedial,Susulan,Ulangan,Try out, Bolos,Cabut,Izin,Telat, Guru BK,Wali kelas,Guru piket,Kepsek, Class meeting,Pensi,Study tour,Perpisahan'),
  T('sekolah', 'Mata pelajaran', 'Matematika,Fisika,Kimia,Akuntansi, Sejarah,PPKn,Sosiologi,Geografi, Bahasa Inggris,Bahasa Jepang,Bahasa Arab,Bahasa Jawa, Seni budaya,Prakarya,PJOK,Informatika'),
  T('sekolah', 'Isi tas sekolah', 'Pulpen,Pensil,Spidol,Stabilo, Buku tulis,Buku paket,LKS,Binder, Parfum,Sisir,Cermin,Lip balm, Powerbank,Charger,Earphone,Kalkulator'),
  T('sekolah', 'Alasan telat', 'Macet,Ban bocor,Bensin habis,Ditilang, Ketiduran,Alarm mati,Begadang,Lupa hari, Hujan,Banjir,Mati lampu,Air mati, Sakit perut,Antre mandi,Nganter adik,Cari kunci'),
  T('sekolah', 'Ekskul', 'Basket,Futsal,Voli,Badminton, Pramuka,Paskibra,PMR,Pecinta alam, Padus,Band,Modern dance,Teater, Jurnalistik,Fotografi,KIR,Robotik'),

  T('kampus', 'Hidup mahasiswa', 'Skripsi,Revisi,Sidang,Bimbingan, UTS,UAS,Kuis,Praktikum, Dosen,Kating,Asdos,Kaprodi, KKN,Magang,Organisasi,Lomba'),
  T('kampus', 'Anak kos', 'Token listrik,Galon,Wi-Fi,Gas, Indomie,Telur,Nasi,Sarden, Ibu kos,Penjaga kos,Tetangga,Anak baru, Kasur,Kipas,Lemari,Rice cooker'),
  T('kampus', 'Tugas kelompok', 'PPT,Canva,Word,Google Docs, Ketua,Beban,Tukang print,Presenter, Ngilang,Telat,Ghosting,Alasan, Deadline,Revisi,Begadang,Kerkom'),
  T('kampus', 'Jurusan kuliah', 'Kedokteran,Farmasi,Gizi,Psikologi, Teknik mesin,Teknik sipil,Arsitektur,Informatika, Akuntansi,Manajemen,Ekonomi,Bisnis, Hukum,HI,Ilkom,Sastra'),
  T('kampus', 'Ospek', 'Kakak galak,Ketua panitia,Maba,Mentor, Name tag,Topi kertas,Pita,Papan nama, Yel-yel,Games,Pentas seni,Sambutan, Dihukum,Push up,Telat,Baris'),

  T('kantor', 'Derita karjimut', 'Gaji,THR,Bonus,Komisi, Cicilan,Paylater,Kasbon,Pinjol, Potongan,BPJS,Pajak,Denda telat, Lembur,Meeting,Revisi,Deadline'),
  T('kantor', 'Drama kantor', 'Bos,HRD,Senior,Anak magang, Gosip,Cari muka,Nyinyir,Adu domba, Pantry,Lift,Toilet,Smoking area, Meeting,Zoom,Briefing,Evaluasi'),
  T('kantor', 'Cari kerja', 'CV,Portofolio,Surat lamaran,Ijazah, Interview,Psikotes,MCU,Nego gaji, Loker,Job fair,LinkedIn,Walk in, Magang,Kontrak,Probation,Karyawan tetap'),
  T('kantor', 'Bahasa anak Jaksel', 'Literally,Basically,Honestly,Actually, Overthink,Insecure,Burnout,Anxious, Healing,Me time,Staycation,Self reward, Toxic,Red flag,Ghosting,Drama'),
  T('kantor', 'Bahasa chat kantor', 'Noted,Siap Pak,Baik Bu,Well noted, ASAP,Urgent,Segera,Hari ini, Follow up,Reminder,Cek email,Ditunggu, Izin sakit,Izin cuti,Izin telat,WFH'),
  T('kantor', 'Kerja sampingan', 'Ojol,Kurir,Sopir,Jastip, Dropship,Affiliate,Live jualan,Admin olshop, Desain,Edit video,Penulis,Fotografer, Les privat,MC,Barista,Penyanyi kafe'),

  T('jajan', 'Jajanan pinggir jalan', 'Cilok,Cimol,Cireng,Cilor, Batagor,Siomay,Dimsum,Bakso goreng, Sempol,Telur gulung,Sosis bakar,Maklor, Martabak,Kue cubit,Pukis,Kue pancong'),
  T('jajan', 'Warung pecel lele', 'Lele,Nila,Gurame,Bawal, Ayam,Bebek,Puyuh,Burung dara, Tahu,Tempe,Terong,Kol goreng, Sambal,Lalapan,Nasi uduk,Kremes'),
  T('jajan', 'Ngopi cantik', 'Americano,Latte,Cappuccino,Kopi susu, Matcha,Thai tea,Cokelat,Teh tarik, Croissant,Cheesecake,Brownies,Donat, Wi-Fi,Colokan,Laptop,Playlist'),
  T('jajan', 'Nongkrong', 'Wacana,Ngaret,Otw,Batal, UNO,Monopoli,Mabar,Biliar, Gitaran,Karaoke,Nobar,Konser, Curhat,Gosip,Debat,Deep talk'),
  T('jajan', 'Warteg', 'Orek,Tahu,Tempe,Perkedel, Kangkung,Sayur sop,Toge,Daun singkong, Telur balado,Telur dadar,Telur asin,Ceplok, Tongkol,Teri,Lele,Cumi'),
  T('jajan', 'Minimarket', 'Kasir,Tukang parkir,Satpam,Kurir, Promo,Diskon,Tebus murah,Cashback, Struk,Kresek,Kembalian,Kartu member, Es krim,Cokelat,Keripik,Permen'),

  T('jakarta', 'Tempat di Jakarta', 'Senopati,Kemang,SCBD,Blok M, Ancol,Ragunan,TMII,Monas, Tanah Abang,Mangga Dua,Pasar Senen,Glodok, PIK,Kelapa Gading,Pluit,Sunter'),
  T('jakarta', 'Pejuang KRL', 'Manggarai,Tanah Abang,Duri,Sudirman, Bogor,Bekasi,Depok,Tangerang, Peron,Eskalator,Gerbong,Gate, Ketiduran,Kelewatan,Telat,Berdiri'),
  T('jakarta', 'Transportasi', 'KRL,MRT,LRT,Kereta cepat, Angkot,Bajaj,Bemo,Becak, Ojol,Opang,Taksi,Taksi online, Busway,Kopaja,Damri,Travel'),
  T('jakarta', 'Paling Jakarta', 'Macet,Klakson,Ganjil genap,Flyover, Banjir,Hujan,Polusi,Panas, Pak Ogah,Tukang parkir,Pengamen,Ojol, Gedung,Mal,Apartemen,Proyek'),
  T('jakarta', 'Betawi', 'Kerak telor,Soto Betawi,Gabus pucung,Nasi ulam, Ondel-ondel,Lenong,Tanjidor,Topeng Betawi, Dodol,Roti buaya,Kembang goyang,Bir pletok, Silat,Palang pintu,Si Pitung,Jawara'),
  T('jakarta', 'Weekend di Jakarta', 'Lari pagi,Sepedaan,Pilates,Padel, Bioskop,Konser,Karaoke,Nobar, Museum,Pameran,Ragunan,Kota Tua, Rebahan,Tidur,Bersih-bersih,Maraton film'),

  T('pop', 'Podcast', 'Host,Bintang tamu,Produser,Editor, Mikrofon,Headphone,Kamera,Lampu, Curhat,Klarifikasi,Spill,Debat, Subscribe,Like,Komen,Share'),
  T('pop', 'Event Jakarta', 'Java Jazz,We The Fest,Synchronize,Pestapora, PRJ,GIIAS,Big Bad Wolf,JakCloth, Comic Con,Comifuro,Art Jakarta,Fashion Week, Maraton,Fun run,CFD,Tahun baruan'),
  T('pop', 'War tiket konser', 'Antrean,Loading,Sold out,Refund, VIP,Festival,Tribun,Early entry, Lightstick,Photocard,Merch,Banner, Encore,Setlist,Opening,Fanchant'),
  T('pop', 'Genre musik', 'Dangdut,Koplo,Campursari,Keroncong, Rock,Metal,Punk,Emo, K-pop,J-pop,Pop Melayu,Pop, Jazz,Indie,Akustik,Folk'),
  T('pop', 'Anak skena', 'Vinyl,Kaset,CD,Walkman, Totebag,Kaos band,Topi,Jaket, Kamera analog,Kamera digital,Polaroid,Photobox, Gigs,Thrifting,Pameran,Nongkrong'),
  T('pop', 'Nonton bioskop', 'Popcorn,Soda,Nachos,Hotdog, Horor,Komedi,Romantis,Action, Trailer,Iklan,Post credit,Sekuel, Kursi depan,Kursi pojok,Kursi tengah,Lorong'),
  T('pop', 'Anak olahraga', 'Padel,Tenis,Badminton,Pingpong, Pilates,Yoga,Gym,Zumba, Lari pagi,Maraton,Fun run,Trail run, Medali,Jersey,Race pack,Strava'),

  T('internet', 'Anak TikTok', 'FYP,Viral,Trending,Algoritma, Joget,Duet,Challenge,Lipsync, Filter,Ring light,Sound,Transisi, Endorse,Affiliate,Live,Keranjang'),
  T('internet', 'Istilah gaul', 'Gabut,Mager,Rebahan,Bosen, Baper,Salting,Bucin,Galau, Rizz,Aura,Slay,Kalcer, Cringe,Norak,Alay,Jamet'),
  T('internet', 'Meme +62', 'Emak matic,Sein kiri,Bang jago,Anak racing, Rojali,Rohana,Tukang parkir,Pak Ogah, Sound horeg,Telolet,Tung tung sahur,Joget Sadbor, Kucing oren,Intel bakso,Netizen,Kang cilok'),
  T('internet', 'Belanja online', 'Voucher,Flash sale,Cashback,Gratis ongkir, COD,Paylater,Transfer,E-wallet, Kurir,Paket,Resi,Gudang, Rating,Refund,Komplain,Unboxing'),
  T('internet', 'Grup WA', 'Stiker,GIF,Emoji,Meme, Hoaks,Broadcast,Iklan,Selamat pagi, Read doang,Mute,Arsip,Keluar grup, Voice note,Video call,Telepon,Polling'),
  T('internet', 'Anak gamer', 'Mobile Legends,Free Fire,PUBG,Valorant, Roblox,Minecraft,The Sims,Harvest Moon, Noob,AFK,Toxic,Lag, Skin,Diamond,Top up,Battle pass'),

  T('cinta', 'Tahap PDKT', 'Gebetan,Crush,Mantan,HTS, Stalking,Modus,Kode,Gombal, Ditolak,Friendzone,Ghosting,PHP, Jalan bareng,Telponan,Chat,Bales story'),
  T('cinta', 'Habis putus', 'Blokir,Unfollow,Hapus foto,Ganti nomor, Nangis,Lagu galau,Begadang,Curhat, Balikan,CLBK,Ketemu lagi,Kangen, Orang ketiga,LDR,Restu,Bosan'),
  T('cinta', 'Kencan hemat', 'Taman,Pantai,Alun-alun,CFD, Bakso,Mi ayam,Nasi goreng,Angkringan, Bioskop,Photobox,Timezone,Karaoke, Museum,Perpus,Toko buku,Pameran'),
  T('cinta', 'Sinetron', 'Amnesia,Koma,Lumpuh,Buta, Mertua,Ibu tiri,Pelakor,Saudara tiri, Tertukar,Kembar,Nyamar,Anak hilang, Tabrakan,Diculik,Diracun,Jatuh'),
  T('cinta', 'Red flag', 'Posesif,Cemburuan,Ngatur,Cek HP, Ngilang,Slow respon,Cuek,Silent treatment, Bohong,Selingkuh,Ingkar janji,Banyak rahasia, Kasar,Egois,Pelit,Gengsi'),

  T('horor', 'Hantu lokal', 'Kuntilanak,Sundel bolong,Wewe gombel,Suster ngesot, Pocong,Tuyul,Genderuwo,Jerangkong, Leak,Kuyang,Banaspati,Siluman, Babi ngepet,Jenglot,Jelangkung,Nyi Blorong'),
  T('horor', 'Tempat angker', 'Rumah kosong,Rumah tua,Vila,Gudang, Rumah sakit,Kamar mayat,Kuburan,Ambulans, Toilet sekolah,Kelas kosong,Lab,Perpus, Basement,Lift,Lorong,Tangga darurat'),
  T('horor', 'Uji nyali', 'Suara,Ketawa,Nangis,Bisikan, Senter,Lilin,Mati lampu,Bayangan, Merinding,Keringetan,Gemetar,Pingsan, Bau melati,Dupa,Kemenyan,Bau busuk'),
  T('horor', 'Kata orang tua', 'Siul malam,Potong kuku,Nyapu malam,Keluar magrib, Kupu-kupu,Cicak,Kucing hitam,Burung hantu, Kedutan,Mimpi gigi,Telinga denging,Bersin, Duduk di pintu,Duduk di bantal,Buka payung,Foto bertiga'),
  T('horor', 'Dunia mistis', 'Keris,Batu akik,Jimat,Susuk, Boneka,Cermin,Topeng,Lukisan, Kemenyan,Dupa,Lilin,Kembang, Santet,Pelet,Pesugihan,Guna-guna'),

  T('nusantara', 'Cerita rakyat', 'Malin Kundang,Sangkuriang,Danau Toba,Batu Menangis, Bawang Merah,Ande Ande Lumut,Keong Mas,Cindelaras, Roro Jonggrang,Lutung Kasarung,Jaka Tarub,Nyi Roro Kidul, Si Kancil,Timun Mas,Si Pitung,Buto Ijo'),
  T('nusantara', 'Tari daerah', 'Kecak,Pendet,Barong,Legong, Saman,Piring,Zapin,Tor-tor, Jaipong,Topeng,Serimpi,Merak, Kuda lumping,Reog,Poco-poco,Sajojo'),
  T('nusantara', 'Makanan daerah', 'Rendang,Gulai,Dendeng,Semur, Rawon,Soto,Coto,Konro, Pempek,Tekwan,Otak-otak,Batagor, Gudeg,Pecel,Karedok,Gado-gado'),
  T('nusantara', 'Tradisi daerah', 'Ngaben,Rambu Solo,Tahlilan,Nyekar, Karapan sapi,Pacu jalur,Pasola,Adu domba, Ogoh-ogoh,Sekaten,Seren taun,Grebeg, Siraman,Tedak siten,Palang pintu,Tujuh bulanan'),
  T('nusantara', 'Alat musik', 'Angklung,Gamelan,Kolintang,Talempong, Kendang,Rebana,Tifa,Bedug, Suling,Saluang,Harmonika,Terompet, Sasando,Kecapi,Rebab,Ukulele'),
  T('nusantara', 'Panggilan daerah', 'Mas,Mbak,Cak,Ning, Akang,Teteh,Aa,Neng, Uda,Uni,Abang,Kakak, Bli,Gus,Daeng,Lae'),
  T('nusantara', 'Tempat wisata', 'Borobudur,Prambanan,Dieng,Malioboro, Bromo,Rinjani,Merapi,Papandayan, Kuta,Ubud,Uluwatu,Canggu, Raja Ampat,Bunaken,Komodo,Belitung'),

  T('sejarah', 'Sejarah Indonesia', 'Proklamasi,Sumpah Pemuda,Pancasila,Merah Putih, VOC,Rempah,Tanam paksa,Romusha, Diponegoro,Pattimura,Kartini,Cut Nyak Dien, Majapahit,Sriwijaya,Gajah Mada,Borobudur'),
  T('sejarah', 'Kerajaan Nusantara', 'Majapahit,Singasari,Kediri,Mataram, Demak,Banten,Cirebon,Aceh, Sriwijaya,Samudra Pasai,Kutai,Pajajaran, Ternate,Tidore,Gowa,Bone'),
  T('sejarah', 'Jakarta tempo dulu', 'Trem,Oplet,Becak,Delman, Batavia,Jayakarta,Sunda Kelapa,Betawi, Kota Tua,Fatahillah,Toko Merah,Pasar Baru, Si Pitung,Si Jampang,Nyai Dasima,Si Manis'),
  T('sejarah', 'Pahlawan nasional', 'Diponegoro,Pattimura,Imam Bonjol,Hasanuddin, Kartini,Cut Nyak Dien,Dewi Sartika,Martha Tiahahu, Soekarno,Hatta,Sjahrir,Tan Malaka, Sudirman,Bung Tomo,Gatot Subroto,Ahmad Yani'),

  T('keluarga', 'Lebaran', 'Ketupat,Opor,Rendang,Sambal goreng, Nastar,Kastengel,Putri salju,Khong Guan, Mudik,Macet,Tiket,Arus balik, Sungkeman,Halalbihalal,THR,Takbiran'),
  T('keluarga', 'Bulan puasa', 'Sahur,Imsak,Buka,Azan Magrib, Kolak,Es buah,Kurma,Gorengan, Tarawih,Tadarus,Pesantren kilat,Itikaf, Ngabuburit,Bukber,War takjil,Petasan'),
  T('keluarga', 'Kondangan', 'Batik,Kebaya,Gaun,Jas, Amplop,Souvenir,Kado,Undangan, Prasmanan,Kambing guling,Siomay,Es buah, Pelaminan,Ijab kabul,Foto bareng,Organ tunggal'),
  T('keluarga', 'Pertanyaan tante', 'Kapan lulus,Kapan sidang,Ranking berapa,Kuliah apa, Kapan nikah,Kapan nyusul,Pacar mana,Kok sendiri, Kerja di mana,Gaji berapa,Udah PNS,Kapan mapan, Udah makan,Nambah lagi,Kok gemukan,Kok kurus'),
  T('keluarga', 'Tujuh belasan', 'Balap karung,Balap kelereng,Balap bakiak,Egrang, Panjat pinang,Tarik tambang,Joget balon,Makan kerupuk, Upacara,Bendera,Indonesia Raya,Paskibra, Karnaval,Tumpeng,Malam puncak,Gapura'),
  T('keluarga', 'Hari raya', 'Lebaran,Idul Adha,Natal,Imlek, Nyepi,Waisak,Galungan,Tahun baru, Ketupat,Nastar,Kue keranjang,Opor, Angpao,THR,Kado,Parsel'),

  T('nostalgia', 'Mainan bocah', 'Layangan,Kelereng,Gasing,Egrang, Tamiya,Beyblade,Yoyo,Tazos, Congklak,Bekel,Lompat tali,Masak-masakan, Petak umpet,Petak jongkok,Gobak sodor,Polisi maling'),
  T('nostalgia', 'Jajanan SD', 'Es lilin,Es mambo,Es potong,Es serut, Permen karet,Gulali,Arum manis,Permen susu, Telur gulung,Cilok,Sosis goreng,Mi lidi, Kue cubit,Rambut nenek,Kue leker,Cakwe'),
  T('nostalgia', 'Zaman BBM', 'BBM,SMS,Facebook,Friendster, Nokia,BlackBerry,Sony Ericsson,Esia, Pulsa,Miscall,Nada dering,Invite PIN, Warnet,MP3,Snake,Rental PS'),
  T('nostalgia', 'Kartun Minggu pagi', 'Doraemon,Shinchan,Detektif Conan,Ninja Hatori, Dragon Ball,Naruto,One Piece,Inuyasha, Digimon,Pokemon,Beyblade,Yu-Gi-Oh, SpongeBob,Tom and Jerry,Scooby Doo,Popeye'),
];

// Intel nggak sadar: two words close enough that the odd one out may not notice.
const pairs = (cat, list) => list.split(',').map(p => ({ cat, words: p.split('/') }));
export const PAIRS = [
  ...pairs('sekolah', 'Guru BK/Wali kelas,Bolos/Izin,Remedial/Susulan,Kantin/Koperasi,Study tour/Kemah,OSIS/Pramuka,PR/Ulangan,Upacara/Senam pagi'),
  ...pairs('kampus', 'Skripsi/Tesis,UTS/UAS,Kating/Maba,KKN/Magang,Kosan/Kontrakan,Wisuda/Sidang,Dosen/Guru,Perpus/Toko buku'),
  ...pairs('kantor', 'Gajian/THR,Bos/HRD,Resign/Cuti,Lembur/Begadang,UMR/Uang saku,Kasbon/Paylater,Zoom/Video call,Interview/Sidang,CV/Portofolio'),
  ...pairs('jajan', 'Cilok/Cimol,Cireng/Bakwan,Bakso/Siomay,Matcha/Thai tea,Kopi susu/Americano,Pecel lele/Ayam geprek,Warteg/Nasi Padang,Es teh/Es jeruk,Martabak/Kue cubit,Seblak/Mi ayam'),
  ...pairs('jakarta', 'KRL/MRT,Blok M/SCBD,Ancol/Dufan,Ojol/Taksi,Macet/Banjir,Monas/Bundaran HI,Angkot/Bajaj,Tanah Abang/Pasar Senen,Ondel-ondel/Badut,Satpam/Tukang parkir'),
  ...pairs('pop', 'Podcast/Radio,Konser/Festival,Lightstick/Senter,Padel/Tenis,Pilates/Yoga,Dangdut/Koplo,Bioskop/Nobar,PRJ/Pasar malam,Stand up/Teater,Fun run/Maraton'),
  ...pairs('internet', 'TikTok/Reels,Mabar/Push rank,Voice note/Telepon,Stiker/Emoji,Flash sale/Tanggal kembar,COD/Paylater,Roblox/Minecraft,Live/Story,Netizen/Fans,Stalking/Scrolling'),
  ...pairs('cinta', 'Mantan/Gebetan,PDKT/HTS,Jomblo/LDR,Bucin/Baper,Nembak/Melamar,Cemburu/Posesif,Ghosting/Putus,Move on/Healing,Kencan/Nongkrong'),
  ...pairs('horor', 'Pocong/Kuntilanak,Tuyul/Babi ngepet,Kuburan/Rumah kosong,Kesurupan/Ketindihan,Santet/Pelet,Dukun/Peramal,Mimpi buruk/Film horor,Jelangkung/Boneka'),
  ...pairs('nusantara', 'Rendang/Gulai,Pempek/Otak-otak,Rawon/Soto,Angklung/Gamelan,Batik/Songket,Bromo/Rinjani,Barong/Reog,Malin Kundang/Sangkuriang,Kuta/Ancol,Wayang/Ondel-ondel'),
  ...pairs('sejarah', 'Majapahit/Sriwijaya,Borobudur/Prambanan,Proklamasi/Sumpah Pemuda,Batavia/Jayakarta,Kartini/Cut Nyak Dien,Keris/Bambu runcing,Becak/Delman,Soekarno/Hatta,Diponegoro/Pattimura'),
  ...pairs('keluarga', 'Mudik/Liburan,Kondangan/Arisan,Ketupat/Lontong,THR/Angpao,Batik/Kebaya,Nastar/Kastengel,Amplop/Kado,Sahur/Bukber,Takjil/Gorengan,Lebaran/Natal'),
  ...pairs('nostalgia', 'Layangan/Pesawat kertas,Kelereng/Bekel,Warnet/Rental PS,Congklak/Monopoli,Petak umpet/Polisi maling,SMS/BBM,Tamiya/Beyblade,Permen karet/Gulali,Doraemon/Shinchan,Naruto/One Piece'),
];

const rnd = n => crypto.getRandomValues(new Uint32Array(1))[0] % n;
const pick = a => a[rnd(a.length)];
// Things to fill a homemade card with. The host can also type a topic.
export const PROMPTS = [
  'Kafe di Jakarta', 'Mal di Jakarta', 'Tempat nongkrong', 'Tempat makan enak', 'Stasiun KRL', 'Kota di Indonesia', 'Tempat liburan', 'Negara impian',
  'Jajanan favorit', 'Camilan minimarket', 'Minuman kekinian', 'Isi kulkas', 'Buah',
  'Film Indonesia', 'Film horor', 'Lagu galau', 'Penyanyi Indonesia', 'Band Indonesia', 'Grup K-pop', 'Anime', 'Kartun masa kecil', 'Superhero', 'Orang terkenal', 'Youtuber', 'Klub bola', 'Game',
  'Aplikasi di HP', 'Merek sepatu', 'Merek skincare', 'Barang di kamar', 'Barang yang sering hilang', 'Kado ulang tahun', 'Pekerjaan', 'Olahraga', 'Hewan',
  'Alasan putus', 'Alasan batal nongkrong', 'Red flag pasangan', 'Hal yang bikin kesal', 'Kebiasaan aneh',
];
// A homemade card has up to 16 words, and needs at least 8.
export const CARD = 16, ENOUGH = 8;

const shuffle = a => a.map(v => [rnd(1e9), v]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
const fail = m => { throw new Error(m); };
const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().replace(/\s+/g, ' ').slice(0, n);

// Goes up whenever TOPICS changes, or a round is kept in another way, so a game saved on a phone never comes back broken.
const EDITION = 4;

// An open game is a public room: it has no host, and the server moves it along on a clock.
// A screen is a laptop or TV everyone looks at. It holds no player, never sees a card, and can do what the host can.
export const newGame = (host, open = false, screen = null) => ({
  edition: EDITION, host, open, screen, rev: 1, phase: 'lobby', mode: 'classic', cats: [], choose: 'vote', players: [], nextId: 1, round: 0,
  used: [], usedPairs: [], dealer: null, pick: null, fill: null, card: null, r: null,
});

// Carry on with a saved game. If the game has changed since, keep the players and scores and start a new round.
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
// Every lap starts one seat further on, so nobody has to go first twice.
const lap = r => Math.floor(r.clues.length / r.order.length);
const turn = r => r.order[(r.clues.length + lap(r)) % r.order.length];
const cats = g => g.cats.length ? g.cats : Object.keys(CATS);
const freeColors = g => [...Array(MAX).keys()].filter(c => !g.players.some(p => p.color === c));

// Entries nobody has had yet, starting over once they run out.
function unused(g, key, all, cat) {
  const pool = [...all.keys()].filter(i => cat.includes(all[i].cat));
  let left = pool.filter(i => !g[key].includes(i));
  if (!left.length) { g[key] = g[key].filter(i => !pool.includes(i)); left = pool; }
  return left;
}

// What could come up: topics, or just categories when a topic name would give too much away.
const pool = g => g.mode === 'blind' ? cats(g) : unused(g, 'used', TOPICS, cats(g));

// Three to vote on, from different categories if possible. Ones the table has already turned down come last.
function offers(g, shown = []) {
  const left = shuffle(pool(g)), out = [];
  const fresh = t => !shown.includes(t), apart = t => g.mode === 'blind' || !out.some(o => TOPICS[o].cat === TOPICS[t].cat);
  while (out.length < 3 && left.length) {
    const at = [t => fresh(t) && apart(t), fresh, apart, () => true].map(ok => left.findIndex(ok)).find(i => i >= 0);
    out.push(...left.splice(at, 1));
  }
  return out;
}

/* ---------- homemade cards ---------- */
// Same word, whatever the capitals, spaces and punctuation.
const same = w => w.normalize('NFKD').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const written = g => Object.values(g.fill.words).flat();
const quota = n => Math.min(5, Math.ceil(CARD / n));

// Everyone writes a few things about one topic. A new topic starts with an empty card.
function askFor(g, topic) {
  const shown = g.fill?.shown || [], left = PROMPTS.filter(p => !shown.includes(p));
  topic ||= pick(left.length ? left : PROMPTS.filter(p => p !== g.fill?.topic));
  g.fill = { topic, shown: [...(left.length ? shown : []), topic], need: quota(present(g).length), words: {} };
  g.phase = 'fill';
}

// What one player typed: one thing, or several with commas. All of it goes in, or none.
function put(g, id, text) {
  const had = g.fill.words[id] || [], add = String(text ?? '').split(',').map(w => clean(w, 60)).filter(Boolean), taken = written(g).map(same);
  if (!add.length) fail('Tulis sesuatu dulu.');
  if (had.length + add.length > g.fill.need) fail(had.length < g.fill.need ? `Jatah lo tinggal ${g.fill.need - had.length} lagi.` : 'Jatah lo udah habis.');
  for (const w of add) {
    if (!same(w)) fail('Tulis pakai huruf atau angka.');
    if (w.length > 22 || w.split(/[ -]/).some(t => t.length > 14)) fail(`"${w.slice(0, 24)}" kepanjangan. Disingkat aja.`);
    if (taken.includes(same(w))) fail(`"${w}" udah ada yang nulis. Cari yang lain.`);
    taken.push(same(w));
  }
  g.fill.words[id] = [...had, ...add];
}

// Too many words: take turns, so everyone gets about as many on the card.
function make(g) {
  const lists = shuffle(Object.entries(g.fill.words)), all = [];
  for (let i = 0; i < g.fill.need; i++) for (const [id, words] of lists) if (words[i]) all.push({ word: words[i], by: Number(id) });
  const card = shuffle(all.slice(0, CARD));
  g.card = { topic: g.fill.topic, words: card.map(c => c.word), by: card.map(c => c.by), used: [] };
}

// Words on this card that haven't been the secret yet, starting over once they run out.
function secret(g, not = []) {
  const c = g.card, free = skip => [...c.words.keys()].filter(i => !not.includes(i) && !skip.includes(i));
  let left = free(c.used);
  if (!left.length) { c.used = []; left = free([]); }
  const s = pick(left);
  c.used.push(s);
  return s;
}
const wordsOf = r => r.words ?? TOPICS[r.topic].words;

function start(g, again) {
  const here = present(g);
  if (here.length < MIN) fail(`Butuh minimal ${MIN} pemain.`);
  g.players = here;
  g.r = null;
  g.fill = null;
  if (g.mode === 'custom') return again && g.card ? deal(g) : askFor(g);
  const options = offers(g);
  if (g.choose === 'random' || options.length < 2) return deal(g, options[0]);
  g.pick = { options, shown: options, votes: {}, draws: 0 };
  g.phase = 'pick';
}

// Nobody likes these: three others. Strangers get two redraws, friends as many as they want.
const canRedraw = g => pool(g).length > g.pick.options.length && (!g.open || g.pick.draws < 2);
function redraw(g) {
  const { options: was, shown, draws } = g.pick, seen = pool(g).every(t => shown.includes(t)) ? was : shown;
  const options = offers(g, seen);
  g.pick = { options, shown: [...seen, ...options], votes: {}, draws: draws + 1 };
}

// Most votes wins. A tie, or no votes at all, is settled at random. A vote of -1 asked for other topics.
function decide(g) {
  const { options, votes } = g.pick, n = options.map((_, i) => Object.values(votes).filter(v => v === i).length);
  deal(g, options[pick(n.flatMap((v, i) => v === Math.max(...n) ? [i] : []))]);
}

function deal(g, choice) {
  const blind = g.mode === 'blind', own = g.mode === 'custom', topic = own ? g.card.topic : blind ? pick(unused(g, 'usedPairs', PAIRS, [choice])) : choice;
  if (!own) g[blind ? 'usedPairs' : 'used'].push(topic);
  g.players = present(g);
  const at = Math.max(0, g.players.findIndex(p => p.id === g.dealer));
  const from = g.round === 0 ? rnd(g.players.length) : at;
  const order = g.players.map((_, i) => g.players[(from + i) % g.players.length].id);
  g.pick = g.fill = null;
  g.dealer = order[0];
  g.round++;
  g.r = {
    // The secret words so far, each with the lap it came in on. There is one, unless the host swaps it between laps.
    // Classic: places in the topic. Blind: which half of each pair the warga hold.
    // Homemade cards bring their own words, and who wrote each.
    ...(own && { words: g.card.words, by: g.card.by }),
    blind, topic, pairs: blind ? [topic] : [], secrets: [own ? secret(g) : rnd(blind ? 2 : 16)], from: [0], imp: pick(g.players).id, order, seen: [], clues: [], ready: [], votes: {},
    // How many laps to play before stopping to talk. Strangers have no host to ask for another, so theirs is set at once.
    laps: g.open && g.players.length < 7 ? 2 : 1,
    // The intel has to name every secret word: how many are done, wrong guesses at the next one, and mistakes left.
    tied: [], accused: null, named: 0, guesses: [], left: g.players.length === 3 ? 2 : 1, outcome: null, points: {},
  };
  g.phase = 'reveal';
}

// The words the warga hold. In blind rounds the intel holds the other half of each pair.
const held = (r, odd) => r.secrets.map((s, i) => r.blind ? PAIRS[r.pairs[i]].words[odd ? 1 - s : s] : wordsOf(r)[s]);

// Swap the secret word for the lap about to start. The topic, or the category in blind rounds, stays.
function swapWord(g) {
  const r = g.r;
  r.from.push(lap(r));
  r.seen = [];
  if (r.words) return r.secrets.push(secret(g, r.secrets));
  if (!r.blind) return r.secrets.push(pick([...Array(16).keys()].filter(i => !r.secrets.includes(i))));
  const pair = pick(unused(g, 'usedPairs', PAIRS, [PAIRS[r.topic].cat]).filter(i => !r.pairs.includes(i)));
  g.usedPairs.push(pair);
  r.pairs.push(pair);
  r.secrets.push(rnd(2));
}

// escaped, stolen, caught, or void when the round can't go on.
function finish(g, outcome) {
  const r = g.r;
  r.outcome = outcome;
  if (outcome !== 'void') remember(g, outcome);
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

// What a whole game says about people: who sees through the intel, who gets blamed for nothing, and who keeps slipping away.
const DEEDS = { sharp: 2, blamed: 2, slick: 1 };   // how often it takes to be worth a mention
const noted = p => p.deeds ??= { sharp: 0, blamed: 0, slick: 0 };
function remember(g, outcome) {
  const r = g.r, at = id => g.players.find(p => p.id === Number(id));
  for (const [id, target] of Object.entries(r.votes)) {
    if (target === r.imp) { if (at(id)) noted(at(id)).sharp++; } else if (at(target)) noted(at(target)).blamed++;
  }
  if (outcome === 'escaped' && at(r.imp)) noted(at(r.imp)).slick++;
}
// One name for each, two if they share it. More than that is nothing special.
export function awards(g) {
  return Object.entries(DEEDS).flatMap(([kind, least]) => {
    const n = Math.max(0, ...present(g).map(p => noted(p)[kind])), ids = present(g).filter(p => noted(p)[kind] === n).map(p => p.id);
    return n >= least && ids.length <= 2 ? [{ kind, n, ids }] : [];
  });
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
    const here = present(g), votes = here.map(p => g.pick.votes[p.id]);
    if (here.length < MIN) { g.phase = 'lobby'; g.pick = null; }
    else if (votes.filter(v => v === -1).length * 2 > here.length) redraw(g);
    else if (votes.every(v => v != null)) decide(g);
    return;
  }
  if (g.phase === 'fill') {
    const here = present(g);
    if (here.length < MIN) { g.phase = 'lobby'; g.fill = null; }
    else if (written(g).length >= ENOUGH && here.every(p => g.fill.words[p.id]?.length >= g.fill.need)) { make(g); deal(g); }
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
    if (g.phase === 'pick' || g.phase === 'fill') settle(g);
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
      if (g.phase === 'over') for (const p of g.players) { p.score = 0; delete p.deeds; }
      if (present(g).length < MIN) { g.players = present(g); g.phase = 'lobby'; g.r = null; break; }
      g.mode = g.round % 2 ? 'blind' : 'classic';
      start(g);
  }
  if (g.r && !isDone(g)) settle(g);
  g.rev++;
  return present(g).filter(p => idle.includes(p.id) && (p.idle = (p.idle || 0) + 1) >= 2);
}

export function act(g, client, a) {
  const r = g.r, isHost = client === g.host || (!!g.screen && client === g.screen);
  const host = () => isHost || fail('Cuma host yang bisa.');
  const phase = (...p) => p.includes(g.phase) || fail('Gamenya udah lanjut.');
  const mine = id => {
    const p = present(g).find(p => p.id === id);
    return p && p.client === client ? p : fail('Pemain itu bukan di HP ini.');
  };
  // For moves in a round. People who arrive in the middle of one watch until the next.
  const seat = id => {
    const p = mine(id);
    if (!r.order.includes(id)) fail('Lo ikut mulai ronde berikutnya.');
    p.idle = 0;
  };
  switch (a?.type) {
    case 'add': {
      // Dropped while their phone was gone? The same phone gets the same seat back.
      const back = !g.open && g.players.find(p => p.gone && p.client === client && p.name.toLowerCase() === clean(a.name, 14).toLowerCase());
      if (back && present(g).length < MAX) { delete back.gone; break; }
      if (present(g).length >= MAX) fail(`Udah penuh, maksimal ${MAX} pemain.`);
      const name = clean(a.name, g.open ? 24 : 14) || fail('Isi namanya dulu.');
      if (g.players.some(p => p.name.toLowerCase() === name.toLowerCase())) fail('Namanya udah dipakai. Ganti yang lain.');
      g.players.push({ id: g.nextId++, name, client, score: 0, color: freeColors(g)[0] ?? g.nextId % MAX });
      if (!g.open) g.host ??= client;   // a shared screen waits for its first player
      break;
    }
    case 'remove': {
      phase('lobby');
      if (!isHost) mine(a.id);
      g.players = g.players.filter(p => p.id !== a.id);
      if (g.players.length ? !g.players.some(p => p.client === g.host) : g.screen) g.host = g.players[0]?.client ?? null;
      break;
    }
    // Go on without someone whose phone is gone. If they were the intel, the round is off.
    case 'drop': host(); phase('pick', 'fill', 'reveal', 'clues', 'discuss', 'vote', 'tie', 'guess'); present(g).some(p => p.id === a.id && p.client !== client) || fail('Pilih pemain lain.'); leave(g, a.id); return;
    // Swap a player's character for the next one nobody is using.
    case 'skin': {
      phase('lobby');
      const p = isHost ? g.players.find(p => p.id === a.id) || fail('Pilih pemain lain.') : mine(a.id), free = freeColors(g);
      p.color = free.find(c => c > p.color) ?? free[0] ?? p.color;
      break;
    }
    case 'mode': host(); phase('lobby', 'result'); g.mode = ['blind', 'custom'].includes(a.mode) ? a.mode : 'classic'; break;
    case 'choose': host(); phase('lobby', 'result'); g.choose = a.by === 'random' ? 'random' : 'vote'; break;
    // Tap to add or remove a category. An empty list means all of them.
    case 'cat': {
      host(); phase('lobby', 'result');
      if (a.cat === 'all') g.cats = [];
      else if (Object.hasOwn(CATS, a.cat)) g.cats = g.cats.includes(a.cat) ? g.cats.filter(x => x !== a.cat) : [...g.cats, a.cat];
      break;
    }
    // `same` deals the homemade card of the last round again, with another secret word.
    case 'start': host(); phase('lobby', 'result'); start(g, a.same === true); break;
    case 'topic': host(); phase('fill'); askFor(g, a.name == null ? '' : clean(a.name, 28) || fail('Tulis topiknya dulu.')); break;
    case 'put': phase('fill'); mine(a.id); put(g, a.id, a.text); settle(g); break;
    case 'unput': phase('fill'); mine(a.id); g.fill.words[a.id] = (g.fill.words[a.id] || []).filter((_, i) => i !== a.n); break;
    case 'fill-close': host(); phase('fill'); written(g).length >= ENOUGH || fail(`Minimal ${ENOUGH} kata dulu.`); make(g); deal(g); break;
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
    // Other topics, please. The host just gets them, anyone else needs more than half the table.
    case 'redraw': {
      phase('pick');
      const own = present(g).filter(p => p.client === client);
      if (!own.length && !isHost || !canRedraw(g)) fail('Topiknya nggak bisa dikocok lagi.');
      for (const p of own) { g.pick.votes[p.id] = -1; p.idle = 0; }
      if (isHost) redraw(g); else settle(g);
      break;
    }
    // The topic falls flat after all: drop this round and choose again. Nobody scores.
    case 'swap': host(); phase('fill', 'reveal', 'clues', 'discuss'); start(g); break;
    case 'seen': phase('reveal'); seat(a.id); if (!r.seen.includes(a.id)) r.seen.push(a.id); settle(g); break;
    case 'clue': {
      phase('clues'); seat(a.id);
      if (turn(r) !== a.id) fail('Belum giliran lo.');
      r.clues.push({ id: a.id, word: a.aloud ? null : clean(a.word, 24) || fail('Tulis satu kata dulu.') });
      settle(g);
      break;
    }
    case 'vote-open': host(); phase('discuss'); g.phase = 'vote'; break;
    // Another lap of clues, about the same word. If it has become too easy to guess, the host swaps it, and everyone looks at their card first.
    case 'more': {
      host(); phase('discuss');
      if (r.laps >= LAPS) fail('Petunjuknya udah cukup. Voting aja.');
      r.laps++;
      if (a.fresh) swapWord(g);
      g.phase = a.fresh ? 'reveal' : 'clues';
      break;
    }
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
      if (!Number.isInteger(a.word) || a.word < 0 || a.word >= wordsOf(r).length || r.guesses.includes(a.word) || r.secrets.slice(0, r.named).includes(a.word)) fail('Pilih kata lain.');
      if (a.word !== r.secrets[r.named]) { r.guesses.push(a.word); if (!--r.left) finish(g, 'caught'); }
      else if (++r.named === r.secrets.length) finish(g, 'stolen');
      else r.guesses = [];
      break;
    }
    case 'lobby': host(); g.phase = 'lobby'; g.r = null; g.pick = g.fill = null; break;
    case 'again': host(); phase('over'); g.players.forEach(p => { p.score = 0; delete p.deeds; }); g.phase = 'lobby'; g.r = null; g.round = 0; break;
    default: fail('Langkahnya nggak dikenal.');
  }
  g.rev++;
}

// What one phone is allowed to know. Secrets for other phones never leave the server.
export function view(g, client, online = () => true) {
  const r = g.r, done = isDone(g);
  const v = {
    rev: g.rev, phase: g.phase, open: !!g.open, mode: g.mode, cats: g.cats, choose: g.choose, round: g.round,
    host: client === g.host || (!!g.screen && client === g.screen), screen: !!g.screen, tv: !!g.screen && client === g.screen,
    players: g.players.map(p => ({ id: p.id, name: p.name, score: p.score, color: p.color, mine: p.client === client && !p.gone, host: p.client === g.host, gone: !!p.gone, online: !p.gone && online(p.client) })),
  };
  if (g.pick) v.pick = {
    options: g.pick.options.map(o => g.mode === 'blind' ? { name: CATS[o] } : { name: TOPICS[o].name, cat: CATS[TOPICS[o].cat] }),
    votes: g.pick.votes, draws: g.pick.draws, more: canRedraw(g),
  };
  // Only your own words while the card is being filled in.
  if (g.fill) v.fill = {
    topic: g.fill.topic, need: g.fill.need, total: written(g).length, got: Object.fromEntries(present(g).map(p => [p.id, g.fill.words[p.id]?.length || 0])),
    words: Object.fromEntries(present(g).filter(p => p.client === client).map(p => [p.id, g.fill.words[p.id] || []])),
  };
  if (!r) return v;
  const cards = {}, topic = r.words ? { name: r.topic, words: r.words } : !r.blind && TOPICS[r.topic];
  for (const p of present(g)) if (p.client === client && r.order.includes(p.id)) cards[p.id] = r.blind ? { words: held(r, p.id === r.imp) } : p.id === r.imp ? { imp: true } : { secrets: r.secrets };
  v.r = {
    // In blind mode nothing here may hint at whose word is the odd one. The category is known to all.
    ...(r.blind ? { blind: true, topic: CATS[PAIRS[r.topic].cat] } : { topic: topic.name, words: topic.words }),
    // Which lap this is, how many are planned so far, and the lap each secret word came in on.
    turn: turn(r), lap: Math.min(lap(r) + 1, r.laps), laps: r.laps, from: r.from.map(n => n + 1), order: r.order, seen: r.seen, clues: r.clues, ready: r.ready, cards,
    voted: Object.keys(r.votes).map(Number), tied: r.tied, accused: r.accused, named: r.blind ? [] : r.secrets.slice(0, r.named), guesses: r.guesses, left: r.left,
  };
  if (g.phase === 'guess' || done) v.r.imp = r.imp;
  if (done) Object.assign(v.r, { ...(r.words && { by: r.secrets.map(s => r.by[s]) }), answers: held(r), decoys: r.blind ? held(r, true) : [], votes: r.votes, outcome: r.outcome, points: r.points });
  if (g.phase === 'over') v.awards = awards(g);
  return v;
}
