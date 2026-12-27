import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LESSONS, LEVELS, pathOf, nextLesson, scopeOf, validSet } from '../public/js/path.js';
import { TOPICS } from '../public/js/topics.js';
import { stamps, summarize } from '../public/js/stats.js';

const DAY = 86400_000, T = new Date(2026, 11, 1, 9).getTime();
const check = (lesson, score, day = 0) => ({ at: T + day * DAY, feature: 'lesson-check', lesson, topic: 'x', score });
const level = (n, ...sessions) => pathOf(sessions)[n - 1].level;

test('mastery: only lesson checks raise a lesson above «Đã thử»', () => {
  assert.deepEqual(LEVELS, ['Chưa học', 'Đã thử', 'Nắm được', 'Thành thạo', 'Vững']);
  assert.ok(pathOf([]).every((x) => x.level === 0));
  const ten = (topic) => Array.from({ length: 5 }, () => ({ at: T, feature: 'practice-mcq', topic, score: 10 }));
  assert.equal(level(5, ...ten('Ước lượng tham số')), 1);
  assert.equal(level(6, ...ten('Kiểm định giả thuyết')), 1);
  assert.equal(level(7, ...ten('Kiểm định giả thuyết')), 0, 'the shared topic says nothing about lesson 7');
});

test('mastery: up from 8, stay at 5–7,9, one level down below 5', () => {
  assert.equal(level(1, check(1, 8)), 2); assert.equal(level(1, check(1, 7.9)), 1); assert.equal(level(1, check(1, 0)), 1);
  assert.equal(level(1, check(1, 10)), 3, 'all right on the first check: two levels');
  assert.equal(level(1, check(1, 8), check(1, 8)), 3);
  assert.equal(level(1, check(1, 10), check(1, 10)), 3, '«Vững» needs another day');
  assert.equal(level(1, check(1, 10), check(1, 8, 1)), 4);
  assert.equal(level(1, check(1, 10), check(1, 8, 1), check(1, 6, 2)), 4);
  assert.equal(level(1, check(1, 10), check(1, 8, 1), check(1, 4, 2)), 3, 'one level at a time');
  assert.equal(level(1, check(1, 8), check(1, 0, 1), check(1, 0, 2), check(1, 0, 3)), 1, 'never back to «Chưa học»');
  assert.equal(level(2, check(1, 10)), 0);
  assert.equal(level(1, { ...check(1, 10), score: null }), 0, 'an unfinished check does not count');
  assert.equal(level(1, check(1, 8, 1), check(1, 0, 0)), 2, 'read in time order, not in stored order');
});

test('next lesson: the first below «Thành thạo», then the first below «Vững», then none', () => {
  const all = (d) => LESSONS.map((l) => check(l.n, 10, d));
  assert.equal(nextLesson(pathOf([])).n, 1);
  assert.equal(nextLesson(pathOf([check(1, 10), check(3, 10)])).n, 2);
  assert.equal(nextLesson(pathOf(all(0))).n, 1);
  assert.equal(nextLesson(pathOf([...all(0), ...all(1)])), null);
});

test('lessons follow the course outline; topics exist; a check covers the lesson\'s own sections', () => {
  assert.equal(LESSONS.length, 7);
  for (const l of LESSONS) {
    assert.ok(l.topics.every((x) => TOPICS.includes(x)) && TOPICS.includes(l.practice), l.title);
    assert.ok(scopeOf(l.n).length >= 3, `${l.title}: ${scopeOf(l.n)}`);
  }
  assert.ok(scopeOf(7).some((x) => /So sánh 2 tỉ lệ/.test(x)) && !scopeOf(6).some((x) => /So sánh/.test(x)));
  assert.ok(!scopeOf(3).some((x) => /đọc thêm/.test(x)));
});

test('a check needs 5 sound questions; anything less is refused, not graded', () => {
  const q = { prompt: 'a', options: ['1', '2', '3', '4'], answer: 2 };
  assert.equal(validSet({ questions: Array(6).fill(q) }).length, 5);
  for (const bad of [null, {}, { questions: Array(4).fill(q) }, { questions: [...Array(4).fill(q), { ...q, answer: 7 }] }]) assert.equal(validSet(bad), null);
});

test('lesson checks leave the topic stamps of the profile alone', () => {
  assert.equal(stamps(LESSONS.flatMap((l) => [check(l.n, 10), check(l.n, 10)]), TOPICS).mastered, 0);
  assert.equal(summarize([check(1, 10)]).n, 1);
});

test('both sites share one set of rules; old lesson checks survive the 400-session cap', () => {
  const read = (f) => readFileSync(new URL(`../public/${f}`, import.meta.url), 'utf8').replace(/\r/g, '');
  for (const f of ['js/path.js', 'js/views/path.js', 'js/course-map.js']) assert.equal(read(f), read(`v2/${f}`), f);
});

test('profile: the cap drops ordinary sessions first, and the lesson number is stored', async () => {
  const store = {};
  globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  globalThis.dispatchEvent ??= () => true;
  for (const f of ['../public/js/profile.js', '../public/v2/js/profile.js']) {
    for (const k of Object.keys(store)) delete store[k];
    const { addSession, load } = await import(f);
    addSession({ feature: 'lesson-check', topic: 'Bài 1', lesson: 1, score: 10 });
    for (let i = 0; i < 410; i++) addSession({ feature: 'quiz', topic: 'x', score: 5 });
    assert.equal(load().sessions.length, 400); assert.equal(load().sessions[0].lesson, 1);
    assert.ok(!('lesson' in load().sessions[5]) || load().sessions[5].lesson === undefined);
  }
});
