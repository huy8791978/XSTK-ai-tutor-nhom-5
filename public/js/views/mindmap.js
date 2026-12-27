// Interactive mind map (markmap): click a node to fold/unfold, drag to pan, pinch/scroll to zoom. KaTeX inside nodes.
import { h, run, loading, toast } from '../ui.js';
import { ai } from '../api.js';
import { plainMath } from '../md.js';
import { COURSE, COURSE_EN } from '../course-map.js';
import { getLang } from '../i18n.js';
import { mindmap3d } from '../mindmap3d.js';

// Safari (and every iPhone browser, all WebKit) draws KaTeX inside the map's SVG foreignObject at the wrong place:
// the formulas pile up in the corner. There the map shows math as Unicode text instead.
const WEBKIT = typeof navigator !== 'undefined' && /AppleWebKit/.test(navigator.userAgent) && !/Chrome\/|Chromium|Edg\//.test(navigator.userAgent);
const forMap = (md) => (WEBKIT ? plainMath(md) : md);

export const meta = { title: 'Bản đồ tư duy', lede: 'Bấm vào một nút để thu gọn hoặc mở rộng, kéo để di chuyển, cuộn hoặc chụm hai ngón để phóng to.\nBấm «Xem 3D» để xoay bản đồ trong không gian. AI có thể vẽ bản đồ cho bất kì chủ đề nào.' };


let lib; // markmap modules, loaded once on first visit
const loadLib = () => (lib ??= Promise.all([
  import('https://cdn.jsdelivr.net/npm/markmap-lib@0.18.12/+esm'),
  import('https://cdn.jsdelivr.net/npm/markmap-view@0.18.12/+esm'),
]).catch((e) => { lib = null; throw e; }));

// The map is laid out and fitted by the size of its text, so its fonts (css: --markmap-font, KaTeX) must be here first:
// text that widens afterwards runs out of the frame. A slow network does not hold the map back for long.
const fontsFor = (text) => Promise.race([
  Promise.all(['500 15px "Be Vietnam Pro"', '18px KaTeX_Main', 'italic 18px KaTeX_Math'].map((f) => document.fonts.load(f, text))).catch(() => {}),
  new Promise((r) => setTimeout(r, 2000)),
]);

