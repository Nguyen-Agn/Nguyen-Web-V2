// Usage: BASE=http://localhost:4350 node scripts/verify-gallery.mjs <outdir>   (preview must be running)
// Moments (arc scroll, trail, lightbox by key + click + swipe), games + tools case galleries, reduced motion, axe.
import { chromium } from 'playwright-core';
import AxeBuilder from '@axe-core/playwright';
const out = process.argv[2] ?? '.', base = process.env.BASE ?? 'http://localhost:4321';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const errors = [];
const open = async (ctx, url) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text())); await p.goto(base + url, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500); return p; };
const axe = async (p, label, scope = '#moments, .gal, dialog') => {
  const r = await new AxeBuilder({ page: p }).include(scope).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  const bad = r.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
  ok(bad.length === 0, `axe ${label}: ${bad.map((v) => v.id + ' x' + v.nodes.length).join(', ') || 'no serious/critical'}`);
  bad.forEach((v) => v.nodes.slice(0, 3).forEach((n) => console.log('   ', v.id, n.target.join(' '), (n.any[0]?.message ?? '').slice(0, 140))));
};
const at = (p, f) => p.evaluate((f) => { const s = document.getElementById('moments'); scrollTo(0, s.offsetTop + (s.offsetHeight - innerHeight) * f); }, f);
const ringA = (p) => p.evaluate(() => document.querySelector('.m-ring').style.transform);
const front = (p) => p.evaluate(() => [...document.querySelectorAll('.m-item')].findIndex((e) => e.hasAttribute('data-front')));
const lbOpen = (p) => p.evaluate(() => !!document.querySelector('dialog.lb[open]'));
const lbSrc = (p) => p.evaluate(() => document.querySelector('dialog.lb img')?.src);

