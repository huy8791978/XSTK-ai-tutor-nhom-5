// Hero of each mode's home page (bản A, chosen from docs/hero-v2/): one picture that says how this mode learns.
// Static markup only; links lead to real pages or to the mode's tools (#trang-chu?cong-cu=…).
import { getProgress } from './progress.js';

const btn = (href, t, ghost) => `<a class="btn ${ghost ? 'btn-ghost' : 'btn-primary'}" href="${href}">${t}</a>`;
const LESSONS = ['Xác suất và công thức tính', 'Biến ngẫu nhiên', 'Một số phân phối thông dụng', 'Mẫu ngẫu nhiên', 'Ước lượng khoảng', 'Kiểm định giả thiết', 'So sánh 2 tham số'];

const A = {
  'khong-gian': () => `<div class="dh-text"><h2 id="desk-h">Nhìn thấy xác suất trước khi tính nó</h2>
    <p>Mỗi bài là một mảnh trên bảng vẽ. Nối chúng lại, bạn thấy cả môn học trong một khung hình.</p>
    <div class="btn-row">${btn('#ban-do', 'Mở sơ đồ tư duy')}${btn('#trang-chu?cong-cu=infographic', 'Xem infographic', true)}</div></div>
    <div class="dh-board" aria-hidden="true"><svg viewBox="0 0 520 320"><path d="M170 60 C260 40 260 110 300 100"/><path d="M90 110 C90 170 120 190 140 205"/><path d="M380 150 C400 210 380 225 380 220"/></svg>
    <div class="dh-note" style="left:0;top:20px;background:#DDE4FF;--rot:-3deg">Biến cố<small>A, B, Ω, ∅</small></div>
    <div class="dh-note" style="left:58%;top:70px;background:#FFE1D8;--rot:2deg">Biến ngẫu nhiên<small>E(X), Var(X)</small></div>
    <div class="dh-note" style="left:12%;top:200px;background:#D2F4E7;--rot:1.5deg">Phân phối<small>B(n,p), P(λ), N(μ;σ²)</small></div>
    <div class="dh-note" style="left:56%;top:220px;background:#F1E6FF;--rot:-2deg">Ước lượng<small>x̄ ± ε</small></div></div>`,
  logic: () => `<div class="dh-text"><h2 id="desk-h">Mỗi kết luận đều đi qua từng bước</h2>
    <p>Giả thiết, miền bác bỏ, tiêu chuẩn, kết luận. Bạn thấy rõ mình đang ở bước nào và vì sao.</p>
    <div class="btn-row">${btn('#kiem-dinh', 'Giải bài kiểm định')}${btn('#trang-chu?cong-cu=sandbox', 'Mở hộp cát', true)}</div></div>
    <div class="dh-proof" aria-label="Ví dụ các bước kiểm định"><div><b>1</b>H₀: μ = 1000 ; H₁: μ &lt; 1000</div><div><b>2</b>W = (−∞ ; −z_α) = (−∞ ; −1,65)</div><div class="on"><b>3</b>Z_qs = (980 − 1000) / (60/√36) = −2</div><div><b>4</b>Z_qs ∈ W ⇒ bác bỏ H₀</div></div>`,
  'ngon-ngu': () => `<div class="dh-mag"><div class="dh-mast"><span>AI Classroom · Ngôn ngữ</span><span>Bài 1 · Xác suất</span></div>
    <h2 id="desk-h">Hiểu xác suất qua từng câu chữ</h2>
    <div class="dh-cols"><p>Xác suất là tỉ lệ dự đoán về một hiện tượng mà <mark class="dh-hl">chưa biết trước kết quả xảy ra như thế nào</mark>.<span class="dh-ask" aria-hidden="true">Kể chuyện giúp mình</span> Mỗi định nghĩa ở đây được viết thành lời, kèm ví dụ và lí do, để bạn đọc chậm, gạch chân và tự diễn đạt lại.</p></div>
    <div class="btn-row">${btn('#ly-thuyet', 'Đọc bài lí thuyết')}</div></div>`,
  'am-nhac': () => `<div class="dh-text"><h2 id="desk-h">Nghe bài học như nghe một album</h2>
    <p>Bảy bài, bảy track. Giọng đọc kể lại công thức thành lời, âm nền giữ bạn trong nhịp.</p>
    <ol class="dh-tracks">${LESSONS.slice(0, 4).map((t, i) => `<li>${t}</li>`).join('')}</ol>
    <div class="btn-row">${btn('#trang-chu?cong-cu=podcast', 'Phát podcast')}</div></div>
    <div class="dh-cover" aria-hidden="true"><b>Phân phối thông dụng</b><svg viewBox="0 0 320 90" preserveAspectRatio="none">${Array.from({ length: 40 }, (_, i) => { const hh = 12 + Math.abs(Math.sin(i * 0.55) * 60); return `<rect x="${i * 8 + 2}" y="${(90 - hh).toFixed(1)}" width="4" height="${hh.toFixed(1)}" rx="2"/>`; }).join('')}</svg></div>`,
  'van-dong': () => `<div class="dh-text"><span class="dh-streak">${getProgress().streak} ngày học liên tiếp</span><h2 id="desk-h">Học từng chặng, bấm là đi tiếp</h2>
    <p>Mỗi vòng tròn là một bài. Vuốt thẻ, kéo ghép cặp, giải tình huống để giữ chuỗi ngày học.</p>
    <div class="btn-row">${btn('#trang-chu?cong-cu=flashcard', 'Chơi flashcard')}</div></div>
    <div class="dh-path">${LESSONS.map((t, i) => `<a class="dh-dot" href="#ly-thuyet" title="Bài ${i + 1}: ${t}" style="--x:${[18, 52, 22, 58, 26, 62, 30][i]}%;--y:${i * 46}px">${i + 1}</a>`).join('')}</div>`,
  'giao-tiep': () => `<div class="dh-text"><h2 id="desk-h">Hỏi, đáp và học cùng cả lớp</h2>
    <p>Diễn đàn, phòng học nhóm và thách đấu: bài học không còn là việc của một người.</p>
    <div class="btn-row">${btn('#trang-chu?cong-cu=phong-hoc', 'Vào phòng học')}${btn('#dien-dan', 'Mở diễn đàn', true)}</div></div>
    <div class="dh-server" aria-hidden="true"><div class="dh-chan"><div class="on"># hỏi-đáp-chung</div><div># phòng-học</div><div># thách-đấu</div></div>
    <div class="dh-chat"><div class="dh-log"></div><p class="dh-typing"></p></div></div>`,
  'noi-tam': () => `<div class="dh-zen"><div class="dh-breath" aria-hidden="true">Hít vào…</div><h2 id="desk-h">Một việc, một lúc</h2>
    <p>Menu tạm ẩn, thông báo im lặng. Chỉ còn bạn và bài học.</p>
    <div class="btn-row">${btn('#trang-chu?cong-cu=pomodoro', 'Bắt đầu Pomodoro')}</div></div>`,
  'tu-nhien': () => `<svg class="dh-hills" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path d="M0 170 C200 110 380 150 560 120 S900 60 1200 110 V300 H0Z"/><path class="b" d="M0 220 C260 180 420 230 640 190 S1000 160 1200 200 V300 H0Z"/></svg>
    <svg class="dh-tree" viewBox="-20 0 140 180" aria-hidden="true"><path class="t" d="M40 170 V70 M40 105 L10 75 M40 92 L72 62"/><circle cx="40" cy="48" r="38"/><circle cx="8" cy="68" r="22"/><circle cx="76" cy="58" r="24"/></svg>
    <div class="dh-text"><h2 id="desk-h">Quy luật có ở khắp nơi quanh bạn</h2>
    <p>Chiều cao cây lúa, số cuộc gọi tổng đài, tỉ lệ hạt nảy mầm. Học xác suất từ những gì bạn nhìn thấy, và chăm cho cây của mình lớn lên.</p>
    <div class="btn-row">${btn('#trang-chu?cong-cu=phan-loai', 'Chơi phân loại mẫu')}</div></div>`,
};

