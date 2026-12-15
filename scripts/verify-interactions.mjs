// Usage: node scripts/verify-interactions.mjs <outdir> [base]  (preview on :4321). Triggers each milestone interaction and screenshots mid-effect.
// Headless chromium uses software GL: this checks behaviour and looks, not frame rate.
import { chromium } from 'playwright-core';
const out = process.argv[2] ?? '.', base = process.argv[3] ?? (process.env.BASE ?? 'http://localhost:4321');
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [], W = [[1, 1.5], [1, 1.5], [1, 1.5], [1, 0]], total = W.reduce((s, [t, h]) => s + t + h, 0);
const u = (p, k) => p.evaluate((k) => __engine.galaxy().u[k].value, k);
const center = (p, i) => p.evaluate((i) => { const r = document.querySelectorAll('.hit')[i].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width]; }, i);
for (const [w, h, tag, touch] of [[1440, 900, 'desktop', false], [390, 844, 'mobile', true]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch });
  const p = await ctx.newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  await p.goto(base + '/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(3500);
  const { top, height } = await p.evaluate(() => { const r = document.getElementById('journey'); return { top: r.offsetTop, height: r.offsetHeight }; });
  const goto = async (x) => { await p.evaluate((y) => scrollTo(0, y), top + (x / total) * (height - h)); await p.waitForTimeout(1700); };
  const shot = (n) => p.screenshot({ path: `${out}/${tag}-${n}.png` });
  const dwell = (i) => W.slice(0, i).reduce((s, [t, hh]) => s + t + hh, 0) + W[i][0] + W[i][1] / 2;
  const tap = async (x, y) => (touch ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));

  // TRAVEL: nothing may react (pointer on the shape area, programmatic click, drag)
  await goto(0.55);
  const [tx, ty] = await center(p, 0);
  await tap(tx, ty); await p.evaluate(() => document.querySelectorAll('.hit')[0].click());
  await p.mouse.move(tx, ty); await p.mouse.down(); await p.mouse.move(tx + 80, ty); await p.mouse.up();
  console.log(tag, 'TRAVEL leak? burst', await u(p, 'uBurst'), 'wave', await u(p, 'uWave'), 'inert', await p.evaluate(() => [...document.querySelectorAll('.hit')].map((e) => e.inert)));

  // 1: click -> shooting stars
  await goto(dwell(0));
  const [x0, y0] = await center(p, 0);
  await tap(x0, y0);
  for (const ms of [250, 500, 700, 900, 2800]) { await p.waitForTimeout(ms === 250 ? 250 : 250); await shot(`1-burst-${ms}`); if (ms === 900) await p.waitForTimeout(0); }
  console.log(tag, 'burst after click', await u(p, 'uBurst'));
  await p.waitForTimeout(2500);
  // keyboard
  await p.evaluate(() => document.querySelectorAll('.hit')[0].focus());
  await p.keyboard.press('Enter');
  console.log(tag, 'burst after Enter', await u(p, 'uBurst'));
  await p.waitForTimeout(3600);

  // 2: hover / tap -> greetings
  await goto(dwell(1));
  const [x1, y1] = await center(p, 1);
  if (touch) await p.touchscreen.tap(x1, y1); else await p.mouse.move(x1, y1, { steps: 4 });
  await p.waitForTimeout(900); await shot('2-greet-a'); await p.waitForTimeout(1300); await shot('2-greet-b');
  console.log(tag, 'orbit opacity', await p.evaluate(() => document.querySelector('.orbit').style.opacity));
  if (!touch) { await p.mouse.move(5, 5); await p.waitForTimeout(900); console.log(tag, 'orbit after leave', await p.evaluate(() => document.querySelector('.orbit').style.opacity)); }
  else { await p.touchscreen.tap(x1, y1); await p.waitForTimeout(900); }
  await p.evaluate(() => document.querySelectorAll('.hit')[1].focus()); await p.keyboard.press('Enter'); await p.waitForTimeout(900);
  console.log(tag, 'orbit after Enter', await p.evaluate(() => document.querySelector('.orbit').style.opacity));
  await shot('2-greet-kbd');

  // 3: drag -> rotate, release -> wave
  await goto(dwell(2));
  const [x2, y2] = await center(p, 2);
  await shot('3-before');
  if (touch) { // synthetic touch drag through CDP so pointer events carry touch type
    const c = await ctx.newCDPSession(p);
    const pt = (x, y) => [{ x, y, id: 1 }];
    await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pt(x2 - 40, y2) });
    for (let i = 1; i <= 8; i++) await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pt(x2 - 40 + i * 14, y2 + i) });
    await shot('3-drag');
    await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else {
    await p.mouse.move(x2 - 60, y2); await p.mouse.down();
    for (let i = 1; i <= 10; i++) { await p.mouse.move(x2 - 60 + i * 14, y2 + i * 2); await p.waitForTimeout(16); }
    await shot('3-drag');
    await p.mouse.up();
  }
  console.log(tag, 'wave after release', await u(p, 'uWave'));
  for (const n of [1, 2, 3, 4]) { await p.waitForTimeout(500); await shot(`3-wave-${n}`); }
  await p.waitForTimeout(3500);
  await p.evaluate(() => document.querySelectorAll('.hit')[2].focus()); await p.keyboard.press('Space');
  console.log(tag, 'wave after Space', await u(p, 'uWave'));
  await p.waitForTimeout(700); await shot('3-wave-kbd');
  await ctx.close();
}
// reduced motion: glow only
const r = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
const rp = await r.newPage();
rp.on('pageerror', (e) => errors.push(e.message));
await rp.goto(base + '/', { waitUntil: 'networkidle' }); await rp.waitForTimeout(1000);
const j = await rp.evaluate(() => { const e = document.getElementById('journey'); return [e.offsetTop, e.offsetHeight]; });
await rp.evaluate(([t, hh, x]) => scrollTo(0, t + x * (hh - innerHeight)), [...j, 1.75 / total]);
await rp.waitForTimeout(1800);
await rp.evaluate(() => document.querySelectorAll('.hit')[0].click());
await rp.waitForTimeout(450);
console.log('reduced glow', await rp.evaluate(() => __engine.galaxy().u.uGlow.value), 'burst', await rp.evaluate(() => __engine.galaxy().u.uBurst.value));
await rp.screenshot({ path: `${out}/reduced-glow.png` });
console.log('errors', JSON.stringify(errors));
await b.close();
