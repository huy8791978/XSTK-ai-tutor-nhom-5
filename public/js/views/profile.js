// Learning profile: statistics over every graded session + AI diagnosis of recurring mistakes and a study plan.
import { h, rich, list, run, toast } from '../ui.js';
import { ai } from '../api.js';
import { load, setInsight, exportFile, importFile, reset } from '../profile.js';
import { summarize, insightPayload, fmtScore, FEATURES, stamps, byMI } from '../stats.js';
import { MI, miOf, getMI, setMI, modesForAI } from '../mi.js';
import { TOPICS } from '../topics.js';
import { chart, odometer } from '../viz.js';
import { todayCard } from '../today.js';

export const meta = { title: 'Hồ sơ học tập', lede: 'Mọi bài chấm, bộ luyện tập và buổi vấn đáp đều được ghi lại trên trình duyệt này.\nAI đọc hồ sơ để tìm lỗi lặp lại, so sánh tiến độ giữa các loại trí tuệ và đề xuất lộ trình theo loại hợp với bạn nhất.' };

const date = (t) => new Date(t).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });

export function render(root) {
  const p = load(), s = summarize(p.sessions);
  const insightOut = h('div', {}, p.insight ? insightView(p.insight.data, p.insight.at) : h('p.muted', {}, s.n ? 'Bấm nút để AI đọc toàn bộ hồ sơ và đưa ra nhận định.' : 'Hồ sơ còn trống. Hãy chấm một bài, làm một bộ luyện tập hoặc một buổi vấn đáp.'));
  const bInsight = h('button.btn.btn-primary', { type: 'button', disabled: !s.n }, 'AI phân tích & đề xuất lộ trình');
  bInsight.onclick = () => run(bInsight, insightOut, async () => {
    const d = await ai('profile', { stats: insightPayload(p.sessions), modes: modesForAI(), current: getMI() || '' });
    setInsight(d); return insightView(d, Date.now());
  }, 'AI đang đọc hồ sơ của bạn…');

  const fileIn = h('input', { type: 'file', accept: 'application/json,.json', hidden: true });
  fileIn.onchange = async () => { try { await importFile(fileIn.files[0]); toast('Đã nhập hồ sơ.'); rerender(); } catch (e) { toast(e.message); } };
  const rerender = () => { root.replaceChildren(); render(root); };

  const files = h('section.panel', { 'aria-label': 'Quản lí hồ sơ' }, h('h2', {}, 'Mang hồ sơ sang máy khác'),
    h('p.muted', { style: 'margin:8px 0 14px' }, 'Hồ sơ chỉ nằm trên trình duyệt này. Xuất tệp để sao lưu hoặc nhập trên thiết bị khác.'),
    h('div.btn-row', {},
      h('button.btn', { type: 'button', onclick: exportFile }, 'Xuất hồ sơ'),
      h('button.btn', { type: 'button', onclick: () => fileIn.click() }, 'Nhập hồ sơ'), fileIn,
      h('button.btn.btn-danger', { type: 'button', onclick: () => { if (confirm('Xoá toàn bộ hồ sơ học tập trên trình duyệt này? Không thể hoàn tác.')) { reset(); rerender(); } } }, 'Xoá hồ sơ')));
  if (!s.n && !p.insight) { // nothing to show yet: an invitation instead of zeros
    root.append(todayCard(), h('p.profile-soon', {}, 'Sau bài đầu tiên, trang này hiện điểm trung bình, chuỗi ngày học, lỗi hay lặp lại và lộ trình 2 tuần AI viết riêng cho bạn.'), files);
    return;
  }

  root.append(
    h('section.panel.ticket', { style: 'margin-bottom:24px', 'aria-label': 'Tổng quan' },
      h('span.ticket-serial', {}, `MÃ HỒ SƠ ${p.id}`),
      h('div.board', {},
        h('div.row.top-tier', {}, h('b', {}, 'Điểm TB'), h('span', {}, s.n ? `Trung bình của ${s.n} phiên có chấm điểm.` : 'Chưa có phiên nào được chấm.'), s.avg == null ? h('em', {}, '—') : odometer(s.avg)),
        h('div.row', {}, h('b', {}, 'Số phiên'), h('span', {}, 'Chấm bài, luyện tập và vấn đáp đã ghi lại'), h('em', {}, String(s.n))),
        h('div.row', {}, h('b', {}, 'Lỗi đã ghi'), h('span', {}, s.errorTypes[0] ? `Nhiều nhất: ${s.errorTypes[0].name}` : 'Chưa có lỗi nào'), h('em', {}, String(s.mistakeCount)))),
      stampRow(p)),
    h('div.work', {},
      h('div.stack', {},
        miBoard(p.sessions),
        h('section.panel', { 'aria-label': 'Nhận định của AI' }, h('h2', {}, 'Nhận định & lộ trình'), h('div.btn-row', { style: 'margin:14px 0 6px' }, bInsight, h('a.btn', { href: '#thong-ke' }, 'Xem thống kê lỗi sai')), insightOut)),
      h('div.stack', {},
        h('section.panel', { 'aria-label': 'Diễn biến điểm' }, h('h2', {}, 'Diễn biến điểm'),
          s.trend.length ? chart({ type: 'bars', labels: s.trend.map((x) => date(x.at)), values: s.trend.map((x) => x.score), caption: `${s.trend.length} phiên gần nhất` }) : h('p.muted', { style: 'margin-top:10px' }, 'Chưa có điểm.')),
        h('section.panel', { 'aria-label': 'Nhật kí' }, h('h2', {}, 'Nhật kí học tập'),
          p.sessions.length ? h('div.log', { style: 'margin-top:8px' }, ...p.sessions.slice(-12).reverse().map((x) => h('div.row', {},
            h('b', {}, x.serial), h('span', {}, `${FEATURES[x.feature] || x.feature} · ${x.topic} · ${date(x.at)}`), h('em', {}, fmtScore(x.score))))) : h('p.muted', { style: 'margin-top:10px' }, 'Chưa có phiên nào.')),
        files)));
}


