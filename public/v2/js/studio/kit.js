// Shared pieces of the mode tools (js/studio/*): a tool panel, number formatting, drag-and-drop, a soft chime.
import { h, loading, errorBox } from '../ui.js';

/** A tool on the mode's home page; id gives #cc-<id> so plans and links can jump to it. */
export const tool = (id, title, lede, ...kids) => h('section.panel.tool', { id: `cc-${id}`, 'aria-labelledby': `t-${id}` },
  h('h2', { id: `t-${id}` }, title), lede ? h('p.muted', {}, lede) : '', ...kids);

/** Vietnamese decimal comma, up to d decimals, no trailing zeros. */
export const fmt = (x, d = 4) => (Number.isFinite(x) ? String(+x.toFixed(d)).replace('.', ',') : '—');
/** A number typed with a comma or a dot. */
/** Same, inside $…$ (KaTeX would space a bare comma). */
export const fm = (x, d = 4) => fmt(x, d).replace(',', '{,}');
export const val = (input) => Number(String(input.value).trim().replace(',', '.'));

export function field(label, attrs = {}) {
  const input = h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', ...attrs });
  return { input, el: h('label.field', {}, h('span', {}, label), input) };
}

/**
 * Drag a card onto a zone (pointer events: mouse, pen and touch), or tap a card then tap a zone (keyboard: Enter on
 * the card, then Enter on the zone). onDrop(card, zone) decides what happens; return false to send the card back.
 */
export function dragDrop(cards, zones, onDrop) {
  let picked = null;
  const pick = (c) => { picked?.classList.remove('picked'); picked = picked === c ? null : c; picked?.classList.add('picked'); zones.forEach((z) => z.classList.toggle('ready', Boolean(picked))); };
  const drop = (c, z) => { pick(null); onDrop(c, z); };
  for (const z of zones) {
    z.tabIndex = 0;
    z.addEventListener('click', () => { if (picked) drop(picked, z); });
    z.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && picked) { e.preventDefault(); drop(picked, z); } });
  }
  for (const c of cards) {
    c.tabIndex = 0; c.setAttribute('role', 'button');
    c.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(c); } });
    c.addEventListener('pointerdown', (e) => {
      if (c.dataset.done) return;
      const sx = e.clientX, sy = e.clientY;
      let moved = false;
      c.setPointerCapture(e.pointerId);
      const move = (ev) => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (!moved && Math.hypot(dx, dy) < 6) return;
        moved = true; c.classList.add('dragging');
        c.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 40}deg)`;
        zones.forEach((z) => { const r = z.getBoundingClientRect(); z.classList.toggle('over', ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom); });
      };
      const up = (ev) => {
        c.removeEventListener('pointermove', move); c.removeEventListener('pointerup', up); c.removeEventListener('pointercancel', up);
        c.classList.remove('dragging'); c.style.transform = '';
        const z = zones.find((zz) => zz.classList.contains('over'));
        zones.forEach((zz) => zz.classList.remove('over'));
        if (!moved) pick(c); else if (z) drop(c, z);
      };
      c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    });
  }
}

let ctx;
export const audio = () => (ctx ||= new (window.AudioContext || window.webkitAudioContext)());
/** Two soft sine notes (end of a Pomodoro, a game finished). */
export function chime() {
  try {
    const a = audio(), t = a.currentTime;
    [660, 880].forEach((f, i) => {
      const o = a.createOscillator(), g = a.createGain();
      o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + i * 0.22);
      g.gain.exponentialRampToValueAtTime(0.12, t + i * 0.22 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.22 + 0.9);
      o.connect(g).connect(a.destination); o.start(t + i * 0.22); o.stop(t + i * 0.22 + 1);
    });
  } catch { /* no audio */ }
}

/** Load into out (no button to lock, no scrolling, unlike ui.run): a loader, then the result or the error. */
export async function fill(out, fn, text) {
  out.replaceChildren(loading(text));
  try { out.replaceChildren(...[await fn()].flat().filter(Boolean)); } catch (e) { out.replaceChildren(errorBox(e)); }
}
