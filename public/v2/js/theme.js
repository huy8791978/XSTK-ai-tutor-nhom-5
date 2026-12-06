// Light / dark theme (bản /v2/). Each mode has its own default (Logic, Âm nhạc, Xã hội are dark) and remembers the
// student's own pick per mode; index.html applies it before the first paint. Kept apart from the main site's choice.
export const DARK_MODES = ['logic', 'am-nhac', 'giao-tiep'];
const key = () => `xstk.v2.theme.${document.documentElement.dataset.mode || 'goc'}`;

export const getTheme = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

/** The theme a mode opens in: the student's pick for it, else the mode's own, else (original look) the system's. */
export function themeFor(mode) {
  let picked = null;
  try { picked = localStorage.getItem(`xstk.v2.theme.${mode || 'goc'}`); } catch { /* private mode */ }
  if (picked === 'dark' || picked === 'light') return picked;
  if (mode) return DARK_MODES.includes(mode) ? 'dark' : 'light';
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function setTheme(t, remember = true) {
  document.documentElement.dataset.theme = t;
  if (remember) try { localStorage.setItem(key(), t); } catch { /* private mode: this visit only */ }
  paint();
  dispatchEvent(new Event('themechange')); // canvases and the mind map read their inks from CSS again
}

export function paint() {
  const dark = getTheme() === 'dark';
  // Browser bar = the rail colour of the current mode and theme.
  const rail = getComputedStyle(document.documentElement).getPropertyValue('--rail').trim();
  if (rail) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', rail);
  const b = document.querySelector('[data-theme-toggle]');
  if (!b) return;
  b.setAttribute('aria-pressed', String(dark));
  b.setAttribute('aria-label', dark ? 'Chuyển sang giao diện sáng' : 'Chuyển sang giao diện tối');
  b.title = b.getAttribute('aria-label');
}

export function initTheme() {
  paint();
  document.querySelector('[data-theme-toggle]')?.addEventListener('click', () => setTheme(getTheme() === 'dark' ? 'light' : 'dark'));
}
