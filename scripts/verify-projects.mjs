// Usage: node scripts/verify-projects.mjs <outdir> [baseUrl]  (preview must be running)
import { chromium } from 'playwright-core';
const out = process.argv[2] ?? '.';
const base = process.argv[3] ?? (process.env.BASE ?? 'http://localhost:4321');
const slugs = ['anature', 'fcard-ide', 'visualall', 'fishatch', 'stranectera-2'];
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [], fails = [];
const check = (ok, msg) => { if (!ok) fails.push(msg); };
const newPage = async (w, h, opts = {}) => {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, ...opts })).newPage();
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  return p;
};
const projTop = (p) => p.evaluate(() => { const s = document.getElementById('projects'); return { top: s.getBoundingClientRect().top + scrollY, h: s.offsetHeight, y: scrollY }; });

for (const [w, h, tag] of [[1440, 900, 'desktop'], [390, 844, 'mobile']]) {
  const p = await newPage(w, h);
  await p.goto(base + '/', { waitUntil: 'networkidle' });
  await p.waitForTimeout(500);
  // one screenshot per panel (settled), plus one mid-transition of panel 2
  const panelTop = (i) => p.evaluate((i) => document.querySelectorAll('.pcard')[i].getBoundingClientRect().top + scrollY, i);
  const hs = await p.evaluate(() => [...document.querySelectorAll('.panel')].map((e) => e.offsetHeight));
  if (w > 767) hs.forEach((x, i) => check(x >= h * 0.95 && x <= h * 1.6, `${tag} panel ${i} height ${x} ~ viewport ${h}`));
  else hs.forEach((x, i) => check(x >= 480, `${tag} panel ${i} tall enough (${x})`));
  for (let i = 0; i < slugs.length; i++) {
    await p.evaluate((y) => window.scrollTo(0, y), await panelTop(i));
    if (i === 1) { await p.waitForTimeout(350); await p.screenshot({ path: `${out}/${tag}-proj-${i}-mid.png` }); }
    await p.waitForTimeout(1800);
    await p.screenshot({ path: `${out}/${tag}-proj-${i}.png` });
    if (w <= 767) { await p.evaluate((y) => window.scrollTo(0, y + 420), await panelTop(i)); await p.waitForTimeout(900); await p.screenshot({ path: `${out}/${tag}-proj-${i}-b.png` }); }
    check(await p.evaluate((i) => { const c = document.querySelectorAll('.pcard')[i]; return [...c.querySelectorAll('.visual,.body,h3 a,.cta,.ext')].every((e) => +getComputedStyle(e).opacity > 0.98); }, i), `${tag} panel ${i} fully visible after entrance`);
    if (w > 767) check(await p.evaluate(() => getComputedStyle(document.querySelector('.rail')).opacity === '1' && document.querySelectorAll('.rail li').length === 5), `${tag} rail visible`);
  }
  check(await p.evaluate(() => [...document.querySelectorAll('.pcard h3 a')].every((a) => a.getAttribute('aria-label') ? true : a.textContent.trim().length > 0)), `${tag} titles named`);
  check(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${tag} no horizontal overflow`);
  // open each case study, EN and VI, then back
  for (const lang of ['', '/vi']) for (const s of slugs) {
    await p.goto(base + (lang || '') + '/', { waitUntil: 'networkidle' });
    await p.waitForTimeout(300);
    await p.evaluate((i) => window.scrollTo(0, document.querySelectorAll('.pcard')[i].getBoundingClientRect().top + scrollY), slugs.indexOf(s));
    await p.waitForTimeout(700);
    const y0 = await p.evaluate(() => scrollY);
    const t = Date.now();
    await p.evaluate((x) => { const a = document.querySelector(`a.stretch[href$="/projects/${x}"]`); a.click(); }, s);
    await p.waitForFunction((x) => location.pathname.endsWith('/projects/' + x), s);
    await p.waitForSelector('.hero-visual');
    const ms = Date.now() - t;
    await p.waitForTimeout(900);
    if (lang === '' && tag === 'desktop') await p.screenshot({ path: `${out}/${tag}-case-${s}.png`, fullPage: true });
    if (lang === '/vi' && tag === 'desktop' && s === 'anature') await p.screenshot({ path: `${out}/${tag}-case-vi-${s}.png` });
    check(await p.evaluate(() => document.querySelectorAll('canvas').length === 1), `${tag} ${lang}${s}: canvas count`);
    check(await p.evaluate(() => document.querySelectorAll('.case .story p').length === 3), `${tag} ${lang}${s}: story`);
    await p.goBack();
    await p.waitForFunction(() => !location.pathname.includes('/projects/'));
    await p.waitForTimeout(900);
    const y1 = await p.evaluate(() => scrollY), r = await projTop(p);
    check(Math.abs(y1 - y0) < (w > 767 ? 4 : 100) && // mobile: lazy images reflow a little; still must be in the same panel
      await p.evaluate(([i, y]) => { const r = document.querySelectorAll('.pcard')[i].getBoundingClientRect(); return y + innerHeight / 2 > r.top + scrollY && y < r.bottom + scrollY; }, [slugs.indexOf(s), y1]) && y1 >= r.top - 4 && y1 <= r.top + r.h, `${tag} ${lang}${s}: back scroll ${y0} -> ${y1} (projects ${r.top}..${r.top + r.h})`);
    console.log(tag, lang || '/en', s, 'nav-to-hero ms', ms, 'back y', y0, '->', y1);
  }
  await p.context().close();
}

// JS disabled: all 5 cases reachable & readable
const n = await newPage(1440, 900, { javaScriptEnabled: false });
await n.goto(base + '/', { waitUntil: 'load' });
await n.screenshot({ path: `${out}/nojs-home-top.png` });
await n.evaluate(() => document.getElementById('projects').scrollIntoView());
await n.screenshot({ path: `${out}/nojs-projects.png` });
const hrefs = await n.$$eval('.pcard a.stretch', (a) => a.map((x) => x.getAttribute('href')));
for (const s of slugs) {
  check(hrefs.includes('/projects/' + s), 'nojs card link ' + s);
  await n.goto(base + '/projects/' + s, { waitUntil: 'load' });
  check((await n.locator('.case h1').innerText()).length > 0 && (await n.locator('.story p').count()) === 3, 'nojs case ' + s);
  check((await n.locator('a[rel=next]').count()) === 1, 'nojs next ' + s);
}
await n.screenshot({ path: `${out}/nojs-case.png` });

console.log(JSON.stringify({ fails, errors }, null, 1));
await b.close();
process.exit(fails.length || errors.length ? 1 : 0);
