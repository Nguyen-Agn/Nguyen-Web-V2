import { onFrame } from '../runtime/loop';
import { store } from '../runtime/store';

// Star cursor with a short trail. Fine pointers only, off under reduced motion; links/buttons/inputs keep the native cursor.
// Transform-only writes, driven from the shared GSAP ticker (no rAF of its own).
const fine = matchMedia('(pointer: fine) and (hover: hover)');
const N = 6, NATIVE = 'a, button, summary, input, textarea, select, label, [role="button"], video[controls]';
const root = () => document.documentElement;

export function initCursor() {
  const el = document.getElementById('cur')!;
  if (el.firstChild) return; // persisted across navigations: build once
  el.hidden = true; // shown on the first mouse move
  el.innerHTML = '<i></i>'.repeat(N) + '<svg viewBox="0 0 20 20"><path d="M10 1l2.6 6.2 6.7.5-5.1 4.3 1.6 6.5L10 15l-5.8 3.5 1.6-6.5L.7 7.7l6.7-.5z"/></svg>';
  const dots = [...el.querySelectorAll('i')], head = el.querySelector('svg')!;
  dots.forEach((d, i) => { d.style.opacity = String(0.5 * (1 - i / N)); });
  const pts = Array.from({ length: N }, () => ({ x: 0, y: 0 }));
  let tx = 0, ty = 0, shown = false;
  const on = () => fine.matches && !store.get().reduced;
  const sync = () => { const v = shown && on(); root().classList.toggle('has-cur', v); el.hidden = !v; };

  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    tx = e.clientX; ty = e.clientY;
    el.toggleAttribute('data-over', !!(e.target as Element).closest?.(NATIVE));
    el.removeAttribute('data-out');
    if (!shown) { shown = true; pts.forEach((p) => { p.x = tx; p.y = ty; }); sync(); }
  }, { passive: true });
  document.addEventListener('pointerleave', () => el.setAttribute('data-out', ''));
  document.addEventListener('astro:after-swap', sync); // <html> classes are replaced by the incoming document
  store.subscribe((_, k) => k === 'reduced' && sync());
  fine.addEventListener('change', sync);

  onFrame((dt) => {
    if (!shown || !on()) return;
    const k = 1 - Math.exp(-dt * 26);
    let moved = Math.abs(tx - pts[0].x) + Math.abs(ty - pts[0].y) > 0.05;
    for (let i = 0; i < N; i++) {
      const p = pts[i], t = i ? pts[i - 1] : { x: tx, y: ty };
      p.x += (t.x - p.x) * k; p.y += (t.y - p.y) * k;
      if (i && Math.abs(t.x - p.x) + Math.abs(t.y - p.y) > 0.05) moved = true;
    }
    if (!moved) return;
    head.style.transform = `translate3d(${tx - 10}px,${ty - 10}px,0)`;
    dots.forEach((d, i) => { d.style.transform = `translate3d(${pts[i].x - 3}px,${pts[i].y - 3}px,0) scale(${1 - i / N * 0.75})`; });
  });
}
