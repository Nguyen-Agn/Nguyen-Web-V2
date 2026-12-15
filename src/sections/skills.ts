import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

interface N { el: HTMLElement; p: number[]; to: string[]; x: number; y: number; z: number; s: number }
const vec = (el: HTMLElement) => el.dataset.p!.split(',').map(Number);

/** Skill constellation: DOM nodes placed with a hand-rolled 3D projection (yaw/pitch + perspective), lines drawn in an SVG overlay. */
export function mountSkills(reduced: boolean) {
  const box = document.querySelector<HTMLElement>('[data-constel]');
  if (!box) return () => {};
  const svg = box.querySelector<SVGElement>('.c-lines')!, tip = box.querySelector<HTMLElement>('.c-tip')!;
  const mk = (el: HTMLElement): N => ({ el, p: vec(el), to: (el.dataset.to ?? '').split(' ').filter(Boolean), x: 0, y: 0, z: 0, s: 1 });
  const skillN = [...box.querySelectorAll<HTMLElement>('.c-node')].map(mk);
  const projN = new Map([...box.querySelectorAll<HTMLElement>('.c-proj li')].map((el) => [el.dataset.slug!, mk(el)]));
  const all = [...skillN, ...projN.values()];
  box.classList.add('live');

  let W = 0, H = 0, yaw = 0.4, pitch = 0, yawV = 0, drag = false, moved = false, active: N | undefined, lines: { l: SVGLineElement; n: N }[] = [];
  const base = () => (W < 768 ? 1.05 : 0.55);
  const drift = reduced ? 0 : 0.07;

  function layout() {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const rx = Math.min(W * (W < 768 ? 0.39 : 0.43), 620), ry = H * (W < 768 ? 0.46 : 0.5);
    for (const n of all) {
      const [x, y, z] = n.p;
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      const y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp;
      n.s = 3 / (3 - z2); n.x = x1 * rx * n.s; n.y = y2 * ry * n.s; n.z = z2;
      n.el.style.transform = `translate(-50%,-50%) translate(${n.x.toFixed(1)}px,${n.y.toFixed(1)}px) scale(${(0.72 + 0.28 * n.s).toFixed(3)})`;
      n.el.style.zIndex = String(Math.round(n.z * 50 + 100));
      n.el.style.setProperty('--d', (0.78 + 0.22 * Math.min(1, Math.max(0, (n.z + 1) / 2))).toFixed(2));
    }
    if (active) {
      for (const { l, n } of lines) { l.setAttribute('x1', String(W / 2 + active.x)); l.setAttribute('y1', String(H / 2 + active.y)); l.setAttribute('x2', String(W / 2 + n.x)); l.setAttribute('y2', String(H / 2 + n.y)); }
      tip.style.transform = `translate(${Math.max(8, Math.min(W - 8, W / 2 + active.x))}px,${H / 2 + active.y - 26 * active.s}px) translate(-50%,-100%)`;
    }
  }
  const size = () => { W = box.clientWidth; H = box.clientHeight; if (!drag) pitch = base(); layout(); };
  const ro = new ResizeObserver(size); ro.observe(box); size();

  function set(n?: N) {
    if (n === active) return;
    active = n; svg.replaceChildren(); lines = [];
    box.querySelectorAll('.on').forEach((e) => e.classList.remove('on'));
    tip.classList.toggle('show', !!n);
    if (!n) return;
    n.el.classList.add('on');
    tip.textContent = n.el.querySelector('[data-tip]')!.textContent;
    for (const slug of n.to) {
      const t = projN.get(slug)!; t.el.classList.add('on');
      const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      l.setAttribute('pathLength', '1'); svg.append(l); lines.push({ l, n: t });
    }
    layout();
    requestAnimationFrame(() => lines.forEach(({ l }) => l.classList.add('draw'))); // next frame so the dash transition runs
  }
  const nodeOf = (t: EventTarget | null) => { const li = (t as Element | null)?.closest<HTMLElement>('.c-node'); return skillN.find((n) => n.el === li); };
  const off: (() => void)[] = [];
  const on = <K extends keyof HTMLElementEventMap>(el: HTMLElement | Document, ev: K, fn: (e: HTMLElementEventMap[K]) => void) => { el.addEventListener(ev, fn as EventListener); off.push(() => el.removeEventListener(ev, fn as EventListener)); };
  on(box, 'pointerover', (e) => e.pointerType === 'mouse' && !drag && nodeOf(e.target) && set(nodeOf(e.target)));
  on(box, 'pointerout', (e) => e.pointerType === 'mouse' && !drag && nodeOf(e.target) && !box.contains(e.relatedTarget as Node) && !box.matches(':focus-within') && set());
  on(box, 'focusin', (e) => set(nodeOf(e.target)));
  on(box, 'focusout', () => !box.matches(':hover') && set());
  on(box, 'click', (e) => { if (moved) return e.preventDefault(); const n = nodeOf(e.target); if (n) set(n); });
  on(document, 'pointerdown', (e) => { if (!nodeOf(e.target) && active && !drag) set(); });

  if (reduced) { layout(); return () => { off.forEach((f) => f()); ro.disconnect(); box.classList.remove('live'); svg.replaceChildren(); }; }

  // drag to rotate with inertia; touch-action: pan-y keeps vertical page scroll on phones
  let px = 0, py = 0, pid = -1;
  on(box, 'pointerdown', (e) => { drag = true; moved = false; px = e.clientX; py = e.clientY; pid = e.pointerId; yawV = 0; });
  on(box, 'pointermove', (e) => {
    if (!drag || e.pointerId !== pid) return;
    const dx = e.clientX - px, dy = e.clientY - py;
    if (!moved && Math.hypot(dx, dy) < 5) return;
    if (!moved) { moved = true; box.setPointerCapture(pid); box.classList.add('drag'); }
    px = e.clientX; py = e.clientY;
    yaw += dx * 0.008; yawV = dx * 0.008 * 60; pitch = Math.max(base() - 0.35, Math.min(base() + 0.35, pitch - dy * 0.006));
  });
  const end = () => { drag = false; box.classList.remove('drag'); setTimeout(() => (moved = false)); };
  on(box, 'pointerup', end); on(box, 'pointercancel', end);

  // only tick while the section is on screen; velocity eases back to the slow idle drift
  const tick = (_t: number, ms: number) => {
    const dt = Math.min(ms / 1000, 0.05);
    if (!drag) { yaw += yawV * dt; yawV += (drift - yawV) * Math.min(1, dt * 1.2); pitch += (base() - pitch) * Math.min(1, dt * 1.5); }
    layout();
  };
  const st = ScrollTrigger.create({ trigger: box, start: 'top bottom', end: 'bottom top', onToggle: (s) => (s.isActive ? gsap.ticker.add(tick) : gsap.ticker.remove(tick)) });
  return () => { st.kill(); gsap.ticker.remove(tick); off.forEach((f) => f()); ro.disconnect(); box.classList.remove('live', 'drag'); svg.replaceChildren(); set(); all.forEach((n) => (n.el.style.cssText = '')); };
}
