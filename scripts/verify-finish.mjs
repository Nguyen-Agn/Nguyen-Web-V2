// Usage: BASE=http://localhost:4330 node scripts/verify-finish.mjs <outdir>   (preview must be running)
// P8: preloader (first/repeat visit, LCP not covered), lazy .bin, audio (0 requests before enabling), cursor, cat (keyboard, mouse, touch, EN/VI, persistence), Journey keyboard focus, video under reduced motion.
import { chromium } from 'playwright-core';
const out = process.argv[2] ?? '.', base = process.env.BASE ?? 'http://localhost:4321';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=document-user-activation-required'] });
let fail = 0;
const ok = (c, m) => { console.log(c ? 'PASS' : 'FAIL', m); if (!c) fail++; };
const open = async (opts = {}, url = '/') => {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, ...opts });
  const p = await ctx.newPage(), reqs = [];
  await p.addInitScript(() => { window.__lcp = []; new PerformanceObserver((l) => l.getEntries().forEach((e) => __lcp.push(e.element?.tagName + '.' + e.element?.className))).observe({ type: 'largest-contentful-paint', buffered: true }); });
  p.on('request', (r) => reqs.push(new URL(r.url()).pathname));
  p.on('pageerror', (e) => { console.log('ERR', e.message); fail++; });
  p.on('console', (m) => m.type() === 'error' && !/Failed to load resource/.test(m.text()) && (console.log('CERR', m.text()), fail++));
  await p.goto(base + url, { waitUntil: 'commit' });
  return { ctx, p, reqs };
};
const ready = (p) => p.waitForFunction(() => window.__engine && document.querySelector('#cur i'), null, { timeout: 15000 });

