// Every sound is made on the spot with Web Audio: nothing to download, nothing to license.
// Opening a card sounds the same for everyone, so nobody nearby can hear who the intel is.
let ctx, out, noise, on = true;
const LEVEL = .8;

export const sound = {
  get on() { return on; },
  set(v) { on = v; if (out) out.gain.setTargetAtTime(v ? LEVEL : 0, ctx.currentTime, .02); },
  // Browsers only allow sound once the player has touched the page.
  wake() {
    try {
      if (!ctx) use(new (window.AudioContext || window.webkitAudioContext)());
      if (ctx.state === 'suspended') ctx.resume();
    } catch {}
  },
};
// Tests hand in an offline context to measure the sounds.
export function use(c) {
  ctx = c;
  const squeeze = ctx.createDynamicsCompressor();
  out = ctx.createGain(); out.gain.value = on ? LEVEL : 0;
  out.connect(squeeze).connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

/* ---------- building blocks: t is seconds from now, d is length, g is loudness ---------- */
function tone(t, f, d, { g = .3, type = 'sine', to = f, a = .004 } = {}) {
  const at = ctx.currentTime + t, o = ctx.createOscillator(), v = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, at);
  if (to !== f) o.frequency.exponentialRampToValueAtTime(to, at + d);
  v.gain.setValueAtTime(0, at);
  v.gain.linearRampToValueAtTime(g, at + a);
  v.gain.exponentialRampToValueAtTime(.0001, at + d);
  o.connect(v).connect(out);
  o.start(at); o.stop(at + d + .03);
}
function hiss(t, d, { f = 1800, to = f, q = 1, g = .2 } = {}) {
  const at = ctx.currentTime + t, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), v = ctx.createGain();
  s.buffer = noise; b.type = 'bandpass'; b.Q.value = q;
  b.frequency.setValueAtTime(f, at);
  b.frequency.exponentialRampToValueAtTime(to, at + d);
  v.gain.setValueAtTime(0, at);
  v.gain.linearRampToValueAtTime(g, at + d * .2);
  v.gain.exponentialRampToValueAtTime(.0001, at + d);
  s.connect(b).connect(v).connect(out);
  s.start(at, Math.random() * .4); s.stop(at + d + .03);
}
const bowl = (t, f, d, g) => [1, 2.76, 5.4].forEach((m, i) => tone(t, f * m, d / (1 + i), { g: g / (1 + i * 1.8) }));       // spoon on a bakso bowl
const wood = (t, f, g) => { tone(t, f, .08, { g, type: 'triangle', to: f * .7 }); hiss(t, .025, { f: f * 3, g: g * .5 }); };   // kentongan
// Bedug. Phone speakers can't play its low note, so the slap on top carries it.
const drum = (t, f, g) => { tone(t, f, .32, { g, to: f * .45 }); tone(t, f * 4.2, .11, { g: g * .5, type: 'triangle', to: f * 2 }); hiss(t, .06, { f: 900, q: .8, g: g * .8 }); };
const gong = (t, f, g) => [1, 1.48, 2.02, 2.74].forEach((m, i) => tone(t, f * m, 1.7 / (1 + i * .3), { g: g / (1 + i * .5), a: .012 }));
const radio = t => { hiss(t, .2, { f: 2300, q: .5, g: .32 }); tone(t + .2, 1350, .12, { type: 'square', g: .12 }); };           // walkie-talkie
// Bamboo tubes shaken: one note, struck over and over as it fades.
const angklung = (t, f, g = .26, n = 7) => { for (let k = 0; k < n; k++) { tone(t + k * .05, f, .15, { g: g * (1 - k * .12), type: 'triangle' }); tone(t + k * .05, f * 2.01, .1, { g: g * .3 * (1 - k * .12) }); } };

const SCALE = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];   // climbs as the table fills up and the clues come in
const note = n => SCALE[Math.max(0, n - 1) % SCALE.length];

/* ---------- the sounds ---------- */
const all = {
  tap: () => wood(0, 780, .2),
  choose: () => { wood(0, 620, .26); wood(.07, 930, .26); },
  join: n => { angklung(0, note(n), .34, 5); tone(0, note(n) / 2, .3, { g: .2, type: 'triangle' }); },
  gone: () => tone(0, 740, .34, { to: 260, g: .34, type: 'triangle' }),
  deal: () => [0, .08, .16, .24].forEach(t => hiss(t, .09, { f: 2600, to: 800, g: .5 })),
  open: () => { hiss(0, .36, { f: 500, to: 2600, g: .45, q: .7 }); bowl(.24, 1180, .5, .16); },
  close: () => hiss(0, .24, { f: 2200, to: 500, g: .4, q: .7 }),
  turn: () => [0, .15, .4].forEach(t => bowl(t, 1750, .4, .22)),
  clue: n => { bowl(0, note(n), .6, .3); wood(0, 640, .16); },
  talk: () => { gong(0, 262, .34); wood(.02, 520, .2); },
  vote: () => { drum(0, 170, .5); wood(.02, 420, .2); },
  drums: () => [0, .16, .32].forEach((t, i) => drum(t, 110 + i * 25, .55)),
  suspense: () => { for (let i = 0, t = 0; t < 1.25; i++, t += Math.max(.055, .2 - i * .016)) drum(t, 92, .22 + i * .022); },
  caught: () => { drum(0, 150, .6); gong(0, 196, .42); radio(.12); [784, 659, 523].forEach((f, i) => tone(.5 + i * .13, f, .26, { type: 'square', g: .13 })); },
  escaped: () => { radio(0); tone(.28, 420, .7, { to: 1700, g: .32, type: 'triangle' }); [0, .1, .26, .36].forEach(t => wood(.95 + t, 700, .4)); },
  stolen: () => { tone(0, 988, .1, { type: 'square', g: .17 }); tone(.09, 1319, .6, { type: 'square', g: .17 }); },
  wrong: () => { tone(0, 330, .2, { type: 'square', g: .17 }); tone(.2, 233, .42, { type: 'square', g: .17 }); },
  stop: () => { drum(0, 120, .5); tone(.12, 300, .5, { to: 110, g: .2, type: 'triangle' }); },
  win: () => { [523, 587, 659, 784, 880, 1047].forEach((f, i) => angklung(i * .14, f)); angklung(.98, 1047); angklung(.98, 784); angklung(.98, 659); gong(.98, 196, .35); },
  tick: () => wood(0, 1250, .3),
  chat: () => { tone(0, 880, .08, { g: .13 }); tone(.06, 1175, .1, { g: .13 }); },
  no: () => [0, .11].forEach(t => tone(t, 247, .1, { type: 'square', g: .15 })),
  radio: () => radio(0),
};
export const sfx = Object.fromEntries(Object.entries(all).map(([k, f]) => [k, (...a) => { if (ctx && on) try { f(...a); } catch {} }]));
