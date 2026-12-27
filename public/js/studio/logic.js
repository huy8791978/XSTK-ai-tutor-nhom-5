// Chế độ Logic – Toán học: a formula sandbox (type numbers, check the result), the 4-step test procedure, a matrix
// comparing distributions, and an If → Then chart that picks the right interval or test formula.
// The sandbox and the chart also sit in the right half of every page (split screen).
import { h, rich } from '../ui.js';
import { binomPmf, poissonPmf, normalRange, ciMean, ciProp, sizeMean } from '../statlib.js';
import { tool, fm, val, field } from './kit.js';
import { plainMath } from '../md.js';

const CONF = { label: 'Độ tin cậy (vd 0,95)', value: '0,95' };
export const FORMULAS = [
  { id: 'bern', name: 'Bernoulli: $P_n(x)$', inputs: [['n', 'n', '10'], ['p', 'p', '0,3'], ['x', 'x', '3']],
    calc: ({ n, p, x }) => { if (!(Number.isInteger(n) && n > 0 && Number.isInteger(x) && x >= 0 && x <= n && p >= 0 && p <= 1)) throw new Error('Cần n nguyên dương, 0 ≤ x ≤ n nguyên, 0 ≤ p ≤ 1.'); return `$P_{${n}}(${x})=C_{${n}}^{${x}}p^{${x}}q^{${n - x}}=${fm(binomPmf(n, p, x))}$`; } },
  { id: 'pois', name: 'Poisson: $P(X=k)$', inputs: [['λ', 'l', '2'], ['k', 'k', '3']],
    calc: ({ l, k }) => { if (!(l > 0 && Number.isInteger(k) && k >= 0)) throw new Error('Cần λ > 0 và k nguyên ≥ 0.'); return `$P(X=${k})=e^{-${fm(l)}}\\frac{${fm(l)}^{${k}}}{${k}!}=${fm(poissonPmf(l, k))}$`; } },
  { id: 'norm', name: 'Chuẩn: $P(a<X<b)$', inputs: [['μ', 'm', '50'], ['σ', 's', '10'], ['a', 'a', '40'], ['b', 'b', '65']],
    calc: ({ m, s, a, b }) => { if (!(s > 0 && a < b)) throw new Error('Cần σ > 0 và a < b.'); return `$\\Phi\\left(\\frac{${fm(b)}-${fm(m)}}{${fm(s)}}\\right)-\\Phi\\left(\\frac{${fm(a)}-${fm(m)}}{${fm(s)}}\\right)=${fm(normalRange(m, s, a, b))}$`; } },
  { id: 'cim', name: 'Khoảng tin cậy trung bình', inputs: [['n', 'n', '36'], ['x̄', 'xbar', '12,5'], ['s', 's', '2,4'], [CONF.label, 'conf', CONF.value]],
    calc: ({ n, xbar, s, conf }) => { const r = ciMean({ n, xbar, s, conf }); return `${r.why} $\\varepsilon=${fm(r.crit, 3)}\\cdot\\frac{${fm(s)}}{\\sqrt{${n}}}=${fm(r.eps)}$, khoảng $(${fm(r.lo)};\\ ${fm(r.hi)})$`; } },
  { id: 'cip', name: 'Khoảng tin cậy tỉ lệ', inputs: [['n', 'n', '400'], ['k (số phần tử có tính chất)', 'k', '96'], [CONF.label, 'conf', CONF.value]],
    calc: ({ n, k, conf }) => { if (n < 30) throw new Error('Công thức xấp xỉ chuẩn cần n ≥ 30.'); const r = ciProp({ n, k, conf }); return `$f=${fm(r.f)}$, $\\varepsilon=${fm(r.crit, 3)}\\sqrt{\\frac{f(1-f)}{n}}=${fm(r.eps)}$, khoảng $(${fm(r.lo)};\\ ${fm(r.hi)})$`; } },
  { id: 'size', name: 'Cỡ mẫu tối thiểu (trung bình)', inputs: [['σ', 's', '5'], ['ε', 'e', '1'], [CONF.label, 'conf', CONF.value]],
    calc: ({ s, e, conf }) => `$n\\ge\\left(\\frac{z_{\\alpha/2}\\,\\sigma}{\\varepsilon}\\right)^2$ → cần ít nhất $n=${sizeMean({ sigma: s, eps: e, conf })}$` },
];

