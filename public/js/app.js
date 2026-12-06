// Hash router + shell wiring.
import { rosette } from './viz.js';
import { load } from './profile.js';
import { initI18n, tr, getLang } from './i18n.js';
import { rerich, toast } from './ui.js';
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
import * as estimate from './views/estimate.js';
import * as dist from './views/dist.js';
import { initTheme } from './theme.js';
import { initVoiceCommands } from './voicecmd.js';
import { initEngage } from './engage.js';

const ROUTES = {
  'trang-chu': home, 'cham-bai': tutor, 'ly-thuyet': concept, 'dinh-li': theorem, 'mo-phong': sim, 'bang-tra': tables, 'kiem-dinh': hypothesis, 'uoc-luong': estimate, 'phan-phoi': dist, 'so-lieu': data, 'on-tap': spaced, 'tu-luan': essayPage, 'trac-nghiem': mcqPage, 'mini-game': quiz, 'van-dap': oral,
  'giong-noi': voice, 'cong-thuc': formula, 'thong-ke': mistakes, 'ban-do': mindmap, 'dien-dan': forum, 'ho-so': profile,
};
const routeKey = () => location.hash.slice(1).split('?')[0];
// Phone bottom bar scrolls sideways: fade its right edge until the last item is in view, so it reads as "more →".
const navEl = document.querySelector('.nav');
const navEnd = () => navEl?.classList.toggle('at-end', navEl.scrollLeft + navEl.clientWidth >= navEl.scrollWidth - 2);
navEl?.addEventListener('scroll', navEnd, { passive: true });
addEventListener('resize', navEnd);
// Multiple-intelligence lists (details.mi). On a phone an open list floats above the bottom bar: a tap elsewhere,
// or on one of its links (even the page already open), closes it.
const phone = () => matchMedia('(max-width: 860px)').matches;
const closeLists = () => navEl.querySelectorAll('.mi[open]').forEach((d) => { d.open = false; });
addEventListener('pointerdown', (e) => { if (phone() && !e.target.closest?.('.mi')) closeLists(); });
navEl.addEventListener('click', (e) => { if (phone() && e.target.closest('.mi-list a')) closeLists(); });
const ORDER = Object.keys(ROUTES);
const view = document.querySelector('[data-view]');
const title = document.querySelector('[data-title]');
const lede = document.querySelector('[data-lede]');
const serial = document.querySelector('[data-serial]');
const top = document.querySelector('.top');
const ros = rosette(document.querySelector('.rosette'));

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
  // A feature can sit in several intelligence lists. Phone: the list pops over the page, so shut it once a feature is
  // picked. Computer: if no copy of the current link is in view, open the first list that holds it.
  const cur = [...navEl.querySelectorAll('[aria-current]')], shown = (a) => !a.closest('.mi:not([open])');
  if (phone()) closeLists();
  else if (cur.length && !cur.some(shown)) cur[0].closest('.mi').open = true;
  (cur.find(shown) || cur[0]?.closest('.mi'))?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  navEnd();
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
  if (document.activeElement?.closest?.('.nav')) document.getElementById('main').focus({ preventScroll: true });
  scrollTo({ top: fresh ? 0 : scrollY[key] || 0 });
}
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
go();
initVoiceCommands();

// ---- EN/VI switch without reload: everything on screen stays, and is shown in the new language.
addEventListener('langchange', () => {
  const mod = ROUTES[current];
  if (mod) { title.textContent = mod.meta.title; lede.textContent = mod.meta.lede; document.title = `${tr(mod.meta.title)} · AI Classroom`; }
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
