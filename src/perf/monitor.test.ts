import test from 'node:test';
import assert from 'node:assert/strict';
import { monInit, monStep, MON, type MonState } from './monitor.ts';
import { pickTier, ladder } from './tier.ts';

const feed = (st: MonState, fps: number, n: number = MON.window) => {
  let move: number = 0;
  for (let i = 0; i < n; i++) ({ st, move } = monStep(st, fps));
  return { st, move };
};

test('no decision before the window is full', () => assert.equal(feed(monInit(), 20, 9).move, 0));
test('sustained low fps moves down, high fps moves up, dead band stays', () => {
  assert.equal(feed(monInit(), 40).move, 1);
  assert.equal(feed(monInit(), 75).move, -1);
  assert.equal(feed(monInit(), 55).move, 0);
});
test('75% agreement: 7/10 low is not enough, 8/10 is', () => {
  const run = (low: number) => { let st = monInit(), move: number = 0; for (let i = 0; i < 10; i++) ({ st, move } = monStep(st, i < low ? 40 : 55)); return move; };
  assert.equal(run(7), 0); assert.equal(run(8), 1);
});
test('120 Hz panel: dead band is [50, 90]', () => {
  const mixed = { ...monInit(), fps: [120, 80, 80, 80, 80, 80, 80, 80, 80] };
  assert.equal(monStep(mixed, 80).move, 0); // peak >90 => hi=90, 80 sits in band
  assert.equal(feed(monInit(), 120).move, -1);
});
test('stable 30 Hz: one step down, then locked as the ceiling', () => {
  let r = feed(monInit(), 30);
  assert.equal(r.move, 1); assert.ok(r.st.lowPower);
  for (let i = 0; i < 5; i++) { r = feed(r.st, 30); assert.equal(r.move, 0); }
  assert.equal(feed(r.st, 18).move, 1); // genuinely worse than the cap still degrades
});
test('leaving low power mode (back to 60) is accepted', () => {
  const r = feed(feed(monInit(), 30).st, 60);
  assert.ok(!r.st.lowPower); assert.equal(r.move, 0);
});
test('flip-flop limit freezes on the cheaper level', () => {
  let st = monInit(); const moves: number[] = [];
  for (let i = 0; i < 6; i++) { const r = feed(st, i % 2 ? 75 : 40); st = r.st; moves.push(r.move); }
  assert.deepEqual(moves, [1, -1, 1, 0, 0, 0]); // 3rd flip (-1 after the 2nd reversal) is cancelled, then frozen
  assert.ok(st.frozen);
});
test('boot tier + ladder', () => {
  const base = { w: 1440, dpr: 2, cores: 8, mem: 8, saveData: false, renderer: 'NVIDIA', coarse: false };
  assert.deepEqual(pickTier(base, 24000), { tier: 3, dpr: 2, n: 24000 });
  assert.deepEqual(pickTier({ ...base, w: 390, dpr: 3, coarse: true }, 24000), { tier: 2, dpr: 1.5, n: 10000 });
  assert.equal(pickTier({ ...base, renderer: 'Google SwiftShader' }, 24000).tier, 1);
  assert.equal(pickTier({ ...base, saveData: true }, 24000).dpr, 1);
  assert.deepEqual(ladder({ dpr: 2, n: 24000 }).map((l) => `${l.dpr}/${l.n}`), ['2/24000', '1.5/24000', '1.25/24000', '1/24000', '1/12000', '1/6000']);
  assert.deepEqual(ladder({ dpr: 1, n: 6000 }).map((l) => `${l.dpr}/${l.n}`), ['1/6000', '1/3000', '1/1500']);
});
