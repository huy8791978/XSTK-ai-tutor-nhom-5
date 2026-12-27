// Hash router + shell wiring.
import { rosette } from './viz.js';
import { load } from './profile.js';
import { initI18n, tr, getLang } from './i18n.js';
import { h, icon, rerich, toast } from './ui.js';
import { getMI, miOf, TOOLS } from './mi.js';
import { initModebar } from './modebar.js';
import { chooseMode } from './vibe.js';
import { award, growTree } from './progress.js';
import * as cheatsheet from './views/cheatsheet.js';
import { ai } from './api.js';
import * as tutor from './views/tutor.js';
import { concept, theorem } from './views/lesson.js';
import { essayPage, mcqPage } from './views/practice.js';
import * as voice from './views/voice.js';
import * as formula from './views/formula.js';
import * as mistakes from './views/mistakes.js';
import * as forum from './views/forum.js';
import * as oral from './views/oral.js';
import * as mindmap from './views/mindmap.js';
import * as quiz from './views/quiz.js';
import * as profile from './views/profile.js';
import * as home from './views/home.js';
import * as sim from './views/sim.js';
import * as tables from './views/tables.js';
import * as hypothesis from './views/hypothesis.js';
import * as data from './views/data.js';
import * as spaced from './views/spaced.js';
import * as path from './views/path.js';
import * as estimate from './views/estimate.js';
import * as dist from './views/dist.js';
import { initTheme } from './theme.js';
import { initVoiceCommands } from './voicecmd.js';
import { initEngage } from './engage.js';

const ROUTES = {
  'trang-chu': home, 'lo-trinh': path, 'cham-bai': tutor, 'ly-thuyet': concept, 'dinh-li': theorem, 'mo-phong': sim, 'bang-tra': tables, 'kiem-dinh': hypothesis, 'uoc-luong': estimate, 'phan-phoi': dist, 'so-lieu': data, 'on-tap': spaced, 'tu-luan': essayPage, 'trac-nghiem': mcqPage, 'mini-game': quiz, 'van-dap': oral,
  'tom-tat': cheatsheet, 'giong-noi': voice, 'cong-thuc': formula, 'thong-ke': mistakes, 'ban-do': mindmap, 'dien-dan': forum, 'ho-so': profile,
};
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
    // The mode's own tools (bản /v2/), only while that mode is on.
    const tools = (TOOLS[m.id] || []).map(([tid, label]) => h('a', { href: `#trang-chu?cong-cu=${tid}`, 'data-tool': tid }, icon(m.icon), h('span.full', {}, label)));
    navEl.querySelector(`a[data-route="${m.routes.at(-1)}"]`)?.after(h('p.nav-g.mi-g', {}, 'Công cụ của bạn'), ...tools);
  }
  markNav(); paintTabs(current);
}
const ORDER = Object.keys(ROUTES);
const view = document.querySelector('[data-view]');
const title = document.querySelector('[data-title]');
const lede = document.querySelector('[data-lede]');
const serial = document.querySelector('[data-serial]');
const top = document.querySelector('.top');
const rosEl = document.querySelector('.rosette');
const ros = rosEl ? rosette(rosEl) : { reseed() {} }; // /v2/ draws the rail per mode, without the rosette

function go() {
  // No page in the address (the bare site link): always the home page.
  const key = ROUTES[routeKey()] ? routeKey() : 'trang-chu';
  document.body.dataset.page = key; // not data-route: that name marks the nav links
  const mod = ROUTES[key];
  document.querySelectorAll('[data-route]').forEach((a) => (a.dataset.route === key ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  document.querySelector('.profile-btn').hidden = key === 'ho-so';
  top.dataset.g = document.querySelector(`.nav [data-route="${key}"]`)?.dataset.g || ''; // header picture of the menu group (none on home)
  title.textContent = mod.meta.title; lede.textContent = mod.meta.lede;
  document.title = `${tr(mod.meta.title)} · AI Classroom`;
  document.querySelector('.nav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  paintTabs(key);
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
  ros.reseed(ORDER.indexOf(key));
  if (document.activeElement?.closest?.('.nav, .tabs')) document.getElementById('main').focus({ preventScroll: true });
  scrollTo({ top: fresh ? 0 : scrollY[key] || 0 });
  if (LEARN.has(key)) award(5, key); // opening a lesson or exercise page: once per page per day
  if (getMI() === 'tu-nhien' && ['so-lieu', 'phan-phoi', 'mo-phong'].includes(key)) growTree(5, key); // the tree grows only with Thiên nhiên features
  dispatchEvent(new CustomEvent('routechange', { detail: key }));
}
const LEARN = new Set(['lo-trinh', 'ly-thuyet', 'dinh-li', 'ban-do', 'mo-phong', 'tom-tat', 'tu-luan', 'trac-nghiem', 'mini-game', 'kiem-dinh', 'uoc-luong', 'so-lieu', 'van-dap', 'on-tap']);
const FRESH = new Set(['dien-dan', 'thong-ke', 'ho-so']);
// Offline: cache the app shell so lessons, the mind map, tables and simulations open without a network.
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
const panes = {}, scrollY = {};
let current = null;

const paintSerial = () => { serial.textContent = `SERI ${load().id}`; };
addEventListener('hashchange', go);
addEventListener('profile-change', paintSerial);
paintSerial();
initI18n();
initTheme();
initEngage();
applyNav();
addEventListener('michange', applyNav);
initModebar();
go();
initVoiceCommands();
if (!getMI()) chooseMode(); // first visit: the student must pick an intelligence
// A graded exercise saved to the profile: +20 XP (the tree grows, the streak counts the day).
let sessions = load().sessions.length;
addEventListener('profile-change', () => { const n = load().sessions.length; if (n > sessions) award(20); sessions = n; });

// ---- EN/VI switch without reload: everything on screen stays, and is shown in the new language.
addEventListener('langchange', () => {
  const mod = ROUTES[current];
  if (mod) { title.textContent = mod.meta.title; lede.textContent = mod.meta.lede; document.title = `${tr(mod.meta.title)} · AI Classroom`; }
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
