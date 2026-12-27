// Chế độ Âm nhạc – Nhịp điệu: the podcast of the course (studio/player.js keeps it playing across pages), rhymes that
// hold the formulas, and focus sounds (studio/sounds.js).
import { h, rich, icon } from '../ui.js';
import { speak } from '../voice.js';
import { tool } from './kit.js';
import { podcastPage } from './player.js';
import { soundPads } from './sounds.js';

export { global } from './player.js';

export const RHYMES = [
  ['Công thức cộng', 'Cộng hai biến cố chớ quên,\nTrừ phần giao lại mới nên kết quả.', String.raw`$P(A+B)=P(A)+P(B)-P(AB)$`],
  ['Biến cố đối', 'Ít nhất một, chớ lo âu,\nLấy một trừ đi "không lần nào" xảy ra.', String.raw`$P=1-P(\text{không lần nào})$`],
  ['Xác suất có điều kiện', 'Có điều kiện, nhớ lấy giao,\nChia cho điều kiện, thế nào cũng ra.', String.raw`$P(A/B)=\frac{P(A.B)}{P(B)}$`],
  ['Nhị thức', 'Nhị thức kì vọng n p,\nPhương sai thêm q, nhớ ghi n p q.', String.raw`$E(X)=np$, $Var(X)=npq$`],
  ['Poisson', 'Poisson một chữ lam-đa,\nKì vọng, phương sai cũng là lam-đa.', String.raw`$E(X)=Var(X)=\lambda$`],
  ['Chuẩn hoá', 'Trừ đi muy, chia xích-ma,\nBiến nào cũng hoá chuẩn ta dễ tra.', String.raw`$Z=\frac{X-\mu}{\sigma}\sim N(0;1)$`],
  ['Phân vị z', 'Chín mươi: một sáu lăm,\nChín lăm: một chín sáu; chín chín: hai năm tám.', String.raw`$z_{\alpha/2}$: 1,65 · 1,96 · 2,58`],
  ['z hay t', 'Mẫu to hay biết xích-ma,\nDùng z cho chuẩn; mẫu nhỏ thì t ra.', String.raw`$n<30$, chưa biết $\sigma$: $t_{\alpha/2}(n-1)$`],
  ['Cỡ mẫu', 'Muốn sai số giảm một nửa,\nCỡ mẫu phải gấp bốn lần mới vừa.', String.raw`$\varepsilon\sim\frac{1}{\sqrt{n}}$`],
];

export function home(root) {
  root.append(
    tool('podcast', 'Podcast từng bài', 'Mỗi bài một tập ngắn: một tình huống thật, một ví dụ có số, cách bấm máy và lỗi hay gặp.', podcastPage()),
    tool('van-dieu', 'Vần điệu nhớ công thức', 'Đọc thành tiếng theo nhịp, hoặc bấm để nghe.',
      h('div.rhymes', {}, RHYMES.map(([t, verse, f]) => h('article.rhyme', {}, h('h3', {}, t), h('p.verse', {}, verse), rich(f, 'p', false, true),
        h('button.btn.btn-ghost', { type: 'button', onclick: () => speak(verse.replace('\n', ', ')) }, icon('speaker'), 'Nghe'))))),
    tool('am-nen', 'Âm nền tập trung', 'Được tạo ngay trong trình duyệt, không tải tệp nào. Bật cùng lúc với podcast cũng được.', soundPads()));
}
