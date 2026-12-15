import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { motion } from '../runtime/motion';

const DESKTOP = '(min-width: 768px) and (prefers-reduced-motion: no-preference)';
const toggledOff = () => document.documentElement.dataset.motion === 'reduce'; // user toggle; the media queries only see the OS setting

// Wraps each letter of the title in an aria-hidden span (the link keeps its name via aria-label).
function splitTitle(a: HTMLElement) {
  const txt = a.textContent!;
  a.setAttribute('aria-label', txt);
  a.innerHTML = txt.split(' ').map((w) => `<span class="w" aria-hidden="true">${[...w].map((c) => `<span class="ch">${c}</span>`).join('')}</span>`).join(' ');
  return { chars: a.querySelectorAll<HTMLElement>('.ch'), undo: () => { a.textContent = txt; a.removeAttribute('aria-label'); } };
}

// One entrance per panel so the five scenes do not repeat. `v` = .visual, `t` = title chars, `rest` = other text.
const entrances: Record<string, (v: HTMLElement, t: NodeListOf<HTMLElement>, rest: HTMLElement[], idx: HTMLElement) => gsap.core.Timeline> = {
  // mask wipe left -> right, title letters rise
  anature: (v, t, rest, idx) => gsap.timeline().from(v, { clipPath: 'inset(0 100% 0 0)', duration: 1.1, ease: motion.morph.e }).from(t, { yPercent: 110, opacity: 0, stagger: 0.04, duration: motion.reveal.d, ease: motion.reveal.e }, 0.15).from(rest, { y: 24, opacity: 0, stagger: 0.08, duration: 0.7, ease: motion.reveal.e }, 0.5).from(idx, { opacity: 0, x: 60, duration: 1 }, 0),
  // scales in from a card
  'fcard-ide': (v, t, rest, idx) => gsap.timeline().from(v, { scale: 0.78, y: 80, opacity: 0, duration: 1.1, ease: motion.reveal.e }).from(t, { scale: 1.4, opacity: 0, stagger: 0.03, duration: 0.7, ease: 'power3.out' }, 0.2).from(rest, { y: 24, opacity: 0, stagger: 0.08, duration: 0.7, ease: motion.reveal.e }, 0.5).from(idx, { opacity: 0, y: -60, duration: 1 }, 0),
  // curtain wipe from the top, video settles from zoom
  visualall: (v, t, rest, idx) => gsap.timeline().from(v, { clipPath: 'inset(0 0 100% 0)', duration: 1.2, ease: motion.morph.e }).from(v.querySelector('video'), { scale: 1.25, duration: 1.6, ease: 'power2.out' }, 0).from(t, { y: 60, opacity: 0, stagger: 0.04, duration: 0.8, ease: motion.reveal.e }, 0.5).from(rest, { y: 24, opacity: 0, stagger: 0.08, duration: 0.7, ease: motion.reveal.e }, 0.7).from(idx, { opacity: 0, duration: 1 }, 0),
  // game: pixel-stepped wipe + swing-in
  fishatch: (v, t, rest, idx) => gsap.timeline().from(v, { clipPath: 'inset(0 100% 0 0)', rotate: -8, duration: 0.9, ease: 'steps(9)' }).from(t, { y: -80, opacity: 0, stagger: { each: 0.05, from: 'random' }, duration: 0.5, ease: 'back.out(2.5)' }, 0.3).from(rest, { x: 40, opacity: 0, stagger: 0.08, duration: 0.6, ease: motion.reveal.e }, 0.6).from(idx, { opacity: 0, scale: 0.7, duration: 0.9 }, 0),
  // game: drops in from the right with a spin
  'stranectera-2': (v, t, rest, idx) => gsap.timeline().from(v, { x: 180, rotate: 7, opacity: 0, duration: 1, ease: 'back.out(1.2)' }).from(t, { scale: 0, stagger: { each: 0.05, from: 'random' }, duration: 0.5, ease: 'back.out(3)', transformOrigin: '50% 100%' }, 0.3).from(rest, { x: -40, opacity: 0, stagger: 0.08, duration: 0.6, ease: motion.reveal.e }, 0.6).from(idx, { opacity: 0, scale: 1.3, duration: 0.9 }, 0),
};

