// Usage: node scripts/verify-perf.mjs [cpuRate=6] [seconds=45]  (preview on :4321)
// Throttles the CPU via CDP and logs quality tier/level/DPR/N and rendered frames/s over time.
import { chromium } from 'playwright-core';
const rate = +(process.argv[2] ?? 6), secs = +(process.argv[3] ?? 45);
const b = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });
const errors = []; p.on('pageerror', (e) => errors.push(e.message));
const cdp = await p.context().newCDPSession(p);
await cdp.send('Emulation.setCPUThrottlingRate', { rate });
await p.goto((process.env.BASE ?? 'http://localhost:4321') + '/?tier=3', { waitUntil: 'load' });
await p.waitForFunction(() => window.__engine?.galaxy());
let last = 0;
for (let s = 1; s <= secs; s++) {
  for (let i = 0; i < 5; i++) { await p.mouse.move(300 + i * 50 + s, 300); await p.mouse.wheel(0, s % 8 < 4 ? 30 : -30); await p.waitForTimeout(200); } // keep the scene "active" so the monitor samples
  const r = await p.evaluate(() => { const e = __engine; return { q: e.quality(), frame: e.renderer.info.render.frame, log: e.perfLog.length }; });
  console.log(`t=${s}s cpu=${rate}x tier=${r.q.tier} level=${r.q.level} dpr=${r.q.dpr} n=${r.q.n} renderedFrames/s=${r.frame - last} changes=${r.log}`);
  last = r.frame;
}
console.log('perfLog', JSON.stringify(await p.evaluate(() => __engine.perfLog)));
console.log('errors', errors.length ? errors : 'none');
await b.close();
