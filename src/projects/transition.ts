import { store } from '../runtime/store';

const slugOf = (u: URL) => u.pathname.match(/\/projects\/([^/]+)/)?.[1];

// Card -> case-study hero shared-element morph (view-transition-name) + galaxy dim/accent via the chapter store.
// The name is set only on the clicked card (names must be unique), only on forward navigation to a case study.
export function initProjectTransitions() {
  document.addEventListener('astro:before-preparation', (e) => {
    const slug = slugOf((e as unknown as { to: URL }).to);
    if (!slug) return;
    store.set('chapter', 'projects'); // engine tweens accent + brightness (0.6 s) in parallel with the page transition
    document.querySelector<HTMLElement>(`.pcard[data-slug="${slug}"] .visual`)?.style.setProperty('view-transition-name', 'project-visual');
  });
  document.addEventListener('astro:page-load', () => document.querySelectorAll<HTMLElement>('.pcard .visual').forEach((v) => v.style.removeProperty('view-transition-name')));
}
