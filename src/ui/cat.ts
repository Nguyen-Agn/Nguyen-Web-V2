import { onFrame } from '../runtime/loop';
import { store } from '../runtime/store';
import { catSvg } from '../data/cat';
import { sfx } from './audio';

// Easter egg: the logo's black cat peeks in from a random screen edge now and then and runs from the pointer.
// Catching it (click/tap, or the footer button for keyboards) shows a toast; the cat then sleeps in the footer for good (localStorage).
const msg = { en: ['When in doubt, go to sleep.', 'The cat curled up in the footer.'], vi: ['Không biết làm gì thì đi ngủ.', 'Chú mèo đã cuộn tròn ngủ ở chân trang.'] };
const asleep = () => { try { return localStorage.getItem('cat') === 'asleep'; } catch { return false; } };
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const coarse = matchMedia('(pointer: coarse)');
const ROT = [0, -90, 180, 90]; // edges: bottom, right, top, left (the cat always faces into the screen)

export function initCat() {
  const root = document.getElementById('cat-root')!;
  const toast = root.querySelector<HTMLElement>('.toast')!;
  const lang = () => (document.documentElement.lang === 'vi' ? 'vi' : 'en');
  const bed = () => { document.getElementById('bed')!.hidden = !asleep(); document.querySelector<HTMLElement>('[data-cat-key]')!.hidden = asleep(); };
  bed();
  document.addEventListener('astro:page-load', bed);
  if (asleep()) return; // already caught: nothing wanders any more

  const cat = Object.assign(document.createElement('button'), { type: 'button', className: 'cat', innerHTML: catSvg, hidden: true });
  cat.tabIndex = -1; // transient: keyboards use the footer button
  cat.setAttribute('aria-label', document.querySelector('[data-cat-key]')!.textContent!);
  root.prepend(cat);

  let mode: 'wait' | 'peek' = 'wait', wait = rand(6, 12), edge = 0, s = 0.5, d = 0, hold = 0, leaving = false, stamina = 1, now = 0, done = false;
  let mx = -1e4, my = -1e4, tap: { x: number; y: number; at: number } | undefined;
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mx = e.clientX; my = e.clientY; } }, { passive: true });
  addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' && !(e.target as Element).closest('.cat')) tap = { x: e.clientX, y: e.clientY, at: now + 0.35 }; // touch: it notices a tap near it, but late
  }, { passive: true });

  const catchIt = () => {
    if (done) return;
    done = true;
    try { localStorage.setItem('cat', 'asleep'); } catch { /* private mode */ }
    sfx('catch');
    cat.classList.add('caught');
    const [a, b] = msg[lang()];
    toast.innerHTML = `${a}<small>${b}</small>`;
    toast.classList.add('show');
    setTimeout(() => { cat.hidden = true; bed(); }, 450);
    setTimeout(() => toast.classList.remove('show'), 5500);
  };
  cat.addEventListener('pointerdown', (e) => { e.preventDefault(); catchIt(); });
  cat.addEventListener('click', catchIt);
  document.addEventListener('click', (e) => { if ((e.target as Element).closest('[data-cat-key]')) catchIt(); });

  onFrame((dt, t) => {
    now = t;
    if (done) return;
    const reduced = store.get().reduced, size = coarse.matches ? 72 : 56, W = innerWidth, H = innerHeight;
    if (mode === 'wait') {
      if ((wait -= dt) > 0) return;
      mode = 'peek'; edge = (Math.random() * 4) | 0; s = rand(0.15, 0.85); d = 0; hold = reduced ? 12 : rand(5, 8); leaving = false; stamina = 1;
      cat.hidden = false;
    }
    const along = edge % 2 ? H : W;
    let cx = 0, cy = 0;
    const centre = () => {
      const r = d * size * 0.75, a = s * along;
      [cx, cy] = [[a, H - r + size / 2], [W - r + size / 2, a], [a, r - size / 2], [r - size / 2, a]][edge];
    };
    centre();
    // threat: live pointer for a mouse; for touch, the last tap, noticed after a short delay
    let tx = mx, ty = my, active = mx > -1e3;
    if (tap && now > tap.at + 0.8) tap = undefined;
    if (tap) { tx = tap.x; ty = tap.y; active = now >= tap.at; }
    const dist = Math.hypot(cx - tx, cy - ty), R = tap ? 180 : 150;
    if (!reduced && active && dist < R && !leaving) {
      const pa = edge % 2 ? ty : tx, dir = pa < s * along ? 1 : -1, speed = 140 + 620 * stamina; // a tired cat is slow enough to catch
      stamina = Math.max(0, stamina - dt * 0.45);
      const n = s + (dir * speed * dt) / along;
      if (n < 0.06 || n > 0.94) { if (dist < R * 0.55) leaving = true; } else s = n;
    } else stamina = Math.min(1, stamina + dt * 0.25);
    if ((hold -= dt) < 0) leaving = true;
    d = reduced ? (leaving ? 0 : 1) : Math.max(0, Math.min(1, d + (leaving ? -1.6 : 2.2) * dt));
    if (leaving && d <= 0) { mode = 'wait'; wait = rand(15, 35); cat.hidden = true; return; }
    centre();
    cat.style.cssText = `width:${size}px;height:${size}px;transform:translate(${cx - size / 2}px,${cy - size / 2}px) rotate(${ROT[edge]}deg)`;
    cat.inert = d < 0.3; cat.hidden = false;
  });
}
