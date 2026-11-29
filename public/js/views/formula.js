// Formula Q&A: say a formula in words and get it back written out in full and read aloud; or give a Word file,
// PDF or photo and hear every formula in it read in full. Real-time voice (Gemini Live) when available; otherwise
// a text model writes the formulas and their reading, and the reading is played with the TTS voice.
import { h, icon, rich, run, toast } from '../ui.js';
import { ensureConsent } from '../consent.js';
import { ai } from '../api.js';
import { mathField } from '../mathinput.js';
import { uploader } from '../uploader.js';
import { speak, stopSpeaking, getGender, setGender } from '../voice.js';
import { teacher } from '../teacher.js';
import { getLang } from '../i18n.js';
import { liveSession, canLive } from '../live.js';
import { liveThread } from '../livethread.js';
import { boardToggle } from '../board.js';
import { collectFormulas, downloadWord, printPdf } from '../export.js';
import { tr } from '../i18n.js';

export const meta = { title: 'Hỏi đáp công thức', lede: 'Đọc một công thức bằng lời, gia sư viết nó ra đầy đủ và đọc lại rõ từng kí hiệu.\nHoặc gửi file Word, PDF, ảnh có công thức để nghe đọc đầy đủ mọi công thức trong đó.' };

const LABEL = {
  idle: canLive() ? 'Bấm Nói công thức rồi đọc công thức bằng lời, hoặc gõ / gửi tệp bên dưới.' : 'Gõ công thức hoặc gửi tệp bên dưới; bấm Nói ở ô nhập để đọc bằng giọng.',
  connecting: 'Đang kết nối với gia sư…', listening: 'Gia sư đang nghe công thức của bạn…', thinking: 'Gia sư đang viết công thức…', speaking: 'Gia sư đang đọc công thức…',
  fallback: 'Giọng nói trực tiếp đang bận nên đã chuyển sang chế độ thường: bấm Nói ở ô nhập, hoặc gõ / gửi tệp.',
};
const MAX_TEXT = 6000; // longer files are read up to here

/** Read a long text aloud in pieces the TTS accepts, one after another. */
function speakAll(text, { onStart, onEnd } = {}) {
  const parts = [];
  for (const s of String(text).match(/(?:[^.!?;\n]|\.(?=\d))+[.!?;]*\s*/g) || []) {
    if (parts.length && (parts.at(-1) + s).length < 900) parts[parts.length - 1] += s; else parts.push(s);
  }
  let i = 0, started = false, stopped = false;
  const next = () => {
    if (stopped) return; // a stopped reading must not report "done" later: that would reset the next question's status
    if (i >= parts.length) { onEnd?.(); return; }
    speak(parts[i++], { onStart: () => { if (!started && !stopped) { started = true; onStart?.(); } }, onEnd: next });
  };
  next();
  return () => { stopped = true; stopSpeaking(); };
}

