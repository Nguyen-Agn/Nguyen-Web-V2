import * as THREE from 'three';
import gsap from 'gsap';
import { motion } from '../runtime/motion';
import { focus } from '../flight/path';

const SCALE = 3.2; // world half-size of a shape
const NAMES = ['logo', 'star5', 'at', 'star6'];
export const GALAXY_MAX = 24000; // must equal N in scripts/sample-targets.mjs
// Buffers are sized for GALAXY_MAX; every per-index value is random, so any prefix is a well-spread subset and drawRange alone lowers N.

const vert = /* glsl */ `
attribute vec4 aFrom; attribute vec4 aTo;   // xyz + inShape flag
attribute vec4 aRand;                       // delay, dir angle, speed, tone
attribute vec3 aLogo;
uniform float uTime, uProgress, uDpr, uSize, uSpin, uFromLogo, uToLogo;
uniform vec3 uOffFrom, uOffTo;
uniform vec2 uMouse; uniform float uMouseOn;
uniform vec4 uHole; // black hole at Contact: xy = centre (x in half-heights, y NDC), z = horizon radius (half-heights), w = pull progress 0..1
uniform float uBurst, uWave, uWaveAmp, uGlow, uGal; uniform mat3 uRot; // milestone effects, all driven by seconds-since-trigger (99 = idle)
varying vec3 vCol; varying float vAlpha, vAccent, vWave, vLen, vAng;
vec3 galaxy(vec3 g) { // flat disc -> spin about y -> fixed tilt -> centre
  float a = uTime * uSpin * (0.3 + 0.7 / (0.2 + length(g.xz) * 0.04));
  g.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * g.xz;
  float c = cos(0.25), s = sin(0.25);
  g.yz = mat2(c, -s, s, c) * g.yz;
  return g + vec3(0., 0., -75.);
}
void main() {
  vec3 G = galaxy(position);
  vec3 pf = aFrom.w > .5 ? aFrom.xyz + uOffFrom : G;
  vec3 pt = aTo.w > .5 ? aTo.xyz + uOffTo : G;
  // per-particle delay + eased progress; the swirl offset peaks mid-flight so the morph is organic
  float t = clamp((uProgress - aRand.x * .4) / .6, 0., 1.);
  float e = t * t * (3. - 2. * t);
  vec3 p = mix(pf, pt, e);
  float bump = sin(3.14159 * e);
  p += vec3(cos(aRand.y), sin(aRand.y), cos(aRand.y * 1.7)) * 2.2 * aRand.z * bump;
  float inShape = mix(aFrom.w, aTo.w, e);
  p = mix(p, uOffTo + uRot * (p - uOffTo + vec3(0., 0., (aRand.x - .5) * 1.4)), inShape); // drag-rotate about the centre; the z slab gives the flat star some volume
  // click burst: ~6% of the shape's particles become shooting stars, the rest scatter and re-gather
  float burstA = 1., len = 1.; vec3 dir = vec3(0.);
  if (uBurst < 3.2 && inShape > .5) {
    dir = normalize(vec3(cos(aRand.y), sin(aRand.y), (aRand.x - .5) * .6));
    if (fract(aRand.x * 131.7 + aRand.w * 7.3) < .06) {
      float f = 1. - pow(1. - clamp(uBurst / 1.3, 0., 1.), 3.);
      if (uBurst < 1.45) { p += dir * 18. * (.5 + aRand.z) * f; burstA = (1. - smoothstep(.8, 1.45, uBurst)) * 1.6; len = 5. + 9. * (1. - f) * step(.02, uBurst); }
      else burstA = smoothstep(1.6, 2.6, uBurst);
    } else p += dir * (.5 + 1.6 * aRand.z) * smoothstep(0., .25, uBurst) * (1. - smoothstep(1.4, 2.9, uBurst));
  }
  // light wave: a spherical shell expanding from the shape through the whole galaxy
  float wv = 0.;
  if (uWave < 4.) {
    float dd = length(p - uOffTo) - uWave * 22.;
    wv = exp(-dd * dd / 24.) * (1. - smoothstep(2.8, 4., uWave)) * uWaveAmp;
    p += normalize(p - uOffTo + 1e-3) * wv * .9;
  }
  vWave = wv;
  vec4 mv = modelViewMatrix * vec4(p, 1.);
  vec4 clip = projectionMatrix * mv;
  // faked mouse attraction: pull towards the pointer in clip space, falloff by screen distance
  vec2 d = clip.xy / clip.w - uMouse;
  clip.xy += (uMouse * clip.w - clip.xy) * 0.1 * uMouseOn * exp(-dot(d, d) * 9.);
  // black hole: galaxy particles fall in a spiral towards a ring around the DOM event horizon (screen space, so it stays centred on it)
  float hole = 0., hg = 0.;
  if (uHole.w > 0.) {
    float asp = projectionMatrix[1][1] / projectionMatrix[0][0], R = uHole.z;
    vec2 s = clip.xy / clip.w; s.x *= asp; s -= uHole.xy;
    float r = length(s) + 1e-3, f = clamp(uHole.w * 1.6 - aRand.x * .6, 0., 1.) * (1. - inShape);
    hole = f * f * (3. - 2. * f);
    float rn = mix(r, R * (1.06 + 1.4 * aRand.z * aRand.z), hole);
    float ang = hole * (3.5 + 5. * R / rn) + hole * uTime * .3 * R / rn; // inner particles wind faster; keeps orbiting once settled
    s = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * (s / r * rn);
    s.y *= mix(1., .8, hole);
    s += uHole.xy; s.x /= asp;
    clip.xy = s * clip.w;
    hg = exp(-pow((rn - R * 1.2) / (R * .5), 2.));
  }
  gl_Position = clip;
  float tw = .65 + .35 * sin(uTime * (.6 + aRand.z * 2.) + aRand.w * 40.);
  float lg = mix(uFromLogo, uToLogo, e) * inShape;
  vec3 tint = mix(vec3(.55, .72, 1.), vec3(1., .93, .82), aRand.w);
  // final galaxy view: blue-white arms, warm glowing core, bigger sprites (the far camera would otherwise make them sub-pixel dots)
  float gal = uGal * (1. - inShape), core = exp(-length(position.xz) / 9.);
  tint = mix(tint, mix(vec3(.5, .72, 1.), vec3(1., .8, .5), core), gal * .85);
  vCol = mix(tint, aLogo, lg);
  vAccent = (1. - lg) * (.2 + .45 * inShape);
  vAlpha = mix(.55, 1., inShape) * tw * burstA * (1. + uGlow * inShape * .9 + wv * 3. + gal * (1.8 + 2.5 * core));
  float size = mix(1.2 + aRand.z * 1.6, 1., inShape) * (1. + uGlow * inShape * .4 + wv * 1.5) * (1. + gal * (3. + 5. * core));
  gl_PointSize = max(uSize * uDpr * size / -mv.z, 1.5 * uDpr) + wv * 10. * uDpr; // far dots would be sub-pixel, so the ring adds pixels
  vAlpha *= mix(1., .5 + 2.6 * hg, hole); vCol = mix(vCol, mix(vec3(1., .66, .32), vec3(1., .95, .85), hg * hg), hole * (.35 + .5 * hg));
  vLen = len; vAng = 0.;
  if (len > 1.01) { // streak: oversized sprite stretched along the screen-space direction of travel
    vec4 c2 = projectionMatrix * (mv + modelViewMatrix * vec4(dir, 0.));
    vec2 sd = c2.xy / c2.w - clip.xy / clip.w; sd.x *= projectionMatrix[1][1] / projectionMatrix[0][0];
    vAng = atan(sd.y, sd.x);
    gl_PointSize = 48. * uDpr;
  }
}`;
const frag = /* glsl */ `
uniform vec3 uAccent; uniform float uBright, uFade;
varying vec3 vCol; varying float vAlpha, vAccent, vWave, vLen, vAng;
void main() {
  vec2 pc = (gl_PointCoord - .5) * 2.; pc.y = -pc.y;
  float c = cos(vAng), s = sin(vAng);
  vec2 q = vec2(c * pc.x + s * pc.y, -s * pc.x + c * pc.y); // q.x runs along the travel direction
  float d = length(vec2(q.x, q.y * vLen));
  float a = 1. - smoothstep(0., 1., d); a *= a;   // soft round sprite, 0 at the rim
  if (vLen > 1.01) a *= mix(.15, 1., smoothstep(-1., 1., q.x)) * 1.5; // bright head, fading tail
  vec3 col = mix(mix(vCol, uAccent, vAccent), vec3(1.), min(vWave, 1.) * .6);
  gl_FragColor = vec4(col, a * vAlpha * uBright * uFade);
}`;

