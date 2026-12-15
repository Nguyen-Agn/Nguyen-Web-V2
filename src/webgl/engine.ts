import * as THREE from 'three';
import gsap from 'gsap';
import { onFrame } from '../runtime/loop';
import { store } from '../runtime/store';
import { motion } from '../runtime/motion';
import { accents } from '../data/site';
import { buildPath, STOPS } from '../flight/path';
import { makeGalaxy, GALAXY_MAX, type Galaxy } from './galaxy';
import { pickTier, ladder, readEnv } from '../perf/tier';
import { monInit, monStep } from '../perf/monitor';
import { loaded, repeat, task } from '../runtime/preload';

// Galaxy brightness per chapter (Projects dims it behind the cards).
const mood = { hero: 1, journey: 1, projects: 0.45, skills: 0.85, hobbies: 1.1, contact: 0.9 } as const;

export function createEngine(canvas: HTMLCanvasElement) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
  renderer.setClearColor(0x10141f);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 300);
  let path = buildPath(1);
  let galaxy: Galaxy | undefined;

  // Tier 1 (static, at boot) fixes the top of the quality ladder; the monitor below walks it. ?tier=1|2|3 overrides for testing.
  const forced = +(new URLSearchParams(location.search).get('tier') ?? 0);
  const env = readEnv(renderer.getContext());
  const top = pickTier(forced === 1 ? { ...env, saveData: true } : forced === 2 ? { ...env, coarse: true } : forced === 3 ? { ...env, coarse: false, cores: 8, mem: 8, renderer: '' } : env, GALAXY_MAX);
  const levels = ladder(top);
  let level = 0;
  const quality = () => ({ tier: top.tier, level, dpr: Math.min(devicePixelRatio, levels[level].dpr), n: levels[level].n });
  makeGalaxy(levels[0].n).then((g) => {
    task('logo');
    loaded.then(() => g.playIntro(repeat ? 0.7 : motion.morph.d + 0.7)); // holds as a galaxy behind the loader until everything is ready
    galaxy = g; scene.add(g.points); resize(); g.u.uAccent.value.copy(accent); g.u.uBright.value = mood[store.get().chapter ?? 'hero']; });

  const resize = () => {
    const dpr = quality().dpr;
    renderer.setPixelRatio(dpr);
    renderer.setSize(window.innerWidth, window.innerHeight, false);
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    path = buildPath(camera.aspect);
    if (galaxy) galaxy.u.uDpr.value = dpr;
  };
  resize();
  window.addEventListener('resize', resize);

  // Rendering stops while the tab is hidden or the context is lost. `store.paused` is left to the user pause control.
  let lost = false, settle = 2; // settle: seconds of samples to ignore (shader compile, tab return, quality change)
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  canvas.addEventListener('webglcontextrestored', () => { lost = false; settle = 2; });
  document.addEventListener('visibilitychange', () => { settle = 2; });

  // Idle scheduling: no scroll/pointer/effect for IDLE seconds -> render at 30 Hz (twinkle is time-based, so it stays smooth enough).
  const IDLE = 2.5;
  let active = 0, lastRender = 0, now = 0;
  const wake = () => { if (now - active > IDLE) settle = 1; active = now; };
  store.subscribe(wake);
  for (const ev of ['pointermove', 'pointerdown', 'wheel', 'touchstart', 'keydown']) window.addEventListener(ev, wake, { passive: true });

  // Runtime monitor: 250 ms fps samples, one level per decision, then 1 s settle.
  let mon = monInit(), frames = 0, t0 = 0;
  const apply = (move: -1 | 1) => {
    const to = Math.max(0, Math.min(levels.length - 1, level + move));
    if (to === level) return;
    level = to; settle = 1;
    resize(); galaxy?.setCount(levels[level].n);
    log.push({ t: +now.toFixed(1), tier: top.tier, level, dpr: quality().dpr, n: levels[level].n, lowPower: mon.lowPower, frozen: mon.frozen });
  };
  const log: object[] = [];

  // Accent: one tween drives the CSS custom property on :root and the shader uniform together.
  const accent = new THREE.Color().setHex(parseInt(accents.hero.slice(1), 16), THREE.LinearSRGBColorSpace); // raw sRGB, no conversion
  const root = document.documentElement.style;
  const paint = () => root.setProperty('--accent', `rgb(${accent.r * 255 | 0} ${accent.g * 255 | 0} ${accent.b * 255 | 0})`);
  store.subscribe((s, key) => {
    if (key !== 'chapter' || !s.chapter) return;
    const c = new THREE.Color().setHex(parseInt(accents[s.chapter].slice(1), 16), THREE.LinearSRGBColorSpace);
    gsap.to(accent, { r: c.r, g: c.g, b: c.b, duration: motion.color.d, ease: motion.color.e, overwrite: true, onUpdate: paint });
    if (galaxy) gsap.to(galaxy.u.uBright, { value: mood[s.chapter], duration: motion.color.d, ease: motion.color.e, overwrite: true });
  });

  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  const syncMotion = () => store.set('reduced', mq.matches);
  mq.addEventListener('change', syncMotion); syncMotion();

  // pointer in NDC for the faked attraction
  const mouse = new THREE.Vector2(), mouseOn = { v: 0 };
  window.addEventListener('pointermove', (e) => {
    mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    gsap.to(mouseOn, { v: 1, duration: motion.micro.d, overwrite: true });
  });
  document.addEventListener('pointerleave', () => gsap.to(mouseOn, { v: 0, duration: motion.micro.d, overwrite: true }));

  // reduced motion: no flight; the scene crossfades (dip to 0 and back) when the stop changes
  let shown = 0, fading = false;
  const camTarget = new THREE.Vector3();
  let rest: Promise<unknown> | undefined, seen = -1, fov = 60;

  onFrame((dt, t) => {
    const s = store.get();
    now = t;
    if (s.paused || document.hidden || lost || !galaxy) { t0 = 0; return; }
    const u = galaxy.u;
    const busy = t - active < IDLE || u.uBurst.value < 99 || u.uWave.value < 99 || u.uGlow.value > 0 || galaxy.intro.v < 1;
    if (!busy) { if (t - lastRender < 0.03) return; t0 = 0; } // idle: skip every other frame, and don't feed the monitor
    else if (settle > 0) { settle -= dt; t0 = 0; mon.fps = []; }
    else if (!t0) { t0 = t; frames = 0; }
    else if (++frames && t - t0 >= 0.25) {
      const r = monStep(mon, frames / (t - t0)); mon = r.st; t0 = 0;
      if (r.move) apply(r.move);
    }
    lastRender = t;
    if (!rest && (t | 0) !== seen) { seen = t | 0; const j = document.getElementById('journey'); if (j && j.getBoundingClientRect().top < innerHeight * 0.6) rest = galaxy.loadRest(); } // star/@/star6 targets: only once the Journey is scrolled to within ~60% of a screen
    const f = s.flight;
    let uu = f.u, from = Math.max(0, f.stop - 1), to = f.stop, morph = f.morph;
    if (s.reduced) {
      const want = f.phase === 'DWELL' || f.morph > 0.5 ? f.stop : f.stop - 1;
      if (want !== shown && !fading) {
        fading = true;
        gsap.to(u.uFade, { value: 0, duration: motion.reducedFade, onComplete: () => { shown = want; gsap.to(u.uFade, { value: 1, duration: motion.reducedFade, onComplete: () => { fading = false; } }); } });
      }
      uu = shown / (STOPS - 1); from = to = shown; morph = 1;
    } else if (f.stop === 1 && f.phase === 'TRAVEL' && galaxy.intro.v < 1) {
      from = STOPS - 1; to = 0; morph = galaxy.intro.v; uu = 0; // hero intro: galaxy -> logo
    }
    galaxy.setStops(from, to, morph);
    u.uGal.value = to === STOPS - 1 ? morph : 0;
    const warp = s.reduced ? 0 : (1 - galaxy.intro.v) ** 2 * 45; // intro: wide-angle push into the logo
    if (60 + warp !== fov) { fov = camera.fov = 60 + warp; camera.updateProjectionMatrix(); }
    u.uTime.value = s.reduced ? t * 0.1 : t;
    u.uSpin.value = s.reduced ? 0 : 0.02;
    u.uMouse.value.copy(mouse);
    u.uMouseOn.value = s.reduced ? 0 : mouseOn.v;
    u.uAccent.value.copy(accent);
    camera.position.copy(path.cam.getPoint(uu));
    camera.lookAt(path.look.getPoint(uu, camTarget));
    renderer.render(scene, camera);
  });

  return { renderer, scene, camera, resize, galaxy: () => galaxy, quality, perfLog: log };
}
export type Engine = ReturnType<typeof createEngine>;
