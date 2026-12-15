import * as THREE from 'three';

export const STOPS = 5; // logo, star5, at, star6, galaxy (matches map() K + 1)
/** World centre where the shape of stop k forms (a gentle spiral receding along -z). */
export const focus = (k: number) => k === STOPS - 1 ? new THREE.Vector3(3, 5, -96) // lands inside the galaxy disc
  : new THREE.Vector3(3.5 * Math.sin(1.3 * k), 1.5 * Math.cos(1.3 * k) - 1.5, -26 * k);

/**
 * Camera + look curves share control-point indices (stop k = point 2k, one extra point between stops),
 * so getPoint(u) (not getPointAt) hits every stop at the same u on both curves.
 */
export function buildPath(aspect: number) {
  const D = Math.max(8.5, 6.5 / aspect);               // keep the whole shape in frame on portrait screens
  const half = 0.577 * D;                                // half view height at distance D (fov 60)
  const shift = new THREE.Vector3(aspect > 1 ? -0.3 * half * aspect : 0, aspect > 1 ? 0 : -0.28 * half, 0); // shape right of text / above it
  const wide = Math.max(1, 1.1 / aspect ** 0.6);          // portrait: back off so the galaxy disc still fits
  const cam: THREE.Vector3[] = [], look: THREE.Vector3[] = [];
  for (let k = 0; k < STOPS; k++) {
    const f = focus(k);
    const last = k === STOPS - 1; // final stop: look down at the galaxy core
    cam.push(last ? new THREE.Vector3(0, 85 * wide, -75 + 113 * wide) : f.clone().add(new THREE.Vector3(0, 0, D))); // final stop: pull far back and up so the whole disc reads as a spiral galaxy
    look.push((last ? new THREE.Vector3(0, 0, -75) : f.clone()).add(shift));
    if (k < STOPS - 1) {
      const g = focus(k + 1), s = k % 2 ? -1 : 1;
      cam.push(f.clone().lerp(g, 0.5).add(new THREE.Vector3(7 * s, 4, D * 0.6)));
      look.push(f.clone().lerp(g, 0.6).add(shift));
    }
  }
  return {
    cam: new THREE.CatmullRomCurve3(cam, false, 'centripetal'),
    look: new THREE.CatmullRomCurve3(look, false, 'centripetal'),
  };
}
