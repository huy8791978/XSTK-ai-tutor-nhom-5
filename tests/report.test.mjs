import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathOf } from '../public/v2/js/path.js';

// «Câu này sai»: what is copied must be enough to work the question again, and a reported question never costs a level.
const q = { topic: 'Ước lượng tham số', prompt: 'Cho $n=36$, tính $\\varepsilon$.', options: ['A. $1{,}96$', '$2{,}58$', '3', '4'], answer: '1', solution: 'Vì $z=1{,}96$.' };

test('the copied text holds the question, every option, the marked answer, the pick and the solution', async () => {
  const { reportText } = await import('../public/v2/js/report.js');
  const s = reportText(q, 0);
  for (const part of [q.topic, q.prompt, 'A. $1{,}96$', 'B. $2{,}58$', 'C. 3', 'D. 4', 'Đáp án của AI: B', 'Tôi chọn: A', q.solution]) assert.ok(s.includes(part), part);
  assert.ok(!s.includes('A. A.'));
  const essay = reportText({ prompt: 'Đề', solution: 'Giải' });
  assert.ok(essay.includes('Đề') && essay.includes('Giải') && !/undefined|null|NaN|Đáp án của AI|Tôi chọn/.test(essay));
  assert.ok(reportText({ prompt: 'Đề', options: ['1', '2'], answer: 0, explain: 'Vì' }, null).includes('Vì'));
});

test('a reported question: the check no longer lowers the level, a pass still raises it', () => {
  const at = Date.UTC(2026, 11, 1), c = (score, i, x) => ({ lesson: 1, score, at: at + i, mistakes: [], ...x });
  assert.equal(pathOf([c(10, 0), c(2, 1)])[0].level, 2);
  assert.equal(pathOf([c(10, 0), c(2, 1, { reported: true })])[0].level, 3);
  assert.equal(pathOf([c(8, 0), c(8, 1, { reported: true })])[0].level, 3);
});

test('reporting marks the saved session and takes that mistake out of the profile, once', async () => {
  const store = {};
  globalThis.localStorage = { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = v; } };
  globalThis.dispatchEvent ??= () => true;
  const { addSession, reportMistake, load } = await import('../public/v2/js/profile.js');
  const m = (detail) => ({ topic: 'x', type: 'y', detail });
  const id = addSession({ feature: 'lesson-check', lesson: 1, topic: 'x', score: 6, mistakes: [m('a'), m('b')] });
  reportMistake(id, 'a'); reportMistake('không có', 'b');
  const s = load().sessions.at(-1);
  assert.equal(s.reported, true); assert.deepEqual(s.mistakes.map((x) => x.detail), ['b']);
  assert.equal(JSON.parse(store['xstk.profile.v1']).sessions.at(-1).reported, true);
});

test('the button and its messages have an English version (the copied text stays Vietnamese: it is for the group)', async () => {
  const { t } = await import('../public/v2/js/en.js');
  const src = readFileSync(new URL('../public/v2/js/report.js', import.meta.url), 'utf8').split('export function reportButton')[1];
  const ui = [...src.matchAll(/'([^'\n]*[À-ỹ][^'\n]*)'/g)].map((m) => m[1]);
  assert.ok(ui.length >= 3);
  assert.deepEqual(ui.filter((s) => t(s) === s), []);
});
