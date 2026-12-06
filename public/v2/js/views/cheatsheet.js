// Bảng tóm tắt 1 trang (/v2/): the key formulas of the 7 lessons (same notation as the course map and the slides),
// quick tricks, a report skeleton for essays and group projects, and real-life cases pointing to the right tool.
// Static: nothing here calls the AI. Printable on one sheet (css/modes.css @media print).
import { h, rich, toast } from '../ui.js';

export const meta = { title: 'Bảng tóm tắt 1 trang', lede: 'Toàn bộ công thức chính, mẹo giải nhanh, khung bài tập lớn và tình huống thực tế. In được trên một trang.' };

export const SHEET = [
  ['Bài 1 · Xác suất', String.raw`- $P(A+B)=P(A)+P(B)-P(AB)$; xung khắc: $P(A+B)=P(A)+P(B)$
- $P(\overline{A})=1-P(A)$
- $P(A/B)=\frac{P(A.B)}{P(B)}$; $P(A.B)=P(A).P(B/A)$
- Độc lập: $P(A.B)=P(A).P(B)$
- Bernoulli: $P_n(x)=C_n^x\,p^x q^{n-x}$
- Đầy đủ: $P(A)=\sum P(H_i).P(A/H_i)$; Bayes: $P(H_i/A)=\frac{P(H_i).P(A/H_i)}{P(A)}$`],
  ['Bài 2 · Biến ngẫu nhiên', String.raw`- Rời rạc: $E(X)=\sum x_ip_i$; liên tục: $E(X)=\int x f(x)\,dx$
- $Var(X)=E(X^2)-[E(X)]^2$, $\sigma=\sqrt{Var(X)}$
- $E(aX+b)=aE(X)+b$; $Var(aX+b)=a^2Var(X)$
- Mode: giá trị có xác suất (mật độ) lớn nhất`],
  ['Bài 3 · Phân phối', String.raw`- $B(n,p)$: $P(X=k)=C_n^kp^kq^{n-k}$, $E=np$, $Var=npq$
- $P(\lambda)$: $P(X=k)=e^{-\lambda}\frac{\lambda^k}{k!}$, $E=Var=\lambda$
- $N(\mu;\sigma^2)$: $P(a<X<b)=\Phi\left(\frac{b-\mu}{\sigma}\right)-\Phi\left(\frac{a-\mu}{\sigma}\right)$
- $\Phi(-x)=-\Phi(x)$; $x>5$: $\Phi(x)\approx 0{,}5$`],
  ['Bài 4 · Mẫu', String.raw`- $\bar{x}=\frac{\sum n_ix_i}{n}$; $s^2=\frac{1}{n-1}\sum n_i(x_i-\bar{x})^2$
- $n\ge 30$: $\overline{X}\sim N\left(\mu,\frac{\sigma^2}{n}\right)$; $F\sim N\left(p,\frac{pq}{n}\right)$
- $n<30$, chưa biết $\sigma$: $T=\frac{\overline{X}-\mu}{S/\sqrt{n}}\sim T(n-1)$`],
  ['Bài 5 · Ước lượng khoảng', String.raw`- $z_{\alpha/2}$: 90% → 1,65; 95% → 1,96; 99% → 2,58
- Tỉ lệ: $\varepsilon=z_{\alpha/2}\sqrt{\frac{f(1-f)}{n}}$, khoảng $(f-\varepsilon;\ f+\varepsilon)$
- Trung bình, $n\ge 30$ hoặc biết $\sigma$: $\varepsilon=z_{\alpha/2}\frac{\sigma}{\sqrt{n}}$ (chưa biết $\sigma$ thay bằng s)
- $n<30$, chưa biết $\sigma$: $\varepsilon=t_{\alpha/2}(n-1)\frac{s}{\sqrt{n}}$`],
  ['Bài 6 · Kiểm định', String.raw`- Tỉ lệ: $Z_{qs}=\frac{f-p_0}{\sqrt{p_0q_0/n}}$
- Trung bình: $Z_{qs}=\frac{\bar{x}-\mu_0}{s/\sqrt{n}}$ ($n<30$, chưa biết $\sigma$: Student $t(n-1)$)
- $\ne$: $|Z_{qs}|>z_{\alpha/2}$; $>$: $Z_{qs}>z_\alpha$; $<$: $Z_{qs}<-z_\alpha$ thì bác bỏ $H_0$
- Phương sai, μ chưa biết: $Z_{qs}=\frac{(n-1)s^2}{\sigma_0^2}\sim\chi^2(n-1)$`],
  ['Bài 7 · So sánh 2 tham số', String.raw`- 2 tỉ lệ: $Z_{qs}=\frac{f_1-f_2}{\sqrt{f(1-f)\left(\frac{1}{n}+\frac{1}{m}\right)}}$, $f=\frac{k_1+k_2}{n+m}$
- 2 trung bình: $Z_{qs}=\frac{\bar{x}-\bar{y}}{\sqrt{\frac{\sigma_1^2}{n}+\frac{\sigma_2^2}{m}}}$
- 2 phương sai: $Z_{qs}=\frac{s_{max}^2}{s_{min}^2}$, so với $F_{\alpha/2}(n-1;m-1)$`],
];

