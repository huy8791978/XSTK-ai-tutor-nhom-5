// Chế độ Vận động – Tương tác: swipe flashcards (drag, buttons or arrow keys), drag-and-drop matching, and a
// branching case where every choice shows its consequence at once. Finishing each one gives XP (the streak counts).
import { h, rich, icon } from '../ui.js';
import { award } from '../progress.js';
import { tool, dragDrop, chime } from './kit.js';

export const CARDS = [
  ['Biến cố đối của A', String.raw`$\overline{A}$: $A+\overline{A}=\Omega$, $A.\overline{A}=\varnothing$, $P(\overline{A})=1-P(A)$`],
  ['Công thức nhân', String.raw`$P(A.B)=P(A).P(B/A)=P(B).P(A/B)$`],
  ['A, B độc lập khi', String.raw`$P(A.B)=P(A).P(B)$`],
  ['Công thức Bernoulli', String.raw`$P_n(x)=C_n^x\,p^x q^{n-x}$, $q=1-p$`],
  [String.raw`Kì vọng, phương sai của $B(n,p)$`, String.raw`$E(X)=np$, $Var(X)=npq$`],
  [String.raw`Kì vọng, phương sai của $P(\lambda)$`, String.raw`$E(X)=Var(X)=\lambda$`],
  [String.raw`Hàm Laplace $\Phi(x)$`, String.raw`$\Phi(x)=P\{0\le X\le x\}$ với $X\sim N(0;1)$; $\Phi(-x)=-\Phi(x)$`],
  [String.raw`$z_{\alpha/2}$ khi độ tin cậy 95%`, String.raw`$1{,}96$`],
  [String.raw`Phương sai mẫu hiệu chỉnh $s^2$`, String.raw`$s^2=\frac{1}{n-1}\sum(x_i-\bar{x})^2$`],
  ['Khi nào dùng Student?', String.raw`$n<30$, chưa biết $\sigma$, tổng thể có phân phối chuẩn: $t_{\alpha/2}(n-1)$`],
  ['Tiêu chuẩn kiểm định tỉ lệ', String.raw`$Z_{qs}=\frac{f-p_0}{\sqrt{p_0q_0/n}}$`],
  ['Định lí giới hạn trung tâm', String.raw`n lớn ($n\ge 30$): $\overline{X}\sim N\left(\mu,\frac{\sigma^2}{n}\right)$`],
];

function flashcards() {
  let deck = CARDS.map((c, i) => i), first = new Set(), seen = new Set();
  const stage = h('div.fc-stage');
  const count = h('p.fc-count', { 'aria-live': 'polite' });
  const show = () => {
    if (!deck.length) {
      award(20, 'flashcard'); chime();
      stage.replaceChildren(h('div.fc-done', {}, h('b', {}, `Xong bộ thẻ: nhớ ngay ${first.size}/${CARDS.length} thẻ ở lần đầu.`),
        h('button.btn.btn-primary', { type: 'button', onclick: () => { deck = CARDS.map((c, i) => i); first = new Set(); seen = new Set(); show(); } }, 'Chơi lại')));
      count.textContent = '';
      return;
    }
    const i = deck[0], [front, back] = CARDS[i];
    const card = h('div.fc', { tabindex: 0, role: 'group', 'aria-roledescription': 'thẻ ghi nhớ', 'aria-label': 'Thẻ. Space để lật, mũi tên phải: đã nhớ, mũi tên trái: ôn lại' },
      h('div.fc-face.fc-front', {}, rich(front, 'p', false, true)), h('div.fc-face.fc-back', {}, rich(back, 'p', false, true)));
    const flip = () => card.classList.toggle('flipped');
    const decide = (ok) => {
      card.classList.add(ok ? 'out-right' : 'out-left');
      if (ok && !seen.has(i)) first.add(i);
      seen.add(i);
      setTimeout(() => { deck.shift(); if (!ok) deck.push(i); show(); }, 260);
    };
    card.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') decide(true); else if (e.key === 'ArrowLeft') decide(false);
      else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
    });
    let sx = null, dx = 0;
    card.addEventListener('pointerdown', (e) => { sx = e.clientX; dx = 0; card.setPointerCapture(e.pointerId); card.classList.add('dragging'); });
    card.addEventListener('pointermove', (e) => { if (sx == null) return; dx = e.clientX - sx; card.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; card.dataset.lean = dx > 40 ? 'ok' : dx < -40 ? 'again' : ''; });
    const end = () => { if (sx == null) return; sx = null; card.classList.remove('dragging'); card.style.transform = ''; card.dataset.lean = ''; if (dx > 90) decide(true); else if (dx < -90) decide(false); else if (Math.abs(dx) < 6) flip(); };
    card.addEventListener('pointerup', end); card.addEventListener('pointercancel', end);
    stage.replaceChildren(card,
      h('div.fc-btns', {},
        h('button.btn.btn-ghost', { type: 'button', onclick: () => decide(false) }, icon('left'), 'Ôn lại'),
        h('button.btn.btn-ghost', { type: 'button', onclick: flip }, 'Lật thẻ'),
        h('button.btn.btn-primary', { type: 'button', onclick: () => decide(true) }, 'Đã nhớ', icon('right'))));
    count.textContent = `Còn ${deck.length} thẻ`;
  };
  show();
  return tool('flashcard', 'Flashcard vuốt trái, phải', 'Bấm thẻ để lật. Vuốt phải: đã nhớ. Vuốt trái: ôn lại (thẻ quay về cuối bộ).', count, stage);
}