for (const [W, H, tag, touch] of [[1440, 900, 'd', false], [390, 844, 'm', true]]) {
  const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
  const p = await open(ctx, '/');
  ok(await p.evaluate(() => document.querySelectorAll('canvas').length) === 1, `${tag}: still exactly one canvas`);
  ok(await p.evaluate(() => document.querySelectorAll('#moments .m-item').length) === 3, `${tag}: 3 campus photos`);
  ok(await p.evaluate(() => document.getElementById('moments').classList.contains('m-on')), `${tag}: arc mode on`);
  await at(p, 0.1); await p.waitForTimeout(1800);
  const a0 = await ringA(p);
  await p.screenshot({ path: `${out}/moments-${tag}-idle.png` });
  await at(p, 0.55); await p.waitForTimeout(1800);
  const a1 = await ringA(p);
  ok(a0 !== a1, `${tag}: scroll rotates the ring (${a0.match(/rotateY\(([-\d.]+)/)?.[1]} -> ${a1.match(/rotateY\(([-\d.]+)/)?.[1]})`);
  await p.screenshot({ path: `${out}/moments-${tag}-ring.png` });
  const f1 = await front(p);
  ok(f1 > 0 && f1 < 6, `${tag}: front photo index ${f1}`);

  if (!touch) {
    // trail: move over the empty area above the ring
    for (let i = 0; i < 14; i++) { await p.mouse.move(180 + i * 80, 780 - (i % 3) * 30, { steps: 4 }); await p.waitForTimeout(40); }
    const n = await p.evaluate(() => [...document.querySelectorAll('.m-trail div')].filter((e) => +getComputedStyle(e).opacity > 0.05).length);
    ok(n >= 3, `d: pointer leaves a trail (${n} photos visible)`);
    await p.screenshot({ path: `${out}/moments-d-trail.png` });
    // mouse drag rotates and snaps
    const before = await front(p);
    await p.mouse.move(700, 450); await p.mouse.down(); await p.mouse.move(400, 450, { steps: 8 }); await p.mouse.up(); await p.waitForTimeout(1200);
    ok((await front(p)) !== before, 'd: mouse drag changes front photo');
    ok(!(await lbOpen(p)), 'd: drag does not open the lightbox');
    // click front -> lightbox; arrows; Esc; focus returns
    await p.click('.m-item[data-front]'); await p.waitForTimeout(700);
    ok(await lbOpen(p), 'd: click opens the lightbox');
    const s0 = await lbSrc(p); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300);
    ok((await lbSrc(p)) !== s0, 'd: ArrowRight shows next image');
    await p.screenshot({ path: `${out}/moments-d-lightbox.png` });
    for (let i = 0; i < 6; i++) await p.keyboard.press('Tab');
    ok(await p.evaluate(() => !!document.activeElement.closest('dialog.lb')), 'd: focus stays trapped inside the dialog');
    await axe(p, 'd / with lightbox open');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    ok(!(await lbOpen(p)), 'd: Esc closes');
    ok(await p.evaluate(() => document.activeElement?.hasAttribute('data-lb')), 'd: focus returns to the photo');
    await p.keyboard.press('Enter'); await p.waitForTimeout(500);
    ok(await lbOpen(p), 'd: Enter opens the lightbox from the keyboard');
    await p.click('.lb-x'); await p.waitForTimeout(300);
    ok(!(await lbOpen(p)), 'd: close button closes');
  } else {
    const cdp = await ctx.newCDPSession(p);
    const swipe = async (x0, x1, y) => {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y }] });
      for (let i = 1; i <= 8; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + ((x1 - x0) * i) / 8, y }] }); await p.waitForTimeout(16); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    };
    const before = await front(p);
    await swipe(300, 90, 220); await p.waitForTimeout(80);
    const nTrail = await p.evaluate(() => [...document.querySelectorAll('.m-trail div')].filter((e) => +getComputedStyle(e).opacity > 0.05).length);
    ok(nTrail >= 1, `m: touch drag leaves a trail (${nTrail})`);
    await p.screenshot({ path: `${out}/moments-m-trail.png` });
    await p.waitForTimeout(900);
    ok((await front(p)) !== before, 'm: swipe changes front photo');
    await p.touchscreen.tap(W / 2, 480); await p.waitForTimeout(700);
    ok(await lbOpen(p), 'm: tap opens the lightbox');
    await p.screenshot({ path: `${out}/moments-m-lightbox.png` });
    const s0 = await lbSrc(p);
    await swipe(300, 80, 380); await p.waitForTimeout(400);
    ok((await lbSrc(p)) !== s0, 'm: swipe in lightbox changes image');
    await p.click('.lb-x'); await p.waitForTimeout(300);
    ok(!(await lbOpen(p)), 'm: close works');
  }
  await axe(p, `${tag} / home Moments`);
  // Favorites: pinned frames, clip-path wipes, spotlight, lightbox
  ok(await p.evaluate(() => document.getElementById('favorites').classList.contains('f-on') && document.querySelectorAll('#favorites .f-frame').length === 3), `${tag}: favorites frames mode, 3 pictures`);
  const fav = (f) => p.evaluate((f) => { const s = document.getElementById('favorites'); scrollTo(0, s.offsetTop + (s.offsetHeight - innerHeight) * f); }, f);
  const clips = () => p.evaluate(() => [...document.querySelectorAll('#favorites .f-frame')].map((e) => e.style.clipPath));
  await fav(0.02); await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/favorites-${tag}-idle.png` });
  ok((await clips())[1] !== 'none', `${tag}: favorites: frame 2 still hidden at start`);
  await fav(0.3); await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/favorites-${tag}-wipe.png` });
  const c1 = await clips(); ok(/inset/.test(c1[1]) , `${tag}: favorites: frame 2 mid wipe (${c1[1]})`);
  await fav(0.8); await p.waitForTimeout(1200);
  await p.screenshot({ path: `${out}/favorites-${tag}-circle.png` });
  const c2 = await clips(); ok(/circle/.test(c2[2]), `${tag}: favorites: frame 3 circle reveal (${c2[2]})`);
  if (!touch) { await p.mouse.move(W / 2 + 200, H / 2); await p.waitForTimeout(500); ok(await p.evaluate(() => parseFloat(document.querySelector('#favorites .f-stage').style.getPropertyValue('--mx')) > 55), 'd: favorites spotlight follows the pointer'); await p.screenshot({ path: `${out}/favorites-d-spot.png` }); }
  await p.evaluate(() => document.querySelector('#favorites .f-frame[data-front] .lb-t').click()); await p.waitForTimeout(700);
  ok(await lbOpen(p), `${tag}: favorites: click opens the shared lightbox`);
  await axe(p, `${tag} / favorites + lightbox`, '#favorites, dialog');
  await p.keyboard.press('Escape'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => document.querySelectorAll('canvas').length) === 1, `${tag}: still one canvas`);
  await p.close();

  // case studies
  for (const slug of ['fishatch', 'stranectera-2', 'fcard-ide']) {
    const c = await open(ctx, `/projects/${slug}`);
    const game = slug !== 'fcard-ide';
    ok(await c.evaluate(() => getComputedStyle(document.querySelector('.hero-visual')).viewTransitionName === 'project-visual'), `${tag} ${slug}: hero keeps view-transition-name`);
    ok(await c.evaluate(() => document.querySelectorAll('canvas').length) === 1, `${tag} ${slug}: one canvas`);
    const sel = game ? '.px-grid' : '.tw';
    await c.evaluate((s) => { const e = document.querySelector(s); scrollTo(0, e.getBoundingClientRect().top + scrollY - 140); }, sel);
    await c.waitForTimeout(250);
    if (game) await c.screenshot({ path: `${out}/case-${tag}-${slug}-dissolve.png` });
    await c.waitForTimeout(1800);
    if (game) {
      ok(await c.evaluate(() => [...document.querySelectorAll('.px')].every((e) => e.hasAttribute('data-in'))), `${tag} ${slug}: pixel dissolve ran (data-in)`);
      ok(await c.evaluate(() => getComputedStyle(document.querySelector('.px')).maskImage === 'none'), `${tag} ${slug}: mask removed after dissolve`);
      if (!touch) { await c.hover('.px >> nth=1'); await c.waitForTimeout(400); ok(await c.evaluate(() => document.querySelectorAll('.px')[1].style.getPropertyValue('--ry') !== ''), `${tag} ${slug}: hover tilt`); }
    } else if (!touch) {
      const x0 = await c.evaluate(() => getComputedStyle(document.querySelector('.tw-track')).transform);
      ok(await c.evaluate(() => document.querySelector('.tw').classList.contains('tw-on')), `${tag} ${slug}: pinned track on`);
      await c.evaluate(() => scrollBy(0, innerHeight * 0.7)); await c.waitForTimeout(900);
      await c.screenshot({ path: `${out}/case-${tag}-${slug}-a.png` });
      await c.evaluate(() => scrollBy(0, innerHeight * 0.9)); await c.waitForTimeout(900);
      const x1 = await c.evaluate(() => getComputedStyle(document.querySelector('.tw-track')).transform);
      ok(x0 !== x1, `${tag} ${slug}: scroll moves the horizontal track`);
      const par = await c.evaluate(() => [...document.querySelectorAll('.win-body img')].map((i) => getComputedStyle(i).transform));
      ok(new Set(par).size > 1, `${tag} ${slug}: images parallax against frames`);
      ok(await c.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tag} ${slug}: no horizontal page overflow`);
    } else {
      ok(await c.evaluate(() => !document.querySelector('.tw').classList.contains('tw-on')), `${tag} ${slug}: vertical stack on mobile`);
    }
    await c.screenshot({ path: `${out}/case-${tag}-${slug}.png` });
    await c.click(game ? '.px:nth-child(2) .lb-t' : '.win .lb-t >> nth=0', { force: true }).catch(() => c.evaluate((g) => document.querySelector(g + ' [data-lb]').click(), sel));
    await c.waitForTimeout(600);
    ok(await lbOpen(c), `${tag} ${slug}: lightbox opens`);
    await c.keyboard.press('Escape'); await c.waitForTimeout(300);
    ok(!(await lbOpen(c)), `${tag} ${slug}: Esc closes`);
    if (tag === 'd') await axe(c, slug);
    await c.close();
  }
  await ctx.close();
}

// reduced motion: static grid, no pin, no trail, lightbox still works
const rc = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
const r = await open(rc, '/');
ok(await r.evaluate(() => !document.getElementById('moments').classList.contains('m-on')), 'reduced: Moments is a static grid');
await r.evaluate(() => document.getElementById('moments').scrollIntoView()); await r.waitForTimeout(800);
await r.screenshot({ path: `${out}/moments-reduced.png` });
ok(await r.evaluate(() => !document.getElementById('favorites').classList.contains('f-on') && document.querySelectorAll('#favorites .f-frame img').length === 3), 'reduced: Favorites is a static stack');
await r.evaluate(() => document.getElementById('favorites').scrollIntoView()); await r.waitForTimeout(800);
await r.screenshot({ path: `${out}/favorites-reduced.png` });
await r.mouse.move(300, 500, { steps: 5 }); await r.mouse.move(900, 600, { steps: 5 });
ok(await r.evaluate(() => document.querySelectorAll('.m-trail div').length) === 0, 'reduced: no trail');
await r.click('#moments .m-item >> nth=2'); await r.waitForTimeout(500);
ok(await lbOpen(r), 'reduced: lightbox opens'); await r.keyboard.press('Escape');
const rg = await open(rc, '/projects/fishatch');
await rg.evaluate(() => document.querySelector('.px-grid').scrollIntoView()); await rg.waitForTimeout(600);
ok(await rg.evaluate(() => !document.querySelector('.px-grid').classList.contains('js-px')), 'reduced: games gallery shows plain images');
const rt = await open(rc, '/projects/fcard-ide');
ok(await rt.evaluate(() => !document.querySelector('.tw').classList.contains('tw-on')), 'reduced: tools gallery is a plain stack');
await rc.close();

// no-JS: plain images present
const nj = await b.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
const n = await nj.newPage(); await n.goto(base + '/', { waitUntil: 'load' });
ok(await n.evaluate(() => document.querySelectorAll('#moments img').length >= 3 && document.querySelectorAll('#favorites img').length >= 3), 'no-JS: Moments + Favorites images are in the HTML');
await n.goto(base + '/projects/fishatch', { waitUntil: 'load' });
ok(await n.evaluate(() => getComputedStyle(document.querySelector('.px')).opacity === '1' && document.querySelectorAll('.px img').length === 3), 'no-JS: game gallery images visible');
await nj.close();

ok(errors.length === 0, 'no page/console errors ' + errors.slice(0, 3).join(' | '));
await b.close();
process.exit(fail ? 1 : 0);
