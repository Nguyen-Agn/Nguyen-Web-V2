// Pure scroll-progress -> flight state. Stops: 0 = start (hero), 1..K = journey milestones, last = galaxy.
// Each stop k>=1 gets a TRAVEL segment (weight `travel`) followed by a flat DWELL segment (weight `hold`).
export interface Weights { travel: number; hold: number }
export interface Sample {
  u: number;            // 0..1 position along the camera curve
  stop: number;         // stop being travelled to / dwelt on
  milestone: number;    // stop - 1 (journey milestones are stops 1..3), -1 at the start
  phase: 'TRAVEL' | 'DWELL';
  morph: number;        // 0..1 particle morph from shape(stop-1) to shape(stop)
  local: number;        // 0..1 inside the current segment
}

export const WEIGHTS: Weights[] = [{ travel: 1, hold: 1.5 }, { travel: 1, hold: 1.5 }, { travel: 1, hold: 1.5 }, { travel: 1, hold: 0 }];

const smoothstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export function map(p: number, weights: Weights[] = WEIGHTS): Sample {
  const K = weights.length;
  const total = weights.reduce((s, w) => s + w.travel + w.hold, 0);
  let x = Math.min(1, Math.max(0, p)) * total;
  for (let k = 1; k <= K; k++) {
    const { travel, hold } = weights[k - 1];
    if (x < travel) {
      const local = x / travel;
      const u = (k - 1 + smoothstep(0, 1, local)) / K;
      return { u, stop: k, milestone: k - 1, phase: 'TRAVEL', morph: smoothstep(0.7, 1, local), local };
    }
    x -= travel;
    if (x < hold) return { u: k / K, stop: k, milestone: k - 1, phase: 'DWELL', morph: 1, local: x / hold };
    x -= hold;
  }
  return { u: 1, stop: K, milestone: K - 1, phase: 'DWELL', morph: 1, local: 1 };
}
// At p = 0 the loop returns TRAVEL(stop 1) local 0: u = 0, morph = 0. The hero shape (stop 0) is its "from".

/** Scroll progress at the middle of milestone i's DWELL (keyboard focus scrolls here). */
export function dwellAt(i: number, weights: Weights[] = WEIGHTS) {
  const total = weights.reduce((s, w) => s + w.travel + w.hold, 0);
  const before = weights.slice(0, i).reduce((s, w) => s + w.travel + w.hold, 0);
  return (before + weights[i].travel + weights[i].hold / 2) / total;
}
