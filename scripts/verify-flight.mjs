// Usage: node scripts/verify-flight.mjs <outdir>  (preview on :4321). Screenshots each stop + frame-time stats.
// Headless chromium uses software GL (SwiftShader): frame times are NOT representative of real GPUs.
import { chromium } from 'playwright-core';
const out = process.argv[2] ?? '.';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const W = [[1, 1.5], [1, 1.5], [1, 1.5], [1, 0]]; // keep in sync with WEIGHTS
const total = W.reduce((s, [t, h]) => s + t + h, 0);
for (const [w, h, tag] of [[1440, 900, 'desktop'], [390, 844, 'mobile']]) {
  const p = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await p.goto((process.env.BASE ?? 'http://localhost:4321') + '/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(600);
  await p.screenshot({ path: `${out}/${tag}-0-intro.png` });
  await p.waitForTimeout(3000);
  await p.screenshot({ path: `${out}/${tag}-1-hero.png` });
  const { top, height } = await p.evaluate(() => { const r = document.getElementById('journey'); return { top: r.offsetTop, height: r.offsetHeight }; });
  const at = (x) => top + (x / total) * (height - h);
  const shots = []; let x = 0;
  W.forEach(([t, hold], i) => { shots.push([`m${i + 1}-travel`, x + t * 0.55]); x += t; if (hold) { shots.push([`m${i + 1}-dwell`, x + hold / 2]); x += hold; } });
  shots.push(['end', total]);
  await p.evaluate(() => { window.__dt = []; let l = performance.now(); const f = (n) => { window.__dt.push(n - l); l = n; requestAnimationFrame(f); }; requestAnimationFrame(f); });
  for (const [name, v] of shots) {
    await p.evaluate((y) => window.scrollTo(0, y), at(v));
    await p.waitForTimeout(1600);
    await p.screenshot({ path: `${out}/${tag}-2-${name}.png` });
    console.log(tag, name, JSON.stringify(await p.evaluate(() => ({ year: document.querySelector('.year').textContent, active: [...document.querySelectorAll('.timeline li')].findIndex((l) => l.hasAttribute('data-active')), accent: getComputedStyle(document.documentElement).getPropertyValue('--accent') }))));
  }
  for (const id of ['projects', 'skills', 'contact']) {
    await p.evaluate((i) => document.getElementById(i).scrollIntoView(), id);
    await p.waitForTimeout(1200);
    await p.screenshot({ path: `${out}/${tag}-3-${id}.png` });
  }
  const dt = (await p.evaluate(() => window.__dt)).slice(5).sort((a, c) => a - c);
  console.log(tag, 'frames', dt.length, 'median ms', dt[dt.length >> 1]?.toFixed(1), 'p95', dt[Math.floor(dt.length * 0.95)]?.toFixed(1), 'max', dt.at(-1)?.toFixed(1));
  await p.close();
}
// reduced motion: no flight, crossfade
const r = await b.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
r.on('pageerror', (e) => errors.push(e.message));
await r.goto((process.env.BASE ?? 'http://localhost:4321') + '/', { waitUntil: 'networkidle' });
await r.waitForTimeout(800);
await r.evaluate(() => window.scrollTo(0, document.getElementById('journey').offsetTop + 0.3 * (document.getElementById('journey').offsetHeight - innerHeight)));
await r.waitForTimeout(1200);
await r.screenshot({ path: `${out}/reduced-dwell.png` });
console.log('errors', JSON.stringify(errors));
await b.close();
