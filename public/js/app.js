// Hash router + shell wiring.
import { load } from './profile.js';
import { initI18n, tr, getLang, loadEn } from './i18n.js';
import { h, icon, rerich, toast, loading } from './ui.js';
import { getMI, miOf, TOOLS } from './mi.js';
import { initModebar } from './modebar.js';
import { chooseMode } from './vibe.js';
import { award, growTree } from './progress.js';
import { ai } from './api.js';
import { initTheme } from './theme.js';
import { initEngage } from './engage.js';

// Every page is loaded the first time it is opened. index.html preloads what the first screen needs.
const ROUTES = {
  'trang-chu': () => import('./views/home.js'), 'lo-trinh': () => import('./views/path.js'), 'cham-bai': () => import('./views/tutor.js'),
  'ly-thuyet': () => import('./views/lesson.js').then((m) => m.concept), 'dinh-li': () => import('./views/lesson.js').then((m) => m.theorem),
  'mo-phong': () => import('./views/sim.js'), 'bang-tra': () => import('./views/tables.js'), 'kiem-dinh': () => import('./views/hypothesis.js'),
  'uoc-luong': () => import('./views/estimate.js'), 'phan-phoi': () => import('./views/dist.js'), 'so-lieu': () => import('./views/data.js'), 'on-tap': () => import('./views/spaced.js'),
  'tu-luan': () => import('./views/practice.js').then((m) => m.essayPage), 'trac-nghiem': () => import('./views/practice.js').then((m) => m.mcqPage),
  'mini-game': () => import('./views/quiz.js'), 'van-dap': () => import('./views/oral.js'), 'tom-tat': () => import('./views/cheatsheet.js'), 'giong-noi': () => import('./views/voice.js'),
  'cong-thuc': () => import('./views/formula.js'), 'thong-ke': () => import('./views/mistakes.js'), 'ban-do': () => import('./views/mindmap.js'), 'dien-dan': () => import('./views/forum.js'), 'ho-so': () => import('./views/profile.js'),
};
const pages = {}; // the pages loaded so far: key → { meta, render }
const routeKey = () => location.hash.slice(1).split('?')[0];
const navEl = document.querySelector('.nav');
// Phone: a bottom bar of 5 and the microphone (voicecmd.js); «Thêm» opens the whole menu above it.
const rail = document.querySelector('.rail'), more = document.querySelector('[data-more]'), practice = document.querySelector('[data-tab="luyen"]');
const PRACTICE = ['trac-nghiem', 'tu-luan', 'mini-game', 'cham-bai'];
const openMenu = (on) => { rail.classList.toggle('more', on); more.setAttribute('aria-expanded', String(on)); };
more.addEventListener('click', () => openMenu(!rail.classList.contains('more')));
rail.addEventListener('click', (e) => { if (rail.classList.contains('more') && e.target.closest('a, .vc-help')) { openMenu(false); document.getElementById('main').focus({ preventScroll: true }); } });
addEventListener('pointerdown', (e) => { if (!e.target.closest?.('.menu, .tabs')) openMenu(false); });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && rail.classList.contains('more')) { openMenu(false); more.focus(); } });
/** «Luyện tập» leads to the exercises that suit the intelligence. A page without a tab of its own marks «Thêm». */
function paintTabs(key) {
  practice.setAttribute('href', `#${miOf(getMI())?.routes.find((r) => PRACTICE.includes(r)) || PRACTICE[0]}`);
  const on = PRACTICE.includes(key) ? practice : document.querySelector(`[data-tab="${key}"]`);
  document.querySelectorAll('[data-tab]').forEach((a) => (a === on ? a.setAttribute('aria-current', a.hash === `#${key}` ? 'page' : 'true') : a.removeAttribute('aria-current')));
  more.toggleAttribute('data-on', !on);
}
// Modes (mi.js): the menu keeps every feature; those that suit the mode move to a first group «Hợp với bạn».
const navHTML = navEl.innerHTML;
const markNav = () => navEl.querySelectorAll('[data-route]').forEach((a) => (a.dataset.route === current ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
function applyNav() {
  const m = miOf(getMI());
  navEl.innerHTML = navHTML;
  if (m) {
    navEl.prepend(h('p.nav-g.mi-g', {}, h('span', {}, 'Hợp với bạn'), ' · ', h('span', {}, m.name)),
      ...m.routes.map((r) => navEl.querySelector(`a[data-route="${r}"]`)));
    navEl.querySelectorAll('.nav-g').forEach((g) => { if (!g.nextElementSibling || g.nextElementSibling.matches('.nav-g')) g.remove(); }); // a group left empty
    // The mode's own tools, only while that mode is on.
    const tools = (TOOLS[m.id] || []).map(([tid, label, ic]) => h('a', { href: `#trang-chu?cong-cu=${tid}`, 'data-tool': tid }, icon(ic), h('span.full', {}, label)));
    navEl.querySelector(`a[data-route="${m.routes.at(-1)}"]`)?.after(h('p.nav-g.mi-g', {}, 'Công cụ của bạn'), ...tools);
  }
  markNav(); paintTabs(current); foldNav();
}
// On a computer the other menu groups are folded, so the menu fits the screen. Open: the group of the current page and
// those the student opened (remembered). The phone's sheet shows them all.
const NKEY = 'xstk.nav', phone = matchMedia('(max-width: 860px)');
const opened = new Set((() => { try { return JSON.parse(localStorage.getItem(NKEY)) || []; } catch { return []; } })());
function foldNav() {
  navEl.querySelectorAll('.nav-g:not(.mi-g)').forEach((g) => {
    const items = [];
    for (let n = g.nextElementSibling; n && !n.matches('.nav-g'); n = n.nextElementSibling) items.push(n);
    const id = items[0].dataset.g, fold = !phone.matches && Boolean(getMI());
    const paint = (on) => { items.forEach((a) => { a.hidden = !on; }); head?.setAttribute('aria-expanded', String(on)); };
    const head = fold ? h('button.nav-g', { type: 'button', onclick: () => {
      const on = items[0].hidden;
      on ? opened.add(id) : opened.delete(id);
      try { localStorage.setItem(NKEY, JSON.stringify([...opened])); } catch { /* private mode: this visit only */ }
      paint(on);
    } }, h('span', {}, g.textContent), icon('down')) : null;
    if (head) g.replaceWith(head); else if (g.matches('button')) g.replaceWith(h('p.nav-g', {}, g.textContent));
    paint(!fold || opened.has(id) || items.some((a) => a.dataset.route === (ROUTES[routeKey()] ? routeKey() : 'trang-chu')));
  });
}
phone.addEventListener('change', foldNav);
const view = document.querySelector('[data-view]');
const title = document.querySelector('[data-title]');
const lede = document.querySelector('[data-lede]');
// Phone: the introduction of a page takes one line; «Xem thêm» opens the rest.
const ledeMore = document.querySelector('.lede-more');
const openLede = (on) => { top.classList.toggle('open', on); ledeMore.setAttribute('aria-expanded', String(on)); ledeMore.textContent = on ? 'Thu gọn' : 'Xem thêm'; };
ledeMore.onclick = () => openLede(!top.classList.contains('open'));
function paintLede(mod) { lede.textContent = mod.meta.lede; ledeMore.hidden = !mod.meta.lede; openLede(false); }
const serial = document.querySelector('[data-serial]');
const top = document.querySelector('.top');
let turn = 0;
async function go() {
  // No page in the address (the bare site link): always the home page.
  const key = ROUTES[routeKey()] ? routeKey() : 'trang-chu', mine = ++turn;
  document.querySelectorAll('[data-route]').forEach((a) => (a.dataset.route === key ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  foldNav();
  document.querySelector('.nav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  paintTabs(key);
  if (document.activeElement?.closest?.('.nav, .tabs')) document.getElementById('main').focus({ preventScroll: true });
  note.remove();
  if (!pages[key]) {
    // The page you are on stays until the new one is here; a slow network gets a word about it.
    const slow = setTimeout(() => { if (view.querySelector('.boot')) return; note.replaceChildren(loading('Đang mở trang…')); view.before(note); scrollTo({ top: 0 }); }, 300);
    try { pages[key] = await ROUTES[key](); } catch (e) {
      console.warn('page', key, e);
      view.querySelector('.boot')?.remove();
      if (mine === turn) { note.replaceChildren(h('div.error', { role: 'alert' }, 'Chưa mở được trang này. Kiểm tra mạng rồi bấm Thử lại; nếu vẫn lỗi, hãy tải lại trang.'), h('div.btn-row', {}, h('button.btn.btn-primary', { type: 'button', onclick: go }, 'Thử lại'))); view.before(note); scrollTo({ top: 0 }); }
      return;
    } finally { clearTimeout(slow); }
    if (mine !== turn) return; // another page was picked meanwhile
    note.remove();
  }
  show(key, pages[key]);
}
const note = h('div.page-note');
// The page is on its way as soon as the pointer or finger reaches its link.
document.addEventListener('pointerover', (e) => { const k = e.target.closest?.('a[href^="#"]')?.hash.slice(1).split('?')[0]; if (k && ROUTES[k] && !pages[k]) ROUTES[k]().catch(() => {}); }, { passive: true });

function show(key, mod) {
  document.body.dataset.page = key; // not data-route: that name marks the nav links
  document.querySelector('.profile-btn').hidden = key === 'ho-so';
  top.dataset.g = document.querySelector(`.nav [data-route="${key}"]`)?.dataset.g || ''; // header picture of the menu group (none on home)
  view.querySelector('.boot')?.remove();
  title.textContent = mod.meta.title; paintLede(mod);
  document.title = `${tr(mod.meta.title)} · AI Classroom`;
  // Each feature keeps its own pane, hidden while you are elsewhere, so work in progress survives switching.
  // Pages showing shared or freshly computed data are rebuilt on every visit.
  if (current) { scrollY[current] = window.scrollY; panes[current].hidden = true; }
  window.speechSynthesis?.cancel();
  const fresh = FRESH.has(key) || !panes[key];
  if (fresh) {
    panes[key]?.remove();
    panes[key] = Object.assign(document.createElement('div'), { className: 'pane' });
    view.append(panes[key]);
    mod.render(panes[key]);
  }
  panes[key].hidden = false;
  current = key;
  scrollTo({ top: fresh ? 0 : scrollY[key] || 0 });
  if (LEARN.has(key)) award(5, key); // opening a lesson or exercise page: once per page per day
  if (getMI() === 'tu-nhien' && ['so-lieu', 'phan-phoi', 'mo-phong'].includes(key)) growTree(5, key); // the tree grows only with Thiên nhiên features
  dispatchEvent(new CustomEvent('routechange', { detail: key }));
}
const LEARN = new Set(['lo-trinh', 'ly-thuyet', 'dinh-li', 'ban-do', 'mo-phong', 'tom-tat', 'tu-luan', 'trac-nghiem', 'mini-game', 'kiem-dinh', 'uoc-luong', 'so-lieu', 'van-dap', 'on-tap']);
const FRESH = new Set(['dien-dan', 'thong-ke', 'ho-so']);
// Offline: cache the app shell so lessons, the mind map, tables and simulations open without a network.
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  // This site lived at /v2/ before: remove the offline worker it left there.
  navigator.serviceWorker.getRegistrations().then((all) => all.filter((r) => new URL(r.scope).pathname === '/v2/').forEach((r) => r.unregister())).catch(() => {});
}
const panes = {}, scrollY = {};
let current = null;

const paintSerial = () => { serial.textContent = `SERI ${load().id}`; };
addEventListener('hashchange', go);
addEventListener('profile-change', paintSerial);
paintSerial();
initTheme();
// English: its strings first, so nothing is shown in Vietnamese and then replaced. Without them the site stays readable.
if (getLang() === 'en') loadEn().catch(() => {}).then(start); else start();
addEventListener('langerror', () => toast('Chưa tải được bản tiếng Anh. Kiểm tra mạng rồi bấm lại.'));
function start() {
  initI18n();
  initEngage();
  applyNav();
  addEventListener('michange', applyNav);
  initModebar();
  go();
}
// Voice commands: after the first page is up.
const voice = () => (window.requestIdleCallback || setTimeout)(() => import('./voicecmd.js').then((m) => m.initVoiceCommands()).catch(() => {}).finally(() => document.body.classList.add('vc-ready')));
if (document.readyState === 'complete') voice(); else addEventListener('load', voice, { once: true });
if (!getMI()) chooseMode(); // first visit: the student must pick an intelligence
// A graded exercise saved to the profile: +20 XP (the tree grows, the streak counts the day).
let sessions = load().sessions.length;
addEventListener('profile-change', () => { const n = load().sessions.length; if (n > sessions) award(20); sessions = n; });

// ---- EN/VI switch without reload: everything on screen stays, and is shown in the new language.
addEventListener('langchange', () => {
  const mod = pages[current];
  if (mod) { title.textContent = mod.meta.title; paintLede(mod); document.title = `${tr(mod.meta.title)} · AI Classroom`; }
  // Mode tools in the side column: fixed text knows both languages already.
  for (const el of document.querySelectorAll('.side .rich')) if (el._tr?.[getLang()] != null && el._shown !== getLang()) { rerich(el, el._tr[getLang()]); el._shown = getLang(); }
  translateContent(getLang());
});
// A block shown in the other language (stored before the switch): translate what is on screen now.
addEventListener('translate-now', () => translateContent(getLang()));
const done = new Map(); // "lang|source" → translation, so pages rebuilt on every visit are not translated twice

/** AI-written blocks already on screen: use a stored translation, or ask the AI in small batches. */
async function translateContent(to) {
  const blocks = [...view.querySelectorAll('.rich')].filter((el) => el._tr && !el.parentElement.closest('.rich'));
  const todo = [];
  for (const el of blocks) {
    if (el._tr[to] != null) { if (el._shown !== to) { rerich(el, el._tr[to]); el._shown = to; } }
    else if (done.has(`${to}|${Object.values(el._tr)[0]}`)) { el._tr[to] = done.get(`${to}|${Object.values(el._tr)[0]}`); rerich(el, el._tr[to]); el._shown = to; }
    else {
      const src = Object.values(el._tr)[0];
      if (src.trim()) todo.push({ el, src });
    }
  }
  if (!todo.length) return;
  toast(to === 'en' ? 'Đang dịch nội dung đã có sang tiếng Anh…' : 'Đang dịch nội dung đã có sang tiếng Việt…');
  // Batches of ≤ 30 items / 6000 characters; skip a single block too long to translate.
  const batches = [[]];
  let size = 0;
  for (const item of todo) {
    if (item.src.length > 6000) continue;
    if (batches.at(-1).length >= 30 || size + item.src.length > 6000) { batches.push([]); size = 0; }
    batches.at(-1).push(item); size += item.src.length;
  }
  try {
    for (const batch of batches.filter((b) => b.length)) {
      if (getLang() !== to) return; // switched again meanwhile
      const d = await ai('translate', { items: batch.map((b) => b.src), to });
      batch.forEach((b, i) => {
        const text = d.items?.[i];
        if (typeof text !== 'string') return;
        b.el._tr[to] = text;
        done.set(`${to}|${b.src}`, text);
        if (getLang() === to) { rerich(b.el, text); b.el._shown = to; }
      });
    }
  } catch (e) {
    toast(e.message || 'Không dịch được nội dung cũ. Nội dung mới sẽ theo ngôn ngữ đã chọn.');
  }
}
