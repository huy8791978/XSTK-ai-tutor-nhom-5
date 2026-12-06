// Bản /v2/ · phòng học voice: the Worker only relays WebRTC signals between peers of the same room (audio never
// passes through it). These tests cover the relay rules with fake sockets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { VOICE_ROOMS, VOICE_MAX, cleanName, parseSignal, VoiceHub } from '../worker/voice.js';

test('voice: names are trimmed, capped, never empty', () => {
  assert.equal(cleanName('  Lan  '), 'Lan');
  assert.equal(cleanName(''), 'Ẩn danh');
  assert.equal(cleanName('x'.repeat(80)).length, 30);
  assert.equal(cleanName('<b>Huy</b>'), 'bHuy/b');
});

test('voice: only well-formed small signals are accepted', () => {
  assert.deepEqual(parseSignal(JSON.stringify({ type: 'offer', to: 'ab12cd34', data: { sdp: 'v=0' } })), { type: 'offer', to: 'ab12cd34', data: { sdp: 'v=0' } });
  assert.deepEqual(parseSignal(JSON.stringify({ type: 'mute', muted: true })), { type: 'mute', muted: true });
  assert.equal(parseSignal('not json'), null);
  assert.equal(parseSignal(JSON.stringify({ type: 'hack', to: 'x' })), null);
  assert.equal(parseSignal(JSON.stringify({ type: 'ice' })), null, 'a peer signal needs a target');
  assert.equal(parseSignal('x'.repeat(40_000)), null, 'too large');
  assert.ok(VOICE_ROOMS.chung && VOICE_MAX >= 4 && VOICE_MAX <= 8);
});

function fakeHub() {
  const socks = [];
  const mk = (att, tags) => { const s = { sent: [], att, tags, send(m) { this.sent.push(JSON.parse(m)); }, deserializeAttachment() { return this.att; }, serializeAttachment(a) { this.att = a; } }; socks.push(s); return s; };
  const hub = new VoiceHub({ getWebSockets: (tag) => socks.filter((s) => !tag || s.tags.includes(tag)) }, {});
  return { hub, mk, socks };
}

test('voice: signals go to the named peer of the same room only', async () => {
  const { hub, mk } = fakeHub();
  const a = mk({ id: 'aaaa1111', name: 'A', room: 'bai-1' }, ['bai-1', 'id:aaaa1111']);
  const b = mk({ id: 'bbbb2222', name: 'B', room: 'bai-1' }, ['bai-1', 'id:bbbb2222']);
  const c = mk({ id: 'cccc3333', name: 'C', room: 'bai-2' }, ['bai-2', 'id:cccc3333']);
  await hub.webSocketMessage(a, JSON.stringify({ type: 'offer', to: 'bbbb2222', data: { sdp: 's' } }));
  assert.deepEqual(b.sent, [{ type: 'offer', from: 'aaaa1111', data: { sdp: 's' } }]);
  await hub.webSocketMessage(a, JSON.stringify({ type: 'offer', to: 'cccc3333', data: {} }));
  assert.equal(c.sent.length, 0, 'never across rooms');
  await hub.webSocketMessage(a, JSON.stringify({ type: 'mute', muted: true }));
  assert.deepEqual(b.sent.at(-1), { type: 'mute', id: 'aaaa1111', muted: true });
  assert.equal(c.sent.length, 0);
  await hub.webSocketClose(a);
  assert.deepEqual(b.sent.at(-1), { type: 'leave', id: 'aaaa1111' });
});

test('voice: the room list counts people per room', async () => {
  const { hub, mk } = fakeHub();
  mk({ id: 'a', room: 'chung' }, ['chung', 'id:a']); mk({ id: 'b', room: 'chung' }, ['chung', 'id:b']);
  const r = await (await hub.fetch(new Request('https://x/api/voice/rooms'))).json();
  assert.equal(r.max, VOICE_MAX);
  assert.equal(r.rooms.find((x) => x.id === 'chung').count, 2);
  assert.equal(r.rooms.find((x) => x.id === 'bai-1').count, 0);
});
