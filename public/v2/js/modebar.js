// The mode switcher at the top of every page, and everything a mode changes outside the page itself: fonts, theme,
// the side column and the mode's always-on tools (js/studio/*). Switching never reloads: work in progress stays.
import { h, icon } from './ui.js';
import { MI, miOf, getMI, setMI } from './mi.js';
import { themeFor, setTheme } from './theme.js';
import { getProgress, levelOf } from './progress.js';

export const STUDIO = { 'khong-gian': 'spatial', logic: 'logic', 'ngon-ngu': 'lingo', 'am-nhac': 'music', 'van-dong': 'motion', 'giao-tiep': 'social', 'noi-tam': 'zen', 'tu-nhien': 'nature' };
/** The studio module of a mode (cached by the module loader). */
export const studioOf = (id) => (STUDIO[id] ? import(`./studio/${STUDIO[id]}.js`) : Promise.resolve(null));

const fontsLoaded = new Set();
function loadFonts(m) {
  if (!m?.fonts || fontsLoaded.has(m.id)) return;
  fontsLoaded.add(m.id);
  document.head.append(h('link', { rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?${m.fonts}&display=swap` }));
}

let cleanup = null, sideRoute = null;
const side = () => document.querySelector('.side');

/** Apply the current mode everywhere. first: on load (index.html already set theme and mode before paint). */
export async function applyMode(first = false) {
  const id = getMI(), m = miOf(id), root = document.documentElement;
  root.dataset.mode = id || '';
  if (!id) delete root.dataset.mode;
  document.body.dataset.mi = id || ''; // the per-page emphasis rules of the main site still apply
  loadFonts(m);
  if (!first) setTheme(themeFor(id), false); else setTheme(root.dataset.theme, false);
  cleanup?.(); cleanup = null; sideRoute = null;
  paintBar();
  const mod = await studioOf(id);
  if (getMI() !== id) return; // switched again meanwhile
  cleanup = mod?.global?.() || null;
  fillSide();
}

/** Side column: the mode's companion tools next to every page except the home page (which shows them all). */
export async function fillSide() {
  const el = side(), id = getMI(), route = document.body.dataset.page;
  if (!el) return;
  const mod = await studioOf(id);
  if (getMI() !== id) return;
  const show = Boolean(mod?.side) && route !== 'trang-chu';
  el.hidden = !show;
  document.body.classList.toggle('has-side', show);
  if (!show) { el.replaceChildren(); sideRoute = null; return; }
  if (sideRoute === `${id}|${route}`) return;
  sideRoute = `${id}|${route}`;
  el.replaceChildren();
  mod.side(el, route);
}

const bar = h('nav.modebar', { 'aria-label': 'Chế độ học theo đa trí tuệ' });
export function paintBar() {
  const id = getMI(), p = getProgress(), lv = levelOf(p.xp);
  bar.replaceChildren(
    h('div.mb-modes', { role: 'group', 'aria-label': 'Chọn chế độ' },
      MI.map((m) => h('button.mb-mode', { type: 'button', 'data-m': m.id, 'aria-pressed': String(m.id === id), title: `${m.name}: ${m.vibe}`, onclick: () => setMI(m.id) },
        icon(m.icon), h('span', {}, m.short)))),
    h('div.mb-status', {},
      id === 'van-dong' ? h('span.mb-xp', { title: `Cấp ${lv.level}: ${lv.into}/${lv.need} XP` },
        h('b', {}, `${p.streak} ngày`), h('span.xpbar', { role: 'progressbar', 'aria-label': 'XP của cấp này', 'aria-valuemin': 0, 'aria-valuemax': lv.need, 'aria-valuenow': lv.into }, h('i', { style: `transform:scaleX(${lv.into / lv.need})` })), h('small', {}, `${p.xp} XP`)) : ''));
}

export function initModebar() {
  document.querySelector('.top')?.before(bar);
  addEventListener('michange', () => applyMode());
  addEventListener('progresschange', paintBar);
  addEventListener('routechange', fillSide);
  applyMode(true);
}
