import type { Engine } from '../webgl/engine';
import { initLifecycle } from './lifecycle';
import { initMedia } from '../perf/media';
import { task } from './preload';

declare global { interface Window { __engine?: Engine } }

// Bundled module scripts run once, but guard anyway: a second engine would leak a WebGL context.
if (!window.__engine) {
  initLifecycle();
  initMedia();
  document.fonts.ready.then(() => task('fonts'));
  // three.js (the bulk of the JS) loads after first paint: on `load`, then when idle (setTimeout where rIC is missing, i.e. Safari).
  const start = () => {
    import('../webgl/engine').then((m) => { task('three'); window.__engine ??= m.createEngine(document.getElementById('webgl') as HTMLCanvasElement); });
    import('../ui/extras').then((m) => m.initExtras()); // cursor, black cat, sound: none of it is needed for first paint
  };
  const idle = () => ('requestIdleCallback' in window ? requestIdleCallback(start, { timeout: 2000 }) : setTimeout(start, 200));
  if (document.readyState === 'complete') idle(); else addEventListener('load', idle, { once: true });
}
