// The site in a real browser, with the AI answered by this file: the paths a student takes, buttons nothing may cover,
// and axe (accessibility). Run: npm run test:browser. A failure here stops the deploy (.github/workflows/deploy.yml).
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { launch, serve, sleep, until } from './chrome.mjs';

const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const Q = Array.from({ length: 5 }, (_, i) => ({ prompt: `Câu thử số ${i + 1}: xác suất của biến cố là bao nhiêu?`, options: ['0,1', '0,2', '0,3', '0,4'], answer: 1, topic: 'Biến cố & xác suất cơ bản', solution: `Lời giải số ${i + 1}` }));
const good = () => ({ body: { data: { questions: Q } } });
const out = () => ({ status: 429, body: { error: 'Hệ thống đã hết lượt AI hôm nay.', retryAfter: 30 } });
const consent = { 'xstk.consent': JSON.stringify({ v: readFileSync(new URL('../../public/js/consent.js', import.meta.url), 'utf8').match(/POLICY_VERSION = '([^']+)'/)[1] }) };
const as = (mode, more) => ({ 'xstk.mi': mode, ...consent, ...more });
const PHONE = { w: 375, h: 812 };

describe('the site', { concurrency: 3 }, () => { // tabs do not share anything
let chrome;
/** On GitHub: the reason of a failure as an annotation, readable on the run's page without opening the log. */
const say = (name) => (e) => { if (process.env.CI) console.log(`\n::error title=${name.replace(/[:,]/g, ' ')}::${String(e.message).slice(0, 1500).replace(/%/g, '%25').replace(/\r?\n/g, '%0A')}`); throw e; };
before(async () => { chrome = await launch().catch(say('Chrome')); });
after(() => chrome?.close());

/** One student on one server; anything the page throws fails the test. */
const flow = (name, opts, fn, api = good) => test(name, { timeout: 60_000 }, async () => {
  const srv = await serve(api), p = await chrome.page(srv.url, opts);
  try { await fn(p, srv); assert.deepEqual(p.errors, [], 'errors in the console'); } catch (e) { say(name)(e); } finally { await p.close(); srv.close(); }
});
const profile = (p) => p.eval(() => JSON.parse(localStorage.getItem('xstk.profile.v1') || '{"sessions":[]}').sessions);

flow('first visit: an intelligence must be picked, then one press leads to lesson 1', {}, async (p) => {
  await p.open();
  await p.s('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  await sleep(300); // Chrome may close it first; it opens again on the close event
  assert.ok(await p.eval(() => document.querySelector('dialog.mi-pick')?.open), 'Esc does not skip the choice');
  await p.click('.mi-card');
  await until(() => p.eval(() => !document.querySelector('dialog') && document.querySelector('.desk-hero')), 'the home page of the mode');
  await p.click('.today a', 'Bắt đầu Bài 1');
  await until(() => p.eval(() => document.querySelectorAll('.path > li').length === 7 && document.querySelector('.path > li details').open), 'lesson 1 open');
});

flow('multiple choice: consent first, graded, solution, «Câu này sai» copies it', { store: { 'xstk.mi': 'logic' } }, async (p, srv) => {
  await p.open('#trac-nghiem');
  await p.click('.toolbar .btn-primary');
  await until(() => p.eval(() => document.querySelector('dialog.consent')?.open), 'the consent box');
  assert.equal(srv.calls.length, 0, 'nothing is sent before consent');
  await p.click('dialog.consent [data-yes]');
  await until(() => p.eval(() => document.querySelectorAll('.q-slide').length === 5), '5 questions');
  await p.click('.q-slide:first-child .steps li:nth-child(3) button');
  await p.click('.q-slide:first-child .options .opt:nth-child(1)');
  await p.click('.q-slide:first-child .btn-primary', 'Chấm bài');
  assert.match(await p.text('.q-slide:first-child'), /Chưa đúng · đáp án B/);
  await p.click('.q-slide:first-child .steps li:nth-child(4) button');
  await p.click('.q-slide:first-child .btn', 'Xem lời giải');
  await p.eval(() => { navigator.clipboard.writeText = async (t) => { window.copied = t; }; });
  await p.click('.q-slide:first-child .btn', 'Câu này sai');
  assert.match(await until(() => p.eval(() => window.copied), 'the copied text'), /Câu thử số 1[\s\S]*A\. 0,1[\s\S]*Đáp án của AI: B[\s\S]*Tôi chọn: A[\s\S]*Lời giải số 1/);
});

flow('Thiên nhiên: the plant stays when the browser takes its WebGL away, as phones do', { store: as('tu-nhien', { 'xstk.v2.tree.kind': 'xanh' }) }, async (p) => {
  await p.s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'no-preference' }] });
  await p.s('Page.addScriptToEvaluateOnNewDocument', { source: `const get = HTMLCanvasElement.prototype.getContext; window.gls = [];
    HTMLCanvasElement.prototype.getContext = function (type, ...a) { if (type !== 'webgl') return get.call(this, type, ...a); if (window.refuse) return null; const gl = get.call(this, type, ...a); if (gl) gls.push(gl); return gl; };` });
  const painted = () => p.eval(() => { const c = Object.assign(document.createElement('canvas'), { width: 100, height: 100 }).getContext('2d'); c.drawImage(document.querySelector('.dh-plant'), 0, 0, 100, 100); return c.getImageData(0, 0, 100, 100).data.filter((v, i) => i % 4 === 3 && v > 200).length; });
  const lose = () => p.eval(() => gls.at(-1).getExtension('WEBGL_lose_context').loseContext());
  await p.open();
  await p.eval(() => document.querySelector('.dh-plant').scrollIntoView({ block: 'center' }));
  const whole = (what) => until(async () => await painted() > 2000, what);
  await until(() => p.eval(() => gls.length === 1), 'the plant drawn with WebGL'); // not until it is grown: without a graphics card that takes long
  await lose(); await whole('the still painting');
  await until(() => p.eval(() => gls.length === 2 && !gls[1].isContextLost()), 'a new context, so that it moves again');
  await sleep(400); await whole('the plant drawn with it');
  await p.eval(() => { window.refuse = true; });
  await lose(); await whole('the still painting again');
  await p.click('.plant-opt[data-k="sen"]');
  await until(async () => await painted() > 1000, 'another plant without WebGL');
});

flow('the page keeps its room: tools open where one works, the choice is kept, only the microphone floats', { store: as('logic') }, async (p) => {
  const side = () => p.eval(() => ({ open: document.querySelector('.side').checkVisibility(), button: document.querySelector('.mb-side')?.innerText, room: Math.round(document.querySelector('.view').getBoundingClientRect().width) }));
  await p.open('#kiem-dinh');
  await until(async () => (await side()).open, 'the tools on a calculation page');
  await p.go('ho-so');
  await until(async () => (await side()).button === 'Hiện công cụ', 'the tools put away on another page');
  assert.ok((await side()).room > 850, 'the page has the whole width');
  await p.click('.mb-side');
  assert.ok((await side()).open);
  await p.go('kiem-dinh'); await p.go('ho-so');
  await until(async () => (await side()).open, 'the choice of this page is kept');
  const floating = () => p.eval(() => [...document.querySelectorAll('.vc button')].filter((b) => b.checkVisibility({ visibilityProperty: true })).map((b) => b.className));
  assert.deepEqual(await floating(), ['vc-mic']);
  await p.eval(() => document.querySelector('.vc-mic').focus());
  await until(async () => (await floating()).length === 3, 'the other two come out with it');
});

flow('the menu fits a computer screen: groups fold, the current one is open, a choice is kept', { store: as('logic') }, async (p) => {
  await p.open();
  const menu = () => p.eval(() => { const n = document.querySelector('.nav'); return { fits: n.scrollHeight <= n.clientHeight + 1, open: [...n.querySelectorAll('button.nav-g')].map((b) => b.getAttribute('aria-expanded')).join() }; });
  assert.deepEqual(await menu(), { fits: true, open: 'false,false,false,false' });
  await p.go('on-tap');
  assert.equal((await menu()).open, 'false,false,false,true');
  await p.click('button.nav-g'); // «Học»
  await p.go('kiem-dinh');
  assert.equal((await menu()).open, 'true,false,false,false');
  assert.equal(await p.eval(() => { location.hash = 'trang-chu'; return document.querySelectorAll('h1').length; }), 1);
});

flow('phone: the introduction takes one line until asked; the forum offers questions that only fill the form in', { ...PHONE, store: as('logic') }, async (p) => {
  await p.open('#kiem-dinh');
  const h = () => p.eval(() => document.querySelector('.lede').getBoundingClientRect().height);
  const one = await h(); assert.ok(one < 30, `${one}px`);
  await p.click('.lede-more'); assert.ok(await h() > one);
  assert.equal(await p.eval(() => document.querySelectorAll('.nav button.nav-g, .nav a[hidden]').length), 0, 'the phone sheet shows every page');
  await p.go('dien-dan');
  await p.click('.starters .chip', 'P(A/B) và P(B/A) khác nhau thế nào?');
  assert.deepEqual(await p.eval(() => [document.querySelector('#f-title').value, document.querySelector('#f-new-topic').value]), ['P(A/B) và P(B/A) khác nhau thế nào?', 'Xác suất có điều kiện & Bayes']);
}, () => ({ body: { threads: [], topics: ['Xác suất có điều kiện & Bayes'] } }));

flow('lesson check: a failed one lowers the level, unless its question is reported', { store: as('logic', { 'xstk.profile.v1': JSON.stringify({ id: 'XS·1', sessions: [{ serial: 'a', at: 1, score: 10, lesson: 1, feature: 'lesson-check', topic: 'Bài 1', mistakes: [] }] }) }) }, async (p) => {
  await p.open('#lo-trinh');
  const level = () => p.eval(() => document.querySelector('.path .lv').dataset.lv);
  assert.equal(await level(), '3');
  await p.eval(() => { document.querySelector('.path > li details').open = true; });
  await p.click('.path > li:first-child .path-test .btn');
  await until(() => p.eval(() => document.querySelectorAll('.path-q').length === 5), '5 questions');
  await p.eval(() => document.querySelectorAll('.path-q').forEach((f) => f.querySelectorAll('input')[0].click()));
  await p.click('.path-check .btn-primary', 'Nộp bài');
  await until(() => p.text('.path-result'), 'the result');
  assert.equal(await level(), '2'); assert.match(await p.text('.path-result'), /xuống mức/);
  await p.eval(() => { navigator.clipboard.writeText = async () => { throw new Error('denied'); }; });
  await p.click('.path-q .btn', 'Câu này sai');
  await until(async () => (await level()) === '3', 'the level back');
  assert.match(await p.text('.path-result'), /giữ mức/);
  assert.match(await p.eval(() => document.querySelector('.wrong-q textarea').value), /Câu thử số 1/); // no clipboard: shown to copy by hand
  const s = (await profile(p)).at(-1);
  assert.equal(s.reported, true); assert.equal(s.mistakes.length, 4);
});

flow('out of AI requests: says so, counts down, saves nothing; the other pages still open', { store: as('logic') }, async (p) => {
  await p.open('#trac-nghiem');
  await p.click('.toolbar .btn-primary');
  await until(async () => /hết lượt AI hôm nay/.test(await p.text('.error')), 'the message');
  assert.match(await p.text('.toolbar .btn-primary, .toolbar .btn[disabled]'), /\d+s/);
  assert.equal((await profile(p)).length, 0);
  await p.go('bang-tra'); assert.match(await p.text('.top h1'), /Bảng tra/i);
}, out);

flow('English and back: loaded on demand, no Vietnamese left on screen, work in progress stays', { store: as('van-dong', { 'xstk.nav': '["hoc","luyen","hoi","theo-doi"]' }) }, async (p) => {
  const vi = /[ăđơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữự]/i;
  const loaded = () => p.eval(() => performance.getEntriesByType('resource').some((r) => r.name.endsWith('/js/en.js')));
  await p.open('#trac-nghiem');
  await p.click('.toolbar .btn-primary');
  await until(() => p.eval(() => document.querySelectorAll('.q-slide').length === 5), '5 questions');
  assert.equal(await loaded(), false, 'English is not loaded in Vietnamese');
  await p.click('[data-lang-toggle]');
  await until(async () => /Multiple/i.test(await p.text('.top h1')), 'the English title');
  assert.equal(await p.eval(() => document.querySelectorAll('.q-slide').length), 5);
  for (const r of ['lo-trinh', 'on-tap', 'kiem-dinh', 'ho-so', 'trang-chu']) {
    await p.go(r); await sleep(150);
    assert.deepEqual((await p.text('.nav, .top, .pane:not([hidden])')).split('\n').filter((l) => vi.test(l)), [], `Vietnamese left on ${r}`);
  }
  await p.click('[data-lang-toggle]');
  await until(async () => /Lộ trình 7 bài/.test(await p.text('.nav')), 'Vietnamese again');
}, (task) => (task === 'practice' ? good() : { body: { data: { items: [] } } }));

flow('a page that cannot be loaded says so, keeps the current one, and opens on «Thử lại»', { store: as('logic') }, async (p, srv) => {
  await p.open('#lo-trinh');
  srv.down.add('/js/views/dist.js');
  await p.eval(() => { location.hash = 'phan-phoi'; });
  await until(async () => /Chưa mở được trang này/.test(await p.text('.page-note')), 'the message');
  assert.ok(await p.eval(() => document.querySelectorAll('.path > li').length === 7));
  srv.down.clear();
  await p.click('.page-note .btn', 'Thử lại');
  await until(() => p.eval(() => document.body.dataset.page === 'phan-phoi' && !document.querySelector('.page-note')), 'the page');
  p.errors.length = 0; // the failed request itself
});

flow('quick clicks: the last page picked is the one shown', { store: as('logic') }, async (p) => {
  await p.open();
  await p.eval(() => { for (const r of ['mo-phong', 'dien-dan', 'uoc-luong']) location.hash = r; });
  await until(() => p.eval(() => document.body.dataset.page === 'uoc-luong'), 'the last page'); await sleep(300);
  assert.equal(await p.eval(() => document.querySelectorAll('.pane:not([hidden])').length), 1);
  assert.equal(await p.eval(() => document.body.dataset.page), 'uoc-luong');
});

// A stand-in for markmap: it only notes how wide its frame is each time it lays the map out (0 = hidden: NaN in the real one).
const MARKMAP = `export class Transformer { transform() { return { root: {} }; } }
export const deriveOptions = (o) => o;
export class Markmap {
  constructor(svg) { this.svg = svg; }
  static create(svg, o, data) { const m = new Markmap(svg); if (data) m.setData(data).then(() => m.fit()); return m; }
  setOptions() {} note() { (window.widths ??= []).push(this.svg.clientWidth); }
  async setData() { this.note(); await new Promise((r) => setTimeout(r, 100)); } fit() { this.note(); }
}`;
flow('mind map: never laid out while its page is hidden, drawn on the way back', { store: as('logic'), cdn: async (url) => { await sleep(400); return url.includes('/markmap-') ? MARKMAP : null; } }, async (p) => {
  const widths = () => p.eval(() => window.widths || []);
  await p.open(); await p.go('ban-do'); await p.go('ho-so'); // left before the library is here
  await sleep(1200);
  assert.deepEqual((await widths()).filter((w) => !w), [], 'library arrived on another page');
  await p.go('ban-do');
  await until(async () => (await widths()).length >= 2, 'the map drawn');
  await p.go('ho-so'); await p.click('[data-theme-toggle]'); await sleep(400); // the theme changes the branch colours
  const n = (await widths()).length;
  await p.go('ban-do'); await until(async () => (await widths()).length > n, 'the map in the new colours');
  await p.eval(() => { [...document.querySelectorAll('.btn')].find((b) => b.textContent === 'Bản đồ toàn môn').click(); location.hash = 'ho-so'; }); // left while it is being laid out
  await sleep(400);
  assert.deepEqual((await widths()).filter((w) => !w), []);
});

flow('mind map: measured with its own font, and still drawn when the font never comes', { store: as('logic'), cdn: (url) => (url.includes('/markmap-') ? MARKMAP : null) }, async (p) => {
  await p.open();
  await p.eval(() => { document.fonts.load = () => new Promise((r) => { window.fontHere = () => { window.atFont = (window.widths || []).length; r([]); }; }); });
  await p.go('ban-do');
  await until(() => p.eval(() => window.fontHere), 'the font asked for'); await sleep(400);
  await p.eval(() => window.fontHere());
  await until(() => p.eval(() => window.widths?.length), 'the map drawn');
  assert.equal(await p.eval(() => window.atFont), 0, 'laid out before its font was here');
  const n = await p.eval(() => window.widths.length);
  await p.click('.btn', 'Bản đồ toàn môn');
  await until(() => p.eval((k) => window.widths.length > k, n), 'the map without its font');
});

// ---- Nothing may sit on top of a control once it is scrolled to. On a phone the voice controls never float over the
// page at all, wherever it is scrolled (Nội tâm has no bottom bar: there they do).
const PAGES = ['trang-chu', 'lo-trinh', 'trac-nghiem', 'cham-bai', 'mo-phong', 'kiem-dinh', 'ho-so'];
for (const [name, size, mode] of [['phone', PHONE, 'logic'], ['phone with the player', PHONE, 'am-nhac'], ['computer', { w: 1280, h: 800 }, 'logic']]) {
  flow(`no covered controls: ${name}`, { ...size, store: as(mode) }, async (p) => {
    await p.open();
    const bad = [];
    for (const r of PAGES) {
      await p.go(r); await sleep(120);
      bad.push(...await p.eval((page, phone) => {
        const found = [], all = [...document.querySelectorAll('main :is(a, button, input, select, textarea, summary)')].filter((e) => e.checkVisibility() && !e.disabled);
        const over = (e) => { const c = e.getBoundingClientRect(), x = c.x + c.width / 2, y = c.y + c.height / 2; return c.width && y > 0 && y < innerHeight && x > 0 && x < innerWidth ? document.elementFromPoint(x, y)?.closest('.vc, .rail, .player, .toast') : null; };
        const say = (e, o, how) => found.push(`${page}: «${(e.innerText || e.name || e.tagName).trim().slice(0, 30)}» under .${o.classList[0]} ${how}`);
        for (const e of all) { e.scrollIntoView({ block: 'center' }); const o = over(e); if (o) say(e, o, 'when scrolled to'); }
        if (phone) for (let y = 0; y < document.documentElement.scrollHeight; y += 60) { scrollTo(0, y); for (const e of all) { const o = over(e); if (o?.matches('.vc')) say(e, o, `at ${y}px`); } }
        if (document.documentElement.scrollWidth > innerWidth) found.push(`${page}: scrolls sideways`);
        return found;
      }, r, size.w < 700));
    }
    assert.deepEqual([...new Set(bad)], []);
  });
}

// ---- axe: WCAG A and AA.
for (const [name, size, mode] of [['phone, light', PHONE, 'van-dong'], ['computer, dark', { w: 1280, h: 800 }, 'logic']]) {
  flow(`axe finds nothing: ${name}`, { ...size, store: as(mode) }, async (p) => {
    await p.open(); await p.s('Runtime.evaluate', { expression: AXE });
    const bad = [];
    for (const r of PAGES) {
      await p.go(r); await sleep(700); // entrances over
      bad.push(...await p.eval(async (page) => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'], resultTypes: ['violations'] })).violations.map((v) => `${page}: ${v.id} (${v.nodes.length}) ${v.nodes.slice(0, 2).map((n) => n.target.join(' ')).join(' | ')}`), r));
    }
    assert.deepEqual(bad, []);
  });
}
});
