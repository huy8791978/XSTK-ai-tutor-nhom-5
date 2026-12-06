// Chế độ Nội tâm: Focus Mode (the menu folds away, toasts and celebrations are hidden), a Pomodoro timer that keeps
// running across pages, a private learning journal saved under the profile's serial in this browser, and a
// confidence scale before and after each lesson page.
import { h, icon } from '../ui.js';
import { load } from '../profile.js';
import { award, dayKey } from '../progress.js';
import { tool, chime } from './kit.js';

const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode / full */ } };
const titleOf = (route) => document.querySelector(`.nav a[data-route="${route}"] .full`)?.textContent || route;

// ---- Pomodoro (25 min focus, 5 min break). State in localStorage so a reload keeps the count.
const PKEY = 'xstk.v2.pomo', LEN = { focus: 25 * 60, break: 5 * 60 };
let pomo = get(PKEY, null) || { phase: 'focus', left: LEN.focus, endAt: 0 };
let tick = 0;
const views = new Set();
const leftNow = () => (pomo.endAt ? Math.max(0, Math.round((pomo.endAt - Date.now()) / 1000)) : pomo.left);
const paintAll = () => views.forEach((v) => (v.isConnected ? v._paint() : views.delete(v)));
function step() {
  if (pomo.endAt && leftNow() === 0) {
    const was = pomo.phase;
    pomo = { phase: was === 'focus' ? 'break' : 'focus', left: LEN[was === 'focus' ? 'break' : 'focus'], endAt: 0 };
    put(PKEY, pomo); chime();
    if (was === 'focus') award(10);
  }
  if (!pomo.endAt) { clearInterval(tick); tick = 0; }
  paintAll();
}
const startPomo = () => { pomo = { ...pomo, endAt: Date.now() + leftNow() * 1000 }; put(PKEY, pomo); if (!tick) tick = setInterval(step, 1000); paintAll(); };
const pausePomo = () => { pomo = { ...pomo, left: leftNow(), endAt: 0 }; put(PKEY, pomo); paintAll(); };
const resetPomo = () => { pomo = { phase: 'focus', left: LEN.focus, endAt: 0 }; put(PKEY, pomo); paintAll(); };
if (pomo.endAt && !tick) tick = setInterval(step, 1000);

function pomodoro(id = 'pomodoro') {
  const R = 52, C = 2 * Math.PI * R;
  const time = h('b.pomo-time', { role: 'timer', 'aria-live': 'off' }), phase = h('span.pomo-phase');
  const ring = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  ring.setAttribute('viewBox', '0 0 120 120'); ring.setAttribute('class', 'pomo-ring'); ring.setAttribute('aria-hidden', 'true');
  ring.innerHTML = `<circle cx="60" cy="60" r="${R}" class="track"/><circle cx="60" cy="60" r="${R}" class="arc" stroke-dasharray="${C}"/>`;
  const go = h('button.btn.btn-primary', { type: 'button' }), reset = h('button.btn.btn-ghost', { type: 'button', onclick: resetPomo }, 'Đặt lại');
  const el = tool(id, 'Pomodoro', '25 phút tập trung, 5 phút nghỉ. Hết giờ có tiếng chuông nhẹ.', h('div.pomo', {}, h('div.pomo-dial', {}, ring, h('div.pomo-read', {}, time, phase)), h('div.btn-row', {}, go, reset)));
  el._paint = () => {
    const s = leftNow(), running = Boolean(pomo.endAt);
    time.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    phase.textContent = pomo.phase === 'focus' ? 'Tập trung' : 'Nghỉ';
    ring.querySelector('.arc').style.strokeDashoffset = String(C * (1 - s / LEN[pomo.phase]));
    go.textContent = running ? 'Tạm dừng' : s === LEN[pomo.phase] ? 'Bắt đầu' : 'Tiếp tục';
    go.onclick = running ? pausePomo : startPomo;
    el.classList.toggle('running', running);
  };
  views.add(el); el._paint();
  return el;
}

