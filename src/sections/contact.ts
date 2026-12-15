import { ScrollTrigger } from 'gsap/ScrollTrigger';
import gsap from 'gsap';
import { store } from '../runtime/store';


/**
 * Black hole: the Contact section's scroll progress goes to store.contact; each frame it is written to the galaxy's
 * hole uniforms together with the on-screen position of the event horizon, so the vortex stays centred on the DOM disc.
 */
export function mountContact(reduced: boolean) {
  const sec = document.getElementById('contact'), disc = sec?.querySelector<HTMLElement>('.horizon');
  if (!sec || !disc) return () => {};
  const st = ScrollTrigger.create({ trigger: sec, start: 'top 85%', end: 'top 15%', onUpdate: (s) => store.set('contact', s.progress), onRefresh: (s) => store.set('contact', s.progress) });
  const tick = () => {
    const u = window.__engine?.galaxy()?.u;
    if (!u) return;
    const p = reduced ? 0 : store.get().contact; // reduced: the ring is CSS only, the galaxy is left alone
    if (p === 0 && u.uHole.value.w === 0) return;
    const r = disc.getBoundingClientRect(), h = innerHeight / 2;
    u.uHole.value.set(((r.left + r.width / 2) - innerWidth / 2) / h, -((r.top + r.height / 2) - h) / h, (r.height / 2) / h, p);
  };
  gsap.ticker.add(tick);
  return () => { st.kill(); gsap.ticker.remove(tick); store.set('contact', 0); const u = window.__engine?.galaxy()?.u; if (u) u.uHole.value.w = 0; };
}
