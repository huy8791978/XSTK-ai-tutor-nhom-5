// The mode switcher at the top of every page, and everything a mode changes outside the page itself: theme,
// the side column and the mode's always-on tools (js/studio/*). Switching never reloads: work in progress stays.
import { h, icon } from './ui.js';
import { miOf, getMI } from './mi.js';
import { chooseMode } from './vibe.js';
import { themeFor, setTheme } from './theme.js';
import { getProgress, levelOf } from './progress.js';

export const STUDIO = { 'khong-gian': 'spatial', logic: 'logic', 'ngon-ngu': 'lingo', 'am-nhac': 'music', 'van-dong': 'motion', 'giao-tiep': 'social', 'noi-tam': 'zen', 'tu-nhien': 'nature' };
/** The studio module of a mode (cached by the module loader). */
export const studioOf = (id) => (STUDIO[id] ? import(`./studio/${STUDIO[id]}.js`) : Promise.resolve(null));

let cleanup = null, sideRoute = null;
const side = () => document.querySelector('.side');

/** Apply the current mode everywhere. first: on load (index.html already set theme and mode before paint). */
export async function applyMode(first = false) {
  const id = getMI(), root = document.documentElement;
  root.dataset.mode = id || '';
  if (!id) delete root.dataset.mode;
  document.body.dataset.mi = id || ''; // the per-page emphasis rules of the main site still apply
  if (!first) setTheme(themeFor(id), false); else setTheme(root.dataset.theme, false);
  cleanup?.(); cleanup = null; sideRoute = null;
  paintBar();
  const mod = await studioOf(id);
  if (getMI() !== id) return; // switched again meanwhile
  cleanup = mod?.global?.() || null;
  fillSide();
}

// On a wide screen the side column takes 40% of the width: open by itself only where one reads or works on a problem
// (Nội tâm keeps its journal everywhere). The student's own choice, per page, wins. Narrow screens show it below the page.
const WORK = ['ly-thuyet', 'dinh-li', 'cham-bai', 'trac-nghiem', 'tu-luan', 'kiem-dinh', 'uoc-luong', 'phan-phoi', 'bang-tra', 'so-lieu'];
const OKEY = 'xstk.v2.side';
const picks = () => { try { return JSON.parse(localStorage.getItem(OKEY)) || {}; } catch { return {}; } };
const sideOpen = (id, route) => picks()[route] ?? (id === 'noi-tam' || WORK.includes(route));
function toggleSide() {
  const route = document.body.dataset.page, open = !document.body.classList.contains('has-side');
  try { localStorage.setItem(OKEY, JSON.stringify({ ...picks(), [route]: open })); } catch { /* private mode: this visit only */ }
  document.body.classList.toggle('has-side', open);
  paintBar();
  bar.querySelector('.mb-side')?.focus();
}

/** Side column: the mode's companion tools next to every page except the home page (which shows them all). */
export async function fillSide() {
  const el = side(), id = getMI(), route = document.body.dataset.page;
  if (!el) return;
  const mod = await studioOf(id);
  if (getMI() !== id) return;
  const show = Boolean(mod?.side) && route !== 'trang-chu';
  el.hidden = !show;
  document.body.classList.toggle('has-side', show && sideOpen(id, route));
  paintBar();
  if (!show) { el.replaceChildren(); sideRoute = null; return; }
  if (sideRoute === `${id}|${route}`) return;
  sideRoute = `${id}|${route}`;
  el.replaceChildren();
  mod.side(el, route);
}

// index.html ships an empty placeholder so the header does not jump when the bar fills in.
const bar = document.querySelector('nav.modebar') || h('nav.modebar', { 'aria-label': 'Chế độ học theo đa trí tuệ' });
export function paintBar() {
  const id = getMI(), p = getProgress(), lv = levelOf(p.xp);
  const m = miOf(id), open = document.body.classList.contains('has-side');
  bar.replaceChildren(
    m ? h('p.mb-cur', {}, icon(m.icon), h('span', {}, 'Trí tuệ của bạn: '), h('b', {}, m.name), h('button.mb-change', { type: 'button', onclick: () => chooseMode(true) }, 'Đổi')) : '',
    h('div.mb-status', {},
      id === 'van-dong' ? h('span.mb-xp', { title: `Cấp ${lv.level}: ${lv.into}/${lv.need} XP` },
        h('b', {}, `${p.streak} ngày`), h('span.xpbar', { role: 'progressbar', 'aria-label': 'XP của cấp này', 'aria-valuemin': 0, 'aria-valuemax': lv.need, 'aria-valuenow': lv.into }, h('i', { style: `transform:scaleX(${lv.into / lv.need})` })), h('small', {}, `${p.xp} XP`)) : '',
      side()?.hidden === false ? h('button.mb-side', { type: 'button', 'aria-expanded': String(open), 'aria-controls': 'side', onclick: toggleSide }, open ? 'Ẩn công cụ' : 'Hiện công cụ') : ''));
}

// Side column width: drag the handle (or ←/→ on it); remembered in this browser.
const WKEY = 'xstk.v2.sidew';
function sideHandle() {
  const handle = document.querySelector('.side-handle'), stage = document.querySelector('.stage');
  if (!handle || !stage) return;
  const tell = (w) => { handle.setAttribute('aria-valuemin', 280); handle.setAttribute('aria-valuemax', Math.max(w, Math.round(stage.clientWidth * 0.65))); handle.setAttribute('aria-valuenow', w); };
  const set = (px) => {
    const w = Math.round(Math.max(280, Math.min(stage.clientWidth * 0.65, px)));
    document.documentElement.style.setProperty('--side-w', `${w}px`); tell(w);
    try { localStorage.setItem(WKEY, String(w)); } catch { /* private mode */ }
  };
  const saved = Number(localStorage.getItem(WKEY));
  if (saved) document.documentElement.style.setProperty('--side-w', `${saved}px`);
  tell(saved || parseInt(getComputedStyle(document.documentElement).getPropertyValue('--side-w'), 10) || 380);
  handle.addEventListener('pointerdown', (e) => {
    handle.setPointerCapture(e.pointerId); handle.classList.add('dragging'); document.body.classList.add('side-resizing');
    const move = (ev) => set(stage.getBoundingClientRect().right - ev.clientX - 10);
    const up = () => { handle.classList.remove('dragging'); document.body.classList.remove('side-resizing'); handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', up); };
    handle.addEventListener('pointermove', move); handle.addEventListener('pointerup', up);
  });
  handle.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    set(document.querySelector('.side').getBoundingClientRect().width + (e.key === 'ArrowLeft' ? 40 : -40));
  });
}

export function initModebar() {
  sideHandle();
  document.querySelector('.top')?.before(bar);
  addEventListener('michange', () => applyMode());
  addEventListener('progresschange', paintBar);
  addEventListener('routechange', fillSide);
  applyMode(true);
}
