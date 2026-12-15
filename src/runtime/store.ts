import type { Chapter } from '../data/site';
import { map, type Sample } from '../flight/map';

export interface State {
  chapter: Chapter | null;
  scrollProgress: number;
  flight: Sample;  // single source of truth for camera, morph and DOM text (set from the Journey ScrollTrigger)
  reduced: boolean; // prefers-reduced-motion
  contact: number; // 0..1 scroll progress into the Contact section (black hole pull)
  paused: boolean; // tab hidden or WebGL context lost
}

const state: State = { chapter: null, scrollProgress: 0, flight: map(0), reduced: false, contact: 0, paused: false };
const subs = new Set<(s: State, key: keyof State) => void>();

export const store = {
  get: () => state,
  set<K extends keyof State>(key: K, value: State[K]) {
    if (state[key] === value) return;
    state[key] = value;
    subs.forEach((fn) => fn(state, key));
  },
  subscribe(fn: (s: State, key: keyof State) => void) {
    subs.add(fn);
    return () => subs.delete(fn);
  },
};
