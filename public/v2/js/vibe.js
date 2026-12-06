// First visit (bản /v2/): the student must pick one of Gardner's 8 intelligences; the site then takes that mode.
// No «later»: Esc does nothing. The mode can be changed any time from the bar at the top.
import { h, icon } from './ui.js';
import { MI, setMI } from './mi.js';

/** canCancel: changing later (from «Đổi») may be cancelled; the first choice may not. */
export function chooseMode(canCancel = false) {
  const dlg = h('dialog.vibe', { 'aria-labelledby': 'pick-h' });
  const close = () => { dlg.close(); dlg.remove(); };
  const pick = (id) => { close(); setMI(id); };
  dlg.append(h('div.vibe-body', {},
    h('h2', { id: 'pick-h' }, 'Bạn học tốt nhất theo cách nào?'),
    h('p.muted', {}, 'Theo thuyết đa trí tuệ của Howard Gardner. Chọn một loại: giao diện và bộ công cụ sẽ đổi theo bạn. Đổi lại được bằng nút Đổi ở đầu trang.'),
    h('div.vibe-opts', {}, MI.map((m) => h('button.vibe-opt.pick-opt', { type: 'button', onclick: () => pick(m.id) },
      icon(m.icon), h('span', {}, h('b', {}, m.name), h('small', {}, m.about))))),
    canCancel ? h('div.btn-row', {}, h('button.btn.btn-ghost', { type: 'button', onclick: close }, 'Huỷ')) : ''));
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); if (canCancel) close(); });
  document.body.append(dlg);
  dlg.showModal();
}