// ---- preloader, first visit
{
  const { ctx, p, reqs } = await open({}, '/');
  await p.waitForSelector('h1');
  const t0 = Date.now();
  await p.waitForTimeout(200);
  const pre = await p.evaluate(() => { const h = document.querySelector('#hero h1').getBoundingClientRect(), r = document.getElementById('pre').getBoundingClientRect(); return { on: document.documentElement.hasAttribute('data-pre'), vis: getComputedStyle(document.getElementById('pre')).display, overlap: !(r.right < h.left || r.left > h.right || r.bottom < h.top || r.top > h.bottom) }; });
  ok(pre.on && pre.vis === 'block', 'first visit: corner loader shown');
  ok(!pre.overlap, 'loader does not overlap the hero h1');
  await p.screenshot({ path: `${out}/finish-preloader.png` });
  await p.waitForFunction(() => !document.documentElement.hasAttribute('data-pre'), null, { timeout: 8000 });
  const dt = Date.now() - t0;
  ok(dt < 3500, `first visit loader done in ${dt} ms (<3.5 s incl. headless software GL)`);
  ok(await p.evaluate(() => sessionStorage.getItem('seen') === '1'), 'sessionStorage seen=1');
  ok(!reqs.some((r) => /star5|star6|at\.bin/.test(r)), 'lazy: star5/at/star6 .bin not fetched on the hero');
  await ready(p);
  const lcp = await p.evaluate(() => __lcp.at(-1));
  ok(lcp && !/^DIV\.|#pre/.test(lcp), 'LCP element is hero text: ' + lcp);
  // scroll towards the Journey: targets get fetched
  await p.evaluate(() => scrollTo(0, innerHeight * 0.8)); await p.waitForTimeout(2500);
  ok(reqs.some((r) => /star5/.test(r)) && reqs.some((r) => /star6/.test(r)) && reqs.some((r) => /at\.bin/.test(r)), 'lazy: targets fetched when Journey is near');
  // repeat visit
  await p.goto(base + '/', { waitUntil: 'commit' });
  const rep = await p.evaluate(() => document.documentElement.hasAttribute('data-pre'));
  ok(!rep, 'repeat visit: no loader');
  const t1 = Date.now();
  await p.waitForFunction(() => window.__engine?.galaxy()?.intro.v === 1, null, { timeout: 8000 });
  console.log('repeat: intro finished', Date.now() - t1, 'ms after commit (includes engine idle start)');
  await ctx.close();
}

// ---- audio: ON by default, starts at the first user activation (lazy fetch), "off" persists
{
  const { ctx, p, reqs } = await open({}, '/');
  await ready(p); await p.waitForTimeout(2500);
  const audio = () => reqs.filter((r) => r.startsWith('/audio/'));
  const pressed = () => p.evaluate(() => document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed'));
  ok(await pressed() === 'true', 'sound toggle shows ON by default');
  ok(audio().length === 0, '0 audio requests before the first user activation');
  await p.mouse.wheel(0, 600); await p.waitForTimeout(1200);
  ok(audio().length === 0, 'scroll/wheel is not an activation: still 0 audio requests');
  await p.mouse.click(700, 500); await p.waitForTimeout(2500);
  ok(audio().some((r) => /berrydeep/.test(r)), 'main track fetched at the first click');
  ok(audio().some((r) => /tape-stop/.test(r)), 'tape-stop fetched after audio starts');
  ok(!audio().some((r) => /aveline/.test(r)), 'case-study track not fetched on home');
  ok(await p.evaluate(() => document.querySelector('[data-sound-toggle]').hasAttribute('data-pending')) === false, 'no pending marker once playing');
  await p.click('[data-sound-toggle]'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => localStorage.getItem('sound') === 'off' && document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed') === 'false'), 'toggle off persists "off"');
  await p.click('[data-sound-toggle]'); await p.waitForTimeout(800);
  await p.evaluate(() => document.querySelector('a[href*="/projects/"]').click());
  await p.waitForURL(/projects\//); await p.waitForTimeout(2500);
  ok(audio().some((r) => /aveline/.test(r)), 'case-study page: ambient track requested (crossfade)');
  ok(await pressed() === 'true', 'sound state survives ClientRouter navigation');
  await ctx.close();
  // remembered "off": toggle off, no audio request even after a click
  const c2 = await open({}, '/');
  await c2.p.evaluate(() => localStorage.setItem('sound', 'off'));
  const reqs2 = []; c2.p.on('request', (r) => reqs2.push(new URL(r.url()).pathname));
  await c2.p.reload({ waitUntil: 'commit' }); await ready(c2.p); await c2.p.waitForTimeout(1500);
  ok(await c2.p.evaluate(() => document.querySelector('[data-sound-toggle]').getAttribute('aria-pressed')) === 'false', 'remembered "off": toggle off');
  await c2.p.mouse.click(700, 500); await c2.p.waitForTimeout(1500);
  ok(!reqs2.some((r) => r.startsWith('/audio/')), 'remembered "off": click does not start audio');
  await c2.ctx.close();
  // default on, started by a key press
  const c3 = await open({}, '/');
  const reqs3 = []; c3.p.on('request', (r) => reqs3.push(new URL(r.url()).pathname));
  await c3.p.reload({ waitUntil: 'commit' }); await ready(c3.p); await c3.p.waitForTimeout(1000);
  await c3.p.keyboard.press('Tab'); await c3.p.waitForTimeout(2000);
  ok(reqs3.some((r) => /berrydeep/.test(r)), 'first key press also starts the main track');
  await c3.ctx.close();
}

// ---- cursor
{
  const { ctx, p } = await open({}, '/');
  await ready(p);
  await p.mouse.move(600, 400); await p.mouse.move(640, 430, { steps: 4 }); await p.waitForTimeout(300);
  const c = await p.evaluate(() => ({ cls: document.documentElement.classList.contains('has-cur'), hid: document.getElementById('cur').hidden, tf: document.querySelector('#cur svg').style.transform, over: document.getElementById('cur').hasAttribute('data-over') }));
  ok(c.cls && !c.hid && /630px, 420px/.test(c.tf), 'fine pointer: star follows the mouse (' + c.tf + ')');
  await p.screenshot({ path: `${out}/finish-cursor.png` });
  const box = await p.locator('nav a').first().boundingBox();
  await p.mouse.move(box.x + 5, box.y + 5); await p.waitForTimeout(100);
  ok(await p.evaluate(() => document.getElementById('cur').hasAttribute('data-over') && getComputedStyle(document.querySelector('nav a')).cursor === 'pointer'), 'over a link: star hides, native pointer cursor');
  await p.click('[data-motion-toggle]'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => !document.documentElement.classList.contains('has-cur') && document.getElementById('cur').hidden), 'reduced motion: cursor off, native cursor back');
  await ctx.close();
  const t = await open({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } }, '/');
  await ready(t.p); await t.p.touchscreen.tap(200, 400); await t.p.waitForTimeout(200);
  ok(await t.p.evaluate(() => !document.documentElement.classList.contains('has-cur')), 'touch: no custom cursor');
  await t.ctx.close();
}

// ---- cat: keyboard catch (EN and VI), persistence across navigation
for (const [url, text] of [['/', 'When in doubt, go to sleep.'], ['/vi/', 'Không biết làm gì thì đi ngủ.']]) {
  const { ctx, p } = await open({}, url);
  await ready(p);
  ok(await p.evaluate(() => document.getElementById('bed').hidden), url + ' cat not asleep initially');
  await p.focus('[data-cat-key]'); await p.screenshot({ path: `${out}/finish-catkey${url === '/' ? '' : '-vi'}.png`, clip: { x: 0, y: 600, width: 1440, height: 300 } });
  await p.keyboard.press('Enter'); await p.waitForTimeout(700);
  const r = await p.evaluate(() => ({ toast: document.querySelector('.toast').textContent, shown: document.querySelector('.toast').classList.contains('show'), ls: localStorage.getItem('cat'), bed: !document.getElementById('bed').hidden }));
  ok(r.shown && r.toast.startsWith(text) && r.ls === 'asleep' && r.bed, `${url} caught by keyboard: toast "${r.toast}", asleep in footer`);
  await p.evaluate(() => scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(600);
  await p.screenshot({ path: `${out}/finish-bed${url === '/' ? '' : '-vi'}.png` });
  await p.evaluate(() => document.querySelector('a[href*="/projects/"]').click()); await p.waitForURL(/projects\//); await p.waitForTimeout(800);
  ok(await p.evaluate(() => !document.getElementById('bed').hidden && document.querySelectorAll('#cat-root').length === 1 && document.querySelectorAll('.cat').length <= 1), 'sleeping cat persists after navigation, no duplicate cat root');
  await p.reload({ waitUntil: 'commit' }); await ready(p); await p.waitForTimeout(500);
  ok(await p.evaluate(() => !document.getElementById('bed').hidden && !document.querySelector('.cat') && document.querySelector('[data-cat-key]').hidden), 'after reload: asleep, nothing wanders, key button gone');
  await ctx.close();
}

// ---- cat: mouse flee + catch; touch delayed flee + tap catch
const catBox = (p) => p.evaluate(() => { const c = document.querySelector('.cat'); if (!c || c.hidden || c.inert) return null; const r = c.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
const waitCat = async (p) => { for (let i = 0; i < 80; i++) { const c = await catBox(p); if (c && c.x > 0 && c.x < 1440 && c.y > 0 && c.y < 900) return c; await p.waitForTimeout(500); } return null; };
{
  const { ctx, p } = await open({}, '/');
  await ready(p);
  let c = await waitCat(p);
  ok(!!c, 'cat peeks from an edge on its own');
  await p.screenshot({ path: `${out}/finish-cat-peek.png` });
  // flee: park the pointer near it, it must slide away
  const edgeIsHoriz = c.y > 800 || c.y < 100;
  await p.mouse.move(edgeIsHoriz ? c.x + 110 : c.x, edgeIsHoriz ? c.y : c.y + 110); await p.mouse.move(edgeIsHoriz ? c.x + 60 : c.x, edgeIsHoriz ? c.y : c.y + 60, { steps: 3 }); await p.waitForTimeout(500);
  const c2 = await catBox(p);
  ok(!c2 || Math.hypot(c2.x - c.x, c2.y - c.y) > 60, 'cat flees from the approaching pointer');
  // catch: teleport onto it and press at once (hard but possible)
  let caught = false;
  for (let i = 0; i < 12 && !caught; i++) {
    const t = await waitCat(p); if (!t) break;
    await p.mouse.move(t.x, t.y); await p.mouse.down(); await p.mouse.up(); await p.waitForTimeout(200);
    caught = await p.evaluate(() => localStorage.getItem('cat') === 'asleep');
  }
  ok(caught, 'cat can be caught with the mouse');
  await p.waitForTimeout(600); await p.screenshot({ path: `${out}/finish-cat-caught.png` });
  await ctx.close();
}
{
  const { ctx, p } = await open({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } }, '/');
  await ready(p);
  const c = await (async () => { for (let i = 0; i < 80; i++) { const x = await p.evaluate(() => { const e = document.querySelector('.cat'); if (!e || e.hidden || e.inert) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }); if (x && x.x > 0 && x.x < 390 && x.y > 0 && x.y < 844) return x; await p.waitForTimeout(500); } })();
  ok(!!c, 'touch: cat peeks');
  await p.touchscreen.tap(Math.min(Math.max(c.x + (c.x < 195 ? 90 : -90) * (c.y > 100 && c.y < 744 ? 1 : 0), 4), 386), Math.min(Math.max(c.y + (c.y < 422 ? 90 : -90) * (c.y > 100 && c.y < 744 ? 0 : 1), 4), 840)); // near the cat, toward the screen centre
  await p.waitForTimeout(120);
  const early = await p.evaluate(() => document.querySelector('.cat').style.transform);
  await p.waitForTimeout(1100);
  const late = await p.evaluate(() => document.querySelector('.cat')?.style.transform);
  ok(late !== early, 'touch: cat runs after a tap near it, with a delay (' + (early === late ? 'no move' : 'moved') + ')');
  let caught = false;
  for (let i = 0; i < 12 && !caught; i++) {
    const t = await p.evaluate(() => { const e = document.querySelector('.cat'); if (!e || e.hidden || e.inert) return null; const r = e.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    if (!t) { await p.waitForTimeout(700); continue; }
    await p.touchscreen.tap(Math.min(Math.max(t.x, 4), 386), Math.min(Math.max(t.y, 4), 840)); await p.waitForTimeout(300);
    caught = await p.evaluate(() => localStorage.getItem('cat') === 'asleep');
  }
  ok(caught, 'touch: tapping the cat catches it');
  await ctx.close();
}

// ---- reduced motion: cat sits (no flee); video does not play
{
  const { ctx, p } = await open({ reducedMotion: 'reduce' }, '/');
  await ready(p);
  const c = await waitCat(p);
  ok(!!c, 'reduced motion: cat appears');
  if (c) {
    await p.mouse.move(c.x, c.y > 800 ? c.y - 80 : c.y + 80); await p.mouse.move(c.x, c.y > 800 ? c.y - 40 : c.y + 40, { steps: 3 }); await p.waitForTimeout(600);
    const c2 = await catBox(p);
    ok(c2 && Math.hypot(c2.x - c.x, c2.y - c.y) < 3, 'reduced motion: cat does not run');
  }
  await p.evaluate(() => document.querySelector('video').scrollIntoView({ block: 'center' })); await p.waitForTimeout(1500);
  ok(await p.evaluate(() => document.querySelector('video').paused), 'reduced motion: video in view stays paused');
  await ctx.close();
  const n = await open({}, '/');
  await ready(n.p);
  await n.p.evaluate(() => document.querySelector('video').scrollIntoView({ block: 'center' })); await n.p.waitForTimeout(2000);
  ok(await n.p.evaluate(() => !document.querySelector('video').paused), 'normal motion: video plays when in view');
  await n.p.click('[data-motion-toggle]'); await n.p.waitForTimeout(300);
  ok(await n.p.evaluate(() => document.querySelector('video').paused), 'toggle reduce motion pauses the video');
  await n.ctx.close();
}

// ---- Journey keyboard: focusing a hit button scrolls to its dwell and activates it
{
  const { ctx, p } = await open({}, '/');
  await ready(p); await p.waitForTimeout(1500);
  for (const i of [0, 1, 2]) {
    await p.focus(`.hit[data-hit="${i}"]`); await p.waitForTimeout(2500);
    const r = await p.evaluate((i) => ({ on: document.querySelector(`.hit[data-hit="${i}"]`).hasAttribute('data-on'), focused: document.activeElement.dataset.hit, stop: __engine && document.querySelectorAll('.timeline li')[i].hasAttribute('data-active') }), i);
    ok(r.on && r.focused === String(i) && r.stop, `keyboard: focusing hit ${i} scrolls to its dwell and activates it`);
  }
  await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => __engine.galaxy().u.uWave.value < 99), 'keyboard: Enter on the 3rd milestone emits the wave');
  await p.screenshot({ path: `${out}/finish-journey-kb.png` });
  await ctx.close();
}
await b.close();
console.log(fail ? `${fail} FAILED` : 'ALL PASS');
process.exit(fail ? 1 : 0);
