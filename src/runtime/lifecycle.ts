import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { lenis } from './loop';
import { store } from './store';
import { mountPage } from '../pages-runtime';
import { initContact } from '../ui/contact';
import { initProjectTransitions } from '../projects/transition';
import { initMotion } from '../ui/motion';

let ctx: ReturnType<typeof mountPage> | undefined;
let navType = 'push';
let navigated = false;
const page = () => document.querySelector<HTMLElement>('main')?.dataset.page;
const remount = () => { ctx?.revert(); ctx = mountPage(page()); ScrollTrigger.refresh(); };

export function initLifecycle() {
  initContact();
  initProjectTransitions();
  initMotion(remount);
  document.addEventListener('astro:before-preparation', (e) => { navType = (e as unknown as { navigationType: string }).navigationType; navigated = true; });
  document.addEventListener('astro:before-swap', () => {
    ctx?.revert();
    ctx = undefined;
    store.set('chapter', null);
    lenis.stop();
  });
  document.addEventListener('astro:after-swap', () => {
    lenis.reset();
    // back/forward: the router restores scroll itself, so only reset on push/replace
    if (navType !== 'traverse') lenis.scrollTo(location.hash || 0, { immediate: true, force: true }); // hash: e.g. case study -> /#projects
    lenis.resize();
  });
  // Also fires on the first load, so this is the single mount path.
  document.addEventListener('astro:page-load', async () => {
    ctx = mountPage(page());
    lenis.start();
    // The route announcer reads the title but does not move focus: put it on the new page's h1 (or main) after a client navigation.
    if (navigated) {
      const target = document.querySelector<HTMLElement>('main h1') ?? document.querySelector<HTMLElement>('main')!;
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    }
    await document.fonts.ready;
    ScrollTrigger.refresh();
  });
}