export function sandbox(id = 'sandbox') {
  const pick = h('select', { 'aria-label': 'Chọn công thức' }, FORMULAS.map((f, i) => h('option', { value: i }, plainMath(f.name))));
  const box = h('div.sb-inputs'), out = h('div.sb-out', { 'aria-live': 'polite' });
  let fields = [];
  const compute = () => {
    const f = FORMULAS[pick.value];
    const v = Object.fromEntries(fields.map(([k, fl]) => [k, val(fl.input)]));
    if (Object.values(v).some((x) => !Number.isFinite(x))) { out.replaceChildren(h('p.muted', {}, 'Nhập đủ các số (dùng dấu phẩy hoặc dấu chấm).')); return; }
    try { out.replaceChildren(rich(f.calc(v), 'div', false, true)); } catch (e) { out.replaceChildren(h('p.error', { role: 'alert' }, e.message)); }
  };
  const build = () => {
    const f = FORMULAS[pick.value];
    fields = f.inputs.map(([label, k, def]) => [k, field(label, { value: def, oninput: compute })]);
    box.replaceChildren(...fields.map(([, fl]) => fl.el));
    compute();
  };
  pick.onchange = build; build();
  return tool(id, 'Hộp cát công thức', 'Đổi số, kết quả tính lại ngay. Dùng để kiểm chứng bài làm của bạn.', h('label.field', {}, h('span', {}, 'Công thức'), pick), box, out);
}

const STEPS = [
  ['Lập giả thiết', String.raw`$H_0:\theta=\theta_0$ và đối thiết $H_1$: $\theta\ne\theta_0$, $\theta>\theta_0$ hoặc $\theta<\theta_0$. Đối thiết lấy từ câu hỏi của đề ("có tăng không" → $>$).`],
  ['Miền bác bỏ W', String.raw`Từ mức ý nghĩa $\alpha$: hai phía $W=(-\infty;-z_{\alpha/2})\cup(z_{\alpha/2};+\infty)$; lớn hơn $W=(z_\alpha;+\infty)$; bé hơn $W=(-\infty;-z_\alpha)$.`],
  ['Tính tiêu chuẩn kiểm định', String.raw`Từ mẫu cụ thể, ví dụ trung bình: $Z_{qs}=\frac{\bar{x}-\mu_0}{s/\sqrt{n}}$; tỉ lệ: $Z_{qs}=\frac{f-p_0}{\sqrt{p_0q_0/n}}$.`],
  ['Kết luận', String.raw`$Z_{qs}\in W$: bác bỏ $H_0$, chấp nhận $H_1$. $Z_{qs}\notin W$: chưa đủ cơ sở bác bỏ $H_0$. Viết kết luận bằng lời của đề.`],
];
function procedure() {
  let i = 0;
  const body = h('div.proc-body', { 'aria-live': 'polite' });
  const rail = h('ol.proc-rail', {}, STEPS.map(([t], k) => h('li', {}, h('button', { type: 'button', onclick: () => { i = k; show(); } }, t))));
  const prev = h('button.btn.btn-ghost', { type: 'button', onclick: () => { i = Math.max(0, i - 1); show(); } }, 'Bước trước');
  const next = h('button.btn.btn-primary', { type: 'button', onclick: () => { i = Math.min(STEPS.length - 1, i + 1); show(); } }, 'Bước tiếp');
  const show = () => {
    [...rail.children].forEach((li, k) => { li.toggleAttribute('data-done', k < i); li.querySelector('button').setAttribute('aria-current', k === i ? 'step' : 'false'); });
    body.replaceChildren(h('h3', {}, `Bước ${i + 1}. ${STEPS[i][0]}`), rich(STEPS[i][1], 'div', false, true));
    prev.disabled = i === 0; next.disabled = i === STEPS.length - 1;
  };
  show();
  return tool('quy-trinh', 'Quy trình kiểm định từng bước', 'Theo nguyên lí chung của Bài 6.', rail, body, h('div.btn-row', {}, prev, next));
}

