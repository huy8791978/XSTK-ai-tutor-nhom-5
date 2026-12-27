// Vietnamese ⇄ English. Views are written in Vietnamese; in English mode a MutationObserver swaps every
// known UI string (text, placeholder, title, aria-label) via en.js, and the AI is asked to answer in English.
// AI-written content (.rich), formulas and the formula editor are never touched.
const KEY = 'xstk.lang';
let lang = (() => { try { return localStorage.getItem(KEY) === 'en' ? 'en' : 'vi'; } catch { return 'vi'; } })();
export const getLang = () => lang;
/** A number as text: decimal comma in Vietnamese, decimal point in English. */
export const dec = (x, l = lang) => (l === 'en' ? String(x) : String(x).replace('.', ','));

let en = null;
/** The English strings: needed before anything is shown in English. Rejects when they cannot be loaded. */
export const loadEn = async () => { en ??= await import('./en.js'); };
/** English for a fixed string; the string itself while English is not loaded or it is not a fixed string. */
export const t = (s) => (en ? en.t(s) : s);

const SKIP = '.rich, .katex, math-field, script, style, .ML__keyboard, .markmap';
const ATTRS = ['placeholder', 'title', 'aria-label'];
// What each node said before we translated it, so switching back restores the exact Vietnamese text.
const TEXT = new WeakMap();  // text node → { vi, en }
const ATTR = new WeakMap();  // element  → { [attr]: { vi, en } }

const swapText = (n) => {
  const was = TEXT.get(n);
  if (lang === 'en') {
    if (was && n.nodeValue === was.en) return;
    const en = t(n.nodeValue);
    if (en !== n.nodeValue) { TEXT.set(n, { vi: n.nodeValue, en }); n.nodeValue = en; }
  } else if (was && n.nodeValue === was.en) n.nodeValue = was.vi;
};
const swapAttr = (el, a) => {
  const v = el.getAttribute(a), all = ATTR.get(el) || {}, was = all[a];
  if (lang === 'en') {
    if (was && v === was.en) return;
    const en = t(v);
    if (en !== v) { all[a] = { vi: v, en }; ATTR.set(el, all); el.setAttribute(a, en); }
  } else if (was && v === was.en) el.setAttribute(a, was.vi);
};

function translate(root) {
  if (root.nodeType === 3) { if (!root.parentElement?.closest(SKIP)) swapText(root); return; }
  if (root.nodeType !== 1 || root.closest(SKIP)) return;
  for (const el of [root, ...root.querySelectorAll('*')]) {
    if (el.closest(SKIP)) continue;
    // Keep Vietnamese option values (topics are matched server-side) while showing English text.
    if (el.tagName === 'OPTION' && !el.hasAttribute('value')) el.setAttribute('value', el.textContent);
    for (const a of ATTRS) if (el.hasAttribute(a)) swapAttr(el, a);
    for (const n of el.childNodes) if (n.nodeType === 3) swapText(n);
  }
}

const btn = () => document.querySelector('[data-lang-toggle]');
function paintButton() {
  const b = btn();
  if (!b) return;
  b.textContent = lang === 'en' ? 'VI' : 'EN';
  b.setAttribute('lang', lang === 'en' ? 'vi' : 'en');
  b.setAttribute('aria-label', lang === 'en' ? 'VI: Chuyển sang tiếng Việt' : 'EN: Switch to English');
}

/**
 * Switch language in place: no reload, so everything on screen stays. Interface text flips both ways here;
 * listeners of "langchange" (app.js) re-render page titles and translate the AI-written content.
 */
let asked = 0;
export async function setLang(l) {
  const mine = ++asked;
  if (l === lang) return;
  if (l === 'en') try { await loadEn(); } catch { dispatchEvent(new Event('langerror')); return; }
  if (mine !== asked) return; // pressed again meanwhile
  try { localStorage.setItem(KEY, l); } catch { /* private mode: this page only */ }
  lang = l;
  document.documentElement.lang = l;
  paintButton();
  translate(document.body);
  dispatchEvent(new CustomEvent('langchange', { detail: l }));
}

/** Wire the EN/VI button and keep newly rendered UI in the current language. */
export function initI18n() {
  paintButton();
  btn()?.addEventListener('click', () => setLang(lang === 'en' ? 'vi' : 'en'));
  document.documentElement.lang = lang;
  if (lang === 'en') translate(document.body);
  new MutationObserver((list) => {
    if (lang !== 'en') return;
    for (const m of list) {
      if (m.type === 'childList') m.addedNodes.forEach(translate);
      else translate(m.target);
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}

/** t() only in English mode; use for strings set outside the observed DOM (document.title) or rendered as .rich. */
export const tr = (s) => (lang === 'en' ? t(s) : s);
