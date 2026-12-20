// Chế độ Thiên nhiên – Thực tiễn: a virtual tree that grows with every part learned (XP), a pattern-sorting game
// (which distribution fits a real situation) and cards linking each idea to nature and to economic and social life.
import { h, rich } from '../ui.js';
import { load } from '../profile.js';
import { award, growTree, getProgress, STAGES } from '../progress.js';
import { tool, dragDrop, chime } from './kit.js';

// ---- The tree: the same shape for the same profile, more branches and leaves with each stage (0 = a seed).
function seeded(str) { let s = 0; for (const c of str) s = (s * 31 + c.charCodeAt(0)) >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32); }
/** Plants the student can grow (the choice is only the look; points and stages are the same). */
export const KINDS = [['xanh', 'Cây xanh'], ['anh-dao', 'Hoa anh đào'], ['thong', 'Cây thông'], ['huong-duong', 'Hướng dương']];
const KIND_KEY = 'xstk.v2.tree.kind';
export const getKind = () => { try { const k = localStorage.getItem(KIND_KEY); return KINDS.some(([id]) => id === k) ? k : 'xanh'; } catch { return 'xanh'; } };

export function treeSVG(stage, seed = 'XS', pts = 0, kind = 'xanh') {
  const rnd = seeded(seed), parts = [];
  const depth = Math.min(stage, 7);
  const leaves = stage >= 1, fruit = stage >= 8;
  const branch = (x, y, len, ang, d) => {
    const x2 = x + len * Math.cos(ang), y2 = y - len * Math.sin(ang);
    parts.push(`<line class="br" x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke-width="${Math.max(1.2, d * 1.6).toFixed(1)}"/>`);
    if (d <= 1) {
      if (leaves) for (const [dx, dy] of [[0, 0], [-7, 4], [7, 3]]) parts.push(`<circle class="${kind === 'anh-dao' ? 'blossom' : 'leaf'}" cx="${(x2 + dx).toFixed(1)}" cy="${(y2 + dy).toFixed(1)}" r="${(5 + rnd() * 4).toFixed(1)}"/>`); // a cluster per tip
      if (fruit && rnd() < 0.35) parts.push(`<circle class="fruit" cx="${(x2 + 3).toFixed(1)}" cy="${(y2 + 4).toFixed(1)}" r="3"/>`);
      return;
    }
    const spread = 0.35 + rnd() * 0.25;
    branch(x2, y2, len * (0.68 + rnd() * 0.1), ang + spread, d - 1);
    branch(x2, y2, len * (0.68 + rnd() * 0.1), ang - spread, d - 1);
    if (d > 3 && rnd() < 0.4) branch(x2, y2, len * 0.55, ang + (rnd() - 0.5) * 0.3, d - 2);
  };
  if (stage === 0 && pts > 0) parts.push('<path class="br" d="M100 180 V160" stroke-width="3"/><ellipse class="leaf" cx="92" cy="158" rx="8" ry="4" transform="rotate(-25 92 158)"/><ellipse class="leaf" cx="108" cy="156" rx="8" ry="4" transform="rotate(25 108 156)"/>'); // a sprout
  else if (stage === 0) parts.push('<ellipse class="seed" cx="100" cy="176" rx="7" ry="5"/>');
  else if (kind === 'thong') { // a trunk and one more tier of needles per stage
    const h = 40 + stage * 11, top = 180 - h;
    parts.push(`<line class="br" x1="100" y1="180" x2="100" y2="${top + 8}" stroke-width="${3 + stage * 0.5}"/>`);
    for (let i = 0; i < stage; i++) { const y = 180 - 12 - (i * (h - 14)) / stage, w = 14 + (stage - i) * 6; parts.push(`<path class="leaf" d="M${100 - w} ${y.toFixed(1)} L100 ${(y - 28).toFixed(1)} L${100 + w} ${y.toFixed(1)}Z"/>`); }
  } else if (kind === 'huong-duong') { // a taller stem, a pair of leaves every 2 stages, the flower from stage 2
    const h = 30 + stage * 12, top = 180 - h;
    parts.push(`<path class="stem" d="M100 180 Q96 ${180 - h / 2} 100 ${top}" stroke-width="3.5"/>`);
    for (let i = 0; i < Math.ceil(stage / 2); i++) { const y = 170 - i * 22; parts.push(`<ellipse class="leaf" cx="88" cy="${y}" rx="13" ry="5" transform="rotate(-25 88 ${y})"/><ellipse class="leaf" cx="112" cy="${y - 8}" rx="13" ry="5" transform="rotate(25 112 ${y - 8})"/>`); }
    if (stage >= 2) { const r = 8 + stage * 1.6, n = 10 + stage * 2; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; parts.push(`<ellipse class="petal" cx="${(100 + Math.cos(a) * r * 1.5).toFixed(1)}" cy="${(top + Math.sin(a) * r * 1.5).toFixed(1)}" rx="${(r * 0.7).toFixed(1)}" ry="${(r * 0.3).toFixed(1)}" transform="rotate(${(a * 180 / Math.PI).toFixed(0)} ${(100 + Math.cos(a) * r * 1.5).toFixed(1)} ${(top + Math.sin(a) * r * 1.5).toFixed(1)})"/>`); } parts.push(`<circle class="disc" cx="100" cy="${top}" r="${r.toFixed(1)}"/>`); }
    else parts.push(`<circle class="leaf" cx="100" cy="${top}" r="6"/>`);
  } else branch(100, 180, 40 + stage * 2.5, Math.PI / 2, depth); // a young tree is already big enough to see
  return `<svg viewBox="0 0 200 200" class="tree" role="img" aria-label="Cây ảo cấp ${stage}"><ellipse class="soil" cx="100" cy="184" rx="70" ry="10"/>${parts.join('')}</svg>`;
}
function tree(id = 'cay', compact = false) {
  const art = h('div.tree-art'), read = h('p.tree-read', { 'aria-live': 'polite' });
  let last = -1;
  const paint = () => {
    if (!art.isConnected && last >= 0) { removeEventListener('progresschange', paint); return; }
    const p = getProgress();
    const look = p.stage === 0 && p.tree > 0 ? 0.5 : p.stage; // the sprout counts as its own look
    if (look !== last) { art.innerHTML = treeSVG(p.stage, load().id, p.tree, getKind()); if (last >= 0) { art.classList.remove('grew'); void art.offsetWidth; art.classList.add('grew'); } last = look; }
    const next = STAGES[p.stage + 1];
    read.textContent = `Cấp ${p.stage}/${STAGES.length - 1} · ${p.tree} điểm${next ? ` · còn ${next - p.tree} điểm để lớn thêm` : ' · cây đã trưởng thành'}`;
  };
  addEventListener('progresschange', paint);
  addEventListener('treekind', () => { last = -1; paint(); });
  paint();
  const pick = compact ? '' : h('div.tree-kinds', { role: 'group', 'aria-label': 'Chọn loại cây' }, KINDS.map(([k, t]) => {
    const b = h('button.btn.btn-ghost', { type: 'button', 'data-k': k, 'aria-pressed': String(getKind() === k), onclick: () => {
      try { localStorage.setItem(KIND_KEY, k); } catch { /* private mode */ }
      b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      dispatchEvent(new Event('treekind'));
    } }, t);
    return b;
  }));
  return tool(id, 'Cây của bạn', compact ? '' : 'Cây chỉ lớn khi bạn dùng các tính năng của chế độ Thiên nhiên. Đổi loại cây hay hoa bất cứ lúc nào, điểm vẫn giữ nguyên.', pick, art, read, howToGrow());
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
