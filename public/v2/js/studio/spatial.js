// Chế độ Không gian – Thị giác: the whole course as one colour-coded infographic, a binomial chart driven by
// sliders (with its normal approximation), and doors to the mind map and the simulations.
import { h, rich } from '../ui.js';
import { COURSE, COURSE_EN } from '../course-map.js';
import { getLang } from '../i18n.js';
import { binomPmf, normPdf } from '../statlib.js';
import { tool, fmt, fm } from './kit.js';

/** The 7 lessons of the course map: title, its sections, and its first formulas. */
export function lessons(md = COURSE) {
  return md.split('\n## ').slice(1).map((block) => {
    const lines = block.split('\n');
    const title = lines[0].replace(/^(Bài|Lesson) \d+:\s*/, '');
    const parts = lines.filter((l) => l.startsWith('### ')).map((l) => l.slice(4).replace(/^\d+\.\s*/, ''));
    const formulas = lines.filter((l) => l.startsWith('- ') && l.includes('$')).slice(0, 3).map((l) => l.slice(2));
    return { title, parts, formulas };
  });
}

function infographic() {
  const grid = h('div.info-grid');
  // The course map has an English version: redraw from it on the EN/VI switch (stop once the card is gone).
  const fill = () => grid.replaceChildren(...lessons(getLang() === 'en' ? COURSE_EN : COURSE).map((l, i) => h('a.info-card', { href: '#ly-thuyet', style: `--c:var(--c${i + 1})` },
    h('b.info-no', {}, `Bài ${i + 1}`), h('h3', {}, l.title),
    h('ul.info-parts', {}, l.parts.slice(0, 4).map((p) => h('li', {}, p))),
    l.formulas.length ? rich(l.formulas.map((f) => `- ${f}`).join('\n')) : '')));
  const relang = () => (grid.isConnected ? fill() : removeEventListener('langchange', relang));
  fill(); addEventListener('langchange', relang);
  return tool('infographic', 'Infographic toàn môn', 'Mỗi màu là một bài. Bấm vào thẻ để học bài đó.', grid);
}

function slider() {
  const W = 360, H = 190, P = 24;
  const n = h('input', { type: 'range', min: 1, max: 60, value: 20, 'aria-label': 'Số phép thử n' });
  const p = h('input', { type: 'range', min: 1, max: 99, value: 30, 'aria-label': 'Xác suất thành công p (phần trăm)' });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('class', 'binom'); svg.setAttribute('role', 'img');
  const out = h('p.binom-read', { 'aria-live': 'polite' });
  const nOut = h('output'), pOut = h('output');
  const draw = () => {
    const N = +n.value, pp = +p.value / 100, q = 1 - pp;
    nOut.textContent = String(N); pOut.textContent = fmt(pp, 2);
    const probs = Array.from({ length: N + 1 }, (_, k) => binomPmf(N, pp, k));
    const m = N * pp, sd = Math.sqrt(N * pp * q);
    const top = Math.max(...probs, sd > 0 ? normPdf(m, m, sd) : 0) * 1.08;
    const bw = (W - 2 * P) / (N + 1), y = (v) => H - P - (v / top) * (H - 2 * P);
    const bars = probs.map((v, k) => `<rect x="${P + k * bw + bw * 0.12}" y="${y(v)}" width="${bw * 0.76}" height="${H - P - y(v)}" rx="${Math.min(3, bw / 4)}"/>`).join('');
    let curve = '';
    if (sd > 0) {
      const pts = Array.from({ length: 121 }, (_, i) => { const x = -0.5 + (i / 120) * (N + 1); return `${P + (x + 0.5) * bw},${y(normPdf(x, m, sd))}`; });
      curve = `<polyline class="curve" points="${pts.join(' ')}"/>`;
    }
    svg.innerHTML = `<line class="axis" x1="${P}" y1="${H - P}" x2="${W - P}" y2="${H - P}"/><g class="bars">${bars}</g>${curve}`;
    svg.setAttribute('aria-label', `Phân phối nhị thức B(${N}; ${fmt(pp, 2)}) và đường cong chuẩn xấp xỉ`);
    const good = N * pp >= 5 && N * q >= 5;
    out.replaceChildren(rich(`$E(X)=np=${fm(m, 2)}$, $Var(X)=npq=${fm(N * pp * q, 3)}$. ${good ? 'Vì $np\\ge 5$ và $nq\\ge 5$, đường cong chuẩn khớp tốt với các cột.' : 'Chưa đủ $np\\ge 5$ và $nq\\ge 5$: xấp xỉ chuẩn còn lệch, hãy tăng n.'}`, 'span', false, true));
  };
  n.addEventListener('input', draw); p.addEventListener('input', draw);
  draw();
  return tool('do-thi', 'Đồ thị động: nhị thức và đường cong chuẩn', 'Kéo thanh trượt, đồ thị đổi ngay.',
    h('div.binom-wrap', {}, svg,
      h('div.sliders', {}, h('label.field', {}, h('span', {}, 'n = ', nOut), n), h('label.field', {}, h('span', {}, 'p = ', pOut), p))), out);
}

export function home(root) {
  root.append(h('div.bento', {}, infographic(), slider(),
    h('a.bento-door', { href: '#ban-do', id: 'cc-ban-do' }, h('b', {}, 'Sơ đồ tư duy'), h('span', {}, 'Bấm từng nhánh để mở rộng, có cả bản 3D.')),
    h('a.bento-door.alt', { href: '#mo-phong' }, h('b', {}, 'Phòng mô phỏng'), h('span', {}, 'Bảng Galton, tung xu, định lí giới hạn trung tâm.'))));
}