// ---- Journal: entries per profile serial; the draft saves itself while typing.
const jKey = () => `xstk.v2.journal.${load().id}`;
const KINDS = ['Lỗi sai', 'Đúc kết', 'Câu hỏi để hỏi thầy cô'];
function journal(id = 'nhat-ky', compact = false) {
  const draftKey = `${jKey()}.draft`;
  const kind = h('select', { 'aria-label': 'Loại ghi chép' }, KINDS.map((k) => h('option', {}, k)));
  const text = h('textarea', { rows: compact ? 4 : 6, placeholder: 'Hôm nay mình sai ở đâu? Rút ra được gì?', 'aria-label': 'Nội dung nhật ký' });
  const status = h('small.muted', { 'aria-live': 'polite' });
  const list = h('ol.journal-list');
  text.value = get(draftKey, '');
  let t = 0;
  text.addEventListener('input', () => { clearTimeout(t); t = setTimeout(() => { put(draftKey, text.value); status.textContent = 'Đã lưu nháp'; }, 500); });
  const paint = () => {
    const items = get(jKey(), []);
    list.replaceChildren(...(items.length ? items.slice(0, compact ? 3 : 50).map((e, i) => h('li', {},
      h('div.j-meta', {}, h('b', {}, e.kind), h('small', {}, new Date(e.at).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))),
      h('p', {}, e.text),
      compact ? '' : h('button.btn.btn-ghost.j-del', { type: 'button', 'aria-label': 'Xoá mục này', onclick: () => { if (confirm('Xoá mục nhật ký này? Không khôi phục được.')) { const all = get(jKey(), []); all.splice(i, 1); put(jKey(), all); paint(); } } }, 'Xoá'))) : [h('li.muted', {}, 'Chưa có ghi chép nào.')]));
  };
  const save = h('button.btn.btn-primary', { type: 'button', onclick: () => {
    const v = text.value.trim();
    if (!v) { status.textContent = 'Hãy viết vài chữ trước khi lưu.'; text.focus(); return; }
    put(jKey(), [{ kind: kind.value, text: v, at: Date.now() }, ...get(jKey(), [])]);
    text.value = ''; put(draftKey, ''); status.textContent = 'Đã lưu vào nhật ký.';
    award(5, 'nhat-ky'); paint();
  } }, 'Lưu');
  paint();
  return tool(id, 'Nhật ký học tập', compact ? '' : `Riêng tư: chỉ lưu trong trình duyệt này, theo mã hồ sơ ${load().id}.`, kind, text, h('div.btn-row', {}, save, status), list);
}

// ---- Confidence before / after a lesson page, 1–5.
const CKEY = 'xstk.v2.conf';
function confidence(route) {
  const key = `${dayKey()}|${route}`;
  const box = h('div.conf', { 'aria-live': 'polite' });
  const scale = (when, label) => {
    const cur = get(CKEY, {})[key]?.[when];
    return h('fieldset.conf-scale', {}, h('legend', {}, label),
      h('div', {}, [1, 2, 3, 4, 5].map((n) => h('label', {}, h('input', { type: 'radio', name: `conf-${when}`, value: n, checked: cur === n, onchange: () => { const all = get(CKEY, {}); all[key] = { ...all[key], [when]: n, route }; put(CKEY, all); paint(); } }), h('span', {}, String(n))))));
  };
  const paint = () => {
    const c = get(CKEY, {})[key] || {};
    const d = c.before && c.after ? c.after - c.before : null;
    box.replaceChildren(scale('before', 'Trước khi học, mình tự tin'), scale('after', 'Sau khi học, mình tự tin'),
      h('p.muted', {}, d == null ? '1: chưa hiểu gì, 5: tự giảng lại được.' : d > 0 ? `Tăng ${d} bậc. Ghi lại điều giúp bạn hiểu vào nhật ký.` : d === 0 ? 'Chưa đổi. Thử hỏi gia sư phần còn vướng.' : 'Giảm: thường là dấu hiệu bạn vừa nhận ra chỗ chưa hiểu. Ghi nó vào nhật ký.'));
  };
  paint();
  return tool('tu-tin', `Thang tự tin: ${titleOf(route)}`, '', box);
}
function confHistory() {
  const rows = Object.entries(get(CKEY, {})).filter(([, v]) => v.before || v.after).slice(-12).reverse();
  return tool('lich-su-tu-tin', 'Thang tự tin qua các buổi', 'Mỗi trang học có thang tự tin trước và sau ở cột bên phải.',
    rows.length ? h('ol.conf-hist', {}, rows.map(([k, v]) => h('li', {}, h('span', {}, `${k.split('|')[0].split('-').reverse().join('/')} · ${titleOf(v.route)}`), h('b', {}, `${v.before ?? '?'} → ${v.after ?? '?'}`)))) : h('p.muted', {}, 'Chưa có. Mở một trang học, chấm trước khi học và sau khi học.'));
}

const LEARN = ['ly-thuyet', 'dinh-li', 'ban-do', 'mo-phong', 'tom-tat', 'tu-luan', 'trac-nghiem', 'mini-game', 'kiem-dinh', 'uoc-luong', 'so-lieu', 'van-dap', 'on-tap', 'cham-bai', 'phan-phoi', 'bang-tra', 'cong-thuc', 'giong-noi'];
export function home(root) { root.append(h('div.zen-grid', {}, pomodoro(), journal()), confHistory()); }
export function side(el, route) { el.append(pomodoro('pomodoro-side'), LEARN.includes(route) ? confidence(route) : '', journal('nhat-ky-side', true)); }
export function global() {
  document.body.classList.add('focus');
  const nav = document.querySelector('.rail');
  const btn = h('button.focus-menu', { type: 'button', 'aria-expanded': 'false', 'aria-label': 'Mở menu' }, icon('menu'), h('span', {}, 'Menu'));
  btn.onclick = () => { const open = !document.body.classList.contains('rail-open'); document.body.classList.toggle('rail-open', open); btn.setAttribute('aria-expanded', String(open)); };
  const shut = () => { document.body.classList.remove('rail-open'); btn.setAttribute('aria-expanded', 'false'); };
  addEventListener('hashchange', shut);
  nav?.before(btn);
  return () => { document.body.classList.remove('focus', 'rail-open'); btn.remove(); removeEventListener('hashchange', shut); };
}