export const PAIRS = [
  [String.raw`$X\sim B(n,p)$`, String.raw`$E=np$, $Var=npq$`],
  [String.raw`$X\sim P(\lambda)$`, String.raw`$E=Var=\lambda$`],
  [String.raw`$X\sim N(\mu;\sigma^2)$`, String.raw`$E=\mu$, $Var=\sigma^2$`],
  [String.raw`$\overline{X}$, $n\ge 30$`, String.raw`$\sim N\left(\mu,\frac{\sigma^2}{n}\right)$`],
  [String.raw`Tỉ lệ mẫu F, $n\ge 30$`, String.raw`$\sim N\left(p,\frac{pq}{n}\right)$`],
];
function matching() {
  const wrap = h('div.match');
  const build = () => {
    let miss = 0, left = PAIRS.length;
    const zones = PAIRS.map(([l], i) => h('div.mz', { 'data-i': i, 'aria-label': `Ô ghép cho ${l.replace(/[$\\{}]/g, '')}` }, rich(l, 'b', false, true), h('div.mz-slot')));
    const cards = PAIRS.map(([, r], i) => h('div.mc', { 'data-i': i }, rich(r, 'span', false, true))).sort(() => Math.random() - 0.5);
    const status = h('p.match-status', { 'aria-live': 'polite' }, 'Kéo mỗi thẻ bên phải vào đúng phân phối (hoặc bấm thẻ rồi bấm ô).');
    dragDrop(cards, zones, (c, z) => {
      if (c.dataset.i !== z.dataset.i) { miss++; c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); status.textContent = 'Chưa đúng, thử ô khác.'; return; }
      c.dataset.done = '1'; c.removeAttribute('tabindex'); z.querySelector('.mz-slot').append(c); z.classList.add('ok'); left--;
      status.textContent = left ? `Đúng. Còn ${left} cặp.` : `Xong, sai ${miss} lần.`;
      if (!left) { award(15, 'ghep-cap'); chime(); }
    });
    wrap.replaceChildren(h('div.match-cols', {}, h('div.match-zones', {}, zones), h('div.match-cards', {}, cards)), status,
      h('button.btn.btn-ghost', { type: 'button', onclick: build }, 'Xáo lại'));
  };
  build();
  return tool('ghep-cap', 'Kéo – thả ghép cặp', 'Ghép mỗi phân phối với kì vọng, phương sai hoặc phân phối xấp xỉ của nó.', wrap);
}

