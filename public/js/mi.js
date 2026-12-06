// Howard Gardner's multiple intelligences. The student picks one on the first visit (and can change it in the profile).
// The site stays the same, every feature and all of its content; only the emphasis moves: the features that suit the
// intelligence come first in the menu, and on every page the parts that suit it come first and are outlined
// (body[data-mi] rules in app.css). hint says, on each page, what was brought forward.
export const MI = [
  { id: 'ngon-ngu', icon: 'pen', name: 'Ngôn ngữ', about: 'Bạn hiểu bài nhất khi đọc, viết và giải thích bằng lời.', hint: 'Định nghĩa, lời giải thích và lời giải được đưa lên trước, hình vẽ xếp sau.', routes: ['tu-luan', 'ly-thuyet', 'dinh-li', 'cong-thuc'] },
  { id: 'logic', icon: 'sigma', name: 'Logic – Toán học', about: 'Bạn thích lập luận từng bước, công thức và con số.', hint: 'Các bước giải, công thức và cách bấm máy được đưa lên trước và viền vàng.', routes: ['trac-nghiem', 'kiem-dinh', 'uoc-luong', 'phan-phoi', 'bang-tra'] },
  { id: 'khong-gian', icon: 'map', name: 'Hình ảnh – Không gian', about: 'Bạn nhớ bài qua hình vẽ, đồ thị, sơ đồ.', hint: 'Đồ thị, mô phỏng và bản đồ được đưa lên trước, vẽ to hơn và viền vàng.', routes: ['ban-do', 'bang-tra', 'mo-phong'] },
  { id: 'van-dong', icon: 'dice', name: 'Vận động', about: 'Bạn học bằng cách tự tay làm: thử, kéo, viết, bấm.', hint: 'Ô nhập, bảng viết tay và nút thao tác được đưa lên trước, nút bấm to hơn.', routes: ['mo-phong', 'mini-game', 'cham-bai'] },
  { id: 'am-nhac', icon: 'music', name: 'Âm nhạc – Nhịp điệu', about: 'Bạn nhớ tốt qua âm thanh, giọng đọc và nhịp điệu.', hint: 'Nút Đọc to, micro và giọng nói được đưa lên trước và làm nổi bật.', routes: ['mini-game', 'giong-noi', 'cong-thuc'] },
  { id: 'tu-nhien', icon: 'leaf', name: 'Tự nhiên – Phân loại', about: 'Bạn thích quan sát số liệu thật, phân loại và tìm quy luật.', hint: 'Bảng số liệu, bảng tra và dữ liệu thực tế được đưa lên trước và viền vàng.', routes: ['so-lieu', 'phan-phoi', 'mo-phong'] },
  { id: 'giao-tiep', icon: 'talk', name: 'Giao tiếp', about: 'Bạn học tốt khi hỏi đáp, trao đổi với người khác.', hint: 'Ô hỏi gia sư, hội thoại và thảo luận được đưa lên trước và làm nổi bật.', routes: ['dien-dan', 'van-dap', 'giong-noi'] },
  { id: 'noi-tam', icon: 'card', name: 'Nội tâm', about: 'Bạn học tốt khi tự suy ngẫm, tự đánh giá và theo dõi tiến bộ.', hint: 'Ô tự suy nghĩ, điểm số và câu hỏi tự kiểm tra được đưa lên trước và viền vàng.', routes: ['ho-so', 'thong-ke', 'on-tap'] },
];

const KEY = 'xstk.mi';
export const miOf = (id) => MI.find((m) => m.id === id) || null;
export const getMI = () => { try { return miOf(localStorage.getItem(KEY))?.id || null; } catch { return null; } };

/** Remember the choice and apply it everywhere (listeners of «michange» rebuild what depends on it). */
export function setMI(id) {
  if (!miOf(id)) return;
  try { localStorage.setItem(KEY, id); } catch { /* private mode: this visit only */ }
  document.body.dataset.mi = id;
  dispatchEvent(new CustomEvent('michange', { detail: id }));
}

/** The chooser: 8 cards, one is picked. First visit (canCancel false): a pick is required. From «Đổi»: «Huỷ» / Esc keep the old one. */
export function chooseMI(h, canCancel = false) {
  return new Promise((resolve) => {
    const cur = getMI(), opener = document.activeElement;
    const dlg = h('dialog.mi-pick', { 'aria-labelledby': 'mi-pick-h' });
    const done = (id) => { dlg.close(); dlg.remove(); if (opener?.isConnected) opener.focus(); if (id) { setMI(id); location.hash = 'trang-chu'; } resolve(id); };
    const cards = MI.map((m) => h('button.mi-card', { type: 'button', 'aria-pressed': String(m.id === cur), onclick: () => done(m.id) },
      h('span.mi-card-ic', { 'aria-hidden': 'true', html: `<svg class="ic"><use href="#i-${m.icon}"/></svg>` }), h('b', {}, m.name), h('span', {}, m.about)));
    dlg.append(
      h('h2', { id: 'mi-pick-h' }, 'Bạn học tốt nhất theo cách nào?'),
      h('p.muted', {}, 'Theo thuyết đa trí tuệ của Howard Gardner, mỗi người có thế mạnh riêng. Chọn một loại: trang vẫn giữ đủ mọi tính năng và nội dung, chỉ đưa lên trước những phần hợp với bạn. Đổi lại bất cứ lúc nào bằng nút Đổi ở đầu mỗi trang.'),
      h('div.mi-cards', {}, cards),
      canCancel ? h('div.btn-row', {}, h('button.btn.btn-ghost', { type: 'button', onclick: () => done(null) }, 'Huỷ')) : '');
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); if (canCancel) done(null); });
    document.body.append(dlg);
    dlg.showModal();
  });
}
