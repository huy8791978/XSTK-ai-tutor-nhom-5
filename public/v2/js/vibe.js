// First visit (bản /v2/): the student must pick one of Gardner's 8 intelligences; the site then takes that mode.
// No «later»: Esc does nothing. The mode can be changed any time from the bar at the top.
import { h, icon } from './ui.js';
import { MI, setMI, getMI } from './mi.js';

/** canCancel: changing later (from «Đổi») may be cancelled; the first choice may not. */
export function chooseMode(canCancel = false) {
  const dlg = h('dialog.mi-pick', { 'aria-labelledby': 'pick-h' });
  const close = () => { dlg.close(); dlg.remove(); };
  const pick = (id) => { close(); setMI(id); location.hash = 'trang-chu'; }; // after choosing: the home page of the new mode
  dlg.append(
    h('h2', { id: 'pick-h' }, 'Bạn học tốt nhất theo cách nào?'),
    h('p.muted', {}, 'Theo thuyết đa trí tuệ của Howard Gardner. Chọn một loại: giao diện và bộ công cụ sẽ đổi theo bạn. Đổi lại được bằng nút Đổi ở đầu trang.'),
    h('div.mi-cards', {}, MI.map((m) => h('button.mi-card', { type: 'button', 'aria-pressed': String(m.id === getMI()), onclick: () => pick(m.id) },
      h('span.mi-card-ic', { 'aria-hidden': 'true' }, icon(m.icon)), h('b', {}, m.name), h('span', {}, m.about)))),
    canCancel ? h('div.btn-row', {}, h('button.btn.btn-ghost', { type: 'button', onclick: close }, 'Huỷ')) : '');
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); if (canCancel) close(); });
  // Chrome closes a dialog on Esc in spite of preventDefault while nothing on the page has been pressed yet: open it again.
  dlg.addEventListener('close', () => { if (dlg.isConnected) canCancel ? dlg.remove() : dlg.showModal(); });
  document.body.append(dlg);
  dlg.showModal();
}
