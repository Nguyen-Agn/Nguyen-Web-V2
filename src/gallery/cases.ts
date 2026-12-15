import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const toggledOff = () => document.documentElement.dataset.motion === 'reduce';

// Games: pixel-dissolve reveal on entering view (CSS steps animation) + hover tilt.
function pixels(grid: HTMLElement) {
  const figs = [...grid.querySelectorAll<HTMLElement>('.px')];
  grid.classList.add('js-px');
  const sts = figs.map((f, i) => ScrollTrigger.create({ trigger: f, start: 'top 88%', once: true, onEnter: () => { f.style.animationDelay = `${(i % 3) * 0.12}s`; f.setAttribute('data-in', ''); } }));
  const off: (() => void)[] = [];
  if (matchMedia('(hover: hover)').matches) figs.forEach((f) => {
    const move = (e: PointerEvent) => {
      const r = f.getBoundingClientRect();
      f.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 8}deg`);
      f.style.setProperty('--rx', `${-((e.clientY - r.top) / r.height - 0.5) * 8}deg`);
    };
    const reset = () => { f.style.removeProperty('--rx'); f.style.removeProperty('--ry'); };
    f.addEventListener('pointermove', move); f.addEventListener('pointerleave', reset);
    off.push(() => { f.removeEventListener('pointermove', move); f.removeEventListener('pointerleave', reset); reset(); });
  });
  return () => { sts.forEach((s) => s.kill()); off.forEach((f) => f()); grid.classList.remove('js-px'); figs.forEach((f) => { f.removeAttribute('data-in'); f.style.animationDelay = ''; }); };
}

// Tools: pinned horizontal track, image parallaxes against its app-window frame.
function track(wrap: HTMLElement) {
  const tr = wrap.querySelector<HTMLElement>('.tw-track')!, bar = wrap.querySelector<HTMLElement>('.tw-bar i')!;
  const dist = () => tr.scrollWidth - wrap.clientWidth;
  wrap.classList.add('tw-on');
  const st = { trigger: wrap, start: 'top top', end: () => `+=${dist()}`, invalidateOnRefresh: true };
  const tween = gsap.to(tr, { x: () => -dist(), ease: 'none', scrollTrigger: { ...st, pin: true, scrub: true, anticipatePin: 1 } });
  gsap.to(bar, { scaleX: 1, ease: 'none', scrollTrigger: { ...st, scrub: true } });
  wrap.querySelectorAll<HTMLElement>('.win').forEach((w) => {
    gsap.fromTo(w.querySelector('img'), { xPercent: -7, scale: 1.16 }, { xPercent: 7, ease: 'none', scrollTrigger: { trigger: w, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true } });
  });
  return () => { wrap.classList.remove('tw-on'); }; // matchMedia reverts the tweens/ScrollTriggers itself
}

export function mountCases() {
  const grids = [...document.querySelectorAll<HTMLElement>('.px-grid')];
  const wraps = [...document.querySelectorAll<HTMLElement>('.tw')];
  if (!grids.length && !wraps.length) return;
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    if (toggledOff()) return;
    const undo = grids.map(pixels);
    return () => undo.forEach((f) => f());
  });
  mm.add('(min-width: 768px) and (prefers-reduced-motion: no-preference)', () => {
    if (toggledOff()) return;
    const undo = wraps.map(track);
    return () => undo.forEach((f) => f());
  });
}
