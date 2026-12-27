// Phòng học voice (chế độ Xã hội): WebRTC between the browsers of a room (up to 6). The Worker (worker/voice.js)
// only passes the connection messages; nothing is recorded. Some networks (schools, some 4G) block direct links:
// without a relay (TURN) those students cannot hear each other, and the room says so.
import { h, icon, toast } from '../ui.js';
import { tool, field, audio } from './kit.js';

const ICE = [{ urls: 'stun:stun.cloudflare.com:3478' }, { urls: 'stun:stun.l.google.com:19302' }];
const NAME_KEY = 'xstk.forum.name';
const myName = () => { try { return JSON.parse(localStorage.getItem(NAME_KEY)) || ''; } catch { return ''; } };

let call = null; // the one room this tab is in

// ---- Who is speaking: an analyser per stream (yours and each peer's); a level above THRESHOLD lights the name.
const THRESHOLD = 0.035, HOLD_MS = 350;
function meter(c, id, stream) {
  try {
    const a = audio(); a.resume?.();
    const an = a.createAnalyser(); an.fftSize = 512;
    a.createMediaStreamSource(stream).connect(an);
    c.meters.set(id, { an, buf: new Float32Array(an.fftSize), level: 0, until: 0 });
  } catch { /* no Web Audio: no indicator */ }
}
function tick() {
  const c = call;
  if (!c) return;
  const now = performance.now();
  for (const [id, m] of c.meters) {
    m.an.getFloatTimeDomainData(m.buf);
    let sum = 0; for (const v of m.buf) sum += v * v;
    m.level = Math.sqrt(sum / m.buf.length);
    const muted = id === 'me' ? c.muted : c.peers.get(id)?.muted;
    if (m.level > THRESHOLD && !muted) m.until = now + HOLD_MS;
    const on = m.until > now;
    document.querySelectorAll(`[data-voice="${id}"]`).forEach((el) => el.classList.toggle('speaking', on));
  }
  const me = c.meters.get('me');
  c.pill?.style.setProperty('--lvl', c.muted || !me ? '0' : String(Math.min(1, me.level * 9)));
}
// A pill on every page while you are in a room: where you are, your mic level, mute and leave.
function pill(c, roomName) {
  const muteB = h('button', { type: 'button', 'aria-pressed': 'false', onclick: () => setMuted(!c.muted) });
  const el = h('div.vr-pill', { role: 'status', 'data-voice': 'me' },
    h('span.vr-bars', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i'), h('i')),
    h('span.vr-pill-t', {}, h('b', {}, 'Đang trong phòng voice'), h('small', {}, roomName)),
    muteB, h('button', { type: 'button', onclick: () => leave() }, 'Rời'));
  el.paint = () => { muteB.textContent = c.muted ? 'Bật mic' : 'Tắt mic'; muteB.setAttribute('aria-pressed', String(c.muted)); el.classList.toggle('muted', c.muted); };
  el.paint();
  document.body.append(el);
  return el;
}

function leave() {
  if (!call) return;
  const c = call; call = null;
  try { c.ws.close(); } catch { /* closed */ }
  c.pcs.forEach((pc) => pc.close());
  c.stream.getTracks().forEach((t) => t.stop());
  c.audios.forEach((a) => a.remove());
  clearInterval(c.raf); c.pill?.remove();
  c.onChange?.();
}
if (typeof addEventListener === 'function') { addEventListener('pagehide', leave); addEventListener('michange', leave); }

async function join(room, name, onChange, roomName = '') {
  leave();
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } }); }
  catch { throw new Error('Không dùng được micro. Hãy cho phép trang dùng micro rồi thử lại.'); }
  const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/api/voice?room=${encodeURIComponent(room)}&name=${encodeURIComponent(name)}`);
  const c = call = { room, ws, stream, pcs: new Map(), audios: new Map(), peers: new Map(), meters: new Map(), me: null, muted: false, onChange, failed: new Set() };
  meter(c, 'me', stream);
  c.pill = pill(c, roomName);
  c.raf = setInterval(tick, 100); // 10 checks a second: enough for a speaking light, and it keeps going in a background tab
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
      if (!c.meters.has(id)) meter(c, id, e.streams[0]);
    };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed') { c.failed.add(id); onChange(); } if (pc.connectionState === 'connected') { c.failed.delete(id); onChange(); } };
    c.pcs.set(id, pc);
    return pc;
  };
  const drop = (id) => { c.meters.delete(id); c.pcs.get(id)?.close(); c.pcs.delete(id); c.audios.get(id)?.remove(); c.audios.delete(id); c.peers.delete(id); c.failed.delete(id); };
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
  call.pill?.paint();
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
            try { localStorage.setItem(NAME_KEY, JSON.stringify(who.input.value.trim())); await join(r.id, who.input.value, () => { paintLive(); load(); }, r.name); }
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
      h('ul.vr-people', {}, h('li', { 'data-voice': 'me' }, `Bạn${call.muted ? ' (tắt mic)' : ''}`),
        ...people.map((p) => h('li', { 'data-voice': p.id }, `${p.name}${p.muted ? ' (tắt mic)' : ''}${call.failed.has(p.id) ? ' · không kết nối được (mạng chặn)' : ''}`))),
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
