import { ScrollTrigger } from 'gsap/ScrollTrigger';

// Text reveal: plain opacity + translate (CSS, motion tokens), fired once on entering view, never scrubbed.
// No line masks on purpose: nothing clips Vietnamese stacked diacritics. Hero is excluded so the LCP text is never hidden.
export function mountReveal() {
  document.querySelectorAll<HTMLElement>('main :is(h2, .card, .hobby, .story > div, .snippets > div, .nf p):not(#hero *)').forEach((el) => {
    el.dataset.rv = '';
    ScrollTrigger.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => el.setAttribute('data-in', '') });
  });
}
