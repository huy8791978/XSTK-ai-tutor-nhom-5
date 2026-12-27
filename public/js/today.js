// The student's ticket for today: start lesson 1, go on with the next one, or review what is due. On the home page and
// on a profile with nothing in it yet. What to offer is decided in path.js (homeState); nothing here calls the AI.
import { h } from './ui.js';
import { homeState, LEVELS } from './path.js';
import { load as profile, reviewState } from './profile.js';

export const today = () => homeState(profile().sessions, reviewState());

/** A lesson's name and its mastery level, also used by views/path.js. */
export const name = (l) => h('span', {}, h('span', {}, `Bài ${l.n}`), ': ', h('span', {}, l.title));
export const meter = (level) => h('span.lv', { 'data-lv': level }, h('span.lv-bar', { 'aria-hidden': 'true' }, [1, 2, 3, 4].map((i) => h(`i${i <= level ? '.on' : ''}`))), h('b', {}, LEVELS[level]));

const btn = (route, text, main) => h(`a.btn${main ? '.btn-primary' : ''}`, { href: `#${route}` }, text);

function paint(el) {
  const { kind, lesson, due, streak } = today();
  el.replaceChildren(
    h('div', {},
      h('h2', {}, h('span', {}, kind === 'new' ? 'Bắt đầu' : lesson ? 'Học tiếp' : 'Cả 7 bài đều «Vững»'), lesson ? [' · ', name(lesson)] : null),
      kind === 'new' ? h('p.muted', {}, 'Đi lần lượt 7 bài của đề cương. Mỗi bài có lí thuyết, bài luyện tập và một bài kiểm tra 5 câu.')
        : h('p.today-facts', {}, lesson ? meter(lesson.level) : h('span', {}, 'Chúc mừng bạn đã đi hết lộ trình.'),
          streak ? h('span', {}, `${streak} ngày học liên tiếp`) : null, due ? h('b', {}, `${due} chủ đề đến hạn ôn`) : null)),
    h('div.btn-row', {},
      kind === 'new' ? [btn('lo-trinh', 'Bắt đầu Bài 1', true), btn('cham-bai', 'Chấm bài đầu tiên')]
        : kind === 'due' ? [btn('on-tap', 'Ôn ngay', true), lesson ? btn('lo-trinh', 'Tiếp tục học') : null]
          : kind === 'learning' ? btn('lo-trinh', 'Tiếp tục học', true) : btn('mini-game', 'Chơi mini-game', true)));
}

export function todayCard() {
  const el = h('section.panel.ticket.path-head.today', { 'aria-label': 'Hôm nay' });
  paint(el);
  return el;
}
// A page stays in place while you are elsewhere: refresh its card after new results and on every page change.
for (const ev of ['profile-change', 'hashchange']) addEventListener(ev, () => document.querySelectorAll('.today').forEach(paint));
