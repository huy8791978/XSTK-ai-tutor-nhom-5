// «Câu này sai»: an AI-written question can carry a wrong answer. The button copies everything needed to work it again,
// for the student to send to the group. Nothing is sent from here.
import { h, toast } from './ui.js';

const LETTER = 'ABCD';
/** q: { prompt, options?, answer?, topic?, solution | explain }. picked: index of the student's choice. */
export function reportText(q, picked) {
  const opts = Array.isArray(q.options) ? q.options : [];
  return [
    'CÂU HỎI AI CÓ THỂ SAI · AI Classroom', q.topic ? `Chủ đề: ${q.topic}` : '',
    '', String(q.prompt ?? ''), ...opts.map((o, k) => `${LETTER[k] ?? k + 1}. ${String(o).replace(/^[A-D][.)]\s*/, '')}`), '',
    opts.length ? `Đáp án của AI: ${LETTER[+q.answer] ?? '?'}` : '', opts.length && Number.isInteger(picked) && picked >= 0 ? `Tôi chọn: ${LETTER[picked]}` : '',
    `Lời giải của AI: ${q.solution || q.explain || 'không có'}`,
  ].filter((x, i, a) => x || a[i - 1]).join('\n');
}

/** The button under a solution. picked() gives the choice at that moment; onReport runs once. */
export function reportButton(q, picked = () => null, onReport) {
  const box = h('div.wrong-q', {}), b = h('button.btn.btn-ghost', { type: 'button' }, 'Câu này sai');
  let told = false;
  b.onclick = async () => {
    const text = reportText(q, picked());
    if (!told) { told = true; onReport?.(); }
    box.querySelector('.field')?.remove();
    try { await navigator.clipboard.writeText(text); toast('Đã chép đề, đáp án và lời giải. Dán vào tin nhắn gửi nhóm để kiểm tra lại.'); } catch { // no permission: show it to copy by hand
      const area = h('textarea', { rows: 6, readonly: true }); area.value = text;
      box.append(h('label.field', {}, h('span', {}, 'Chép đoạn này rồi gửi cho nhóm'), area)); area.select();
    }
  };
  box.append(b);
  return box;
}
