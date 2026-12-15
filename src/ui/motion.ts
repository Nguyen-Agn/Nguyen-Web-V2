import { store } from '../runtime/store';
import { lenis } from '../runtime/loop';

// "Reduce motion" = OS preference OR the user's toggle (localStorage, html[data-motion="reduce"]).
// It is also the WCAG 2.2.2 pause for the drifting galaxy and autoplay video: the engine's reduced branch
// freezes drift/spin/mouse pull (leaving only a very slow twinkle) and Lenis falls back to native scrolling.
const os = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const user = () => root.dataset.motion === 'reduce';

function apply() {
  const on = os.matches || user();
  store.set('reduced', on);
  lenis.options.smoothWheel = !on;
  document.querySelectorAll<HTMLButtonElement>('[data-motion-toggle]').forEach((b) => b.setAttribute('aria-pressed', String(user())));
  if (on) document.querySelectorAll('video').forEach((v) => v.pause());
}

/** `remount` re-runs the page's matchMedia-dependent setup (card stack, typing) after a toggle. */
export function initMotion(remount: () => void) {
  apply();
  os.addEventListener('change', () => { apply(); remount(); });
  // the engine mirrors the OS query into the store; keep our override on top of it
  store.subscribe((s, key) => { if (key === 'reduced' && !s.reduced && (os.matches || user())) store.set('reduced', true); });
  document.addEventListener('play', (e) => { if (os.matches || user()) (e.target as HTMLVideoElement).pause(); }, true); // lazy-loaders may call play()
  document.addEventListener('click', (e) => {
    if (!(e.target as Element).closest('[data-motion-toggle]')) return;
    const next = !user();
    if (next) root.dataset.motion = 'reduce'; else delete root.dataset.motion;
    try { next ? localStorage.setItem('motion', 'reduce') : localStorage.removeItem('motion'); } catch { /* private mode */ }
    apply();
    remount();
  });
  // ClientRouter replaces <html> attributes: carry the choice over to the incoming document
  document.addEventListener('astro:before-swap', (e) => { if (user()) (e as unknown as { newDocument: Document }).newDocument.documentElement.dataset.motion = 'reduce'; });
  document.addEventListener('astro:after-swap', apply); // new toggle button needs aria-pressed
}
