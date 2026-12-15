import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pixelMasks } from './pixels.ts';

test('levels grow monotonically and are nested', () => {
  const m = pixelMasks(8, 5);
  assert.equal(m.length, 5);
  const cells = m.map((u) => new Set(decodeURIComponent(u).match(/M\d+ \d+/g)));
  for (let i = 1; i < cells.length; i++) {
    assert.ok(cells[i].size >= cells[i - 1].size);
    for (const c of cells[i - 1]) assert.ok(cells[i].has(c));
  }
});
