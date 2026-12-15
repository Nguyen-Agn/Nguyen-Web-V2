import * as THREE from 'three';
import gsap from 'gsap';
import { onFrame } from '../runtime/loop';
import { store } from '../runtime/store';
import { focus } from '../flight/path';
import { dwellAt } from '../flight/map';
import { lenis } from '../runtime/loop';
import type { Engine } from '../webgl/engine';

// Journey milestone interactions. Only the DWELL of their own milestone enables them (the hit button is `inert`
// otherwise, and reset() runs on every phase change), so nothing leaks while the camera travels.
const SHAPE_R = 3.2; // world half-size of a shape (galaxy.ts SCALE)
const TAU = Math.PI * 2;
let hits: HTMLButtonElement[] = [], orbit: HTMLElement | undefined, labels: HTMLElement[] = [];
let cur = -1;
const gr = { v: 0 };                                   // greeting fade 0..1
const spin = { yaw: 0, pitch: 0, vy: 0, vp: 0, drag: false, dx: 0, dy: 0, idle: 0 };
const v3 = new THREE.Vector3(), e3 = new THREE.Euler(), m4 = new THREE.Matrix4();
const engine = () => window.__engine as Engine;
const reduced = () => store.get().reduced;
const pulse = () => { const u = engine().galaxy()!.u.uGlow; gsap.fromTo(u, { value: 0 }, { value: 1, duration: 0.5, yoyo: true, repeat: 1, ease: 'power2.inOut' }); }; // reduced motion: glow instead of burst/wave

function wave(amp: number) {
  const u = engine().galaxy()!.u;
  if (reduced()) return pulse();
  if (u.uWave.value < 1.2) return; // cooldown
  u.uWave.value = 0; u.uWaveAmp.value = amp;
}

function reset() {
  const g = engine().galaxy(); if (!g) return;
  g.u.uBurst.value = g.u.uWave.value = 99;
  Object.assign(spin, { drag: false, vy: 0, vp: 0, yaw: 0, pitch: 0 });
  g.u.uRot.value.identity();
  gsap.to(gr, { v: 0, duration: 0.3, overwrite: true });
}

export function mountInteractions(root: ParentNode) {
  hits = [...root.querySelectorAll<HTMLButtonElement>('.hit')];
  orbit = root.querySelector<HTMLElement>('.orbit') ?? undefined;
  labels = orbit ? [...orbit.children] as HTMLElement[] : [];
  cur = -1; gr.v = 0;
  const [star5, at, star6] = hits;
  if (!star5) return;
  // Keyboard: the buttons stay focusable; focusing one that is not yet active scrolls the Journey to its dwell, where it becomes active.
  hits.forEach((b) => b.addEventListener('blur', () => { if (lenis.isScrolling === 'smooth') lenis.scrollTo(scrollY, { immediate: true, force: true }); })); // Tab onwards must not be dragged back by the pending scroll
  hits.forEach((b, i) => b.addEventListener('focus', () => {
    if (cur === i) return;
    const r = document.getElementById('journey')!.getBoundingClientRect();
    lenis.scrollTo(r.top + scrollY + dwellAt(i) * (r.height - innerHeight), { duration: reduced() ? 0 : 1.2, force: true });
  }));

  star5.addEventListener('click', () => {
    if (cur !== 0) return;
    const u = engine().galaxy()!.u;
    if (reduced()) return pulse();
    if (u.uBurst.value < 3.2) return; // cooldown: the shape is still shattering/reforming
    u.uBurst.value = 0;
  });

  let last = 'mouse';
  const greet = (on: boolean) => gsap.to(gr, { v: on ? 1 : 0, duration: 0.6, ease: 'expo.out', overwrite: true });
  at.addEventListener('pointerenter', (e) => { last = e.pointerType; if (last === 'mouse' && cur === 1) greet(true); });
  at.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && greet(false));
  at.addEventListener('pointerdown', (e) => { last = e.pointerType; });
  at.addEventListener('click', (e) => { if (cur !== 1 || (e.detail && last === 'mouse')) return; greet(gr.v < 0.5); });
  at.addEventListener('blur', () => greet(false));

  let px = 0, py = 0; // movementX is unreliable for touch
  star6.addEventListener('pointerdown', (e) => { if (cur !== 2) return; star6.setPointerCapture(e.pointerId); spin.drag = true; spin.dx = spin.dy = 0; px = e.clientX; py = e.clientY; });
  star6.addEventListener('pointermove', (e) => { if (spin.drag) { spin.dx += e.clientX - px; spin.dy += e.clientY - py; px = e.clientX; py = e.clientY; } });
  const release = (send: boolean) => () => {
    if (!spin.drag) return;
    spin.drag = false;
    if (send) wave(0.7 + Math.min(Math.abs(spin.vy) * 0.12, 0.8)); // faster flick = stronger ring
  };
  star6.addEventListener('pointerup', release(true));
  star6.addEventListener('pointercancel', release(false));
  star6.addEventListener('click', (e) => { // keyboard equivalent: Enter/Space kicks the spin and emits the wave
    if (cur !== 2 || e.detail) return; // pointer clicks are handled by pointerup
    spin.vy = 5; wave(1);
  });
}

