import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { t } from '../public/js/en.js';

// Every Vietnamese string in the adaptive-UI files has an English version, so EN mode is not half Vietnamese.
// Quoted strings, String.raw formulas and templates are all checked; a template is read with each ${…} set to 7.
const ROOT = new URL('../public/js/', import.meta.url);
const FILES = ['views/path.js', 'today.js', 'views/cheatsheet.js', 'hero.js', 'modebar.js', 'vibe.js', 'progress.js', 'stats.js', 'views/home.js', 'views/profile.js', 'views/mistakes.js',
  // not mi.js: its templates are prompt text for the AI; not podcast.js: its scripts are written in both languages
  ...readdirSync(new URL('studio/', ROOT)).filter((f) => f !== 'podcast.js').map((f) => `studio/${f}`)];
const VI = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;
// ${…} parts, nesting included. A part with a condition or a formatter (time, date) cannot be sampled as 7: those
// templates are covered by the examples below.
const parts = (s) => { const out = []; let i = 0; while ((i = s.indexOf('${', i)) >= 0) { let d = 1, j = i + 2; while (j < s.length && d) { if (s[j] === '{') d++; else if (s[j] === '}') d--; j++; } out.push([i, j]); i = j; } return out; };
const sample = (s) => parts(s).reverse().reduce((acc, [a, b]) => acc.slice(0, a) + '7' + acc.slice(b), s);
// Unbalanced braces: the regex cut a template that nests another template, so this is only a piece of it.
const unsampled = (s) => s.split('{').length !== s.split('}').length || parts(s).some(([a, b]) => /[?]|hhmm|padStart/.test(s.slice(a, b)));

test('every Vietnamese string in the v2 mode files translates to English', () => {
  const missing = [];
  for (const f of FILES) {
    const src = readFileSync(new URL(f, ROOT), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const m of src.matchAll(/(String\.raw)?`((?:[^`\\]|\\.)*)`|'((?:[^'\\\n]|\\.)*)'/g)) {
      if (m[2] !== undefined && unsampled(m[2])) continue;
      const s = m[3] !== undefined ? eval(`'${m[3]}'`) : m[1] ? sample(m[2]) : eval('`' + sample(m[2]).replace(/`/g, '\\`') + '`');
      if (!VI.test(s) || /^xstk\./.test(s) || /</.test(s)) continue; // HTML templates: their text nodes are checked in the browser
      if (t(s) === s) missing.push(`${f}: ${s}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('hero texts, menu tool names and page labels translate', () => {
  const missing = [];
  const check = (where, s) => { s = s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim(); if (s && VI.test(s) && !s.includes('${') && t(s) === s) missing.push(`${where}: ${s}`); };
  const hero = readFileSync(new URL('hero.js', ROOT), 'utf8');
  for (const [, s] of hero.matchAll(/>([^<>]+)</g)) check('hero.js', s);
  for (const [, s] of hero.matchAll(/(?:title|aria-label)="([^"]+)"/g)) check('hero.js', s);
  for (const [, s] of readFileSync(new URL('mi.js', ROOT), 'utf8').matchAll(/"([^"\n]+)"/g)) check('mi.js', s);
  const page = readFileSync(new URL('../index.html', ROOT), 'utf8').replace(/<script>[\s\S]*?<\/script>/g, '');
  for (const [, s] of page.matchAll(/(?:title|aria-label|placeholder)="([^"]+)"/g)) check('index.html', s);
  for (const [, s] of page.matchAll(/>([^<>]+)</g)) check('index.html', s);
  assert.deepEqual(missing, []);
});

test('templated messages translate with their values', () => {
  const cases = [
    [' (tắt mic)', ' (muted)'], ['Trí tuệ của bạn: ', 'Your intelligence: '],
    ['Cấp 3/9 · 30 điểm · còn 15 điểm để lớn thêm', 'Level 3/9 · 30 points · 15 more to grow'],
    ['Cấp 9/9 · 320 điểm · cây đã trưởng thành', 'Level 9/9 · 320 points · fully grown'],
    ['Lan · 1 trả lời · 09:05', 'Lan · 1 reply · 09:05'], ['Ẩn danh · 4 trả lời · 21:40', 'Anonymous · 4 replies · 21:40'],
    ['[Thách đấu] Tuần 14/12/2026', '[Challenge] Week of 14/12/2026'],
    ['Bạn (tắt mic)', 'You (muted)'], ['Minh (tắt mic) · không kết nối được (mạng chặn)', 'Minh (muted) · cannot connect (blocked by the network)'],
    ['Minh · không kết nối được (mạng chặn)', 'Minh · cannot connect (blocked by the network)'],
    ['1 ngày', '1 day'], ['5 ngày', '5 days'], ['Còn 1 thẻ', '1 card left'],
    ['Lan đang soạn tin…', 'Lan is typing…'], ['Nhóm Nhị thức', 'Binomial group'], ['Nhóm Poisson', 'Poisson group'],
    ['Bài 3: Một số phân phối thông dụng', 'Lesson 3: Common distributions'], ['1 ngày học liên tiếp', '1 day in a row'],
    ['$E(X)=np=3$, $Var(X)=npq=2{,}1$. Vì $np\\ge 5$ và $nq\\ge 5$, đường cong chuẩn khớp tốt với các cột.',
      '$E(X)=np=3$, $Var(X)=npq=2{,}1$. Since $np\\ge 5$ and $nq\\ge 5$, the normal curve fits the bars well.'],
    ['n ≥ 30: dùng phân phối chuẩn, thay σ bằng s. $\\varepsilon=1{,}96\\cdot\\frac{2{,}4}{\\sqrt{36}}=0{,}784$, khoảng $(11{,}716;\\ 13{,}284)$',
      'n ≥ 30: use the normal distribution, with s for σ. $\\varepsilon=1{,}96\\cdot\\frac{2{,}4}{\\sqrt{36}}=0{,}784$, interval $(11{,}716;\\ 13{,}284)$'],
  ];
  for (const [vi, en] of cases) assert.equal(t(vi), en, vi);
});

test('rhymes keep their line break in English', () => {
  assert.equal(t('Cộng hai biến cố chớ quên,\nTrừ phần giao lại mới nên kết quả.'), "Add the two events, don't forget,\nThen take away the overlap you get.");
});
