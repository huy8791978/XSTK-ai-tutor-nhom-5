// "Mang sang thiết bị khác": the /v2/ data of this browser (mode, XP, journal, confidence…) packed into a link.
// The data sits after "#", which browsers never send to the server. The learning profile has its own export.
import { h, toast } from './ui.js';

const KEYS = (k) => k === 'xstk.mi' || k.startsWith('xstk.v2.');
const enc = (s) => btoa(Array.from(new TextEncoder().encode(s), (b) => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const dec = (s) => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0)));

export function packLink() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (KEYS(k)) data[k] = localStorage.getItem(k); }
  return `${location.origin}${location.pathname}#nhap=${enc(JSON.stringify(data))}`;
}

/** On load: a link from another device. Asks before overwriting, then removes the data from the address bar. */
export function importFromLink() {
  const m = location.hash.match(/^#nhap=([\w-]+)$/);
  if (!m) return false;
  history.replaceState(null, '', `${location.pathname}#trang-chu`);
  let data;
  try { data = JSON.parse(dec(m[1])); } catch { toast('Đường link đồng bộ bị hỏng hoặc thiếu. Hãy tạo lại trên máy kia.'); return false; }
  const keys = Object.keys(data).filter(KEYS);
  if (!keys.length) return false;
  if (!confirm('Nhập dữ liệu học từ máy khác (chế độ, nhật ký, XP, cây ảo…)? Dữ liệu tương ứng trên máy này sẽ được thay.')) return false;
  for (const k of keys) { try { localStorage.setItem(k, String(data[k])); } catch { /* full */ } }
  location.reload();
  return true;
}

/** The share box shown on the home page. */
export function syncBox() {
  const out = h('p.muted', { 'aria-live': 'polite' });
  const make = async () => {
    const url = packLink();
    if (navigator.share) { try { await navigator.share({ title: 'AI Classroom: học tiếp', url }); return; } catch { /* closed: fall back to copying */ } }
    try { await navigator.clipboard.writeText(url); out.textContent = 'Đã chép đường link. Mở nó trên điện thoại để học tiếp đúng chỗ này.'; }
    catch { out.replaceChildren(h('input', { type: 'text', value: url, readonly: true, 'aria-label': 'Đường link đồng bộ', onfocus: (e) => e.target.select() })); }
  };
  return h('section.panel.sync', { id: 'cc-dong-bo', 'aria-labelledby': 'sync-h' },
    h('h2', { id: 'sync-h' }, 'Mang sang thiết bị khác'),
    h('p', {}, 'Tạo một đường link chứa chế độ, XP, cây ảo và nhật ký của bạn. Dữ liệu nằm sau dấu #, không gửi lên máy chủ. Hồ sơ học tập chuyển bằng nút Xuất trong trang Hồ sơ.'),
    h('div.btn-row', {}, h('button.btn.btn-primary', { type: 'button', onclick: make }, 'Tạo link học tiếp')), out);
}
