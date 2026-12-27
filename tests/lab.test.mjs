import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ROWS, BALLS, binomial, drawDigits, piles, worstGap } from '../lab/chance.js';
import { sourceHash } from '../lab/build.mjs';

const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');

test('the committed 3D bundle is built from the current sources (npm run build:lab)', () => {
  assert.equal(read('public/lab/source.txt').trim(), sourceHash());
});

test('draws are digits 0–9, evenly likely', () => {
  let i = 0;
  assert.deepEqual(drawDigits(10, () => i++ / 10), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.equal(drawDigits(1, () => 0.999999)[0], 9);
  assert.equal(worstGap(new Array(10).fill(7)), 0);
  assert.equal(worstGap(new Array(10).fill(0)), 0);
  assert.ok(Math.abs(worstGap([1, 0, 0, 0, 0, 0, 0, 0, 0, 0]) - 0.9) < 1e-12);
});

test('Galton board: B(10, p) and one path per ball', () => {
  assert.ok(Math.abs(binomial(5, 0.5) - 252 / 1024) < 1e-12);
  assert.ok(Math.abs(Array.from({ length: ROWS + 1 }, (_, k) => binomial(k, 0.3)).reduce((a, x) => a + x) - 1) < 1e-12);
  assert.ok(piles(0.5, () => 0.4).every((q) => q.at[ROWS] === ROWS), 'below p: right at every row');
  const balls = piles(0.5);
  assert.equal(balls.length, BALLS);
  assert.ok(balls.every((q) => q.at.every((x, i) => !i || [0, 1].includes(x - q.at[i - 1]))));
  assert.equal(new Set(balls.map((q) => `${q.at[ROWS]}/${q.slot}`)).size, BALLS, 'no two balls share a place in a pile');
});

test('every text of the lab has an English version on both sites', async () => {
  const texts = [...read('lab/lab.jsx').matchAll(/>([^<>{}=]*[à-ỹđ][^<>{}=]*)</gi)].map((m) => m[1].trim());
  assert.ok(texts.length > 12);
  for (const f of ['../public/js/i18n.js', '../public/v2/js/i18n.js']) {
    const { t } = await import(f);
    assert.deepEqual(texts.filter((s) => t(s) === s), [], f);
  }
});