// Xã hội: a looping scene in #hỏi-đáp-chung. Messages stack from the bottom like a chat (a new one pushes the older
// up); "… đang soạn tin" stays on one fixed line under them.
const SCENE = [
  { who: 'Bạn', cls: '', text: 'Khi nào dùng Poisson thay cho nhị thức?' },
  { who: 'Minh', cls: 'ai', text: 'Khi n lớn (n ≥ 50) và p nhỏ (p ≤ 0,1): đặt λ = np rồi dùng Poisson.' },
];
function chatLoop(sec) {
  const log = sec.querySelector('.dh-log'), typing = sec.querySelector('.dh-typing');
  const msg = (m) => { const d = document.createElement('div'); d.className = 'dh-msg'; d.innerHTML = `<i class="${m.cls}"></i><div><b>${m.who}</b><p>${m.text}</p></div>`; return d; };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { log.append(...SCENE.map(msg)); return; }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  (async () => {
    await wait(50);
    while (sec.isConnected) {
      log.replaceChildren(); log.classList.remove('out');
      for (const m of SCENE) {
        await wait(900); typing.textContent = `${m.who} đang soạn tin…`;
        await wait(1600); typing.textContent = ''; log.append(msg(m));
      }
      await wait(4500); log.classList.add('out'); await wait(700);
    }
  })();
}

