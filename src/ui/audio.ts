import { store } from '../runtime/store';

// Sound: ON by default (only an explicit "off" is persisted). It starts on load when the browser allows autoplay; otherwise
// (scroll/wheel is not a user activation) the toggle shows "on" and the main track starts at the FIRST pointerdown/keydown/touchend.
// The mp3 is fetched lazily only once the AudioContext is running.
const FILE = { main: '/audio/berrydeep-fashion-beauty-abstract-649784.mp3', case: '/audio/avelinemusic-ambient-soft-615314.mp3', tape: '/audio/audiocopper-tape-stop-639704.mp3' };
const VOL = 0.3;
let busy = false, ctx: AudioContext | undefined, master: GainNode, on = false, current: 'main' | 'case' | undefined, tape: Promise<AudioBuffer | undefined> | undefined;
const tracks: Partial<Record<'main' | 'case', { el: HTMLAudioElement; g: GainNode }>> = {};
const pref = () => { try { return localStorage.getItem('sound') !== 'off'; } catch { return true; } };
const save = (v: boolean) => { try { localStorage.setItem('sound', v ? 'on' : 'off'); } catch { /* private mode */ } };
const want = () => (document.querySelector('main')?.dataset.page === 'case' ? 'case' : 'main');

function sync() {
  const resume = !on && pref(); // wanted but waiting for the first gesture
  document.querySelectorAll<HTMLButtonElement>('[data-sound-toggle]').forEach((b) => {
    b.setAttribute('aria-pressed', String(on || resume));
    b.toggleAttribute('data-pending', resume);
    b.title = resume ? b.dataset.resume! : '';
  });
}

function fade(k: 'main' | 'case', to: number, sec: number) {
  const g = tracks[k]!.g.gain, t = ctx!.currentTime;
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(to, t + sec);
  if (!to) setTimeout(() => current !== k && tracks[k]!.el.pause(), sec * 1000 + 100);
}

function play(k: 'main' | 'case') { // crossfade from whatever is playing
  if (current === k) return;
  if (current) fade(current, 0, 1.5);
  current = k;
  if (!tracks[k]) {
    const el = new Audio(FILE[k]); el.loop = true;
    const g = ctx!.createGain(); g.gain.value = 0;
    ctx!.createMediaElementSource(el).connect(g).connect(master);
    tracks[k] = { el, g };
  }
  tracks[k]!.el.play().catch(() => {});
  fade(k, VOL, 1.5);
}

async function enable() {
  if (busy) return;
  busy = true;
  try { await start(); } finally { busy = false; }
}

async function start() {
  if (!ctx) { ctx = new AudioContext(); master = ctx.createGain(); master.connect(ctx.destination); }
  await ctx.resume();
  if (ctx.state !== 'running') return; // no user activation (e.g. resume attempt from a key that does not count)
  on = true; save(true); sync();
  play(want());
  tape ??= fetch(FILE.tape).then((r) => r.arrayBuffer()).then((b) => ctx!.decodeAudioData(b)).catch(() => undefined); // 50 KB, only after enabling
}

async function disable() {
  if (!on) { save(false); sync(); return; } // never started: just remember "off"
  on = false; save(false); sync();
  const k = current; current = undefined;
  if (k) fade(k, 0, 0.8);
  const buf = await tape;
  if (!buf) return void ctx!.suspend();
  const s = ctx!.createBufferSource(), g = ctx!.createGain();
  s.buffer = buf; g.gain.value = 0.5; s.connect(g).connect(master); s.start();
  s.onended = () => { if (!on) ctx!.suspend(); };
}

function tone(f: number, at: number, dur: number, gain: number, type: OscillatorType = 'sine') {
  const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + at;
  o.type = type; o.frequency.value = f;
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.05);
}
/** Procedural SFX, very quiet. No-op while sound is off. */
export function sfx(kind: 'hover' | 'chapter' | 'catch') {
  if (!on || !ctx) return;
  if (kind === 'hover') tone(1320, 0, 0.06, 0.008);
  else if (kind === 'chapter') { tone(392, 0, 0.6, 0.02); tone(587, 0.09, 0.7, 0.016); }
  else [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, 0.45, 0.03, 'triangle'));
}

export function initAudio() {
  sync();
  document.addEventListener('astro:page-load', () => { sync(); if (on) play(want()); });
  document.addEventListener('click', (e) => {
    if ((e.target as Element).closest('[data-sound-toggle]')) { pref() ? disable() : enable(); }
  });
  // first user activation starts the remembered/default "on"; listeners stay until it really plays (a refused resume retries)
  const gestures = ['pointerdown', 'pointerup', 'keydown', 'touchend'], ac = new AbortController();
  const first = (e: Event) => {
    if (on || !pref() || (e.target as Element | null)?.closest?.('[data-sound-toggle]')) return;
    if (e.type === 'keydown' && (e as KeyboardEvent).key === 'Escape') return;
    enable().then(() => on && ac.abort());
  };
  gestures.forEach((g) => document.addEventListener(g, first, { signal: ac.signal, passive: true }));
  // autoplay where the browser allows it (Chrome media engagement, Firefox allow-audio); a suspended ctx is reused by the first gesture.
  // State check, not await resume(): without activation resume() can stay pending and keep `busy` stuck.
  if (pref()) { ctx = new AudioContext(); master = ctx.createGain(); master.connect(ctx.destination); if (ctx.state === 'running') enable().then(() => on && ac.abort()); }
  document.addEventListener('visibilitychange', () => { if (on && ctx) document.hidden ? ctx.suspend() : ctx.resume(); });
  let last: Element | null = null, lastT = 0;
  document.addEventListener('pointerover', (e) => {
    const el = (e.target as Element).closest('a, button, .card');
    if (!el) last = null;
    if (!el || el === last || e.pointerType !== 'mouse' || performance.now() - lastT < 80) return;
    last = el; lastT = performance.now(); sfx('hover');
  });
  store.subscribe((s, k) => k === 'chapter' && s.chapter && sfx('chapter'));
}
