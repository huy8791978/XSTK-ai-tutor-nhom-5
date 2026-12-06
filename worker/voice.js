// Bản /v2/ · phòng học voice (WebRTC). The audio goes straight between the students' browsers; this Durable Object
// only relays the small connection messages (offer / answer / ICE) between peers of the same room, using hibernating
// WebSockets, so an idle room costs nothing. Rooms are fixed (one per lesson + a common room), up to VOICE_MAX people.
export const VOICE_ROOMS = {
  chung: 'Phòng chung', 'bai-1': 'Bài 1 · Xác suất', 'bai-2': 'Bài 2 · Biến ngẫu nhiên', 'bai-3': 'Bài 3 · Phân phối',
  'bai-4': 'Bài 4 · Mẫu', 'bai-5': 'Bài 5 · Ước lượng', 'bai-6': 'Bài 6 · Kiểm định', 'bai-7': 'Bài 7 · So sánh 2 tham số',
};
export const VOICE_MAX = 6;        // a mesh: each browser sends its voice to every other one
const VOICE_TOTAL = 120;            // all rooms together
const PEER = ['offer', 'answer', 'ice'];

export const cleanName = (s) => String(s ?? '').replace(/[<>"'`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 30) || 'Ẩn danh';

/** A message from a browser, or null if it is not one we relay. */
export function parseSignal(raw) {
  if (typeof raw !== 'string' || raw.length > 20_000) return null;
  let m;
  try { m = JSON.parse(raw); } catch { return null; }
  if (PEER.includes(m?.type) && typeof m.to === 'string' && /^[a-z0-9]{1,16}$/.test(m.to)) return { type: m.type, to: m.to, data: m.data ?? null };
  if (m?.type === 'mute') return { type: 'mute', muted: Boolean(m.muted) };
  return null;
}

const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });

export class VoiceHub {
  constructor(ctx, env) { this.ctx = ctx; this.env = env; }

  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname.endsWith('/rooms')) {
      return json({ max: VOICE_MAX, rooms: Object.entries(VOICE_ROOMS).map(([id, name]) => ({ id, name, count: this.ctx.getWebSockets(id).length })) });
    }
    if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') return json({ error: 'Cần kết nối WebSocket.' }, 426);
    const room = url.searchParams.get('room');
    if (!Object.hasOwn(VOICE_ROOMS, room)) return json({ error: 'Không có phòng này.' }, 404);
    const here = this.ctx.getWebSockets(room);
    if (here.length >= VOICE_MAX) return json({ error: `Phòng đã đủ ${VOICE_MAX} người. Chọn phòng khác.` }, 409);
    if (this.ctx.getWebSockets().length >= VOICE_TOTAL) return json({ error: 'Các phòng đang quá đông. Thử lại sau.' }, 503);
    const [client, server] = Object.values(new WebSocketPair());
    const me = { id: crypto.randomUUID().replace(/-/g, '').slice(0, 10), name: cleanName(url.searchParams.get('name')), room, muted: false };
    this.ctx.acceptWebSocket(server, [room, `id:${me.id}`]);
    server.serializeAttachment(me);
    server.send(JSON.stringify({ type: 'welcome', id: me.id, peers: here.map((s) => s.deserializeAttachment()) }));
    this.#room(room, { type: 'join', peer: me }, server);
    return new Response(null, { status: 101, webSocket: client });
  }

  #room(room, msg, except) {
    const text = JSON.stringify(msg);
    for (const s of this.ctx.getWebSockets(room)) if (s !== except) { try { s.send(text); } catch { /* closing */ } }
  }

  async webSocketMessage(ws, raw) {
    const m = parseSignal(raw), me = ws.deserializeAttachment();
    if (!m || !me) return;
    if (m.type === 'mute') { ws.serializeAttachment({ ...me, muted: m.muted }); this.#room(me.room, { type: 'mute', id: me.id, muted: m.muted }, ws); return; }
    const [to] = this.ctx.getWebSockets(`id:${m.to}`);
    if (to && to.deserializeAttachment()?.room === me.room) to.send(JSON.stringify({ type: m.type, from: me.id, data: m.data }));
  }

  async webSocketClose(ws) {
    const me = ws.deserializeAttachment();
    if (me) this.#room(me.room, { type: 'leave', id: me.id }, ws);
  }

  async webSocketError(ws) { return this.webSocketClose(ws); }
}
