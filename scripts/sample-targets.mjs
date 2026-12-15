// Samples morph targets into fixed-N .bin files (run by `npm run targets`, and before build).
// Format per target: N x (Int16 x, Int16 y) in [-1,1] * 32767; x = -32768 marks a hidden particle (parked in the galaxy).
// Int16 instead of Float32: keeps each file ~100 KB gzip (report budget 0.3 MB). logo.col.bin adds N x RGB bytes.
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';

export const N = 24000;
const S = 512;
const out = new URL('../public/targets/', import.meta.url);
mkdirSync(out, { recursive: true });

let seed = 12345; // deterministic across deploys
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);

const poly = (pts) => `<polygon points="${pts.map((p) => p.join(',')).join(' ')}"/>`;
const star = (n, R, r) => poly(Array.from({ length: 2 * n }, (_, i) => {
  const a = (Math.PI * i) / n - Math.PI / 2, d = i % 2 ? r : R;
  return [256 + d * Math.cos(a), 256 + d * Math.sin(a)];
}));
// '@' drawn from strokes (no font dependency at build time)
const at = `<g fill="none" stroke="#000" stroke-width="38" stroke-linecap="round" stroke-linejoin="round">
  <circle cx="250" cy="256" r="66"/>
  <path d="M316 196 V300 C316 360 396 358 408 286 C424 190 372 92 256 92 C150 92 84 170 84 258 C84 352 156 424 256 424 C318 424 360 400 390 366"/></g>`;
const svgs = { star5: star(5, 240, 105), star6: star(6, 240, 138), at };

const cols = {};
async function mask(name) {
  const img = name === 'logo'
    ? sharp(new URL('../res/logo.png', import.meta.url).pathname).resize(S, S)
    : sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}">${svgs[name]}</svg>`));
  return (await img.ensureAlpha().raw().toBuffer({ resolveWithObject: true })).data;
}

for (const [name, visible] of [['logo', 0.85], ['star5', 0.7], ['star6', 0.7], ['at', 0.8]]) {
  const px = await mask(name);
  const on = [];
  for (let i = 0; i < S * S; i++) if (px[i * 4 + 3] > 128) on.push(i);
  const buf = new Int16Array(N * 2);
  const col = new Uint8Array(N * 3);
  for (let k = 0; k < N; k++) {
    if (rnd() > visible) { buf[2 * k] = -32768; continue; }
    const i = on[(rnd() * on.length) | 0];
    const x = ((i % S) + rnd()) / S * 2 - 1, y = 1 - (((i / S) | 0) + rnd()) / S * 2; // y up
    buf[2 * k] = Math.round(Math.max(-1, Math.min(1, x)) * 32767);
    buf[2 * k + 1] = Math.round(y * 32767);
    for (let c = 0; c < 3; c++) col[3 * k + c] = px[i * 4 + c];
  }
  writeFileSync(new URL(`${name}.bin`, out), Buffer.from(buf.buffer));
  if (name === 'logo') writeFileSync(new URL('logo.col.bin', out), col);
  console.log(name, on.length, 'px');
}
