// The student's ticket for today: start lesson 1, go on with the next one, or review what is due. On the home page and
// on a profile with nothing in it yet. What to offer is decided in path.js (homeState); nothing here calls the AI.
import { h } from './ui.js';
import { load } from './profile.js';
import { homeState } from './path.js';
import { name, meter } from './views/path.js';
import { getState } from './views/spaced.js';

export const today = () => homeState(load().sessions, getState());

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
