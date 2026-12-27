import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { homeState, LESSONS } from '../public/js/path.js';

// What the home page offers first: start lesson 1, go on, review what is due, or play when all is done.
const DAY = 86400_000, now = new Date(2026, 11, 20, 12).getTime();
const check = (lesson, score, at) => ({ lesson, score, at, feature: 'lesson-check', topic: 'x', mistakes: [] });
const slip = (at) => ({ at, score: 4, topic: 'Ước lượng tham số', mistakes: [{ topic: 'Ước lượng tham số', type: 'Lỗi', detail: 'd' }] });

test('new student: lesson 1, nothing due', () => {
  const s = homeState([], {}, now);
  assert.deepEqual([s.kind, s.lesson.n, s.due, s.streak], ['new', 1, 0, 0]);
});

test('studying: the next lesson, the streak, no review before its day', () => {
  const s = homeState([check(1, 10, now - DAY), slip(now)], {}, now);
  assert.deepEqual([s.kind, s.lesson.n, s.due, s.streak], ['learning', 2, 0, 2]);
});

test('a topic due today comes first, and the lesson is still known', () => {
  const s = homeState([slip(now - 2 * DAY)], {}, now);
  assert.deepEqual([s.kind, s.lesson.n, s.due], ['due', 1, 1]);
  assert.equal(homeState([slip(now - 2 * DAY)], { 'Ước lượng tham số': { box: 1, due: now + DAY, last: now } }, now).kind, 'learning');
});

test('all 7 lessons «Vững»: done, no lesson left', () => {
  const all = LESSONS.flatMap((l) => [check(l.n, 10, now - 2 * DAY), check(l.n, 10, now - DAY)]);
  const s = homeState(all, {}, now);
  assert.deepEqual([s.kind, s.lesson], ['done', null]);
});

test('broken data (an edited or damaged import) never stops the home page', () => {
  assert.equal(homeState(undefined, undefined, now).kind, 'new');
  assert.equal(homeState([null, 3, 'x'], null, now).kind, 'new');
  const s = homeState([null, { at: now, mistakes: 'x' }, { at: now, mistakes: [null, { topic: 5 }] }, {}], { x: 1 }, now);
  assert.deepEqual([s.kind, s.lesson.n], ['learning', 1]);
});

test('both sites share the card and offer every feature in the phone menu', () => {
  const read = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8').replace(/\r/g, '');
  for (const f of ['js/today.js', 'js/voicecmd.js']) assert.equal(read(f), read(`v2/${f}`), f);
  for (const f of ['', 'v2/']) {
    const html = read(`${f}index.html`), menu = html.slice(html.indexOf('<div class="menu"'), html.indexOf('data-serial'));
    const routes = [...read(`${f}js/app.js`).match(/const ROUTES = \{([\s\S]*?)\};/)[1].matchAll(/'([a-z-]+)':/g)].map((m) => m[1]);
    for (const r of routes) if (r !== 'trang-chu') assert.ok(menu.includes(`data-route="${r}"`), `${f}: ${r} is not in the menu`);
    assert.equal([...html.matchAll(/data-tab=/g)].length, 4); assert.ok(html.includes('data-more'));
    assert.match(html, /class="btn btn-ghost profile-btn"[^>]*aria-label="Hồ sơ của tôi"/);
  }
});
