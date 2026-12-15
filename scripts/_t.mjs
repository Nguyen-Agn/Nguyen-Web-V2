import { chromium } from 'playwright-core';
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage(); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>m.type()==='error'&&errs.push(m.text()));
await p.goto('http://localhost:4360/', { waitUntil: 'networkidle' }); await p.waitForTimeout(2000);
await p.evaluate(() => document.querySelector('.stretch').scrollIntoView());
await p.focus('.pcard[data-slug="fishatch"] .stretch'); await p.keyboard.press('Enter'); await p.waitForTimeout(4000);
console.log(p.url(), errs);
