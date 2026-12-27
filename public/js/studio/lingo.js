// Chế độ Ngôn ngữ: a floating table of contents for the page being read, Đọc lướt / Đọc sâu, "highlight any passage → the AI retells it as a story" (task «story»), and quick critical-thinking cards.
import { h, rich, errorBox, loading } from '../ui.js';
import { ai } from '../api.js';
import { tool } from './kit.js';

const pane = () => document.querySelector('.pane:not([hidden])');
let mode = (() => { try { return localStorage.getItem('xstk.v2.read') === 'tldr' ? 'tldr' : 'deep'; } catch { return 'deep'; } })();

/** Skim: keep headings, the first paragraph of each section, and any paragraph with a formula or bold key term. */
function markSkim(root) {
  root?.querySelectorAll('.rich p, .rich li').forEach((p) => {
    const prev = p.previousElementSibling;
    const keep = p.querySelector('.katex, strong, b') || !prev || /^H[1-6]$/.test(prev.tagName) || p.closest('.definition');
    p.toggleAttribute('data-skim-hide', !keep);
  });
}

function readingSide(el) {
  const toc = h('ol.toc');
  const deepB = h('button', { type: 'button' }), skimB = h('button', { type: 'button' });
  const note = h('p.muted.toc-empty');
  let io;
  const paint = () => {
    const root = pane();
    markSkim(root);
    document.body.dataset.read = mode;
    deepB.textContent = 'Đọc sâu'; skimB.textContent = 'Đọc lướt';
    deepB.setAttribute('aria-pressed', String(mode === 'deep')); skimB.setAttribute('aria-pressed', String(mode === 'tldr'));
    const heads = [...(root?.querySelectorAll('h2, h3') || [])].filter((x) => x.textContent.trim() && !x.closest('.side, dialog'));
    io?.disconnect();
    toc.replaceChildren(...heads.map((x, i) => {
      x.id ||= `muc-${i}`;
      return h(`li.${x.tagName.toLowerCase()}`, {}, h('button', { type: 'button', onclick: () => x.scrollIntoView({ block: 'start' }) }, x.textContent.trim()));
    }));
    note.textContent = heads.length ? '' : 'Mục lục hiện khi trang có nội dung (ví dụ sau khi AI soạn bài).';
    io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { const i = heads.indexOf(e.target); toc.querySelectorAll('button').forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current'))); } }), { rootMargin: '0px 0px -70% 0px' });
    heads.forEach((x) => io.observe(x));
  };
  deepB.onclick = () => { mode = 'deep'; try { localStorage.setItem('xstk.v2.read', mode); } catch { /* ignore */ } paint(); };
  skimB.onclick = () => { mode = 'tldr'; try { localStorage.setItem('xstk.v2.read', mode); } catch { /* ignore */ } paint(); };
  let t = 0;
  const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(paint, 300); });
  const root = pane();
  if (root) mo.observe(root, { childList: true, subtree: true });
  el.append(h('section.read-side', { 'aria-label': 'Đọc' },
    h('div.read-toggle', { role: 'group', 'aria-label': 'Cách đọc' }, skimB, deepB),
    h('h2', {}, 'Mục lục'), toc, note,
    h('p.muted', {}, 'Bôi đen một đoạn bất kì để AI kể lại thành câu chuyện.'), storyHistory(true)));
  paint();
  addEventListener('routechange', () => mo.disconnect(), { once: true });
}

// ---- Highlight → story
function selectionAsk() {
  const btn = h('button.story-btn', { type: 'button', hidden: true }, 'Kể chuyện giúp mình');
  const box = h('aside.story-box', { hidden: true, 'aria-live': 'polite', 'aria-label': 'Giải thích theo lối kể chuyện' });
  let text = '';
  const place = () => {
    const sel = getSelection();
    const s = sel && !sel.isCollapsed ? sel.toString().trim() : '';
    const inView = sel?.rangeCount && sel.getRangeAt(0).commonAncestorContainer.parentElement?.closest?.('.view');
    if (s.length < 8 || s.length > 1500 || !inView) { btn.hidden = true; return; }
    text = s;
    const r = sel.getRangeAt(0).getBoundingClientRect();
    btn.style.left = `${Math.min(innerWidth - 220, Math.max(8, r.left))}px`;
    btn.style.top = `${Math.min(innerHeight - 56, Math.max(8, r.top - 48))}px`;
    btn.hidden = false;
  };
  const ask = async () => {
    btn.hidden = true;
    const close = h('button.btn.btn-ghost', { type: 'button', onclick: () => { box.hidden = true; } }, 'Đóng');
    const wait = loading('AI đang kể…');
    box.replaceChildren(h('div.story-head', {}, h('b', {}, 'Kể chuyện'), close), h('blockquote', {}, text.length > 220 ? `${text.slice(0, 220)}…` : text), wait);
    box.hidden = false;
    try {
      const page = document.querySelector('[data-title]')?.textContent || '';
      const d = await ai('story', { text, page });
      wait.replaceWith(rich(String(d.answer || 'AI chưa kể được. Thử bôi đen đoạn khác.')));
      if (d.answer) saveStory({ text, page, answer: String(d.answer), at: Date.now() });
    } catch (e) { wait.replaceWith(errorBox(e)); }
  };
  btn.addEventListener('mousedown', (e) => e.preventDefault()); // keep the selection
  btn.onclick = ask;
  const onUp = () => setTimeout(place, 10);
  document.addEventListener('mouseup', onUp); document.addEventListener('keyup', onUp); document.addEventListener('touchend', onUp);
  const onScroll = () => { btn.hidden = true; };
  addEventListener('scroll', onScroll, { passive: true });
  document.body.append(btn, box);
  return () => {
    document.removeEventListener('mouseup', onUp); document.removeEventListener('keyup', onUp); document.removeEventListener('touchend', onUp);
    removeEventListener('scroll', onScroll); btn.remove(); box.remove(); delete document.body.dataset.read;
  };
}

