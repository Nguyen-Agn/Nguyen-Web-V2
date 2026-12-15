// Pure decision logic of the runtime quality monitor (drei PerformanceMonitor semantics + 30 Hz ceiling).
// move: +1 = go one quality level down, -1 = one level up, 0 = stay.
export interface MonState { fps: number[]; flips: number; last: -1 | 0 | 1; lowPower: boolean; frozen: boolean }
export const monInit = (): MonState => ({ fps: [], flips: 0, last: 0, lowPower: false, frozen: false });

export const MON = { window: 10, agree: 0.75, lo: 50, hi: 60, hiHz: 90, flipLimit: 3, lpLo: 24, lpHi: 33 } as const;

const median = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1];

/** Feed one 250 ms fps sample. Returns the next state and the quality move. */
export function monStep(st: MonState, fps: number): { st: MonState; move: -1 | 0 | 1 } {
  if (st.frozen) return { st, move: 0 };
  const w = [...st.fps, fps].slice(-MON.window);
  if (w.length < MON.window) return { st: { ...st, fps: w }, move: 0 };
  const next: MonState = { ...st, fps: [] }; // a decision (or lack of one) always starts a fresh window
  const med = median(w);

  // A stable ~30 Hz cadence is a refresh cap (iOS Low Power Mode), not slowness: step down once, then treat 30 as the ceiling.
  if (!st.lowPower && w.every((f) => f >= 26 && f <= 34)) return { st: { ...next, lowPower: true }, move: 1 };
  if (st.lowPower && med > 40) next.lowPower = false;

  const lo = next.lowPower ? MON.lpLo : MON.lo;
  const hi = next.lowPower ? MON.lpHi : Math.max(...w) > MON.hiHz ? MON.hiHz : MON.hi; // >90 Hz panels use [50, 90]
  const share = (p: (f: number) => boolean) => w.filter(p).length / w.length;
  let move: -1 | 0 | 1 = share((f) => f < lo) >= MON.agree ? 1 : share((f) => f > hi) >= MON.agree ? -1 : 0;
  if (move) {
    if (next.last && next.last !== move) next.flips++; // direction reversal = flip-flop
    next.last = move;
    if (next.flips >= MON.flipLimit) { next.frozen = true; if (move < 0) move = 0; } // settle on the cheaper level and stop adjusting
  }
  return { st: next, move };
}
