// The pages to read, for people and for search engines: how to play, and the list of words. Written once at start from
// the same tables the game plays with, in the same look. No scripts. The address, title and description of the game
// itself are in public/index.html.
import { readFileSync } from 'node:fs';
import { TOPICS, CATS, PAIRS, PROMPTS, MIN, MAX, TARGET, LAPS } from './public/engine.js';
import { face, animal, intel } from './public/art.js';

export const SITE = 'https://sopointel.akmalariq.dev';
const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`), num = n => n.toLocaleString('id-ID');
const DIFFERENT = new Set(TOPICS.flatMap(t => t.words.map(w => w.toLowerCase()))).size;
export const ROUGHLY = num(Math.floor((DIFFERENT - 1) / 100) * 100);   // "more than ... words", counted without the doubles

export const PAGES = {
  '/cara-main': { title: 'Cara main Sopo Intel: aturan game impostor kata dan tips', about: `Aturan game impostor kata versi Indonesia buat ${MIN} sampai ${MAX} orang: contoh ronde, tiga mode, hitungan poin, dan tips biar nggak ketahuan jadi intel.`, name: 'Cara main' },
  '/kata-impostor': { title: `Daftar kata impostor bahasa Indonesia: ${TOPICS.length} topik, gratis`, about: `Lebih dari ${ROUGHLY} kata impostor bahasa Indonesia dalam ${TOPICS.length} topik, plus pasangan kata undercover. Buat main di kertas atau langsung di HP, gratis.`, name: 'Daftar kata impostor' },
};

// Two words that are nearly the same, for people who play Undercover on paper. None of these are in the game (`PAIRS`),
// so nobody can look up their opponent's word here. A test checks that.
export const PAPER = Object.fromEntries(Object.entries({
  sekolah: 'Penghapus/Tipe-x,Seragam/Baju olahraga,Rapor/Ijazah,Ketua kelas/Ketua OSIS,Contekan/Kisi-kisi',
  kampus: 'Laprak/Makalah,Galon/Dispenser,Organisasi/Kepanitiaan,Titip absen/Izin sakit,Beasiswa/Uang jajan',
  kantor: 'Meeting/Webinar,Slip gaji/Kuitansi,Atasan/Klien,Outing/Liburan,Satpam/Resepsionis',
  jajan: 'Boba/Cendol,Tahu bulat/Tahu gejrot,Nasi goreng/Nasi uduk,Kerupuk/Keripik,Donat/Roti bakar',
  jakarta: 'TransJakarta/KRL,Kota Tua/TMII,Flyover/Underpass,Jalan tol/Ganjil genap,Kemang/PIK',
  pop: 'Drakor/Sinetron,Karaoke/Paduan suara,Kaset/CD,Gitar/Ukulele,Selfie/Photobooth',
  internet: 'Wi-Fi/Kuota,Password/PIN,Like/Komentar,Admin/Moderator,Hoaks/Spam',
  cinta: 'Cincin/Kalung,Bunga/Cokelat,Mertua/Calon mertua,Jadian/Balikan,Surat cinta/Chat panjang',
  horor: 'Genderuwo/Kuntilanak,Kemenyan/Dupa,Suster ngesot/Sundel bolong,Kucing hitam/Burung gagak,Indigo/Paranormal',
  nusantara: 'Komodo/Biawak,Blangkon/Peci,Klepon/Onde-onde,Sasando/Kecapi,Rumah gadang/Joglo',
  sejarah: 'Candi/Keraton,Prasasti/Fosil,Kerajaan/Kesultanan,Museum/Monumen,Bung Tomo/Jenderal Sudirman',
  keluarga: 'Akikah/Sunatan,Bukber/Reuni,Sarung/Mukena,Opor/Semur,Tante/Nenek',
  nostalgia: 'Telepon umum/Wartel,Yoyo/Gasing,Gobak sodor/Benteng,Komik/Majalah,Disket/CD',
}).map(([k, list]) => [k, list.split(',').map(p => p.split('/'))]));
const PAPERS = Object.values(PAPER).flat().length;

/* ---------- looks ---------- */
// The lights and the cloth are the ones from public/index.html.
const lights = readFileSync(new URL('./public/index.html', import.meta.url), 'utf8').match(/header::after\{[^}]*background:(url\("data:[^"]+"\))/)?.[1] || 'none';
const CSS = `
@font-face{font-family:Sopo;src:url(/fonts/lettering.woff2) format("woff2");font-display:swap}
@font-face{font-family:Jakarta;src:url(/fonts/jakarta.woff2) format("woff2");font-weight:500 800;font-display:swap}
:root{color-scheme:dark;--night:#0b2a2c;--deep:#082022;--pane:#123f3e;--pane2:#1e5853;--text:#fff3d9;--soft:#a9cfc4;--glow:#ffc765;--ink:#2b130b;--chili:#ff6b45;--teal:#1c7471}
*{box-sizing:border-box;min-width:0}html{scroll-behavior:smooth;scroll-padding-top:26px;-webkit-text-size-adjust:100%}
body{margin:0;background:var(--night);color:var(--text);font:500 17px/1.55 Jakarta,system-ui,sans-serif;overflow-wrap:break-word}
h1,h2,h3{font:400 30px/1.05 Sopo,Impact,sans-serif;margin:0;text-wrap:balance}h2{font-size:clamp(34px,4.6vw,50px)}h3{font-size:25px}p,ul,ol,dl,dd{margin:0;padding:0;list-style:none}p{text-wrap:pretty}
a{color:inherit;font-weight:700;text-decoration-color:var(--glow);text-decoration-thickness:2px;text-underline-offset:4px}a:hover{color:var(--glow)}:focus-visible{outline:3px solid var(--glow);outline-offset:3px}
.in{width:min(1120px,100% - 40px);margin-inline:auto}section{padding-top:64px}section>h2+*{margin-top:22px}.lead{font-size:19px;max-width:36em}.soft{color:var(--soft)}
.btn{display:inline-flex;align-items:center;min-height:60px;padding:10px 26px 15px;border-radius:16px;background:var(--chili);color:var(--ink);font:400 24px/1.05 Sopo,Impact,sans-serif;text-decoration:none;box-shadow:inset 0 -6px 0 #d8452a,0 4px 0 #061a1c}.btn:hover{color:var(--ink);filter:brightness(1.06)}.btn:active{transform:translateY(4px);box-shadow:inset 0 -2px 0 #0003}
.cloth{position:relative;color:var(--ink);background:radial-gradient(90% 90% at 50% 18%,#fff6da,#ffe3a1 55%,#f8b95c);border:3px solid var(--ink);border-radius:4px;box-shadow:0 0 70px #ffb54a30}.cloth::before{content:"";position:absolute;inset:8px;border:3px solid var(--teal);border-radius:2px;pointer-events:none}
.cloth::after{content:"";position:absolute;left:-9px;right:-9px;top:-11px;height:15px;border:3px solid var(--ink);border-radius:9px;background:linear-gradient(90deg,#0000 24%,var(--ink) 24% 24.7%,#0000 24.7% 71%,var(--ink) 71% 71.7%,#0000 71.7%),#d19c55}
.paint{color:#ff5f3a;letter-spacing:1px;text-shadow:3px 0 var(--ink),-3px 0 var(--ink),0 3px var(--ink),0 -3px var(--ink),2px 2px var(--ink),-2px 2px var(--ink),2px -2px var(--ink),-2px -2px var(--ink),3px 6px var(--teal),6px 4px var(--teal),5px 7px var(--teal)}
/* the tent: lights on top, a banner with the title, and who is behind it */
.tent{background:${lights} 50% 52px repeat-x,radial-gradient(130% 520px at 50% 0,#1d625a,#0b2a2c00 100%);padding-bottom:12px}nav{display:flex;flex-wrap:wrap;justify-content:space-between;gap:0 16px;font-size:16px}nav a{padding:12px 0}
.tent .in:last-child{display:grid;gap:26px;padding-top:36px}.behind{display:flex;justify-content:center;align-items:end;height:150px;overflow:hidden}.behind .intel{flex:none;width:auto;height:min(150px,38vw);overflow:visible;margin-inline:-14px}.behind .pet{width:min(74px,19vw);flex:none;overflow:visible;margin-bottom:-12px}.behind .pet:nth-child(even){width:86px}.behind.pets{height:86px}.pets .pet{width:19%}.pets .pet:nth-child(even){width:22%}
.sign{text-align:center;padding:34px 22px 36px}.sign h1{font-size:clamp(45px,13vw,58px);line-height:.98}.lead+p,.lead+.pairs,.paper+.lead{margin-top:24px}
.av{display:inline-block;flex:none;width:var(--s);height:var(--s);border-radius:50%;background:var(--c)}.av svg{display:block;width:100%;height:100%;overflow:visible}
/* one round in four pictures */
.four{display:grid;gap:34px}.four li>:first-child{display:flex;justify-content:center;align-items:end;gap:12px;height:184px;padding:14px 10px;border-radius:20px;background:radial-gradient(closest-side,#ffcf7a4d,#ffcf7a00),var(--deep)}.four h3{margin:14px 0 6px}
.talk{display:grid;justify-items:center;gap:9px}.talk>b{white-space:nowrap}.talk>b,.says{background:#fff8e6;color:var(--ink);border-radius:12px;padding:5px 11px 7px;font:400 21px/1.1 Sopo,Impact,sans-serif}.odd>b{background:var(--glow)}
.mini{text-align:center;padding:14px 10px 10px;width:138px;align-self:center}.mini::before{inset:5px;border-width:2px}.mini b{display:block;font:400 clamp(19px,5.9vw,23px)/1.05 Sopo,Impact,sans-serif;margin-bottom:7px;white-space:nowrap}.mini span{display:grid;grid-template-columns:1fr 1fr;gap:4px}.mini i{font-style:normal;font-weight:700;font-size:clamp(11px,3.2vw,12.5px);line-height:1.2;padding:3px 0;border-radius:6px;background:#fff8e2;box-shadow:inset 0 0 0 1px #2b130b30}.mini .on{background:var(--chili)}
/* an example, told in full */
.round{display:grid;gap:30px}.board{padding:34px min(22px,5.3vw) 26px;text-align:center}.board b{display:block;font:400 34px/1.05 Sopo,Impact,sans-serif}.board ul{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:16px}.board li{display:grid;place-items:center;min-height:48px;padding:3px 2px;border-radius:8px;background:#fff8e2;box-shadow:inset 0 0 0 1.500px #2b130b30;font-weight:700;font-size:clamp(12.5px,3.5vw,13.5px);line-height:1.15}.board .on{background:var(--chili);box-shadow:inset 0 0 0 2.500px var(--ink)}.board p{margin-top:14px;font-weight:700;font-size:15px;line-height:1.35}
.clues{display:grid;gap:18px;align-content:center}.clues li{display:grid;grid-template-columns:auto 1fr;gap:2px 14px;align-items:center}.clues .av{grid-row:1/3}.says{justify-self:start}.odd .says{background:var(--glow)}.end{background:var(--pane);border-radius:20px;padding:16px 20px 16px 16px}
.three{display:grid;gap:30px}.three h3{margin-bottom:7px}.modes li{display:grid;grid-template:auto 1fr/76px 1fr;gap:4px 16px}.modes .av{grid-row:1/3}.modes h3{margin:0}
table{width:100%;max-width:640px;border-collapse:collapse}td{padding:13px 0;border-top:2px solid var(--pane)}td:last-child{font:400 23px/1.1 Sopo,Impact,sans-serif;text-align:right;white-space:nowrap;color:var(--glow);padding-left:14px}table+p{margin-top:14px;max-width:40em}
.tips{display:grid;gap:40px}.tips h3{display:flex;align-items:center;gap:14px;margin-bottom:12px}.tips ul{display:grid;gap:12px}.tips li{border-left:5px solid var(--glow);padding-left:16px}.tips .spy li{border-color:var(--chili)}
dl{display:grid;gap:26px 44px}dt{font-weight:800;font-size:19px;line-height:1.3}dd{margin-top:5px;max-width:38em}
/* the menu of words */
.jump{gap:9px;justify-content:flex-start;margin-top:26px}.jump a{padding:9px 15px;border-radius:12px;background:var(--pane);text-decoration:none;line-height:24px;font-size:16px}.jump a:hover{background:var(--pane2);color:var(--text)}
.paper{display:grid;gap:18px;counter-reset:n}.paper li{display:grid;grid-template-columns:34px 1fr;gap:12px}.paper li::before{counter-increment:n;content:counter(n);display:grid;place-items:center;width:32px;height:32px;border-radius:50%;background:var(--teal);font:400 21px/1 Sopo,Impact,sans-serif}
.menu{margin-top:58px;padding:38px 26px 36px}.menu h2{text-align:center;font-size:clamp(38px,5vw,54px);margin-bottom:26px}.menu>div{display:grid;gap:26px 34px}.menu h3{color:#0e4f4d;margin-bottom:5px}.menu li{font-weight:600;font-size:16px;line-height:1.4;padding-left:14px;text-indent:-14px}.menu li+li{margin-top:4px}
.pairs{display:grid;gap:26px 34px}.pairs h3{margin-bottom:6px;color:var(--glow)}.ideas{max-width:62em}
footer{margin-top:76px;padding:42px 0 max(46px,env(safe-area-inset-bottom));background:var(--deep)}footer .in{display:grid;gap:18px;justify-items:start}footer nav{justify-content:flex-start}
@media(min-width:640px){.three,dl{grid-template-columns:1fr 1fr}.four{grid-template-columns:1fr 1fr;gap:34px 26px}.menu{padding:44px 44px 46px}.menu>div,.pairs{grid-template-columns:1fr 1fr}.board li{font-size:15px}}
@media(min-width:1000px){.tent{padding-bottom:26px}.tent .in:last-child{grid-template-columns:1.1fr 1fr;gap:0 64px;align-items:center}.behind{height:210px}.behind .intel{height:210px}.behind .pet{width:92px}.behind .pet:nth-child(even){width:108px}.behind.pets{height:108px}.sign{padding:44px 40px 48px}.sign h1{font-size:clamp(62px,5.6vw,76px)}.lead{font-size:21px}section{padding-top:88px}
.four{grid-template-columns:repeat(4,1fr)}.four li>:first-child{gap:7px;padding-inline:6px}.mini{width:117px;padding:13px 8px 9px}.mini b{font-size:18px}.mini i{font-size:11px}.talk>b{font-size:19px;padding-inline:8px}.board{align-self:start;padding:42px 30px 34px}.board li{min-height:58px}.three{grid-template-columns:repeat(3,1fr);gap:40px}.round{grid-template-columns:1fr 1fr;gap:56px}.tips{grid-template-columns:1fr 1fr;gap:56px}.menu>div{grid-template-columns:repeat(3,1fr)}.pairs{grid-template-columns:repeat(4,1fr)}.paper{grid-template-columns:repeat(3,1fr);gap:34px}}
@media(prefers-reduced-motion:reduce){html{scroll-behavior:auto}}`;

/* ---------- pieces ---------- */
const play = '<a class="btn" href="/">Main sekarang, gratis</a>';
const OTHERS = 'Game lain dari pembuat yang sama: <a href="https://empang.akmalariq.dev/id/">Juragan Empang</a>, ternak cupang sampai punya koi juara. <a href="https://panjatkarir.akmalariq.dev/id/">Panjat Karir</a>, balapan orang kantor dengan jurus curang.';
const pet = i => `<svg class="pet" viewBox="0 0 64 64" aria-hidden="true">${animal(i)}</svg>`;
const tent = (title, behind, lead, cls = '') => `<header class="tent"><div class="in"><nav><a href="/">Sopo Intel</a>%other%</nav></div><div class="in"><div><div class="behind ${cls}">${behind}</div><div class="cloth sign"><h1 class="paint">${title}</h1></div></div><div><p class="lead">${lead}</p><p>${play}</p></div></div></header>`;
const page = (path, body) => {
  const { title, about, name } = PAGES[path], other = Object.entries(PAGES).filter(([p]) => p !== path).map(([p, o]) => `<a href="${p}">${o.name}</a>`).join('');
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Sopo Intel', '/'], [name, path]].map(([n, p], i) => ({ '@type': 'ListItem', position: i + 1, name: n, item: SITE + p })) };
  return `<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(about)}">
<link rel="canonical" href="${SITE}${path}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Sopo Intel"><meta property="og:locale" content="id_ID">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}"><meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}/share.jpg?v=2"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0b2a2c">
<link rel="icon" href="/icon.svg?v=2" type="image/svg+xml"><link rel="apple-touch-icon" href="/icon-180.png?v=2">
<link rel="preload" href="/fonts/lettering.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/fonts/jakarta.woff2" as="font" type="font/woff2" crossorigin>
<script type="application/ld+json">${JSON.stringify(crumbs).replace(/</g, '\\u003c')}</script>
<style>${CSS}</style>
</head>
<body>
${body.replace('%other%', other)}
<footer><div class="in">${play}<nav>${other}</nav><p class="soft">${OTHERS}</p></div></footer>
</body>
</html>
`;
};

/* ---------- how to play ---------- */
const talk = (n, says, size, odd = '', o) => `<span class="talk ${odd}"><b>${says}</b>${face(n, size, o)}</span>`;
const LELE = TOPICS.find(t => t.name === 'Warung pecel lele'), SECRET = 'Lele';
const mini = spy => `<span class="cloth mini"><b>${spy ? 'Lo intelnya!' : SECRET}</b><span>${[0, 1, 4, 5, 8, 9].map(i => `<i${!spy && !i ? ' class="on"' : ''}>${LELE.words[i]}</i>`).join('')}</span></span>`;
const FOUR = [
  [mini() + mini(true), 'Satu orang jadi intel', 'Semua dapat 16 kata yang sama. Warga tahu kata rahasianya, intel nggak.'],
  [talk(1, 'Licin', 66) + talk(2, 'Empang', 66) + talk(5, 'Enak?', 66, 'odd'), 'Kasih satu kata petunjuk', 'Gantian. Terlalu jelas, intel jadi tahu. Terlalu ngambang, lo yang dicurigai.'],
  [talk(1, 'Dia!', 66) + talk(5, 'Bukan gue!', 82, 'odd') + talk(2, 'Dia!', 66), 'Debat, terus voting', `Belum yakin? Boleh muter lagi, maksimal ${['nol', 'satu', 'dua', 'tiga'][LAPS]} putaran. Kalau voting-nya seri, yang kasih petunjuk pertama yang nentuin.`],
  [talk(5, 'Lele, ya?', 100, '', { spy: true }), 'Ketahuan? Boleh nebak', 'Intel yang ketahuan dapat satu kesempatan nebak kata rahasianya. Kalau benar, dia tetap dapat poin.'],
];
const CLUES = [
  [1, 'Licin', 'Bisa lele, bisa nila, bisa juga lantainya. Aman.'],
  [2, 'Empang', 'Masuk. Empat ikan di baris pertama rumahnya di situ semua.'],
  [5, 'Enak', 'Semua di kartu ini enak, Bos. Mencurigakan.', 'odd'],
  [0, 'Kumis', 'Aduh, kejelasan. Yang kumisan di situ cuma satu.'],
];
const TIPS = [
  ['Kalau lo intelnya', 'spy', 5, { spy: true }, ['Kata yang sebaris mirip-mirip. Dari dua petunjuk pertama biasanya udah kelihatan barisnya yang mana.', 'Pilih petunjuk yang cocok buat beberapa kata sekaligus, terus bilangnya yang santai.', 'Jangan paling diam, jangan juga paling semangat nuduh. Dua-duanya kelihatan.', 'Simpan tebakan lo sampai akhir. Petunjuk yang kejelasan itu hadiah.']],
  ['Kalau lo warga', '', 1, {}, ['Petunjuk yang bagus cuma masuk akal buat yang udah tahu katanya.', 'Perhatiin siapa yang petunjuknya cuma ngulang ide orang sebelumnya.', 'Kalau ada yang kejelasan, minta ganti kata sebelum putaran berikutnya. Intel harus nebak semuanya.', 'Belum yakin? Muter sekali lagi masih lebih murah daripada salah tuduh.']],
];
const ASK = [
  ['Sopo Intel gratis?', 'Gratis. Nggak ada iklan dan nggak ada yang dijual di dalamnya.'],
  ['Harus instal atau daftar?', 'Nggak. Buka sopointel.akmalariq.dev di browser HP atau laptop, langsung main.'],
  ['Minimal berapa orang?', `${MIN} orang, maksimal ${MAX}. Kalau cuma bertiga, intel yang ketahuan boleh salah tebak sekali. Berdua nggak bisa, soalnya udah jelas siapa intelnya.`],
  ['Bisa main jarak jauh?', 'Bisa. Satu orang bikin room dan kirim link-nya, yang lain masuk dari HP masing-masing. Debatnya lewat chat, atau sambil teleponan.'],
  ['Kalau ada yang telat datang?', 'Suruh masuk aja. Dia nonton ronde yang lagi jalan, terus ikut mulai ronde berikutnya.'],
  ['Kata-katanya dari mana?', `Dari ${TOPICS.length} topik yang ditulis buat orang Indonesia, dari Warteg sampai Hantu lokal. <a href="/kata-impostor">Ini daftar lengkapnya.</a>`],
  ['Apa bedanya sama Undercover dan The Chameleon?', 'Mode Intel sadar mirip The Chameleon: semua lihat daftar kata yang sama, dan satu orang nggak tahu yang mana. Mode Intel nggak sadar mirip Undercover: semua dapat kata, punya satu orang beda tipis. Di sini dua-duanya ada.'],
  ['Data gue disimpan?', 'Kami cuma ngitung jumlah game, ronde, pemain, topik, dan hasilnya. Nggak pakai nama.'],
];
const rules = () => page('/cara-main', `${tent('Cara main Sopo Intel', pet(1) + intel + pet(2), `Semua orang di meja tahu kata rahasianya, kecuali satu: intelnya. Tugas lo nyari dia lewat petunjuk satu kata. Tugas dia pura-pura tahu. Buat ${MIN} sampai ${MAX} orang.`)}
<main class="in">
<section><h2>Satu ronde dalam empat gambar</h2><ol class="four">${FOUR.map(([art, t, p], i) => `<li><div aria-hidden="true">${art}</div><h3>${i + 1}. ${t}</h3><p>${p}</p></li>`).join('')}</ol></section>
<section><h2>Contoh: topiknya Warung pecel lele</h2><div class="round"><div class="cloth board"><b>${LELE.name}</b><ul>${LELE.words.map(w => `<li${w === SECRET ? ' class="on"' : ''}>${esc(w)}</li>`).join('')}</ul><p>Kata rahasianya ${SECRET}. Di kartu intel nggak ada yang ditandai.</p></div>
<ul class="clues">${CLUES.map(([n, w, p, odd = '']) => `<li class="${odd}">${face(n, 62)}<b class="says">${w}</b><p>${p}</p></li>`).join('')}<li class="end">${face(5, 62, { spy: true })}<b class="says">${SECRET}!</b><p>Kucing oren ketahuan. Tapi gara-gara “Kumis” tebakannya benar, jadi dia tetap bawa pulang 1 poin.</p></li></ul></div></section>
<section><h2>Mainnya di mana?</h2><div class="three"><div><h3>Satu HP</h3><p>HP-nya keliling. Buka kartu lo sendirian, tutup lagi, terus oper ke sebelah.</p></div><div><h3>HP masing-masing</h3><p>Satu orang bikin room, yang lain masuk pakai kode empat huruf atau link. Yang nggak bawa HP bisa numpang.</p></div><div><h3>Laptop atau TV bareng</h3><p>Pilih Main di layar ini, papannya muncul di layar gede. Temen scan QR, kartu dan voting tetap di HP masing-masing.</p></div></div></section>
<section><h2>Tiga mode</h2><ul class="three modes"><li>${face(0, 76, { spy: true })}<h3>Intel sadar</h3><p>Semua lihat kata yang sama, kecuali intel. Dia tahu dirinya intel, dan harus ngarang.</p></li><li>${face(5, 76)}<h3>Intel nggak sadar</h3><p>Semua dapat kata, tapi punya satu orang beda tipis: ${PAIRS.find(p => p.words[0] === 'Cilok').words.join(' dan ')}, misalnya. Intelnya sendiri nggak tahu, dan nggak dapat tebakan terakhir.</p></li><li>${face(6, 76)}<h3>Kartu bikinan sendiri</h3><p>Dapat satu topik, misalnya ${PROMPTS[0]}, terus semua ikut nulis isinya. Satu tulisan jadi kata rahasia.</p></li></ul></section>
<section><h2>Poinnya</h2><table><tr><td>Intel lolos<td>Intel +2<tr><td>Ketahuan, tapi tebakannya benar<td>Intel +1<tr><td>Ketahuan dan salah tebak<td>Warga +2</table><p class="soft">Duluan sampai ${TARGET} poin, menang. Di akhir ada gelar juga: Mata elang buat yang paling sering nunjuk intel, Kambing hitam buat yang paling sering dituduh padahal bukan.</p></section>
<section><h2>Biar nggak malu-maluin</h2><div class="tips">${TIPS.map(([t, cls, n, o, list]) => `<div class="${cls}"><h3>${face(n, 58, o)}${t}</h3><ul>${list.map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div></section>
<section><h2>Tanya jawab</h2><dl>${ASK.map(([q, a]) => `<div><dt>${q}</dt><dd>${a}</dd></div>`).join('')}</dl></section>
<section><p class="soft">Terinspirasi dari The Chameleon karya Rikki Tahta (Big Potato Games). Bukan produk resmi mereka.</p></section>
</main>`);

/* ---------- the words ---------- */
const rows = w => [0, 4, 8, 12].map(i => `<li>${w.slice(i, i + 4).map(esc).join(', ')}</li>`).join('');
const words = () => page('/kata-impostor', `${tent('Daftar kata impostor bahasa Indonesia', [0, 6, 3, 9, 7].map(pet).join(''), `Lebih dari ${ROUGHLY} kata dalam ${TOPICS.length} topik, plus ${PAPERS} pasangan kata buat mode undercover. Dari isi warteg sampai hantu lokal. Kata yang sebaris sengaja mirip, biar satu petunjuk cocok buat beberapa kata.`, 'pets')}
<main class="in">
<section><h2>Main pakai kertas</h2><ol class="paper"><li><p>Pilih satu topik di bawah. Semua orang boleh lihat ke-16 katanya.</p></li><li><p>Satu orang jadi wasit dan nggak ikut ronde ini. Dia nulis kata rahasianya di kertas buat semua pemain, kecuali satu kertas isinya “intel”. Kocok, bagiin.</p></li><li><p>Gantian kasih petunjuk satu kata, debat, terus tunjuk intelnya bareng-bareng. <a href="/cara-main">Aturan lengkapnya di sini.</a></p></li></ol><p class="lead">Males nulis dan nggak mau ada wasit? Di Sopo Intel kartunya dibagiin HP, jadi semua bisa ikut main.</p>
<nav class="jump" aria-label="Kategori">${Object.entries(CATS).map(([k, t]) => `<a href="#${k}">${esc(t)}</a>`).join('')}<a href="#undercover">Pasangan undercover</a><a href="#ide">Ide topik</a></nav></section>
${Object.entries(CATS).map(([k, t]) => `<section class="cloth menu" id="${k}"><h2 class="paint">${esc(t)}</h2><div>${TOPICS.filter(x => x.cat === k).map(x => `<div><h3>${esc(x.name)}</h3><ul>${rows(x.words)}</ul></div>`).join('')}</div></section>`).join('\n')}
<section id="undercover"><h2>${PAPERS} pasangan kata undercover</h2><p class="lead">Semua orang dapat kata pertama, satu orang dapat kata kedua, dan nggak ada yang dikasih tahu siapa. Pasangan yang dipakai di gamenya sengaja nggak ada di sini, biar nggak ada yang nyontek.</p><div class="pairs">${Object.entries(PAPER).map(([k, list]) => `<div><h3>${esc(CATS[k])}</h3><ul>${list.map(([a, b]) => `<li>${esc(a)} / ${esc(b)}</li>`).join('')}</ul></div>`).join('')}</div></section>
<section id="ide"><h2>Bikin daftar sendiri</h2><p class="lead">Kata yang bagus itu dikenal semua orang di meja, dan punya saudara yang mirip. Kalau semuanya beda jauh, intelnya langsung tahu. Di mode Kartu bikinan sendiri, kalian yang ngisi katanya bareng-bareng.</p><p class="ideas"><b>Ide topik:</b> ${PROMPTS.map(esc).join(', ')}.</p></section>
</main>`);

/* ---------- for the server ---------- */
const file = (type, body) => ({ type, body, cache: 'no-cache' });
export const pages = day => [
  ['/cara-main', file('text/html; charset=utf-8', rules())],
  ['/kata-impostor', file('text/html; charset=utf-8', words())],
  ['/sitemap.xml', file('application/xml; charset=utf-8', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/', ...Object.keys(PAGES)].map(p => `<url><loc>${SITE}${p}</loc><lastmod>${day}</lastmod></url>`).join('\n')}\n</urlset>\n`)],
];
