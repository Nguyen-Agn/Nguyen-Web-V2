import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// Pinned "frames on a wall": scrolling wipes each picture over the last (frame 2 sweeps in from the left, frame 3 opens as a
// circle from the centre), the picture drifts for parallax and a pointer-follow spotlight lights the active frame.
// clip-path/transform/opacity only, driven by ScrollTrigger + the shared gsap ticker.
export function mountFavorites() {
  const sec = document.getElementById('favorites');
  if (!sec) return;
  gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
    if (document.documentElement.dataset.motion === 'reduce') return;
    return run(sec);
  });
}

function run(sec: HTMLElement) {
  const stage = sec.querySelector<HTMLElement>('.f-stage')!;
  const frames = [...sec.querySelectorAll<HTMLElement>('.f-frame')];
  const imgs = frames.map((f) => f.querySelector<HTMLElement>('img')!);
  const n = frames.length, ac = new AbortController(), on = { signal: ac.signal };
  let p = 0, inView = false, shown = '', mx = 0.5, my = 0.5, sx = 0.5, sy = 0.5;
  sec.classList.add('f-on');

  const st = ScrollTrigger.create({
    trigger: sec, start: 'top top', end: 'bottom bottom',
    onUpdate: (s) => { p = s.progress; }, onRefresh: (s) => { p = s.progress; },
  });
  const io = new IntersectionObserver(([e]) => { inView = e.isIntersecting; });
  io.observe(stage);

  const tick = () => {
    if (!inView) return;
    sx += (mx - sx) * 0.12; sy += (my - sy) * 0.12;
    const t = clamp((p - 0.04) / 0.92) * (n - 1); // 0..n-1: which frame is on top, fractionally
    const key = `${t.toFixed(3)}|${sx.toFixed(3)}|${sy.toFixed(3)}`;
    if (key === shown) return;
    shown = key;
    frames.forEach((f, i) => {
      const r = i === 0 ? 1 : clamp(t - (i - 1)); // reveal 0..1
      const e = 1 - (1 - r) ** 3;
      f.style.clipPath = i === 0 || r >= 1 ? 'none' : i === 1 ? `inset(0 ${(1 - e) * 100}% 0 0)` : `circle(${e * 78}% at 50% 50%)`;
      f.style.zIndex = String(i);
      const under = clamp(t - i); // how far a later frame has covered this one
      f.style.opacity = String(1 - under * 0.6);
      f.toggleAttribute('data-front', Math.abs(t - i) < 0.5);
      const drift = (t - i) * -3 + (sx - 0.5) * -2; // percent
      imgs[i].style.transform = `translate3d(${drift}%, ${(sy - 0.5) * -2}%, 0) scale(${1.12 - r * 0.04})`;
    });
    stage.style.setProperty('--mx', `${sx * 100}%`);
    stage.style.setProperty('--my', `${sy * 100}%`);
  };
  gsap.ticker.add(tick);

  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    const r = frames[0].getBoundingClientRect();
    mx = clamp((e.clientX - r.left) / r.width); my = clamp((e.clientY - r.top) / r.height);
  }, on);
  // keyboard: focusing a frame that is not on top scrolls to the point where it is
  frames.forEach((f, i) => f.addEventListener('focusin', () => {
    const y = st.start + ((i / (n - 1)) * 0.92 + 0.04) * (st.end - st.start);
    if (Math.abs(scrollY - y) > 40) scrollTo(0, y);
  }, on));

  return () => {
    ac.abort(); io.disconnect(); st.kill(); gsap.ticker.remove(tick);
    sec.classList.remove('f-on');
    stage.style.removeProperty('--mx'); stage.style.removeProperty('--my');
    frames.forEach((f, i) => { f.removeAttribute('style'); f.removeAttribute('data-front'); imgs[i].style.transform = ''; });
  };
}
