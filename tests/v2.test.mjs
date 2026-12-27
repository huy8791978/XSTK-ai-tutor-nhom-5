// The site (Adaptive UI, public/): the offline shell, module syntax, and the logic of the 8 modes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = new URL('../public/', import.meta.url);
const dir = fileURLToPath(root);
const modules = () => ['js/', 'js/views/', 'js/studio/'].flatMap((d) => readdirSync(new URL(d, root)).filter((f) => f.endsWith('.js')).map((f) => `${d}${f}`));

test('the offline shell lists every module and stylesheet, and only files that exist', () => {
  const list = JSON.parse(readFileSync(new URL('sw.js', root), 'utf8').match(/const SHELL = (\[[\s\S]*?\]);/)[1]);
  for (const f of [...modules(), 'index.html', 'css/app.css', 'css/modes.css', 'manifest.webmanifest']) assert.ok(list.includes(f), `sw.js SHELL is missing ${f}`);
  for (const f of list.filter((x) => x !== './')) assert.ok(existsSync(new URL(f, root)), `SHELL lists a missing file: ${f}`);
});

test('every browser module parses', () => {
  const bad = ['sw.js', ...modules()].filter((f) => spawnSync(process.execPath, ['--check', `${dir}${f}`]).status !== 0);
  assert.deepEqual(bad, []);
});