export const TIPS = [
  String.raw`Đề hỏi "ít nhất một": tính qua biến cố đối, $P=1-P(\text{không lần nào})$.`,
  String.raw`Nhị thức xấp xỉ Poisson khi $n\ge 50$, $p\le 0{,}1$ (tốt nhất $\lambda=np\le 5$); xấp xỉ chuẩn khi $np\ge 5$ và $nq\ge 5$.`,
  String.raw`Chọn công thức trung bình: biết $\sigma$ hoặc $n\ge 30$ dùng $z$; $n<30$ và chưa biết $\sigma$ dùng $t(n-1)$.`,
  String.raw`Kết luận kiểm định: $Z_{qs}$ thuộc W thì bác bỏ $H_0$; không thuộc W thì "chưa đủ cơ sở bác bỏ $H_0$", không viết "$H_0$ đúng".`,
  String.raw`Cỡ mẫu tối thiểu cho trung bình: $n\ge\left(\frac{z_{\alpha/2}\,\sigma}{\varepsilon}\right)^2$; cho tỉ lệ: $n\ge\frac{z_{\alpha/2}^2 f(1-f)}{\varepsilon^2}$, luôn làm tròn lên.`,
  String.raw`Máy tính cầm tay, chế độ Thống kê: lấy $s$ là độ lệch chuẩn mẫu hiệu chỉnh (chia $n-1$, kí hiệu $s_x$), không lấy $\sigma_x$ (chia $n$).`,
];

export const TEMPLATE = `# [Tên đề tài]
## 1. Đặt vấn đề
- Câu hỏi nghiên cứu (một câu, đo được):
- Tổng thể là ai? Tham số cần tìm (trung bình μ, tỉ lệ p, phương sai σ²):
## 2. Dữ liệu
- Nguồn, cách chọn mẫu (ngẫu nhiên hay thuận tiện), cỡ mẫu n, thời gian thu thập:
## 3. Thống kê mô tả
- Bảng tần số, biểu đồ, x̄, s (hoặc f):
## 4. Ước lượng khoảng
- Độ tin cậy 1 − α = 95%, công thức dùng và lí do chọn (z hay t):
- Khoảng tin cậy và cách hiểu:
## 5. Kiểm định giả thiết
- H0, H1, mức ý nghĩa α:
- Tiêu chuẩn kiểm định, miền bác bỏ W, giá trị quan sát:
- Kết luận bằng lời của đề tài:
## 6. Thảo luận
- Hạn chế (mẫu nhỏ, mẫu thuận tiện, sai số đo):
## 7. Kết luận
## Phụ lục: số liệu gốc, các bước tính
`;

export const CASES = [
  ['Lô hàng có đạt chuẩn phế phẩm?', 'Nhà cung cấp cam kết tỉ lệ phế phẩm không quá một mức p₀. Bạn kiểm tra ngẫu nhiên n sản phẩm và đếm số phế phẩm.', 'Kiểm định tỉ lệ, đối thiết một phía p > p₀.', 'kiem-dinh'],
  ['Sinh viên dùng mạng xã hội bao lâu mỗi ngày?', 'Nhóm bạn khảo sát n sinh viên, ghi số phút dùng mạng xã hội mỗi ngày, muốn báo cáo một khoảng cho thời gian trung bình.', 'Ước lượng khoảng trung bình (n ≥ 30: dùng z với s).', 'uoc-luong'],
  ['Hai cách ôn thi, cách nào hiệu quả hơn?', 'Hai lớp ôn theo hai cách khác nhau, so sánh điểm trung bình bài kiểm tra cuối kì.', 'So sánh 2 trung bình (mẫu lớn: tiêu chuẩn chuẩn; mẫu nhỏ: Student).', 'kiem-dinh'],
];

export function render(root) {
  const copy = async () => {
    try { await navigator.clipboard.writeText(TEMPLATE); toast('Đã chép khung bài tập lớn (Markdown).'); }
    catch { toast('Không chép được tự động. Hãy bôi đen khung bên dưới và chép.'); }
  };
  root.append(
    h('div.btn-row.sheet-actions', {}, h('button.btn.btn-primary', { type: 'button', onclick: () => print() }, 'In bảng tóm tắt')),
    h('section.sheet', { 'aria-label': 'Công thức chính' }, SHEET.map(([t, md], i) => h('article.sheet-card', { style: `--c:var(--c${i + 1})` }, h('h2', {}, t), rich(md)))),
    h('section.panel.tips', { 'aria-labelledby': 'tips-h' }, h('h2', { id: 'tips-h' }, 'Mẹo giải nhanh'), h('ul', {}, TIPS.map((t) => h('li', {}, rich(t, 'span'))))),
    h('section.panel.template', { id: 'mau', 'aria-labelledby': 'tpl-h' }, h('h2', { id: 'tpl-h' }, 'Khung tiểu luận, bài tập lớn'),
      h('p', {}, 'Dùng cho báo cáo có thu thập số liệu. Điền vào từng mục; phần nào không làm thì ghi rõ lí do.'),
      h('div.btn-row', {}, h('button.btn.btn-ghost', { type: 'button', onclick: copy }, 'Chép khung')),
      h('pre.tpl', { tabindex: 0 }, TEMPLATE)),
    h('section.cases', { 'aria-labelledby': 'cases-h' }, h('h2', { id: 'cases-h' }, 'Tình huống thực tế'),
      h('div.case-list', {}, CASES.map(([t, s, tool, r]) => h('article.panel.case', {}, h('h3', {}, t), h('p', {}, s), h('p', {}, h('b', {}, 'Công cụ: '), tool), h('a', { href: `#${r}` }, 'Mở công cụ'))))));
}
