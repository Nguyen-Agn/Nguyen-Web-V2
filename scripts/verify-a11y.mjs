// Usage: node scripts/verify-a11y.mjs <outdir> [baseUrl=http://localhost:4321]  (preview must be running)
// axe (serious/critical), keyboard-only walk, focus after navigation, motion toggle + persistence, reduced-motion shots.
import { chromium } from 'playwright-core';
import AxeBuilder from '@axe-core/playwright';
const out = process.argv[2] ?? '.', base = process.argv[3] ?? (process.env.BASE ?? 'http://localhost:4321');
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const errors = [];
const open = async (ctx, url) => { const p = await ctx.newPage(); p.on('pageerror', (e) => errors.push(e.message)); await p.goto(base + url, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500); return p; };

// 1. axe
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
for (const u of ['/', '/vi/', '/projects/anature', '/vi/projects/visualall', '/does-not-exist']) {
  const p = await open(ctx, u);
  const r = await new AxeBuilder({ page: p }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
  const bad = r.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
  ok(bad.length === 0, `axe ${u}: ${bad.map((v) => v.id + ' x' + v.nodes.length).join(', ') || 'no serious/critical'} (${r.violations.length} total, ${r.incomplete.length} incomplete)`);
  bad.forEach((v) => v.nodes.slice(0, 3).forEach((n) => console.log('   ', v.id, n.target.join(' '), (n.any[0]?.message ?? '').slice(0, 140))));
  await p.close();
}

// 2. keyboard walk on home
const p = await open(ctx, '/');
const seen = [];
for (let i = 0; i < 40; i++) {
  await p.keyboard.press('Tab');
  await p.waitForTimeout(120);
  if (await p.evaluate(() => document.activeElement.classList.contains('hit'))) await p.waitForTimeout(1500); // focus scrolls the Journey to its dwell
  const d = await p.evaluate(() => {
    const e = document.activeElement, r = e.getBoundingClientRect(), cs = getComputedStyle(e), after = getComputedStyle(e, '::after');
    return { t: e.tagName + (e.className ? '.' + String(e.className).split(' ')[0] : ''), txt: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 24), inView: r.bottom > 0 && r.top < innerHeight, ring: (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || (after.outlineStyle !== 'none' && parseFloat(after.outlineWidth) > 0), body: e === document.body };
  });
  seen.push(d);
  if (d.body) break;
}
console.log('   tab order:', seen.map((s) => s.t + ':' + s.txt).join(' > '));
ok(seen[0].txt.startsWith('Skip'), 'first Tab = skip link');
ok(seen.filter((s) => !s.body).every((s) => s.ring), 'every focused element shows a focus ring' + seen.filter((s) => !s.body && !s.ring).map((s) => ' [' + s.t + ' ' + s.txt + ']').join(''));
ok(seen.filter((s) => !s.body).every((s) => s.inView), 'every focused element is in the viewport' + seen.filter((s) => !s.body && !s.inView).map((s) => ' [' + s.t + ' ' + s.txt + ']').join(''));
ok(seen.filter((s) => s.t.includes('stretch')).length >= 5, 'all 5 project cards reachable by Tab');
await p.screenshot({ path: `${out}/kbd-last-focus.png` });

// 3. Enter on a project link -> navigates, focus on h1; then back via keyboard-free history
await p.evaluate(() => document.querySelector('.stretch').scrollIntoView());
await p.focus('.pcard[data-slug="fishatch"] .stretch');
await p.keyboard.press('Enter');
await p.waitForFunction(() => location.pathname === '/projects/fishatch');
await p.waitForTimeout(1500);
const f = await p.evaluate(() => ({ tag: document.activeElement.tagName, txt: document.activeElement.textContent.trim() }));
ok(f.tag === 'H1', `focus after navigation = H1 ("${f.txt}")`);
await p.screenshot({ path: `${out}/case-focus.png` });
await p.goBack(); await p.waitForTimeout(1200);
ok(await p.evaluate(() => document.querySelectorAll('canvas').length) === 1, 'still one canvas after back');
await p.close();

// 4. motion toggle: persists, remounts layout, lenis native
const q = await open(ctx, '/');
await q.click('[data-motion-toggle]');
await q.waitForTimeout(600);
let s = await q.evaluate(() => ({ ds: document.documentElement.dataset.motion, ls: localStorage.getItem('motion'), pressed: document.querySelector('[data-motion-toggle]').getAttribute('aria-pressed'), stack: getComputedStyle(document.querySelector('.stage')).position, reduced: window.__engine && 1 }));
ok(s.ds === 'reduce' && s.ls === 'reduce' && s.pressed === 'true', 'toggle sets data-motion, localStorage, aria-pressed');
ok(s.stack !== 'sticky', 'projects falls back to vertical list when toggled');
await q.goto(base + '/vi/', { waitUntil: 'networkidle' }); await q.waitForTimeout(1200);
s = await q.evaluate(() => ({ ds: document.documentElement.dataset.motion, pressed: document.querySelector('[data-motion-toggle]').getAttribute('aria-pressed') }));
ok(s.ds === 'reduce' && s.pressed === 'true', 'preference survives full load of /vi/');
await q.click('.top nav a[href$="/vi/projects/"], .top nav a[href*="projects"]').catch(() => {});
await q.waitForTimeout(800);
await q.goto(base + '/projects/anature', { waitUntil: 'networkidle' });
await q.click('.brand'); await q.waitForFunction(() => location.pathname === '/'); await q.waitForTimeout(800);
ok(await q.evaluate(() => document.documentElement.dataset.motion === 'reduce'), 'preference survives client-side navigation (ClientRouter swap)');
await q.click('[data-motion-toggle]'); await q.waitForTimeout(500);
ok(await q.evaluate(() => !document.documentElement.dataset.motion && localStorage.getItem('motion') === null), 'toggle off clears preference');
await q.close();

// 5. reduced-motion (OS) screenshots + toggled shots
for (const [w, h, tag] of [[1440, 900, 'd'], [390, 844, 'm']]) {
  const rc = await b.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce', hasTouch: w < 500 });
  const r = await open(rc, '/');
  await r.waitForTimeout(1500);
  await r.screenshot({ path: `${out}/rm-${tag}-hero.png` });
  for (const id of ['journey', 'projects']) { await r.evaluate((id) => scrollTo(0, document.getElementById(id).offsetTop + innerHeight * 1.3), id); await r.waitForTimeout(1500); await r.screenshot({ path: `${out}/rm-${tag}-${id}.png` }); }
  await r.evaluate(() => scrollTo(0, document.body.scrollHeight)); await r.waitForTimeout(1200); await r.screenshot({ path: `${out}/rm-${tag}-footer.png` });
  ok(await r.evaluate(() => document.querySelector('.stage') && getComputedStyle(document.querySelector('.stage')).position !== 'sticky'), `OS reduce ${tag}: projects is a plain list`);
  await rc.close();
}
ok(errors.length === 0, 'no page errors ' + errors.slice(0, 3).join(' | '));
await b.close();
process.exit(fail ? 1 : 0);
