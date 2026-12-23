// Public rooms only: what strangers may send each other, and what they are called.
import { readFileSync } from 'node:fs';

const FOOD = ['Cilok', 'Cireng', 'Seblak', 'Bakwan', 'Batagor', 'Siomay', 'Lontong', 'Kerupuk', 'Klepon', 'Tempe', 'Tahu', 'Cendol', 'Martabak', 'Pempek', 'Risol', 'Lemper', 'Combro', 'Ketoprak', 'Onde-onde', 'Bakso'];
const MOOD = ['Galau', 'Santuy', 'Baper', 'Kepo', 'Sotoy', 'Lemes', 'Ngambek', 'Bucin', 'Gercep', 'Mager', 'Panik', 'Kalem', 'Bijak', 'Ngantuk', 'Ceria', 'Galak', 'Polos', 'Gokil'];
const any = list => list[crypto.getRandomValues(new Uint32Array(1))[0] % list.length];

// Names are handed out, never typed, so nobody has to moderate them or give away their own.
export function nickname(taken) {
  for (;;) {
    const name = `${any(FOOD)} ${any(MOOD)}`;
    if (!taken.includes(name)) return name;
  }
}

// One line of ordinary text: no control or invisible characters, no stacks of accents.
export const tidy = (text, max) => String(text ?? '').replace(/\s+/g, ' ').replace(/[\p{Cc}\p{Cf}]/gu, '').replace(/\p{M}{3,}/gu, '').trim().slice(0, max);

const SWAPS = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };
const letters = text => text.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
const squeeze = text => text.replace(/(.)\1+/g, '$1');

const list = readFileSync(new URL('./blocklist.txt', import.meta.url), 'utf8').split('\n').map(l => l.trim().toLowerCase()).filter(l => l && l[0] !== '#');
const inside = list.filter(w => w[0] === '*').map(w => w.slice(1));
const phrases = list.filter(w => w.includes(' '));
const words = new Set(list.filter(w => w[0] !== '*' && !w.includes(' ')));
const squeezed = new Set([...words].map(squeeze));

function rude(text) {
  const read = letters(text).replace(/[013457@$]/g, c => SWAPS[c]).replace(/[^a-z]+/g, ' ').trim()
    .replace(/\b(?:[a-z] ){2,}[a-z]\b/g, run => run.replace(/ /g, ''));     // "a b c" reads as "abc"
  if (phrases.some(p => ` ${read} `.includes(` ${p} `) || ` ${squeeze(read)} `.includes(` ${squeeze(p)} `))) return true;
  return read.split(' ').some(w => {
    const s = squeeze(w);
    return words.has(w) || (s !== w && squeezed.has(s)) || inside.some(b => w.includes(b) || (s !== w && s.includes(squeeze(b))));
  });
}

const LINK = /https?:|www\.|\b[\w-]+\.(?:com|net|org|id|co|me|io|gg|ly|xyz|link|app|dev|tv|info|site|online|shop|club|live|page)\b/i;
const ACCOUNT = /\S+@\S+|@\w{3,}|\b(?:ig|insta(?:gram)?|wa|whatsapp|tele(?:gram)?|line|discord|tiktok|twitter|snap(?:chat)?)\s*(?:ku|aku|saya|gue|gw|gua)?\s*[:=]/i;

// Returns why a message can't be sent, or nothing if it can.
export function refuse(text) {
  if (LINK.test(text)) return 'Links aren’t allowed in public rooms.';
  if (ACCOUNT.test(text) || (text.match(/\d/g) || []).length >= 7) return 'Don’t share numbers or accounts with strangers.';
  if (rude(text)) return 'That wasn’t sent. Keep it friendly.';
}

// Does this text say this word, ignoring case, accents and punctuation?
export function says(text, word) {
  const flat = t => letters(t).replace(/[^a-z0-9]+/g, ' ').trim();
  const t = flat(text), w = flat(word), shut = w.replace(/ /g, '');
  return ` ${t} `.includes(` ${w} `) || (shut.length >= 5 && t.replace(/ /g, '').includes(shut));
}
