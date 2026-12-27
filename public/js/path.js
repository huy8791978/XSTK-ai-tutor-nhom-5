// «Lộ trình 7 bài»: the course outline in order, and how well the student knows each lesson. Pure and unit-tested
// (tests/path.test.mjs). Not the «Lộ trình 2 tuần» of the profile, which the AI writes from the student's mistakes.
import { COURSE } from './course-map.js';
import { reviewQueue } from './review.js';
import { stamps } from './stats.js';

export const LEVELS = ['Chưa học', 'Đã thử', 'Nắm được', 'Thành thạo', 'Vững'];
export const UP = 8, DOWN = 5; // lesson-check score (0-10): from UP the level rises, below DOWN it drops by one

/**
 * topics: practice on these shows the lesson was started. Lesson 7 has none: its topic is shared with lesson 6, so a
 * session there does not say which of the two was studied. practice: the topic its exercises are made from.
 */
export const LESSONS = [
  { n: 1, title: 'Xác suất và công thức tính xác suất', topics: ['Biến cố & xác suất cơ bản', 'Xác suất có điều kiện & Bayes'], practice: 'Biến cố & xác suất cơ bản',
    concepts: ['Biến cố độc lập', 'Xác suất có điều kiện'], theorems: ['Công thức cộng xác suất', 'Công thức Bernoulli', 'Công thức Bayes'], tools: ['mo-phong'] },
  { n: 2, title: 'Biến ngẫu nhiên', topics: ['Biến ngẫu nhiên rời rạc', 'Biến ngẫu nhiên liên tục'], practice: 'Biến ngẫu nhiên rời rạc',
    concepts: ['Biến ngẫu nhiên', 'Hàm mật độ', 'Kì vọng', 'Phương sai'], theorems: [], tools: [] },
  { n: 3, title: 'Một số phân phối thông dụng', topics: ['Phân phối thông dụng'], practice: 'Phân phối thông dụng',
    concepts: ['Phân phối nhị thức', 'Phân phối Poisson', 'Phân phối chuẩn'], theorems: ['Định lí Moivre – Laplace'], tools: ['phan-phoi', 'bang-tra'] },
  { n: 4, title: 'Mẫu ngẫu nhiên và các số đặc trưng của mẫu', topics: ['Mẫu & thống kê mô tả', 'Luật số lớn & định lí giới hạn'], practice: 'Mẫu & thống kê mô tả',
    concepts: ['Mẫu ngẫu nhiên', 'Phương sai mẫu hiệu chỉnh'], theorems: ['Định lí giới hạn trung tâm'], tools: ['so-lieu', 'mo-phong'] },
  { n: 5, title: 'Ước lượng khoảng', topics: ['Ước lượng tham số'], practice: 'Ước lượng tham số',
    concepts: ['Khoảng tin cậy'], theorems: [], tools: ['uoc-luong', 'mo-phong'] },
  { n: 6, title: 'Kiểm định giả thiết', topics: ['Kiểm định giả thuyết'], practice: 'Kiểm định giả thuyết',
    concepts: ['Mức ý nghĩa', 'Miền bác bỏ'], theorems: [], tools: ['kiem-dinh', 'mo-phong'] },
  { n: 7, title: 'So sánh 2 tham số', topics: [], practice: 'Kiểm định giả thuyết',
    concepts: ['So sánh hai tỉ lệ', 'So sánh hai trung bình', 'So sánh hai phương sai'], theorems: [], tools: ['bang-tra'] },
];

const day = (t) => new Date(t).toDateString();

/**
 * Level of every lesson, replayed from the profile's sessions so export and import carry it. A finished check moves it:
 * ≥ UP one level up (to «Nắm được» at least; all right on the first one: «Thành thạo»), < DOWN one down, else no change.
 * A check with a question reported as wrong (/v2/ js/report.js) never lowers the level.
 * «Vững» takes a check passed on a later day than the one that gave «Thành thạo».
 */
export function pathOf(sessions = []) {
  const scored = sessions.filter((s) => typeof s?.score === 'number').sort((a, b) => a.at - b.at);
  return LESSONS.map((l) => {
    let level = 0, rose = '', checks = 0, last = null;
    for (const s of scored) {
      if (s.lesson !== l.n) { if (!s.lesson && l.topics.includes(s.topic)) level = Math.max(level, 1); continue; }
      const from = Math.max(level, 1);
      let to = from;
      if (s.score >= UP) to = from === 1 ? (s.score === 10 && !checks ? 3 : 2) : from === 3 && day(s.at) === rose ? 3 : Math.min(from + 1, 4);
      else if (s.score < DOWN && !s.reported) to = Math.max(from - 1, 1);
      if (to > from) rose = day(s.at);
      level = to; checks += 1; last = { score: s.score, at: s.at };
    }
    return { ...l, level, checks, last, wait: level === 3 && rose === day(Date.now()) };
  });
}

/** Where to go on: the first lesson below «Thành thạo», then the first below «Vững»; null when all are «Vững». */
export const nextLesson = (path) => path.find((x) => x.level < 3) || path.find((x) => x.level < 4) || null;

/**
 * What the home page offers first. kind: 'new' (nothing logged yet) | 'due' (a topic to review today) | 'learning' |
 * 'done' (all 7 «Vững»). review: the schedule of js/review.js. A profile can come from an imported file: skip broken rows.
 */
export function homeState(sessions, review, now = Date.now()) {
  const rows = (Array.isArray(sessions) ? sessions : []).filter((s) => s && typeof s === 'object')
    .map((s) => ({ ...s, mistakes: (Array.isArray(s.mistakes) ? s.mistakes : []).filter((m) => typeof m?.topic === 'string') }));
  const lesson = nextLesson(pathOf(rows)), due = reviewQueue(rows, review || {}, now).filter((x) => x.isDue).length;
  return { kind: !rows.length ? 'new' : due ? 'due' : lesson ? 'learning' : 'done', lesson, due, streak: stamps(rows, [], now).streak };
}

/** The sections of a lesson in the course outline, which its check must cover. */
export function scopeOf(n) {
  const part = COURSE.split(/^## /m).find((x) => x.startsWith(`Bài ${n}:`)) || '';
  return [...part.matchAll(/^#{3,4} (.+)$/gm)].map((m) => m[1]).filter((x) => !/đọc thêm|Ghi chú|Khái niệm$/.test(x));
}

/** The 5 questions of a check, or null when the AI sent fewer or broken ones. */
export function validSet(d) {
  const qs = (Array.isArray(d?.questions) ? d.questions : []).filter((q) => q?.prompt && Array.isArray(q.options) && q.options.length === 4 && Number.isInteger(+q.answer) && +q.answer >= 0 && +q.answer < 4).slice(0, 5);
  return qs.length === 5 ? qs : null;
}

/** Values handed over in the address, «#ly-thuyet?hoc=Kì vọng&chu-de=…», when `route` is the page being opened. */
export function linkParams(route) {
  const [r, q] = location.hash.slice(1).split('?');
  return r === route && q ? Object.fromEntries(new URLSearchParams(q)) : {};
}