/** Achievements as rubber stamps; one not reached yet is faded. Below: the opening of the AI's last assessment. */
function stampRow(p) {
  const st = stamps(p.sessions, TOPICS);
  const stamp = (cls, big, label, on) => h(`div.stamp-c${cls}${on ? '' : '.off'}`, { role: 'listitem' }, h('b', {}, big), label);
  const first = String(p.insight?.data?.assessment || '').split(/(?<=[.!?])\s+/)[0];
  return [
    h('div.stamps', { role: 'list', 'aria-label': 'Thành tích' },
      stamp('', String(st.n), 'phiên đã ghi', st.n > 0),
      stamp('.g', String(st.streak), 'ngày học liên tiếp', st.streak > 0),
      stamp('.r', `${st.mastered}/${st.total}`, 'chủ đề đã thạo', st.mastered > 0),
      stamp('', '★', `Thạo cả ${st.total} chủ đề`, st.mastered === st.total)),
    first ? h('div.look-back', {}, h('b', {}, 'Nhìn lại'), rich(first, 'span')) : null,
  ];
}

export function hbar(name, label, max, value = label, cls = '') {
  return h(`div.hbar${cls ? `.${cls}` : ''}`, {}, h('span', {}, name), h('span.t', {}, h('i', { style: `width:${Math.max(3, (value / max) * 100)}%` })), h('em', {}, String(label)));
}

/** The intelligence that suits the student best, from the AI; a button switches to it. */
function fitView(fit) {
  const m = miOf(fit?.best);
  if (!m) return null;
  return h('div.fit', {}, h('h3', {}, 'Loại trí tuệ hợp với bạn nhất'),
    h('p.fit-name', {}, m.name), fit.why ? rich(fit.why) : null, fit.compare ? rich(fit.compare) : null,
    m.id === getMI() ? h('p.muted', {}, 'Bạn đang dùng đúng chế độ này.')
      : h('div.btn-row', {}, h('button.btn.btn-primary', { type: 'button', onclick: () => { setMI(m.id); location.hash = 'trang-chu'; } }, `Chuyển sang chế độ ${m.name}`)));
}

/** Progress per intelligence mode (sessions, average, sessions under 5, mistakes). */
export function miBoard(sessions) {
  const rows = byMI(sessions);
  if (!rows.length) return null;
  const name = (id) => miOf(id)?.name || 'Trước khi chọn chế độ';
  return h('section.panel', { 'aria-label': 'Theo loại trí tuệ' }, h('h2', {}, 'Tiến độ theo loại trí tuệ'),
    h('div.board', { style: 'margin-top:10px' }, rows.sort((a, b) => b.n - a.n).map((r) => h('div.row', {}, h('b', {}, name(r.mi)),
      h('span', {}, `${r.n} phiên · điểm TB ${fmtScore(r.avg)} · ${r.low} phiên dưới 5 điểm`), h('em', {}, String(r.mistakes))))),
    h('p.muted', { style: 'margin-top:8px' }, 'Số bên phải là số lỗi đã ghi. AI dùng bảng này để tìm loại trí tuệ hợp với bạn nhất.'));
}

export function insightView(d, at) {
  return h('div', {},
    h('p.muted', { style: 'font-size:13px' }, `Cập nhật ${new Date(at).toLocaleString('vi-VN')}`),
    d.assessment ? rich(d.assessment) : null,
    d.patterns?.length ? [h('h3', {}, 'Lỗi lặp lại'), ...d.patterns.map((x) => h('div.mistake', {}, rich(`**${x.title}**`), rich(x.detail)))] : null,
    d.priorities?.length ? [h('h3', {}, 'Ưu tiên'), h('div.tags', {}, ...d.priorities.map((t) => h('span.tag.topic', {}, t)))] : null,
    fitView(d.fit),
    d.plan?.length ? [h('h3', {}, 'Lộ trình 2 tuần'), h('ol.plan', {}, ...d.plan.map((x) => h('li', {}, h('b', {}, x.when), rich(x.task, 'span'))))] : null,
    !d.assessment && !d.patterns?.length ? list(['AI chưa đưa ra nhận định. Thử lại sau.']) : null);
}