// Natural scroll, one ~100svh panel per project. Desktop: entrance + parallax (visual vs text vs big index) + progress rail.
function mountPanels(section: HTMLElement, full: boolean) {
  const panels = [...section.querySelectorAll<HTMLElement>('.pcard')];
  const rail = section.querySelector<HTMLElement>('.rail');
  const undo: (() => void)[] = [];
  panels.forEach((c) => {
    const q = <T extends HTMLElement>(s: string) => c.querySelector<T>(s)!;
    const v = q('.visual'), body = q('.body'), idx = q('.pidx'), pvis = q('.pvis');
    const sp = splitTitle(q('h3 a'));
    const rest = [q('.kind'), q('.line'), q('.chips'), q('.links')];
    const tl = full ? entrances[c.dataset.slug!](v, sp.chars, rest, idx) : gsap.timeline().from([v, ...sp.chars, ...rest], { y: 36, opacity: 0, stagger: 0.04, duration: 0.7, ease: motion.reveal.e });
    tl.pause().eventCallback('onComplete', () => gsap.set([v, ...sp.chars, ...rest, idx], { clearProps: 'all' }));
    const st = ScrollTrigger.create({ trigger: c, start: 'top 65%', once: true, onEnter: () => void tl.play() });
    undo.push(() => { st.kill(); tl.kill(); gsap.set([v, ...sp.chars, ...rest, idx], { clearProps: 'all' }); sp.undo(); });
    if (full) {
      const par = (el: HTMLElement, from: number, to: number) => gsap.fromTo(el, { yPercent: from }, { yPercent: to, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'bottom top', scrub: true } });
      par(pvis, 5, -5); par(body, -9, 9); par(idx, 30, -30);
    }
  });
  if (rail && full) {
    const ticks = [...rail.children] as HTMLElement[];
    rail.setAttribute('data-js', '');
    const set = () => panels.forEach((c, i) => {
      const r = c.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight * 0.5 - r.top) / r.height));
      ticks[i].style.setProperty('--p', String(p));
      ticks[i].toggleAttribute('data-cur', p > 0 && p < 1);
    });
    const st = ScrollTrigger.create({ trigger: section, start: 'top 60%', end: 'bottom 40%', onToggle: (s) => rail.toggleAttribute('data-on', s.isActive), onUpdate: set, onRefresh: set });
    undo.push(() => { st.kill(); rail.removeAttribute('data-js'); rail.removeAttribute('data-on'); });
  }
  // Keyboard: the page scrolls natively to a focused link, so nothing extra is needed.
  return () => undo.forEach((f) => f());
}

// Types the Anature excerpt, hold, erase, types the equivalent Java, repeat. Static text stays if JS or motion is off.
function mountCode(box: HTMLElement) {
  const out = box.querySelector('code')!, lang = box.querySelector('[data-lang]')!;
  const n = { v: 0 };
  const tl = gsap.timeline({ repeat: -1, paused: true });
  [['Anature', box.dataset.a!], ['Java', box.dataset.j!]].forEach(([name, txt]) => {
    const show = () => { out.textContent = txt.slice(0, Math.round(n.v)); };
    tl.call(() => { lang.textContent = name; })
      .fromTo(n, { v: 0 }, { v: txt.length, duration: txt.length / 60, ease: 'none', onUpdate: show })
      .to(n, { duration: 1.8 })
      .to(n, { v: 0, duration: 0.6, ease: 'power2.in', onUpdate: show });
  });
  box.classList.add('js-typing');
  ScrollTrigger.create({ trigger: box, onToggle: (s) => (s.isActive ? tl.play() : tl.pause()) });
  return () => { tl.kill(); box.classList.remove('js-typing'); lang.textContent = 'Anature'; out.textContent = box.dataset.a!; };
}

export function mountProjects() {
  const mm = gsap.matchMedia();
  mm.add(DESKTOP, () => {
    if (toggledOff()) return;
    const section = document.getElementById('projects');
    const undo = section ? [mountPanels(section, true)] : [];
    document.querySelectorAll<HTMLElement>('[data-code]').forEach((b) => undo.push(mountCode(b)));
    return () => undo.forEach((f) => f());
  });
  mm.add('(max-width: 767px) and (prefers-reduced-motion: no-preference)', () => {
    if (toggledOff()) return;
    const section = document.getElementById('projects');
    const undo = [...(section ? [mountPanels(section, false)] : []), ...[...document.querySelectorAll<HTMLElement>('[data-code]')].map(mountCode)];
    return () => undo.forEach((f) => f());
  });
}
