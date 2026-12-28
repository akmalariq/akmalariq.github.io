// Draws a QR code as SVG, so friends can join by pointing a phone at the screen. Only what a short link needs:
// version 4 (33 by 33 dots), error correction L, up to 78 bytes. No library.
const N = 33, DATA = 80, CHECK = 20;
// Arithmetic with 256 values, as the standard asks.
const EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = x << 1 ^ (x & 128 ? 285 : 0); }
const times = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
// The twenty check bytes that let a phone read a code that is partly covered.
function check(data) {
  let g = [1];
  for (let i = 0; i < CHECK; i++) { const b = [...g, 0]; g.forEach((v, j) => { b[j + 1] ^= times(v, EXP[i]); }); g = b; }
  const r = [...data, ...Array(CHECK).fill(0)];
  for (let i = 0; i < data.length; i++) { const f = r[i]; if (f) for (let j = 1; j < g.length; j++) r[i + j] ^= times(g[j], f); }
  return r.slice(data.length);
}
const MASKS = [(r, c) => (r + c) % 2, r => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2, (r, c) => (r * c) % 2 + (r * c) % 3, (r, c) => ((r * c) % 2 + (r * c) % 3) % 2, (r, c) => ((r + c) % 2 + (r * c) % 3) % 2];
// How hard a pattern is to read: long runs, blocks, false corners, and too much of one colour.
function penalty(m) {
  let n = 0, dark = 0;
  const lines = at => {
    for (let i = 0; i < N; i++) {
      let run = 1, text = '';
      for (let j = 0; j < N; j++) { const v = at(i, j); text += v; if (j && v === at(i, j - 1)) { if (++run === 5) n += 3; else if (run > 5) n++; } else run = 1; }
      for (const p of ['10111010000', '00001011101']) for (let k = text.indexOf(p); k >= 0; k = text.indexOf(p, k + 1)) n += 40;
    }
  };
  lines((i, j) => m[i][j]); lines((i, j) => m[j][i]);
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) { dark += m[r][c]; if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) n += 3; }
  return n + 10 * Math.floor(Math.abs(dark * 20 / (N * N) - 10));
}
// The dots of a code: rows of 0 and 1.
export function dots(text) {
  const bytes = [...new TextEncoder().encode(text)];
  if (bytes.length > 78) throw new Error('Too long for this code');
  let bits = '0100' + bytes.length.toString(2).padStart(8, '0') + bytes.map(b => b.toString(2).padStart(8, '0')).join('') + '0000';
  bits = bits.padEnd(Math.ceil(bits.length / 8) * 8, '0');
  const data = bits.match(/.{8}/g).slice(0, DATA).map(b => parseInt(b, 2));
  for (let i = 0; data.length < DATA; i++) data.push(i % 2 ? 17 : 236);
  const stream = [...data, ...check(data)].map(b => b.toString(2).padStart(8, '0')).join('');
  const m = Array.from({ length: N }, () => Array(N).fill(null)), put = (r, c, v) => { if (r >= 0 && c >= 0 && r < N && c < N) m[r][c] = v; };
  for (const [r0, c0] of [[0, 0], [0, N - 7], [N - 7, 0]]) for (let r = -1; r < 8; r++) for (let c = -1; c < 8; c++) { const d = Math.max(Math.abs(r - 3), Math.abs(c - 3)); put(r0 + r, c0 + c, +(d < 2 || d === 3)); }
  for (let r = -2; r < 3; r++) for (let c = -2; c < 3; c++) put(26 + r, 26 + c, +(Math.max(Math.abs(r), Math.abs(c)) !== 1));
  for (let i = 8; i < N - 8; i++) m[6][i] = m[i][6] = +(i % 2 === 0);
  const fixed = m.map(row => row.map(v => v !== null));
  for (let i = 0; i < 9; i++) { fixed[8][i] = fixed[i][8] = true; if (i < 8) fixed[8][N - 1 - i] = fixed[N - 1 - i][8] = true; }
  let k = 0;
  for (let c = N - 1, up = true; c > 0; c -= 2, up = !up) {
    if (c === 6) c--;
    for (let i = 0; i < N; i++) for (const x of [c, c - 1]) { const r = up ? N - 1 - i : i; if (!fixed[r][x]) m[r][x] = +(stream[k++] || 0); }
  }
  let best = null, least = Infinity;
  for (const [n, f] of MASKS.entries()) {
    const h = m.map((row, r) => row.map((v, c) => fixed[r][c] ? v : v ^ +(f(r, c) === 0)));
    let d = (8 | n) << 10;
    for (let i = 4; i >= 0; i--) if (d >> (i + 10) & 1) d ^= 1335 << i;
    const format = ((8 | n) << 10 | d) ^ 21522;
    for (let i = 0; i < 15; i++) {
      const v = format >> i & 1;
      if (i < 6) h[i][8] = v; else if (i < 8) h[i + 1][8] = v; else h[N - 15 + i][8] = v;
      if (i < 8) h[8][N - 1 - i] = v; else h[8][i === 8 ? 7 : 14 - i] = v;
    }
    h[N - 8][8] = 1;
    const p = penalty(h);
    if (p < least) { least = p; best = h; }
  }
  return best;
}
// With the quiet edge that phones need around it.
export const qr = (text, label = 'Kode QR') => `<svg class="qr" viewBox="0 0 ${N + 8} ${N + 8}" role="img" aria-label="${label}" shape-rendering="crispEdges"><path fill="#fff8e6" d="M0 0h${N + 8}v${N + 8}H0z"/><path fill="#2b130b" d="${dots(text).flatMap((row, r) => row.map((v, c) => v ? `M${c + 4} ${r + 4}h1v1h-1z` : '')).join('')}"/></svg>`;
