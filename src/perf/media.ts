import { store } from '../runtime/store';

// Videos carry preload="none" and no autoplay: they only fetch/play while on screen (and never under reduced motion).
let io: IntersectionObserver | undefined;
export function initMedia() {
  document.addEventListener('astro:page-load', () => {
    io?.disconnect();
    io = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target as HTMLVideoElement;
      if (e.isIntersecting && !store.get().reduced) v.play().catch(() => {}); else v.pause();
    }), { rootMargin: '100px' });
    document.querySelectorAll('video').forEach((v) => io!.observe(v));
  });
}
