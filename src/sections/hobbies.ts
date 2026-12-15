import gsap from 'gsap';

const lerp = (a: number, b: number, n: number) => a + (b - a) * n;

/** Decay card (port of the old DecayCard): pointer travel feeds an feDisplacementMap scale. The filter is attached only while a card is live. */
export function mountHobbies() {
  const cards = [...document.querySelectorAll<HTMLElement>('[data-hobby]')];
  const off: (() => void)[] = [];
  let live = 0;
  const tick = () => { for (const c of cards) (c as any)._step?.(); };
  cards.forEach((card) => {
    const svg = card.querySelector('svg')!, g = svg.querySelector<SVGGElement>('[data-fx]')!;
    const disp = svg.querySelector('feDisplacementMap')!;
    let on = false, tx = 0, ty = 0, x = 0, y = 0, rz = 0, scale = 0, kick = 0, lx = 0, ly = 0, moving = false;
    const move = (e: PointerEvent) => {
      const r = card.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2; ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      kick = Math.max(kick, Math.min(Math.hypot(e.clientX - lx, e.clientY - ly), 80)); lx = e.clientX; ly = e.clientY; moving = true;
    };
    const start = (e: PointerEvent) => {
      lx = e.clientX; ly = e.clientY; move(e);
      if (e.pointerType !== 'mouse') kick = 80; // touch: a tap is the burst
      if (!on) { on = true; if (!live++) gsap.ticker.add(tick); g.setAttribute('filter', `url(#${g.dataset.fx})`); card.classList.add('live'); }
    };
    (card as any)._step = () => {
      if (!on) return;
      x = lerp(x, tx * 14, 0.1); y = lerp(y, ty * 10, 0.1); rz = lerp(rz, tx * 2.5, 0.1);
      scale = lerp(scale, moving ? Math.min(kick, 80) * 1.1 : 0, 0.07); // same easing family as the original: scale chases pointer travel
      kick *= 0.85; moving = kick > 0.5;
      svg.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${rz.toFixed(2)}deg)`;
      disp.setAttribute('scale', scale.toFixed(1));
      if (!moving && scale < 0.5 && card.dataset.over !== '1') stop();
    };
    const stop = () => { // idle: drop the filter entirely, it is the expensive part
      on = false; if (!--live) gsap.ticker.remove(tick);
      g.removeAttribute('filter'); disp.setAttribute('scale', '0'); svg.style.transform = ''; card.classList.remove('live'); x = y = rz = scale = kick = 0;
    };
    const over = (e: PointerEvent) => { card.dataset.over = '1'; start(e); };
    const leave = () => { card.dataset.over = '0'; tx = ty = 0; };
    card.addEventListener('pointerenter', over); card.addEventListener('pointermove', move); card.addEventListener('pointerdown', start);
    card.addEventListener('pointerleave', leave); card.addEventListener('pointercancel', leave);
    off.push(() => { card.removeEventListener('pointerenter', over); card.removeEventListener('pointermove', move); card.removeEventListener('pointerdown', start); card.removeEventListener('pointerleave', leave); card.removeEventListener('pointercancel', leave); if (on) stop(); });
  });
  return () => { gsap.ticker.remove(tick); off.forEach((f) => f()); };
}
