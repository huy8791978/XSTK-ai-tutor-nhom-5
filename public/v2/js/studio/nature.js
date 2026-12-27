// Chế độ Thiên nhiên – Thực tiễn: a virtual tree that grows with every part learned (XP), a pattern-sorting game
// (which distribution fits a real situation) and cards linking each idea to nature and to economic and social life.
import { h, rich } from '../ui.js';
import { load } from '../profile.js';
import { award, growTree, getProgress, STAGES } from '../progress.js';
import { getKind, plantPicker, show } from '../plants.js';
import { tool, dragDrop, chime } from './kit.js';

// ---- The tree: the same shape for the same profile, more branches, leaves and flowers with each stage (0 = a seed).
function tree(id = 'cay', compact = false) {
  const art = h('canvas.tree', { width: compact ? 360 : 640, height: compact ? 360 : 640, role: 'img' }), read = h('p.tree-read', { 'aria-live': 'polite' });
  let last = '', kind = getKind();
  const paint = () => {
    if (!art.isConnected && last) { removeEventListener('progresschange', paint); removeEventListener('treekind', chosen); return; }
    const p = getProgress(), sprouted = p.stage === 0 && p.tree > 0; // the sprout counts as its own look
    const look = `${kind} ${p.stage} ${sprouted}`;
    if (look !== last) { show(art, kind, p.stage, { seed: load().id, sprouted, animate: Boolean(last) }); art.toggleAttribute('data-seed', !p.stage); art.setAttribute('aria-label', `Cây ảo cấp ${p.stage}`); last = look; }
    const next = STAGES[p.stage + 1];
    read.textContent = `Cấp ${p.stage}/${STAGES.length - 1} · ${p.tree} điểm${next ? ` · còn ${next - p.tree} điểm để lớn thêm` : ' · cây đã trưởng thành'}`;
  };
  const chosen = (e) => { kind = e.detail; paint(); };
  addEventListener('progresschange', paint);
  addEventListener('treekind', chosen);
  paint();
  return tool(id, 'Cây của bạn', compact ? '' : 'Cây chỉ lớn khi bạn dùng các tính năng của chế độ Thiên nhiên. Đổi loại cây hay hoa bất cứ lúc nào, điểm vẫn giữ nguyên.', h('div.tree-art', {}, art), read, compact ? '' : plantPicker(), howToGrow());
}

// The only ways to grow the tree: the Thiên nhiên features (here and its pages, counted in app.js).
export const GROW = [
  ['Phân loại mẫu xong (mỗi lượt chơi)', 10], ['Mở Thống kê mô tả (số liệu thật)', 5], ['Mở Máy tính phân phối', 5], ['Mở Phòng mô phỏng', 5],
  ['Đọc một thẻ Kiến thức ngoài đời (bấm «Xem trong công cụ»)', 3],
];
const howToGrow = () => h('details.grow-how', {}, h('summary', {}, 'Làm thế nào để cây lớn lên?'),
  h('ul', {}, GROW.map(([t, pt]) => h('li', {}, h('span', {}, t), h('b', {}, `+${pt} điểm`)))),
  h('p.muted', {}, 'Chỉ tính khi đang ở chế độ Thiên nhiên. Phân loại mẫu tính mỗi lượt chơi; mở trang và đọc thẻ tính một lần mỗi ngày.'));

