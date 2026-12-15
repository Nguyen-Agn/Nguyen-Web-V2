// Real progress for the corner loader (html[data-pre], first visit of the session on a home page): fonts + three.js chunk + logo target.
// It never covers content (corner only), so the hero text stays the LCP. `loaded` resolves when everything is ready (or after 4 s regardless).
const NEED = 3;
const done = new Set<string>();
let finished = false, resolve!: () => void;
export const loaded = new Promise<void>((r) => (resolve = r));
export const repeat = (() => { try { return !!sessionStorage.getItem('seen'); } catch { return false; } })();

function finish() {
  if (finished) return;
  finished = true;
  try { sessionStorage.setItem('seen', '1'); } catch { /* private mode */ }
  setTimeout(() => { document.documentElement.removeAttribute('data-pre'); resolve(); }, document.documentElement.hasAttribute('data-pre') ? 300 : 0);
}
export function task(name: 'fonts' | 'three' | 'logo') {
  done.add(name);
  const pct = Math.round((done.size / NEED) * 100), pre = document.getElementById('pre');
  if (pre) { pre.style.setProperty('--p', pct + '%'); pre.querySelector('b')!.textContent = pct + '%'; }
  if (done.size === NEED) finish();
}
setTimeout(finish, 4000);