export const MYTHS = [
  ['p-value = 0,03 nghĩa là H₀ đúng với xác suất 3%.', 'Sai. p-value là xác suất, khi giả sử H₀ đúng, để gặp một mẫu ít nhất "cực đoan" như mẫu đã có. Nó không phải xác suất để H₀ đúng.'],
  ['Không bác bỏ H₀ nghĩa là H₀ đúng.', 'Sai. Đó chỉ là chưa đủ bằng chứng để bác bỏ; mẫu lớn hơn có thể cho kết luận khác.'],
  ['Khoảng tin cậy 95% vừa tính chứa μ với xác suất 95%.', 'Chưa đúng. μ là một số cố định: khoảng đã tính hoặc chứa nó, hoặc không. 95% nói về phương pháp: lặp lại việc lấy mẫu nhiều lần thì khoảng 95% số khoảng tạo ra sẽ chứa μ.'],
  ['Hai biến cố xung khắc thì độc lập.', 'Sai. Nếu P(A), P(B) > 0 và A, B xung khắc thì P(AB) = 0 ≠ P(A).P(B): chúng phụ thuộc nhau (biết A xảy ra thì B chắc chắn không xảy ra).'],
  ['P(A/B) = P(B/A).', 'Sai. Hai xác suất này khác nhau và nối với nhau qua công thức Bayes. Ví dụ: P(dương tính / có bệnh) khác P(có bệnh / dương tính).'],
  ['Tung xu ra ngửa 5 lần liền thì lần sau dễ ra sấp hơn.', 'Sai. Các lần tung độc lập: lần sau vẫn có xác suất 0,5. Đây là ngộ nhận của con bạc.'],
  ['Tăng cỡ mẫu gấp đôi thì sai số giảm một nửa.', 'Sai. Độ chính xác ε tỉ lệ với 1/√n: muốn ε giảm một nửa phải tăng n gấp 4.'],
  ['Phương sai mẫu luôn chia cho n.', 'Ước lượng không chệch của σ² là s², chia cho n − 1. Chia cho n là ŝ², chệch xuống khi mẫu nhỏ.'],
];
function myths() {
  return tool('phan-bien', 'Góc phản biện nhanh', 'Mỗi thẻ là một câu nghe có vẻ đúng. Nghĩ xem đúng hay sai, rồi bấm để lật.',
    h('div.myths', {}, MYTHS.map(([claim, truth]) => {
      const b = h('button.myth', { type: 'button', 'aria-expanded': 'false' }, h('span.myth-claim', {}, claim), h('span.myth-truth', {}, truth));
      b.onclick = () => b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'));
      return b;
    })));
}

// ---- History of «Kể chuyện giúp mình»: the last 30 stories, kept in this browser.
const SKEY = 'xstk.v2.stories';
const stories = () => { try { return JSON.parse(localStorage.getItem(SKEY)) || []; } catch { return []; } };
function saveStory(s) {
  try { localStorage.setItem(SKEY, JSON.stringify([s, ...stories()].slice(0, 30))); } catch { /* full / private mode */ }
  dispatchEvent(new Event('storychange'));
}
function storyHistory(compact = false) {
  const list = h('div.story-hist');
  const paint = () => {
    if (!list.isConnected && list.dataset.on) { removeEventListener('storychange', paint); return; }
    list.dataset.on = '1';
    const all = stories();
    list.replaceChildren(...(all.length ? all.slice(0, compact ? 5 : 30).map((s, i) => h('details', {},
      h('summary', {}, h('span', {}, s.text.length > 70 ? `${s.text.slice(0, 70)}…` : s.text),
        h('small', {}, `${s.page ? `${s.page} · ` : ''}${new Date(s.at).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`)),
      rich(s.answer),
      compact ? '' : h('button.btn.btn-ghost', { type: 'button', onclick: () => { if (confirm('Xoá câu chuyện này khỏi lịch sử? Không khôi phục được.')) { const a = stories(); a.splice(i, 1); localStorage.setItem(SKEY, JSON.stringify(a)); paint(); } } }, 'Xoá')))
      : [h('p.muted', {}, 'Chưa có câu chuyện nào. Bôi đen một đoạn trong bài rồi bấm «Kể chuyện giúp mình».')]));
  };
  addEventListener('storychange', paint);
  paint();
  return compact ? h('section.story-side', { 'aria-label': 'Lịch sử kể chuyện' }, h('h2', {}, 'Lịch sử kể chuyện'), list)
    : tool('lich-su-ke-chuyen', 'Lịch sử kể chuyện', 'Những đoạn bạn đã nhờ AI kể lại, mới nhất ở trên. Chỉ lưu trên trình duyệt này.', list);
}

export function home(root) {
  root.append(myths(), storyHistory(), tool('ke-chuyen', 'Bôi đen để nghe kể chuyện', 'Trong mọi trang (lí thuyết, định lí, lời giải), bôi đen một đoạn khó hiểu rồi bấm "Kể chuyện giúp mình": AI kể lại bằng một tình huống đời thường.',
    h('div.btn-row', {}, h('a.btn.btn-primary', { href: '#ly-thuyet' }, 'Mở một bài lí thuyết'))));
}
export function side(el) { readingSide(el); }
export function global() { return selectionAsk(); }
