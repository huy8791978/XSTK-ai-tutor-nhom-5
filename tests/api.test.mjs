import { test } from 'node:test';
import assert from 'node:assert/strict';

// The browser side of /api/ai: a slow upstream must end in a readable error, never an endless spinner.
const store = new Map([['xstk.consent', JSON.stringify({ v: '1.1' })]]);
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k) };
const { ai, AI_TIMEOUT_MS } = await import('../public/js/api.js');

test('ai() gives up after its deadline with a retry message', async () => {
  let signal;
  globalThis.fetch = (url, opts) => { signal = opts.signal; return Promise.reject(new DOMException('timed out', 'TimeoutError')); };
  await assert.rejects(ai('x'), /quá lâu/);
  assert.ok(signal instanceof AbortSignal, 'the request carries a timeout signal');
  assert.ok(AI_TIMEOUT_MS >= 120_000 && AI_TIMEOUT_MS <= 240_000);
});

test('ai() still reports a lost connection as a network error', async () => {
  globalThis.fetch = () => Promise.reject(new TypeError('Failed to fetch'));
  await assert.rejects(ai('x'), /Mất kết nối mạng/);
});

test('every page tells the Worker which visit it is, so classmates on one Wi-Fi are counted apart', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const base of ['../public/js/', '../public/v2/js/']) {
    const { VISIT } = await import(`${base}api.js`);
    assert.match(VISIT, /^[\w-]{8,40}$/);
    for (const f of ['api.js', 'voice.js', 'views/forum.js']) assert.match(await readFile(new URL(base + f, import.meta.url), 'utf8'), /'x-visit': VISIT/, base + f);
    assert.match(await readFile(new URL(`${base}live.js`, import.meta.url), 'utf8'), /visit: VISIT/);
  }
});
