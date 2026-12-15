import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { store } from './store';

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

export const lenis = new Lenis({ autoRaf: false, syncTouch: false, anchors: false });
lenis.on('scroll', ScrollTrigger.update);
lenis.on('scroll', () => store.set('scrollProgress', lenis.progress));
gsap.ticker.lagSmoothing(0);

type Frame = (dt: number, time: number) => void;
const frames: Frame[] = [];
/** Per-frame callbacks, run after Lenis in registration order. The GSAP ticker is the only rAF. */
export const onFrame = (fn: Frame) => void frames.push(fn);

gsap.ticker.add((t, dtMs) => {
  lenis.raf(t * 1000);
  const dt = Math.min(dtMs / 1000, 1 / 20); // clamp after tab return
  for (const fn of frames) fn(dt, t);
});