async function bin<T extends ArrayBufferView>(name: string, C: new (b: ArrayBuffer) => T) {
  return new C(await (await fetch(`/targets/${name}.bin`)).arrayBuffer());
}

export async function makeGalaxy(count: number) {
  const n = GALAXY_MAX;
  let seed = 7;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
  const gauss = () => rnd() + rnd() + rnd() - 1.5;

  // galaxy positions: 3 spiral arms + bulge, flat disc in the xz plane (spun and tilted in the shader)
  const pos = new Float32Array(n * 3), rand = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const r = 3 + Math.pow(rnd(), 0.75) * 82, arm = (i % 3) * 2.094;
    const a = arm + r * 0.07 + gauss() * (0.22 + 1.2 / (1 + r * 0.1));
    pos.set([Math.cos(a) * r, gauss() * (3 + r * 0.06), Math.sin(a) * r], i * 3);
    rand.set([rnd(), rnd() * 6.283, rnd(), rnd()], i * 4);
  }

  // Only the logo is needed at first paint; the other three targets are fetched by loadRest() when the Journey is near.
  const fill = (t: THREE.BufferAttribute, b: Int16Array) => {
    const arr = t.array as Float32Array;
    for (let i = 0; i < n; i++) {
      if (b[2 * i] === -32768) continue; // hidden: stays in the galaxy
      arr.set([(b[2 * i] / 32767) * SCALE, (b[2 * i + 1] / 32767) * SCALE, (rnd() - 0.5) * 0.25, 1], i * 4);
    }
    t.needsUpdate = true;
  };
  const targets = NAMES.map(() => new THREE.BufferAttribute(new Float32Array(n * 4), 4));
  targets.push(new THREE.BufferAttribute(new Float32Array(n * 4), 4)); // galaxy: nobody in a shape
  const [logo, logoCol] = await Promise.all([bin('logo', Int16Array), bin('logo.col', Uint8Array)]);
  fill(targets[0], logo);
  let rest: Promise<unknown> | undefined;
  const loadRest = () => (rest ??= Promise.all(NAMES.slice(1).map(async (nm, i) => fill(targets[i + 1], await bin(nm, Int16Array)))));
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n * 3; i++) col[i] = logoCol[i] / 255;
  for (let i = 0; i < n; i++) if (col[3 * i] + col[3 * i + 1] + col[3 * i + 2] < 0.3) col.set([0.92, 0.93, 0.91], 3 * i); // black cat would vanish on the dark bg

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aRand', new THREE.BufferAttribute(rand, 4));
  geo.setAttribute('aLogo', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aFrom', targets[4]);
  geo.setAttribute('aTo', targets[0]);
  geo.setDrawRange(0, Math.min(count, n));

  const u = {
    uTime: { value: 0 }, uProgress: { value: 0 }, uDpr: { value: 1 }, uSize: { value: 34 }, uSpin: { value: 0.02 },
    uFromLogo: { value: 0 }, uToLogo: { value: 1 }, uOffFrom: { value: new THREE.Vector3() }, uOffTo: { value: new THREE.Vector3() },
    uMouse: { value: new THREE.Vector2() }, uMouseOn: { value: 0 },
    uBurst: { value: 99 }, uWave: { value: 99 }, uWaveAmp: { value: 1 }, uGlow: { value: 0 }, uRot: { value: new THREE.Matrix3() },
    uGal: { value: 0 }, uHole: { value: new THREE.Vector4() }, uAccent: { value: new THREE.Color() }, uBright: { value: 1 }, uFade: { value: 1 },
  };
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: u, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  points.frustumCulled = false; // positions are moved in the shader

  // hero intro (played by the engine once the loader is done): the galaxy condenses into the logo
  const intro = { v: 1 };
  const playIntro = (dur: number) => gsap.to(intro, { v: 1, duration: dur, ease: motion.morph.e });
  if (window.scrollY < 50 && !matchMedia('(prefers-reduced-motion: reduce)').matches && document.documentElement.dataset.motion !== 'reduce') intro.v = 0;

  let from = -1, to = -1;
  /** Select the shape pair (stop indexes) and morph progress; buffers are only re-bound when the pair changes. */
  function setStops(f: number, t: number, progress: number) {
    if (f !== from) { geo.setAttribute('aFrom', targets[f]); from = f; u.uOffFrom.value.copy(focus(f)); u.uFromLogo.value = +(f === 0); }
    if (t !== to) { geo.setAttribute('aTo', targets[t]); to = t; u.uOffTo.value.copy(focus(t)); u.uToLogo.value = +(t === 0); }
    u.uProgress.value = progress;
  }
  return { points, u, intro, playIntro, loadRest, setStops, setCount: (c: number) => geo.setDrawRange(0, Math.min(c, n)) };
}
export type Galaxy = Awaited<ReturnType<typeof makeGalaxy>>;