export function render(root) {
  let live = null, stopReading = null;
  const thread = h('div.thread.fx-thread', { 'aria-live': 'polite' });
  const status = h('p.tutor-status', { role: 'status' }, LABEL.idle);
  // The same teacher as on the voice page: listens, thinks and speaks with the conversation; Nam / Nữ switches voice and face.
  const face = teacher(getGender());
  const genderBtns = ['female', 'male'].map((g) => h('button', { type: 'button', 'data-g': g, 'aria-pressed': String(getGender() === g) }, g === 'male' ? 'Giọng nam' : 'Giọng nữ'));
  const genderToggle = h('div.gender-toggle', { role: 'group', 'aria-label': 'Chọn giọng đọc' }, genderBtns);
  genderToggle.addEventListener('click', (e) => {
    const g = e.target.closest('button')?.dataset.g;
    if (!g || g === getGender()) return;
    setGender(g); face.dataset.gender = g;
    genderBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.g === g)));
    if (live?.active) live.configure({ gender: g });
  });
  const setState = (s) => { status.textContent = LABEL[s] || LABEL.idle; stage.dataset.state = s; face.dataset.state = s === 'connecting' ? 'thinking' : s; };

  // The voice model shows at most the first line (several show_math calls mid-speech break the voice), so the whole
  // chain is written by the text model and replaces what it showed, in the same message. It is asked as soon as the
  // tutor starts answering (from the question), so the text usually arrives while the voice is still reading; only
  // if that fails is it asked again at the end, with what the tutor read. The student's words come back corrected.
  const write = (t, reply) => {
    const box = h('div'); t.bubble.append(box);
    return ai('mathNotes', { kind: 'spoken', text: t.text || t.user, reply }).then((d) => {
      const lines = String(d.math || '').split('\n').filter((l) => l.trim()).length;
      if (!lines) { box.remove(); return false; }
      t.bubble.querySelectorAll(':scope > .rich').forEach((n) => n.remove()); // the voice model's partial lines
      // A line whose closing $ the model forgot would show raw LaTeX: close it.
      const math = String(d.math).split('\n').map((l) => ((l.match(/(?<!\\)\$/g) || []).length % 2 ? `${l}$` : l)).join('\n');
      box.replaceChildren(rich(math)); t.said.hidden = true; t.locked = true; // one written message: lead-in and formula per line
      if (d.question && t.heard && t.me) t.me.replaceChildren(h('p', {}, String(d.question))); // speech recognition, corrected (typed text stays as typed)
      return true;
    }).catch(() => { box.remove(); return false; });
  };
  const view = liveThread(thread, { formulasOnly: true,
    onAnswer: (t) => { if (!t.fromFile) t.notes = write(t); },
    onTurn: (t) => {
      if (!t.user || !t.bubble || t.fromFile || t.retried) return;
      (t.notes || Promise.resolve(false)).then((ok) => {
        if (ok || t.retried) return;
        t.retried = true; // once: a turn reopened by a late continuation is not written again
        t.notes = write(t, t.ai.trim().slice(-4000));
      });
    } });

  const bLive = h('button.btn.btn-primary', { type: 'button', hidden: !canLive() }, icon('mic'), h('span', {}, 'Nói công thức'));
  const bStop = h('button.btn.btn-ghost', { type: 'button', onclick: () => { live?.interrupt(); stopReading?.(); stopReading = null; if (!live?.active) setState('idle'); } }, 'Dừng đọc');
  const setLive = (on) => { bLive.lastChild.textContent = on ? 'Kết thúc' : 'Nói công thức'; bLive.classList.toggle('btn-primary', !on); bLive.classList.toggle('btn-danger', on); };

  function startLive() {
    stopReading?.();
    live = liveSession({ mode: 'formula', on: (e, d) => {
      if (e === 'state') setState(d);
      else if (e === 'user') view.user(d);
      else if (e === 'ai') view.ai(d);
      else if (e === 'math') view.math(d);
      else if (e === 'turn' || e === 'interrupted') view.end();
      else if (e === 'switch') view.restart();
      else if (e === 'nomic') toast('Không dùng được micro. Bạn vẫn gõ hoặc gửi tệp được, gia sư đọc bằng giọng.');
      else if (e === 'end') { setLive(false); view.end(); live = null; setState('idle'); }
      else if (e === 'unavailable') fallBack();
    } });
    setLive(true);
    live.start().catch(() => fallBack());
  }
  /** Real-time voice gone: finish the pending request the ordinary way. */
  function fallBack() {
    const t = view.current, pending = t && !t.closed && !t.ai ? t : null;
    view.end();
    live?.stop(true); live = null;
    setLive(false);
    setState('idle'); status.textContent = LABEL.fallback;
    if (pending?.user) classic(pending.fromFile ? 'document' : 'spoken', pending.text || pending.user, false);
  }
  bLive.onclick = () => (live?.active ? live.stop() : ensureConsent().then(startLive, (e) => toast(e.message)));
  addEventListener('hashchange', () => { if (!location.hash.startsWith('#cong-thuc')) { live?.stop(); stopReading?.(); } });

  /** Without real-time voice: the text model writes the formulas and their reading; the TTS reads it. */
  function classic(kind, text, show = true, label = text) {
    if (show) thread.append(h('div.msg.me', {}, rich(label)));
    const slot = h('div'); thread.append(slot);
    setState('thinking');
    run(bRead, slot, async () => {
      const d = await ai('mathNotes', { kind, text: text.slice(0, MAX_TEXT) });
      const msg = h('div.msg.ai', {}, d.math ? rich(d.math) : null); // only the formula on screen; its reading is spoken
      // Idle as soon as the answer is on screen; "reading" only while sound really plays (a voice that never starts
      // must not leave «Gia sư đang viết/đọc…» up for good).
      setState('idle');
      if (d.speech) stopReading = speakAll(d.speech, { onStart: () => setState('speaking'), onEnd: () => { stopReading = null; setState('idle'); } });
      return msg;
    }, 'Đang viết công thức…').then(() => { if (slot.querySelector('.error')) setState('idle'); });
  }

  /** Send text to be read: into the live conversation when it is on, else the ordinary way. */
  function read(kind, text, label) {
    stopReading?.(); stopReading = null;
    if (live?.active) {
      const ask = kind === 'document'
        ? `${getLang() === 'en' ? 'Read aloud, fully and in order, every formula in this text, and show each one on screen:' : 'Đọc to đầy đủ, theo thứ tự, mọi công thức trong văn bản sau và hiện từng công thức lên màn hình:'}\n${text.slice(0, MAX_TEXT)}`
        : `${getLang() === 'en' ? 'Write out and read aloud in full this formula:' : 'Viết ra và đọc to đầy đủ công thức sau:'} ${text}`;
      view.typed(ask, label);
      Object.assign(view.current, { fromFile: kind === 'document', text });
      live.sendText(ask);
    } else classic(kind, text, true, label);
  }

  // Typed (or dictated) formula
  const field = mathField({ label: 'Gõ, dán hoặc đọc (nút Nói) một công thức', name: 'formula', rows: 3, placeholder: 'Ví dụ: P của A hợp B bằng P A cộng P B trừ P A giao B' });
  const ta = field.querySelector('textarea');
  const bRead = h('button.btn.btn-primary', { type: 'button' }, 'Đọc công thức');
  const sendTyped = (text) => {
    if (!text.trim()) return toast('Hãy nhập, đọc hoặc viết một công thức trên bảng.');
    ta.value = ''; ta.dispatchEvent(new Event('input'));
    read('spoken', text.trim(), text.trim());
  };
  // Handwritten formula on the board (iPad, Apple Pencil): read by OCR into LaTeX, then read like a file.
  const board = boardToggle('Trình bày trên bảng (iPad)');
  const boardOut = h('div');
  function readBoard() {
    const img = board.board.toFile();
    run(bRead, boardOut, async () => {
      const text = String((await ai('ocr', { files: [{ mimeType: img.mimeType, data: img.data }] })).text || '').trim();
      if (!text) throw new Error('Chưa đọc được chữ trên bảng. Hãy viết to, rõ hơn rồi thử lại.');
      thread.append(h('div.msg.me', {}, h('p', {}, h('strong', {}, 'Công thức viết trên bảng:')), h('img.board-shot', { src: `data:${img.mimeType};base64,${img.data}`, alt: 'Bảng viết tay' }), rich(text)));
      board.board.clear();
      read('document', text, 'Đọc đầy đủ các công thức trên bảng');
      return [];
    }, 'Đang đọc bảng…');
  }
  bRead.onclick = () => (ta.value.trim() || board.board.isEmpty() ? sendTyped(ta.value) : readBoard());
  ta.addEventListener('dictation', (e) => {
    const { phase, text } = e.detail;
    if (phase === 'start') { stopReading?.(); setState('listening'); }
    if (phase === 'fail') { e.preventDefault(); setState('idle'); toast('Chưa nghe rõ. Hãy đọc lại hoặc gõ công thức.'); }
    if (phase === 'done') sendTyped(text);
  });

  // Files: Word is read here; photos and PDFs are turned into text (with LaTeX) by OCR first.
  const up = uploader({ compact: true, title: 'Gửi tệp có công thức: Word, PDF, ảnh', label: 'Tải file Word, PDF hoặc ảnh có công thức', hint: 'Tối đa 3 tệp, mỗi tệp ≤ 10 MB. Gia sư đọc đầy đủ mọi công thức trong tệp.' });
  const bFile = h('button.btn.btn-primary', { type: 'button' }, 'Đọc công thức trong tệp');
  const fileOut = h('div');
  bFile.onclick = () => {
    const files = up.files(), docs = up.docs();
    if (!files.length && !docs.length) return toast('Hãy chọn tệp trước.');
    run(bFile, fileOut, async () => {
      const texts = docs.map((d) => d.text);
      for (const f of files) texts.push(String((await ai('ocr', { files: [f] })).text || ''));
      const text = texts.filter((t) => t.trim()).join('\n\n');
      if (!text.trim()) throw new Error('Không thấy chữ hay công thức nào trong tệp.');
      thread.append(h('div.msg.me', {}, h('p', {}, h('strong', {}, 'Văn bản đọc được từ tệp:')), rich(text.slice(0, MAX_TEXT), 'div', true)));
      read('document', text, 'Đọc đầy đủ các công thức trong tệp');
      return [];
    }, 'Đang đọc tệp…');
  };

  // Save the formulas read so far: Word (real equations) or a print page for «Save as PDF». Made in the browser.
  const exportAs = (fn) => {
    try { fn(collectFormulas(thread), tr('Công thức đã đọc · AI Classroom')); } catch (e) { toast(tr(e.message)); }
  };
  const exportBar = h('div.btn-row.export-bar', { role: 'group', 'aria-label': 'Tải công thức về máy' },
    h('button.btn', { type: 'button', onclick: () => exportAs(downloadWord) }, icon('file'), h('span', {}, 'Tải Word (.doc)')),
    h('button.btn', { type: 'button', onclick: () => exportAs(printPdf) }, icon('file'), h('span', {}, 'Xuất PDF')),
    h('small.muted', {}, 'Tải về mọi công thức gia sư đã viết ở trên. PDF: chọn «Lưu thành PDF» trong hộp thoại in.'));
  const stage = h('section.panel.voice-stage', {}, genderToggle, face, status, h('div.btn-row', { style: 'justify-content:center' }, bLive, bStop));
  root.append(stage,
    h('div', { style: 'max-width:900px;margin-top:20px' }, thread, exportBar,
      h('section.panel.compose-box', { 'aria-label': 'Công thức' }, field, h('div.btn-row', { style: 'margin-top:10px' }, bRead, board.btn), board.wrap, boardOut),
      h('section.panel.compose-box.stack', { 'aria-label': 'Tệp có công thức' }, up.el, h('div.btn-row', {}, bFile), fileOut)));
}