export function render(root) {
  const input = h('input', { type: 'text', id: 'mm-topic', placeholder: 'Ví dụ: Kiểm định giả thuyết về tỉ lệ', maxlength: 120 });
  const bMake = h('button.btn.btn-primary', { type: 'button' }, 'AI vẽ bản đồ');
  const bCourse = h('button.btn', { type: 'button' }, 'Bản đồ toàn môn');
  const status = h('div');
  const svgEl = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svgEl.setAttribute('class', 'markmap'); svgEl.setAttribute('role', 'img'); svgEl.setAttribute('aria-label', 'Bản đồ tư duy');
  const bFit = h('button.btn.btn-ghost', { type: 'button' }, 'Vừa khung');
  const bWide = h('button.btn.btn-ghost', { type: 'button' }, 'Mở hết');
  const b3d = h('button.btn.btn-ghost', { type: 'button', 'aria-pressed': 'false' }, 'Xem 3D');
  const m3 = mindmap3d();
  m3.el.hidden = true;
  const stage = h('section.panel.mm-wrap', { 'aria-label': 'Bản đồ tư duy tương tác' }, h('div.mm-tools', {}, b3d, bWide, bFit), svgEl, m3.el);
  // The map on screen in each language known so far: the course map has both; an AI map starts in the language it
  // was drawn in and gets the other one from the AI the first time the student switches language.
  const COURSE_MAP = { vi: COURSE, en: COURSE_EN };
  let map = COURSE_MAP;
  let mm, transformer, lastMd = COURSE_MAP[getLang()], in3d = false, md3d = null;
  // The 3D view is built from the same markdown, only when it is on screen.
  const sync3d = () => { if (in3d && md3d !== lastMd) { md3d = lastMd; m3.show(lastMd); } };
  b3d.onclick = () => {
    in3d = !in3d;
    b3d.textContent = in3d ? 'Xem 2D' : 'Xem 3D';
    b3d.setAttribute('aria-pressed', String(in3d));
    svgEl.style.visibility = in3d ? 'hidden' : ''; // keep its size: markmap cannot lay out a hidden svg
    m3.el.hidden = !in3d;
    if (in3d) { sync3d(); m3.wake(); } else fit();
  };

  // markmap cannot lay out a hidden map (it measures 0: NaN everywhere). Off this page, drawing waits for the way back.
  const pane = root.closest('.pane') || root;
  let pending = false;
  const away = () => pane.hidden && (pending = true);
  const fit = () => away() || mm?.fit();

  async function show(markdown) {
    lastMd = markdown;
    sync3d();
    const [{ Transformer }, { Markmap, deriveOptions }] = await loadLib();
    await fontsFor(markdown);
    if (markdown !== lastMd || away()) return; // another map was asked for meanwhile, or the page was left
    transformer ??= new Transformer();
    const { root: tree } = transformer.transform(forMap(markdown));
    const opts = deriveOptions({ colorFreezeLevel: 2, initialExpandLevel: 2, maxWidth: 460, spacingVertical: 12, spacingHorizontal: 90, duration: 450, maxInitialScale: 1 });
    // Branch inks from the theme (ultra, red, green, gold-ink), so the map stays readable in dark mode too.
    const css = getComputedStyle(document.documentElement), inks = ['--ultra', '--red', '--green', '--gold-ink'].map((v, i) => css.getPropertyValue(v).trim() || ['#1B2A8C', '#D7263D', '#0E9F6E', '#7A5A00'][i]);
    opts.color = (node) => inks[(node.state?.path?.split('.')[1] ?? 0) % 4];
    if (!mm) mm = Markmap.create(svgEl, opts); else mm.setOptions(opts);
    mm.setData(tree).then(fit); // fitting before it is laid out measures nothing
    // d3 transitions wait on frames; do not block the caller
  }

  const showSafe = (markdown) => { if (!mm) status.replaceChildren(loading('Đang tải bản đồ tư duy…')); return show(markdown).then(() => status.replaceChildren()).catch(() => status.replaceChildren(h('div.error', { role: 'alert' }, 'Không tải được thư viện bản đồ tư duy. Kiểm tra kết nối mạng rồi tải lại trang.'))); };
  addEventListener('themechange', () => { if (mm && lastMd) show(lastMd); }); // branch inks are read from the theme
  bCourse.onclick = () => { map = COURSE_MAP; status.replaceChildren(); showSafe(map[getLang()]); };
  bFit.onclick = () => (in3d ? m3.fit() : fit());
  bWide.onclick = async () => {
    if (in3d) { m3.expandAll(); return; }
    const [{ Transformer }] = await loadLib();
    const { root: tree } = new Transformer().transform(forMap(lastMd));
    mm?.setOptions({ initialExpandLevel: -1 }); await mm?.setData(tree); fit();
  };
  bMake.onclick = () => {
    const t = input.value.trim();
    if (!t) { input.focus(); return toast('Hãy nhập chủ đề, hoặc bấm «Bản đồ toàn môn».'); }
    run(bMake, status, async () => {
      const d = await ai('mindmap', { topic: t });
      if (!d.markdown) throw new Error('AI chưa vẽ được bản đồ. Thử lại.');
      map = { [getLang()]: d.markdown };
      await show(d.markdown);
      return [];
    }, 'AI đang vẽ bản đồ…');
  };
  input.addEventListener('keydown', (e) => { if (e.key === 'Enter') bMake.click(); });

  root.append(
    h('div.toolbar', {}, h('label.field', { for: 'mm-topic', style: 'max-width:520px;flex-basis:360px' }, h('span', {}, 'Chủ đề'), input), h('div.btn-row', {}, bMake, bCourse)),
    status, stage);
  setTimeout(() => showSafe(lastMd)); // not rAF: a background tab would never paint the map

  // EN/VI switch: show the map in the new language; on another page the switch waits for the way back.
  const relang = () => {
    if (away()) return;
    pending = false;
    const to = getLang(), shown = map;
    if (shown[to]) { status.replaceChildren(); showSafe(shown[to]); return; }
    run(bMake, status, async () => {
      const d = await ai('translate', { items: [shown.vi ?? shown.en], to });
      const text = typeof d.items?.[0] === 'string' ? d.items[0].trim() : '';
      if (!text) throw new Error('Chưa dịch được bản đồ. Đổi ngôn ngữ lại để thử lần nữa.');
      shown[to] = text;
      if (map === shown && getLang() === to) await show(text); // not replaced or switched back meanwhile
      return [];
    }, 'Đang dịch bản đồ tư duy…');
  };
  addEventListener('langchange', relang);
  addEventListener('hashchange', () => { if (pending && !pane.hidden) relang(); });
}
