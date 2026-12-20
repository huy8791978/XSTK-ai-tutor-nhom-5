import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { t } from '../public/v2/js/i18n.js';

// Every Vietnamese string in the /v2/ adaptive-UI files has an English version, so EN mode is not half Vietnamese.
const ROOT = new URL('../public/v2/js/', import.meta.url);
const FILES = ['mi.js', 'hero.js', 'modebar.js', 'vibe.js', 'progress.js', 'stats.js', 'views/home.js', 'views/profile.js', 'views/mistakes.js',
  ...readdirSync(new URL('studio/', ROOT)).map((f) => `studio/${f}`)];
const VI = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/i;
const SKIP = (s) => !VI.test(s) || s.includes('${') || s.includes('\\') || /^xstk\./.test(s);

test('every Vietnamese string in the v2 mode files translates to English', () => {
  const missing = [];
  for (const f of FILES) {
    const src = readFileSync(new URL(f, ROOT), 'utf8').replace(/^\s*\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
    for (const [, s] of src.matchAll(/'((?:[^'\\\n]|\\.)*)'/g)) if (!SKIP(s) && t(s) === s) missing.push(`${f}: ${s}`);
  }
  assert.deepEqual(missing, []);
});

test('padded fragments keep their spaces in English', () => {
  assert.equal(t(' (tắt mic)'), ' (muted)');
  assert.equal(t('Trí tuệ của bạn: '), 'Your intelligence: ');
});
