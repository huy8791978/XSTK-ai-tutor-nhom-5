// Learning profile, stored only in this browser (localStorage). Export/import moves it between devices.
import { newSerial } from './stats.js';
import { getMI } from './mi.js';

const KEY = 'xstk.profile.v1';
let cache;

export function load() {
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(KEY)); } catch { cache = null; }
  if (!cache || !Array.isArray(cache.sessions)) cache = { id: newSerial(), created: Date.now(), sessions: [], insight: null };
  return cache;
}

function save() {
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* private mode / full: keep in memory */ }
  dispatchEvent(new Event('profile-change'));
}

/** Log a graded activity; returns its serial. */
export function addSession({ feature, topic, score, lesson, mistakes = [] }) {
  const p = load();
  const serial = newSerial();
  p.sessions.push({
    serial, at: Date.now(), feature, topic: topic || 'Khác', lesson, // lesson: number of the lesson a check belongs to (js/path.js)
    mi: getMI() || undefined, // the intelligence mode it was done in (bản /v2/)
    score: Number.isFinite(+score) ? Math.max(0, Math.min(10, +score)) : null,
    mistakes: (mistakes || []).filter((m) => m && (m.detail || m.type)).slice(0, 12),
  });
  // Lesson checks decide the mastery levels: drop the oldest ordinary session first.
  while (p.sessions.length > 400) p.sessions.splice(Math.max(0, p.sessions.findIndex((s) => !s.lesson)), 1);
  save();
  return serial;
}

/** «Câu này sai» (js/report.js): the question no longer counts as a mistake, and its check cannot lower a level. */
export function reportMistake(serial, detail) {
  const s = load().sessions.find((x) => x.serial === serial);
  if (!s) return;
  s.reported = true; s.mistakes = s.mistakes.filter((m) => m.detail !== detail);
  save();
}

/** The spaced-review schedule (js/review.js), kept next to the profile. */
const RKEY = 'xstk.review.v1';
export const reviewState = () => { try { return JSON.parse(localStorage.getItem(RKEY)) || {}; } catch { return {}; } };
export const saveReviewState = (s) => { try { localStorage.setItem(RKEY, JSON.stringify(s)); } catch { /* private mode: schedule lasts this visit */ } };

export function setInsight(data) { load().insight = { at: Date.now(), data }; save(); }

export function exportFile() {
  const blob = new Blob([JSON.stringify(load(), null, 2)], { type: 'application/json' });
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: `ho-so-xstk-${load().id.replace(/\W/g, '')}.json` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export async function importFile(file) {
  const data = JSON.parse(await file.text());
  if (!data || !Array.isArray(data.sessions)) throw new Error('Tệp không phải hồ sơ AI Classroom.');
  cache = { id: String(data.id || newSerial()), created: data.created || Date.now(), sessions: data.sessions, insight: data.insight || null };
  save();
}

export function reset() { cache = { id: newSerial(), created: Date.now(), sessions: [], insight: null }; save(); }