// Branching case: [text, [[choice, consequence, next node or null (retry), correct?]]]
export const CASE = {
  start: ['Nhà máy cam kết tuổi thọ trung bình của bóng đèn là 1000 giờ. Bạn kiểm tra ngẫu nhiên 36 bóng: $\\bar{x}=980$ giờ, $s=60$ giờ, mức ý nghĩa 5%. Bạn nghi bóng kém hơn cam kết. Chọn đối thiết:', [
    ['$H_1:\\mu<1000$', 'Đúng hướng câu hỏi "có kém hơn không".', 'dist', true],
    ['$H_1:\\mu\\ne 1000$', 'Được, nhưng câu hỏi là một phía; kiểm định hai phía dùng $z_{\\alpha/2}=1{,}96$ nên khó phát hiện hơn khi sát biên.', 'dist', false],
    ['$H_1:\\mu>1000$', 'Đối thiết này không trả lời câu hỏi của bạn: mẫu cho 980 < 1000 thì không bao giờ bác bỏ được, lô kém vẫn được nhận.', null, false]]],
  dist: ['$n=36$, chưa biết $\\sigma$. Dùng tiêu chuẩn nào?', [
    ['Phân phối chuẩn, thay $\\sigma$ bằng s', 'Đúng: $n\\ge 30$ nên dùng phân phối chuẩn.', 'calc', true],
    ['Student $t(35)$', 'Không sai về nguyên tắc, nhưng giáo trình dùng phân phối chuẩn khi $n\\ge 30$; hai cách cho kết quả gần như nhau.', 'calc', false],
    ['Không kiểm định được vì chưa biết $\\sigma$', 'Chưa đúng: thay $\\sigma$ bằng độ lệch chuẩn mẫu s.', null, false]]],
  calc: ['Tính $Z_{qs}=\\frac{\\bar{x}-\\mu_0}{s/\\sqrt{n}}$:', [
    ['$-2$', 'Đúng: $\\frac{980-1000}{60/6}=-2$.', 'decide', true],
    ['$-0{,}33$', 'Bạn quên chia cho $\\sqrt{n}$: phải là $60/\\sqrt{36}=10$.', null, false],
    ['$-3{,}33$', 'Bạn chia cho $\\sqrt{n}$ mà quên s: mẫu số là $s/\\sqrt{n}=10$.', null, false]]],
  decide: ['Miền bác bỏ $W=(-\\infty;-z_\\alpha)=(-\\infty;-1{,}65)$. Kết luận?', [
    ['Bác bỏ $H_0$', 'Đúng: $-2\\in W$. Với mức ý nghĩa 5%, tuổi thọ trung bình thấp hơn 1000 giờ. Hậu quả: bạn yêu cầu nhà máy kiểm tra lại dây chuyền.', 'end', true],
    ['Chưa đủ cơ sở bác bỏ $H_0$', 'Sai: $-2$ nằm trong W. Bỏ qua bằng chứng này thì lô bóng kém được nhận và khách hàng chịu thiệt.', null, false]]],
};
function caseStudy() {
  const log = h('ol.case-log'), now = h('div.case-now', { 'aria-live': 'polite' });
  const go = (k) => {
    if (k === 'end') { now.replaceChildren(h('p.case-end', {}, 'Hoàn thành tình huống.'), h('button.btn.btn-primary', { type: 'button', onclick: () => { log.replaceChildren(); go('start'); } }, 'Làm lại')); award(10, 'tinh-huong'); chime(); return; }
    const [q, opts] = CASE[k];
    now.replaceChildren(rich(q, 'p', false, true), h('div.case-opts', {}, opts.map(([t, why, next, ok]) => h('button.btn.btn-ghost.case-opt', { type: 'button', onclick: () => {
      log.append(h(`li.${ok ? 'good' : next ? 'meh' : 'bad'}`, {}, rich(t, 'span', false, true), ': ', rich(why, 'span', false, true)));
      if (next) go(next); else { now.querySelector('.case-retry')?.remove(); now.querySelector('.case-opts').before(h('p.case-retry', {}, 'Thử lựa chọn khác.')); }
    } }, rich(t, 'span', false, true)))));
  };
  go('start');
  return tool('tinh-huong', 'Tình huống: lô bóng đèn', 'Mỗi lựa chọn hiện hậu quả ngay. Chọn sai thì thử lại.', log, now);
}

export function home(root) { root.append(flashcards(), matching(), caseStudy()); }
