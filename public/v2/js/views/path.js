// «Lộ trình 7 bài»: which lesson to study next, what to do in it, and its mastery level (rules in js/path.js).
// A lesson check is 5 questions in one AI call, graded here, with no hints; an unfinished one is kept across reloads.
import { h, icon, rich, run, casio, toast, smooth } from '../ui.js';
import { ai } from '../api.js';
import { load, addSession, reportMistake } from '../profile.js';
import { reportButton } from '../report.js';
import { name, meter } from '../today.js';
import { fmtScore } from '../stats.js';
import { TOPICS } from '../topics.js';
import { chart } from '../viz.js';
import { tr as t0 } from '../i18n.js';
import { pathOf, nextLesson, scopeOf, validSet } from '../path.js';

export const meta = { title: 'Lộ trình 7 bài', lede: 'Đi lần lượt 7 bài của đề cương môn học và xem bạn đã nắm mỗi bài tới mức nào.\nMức chỉ tăng khi bạn đạt bài kiểm tra của bài đó; bài nào cũng mở được ngay.' };

const TOOLS = { 'mo-phong': 'Phòng mô phỏng', 'phan-phoi': 'Máy tính phân phối', 'bang-tra': 'Bảng tra phân phối', 'so-lieu': 'Thống kê mô tả', 'uoc-luong': 'Ước lượng khoảng', 'kiem-dinh': 'Kiểm định giả thuyết' };
const NEED = [
  'Học các mục trong bài rồi làm bài kiểm tra. Đạt từ 8/10 là lên «Nắm được», đúng cả 5 câu ngay lần đầu là lên «Thành thạo».',
  'Làm bài kiểm tra đạt từ 8/10 để lên «Nắm được».',
  'Đạt thêm một bài kiểm tra từ 8/10 để lên «Thành thạo».',
  'Kiểm tra lại vào một ngày khác, đạt từ 8/10 để lên «Vững».',
  'Bạn đã vững bài này. Kiểm tra lại bất cứ lúc nào nếu thấy quên.',
];
const WAIT = 'Bạn vừa lên «Thành thạo» hôm nay. Từ ngày mai, kiểm tra lại đạt từ 8/10 để lên «Vững».';

const KEY = 'xstk.path.check.v1';
const readDraft = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return d && validSet(d) && Array.isArray(d.picks) && pathOf()[d.lesson - 1] ? d : null; } catch { return null; } };
const keepDraft = (d) => { try { d ? localStorage.setItem(KEY, JSON.stringify(d)) : localStorage.removeItem(KEY); } catch { /* private mode: this visit only */ } };

const go = (route, text, params) => h('a.chip', { href: `#${route}${params ? `?${new URLSearchParams(params)}` : ''}` }, text);
const group = (title, links) => (links.length ? h('div.path-do', {}, h('b', {}, title), h('div.chips', {}, links)) : null);

