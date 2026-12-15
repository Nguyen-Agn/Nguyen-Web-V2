import test from 'node:test';
import assert from 'node:assert/strict';
import { map, dwellAt, WEIGHTS } from './map.ts';

const ps = Array.from({ length: 2001 }, (_, i) => i / 2000);

test('bounds and clamping', () => {
  for (const p of [...ps, -5, 5]) { const s = map(p); assert.ok(s.u >= 0 && s.u <= 1 && s.morph >= 0 && s.morph <= 1); }
  assert.equal(map(-1).u, 0);
  assert.equal(map(2).u, 1);
  assert.equal(map(1).phase, 'DWELL');
});

test('u is monotonic and stop never goes back', () => {
  let u = 0, stop = 0;
  for (const p of ps) { const s = map(p); assert.ok(s.u >= u - 1e-12); assert.ok(s.stop >= stop); u = s.u; stop = s.stop; }
});

test('dwell is flat and fully morphed', () => {
  const total = WEIGHTS.reduce((a, w) => a + w.travel + w.hold, 0);
  const mid = (1 + 0.75) / total; // middle of stop-1 hold
  const a = map(mid - 0.01), b = map(mid + 0.01);
  assert.equal(a.phase, 'DWELL'); assert.equal(a.u, b.u); assert.equal(a.morph, 1); assert.equal(a.u, 1 / WEIGHTS.length);
  for (const p of ps) { const s = map(p); if (s.phase === 'DWELL') assert.equal(s.u, s.stop / WEIGHTS.length); }
});

test('chapter boundaries: each milestone has a DWELL and travel precedes it', () => {
  for (let k = 1; k <= 3; k++) assert.ok(ps.some((p) => { const s = map(p); return s.stop === k && s.phase === 'DWELL'; }), `dwell ${k}`);
  const b = (1 + 1.5) / 8.5; // end of stop-1 hold = start of stop-2 travel
  assert.equal(map(b - 1e-6).stop, 1);
  assert.equal(map(b + 1e-6).stop, 2);
  assert.equal(map(b + 1e-6).phase, 'TRAVEL');
});

test('dwellAt lands inside the milestone dwell', () => {
  for (let i = 0; i < 3; i++) { const m = map(dwellAt(i)); assert.equal(m.phase, 'DWELL'); assert.equal(m.milestone, i); }
});
