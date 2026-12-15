import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { store } from '../runtime/store';
import { map } from '../flight/map';
import { milestones } from '../data/site';
import { mountProjects } from '../projects/stack';
import { mountReveal } from '../ui/reveal';
import { mountSkills } from '../sections/skills';
import { mountHobbies } from '../sections/hobbies';
import { mountContact } from '../sections/contact';
import { mountGallery } from '../gallery';

const years = milestones.map((m) => +m.date.slice(0, 4));
const yearAt = (stop: number, local: number) => {
  const a = years[Math.max(0, stop - 2)], b = years[Math.min(years.length - 1, stop - 1)];
  return stop > years.length ? years.at(-1)! : Math.floor(a + (b - a) * local * local * (3 - 2 * local));
};

// Everything a page creates lives in one gsap.context so before-swap can revert it.
export function mountPage(page: string | undefined) {
  return gsap.context(() => {
    mountReveal();
    mountProjects(); // home: card stack; home + case: Anature typing
    mountGallery(); // home: Moments arc + trail; case: pixel / window galleries
    if (page !== 'home') return;
    gsap.matchMedia().add({ reduce: '(prefers-reduced-motion: reduce)', ok: '(prefers-reduced-motion: no-preference)' }, (c) => {
      const r = !!c.conditions?.reduce || document.documentElement.dataset.motion === 'reduce'; // OS setting or the header toggle
      const undo = [mountSkills(r), mountContact(r), ...(r ? [] : [mountHobbies()])];
      return () => undo.forEach((f) => f());
    });
    const journey = document.getElementById('journey')!;
    const year = journey.querySelector<HTMLElement>('.year')!;
    const items = journey.querySelectorAll<HTMLElement>('.timeline li');
    import('../interactions/milestones').then((m) => m.mountInteractions(journey)); // pulls in three, so it loads after first paint

    // The one progress source: camera, particle morph and this DOM text all read map(p).
    const apply = (p: number) => {
      const f = map(p);
      store.set('flight', f);
      year.textContent = String(f.phase === 'DWELL' ? years[Math.min(f.milestone, years.length - 1)] : yearAt(f.stop, f.local));
      // reveal is triggered by entering DWELL (CSS transition), never scrubbed
      items.forEach((li, i) => li.toggleAttribute('data-active', f.phase === 'DWELL' && f.milestone === i));
    };
    ScrollTrigger.create({ trigger: journey, start: 'top top', end: 'bottom bottom', onUpdate: (s) => apply(s.progress), onRefresh: (s) => apply(s.progress) });

    gsap.utils.toArray<HTMLElement>('[data-chapter]').forEach((el) => {
      ScrollTrigger.create({
        trigger: el, start: 'top 50%', end: 'bottom 50%',
        onToggle: (self) => self.isActive && store.set('chapter', el.dataset.chapter as never),
      });
    });
  });
}
