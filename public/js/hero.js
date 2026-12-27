// Hero of each mode's home page (bản A, chosen from docs/hero-v2/): one picture that says how this mode learns.
// «Bắt đầu / Học tiếp» above it is the one filled button of the page, so here they are outlined.
// Static markup only; links lead to real pages or to the mode's tools (#trang-chu?cong-cu=…).
import { getProgress } from './progress.js';
import { showLab } from './lab.js';

const btn = (href, t, ghost) => `<a class="btn ${ghost ? 'btn-ghost' : ''}" href="${href}">${t}</a>`;
const LESSONS = ['Xác suất và công thức tính', 'Biến ngẫu nhiên', 'Một số phân phối thông dụng', 'Mẫu ngẫu nhiên', 'Ước lượng khoảng', 'Kiểm định giả thiết', 'So sánh 2 tham số'];

const A = {
  'khong-gian': () => `<div class="dh-text"><h2 id="desk-h">Nhìn thấy xác suất trước khi tính nó</h2>
    <p>Ở mỗi hàng đinh, viên bi rẽ trái hay phải là ngẫu nhiên. Thả đủ nhiều, chúng xếp thành đúng hình của phân phối nhị thức.</p>
    <div class="btn-row">${btn('#ban-do', 'Mở sơ đồ tư duy')}${btn('#trang-chu?cong-cu=infographic', 'Xem infographic', true)}</div></div>
    <div class="dh-galton"></div>`,
  logic: () => `<div class="dh-text"><h2 id="desk-h">Mỗi kết luận đều đi qua từng bước</h2>
    <p>Giả thiết, miền bác bỏ, tiêu chuẩn, kết luận. Bạn thấy rõ mình đang ở bước nào và vì sao.</p>
    <div class="btn-row">${btn('#kiem-dinh', 'Giải bài kiểm định')}${btn('#trang-chu?cong-cu=sandbox', 'Mở hộp cát', true)}</div></div>
    <div class="dh-proof" aria-label="Ví dụ các bước kiểm định"><div><b>1</b>H₀: μ = 1000 ; H₁: μ &lt; 1000</div><div><b>2</b><span>W = (−∞ ; −z<sub>α</sub>) = (−∞ ; −1,65)</span></div><div class="on"><b>3</b><span>Z<sub>qs</sub> = (980 − 1000) / (60/√36) = −2</span></div><div><b>4</b><span>Z<sub>qs</sub> ∈ W ⇒ bác bỏ H₀</span></div></div>`,
  'ngon-ngu': () => `<div class="dh-mag"><div class="dh-mast"><span>AI Classroom · Ngôn ngữ</span><span>Bài 1 · Xác suất</span></div>
    <h2 id="desk-h">Hiểu xác suất qua từng câu chữ</h2>
    <div class="dh-cols"><p>Xác suất là tỉ lệ dự đoán về một hiện tượng mà <mark class="dh-hl">chưa biết trước kết quả xảy ra như thế nào</mark>.<span class="dh-ask" aria-hidden="true">Kể chuyện giúp mình</span> Mỗi định nghĩa ở đây được viết thành lời, kèm ví dụ và lí do, để bạn đọc chậm, gạch chân và tự diễn đạt lại.</p></div>
    <div class="btn-row">${btn('#ly-thuyet', 'Đọc bài lí thuyết')}</div></div>`,
  'am-nhac': () => `<div class="dh-text"><h2 id="desk-h">Nghe bài học như nghe một album</h2>
    <p>Bảy bài, bảy track. Giọng đọc kể lại công thức thành lời, âm nền giữ bạn trong nhịp.</p>
    <ol class="dh-tracks">${LESSONS.slice(0, 4).map((t, i) => `<li>${t}</li>`).join('')}</ol>
    <div class="btn-row">${btn('#trang-chu?cong-cu=podcast', 'Phát podcast')}</div></div>
    <div class="dh-cover" aria-hidden="true"><b>Phân phối thông dụng</b><svg viewBox="0 0 320 90" preserveAspectRatio="none">${Array.from({ length: 40 }, (_, i) => { const hh = 8 + 78 * Math.exp(-((i - 19.5) ** 2) / 98); return `<rect x="${i * 8 + 2}" y="${(90 - hh).toFixed(1)}" width="4" height="${hh.toFixed(1)}" rx="2"/>`; }).join('')}</svg></div>`,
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
    <div class="dh-text"><h2 id="desk-h">Quy luật có ở khắp nơi quanh bạn</h2>
    <p>Chiều cao cây lúa, số cuộc gọi tổng đài, tỉ lệ hạt nảy mầm. Học xác suất từ những gì bạn nhìn thấy, và chăm cho cây của mình lớn lên.</p>
    <div class="btn-row">${btn('#trang-chu?cong-cu=phan-loai', 'Chơi phân loại mẫu')}</div></div>
    <canvas class="dh-plant" width="920" height="920" aria-hidden="true"></canvas>`,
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

// Thiên nhiên: the chosen plant, fully grown, on the hill; choosing another one plants it anew.
async function garden(s) {
  const { TOP, getKind, plantPicker, show } = await import('./plants.js');
  if (!s.isConnected) return;
  const plant = s.querySelector('.dh-plant');
  const set = (kind) => { plant.dataset.kind = kind; show(plant, kind, TOP, { animate: true, windy: true }); };
  const chosen = (e) => { if (s.isConnected) set(e.detail); else removeEventListener('treekind', chosen); };
  addEventListener('treekind', chosen);
  s.append(plantPicker());
  set(getKind());
}

/** The hero section of a mode's home page. */
export function heroOf(id) {
  const s = document.createElement('section');
  s.className = `desk-hero dh dh-${id}`;
  s.setAttribute('aria-labelledby', 'desk-h');
  s.innerHTML = A[id]?.() || '';
  if (id === 'giao-tiep') chatLoop(s); else if (id === 'khong-gian') showLab(s.querySelector('.dh-galton'), 'galton'); else if (id === 'tu-nhien') garden(s); else play(id, s);
  return s;
}