// The other modes: a short looping scene that fits each one (ends when the hero leaves the page; none under
// reduced motion, where the static picture stays).
const PLAY = {
  // Không gian: the notes are pinned one by one, then the links between them are drawn.
  'khong-gian': [(s) => s.querySelector('.dh-board').classList.remove('on', ...[1, 2, 3, 4].map((i) => `n${i}`)), ...[1, 2, 3, 4].map((i) => (s) => s.querySelector('.dh-board').classList.add(`n${i}`)), (s) => s.querySelector('.dh-board').classList.add('on'), 4000],
  // Logic: the highlight walks through the 4 steps of the test.
  logic: [0, 1, 2, 3].map((k) => (s) => s.querySelectorAll('.dh-proof > div').forEach((d, i) => { d.classList.toggle('on', i === k); d.classList.toggle('done', i < k); })),
  // Ngôn ngữ: a phrase is highlighted, then «Kể chuyện giúp mình» appears.
  'ngon-ngu': [(s) => s.querySelector('.dh-cols').classList.remove('hl', 'ask'), (s) => s.querySelector('.dh-cols').classList.add('hl'), (s) => s.querySelector('.dh-cols').classList.add('ask'), 2500],
  // Âm nhạc: the playing track moves down the list; the cover's bars move (CSS).
  'am-nhac': [0, 1, 2, 3].map((k) => (s) => s.querySelectorAll('.dh-tracks li').forEach((li, i) => li.classList.toggle('on', i === k))),
  // Vận động: the lessons are done one after another along the path.
  'van-dong': [...Array.from({ length: 8 }, (_, k) => (s) => s.querySelectorAll('.dh-dot').forEach((d, i) => { d.classList.toggle('done', i < k); d.classList.toggle('now', i === k); }))],
  // Nội tâm: breathe in 4 s, out 4 s (with the circle).
  'noi-tam': [(s) => { s.querySelector('.dh-breath').textContent = 'Hít vào…'; }, 2700, (s) => { s.querySelector('.dh-breath').textContent = 'Thở ra…'; }, 2700], // 1,3 s + 2,7 s = 4 s each, in step with the 8 s circle
  // Thiên nhiên: the tree grows in three steps, then starts again as a sapling.
  'tu-nhien': [(s) => s.querySelector('.dh-tree').setAttribute('data-g', '1'), (s) => s.querySelector('.dh-tree').setAttribute('data-g', '2'), (s) => s.querySelector('.dh-tree').setAttribute('data-g', '3'), 3000],
};
function play(id, sec) {
  const steps = PLAY[id];
  if (!steps || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  sec.classList.add('playing');
  let i = 0;
  const next = () => {
    if (!sec.isConnected && i > 1) return;
    const st = steps[i % steps.length]; i++;
    if (typeof st === 'number') { setTimeout(next, st); return; }
    st(sec); setTimeout(next, 1300);
  };
  setTimeout(next, 100);
}

/** The hero section of a mode's home page. */
export function heroOf(id) {
  const s = document.createElement('section');
  s.className = `desk-hero dh dh-${id}`;
  s.setAttribute('aria-labelledby', 'desk-h');
  s.innerHTML = A[id]?.() || '';
  if (id === 'giao-tiep') chatLoop(s); else play(id, s);
  return s;
}