// ---- Pattern sorting
export const BUCKETS = ['Nhị thức', 'Poisson', 'Chuẩn'];
export const ITEMS = [
  ['Số câu đúng khi đoán bừa 10 câu trắc nghiệm, mỗi câu 4 phương án', 0],
  ['Số cuộc gọi đến tổng đài trong 1 phút', 1],
  ['Chiều cao của sinh viên nam trong một trường', 2],
  ['Số hạt nảy mầm trong 50 hạt giống, mỗi hạt nảy mầm độc lập với cùng xác suất', 0],
  ['Số lỗi in trên một trang sách', 1],
  ['Sai số khi đo chiều dài một chi tiết máy', 2],
  ['Số xe đến trạm thu phí trong 5 phút', 1],
  ['Số chính phẩm trong 20 sản phẩm lấy có hoàn lại', 0],
  ['Khối lượng các bao gạo do máy đóng tự động', 2],
];
function sorting() {
  const wrap = h('div.sortgame');
  const build = () => {
    let left = ITEMS.length, miss = 0;
    const zones = BUCKETS.map((b, i) => h('div.bucket', { 'data-i': i, 'aria-label': `Nhóm ${b}` }, h('b', {}, b), h('div.bucket-in')));
    const cards = ITEMS.map(([t, k]) => h('div.seedcard', { 'data-k': k }, t)).sort(() => Math.random() - 0.5);
    const status = h('p.match-status', { 'aria-live': 'polite' }, 'Kéo mỗi tình huống vào đúng phân phối (hoặc bấm thẻ rồi bấm nhóm).');
    dragDrop(cards, zones, (c, z) => {
      if (c.dataset.k !== z.dataset.i) { miss++; c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); status.textContent = 'Chưa hợp. Nghĩ xem: đếm số lần thành công, đếm biến cố hiếm, hay đo một đại lượng liên tục?'; return; }
      c.dataset.done = '1'; c.removeAttribute('tabindex'); z.querySelector('.bucket-in').append(c); left--;
      status.textContent = left ? `Đúng. Còn ${left} tình huống.` : `Phân loại xong, sai ${miss} lần.`;
      if (!left) { award(15, 'phan-loai'); growTree(10); chime(); } // every finished round grows the tree
    });
    wrap.replaceChildren(h('div.buckets', {}, zones), h('div.seedcards', {}, cards), status, h('button.btn.btn-ghost', { type: 'button', onclick: build }, 'Chơi lại'));
  };
  build();
  return tool('phan-loai', 'Phân loại mẫu', 'Nhị thức: đếm số lần thành công trong n lần thử. Poisson: đếm biến cố hiếm trong một khoảng. Chuẩn: đo một đại lượng liên tục.', wrap);
}

// ---- Knowledge in the real world (no invented figures: the cases are described, not quantified).
export const REAL = [
  ['Phân phối chuẩn', 'Chiều cao cây lúa trong một ruộng, khối lượng trái cây cùng giống.', 'Nhiều yếu tố nhỏ (nắng, đất, nước) cộng lại cho đường cong hình chuông.', 'phan-phoi'],
  ['Phân phối Poisson', 'Số cuộc gọi đến tổng đài, số ca cấp cứu trong một giờ, số tổ chim trên một ô đất.', 'Biến cố hiếm, xảy ra độc lập, với mức trung bình ổn định λ.', 'phan-phoi'],
  ['Phân phối nhị thức', 'Tỉ lệ nảy mầm của hạt giống; khảo sát "có / không" người tiêu dùng.', 'n lần thử độc lập, mỗi lần thành công với cùng xác suất p.', 'phan-phoi'],
  ['Ước lượng khoảng', 'Các cuộc điều tra mẫu (như điều tra lao động, việc làm) ước lượng chỉ tiêu của cả nước từ một phần dân số.', 'Kết quả luôn đi kèm sai số; mẫu càng lớn, khoảng càng hẹp.', 'uoc-luong'],
  ['Kiểm định giả thiết', 'Thử một loại phân bón mới: năng suất trung bình có thật sự tăng không?', 'So sánh với mức cũ và chỉ kết luận khi bằng chứng đủ mạnh ở mức ý nghĩa α.', 'kiem-dinh'],
  ['Công thức Bayes', 'Xét nghiệm một bệnh hiếm: kết quả dương tính chưa chắc là mắc bệnh.', 'Khi tỉ lệ mắc thấp, phần lớn dương tính có thể là dương tính giả.', 'ly-thuyet'],
  ['Định lí giới hạn trung tâm', 'Bảo hiểm: một hợp đồng thì khó đoán, nhưng tổng chi trả của rất nhiều hợp đồng lại khá ổn định.', 'Trung bình của nhiều đại lượng độc lập xấp xỉ phân phối chuẩn.', 'mo-phong'],
];
function realWorld() {
  return tool('thuc-tien', 'Kiến thức ngoài đời', 'Mỗi ý trong môn học có mặt ở đâu trong tự nhiên và đời sống.',
    h('div.real', {}, REAL.map(([t, where, law, r]) => h('article.real-card', {}, h('h3', {}, t), h('p', {}, where), h('p.law', {}, rich(law, 'span', false, true)), h('a', { href: `#${r}`, onclick: () => growTree(3, `thuc-tien-${t}`) }, 'Xem trong công cụ')))));
}

export function home(root) { root.append(h('div.nature-top', {}, tree(), sorting()), realWorld()); }
export function side(el) { el.append(tree('cay-side', true)); }
