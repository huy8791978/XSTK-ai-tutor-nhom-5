// Bản /v2/: XP, the study streak and the virtual tree, all from one log kept in this browser.
// award() is called when a part is finished (a deck, a game, a Pomodoro, a graded exercise, a lesson page).
const KEY = 'xstk.v2.progress';
const read = () => { try { const p = JSON.parse(localStorage.getItem(KEY)); return p && typeof p.days === 'object' ? p : null; } catch { return null; } };
let state = read() || { xp: 0, days: {}, once: {} };

export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Consecutive days with any XP, ending today (or yesterday: a streak is not lost before the day is over). */
export function streakOf(days, now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days[dayKey(d)]) d.setDate(d.getDate() - 1);
  let n = 0;
  while (days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

/** Tree stages: total XP needed for each (0 = a seed). */
export const STAGES = [0, 20, 50, 100, 170, 260, 380, 530, 720, 950];
export const stageOf = (xp) => STAGES.filter((t) => xp >= t).length - 1;
/** XP level bar: 200 XP per level. */
export const levelOf = (xp) => ({ level: Math.floor(xp / 200) + 1, into: xp % 200, need: 200 });

export const getProgress = () => ({ xp: state.xp, streak: streakOf(state.days), tree: state.tree || 0, stage: stageOf(state.tree || 0), today: state.days[dayKey()] || 0 });

/**
 * Add XP. onceKey: award at most once per day for that key (a lesson page visited twice counts once).
 * Returns the XP actually added.
 */
export function award(xp, onceKey) {
  const today = dayKey();
  if (onceKey) {
    const k = `${today}|${onceKey}`;
    if (state.once[k]) return 0;
    state.once = Object.fromEntries(Object.entries(state.once).filter(([key]) => key.startsWith(today))); // keep only today's
    state.once[k] = 1;
  }
  state.xp += xp;
  state.days[today] = (state.days[today] || 0) + xp;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: this visit only */ }
  dispatchEvent(new CustomEvent('progresschange', { detail: { xp } }));
  return xp;
}
/** Tree points: earned only with the features of the Thiên nhiên mode (js/studio/nature.js, app.js page visits). */
export function growTree(pts, onceKey) {
  const today = dayKey(), k = `${today}|tree|${onceKey}`;
  if (onceKey && state.once[k]) return 0;
  if (onceKey) state.once[k] = 1;
  state.tree = (state.tree || 0) + pts;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode: this visit only */ }
  dispatchEvent(new CustomEvent('progresschange', { detail: { tree: pts } }));
  return pts;
}
/** After an import from another device. */
export function reloadProgress() { state = read() || { xp: 0, days: {}, once: {} }; dispatchEvent(new CustomEvent('progresschange', { detail: { xp: 0 } })); }