test('the home page preloads exactly the modules it imports, and nothing it does not', () => {
  const page = readFileSync(new URL('index.html', root), 'utf8'), seen = new Set();
  const walk = (f) => { if (seen.has(f)) return; seen.add(f); for (const [, p] of readFileSync(new URL(f, root), 'utf8').matchAll(/^import (?:[^'\n]*? from )?'(\.[^']+)'/gm)) walk(new URL(p, new URL(f, 'http://x/')).pathname.slice(1)); };
  walk('js/app.js'); walk('js/views/home.js');
  assert.deepEqual([...page.matchAll(/rel="modulepreload" href="([^"]+)"/g)].map((m) => m[1]).sort(), [...seen].sort());
  assert.ok(!seen.has('js/en.js') && !seen.has('js/views/practice.js'));
});

const { MI } = await import('../public/js/mi.js');
const html = readFileSync(new URL('index.html', root), 'utf8');
const navRoutes = [...html.matchAll(/data-route="([a-z-]+)"/g)].map((m) => m[1]);

test('8 modes, each with routes that exist in the menu and a studio module', () => {
  assert.equal(MI.length, 8);
  assert.equal(new Set(MI.map((m) => m.id)).size, 8);
  for (const m of MI) {
    for (const r of m.routes) assert.ok(navRoutes.includes(r), `${m.id}: route ${r} not in the menu`);
    assert.ok(['light', 'dark'].includes(m.scheme));
  }
  assert.ok(navRoutes.includes('tom-tat'), 'the cheat-sheet page is in the menu');
});

test('index.html paints the same dark modes as theme.js before first paint', async () => {
  const { DARK_MODES } = await import('../public/js/theme.js');
  const inline = html.match(/\['logic','am-nhac','giao-tiep'\]/);
  assert.ok(inline, 'inline script lists the dark modes');
  assert.deepEqual(DARK_MODES, ['logic', 'am-nhac', 'giao-tiep']);
  assert.deepEqual(MI.filter((m) => m.scheme === 'dark').map((m) => m.id), DARK_MODES);
  for (const m of MI) assert.ok(html.includes(`'${m.id}'`), `inline script knows ${m.id}`);
});

test('a light/dark pick holds in every mode; before one, each mode keeps its own default', async () => {
  const { themeFor } = await import('../public/js/theme.js');
  const store = {}, had = globalThis.localStorage;
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, writable: true, value: { getItem: (k) => store[k] ?? null } });
  try {
    assert.equal(themeFor('logic'), 'dark'); assert.equal(themeFor('tu-nhien'), 'light');
    for (const t of ['light', 'dark']) { store['xstk.v2.theme'] = t; for (const m of MI) assert.equal(themeFor(m.id), t, m.id); }
  } finally { globalThis.localStorage = had; }
  for (const f of ['index', 'chinh-sach', 'dieu-khoan']) assert.ok(readFileSync(new URL(`${f}.html`, root), 'utf8').includes("getItem('xstk.v2.theme')"), f);
});

test('Plants: every kind has an English name, a picture and a small one, light enough to load', async () => {
  const { KINDS } = await import('../public/js/plants.js');
  const { t } = await import('../public/js/en.js');
  assert.equal(KINDS.length, 12);
  for (const file of ['hat', 'mam']) assert.equal(readFileSync(new URL(`img/cay/${file}.webp`, root)).toString('latin1', 8, 12), 'WEBP', file);
  for (const [kind, name] of KINDS) {
    assert.notEqual(t(name), name, `English name of ${name}`);
    for (const [file, most] of [[kind, 300], [`${kind}-nho`, 15]]) {
      const pic = readFileSync(new URL(`img/cay/${file}.webp`, root));
      assert.equal(pic.toString('latin1', 8, 12), 'WEBP', file); assert.ok(pic.length < most * 1024, `${file}: ${pic.length} bytes`);
    }
  }
});

test('Podcast player: the bar maps to a part and a second; the manifest gives each file\'s real length', async () => {
  const { locate, clock } = await import('../public/js/studio/player.js');
  assert.deepEqual(locate([10, 20, 30], 0), { part: 0, at: 0 });
  assert.deepEqual(locate([10, 20, 30], 10), { part: 1, at: 0 });
  assert.deepEqual(locate([10, 20, 30], 25), { part: 1, at: 15 });
  assert.deepEqual(locate([10, 20, 30], 60), { part: 2, at: 29.5 }, 'dropped at the very end: the last half second');
  assert.equal(clock(0), '0:00'); assert.equal(clock(65.9), '1:05');
  const { mp3Seconds } = await import('../scripts/mp3.mjs');
  for (const [id, sec] of Object.entries(JSON.parse(readFileSync(new URL('podcast/audio/manifest.json', root), 'utf8')))) assert.equal(mp3Seconds(readFileSync(new URL(`podcast/audio/${id}.mp3`, root))), sec, id);
});

test('Podcast player: previous, sentence times, chapters and the saved place', async () => {
  const { back, sentences, readBook, SPEEDS } = await import('../public/js/studio/player.js');
  assert.deepEqual(back(3, 40), { ep: 3, restart: true }); assert.deepEqual(back(3, 2), { ep: 2, restart: false });
  assert.deepEqual(back(0, 1), { ep: 0, restart: true }, 'there is nothing before the first lesson');
  const { PODCAST } = await import('../public/js/studio/podcast.js');
  for (const l of ['vi', 'en']) for (const e of PODCAST[l]) {
    assert.equal(e.chapters.length, e.parts.length, `${e.title}: one name per part`);
    for (const p of e.parts) {
      const s = sentences(p, 40);
      assert.equal(s[0].at, 0); assert.ok(s.every((x, i) => !i || x.at > s[i - 1].at) && s.at(-1).at < 40);
      assert.equal(s.map((x) => x.s).join(' '), p, 'the transcript shows every word');
    }
  }
  assert.deepEqual(readBook(null), { ep: 0, rate: 1, vi: { pos: {}, done: [] }, en: { pos: {}, done: [] } });
  assert.deepEqual(readBook('{oops'), readBook(null));
  assert.deepEqual(readBook('{"ep":99,"rate":7,"vi":{"pos":{"1":"x","2":-4,"3":50},"done":"no"}}'), { ep: 0, rate: 1, vi: { pos: { 3: 50 }, done: [] }, en: { pos: {}, done: [] } });
  assert.equal(readBook(`{"ep":2,"rate":${SPEEDS[3]}}`).rate, SPEEDS[3]);
});

test('XP: streak counts consecutive days, the tree grows by stages', async () => {
  const { streakOf, stageOf, dayKey, STAGES } = await import('../public/js/progress.js');
  const now = new Date(2026, 11, 6, 15);
  const d = (k) => { const x = new Date(now); x.setDate(x.getDate() - k); return dayKey(x); };
  assert.equal(streakOf({ [d(0)]: 5, [d(1)]: 5, [d(2)]: 5, [d(4)]: 5 }, now), 3);
  assert.equal(streakOf({ [d(1)]: 5, [d(2)]: 5 }, now), 2, 'today not studied yet: the streak is kept');
  assert.equal(streakOf({ [d(2)]: 5 }, now), 0);
  // tree points (Thiên nhiên only)
  assert.equal(stageOf(0), 0); assert.equal(stageOf(9), 0); assert.equal(stageOf(10), 1); assert.equal(stageOf(1e6), STAGES.length - 1);
});

test('Logic sandbox: Bernoulli, Poisson, normal, intervals and sample size give the course\'s numbers', async () => {
  const { FORMULAS, TREE } = await import('../public/js/studio/logic.js');
  const f = Object.fromEntries(FORMULAS.map((x) => [x.id, x.calc]));
  assert.match(f.bern({ n: 10, p: 0.3, x: 3 }), /0\{,\}2668/);
  assert.match(f.pois({ l: 2, k: 3 }), /0\{,\}1804/);
  assert.match(f.norm({ m: 50, s: 10, a: 40, b: 65 }), /0\{,\}7745/); // Φ(1,5) + Φ(1) = 0,4332 + 0,3413
  assert.match(f.cim({ n: 36, xbar: 12.5, s: 2.4, conf: 0.95 }), /1\{,\}96/);
  assert.match(f.cim({ n: 16, xbar: 12.5, s: 2.4, conf: 0.95 }), /Student/);
  assert.match(f.size({ s: 5, e: 1, conf: 0.95 }), /n=97/);
  assert.throws(() => f.cip({ n: 20, k: 4, conf: 0.95 }), /n ≥ 30/);
  for (const [, [, opts]] of Object.entries(TREE)) for (const [, to] of opts || []) assert.ok(TREE[to], `If→Then leads to a missing node ${to}`);
});

test('Social: the leaderboard parses what the forum stores', async () => {
  const { parseScores, weekTitle, DUEL_Q } = await import('../public/js/studio/social.js');
  assert.deepEqual(parseScores([{ author: 'a', body: 'Điểm: 4/5 · 37 giây' }, { author: 'b', body: 'Điểm: 4/5 · 20 giây' }, { author: 'c', body: 'Điểm: 5/5 · 90 giây' }]).map((s) => s.who), ['c', 'b', 'a']);
  assert.equal(weekTitle(new Date(2026, 11, 6)), '[Thách đấu] Tuần 30/11/2026'); // Sunday → the Monday before
  assert.equal(weekTitle(new Date(2026, 11, 7)), '[Thách đấu] Tuần 07/12/2026');
  for (const [, opts, ans] of DUEL_Q) assert.ok(ans >= 0 && ans < opts.length);
});

test('Course content: 7 lessons for the infographic and the podcast; formulas have balanced $', async () => {
  const { lessons } = await import('../public/js/studio/spatial.js');
  const { RHYMES } = await import('../public/js/studio/music.js');
  const { PODCAST } = await import('../public/js/studio/podcast.js');
  const episodes = () => PODCAST.vi;
  const { CARDS, PAIRS, CASE } = await import('../public/js/studio/motion.js');
  const { ITEMS, BUCKETS, REAL } = await import('../public/js/studio/nature.js');
  const { MYTHS } = await import('../public/js/studio/lingo.js');
  const { SHEET, TIPS } = await import('../public/js/views/cheatsheet.js');
  assert.equal(lessons().length, 7); assert.equal(episodes().length, 7);
  const texts = [...RHYMES.flat(), ...CARDS.flat(), ...PAIRS.flat(), ...SHEET.flat(), ...TIPS, ...MYTHS.flat(), ...REAL.flat(),
    ...Object.values(CASE).flatMap(([q, o]) => [q, ...o.flatMap(([t, w]) => [t, w])])];
  for (const t of texts) assert.equal((String(t).match(/\$/g) || []).length % 2, 0, `unbalanced $ in: ${t}`);
  for (const [, k] of ITEMS) assert.ok(k >= 0 && k < BUCKETS.length);
});

test('Podcast: 7 episodes in each language, parts the TTS can read, a public lecture per episode, stable file names', async () => {
  const { PODCAST, partId } = await import('../public/js/studio/podcast.js');
  for (const lang of ['vi', 'en']) {
    assert.equal(PODCAST[lang].length, 7);
    PODCAST[lang].forEach((e, i) => {
      assert.match(e.title, lang === 'vi' ? new RegExp(`^Bài ${i + 1}: `) : new RegExp(`^Lesson ${i + 1}: `));
      assert.match(e.source.url, /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}/);
      assert.ok(e.parts.length >= 3);
      for (const p of e.parts) { assert.ok(p.length <= 1200, `${lang} ${i + 1}: part too long for one TTS call`); assert.ok(!/[$\\]/.test(p), 'spoken text has no LaTeX'); }
    });
  }
  const t = PODCAST.vi[0].parts[0];
  assert.equal(partId('vi', 0, 0, t), partId('vi', 0, 0, t));
  assert.notEqual(partId('vi', 0, 0, t), partId('vi', 0, 0, `${t} `));
  assert.match(partId('en', 6, 3, 'x'), /^en-7-4-[0-9a-z]+$/);
});

test('each mode\'s menu tools exist in that mode\'s studio, and only there', async () => {
  const { TOOLS } = await import('../public/js/mi.js');
  const studio = { 'khong-gian': 'spatial', logic: 'logic', 'ngon-ngu': 'lingo', 'am-nhac': 'music', 'van-dong': 'motion', 'giao-tiep': 'social', 'noi-tam': 'zen', 'tu-nhien': 'nature' };
  assert.deepEqual(Object.keys(TOOLS).sort(), MI.map((m) => m.id).sort());
  for (const [mode, list] of Object.entries(TOOLS)) {
    const src = readFileSync(new URL(`js/studio/${studio[mode]}.js`, root), 'utf8') + (mode === 'giao-tiep' ? readFileSync(new URL('js/studio/voice.js', root), 'utf8') : '');
    for (const [id] of list) assert.ok(src.includes(`'${id}'`), `${mode}: tool ${id} not in studio/${studio[mode]}.js`);
  }
});

test('sessions are counted per intelligence for the profile analysis', async () => {
  const { byMI, insightPayload } = await import('../public/js/stats.js');
  const S = [
    { mi: 'logic', score: 8, mistakes: [] }, { mi: 'logic', score: 6, mistakes: [{ type: 'Sai tính toán', topic: 'x', detail: 'd' }] },
    { mi: 'am-nhac', score: 4, mistakes: [{ type: 'Đọc sai đề', topic: 'y', detail: 'e' }] }, { score: 7, mistakes: [] },
  ];
  const r = byMI(S);
  assert.deepEqual(r.find((x) => x.mi === 'logic'), { mi: 'logic', n: 2, avg: 7, low: 0, mistakes: 1 });
  assert.deepEqual(r.find((x) => x.mi === 'am-nhac'), { mi: 'am-nhac', n: 1, avg: 4, low: 1, mistakes: 1 });
  assert.equal(r.find((x) => x.mi === 'khong-ro').n, 1, 'sessions from before a mode was chosen');
  assert.ok(JSON.parse(insightPayload(S)).theoTriTue.length === 3);
});

test('fonts: every file is on the site, nothing comes from Google, and a stand-in with all Vietnamese letters is ready', () => {
  const pub = root, css = readFileSync(new URL('fonts/fonts.css', pub), 'utf8');
  for (const [, f] of css.matchAll(/url\("([^"]+)"\)/g)) assert.ok(existsSync(new URL(`fonts/${f}`, pub)), f);
  for (const f of ['index.html', 'chinh-sach.html', 'dieu-khoan.html']) {
    const html = readFileSync(new URL(f, pub), 'utf8');
    assert.match(html, /fonts\/fonts\.css/, f); assert.doesNotMatch(html, /fonts\.g(oogleapis|static)\.com/, f);
    for (const [, p] of html.matchAll(/rel="preload" href="([^"]+)"/g)) assert.ok(existsSync(new URL(p, new URL(f, pub))), p);
  }
  for (const f of ['css/app.css', 'css/modes.css']) for (const [, name] of readFileSync(new URL(f, pub), 'utf8').matchAll(/--(?:display|body|read): "([^"]+)"/g)) {
    assert.match(readFileSync(new URL(f, pub), 'utf8'), new RegExp(`"${name}", "${name} tạm"`), `${f}: ${name} has no stand-in`);
    assert.ok(css.includes(`font-family: "${name}";`) && css.includes(`font-family: "${name} tạm";`), `${name} is not in fonts.css`);
  }
});

test('the first version is kept in v1/ and not served; old /v2/ links lead here', () => {
  for (const f of ['index.html', 'js/app.js', 'css/app.css']) assert.ok(existsSync(new URL(`../v1/${f}`, root)), f);
  assert.ok(!existsSync(new URL('v1', root)) && !existsSync(new URL('v2', root)));
  assert.match(readFileSync(new URL('_redirects', root), 'utf8'), /^\/v2\/\* \/:splat 301$/m);
  assert.doesNotMatch(['index.html', 'manifest.webmanifest', 'sw.js'].map((f) => readFileSync(new URL(f, root), 'utf8')).join(''), /["'/]v2\//);
});

test('menu tools of a mode have icons of their own, all drawn in index.html', async () => {
  const { TOOLS } = await import('../public/js/mi.js');
  const html = readFileSync(new URL('index.html', root), 'utf8');
  for (const [mode, list] of Object.entries(TOOLS)) {
    assert.equal(new Set(list.map(([, , ic]) => ic)).size, list.length, mode);
    for (const [id, , ic] of list) assert.ok(html.includes(`<symbol id="i-${ic}"`), `${id}: ${ic}`);
  }
});

test('no screen label is smaller than 12px (print sheets aside)', () => {
  for (const f of ['css/app.css', 'css/modes.css', 'css/lab.css']) {
    const css = readFileSync(new URL(f, root), 'utf8').replace(/@media print \{[\s\S]*?\n\}/g, '');
    assert.deepEqual([...css.matchAll(/font(?:-size)?:[^;}]*?\b(\d+(?:\.\d+)?)px/g)].filter((m) => Number(m[1]) < 12).map((m) => m[0]), [], f);
  }
});

test('a wide table inside a tool panel scrolls in its box instead of widening the page on phones', () => {
  const css = readFileSync(new URL('../public/css/modes.css', import.meta.url), 'utf8');
  assert.match(css, /^\.tool \{[^}]*display: grid;[^}]*grid-template-columns: minmax\(0, 1fr\)/m);
});