export function render(root) {
  const head = h('section.panel.ticket.path-head', { 'aria-label': 'Học tiếp' });
  const list = h('ol.path', { 'aria-label': 'Lộ trình 7 bài' });
  const stage = h('section.path-check', { 'aria-live': 'polite', 'aria-label': 'Bài kiểm tra' });
  let open = null; // lesson numbers left open; null before the first paint

  const checkBtn = (l, main) => h(`button.btn${main ? '.btn-primary' : ''}`, { type: 'button', onclick: (e) => start(l, e.currentTarget) }, l.checks ? 'Kiểm tra lại' : 'Làm bài kiểm tra');
  function paint() {
    const path = pathOf(load().sessions), next = nextLesson(path);
    open ??= new Set(next ? [next.n] : []);
    head.replaceChildren(
      h('div', {}, h('h2', {}, next ? h('span', {}, 'Học tiếp') : 'Cả 7 bài đều «Vững»', next ? [' · ', name(next)] : null),
        h('p.muted', {}, next ? (next.wait ? WAIT : NEED[next.level]) : NEED[4])),
      next ? h('div.btn-row', {}, h('button.btn.btn-primary', { type: 'button', onclick: () => { open.add(next.n); paint(); const el = list.children[next.n - 1]; el.scrollIntoView({ block: 'start', behavior: smooth() }); el.querySelector('summary').focus({ preventScroll: true }); } }, 'Mở bài này')) : '');
    list.replaceChildren(...path.map((l) => {
      const d = h('details', { open: open.has(l.n), ontoggle: () => { d.open ? open.add(l.n) : open.delete(l.n); } },
        h('summary', {}, h('span.path-n', { 'aria-hidden': 'true' }, String(l.n)), h('span.path-t', {}, name(l)), meter(l.level), icon('down')),
        h('div.path-body', {},
          group('Khái niệm', l.concepts.map((x) => go('ly-thuyet', x, { hoc: x, 'chu-de': l.practice }))),
          group('Định lí', l.theorems.map((x) => go('dinh-li', x, { hoc: x, 'chu-de': l.practice }))),
          group('Công cụ', l.tools.map((r) => go(r, TOOLS[r]))),
          group('Luyện tập', [go('trac-nghiem', 'Bài tập trắc nghiệm', { 'chu-de': l.practice }), go('tu-luan', 'Bài tập tự luận', { 'chu-de': l.practice })]),
          h('div.path-test', {},
            h('p', {}, l === next ? 'Bài kiểm tra có 5 câu, trộn các phần của bài.' : l.wait ? WAIT : NEED[l.level], l.last ? h('small.muted', {}, h('span', {}, 'Lần gần nhất'), `: ${fmtScore(l.last.score)}/10`) : null),
            checkBtn(l, true))));
      return h('li', { 'data-next': l === next ? '' : null }, d);
    }));
  }

  function start(l, btn) {
    const d = readDraft();
    if (d && d.lesson !== l.n && !confirm(`${t0('Bạn đang làm dở bài kiểm tra của Bài')} ${d.lesson}. ${t0('Bỏ bài đó để làm bài mới?')}`)) return show(d);
    if (d && d.lesson === l.n) return show(d);
    run(btn, stage, async () => {
      const qs = validSet(await ai('practice', { kind: 'mcq', topic: `Bài ${l.n}: ${l.title}`, level: 'Trung bình', scope: scopeOf(l.n) }));
      if (!qs) throw new Error('AI chưa soạn đủ 5 câu nên bài kiểm tra chưa được tính. Bấm thử lại.');
      const draft = { lesson: l.n, questions: qs, picks: [] };
      keepDraft(draft);
      return form(draft);
    }, 'Đang soạn 5 câu, trộn các phần của bài…');
  }
  const show = (d) => { stage.replaceChildren(...form(d)); stage.scrollIntoView({ block: 'start', behavior: smooth() }); };

  function form(d) {
    const l = pathOf()[d.lesson - 1], out = h('div');
    const cards = d.questions.map((q, i) => h('fieldset.panel.path-q', {},
      h('legend', {}, h('span', {}, 'Câu'), ` ${i + 1}/5`), rich(q.prompt),
      h('div.options', {}, q.options.map((o, k) => h('label.opt', {},
        h('input', { type: 'radio', name: `pc-${d.lesson}-${i}`, value: k, checked: d.picks[i] === k, onchange: () => { d.picks[i] = k; keepDraft(d); } }),
        h('span.k', {}, 'ABCD'[k]), rich(String(o).replace(/^[A-D][.)]\s*/, ''), 'span'))))));
    const submit = h('button.btn.btn-primary', { type: 'button', onclick: () => {
      const blank = d.questions.findIndex((_, i) => !Number.isInteger(d.picks[i]));
      if (blank >= 0) { toast('Còn câu chưa chọn đáp án.'); cards[blank].scrollIntoView({ block: 'center', behavior: smooth() }); return cards[blank].querySelector('input').focus({ preventScroll: true }); }
      submit.remove(); keepDraft(null);
      const ok = d.questions.map((q, i) => +q.answer === d.picks[i]), score = ok.filter(Boolean).length * 2;
      const before = pathOf(load().sessions)[d.lesson - 1].level;
      const serial = addSession({ feature: 'lesson-check', lesson: d.lesson, topic: `Bài ${l.n}: ${l.title}`, score,
        mistakes: d.questions.flatMap((q, i) => (ok[i] ? [] : [{ topic: TOPICS.includes(q.topic) ? q.topic : l.practice, type: 'Chọn sai đáp án trắc nghiệm', detail: String(q.prompt).slice(0, 160) }])) });
      const levelNow = () => pathOf(load().sessions)[d.lesson - 1].level;
      const verdict = h('p'), advice = h('p.muted');
      const paintLevel = () => {
        const after = levelNow();
        verdict.replaceChildren(h('span', {}, after > before ? 'Bạn đã lên mức' : after < before ? 'Bài này xuống mức' : 'Bài này giữ mức'), ' ', meter(after));
        advice.replaceChildren(after < before ? 'Xem lại lời giải các câu sai, ôn lại phần đó rồi kiểm tra lại.' : pathOf(load().sessions)[d.lesson - 1].wait ? WAIT : NEED[after]);
      };
      paintLevel();
      cards.forEach((card, i) => {
        const q = d.questions[i];
        card.querySelectorAll('.opt').forEach((o, k) => { o.classList.toggle('right', k === +q.answer); o.classList.toggle('wrong', k === d.picks[i] && !ok[i]); o.querySelector('input').disabled = true; });
        card.append(h(`span.tag${ok[i] ? '.ok' : ''}`, {}, ok[i] ? 'Đúng' : 'Chưa đúng'), h('details.more', { open: !ok[i] }, h('summary', {}, 'Lời giải', icon('down')), rich(q.solution || ''), casio(q.casio), chart(q.viz),
          reportButton(q, () => d.picks[i], () => { if (!ok[i]) { reportMistake(serial, String(q.prompt).slice(0, 160)); paintLevel(); } })));
      });
      out.replaceChildren(h('div.panel.ticket.path-result', { tabindex: '-1' }, h('h2', {}, h('span', {}, 'Kết quả'), `: ${score}/10`),
        verdict, advice));
      out.firstChild.scrollIntoView({ block: 'start', behavior: smooth() }); out.firstChild.focus({ preventScroll: true });
    } }, 'Nộp bài');
    return [h('h2.path-check-t', {}, h('span', {}, 'Bài kiểm tra'), ' · ', name(l)), h('p.muted', {}, '5 câu trộn các phần của bài, không có gợi ý. Nộp bài rồi mới xem đáp án và lời giải.'), out, ...cards, h('div.btn-row', {}, submit)];
  }

  addEventListener('profile-change', paint);
  addEventListener('langchange', paint);
  paint();
  const draft = readDraft();
  if (draft) stage.replaceChildren(...form(draft));
  root.append(head, list, stage,
    h('details.more.path-rules', {}, h('summary', {}, 'Mức được tính thế nào', icon('down')),
      h('ul', {}, ['Học lí thuyết hoặc luyện tập trong bài: «Đã thử».', 'Bài kiểm tra đạt từ 8/10: lên một mức. Từ 5 đến dưới 8: giữ mức. Dưới 5: xuống một mức.', '«Vững» cần đạt lại bài kiểm tra vào một ngày khác ngày lên «Thành thạo».', 'AI lỗi, hết lượt hoặc bạn chưa nộp bài thì mức không đổi.', 'Câu bạn báo «Câu này sai» không tính là lỗi, và bài kiểm tra đó không làm xuống mức.'].map((x) => h('li', {}, x)))),
    h('p.muted.path-note', {}, h('span', {}, 'Lộ trình này giống nhau cho mọi người và theo đề cương. Kế hoạch 2 tuần AI viết riêng từ lỗi sai của bạn nằm ở'), ' ', h('a', { href: '#ho-so' }, 'Hồ sơ học tập'), '.'));
}
