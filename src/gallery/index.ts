import { mountMoments } from './moments';
import { mountFavorites } from './favorites';
import { mountCases } from './cases';

let wired = false;
/** Called from mountPage (inside its gsap.context): returns nothing, matchMedia cleans itself up on revert. */
export function mountGallery() {
  if (!wired) { // document-level, survives ClientRouter swaps
    wired = true;
    document.addEventListener('click', (e) => {
      const o = (e.target as Element).closest<HTMLElement>('[data-lb]');
      if (o) import('./lightbox').then((m) => m.openLightbox(o));
    });
  }
  mountMoments();
  mountFavorites();
  mountCases();
}