onFrame((dt, time) => {
  const g = engine()?.galaxy();
  if (!g || !hits[0]?.isConnected) return;
  const f = store.get().flight;
  const act = f.phase === 'DWELL' && f.milestone < 3 ? f.milestone : -1;
  if (act !== cur) { cur = act; reset(); hits.forEach((b, i) => b.toggleAttribute('data-on', i === act)); }
  const u = g.u;
  if (u.uBurst.value < 99) u.uBurst.value = u.uBurst.value > 3.3 ? 99 : u.uBurst.value + dt;
  if (u.uWave.value < 99) u.uWave.value = u.uWave.value > 4.1 ? 99 : u.uWave.value + dt;
  if (act !== 1 && orbit && orbit.style.opacity !== '0') orbit.style.opacity = '0';
  if (act < 0) return;

  // lay the hit button over the projected shape; the greeting ring shares its centre
  const cam = engine().camera, c = focus(act + 1).project(cam);
  const w = innerWidth / 2, h = innerHeight / 2, cx = (c.x + 1) * w, cy = (1 - c.y) * h;
  const edge = focus(act + 1).add(v3.set(SHAPE_R, 0, 0)).project(cam);
  const r = Math.abs(edge.x - c.x) * w;
  const b = hits[act], d = r * (act === 1 ? 1.3 : 1.5); // the @ glyph is smaller than the stars
  b.style.width = b.style.height = `${d}px`;
  b.style.transform = `translate(${cx - d / 2}px, ${cy - d / 2}px)`;

  if (act === 1 && orbit && (gr.v > 0.01 || orbit.style.opacity !== '0')) {
    const R = r * 0.78;
    orbit.style.opacity = String(gr.v);
    const t = reduced() ? 0 : time * 0.55;
    labels.forEach((el, i) => {
      const a = t + (i / labels.length) * TAU, depth = Math.sin(a); // depth: +1 near the viewer, -1 far side
      const x = Math.cos(a) * R * gr.v, y = depth * R * 0.34 * gr.v - Math.cos(a) * R * 0.2 * gr.v; // tilted ellipse
      el.style.transform = `translate(${cx + x}px, ${cy + y}px) translate(-50%, -50%) scale(${0.8 + 0.25 * depth})`;
      el.style.opacity = String(0.45 + 0.55 * (depth * 0.5 + 0.5));
    });
  }

  if (act === 2) {
    if (reduced()) { u.uRot.value.identity(); return; }
    if (spin.drag) { // blend towards the pointer velocity so a flick carries inertia
      spin.vy += (spin.dx * 0.007 / dt - spin.vy) * 0.5; spin.vp += (spin.dy * 0.007 / dt - spin.vp) * 0.5;
      spin.yaw += spin.dx * 0.007; spin.pitch += spin.dy * 0.007; spin.dx = spin.dy = 0; spin.idle = 0;
    } else {
      spin.yaw += spin.vy * dt; spin.vy *= Math.exp(-dt * 1.6); spin.idle += dt;
      spin.pitch *= Math.exp(-dt * 1.2);
      if (spin.idle > 1.2 && Math.abs(spin.vy) < 0.4) { // settle on the nearest face-on pose (the star is mirror-symmetric, period pi)
        const target = Math.round(spin.yaw / Math.PI) * Math.PI;
        spin.yaw += (target - spin.yaw) * (1 - Math.exp(-dt * 1.5));
      }
    }
    spin.pitch = Math.max(-0.9, Math.min(0.9, spin.pitch));
    u.uRot.value.setFromMatrix4(m4.makeRotationFromEuler(e3.set(spin.pitch, spin.yaw, 0)));
  }
});
