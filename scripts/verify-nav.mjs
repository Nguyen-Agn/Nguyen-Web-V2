// Usage: node scripts/verify-nav.mjs  (preview must be running on :4321)
import { chromium } from 'playwright-core';
const out = process.argv[2] ?? '.';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
const shoot = async (w, h, tag) => {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  for (const [name, url] of [['home', '/'], ['vi', '/vi/'], ['case', '/projects/visualall']]) {
    await p.goto((process.env.BASE ?? 'http://localhost:4321') + url, { waitUntil: 'networkidle' });
    await p.waitForTimeout(800);
    await p.screenshot({ path: `${out}/${tag}-${name}.png` });
    if (name === 'home') await p.screenshot({ path: `${out}/${tag}-home-full.png`, fullPage: true });
  }
  await p.close();
};
await shoot(1440, 900, 'desktop');
await shoot(390, 844, 'mobile');

// 20 navigation cycles via client-side router
const p = await b.newPage();
p.on('pageerror', (e) => errors.push(e.message));
p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await p.goto((process.env.BASE ?? 'http://localhost:4321') + '/', { waitUntil: 'networkidle' });
await p.evaluate(() => { window.__marker = 1; });
const wait = (path) => p.waitForFunction((x) => location.pathname === x, path);
const canvases = () => p.evaluate(() => document.querySelectorAll('canvas').length);
let bad = 0;
for (let i = 0; i < 20; i++) {
  await p.evaluate(() => document.querySelector('a.stretch[href="/projects/visualall"]').click()); await wait('/projects/visualall'); await p.waitForTimeout(150);
  if ((await canvases()) !== 1) bad++;
  await p.goBack(); await wait('/'); await p.waitForTimeout(150);
  if ((await canvases()) !== 1) bad++;
  await p.click('nav a[hreflang="vi"]'); await wait('/vi/'); await p.waitForTimeout(150);
  if ((await canvases()) !== 1) bad++;
  await p.click('nav a[hreflang="en"]'); await wait('/'); await p.waitForTimeout(150);
}
const info = await p.evaluate(() => ({ marker: window.__marker, mem: window.__engine.renderer.info.memory, canvases: document.querySelectorAll('canvas').length, sameCanvas: document.getElementById('webgl') === document.querySelector('canvas'), ctxLost: window.__engine.renderer.getContext().isContextLost() }));
console.log(JSON.stringify({ badCanvasChecks: bad, info, errors }, null, 1));
await b.close();
process.exit(bad || errors.length ? 1 : 0);
