// Phòng học voice (chế độ Xã hội): WebRTC between the browsers of a room (up to 6). The Worker (worker/voice.js)
// only passes the connection messages; nothing is recorded. Some networks (schools, some 4G) block direct links:
// without a relay (TURN) those students cannot hear each other, and the room says so.
import { h, icon, toast } from '../ui.js';
import { tool, field } from './kit.js';

const ICE = [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }];
const NAME_KEY = 'xstk.forum.name';
const myName = () => { try { return JSON.parse(localStorage.getItem(NAME_KEY)) || ''; } catch { return ''; } };

let call = null; // the one room this tab is in

function leave() {
  if (!call) return;
  const c = call; call = null;
  try { c.ws.close(); } catch { /* closed */ }
  c.pcs.forEach((pc) => pc.close());
  c.stream.getTracks().forEach((t) => t.stop());
  c.audios.forEach((a) => a.remove());
  c.onChange?.();
}
if (typeof addEventListener === 'function') { addEventListener('pagehide', leave); addEventListener('michange', leave); }

async function join(room, name, onChange) {
  leave();
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
  catch { throw new Error('Không dùng được micro. Hãy cho phép trang dùng micro rồi thử lại.'); }
  const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/voice?room=${encodeURIComponent(room)}&name=${encodeURIComponent(name)}`);
  const c = call = { room, ws, stream, pcs: new Map(), audios: new Map(), peers: new Map(), me: null, muted: false, onChange, failed: new Set() };
  const send = (m) => ws.readyState === 1 && ws.send(JSON.stringify(m));
  const pcFor = (id) => {
    if (c.pcs.has(id)) return c.pcs.get(id);
    const pc = new RTCPeerConnection({ iceServers: ICE });
    stream.getTracks().forEach((t) => pc.addTrack(t, stream));
    pc.onicecandidate = (e) => e.candidate && send({ type: 'ice', to: id, data: e.candidate });
    pc.ontrack = (e) => {
      let a = c.audios.get(id);
      if (!a) { a = h('audio', { autoplay: true }); a.hidden = true; document.body.append(a); c.audios.set(id, a); }
      a.srcObject = e.streams[0];
    };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') { c.failed.add(id); onChange(); } if (pc.connectionState === 'connected') { c.failed.delete(id); onChange(); } };
    c.pcs.set(id, pc);
    return pc;
  };
  const drop = (id) => { c.pcs.get(id)?.close(); c.pcs.delete(id); c.audios.get(id)?.remove(); c.audios.delete(id); c.peers.delete(id); c.failed.delete(id); };
  ws.onmessage = async (e) => {
    if (call !== c) return;
    const m = JSON.parse(e.data);
    if (m.type === 'welcome') {
      c.me = m.id;
      for (const p of m.peers) { c.peers.set(p.id, p); const pc = pcFor(p.id); await pc.setLocalDescription(await pc.createOffer()); send({ type: 'offer', to: p.id, data: pc.localDescription }); }
    } else if (m.type === 'join') c.peers.set(m.peer.id, m.peer);
    else if (m.type === 'leave') drop(m.id);
    else if (m.type === 'mute') { const p = c.peers.get(m.id); if (p) p.muted = m.muted; }
    else if (m.type === 'offer') { const pc = pcFor(m.from); await pc.setRemoteDescription(m.data); await pc.setLocalDescription(await pc.createAnswer()); send({ type: 'answer', to: m.from, data: pc.localDescription }); }
    else if (m.type === 'answer') await c.pcs.get(m.from)?.setRemoteDescription(m.data);
    else if (m.type === 'ice') { try { await c.pcs.get(m.from)?.addIceCandidate(m.data); } catch { /* late candidate */ } }
    onChange();
  };
  ws.onclose = (e) => { if (call === c) { leave(); if (e.code !== 1000) toast('Đã rời phòng voice (mất kết nối hoặc phòng đã đủ người).'); } };
  return new Promise((resolve, reject) => {
    ws.onopen = () => resolve();
    ws.onerror = () => { if (call === c) leave(); reject(new Error('Không vào được phòng (phòng có thể đã đủ người). Thử phòng khác.')); };
  });
}
function setMuted(m) {
  if (!call) return;
  call.muted = m;
  call.stream.getAudioTracks().forEach((t) => { t.enabled = !m; });
  call.ws.readyState === 1 && call.ws.send(JSON.stringify({ type: 'mute', muted: m }));
  call.onChange?.();
}

export function voiceRooms(id = 'phong-hoc') {
  const list = h('div.vr-list', { 'aria-live': 'polite' });
  const live = h('div.vr-live');
  const who = field('Tên hiển thị', { value: myName(), maxlength: 30, inputmode: 'text', placeholder: 'Ẩn danh' });
  let rooms = [], max = 6, timer = 0;
  const paint = () => {
    list.replaceChildren(...rooms.map((r) => {
      const inIt = call?.room === r.id, full = r.count >= max && !inIt;
      return h(`div.vr-room${inIt ? '.on' : ''}`, {}, h('div', {}, h('b', {}, r.name), h('small', {}, `${r.count}/${max} người`)),
        inIt ? h('span.vr-here', {}, 'Bạn đang ở đây')
          : h('button.btn.btn-ghost', { type: 'button', disabled: full, onclick: async (e) => {
            e.currentTarget.disabled = true;
            try { localStorage.setItem(NAME_KEY, JSON.stringify(who.input.value.trim())); await join(r.id, who.input.value, () => { paintLive(); load(); }); }
            catch (err) { toast(err.message); }
            paintLive(); load();
          } }, full ? 'Đủ người' : 'Vào phòng'));
    }));
  };
  const paintLive = () => {
    if (!call) { live.replaceChildren(); return; }
    const people = [...call.peers.values()];
    live.replaceChildren(
      h('div.vr-bar', {},
        h('b', {}, rooms.find((r) => r.id === call.room)?.name || 'Phòng voice'),
        h('button.btn', { type: 'button', 'aria-pressed': String(call.muted), onclick: () => setMuted(!call.muted) }, icon('mic'), call.muted ? 'Bật mic' : 'Tắt mic'),
        h('button.btn.btn-ghost', { type: 'button', onclick: () => { leave(); load(); } }, 'Rời phòng')),
      h('ul.vr-people', {}, h('li', {}, `Bạn${call.muted ? ' (tắt mic)' : ''}`),
        ...people.map((p) => h('li', {}, `${p.name}${p.muted ? ' (tắt mic)' : ''}${call.failed.has(p.id) ? ' · không kết nối được (mạng chặn)' : ''}`))),
      people.length ? '' : h('p.muted', {}, 'Chưa có ai khác trong phòng. Rủ bạn cùng lớp vào cùng phòng này.'));
  };
  const load = async () => {
    if (!list.isConnected && timer) { clearInterval(timer); return; }
    try { const d = await (await fetch('/api/voice/rooms')).json(); rooms = d.rooms || []; max = d.max || 6; paint(); }
    catch { list.replaceChildren(h('p.error', { role: 'alert' }, 'Không tải được danh sách phòng. Kiểm tra mạng rồi thử lại.')); }
  };
  load(); timer = setInterval(() => { if (!document.hidden) load(); }, 15000);
  paintLive();
  return tool(id, 'Phòng học voice', 'Nói chuyện trực tiếp với bạn cùng lớp, tối đa 6 người mỗi phòng. Âm thanh đi thẳng giữa các máy, không qua máy chủ và không được ghi âm. Một số mạng (wifi trường học, một số mạng 4G) chặn kiểu kết nối này.',
    who.el, live, list);
}
