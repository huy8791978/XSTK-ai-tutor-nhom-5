// Pure profile analytics (unit-tested). Sessions: { serial, at, feature, topic, score (0-10|null), mistakes: [{topic,type,detail}] }
import { dec } from './i18n.js';

export const FEATURES = {
  tutor: 'Chấm bài', concept: 'Lí thuyết', theorem: 'Định lí', 'practice-mcq': 'Trắc nghiệm', 'practice-essay': 'Tự luận', quiz: 'Mini-game', oral: 'Vấn đáp', 'lesson-check': 'Kiểm tra bài',
};

const round1 = (x) => Math.round(x * 10) / 10;

/** Vietnamese decimal: 7.5 → "7,5", 10 → "10". */
export const fmtScore = (x) => (x == null || Number.isNaN(x) ? '—' : dec(round1(x)));

export const newSerial = (rand = Math.random) => `XS·${String(Math.floor(rand() * 1e6)).padStart(6, '0')}`;

function tally(items, key) {
  const m = new Map();
  for (const it of items) { const k = (it[key] || 'Khác').trim(); m.set(k, (m.get(k) || 0) + 1); }
  return [...m].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'vi'));
}

export function summarize(sessions = []) {
  const scored = sessions.filter((s) => typeof s.score === 'number' && Number.isFinite(s.score));
  const mistakes = sessions.flatMap((s) => (s.mistakes || []).map((m) => ({ ...m, serial: s.serial, at: s.at, feature: s.feature })));

  const topicMap = new Map();
  for (const s of scored) {
    const t = topicMap.get(s.topic) || { name: s.topic || 'Khác', total: 0, n: 0 };
    t.total += s.score; t.n += 1; topicMap.set(s.topic, t);
  }
  const topics = [...topicMap.values()].map((t) => ({ name: t.name, n: t.n, avg: round1(t.total / t.n) })).sort((a, b) => a.avg - b.avg);

  return {
    n: sessions.length,
    avg: scored.length ? round1(scored.reduce((a, s) => a + s.score, 0) / scored.length) : null,
    mistakeCount: mistakes.length,
    errorTypes: tally(mistakes, 'type'),
    errorTopics: tally(mistakes, 'topic'),
    topics,
    trend: scored.slice(-12).map((s) => ({ serial: s.serial, at: s.at, score: s.score, feature: s.feature })),
    recent: mistakes.slice(-10).reverse(),
  };
}

/** Per intelligence (bản /v2/: each session records the mode it was done in; older ones are «khong-ro»). */
export function byMI(sessions = []) {
  const m = new Map();
  for (const x of sessions) {
    const k = x.mi || 'khong-ro', r = m.get(k) || { mi: k, n: 0, total: 0, scored: 0, low: 0, mistakes: 0 };
    r.n++; r.mistakes += x.mistakes?.length || 0;
    if (typeof x.score === 'number') { r.total += x.score; r.scored++; if (x.score < 5) r.low++; }
    m.set(k, r);
  }
  return [...m.values()].map(({ mi, n, total, scored, low, mistakes }) => ({ mi, n, avg: scored ? round1(total / scored) : null, low, mistakes }));
}

/** Compact payload for the AI profile analysis (keeps tokens low). */
export function insightPayload(sessions) {
  const s = summarize(sessions);
  return JSON.stringify({
    soPhien: s.n, diemTB: s.avg, theoTriTue: byMI(sessions), loaiLoi: s.errorTypes, chuDeLoi: s.errorTopics, diemTheoChuDe: s.topics,
    loiGanDay: sessions.flatMap((x) => (x.mistakes || []).map((m) => `${m.topic} | ${m.type} | ${m.detail}`)).slice(-40),
  });
}

/** Per feature: sessions, average score, sessions under 5 points, mistakes logged. Order follows FEATURES. */
export function byFeature(sessions = []) {
  return Object.keys(FEATURES).map((f) => {
    const ss = sessions.filter((s) => s.feature === f), scored = ss.filter((s) => typeof s.score === 'number');
    return {
      feature: f, name: FEATURES[f], n: ss.length,
      avg: scored.length ? round1(scored.reduce((a, s) => a + s.score, 0) / scored.length) : null,
      low: scored.filter((s) => s.score < 5).length,
      mistakes: ss.reduce((a, s) => a + (s.mistakes?.length || 0), 0),
    };
  }).filter((r) => r.n);
}

const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };

/**
 * Profile stamps: sessions logged, days in a row with at least one session (ending today, or yesterday if nothing
 * yet today), and topics mastered (≥ 2 graded sessions averaging ≥ 8) out of `topics`.
 */
export function stamps(sessions = [], topics = [], now = Date.now()) {
  const days = new Set(sessions.map((s) => dayKey(s.at)));
  const d = new Date(now);
  if (!days.has(dayKey(d))) d.setDate(d.getDate() - 1);
  let streak = 0;
  while (days.has(dayKey(d))) { streak += 1; d.setDate(d.getDate() - 1); }
  const mastered = summarize(sessions).topics.filter((t) => t.n >= 2 && t.avg >= 8 && topics.includes(t.name)).length;
  return { n: sessions.length, streak, mastered, total: topics.length };
}