const MATRIX = [
  ['Phân phối', 'Khi nào dùng', 'Kì vọng, phương sai', 'Ưu điểm', 'Lưu ý'],
  ['Nhị thức $B(n,p)$', 'n phép thử độc lập, mỗi lần "thành công" với cùng xác suất p', '$np$; $npq$', 'Tính đúng, không xấp xỉ', 'n lớn thì $C_n^k$ cồng kềnh: chuyển sang xấp xỉ'],
  ['Poisson $P(\\lambda)$', 'Đếm số lần xảy ra trong một khoảng thời gian, diện tích; biến cố hiếm', '$\\lambda$; $\\lambda$', 'Một tham số, tính nhanh', 'Xấp xỉ nhị thức khi $n\\ge 50$, $p\\le 0{,}1$'],
  ['Chuẩn $N(\\mu;\\sigma^2)$', 'Đại lượng liên tục do nhiều yếu tố nhỏ cộng lại; trung bình mẫu lớn', '$\\mu$; $\\sigma^2$', 'Tra bảng $\\Phi$; nền tảng của ước lượng, kiểm định', 'Xấp xỉ nhị thức cần $np\\ge 5$, $nq\\ge 5$'],
  ['Student $T(n-1)$', 'Trung bình mẫu nhỏ $n<30$, chưa biết $\\sigma$, tổng thể chuẩn', 'Dùng qua phân vị $t_{\\alpha/2}(n-1)$', 'Đúng cho mẫu nhỏ', 'Tra theo bậc tự do $n-1$'],
];
function matrix() {
  const [head, ...rows] = MATRIX;
  return tool('ma-tran', 'Ma trận so sánh phân phối', 'Chọn phân phối nào, được gì, phải để ý gì.',
    h('div.table-wrap', {}, h('table.matrix', {}, h('thead', {}, h('tr', {}, head.map((t) => h('th', { scope: 'col' }, t)))),
      h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c, i) => (i === 0 ? h('th', { scope: 'row' }, rich(c, 'span', false, true)) : h('td', {}, rich(c, 'span', false, true))))))))));
}

// If → Then: question nodes lead to answers (formula + why).
export const TREE = {
  start: ['Bạn cần ước lượng hay kiểm định tham số nào?', [['Tỉ lệ p', 'p'], ['Trung bình μ', 'mu'], ['Phương sai σ²', 'var']]],
  p: ['Mẫu có n ≥ 30 không?', [['Có', 'p-ok'], ['Không', 'p-small']]],
  mu: ['Đã biết σ của tổng thể?', [['Đã biết', 'mu-z'], ['Chưa biết', 'mu-n']]],
  'mu-n': ['Mẫu có n ≥ 30 không?', [['Có', 'mu-zs'], ['Không', 'mu-t']]],
  'p-ok': [String.raw`Thì dùng phân phối chuẩn: $\varepsilon=z_{\alpha/2}\sqrt{\frac{f(1-f)}{n}}$; kiểm định $Z_{qs}=\frac{f-p_0}{\sqrt{p_0q_0/n}}$.`],
  'p-small': ['Thì xấp xỉ chuẩn của tỉ lệ mẫu chưa dùng được: cần lấy mẫu lớn hơn (n ≥ 30).'],
  'mu-z': [String.raw`Thì dùng phân phối chuẩn với $\sigma$: $\varepsilon=z_{\alpha/2}\frac{\sigma}{\sqrt{n}}$.`],
  'mu-zs': [String.raw`Thì dùng phân phối chuẩn, thay $\sigma$ bằng s: $\varepsilon=z_{\alpha/2}\frac{s}{\sqrt{n}}$.`],
  'mu-t': [String.raw`Thì dùng Student bậc $n-1$ (tổng thể chuẩn): $\varepsilon=t_{\alpha/2}(n-1)\frac{s}{\sqrt{n}}$.`],
  var: [String.raw`Thì dùng khi bình phương bậc $n-1$ (μ chưa biết): $\frac{(n-1)s^2}{\sigma^2}\sim\chi^2(n-1)$.`],
};
export function ifThen(id = 'neu-thi') {
  const path = ['start'];
  const box = h('div.ifthen', { 'aria-live': 'polite' });
  const show = () => {
    box.replaceChildren(...path.map((k, depth) => {
      const [q, opts] = TREE[k];
      if (!opts) return h('div.it-then', {}, rich(q, 'div', false, true));
      const chosen = path[depth + 1];
      return h('div.it-if', {}, h('p', {}, h('b', {}, 'Nếu '), q),
        h('div.it-opts', {}, opts.map(([t, to]) => h('button.btn.btn-ghost', { type: 'button', 'aria-pressed': String(chosen === to), onclick: () => { path.splice(depth + 1); path.push(to); show(); } }, t))));
    }));
  };
  show();
  return tool(id, 'Sơ đồ Nếu → Thì', 'Trả lời từng câu, sơ đồ chỉ ra công thức cần dùng.', box);
}

export function home(root) { root.append(h('div.split-tools', {}, sandbox(), ifThen()), procedure(), matrix()); }
export function side(el) { el.append(sandbox('sandbox-side'), ifThen('neu-thi-side')); }
