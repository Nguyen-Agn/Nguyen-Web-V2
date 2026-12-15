import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const toggledOff = () => document.documentElement.dataset.motion === 'reduce';
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

// Pinned section: scroll (and drag/swipe) turns a 3D arc of photos; moving over the empty area leaves a fading photo trail
// (port of the old site's ImageTrail variant 1). All DOM + CSS 3D, driven by the shared gsap ticker; transform/opacity only.
export function mountMoments() {
  const sec = document.getElementById('moments');
  if (!sec) return;
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    if (toggledOff()) return;
    return run(sec);
  });
}

function run(sec: HTMLElement) {
  const stage = sec.querySelector<HTMLElement>('.m-stage')!;
  const ring = sec.querySelector<HTMLElement>('.m-ring')!;
  const items = [...ring.querySelectorAll<HTMLElement>('.m-item')];
  const trail = sec.querySelector<HTMLElement>('.m-trail')!;
  const num = sec.querySelector<HTMLElement>('.m-cap .n')!, txt = sec.querySelector<HTMLElement>('.m-cap .t')!;
  const n = items.length, ac = new AbortController(), on = { signal: ac.signal };
  let step = 22, R = 1200, scrollP = 0, moved = 0, drag = 0, cur = 0, active = -1, inView = false;
  const total = () => clamp(-scrollP * (n - 1) * step + drag, -(n - 1) * step, 0);
  const goTo = (i: number) => { drag += -i * step - total(); };

  sec.classList.add('m-on');
  const layout = () => {
    step = innerWidth < 768 ? 30 : 22;
    R = (items[0].offsetWidth * 0.56) / Math.tan((step / 2) * (Math.PI / 180));
    items.forEach((el, i) => { el.style.transform = `rotateY(${i * step}deg) translateZ(${R}px)`; });
    cur = NaN; // force a repaint
  };
  layout();
  addEventListener('resize', layout, on);

  const st = ScrollTrigger.create({
    trigger: sec, start: 'top top', end: 'bottom bottom',
    onUpdate: (s) => { scrollP = clamp((s.progress - 0.06) / 0.88, 0, 1); moved = performance.now(); },
    onRefresh: (s) => { scrollP = clamp((s.progress - 0.06) / 0.88, 0, 1); },
    onToggle: (s) => { inView = s.isActive; },
  });
  // the stage can be visible before it is pinned; keep rendering whenever it is near the viewport
  const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; });
  io.observe(stage);

  const tick = (_t: number, dtMs: number) => {
    if (!inView) return;
    if (moved && !down && performance.now() - moved > 180) { moved = 0; drag += Math.round(total() / step) * step - total(); } // scroll came to rest: settle on the nearest photo
    const to = total(), k = 1 - Math.exp(-(dtMs / 1000) * 9);
    const first = Number.isNaN(cur);
    if (first) cur = to; else if (Math.abs(to - cur) < 0.01) return; else cur += (to - cur) * k;
    ring.style.transform = `rotateX(-6deg) translateZ(${-R}px) rotateY(${cur}deg)`;
    const f = -cur / step; // fractional index at the front
    items.forEach((el, i) => {
      const d = Math.abs(i - f);
      el.style.opacity = String(clamp(1.35 - d * 0.42, 0, 1));
      el.toggleAttribute('data-front', d < 0.5);
    });
    const a = clamp(Math.round(f), 0, n - 1);
    if (a !== active) {
      active = a;
      num.textContent = `${String(a + 1).padStart(2, '0')} / ${String(n).padStart(2, '0')}`;
      txt.textContent = items[a].querySelector('img')!.alt;
    }
  };
  gsap.ticker.add(tick);

  // pointer: drag/swipe rotates, trail follows
  let down: { id: number; x: number; last: number; moved: boolean } | null = null, swallow = false;
  stage.addEventListener('pointerdown', (e) => { if (e.button === 0) down = { id: e.pointerId, x: e.clientX, last: e.clientX, moved: false }; }, on);
  const end = () => {
    if (down?.moved) { drag += Math.round(total() / step) * step - total(); swallow = true; setTimeout(() => { swallow = false; }, 60); }
    down = null;
  };
  stage.addEventListener('dragstart', (e) => e.preventDefault(), on); // native image drag would cancel our pointer drag
  stage.addEventListener('pointerup', end, on);
  stage.addEventListener('pointercancel', end, on);
  stage.addEventListener('click', (e) => { // capture: a drag must not open the lightbox; a click on a side photo brings it to the front first
    const it = (e.target as Element).closest<HTMLElement>('.m-item');
    if (swallow || (it && it !== items[active])) {
      e.stopPropagation(); e.preventDefault();
      if (!swallow && it) goTo(items.indexOf(it));
    }
  }, { ...on, capture: true });
  items.forEach((el, i) => el.addEventListener('focusin', () => goTo(i), on));
  stage.addEventListener('keydown', (e) => {
    const i = items.indexOf(document.activeElement as HTMLElement), d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (i >= 0 && d && items[i + d]) { e.preventDefault(); items[i + d].focus({ preventScroll: true }); }
  }, on);

  // trail (variant 1): a photo flies from the last drop point to the pointer, then shrinks and fades
  let pool: HTMLElement[] = [], pos = 0, z = 1, last = { x: -999, y: -999 }, cache = { x: 0, y: 0 };
  const spawn = (e: PointerEvent) => {
    if (Math.hypot(e.clientX - last.x, e.clientY - last.y) < 80) return;
    if (!pool.length) {
      pool = items.map((it) => {
        const w = document.createElement('div'), im = document.createElement('img');
        im.alt = ''; im.src = it.querySelector('img')!.currentSrc; w.append(im); trail.append(w); return w;
      });
    }
    const r = trail.getBoundingClientRect(), el = pool[pos++ % pool.length], w = el.offsetWidth, h = el.offsetHeight;
    const x = e.clientX - r.left, y = e.clientY - r.top;
    if (last.x === -999) cache = { x, y };
    last = { x: e.clientX, y: e.clientY };
    gsap.killTweensOf(el);
    gsap.timeline()
      .fromTo(el, { opacity: 1, scale: 1, zIndex: ++z, x: cache.x - w / 2, y: cache.y - h / 2 }, { duration: 0.4, ease: 'power1', x: x - w / 2, y: y - h / 2 }, 0)
      .to(el, { duration: 0.4, ease: 'power3', opacity: 0, scale: 0.2 }, 0.4);
    cache = { x, y };
  };
  stage.addEventListener('pointermove', (e) => {
    if (down && e.pointerId === down.id) {
      if (!down.moved && Math.abs(e.clientX - down.x) > 6) { down.moved = true; stage.setPointerCapture(e.pointerId); }
      if (down.moved) { drag += (e.clientX - down.last) * (innerWidth < 768 ? 0.28 : 0.16); down.last = e.clientX; spawn(e); return; }
    }
    if (e.pointerType === 'mouse' && !(e.target as Element).closest('.m-item, .m-cap')) spawn(e);
  }, on);
  stage.addEventListener('pointerleave', () => { last = { x: -999, y: -999 }; }, on);

  return () => {
    ac.abort(); io.disconnect(); st.kill(); gsap.ticker.remove(tick);
    gsap.killTweensOf(pool);
    pool.forEach((p) => p.remove());
    sec.classList.remove('m-on');
    ring.style.transform = '';
    items.forEach((el) => { el.style.transform = ''; el.style.opacity = ''; el.removeAttribute('data-front'); });
  };
}
