import { DurableObject } from 'cloudflare:workers';
import { admit, admitVisitor, chargeDay, network, visitorKey, settle, estimateTokens } from './limits.js';
import { buildRequest, extractJson, wrongLanguage, LANGUAGE_RETRY, proseLeaves } from './prompts.js';
import { validatePost, validateReport, FORUM_TOPICS, signMod, verifyMod, sameText, MOD_TTL } from './forum.js';
import { buildTts, ttsAudio } from './tts.js';
import { modelList, modelLimits, benchFor, askModels, thinkingFor, AI_MODELS, TTS_MODELS, CALL_TIMEOUT_MS, budgetFor } from './models.js';
import { LiveRelay, orderLive, LIVE_MODELS, LIVE_URL } from './live.js';
export { VoiceHub } from './voice.js';

const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } });

/** Who is asking: the IP and the random id the open page made up (public/js/api.js VISIT; the voice socket sends it in the URL). */
const visitor = (request) => ({
  ip: request.headers.get('cf-connecting-ip') || 'unknown',
  id: request.headers.get('x-visit') || new URL(request.url).searchParams.get('visit') || '',
});
// How long each model took, for the browser's network panel: the only way to see which one is slow without the logs.
const timing = (tried) => ({ 'server-timing': tried.map((x) => `${x.model};dur=${x.ms};desc="${x.status}"`).join(', ') });

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);

    // Only our own pages may call the API. Browsers always send Origin with a POST or a WebSocket, so without one it is a script.
    const origin = request.headers.get('origin'), needed = request.method !== 'GET' || request.headers.has('upgrade');
    if (origin ? origin.replace(/^https?:\/\//, '') !== url.host : needed) return json({ error: 'Nguồn không hợp lệ.' }, 403);
    if (url.pathname.startsWith('/api/forum')) return forum(request, env, url);
    // Bản /v2/ voice rooms: signaling only (worker/voice.js); the audio itself goes browser to browser.
    if (url.pathname === '/api/voice' || url.pathname === '/api/voice/rooms') return env.VOICE.get(env.VOICE.idFromName('global')).fetch(request);
    if (url.pathname === '/api/tts' && request.method === 'POST') return tts(request, env);
    // Real-time voice: the WebSocket is handled by the gateway instance (North America), like every Gemini call.
    if (url.pathname === '/api/live') {
      if (request.headers.get('upgrade')?.toLowerCase() !== 'websocket') return json({ error: 'Cần kết nối WebSocket.' }, 426);
      if (!env.GEMINI_API_KEY) return json({ error: 'Máy chủ chưa cấu hình GEMINI_API_KEY.' }, 500);
      return gateway(env).fetch(request);
    }
    if (url.pathname !== '/api/ai') return json({ error: 'Không tìm thấy.' }, 404);
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
    if (!env.GEMINI_API_KEY) return json({ error: 'Máy chủ chưa cấu hình GEMINI_API_KEY.' }, 500);
    if (Number(request.headers.get('content-length') || 0) > 16_000_000) return json({ error: 'Dữ liệu gửi lên quá lớn.' }, 413);

    let req, task, lang;
    try {
      const body = await request.json();
      task = body.task; lang = body.payload?.lang === 'en' ? 'en' : 'vi';
      req = buildRequest(task, body.payload);
    } catch (e) {
      return json({ error: e.message || 'Yêu cầu không hợp lệ.' }, 400);
    }

    // Reserve a typical reply size, not the maximum; settle() corrects it with Gemini's real count.
    const tokens = estimateTokens(req.promptChars, req.fileCount, 3000);
    // Per-visitor limits only; the shared quota is counted per model, so one exhausted model never blocks the others.
    const who = visitor(request), visitors = env.LIMITER.get(env.LIMITER.idFromName('global'));
    const mine = await visitors.visit(who, {
      perPerson: env.LIMIT_PER_PERSON_RPM ?? 6, perNetwork: env.LIMIT_PER_IP_RPM ?? 50, perNetworkDay: env.LIMIT_PER_IP_RPD ?? 700,
    });
    // No retryAfter here: a button counting down for hours helps nobody.
    if (mine.reason === 'day') return json({ error: `Mạng bạn đang dùng đã hết lượt AI hôm nay. Có lượt mới sau khoảng ${Math.ceil(mine.retryAfter / 3600)} giờ.`, reason: 'day' }, 429, { 'retry-after': String(mine.retryAfter) });
    if (!mine.ok) return json({ error: `Bạn gửi quá nhanh. Vui lòng thử lại sau ${mine.retryAfter} giây.`, retryAfter: mine.retryAfter, reason: 'ip' }, 429, { 'retry-after': String(mine.retryAfter) });

    // The day limit is about cost: visit() counted one model call, every further one for this question is added here.
    let calls = 0;
    const onCall = () => { if (calls++) ctx.waitUntil(visitors.charge(who.ip)); };

    // One automatic retry for an unreadable/cut-off reply or a reply in the wrong language.
    let failure, firstData;
    for (let attempt = 0; attempt < 2; attempt++) {
      const got = await callModels(env, ctx, req.body, tokens, req.think, onCall);
      if (!got.ok) { failure = got.response; break; }
      const cand = got.data.candidates?.[0];
      const text = (cand?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
      try {
        const data = extractJson(text);
        // Wrong language (e.g. Vietnamese history pulled an English-mode reply back to Vietnamese): ask once more,
        // with a blunt reminder appended. The second answer is returned whatever it is.
        if (attempt === 0 && task !== 'translate' && task !== 'ocr' && wrongLanguage(data, lang)) {
          console.error('wrong-language', task, lang);
          req.body.contents[0].parts[0].text += LANGUAGE_RETRY[lang];
          firstData = data;
          continue;
        }
        return json({ data: await inLanguage(env, ctx, task, data, lang, onCall) }, 200, timing(got.tried));
      } catch (e) {
        // Log the parser's reason only: the reply itself may quote a student's work (personal data), and logs are kept.
        console.error('unparsable', got.model, task, cand?.finishReason, e.detail, `len=${text.length}`);
        failure = json({ error: 'AI trả về nội dung không đọc được. Bấm thử lại.' }, 502);
      }
    }
    if (firstData) return json({ data: await inLanguage(env, ctx, task, firstData, lang, onCall) }); // the first answer beats an error
    return failure || json({ error: 'AI tạm thời không phản hồi được. Thử lại sau.' }, 502);
  },
};

/**
 * Last resort for a reply still in the wrong language after the retry: translate its prose strings (formulas and
 * markdown kept) with the translate task, in batches. If that fails too, the reply is returned as it is.
 */
async function inLanguage(env, ctx, task, data, lang, onCall) {
  if (task === 'translate' || task === 'ocr' || !wrongLanguage(data, lang)) return data;
  const leaves = proseLeaves(data);
  const batches = [[]];
  let size = 0;
  for (const l of leaves) {
    if (l.text.length > 6000) continue;
    if (batches.at(-1).length >= 30 || size + l.text.length > 6000) { batches.push([]); size = 0; }
    batches.at(-1).push(l); size += l.text.length;
  }
  try {
    for (const batch of batches.filter((b) => b.length)) {
      const req = buildRequest('translate', { items: batch.map((l) => l.text), to: lang, lang });
      const got = await callModels(env, ctx, req.body, estimateTokens(req.promptChars, 0, 3000), req.think, onCall);
      if (!got.ok) return data;
      const text = (got.data.candidates?.[0]?.content?.parts || []).filter((p) => !p.thought).map((p) => p.text || '').join('');
      const items = extractJson(text).items;
      if (!Array.isArray(items) || items.length !== batch.length) return data;
      batch.forEach((l, i) => { if (typeof items[i] === 'string' && items[i].trim()) l.set(items[i]); });
    }
  } catch (e) { console.error('translate-fallback', task, e.message); }
  return data;
}

/**
 * Ask the strongest model that can answer now. A model that is out of quota (ours or Google's), unavailable, erroring
 * or stuck is passed over silently and the next, weaker one answers instead (askModels); the student only sees an
 * error when every model has failed. Returns { ok, data, model, tried } or { ok: false, response }.
 */
async function callModels(env, ctx, body, tokens, think, onCall) {
  const limiter = (model) => env.LIMITER.get(env.LIMITER.idFromName(`model:${model}`)), kind = think || 'full'; // 'quick' | 'low' | 'full'
  const got = await askModels(modelList(env.GEMINI_MODELS, AI_MODELS), {
    kind, budget: budgetFor(think),
    acquire: (model, force) => limiter(model).acquire(tokens, { kind, force, ...modelLimits(model, env) }),
    // Kept with the model's counter, not in this isolate: on a quiet site almost every question meets a fresh isolate.
    bench: (model, what, ms) => { console.error('gemini-bench', model, what, ms); ctx.waitUntil(limiter(model).setBench(what, ms)); },
    call: async (model, timeout, slot, retry) => {
      if (!retry) onCall(); // an overloaded model asked again did not answer (or bill) the first time
      // The call to Google goes out from a Durable Object pinned to North America: visitors in Vietnam are often
      // served from Cloudflare's Hong Kong edge, and Gemini rejects requests from there ("User location is not supported").
      const thinking = thinkingFor(model, think);
      let res = await gateway(env).generate(model, thinking ? { ...body, generationConfig: { ...body.generationConfig, thinkingConfig: thinking } } : body, timeout);
      // A model that rejects the thinking setting still answers, at its default speed.
      if (res.status === 400 && thinking) res = await gateway(env).generate(model, body, timeout);
      const actual = res.data?.usageMetadata?.totalTokenCount;
      if (actual) ctx.waitUntil(limiter(model).settle(slot.t, actual));
      if (res.status !== 200) console.error('gemini', model, res.status, res.data?.error?.message);
      return res;
    },
  });
  if (got.ok) return got;
  const { wait, lastStatus } = got;
  if (lastStatus === 400) return { ok: false, response: json({ error: 'AI không xử lí được yêu cầu này (tệp hoặc nội dung không hợp lệ).' }, 400, timing(got.tried)) };
  // Every model has used up its day: no retryAfter, a button counting down for hours helps nobody.
  if (Number.isFinite(wait) && !lastStatus && wait > 3600) return { ok: false, response: json({ error: `Hệ thống đã hết lượt AI hôm nay. Có lượt mới sau khoảng ${Math.ceil(wait / 3600)} giờ.`, reason: 'day' }, 429, { 'retry-after': String(wait) }) };
  if (Number.isFinite(wait) && !lastStatus) {
    return { ok: false, response: json({ error: `Hệ thống đang nhiều người dùng. Vui lòng thử lại sau ${wait} giây.`, retryAfter: wait, reason: 'busy' }, 429, { 'retry-after': String(wait) }) };
  }
  return { ok: false, response: json({ error: 'AI tạm thời không phản hồi được. Vui lòng thử lại sau ít phút.', retryAfter: 30, reason: 'upstream' }, 503, timing(got.tried)) };
}

/** One global instance: every request across all visitors passes through it, so RPM/TPM/RPD are exact. */
export class Limiter extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.visitors = new Map();
    ctx.blockConcurrencyWhile(async () => {
      this.s = (await ctx.storage.get('s')) ?? { window: [], day: '', dayCount: 0 };
      this.bench = (await ctx.storage.get('bench')) ?? {};
      this.days = (await ctx.storage.get('days')) ?? { day: '', n: {} };
    });
  }

  /** Per-visitor limits. who: { ip, id }; limits: { perPerson, perNetwork, perNetworkDay } (see admitVisitor). */
  async visit(who, limits) {
    const n = Object.fromEntries(Object.entries(limits).map(([k, v]) => [k, Number(v)]));
    const dayKey = await this.dayKey(who.ip);
    const r = admitVisitor(this.visitors, { ...who, now: Date.now(), ...n, days: this.days, dayKey });
    if (r.ok) await this.ctx.storage.put('days', this.days);
    return r;
  }

  /** One more model call for a question visit() already let in. */
  async charge(ip) {
    chargeDay(this.days, await this.dayKey(ip), Date.now());
    await this.ctx.storage.put('days', this.days);
  }

  /** The day counts are stored until the day ends, so under a keyed hash: the IP itself is never written down. */
  async dayKey(ip) { return (await sha(`${this.env.GEMINI_API_KEY}:${network(ip)}`)).slice(0, 16); }

  /** A place in this counter's quota. limits: { rpm, tpm, rpd } of this model (modelLimits) or of TTS;
   *  kind + force: the benches of this model (setBench), and whether to ignore them. */
  async acquire(tokens, { kind, force, ...limits } = {}) {
    const now = Date.now();
    if (!force && Math.max(this.bench.all || 0, this.bench[kind] || 0) > now) return { ok: false, reason: 'bench' };
    const r = admit(this.s, {
      now, tokens,
      rpm: Number(limits.rpm ?? this.env.LIMIT_RPM ?? 15), tpm: Number(limits.tpm ?? this.env.LIMIT_TPM ?? 250000), rpd: Number(limits.rpd ?? this.env.LIMIT_RPD ?? 1000),
    });
    this.s = r.state;
    if (!r.ok) return { ok: false, reason: r.reason, retryAfter: r.retryAfter };
    await this.ctx.storage.put('s', this.s);
    return { ok: true, t: now };
  }

  /** Skip this model for a while: kind 'all', or one kind of task ('low' | 'full') it was too slow for. */
  async setBench(kind, ms) {
    this.bench = { ...this.bench, [kind]: Date.now() + ms };
    await this.ctx.storage.put('bench', this.bench);
  }

  async settle(t, actual) {
    this.s = settle(this.s, { t, actual });
    await this.ctx.storage.put('s', this.s);
  }

  /**
   * GET /api/live (WebSocket), on the gateway instance only: one real-time voice conversation, relayed to the
   * Gemini Live model that works now. Query: mode=voice|formula, gender, lang.
   */
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname !== '/api/live' || request.headers.get('upgrade')?.toLowerCase() !== 'websocket') return new Response('Not found', { status: 404 });
    const { ip, id } = visitor(request), net = network(ip), me = visitorKey(ip, id);
    this.live ??= new Set(); // open conversations: { net, me }
    const today = await this.visit({ ip, id }, { perPerson: 6, perNetwork: 30, perNetworkDay: this.env.LIVE_PER_IP_RPD ?? 150 });
    const count = (test) => [...this.live].filter(test).length;
    const [client, server] = Object.values(new WebSocketPair());
    server.accept();
    // Too many open conversations (or too many today from one network): tell the page, which falls back to the
    // ordinary voice mode, instead of failing.
    if (count((s) => s.me === me) >= Number(this.env.LIVE_PER_PERSON ?? 2) || count((s) => s.net === net) >= Number(this.env.LIVE_PER_IP ?? 15)
      || this.live.size >= Number(this.env.LIVE_MAX_SESSIONS ?? 30)
      || !today.ok) {
      server.send(JSON.stringify({ t: 'unavailable', reason: 'busy' }));
      server.close(1013, 'busy');
      return new Response(null, { status: 101, webSocket: client });
    }
    const session = { net, me };
    this.live.add(session);
    const q = url.searchParams;
    const relay = new LiveRelay(server, {
      models: await this.liveModels(),
      benched: (this.liveBenched ??= new Map()),
      connect: (model) => this.liveConnect(model),
      mode: q.get('mode') === 'formula' ? 'formula' : 'voice',
      gender: q.get('gender') === 'male' ? 'male' : 'female',
      lang: q.get('lang') === 'en' ? 'en' : 'vi',
      maxMs: Number(this.env.LIVE_MAX_MINUTES ?? 20) * 60_000,
      onEnd: () => this.live.delete(session),
    });
    relay.start();
    return new Response(null, { status: 101, webSocket: client });
  }

  /** Open a socket to Google's Live API (from this North-American instance). */
  async liveConnect() {
    const res = await fetch(`${LIVE_URL}?key=${encodeURIComponent(this.env.GEMINI_API_KEY)}`, { headers: { Upgrade: 'websocket' } });
    const ws = res.webSocket;
    if (!ws) throw new Error(`live ${res.status}`);
    ws.accept();
    return ws;
  }

  /** Live models to try, strongest first: GEMINI_LIVE_MODELS, checked against what Google serves (cached 1 hour). */
  async liveModels() {
    const configured = modelList(this.env.GEMINI_LIVE_MODELS, LIVE_MODELS);
    if (this.liveServed && this.liveServed.at > Date.now() - 3600_000) return orderLive(configured, this.liveServed.list);
    let list = [];
    try {
      const res = await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000', { headers: { 'x-goog-api-key': this.env.GEMINI_API_KEY } });
      const d = await res.json();
      list = (d.models || []).filter((m) => (m.supportedGenerationMethods || []).includes('bidiGenerateContent')).map((m) => String(m.name).replace(/^models\//, ''));
    } catch { /* listing failed: use the configured names as they are */ }
    this.liveServed = { at: list.length ? Date.now() : Date.now() - 3300_000, list }; // failed listing: retry in 5 minutes
    const ordered = orderLive(configured, list);
    return ordered.length ? ordered : configured;
  }

  /** Gemini call made from wherever this instance lives (the "gateway" instance is pinned to North America). */
  async generate(model, body, timeout = CALL_TIMEOUT_MS) {
    try {
      const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-goog-api-key': this.env.GEMINI_API_KEY },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(timeout), // a hung call becomes a network error (0): the next model is tried
      });
      const data = await res.json().catch((e) => (e?.name === 'TimeoutError' ? null : {}));
      return data ? { status: res.status, data } : { status: 0, data: {} }; // cut mid-body: not an empty success
    } catch {
      return { status: 0, data: {} };
    }
  }
}

// A Durable Object is created where its location hint says and stays there. The global limiter was created
// near its first visitor (possibly Asia), so Gemini calls use a separate instance created in eastern North America.
const gateway = (env) => env.LIMITER.get(env.LIMITER.idFromName('gemini-gateway-enam'), { locationHint: 'enam' });

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));

/** POST /api/tts { text, gender, lang } → { mime, data } audio from Gemini TTS. Own quota, so reading answers aloud
 *  never eats into the AI-answer limits; any failure tells the browser to fall back to its built-in voice. */
async function tts(request, env) {
  if (!env.GEMINI_API_KEY) return json({ error: 'Máy chủ chưa cấu hình GEMINI_API_KEY.' }, 500);
  if (Number(request.headers.get('content-length') || 0) > 20_000) return json({ error: 'Nội dung quá dài để đọc.' }, 413);
  let body;
  try { body = buildTts(await request.json()); } catch (e) { return json({ error: e.message }, 400); }

  const counter = env.LIMITER.get(env.LIMITER.idFromName('tts'));
  const mine = await counter.visit(visitor(request), {
    perPerson: env.LIMIT_TTS_PER_PERSON_RPM ?? 6, perNetwork: env.LIMIT_TTS_PER_IP_RPM ?? 25, perNetworkDay: env.LIMIT_TTS_PER_IP_RPD ?? 30,
  });
  const slot = mine.ok ? await counter.acquire(1, { rpm: env.LIMIT_TTS_RPM ?? 10, rpd: env.LIMIT_TTS_RPD ?? 40, tpm: 1e9 }) : mine;
  if (!slot.ok) return json({ error: 'Hết lượt đọc giọng AI, dùng giọng của máy.', retryAfter: slot.retryAfter }, 429);

  // Newest model first; each has its own Google quota. A model that is out of quota (429) or unavailable
  // (400/403/404) is skipped and the next, older one is tried.
  const now = Date.now();
  for (const model of modelList(env.GEMINI_TTS_MODELS, TTS_MODELS)) {
    if ((ttsBenched.get(model) || 0) > now) continue;
    let res = await gateway(env).generate(model, body);
    // A model that rejects systemInstruction (400) still reads fine without the style hint.
    if (res.status === 400 && body.systemInstruction) {
      const { systemInstruction, ...plain } = body;
      res = await gateway(env).generate(model, plain);
    }
    const audio = res.status === 200 ? ttsAudio(res.data) : null;
    if (audio) return json({ ...audio, model });
    console.error('tts', model, res.status, res.data?.error?.message);
    // Skip a model that is out of quota or unavailable for a while, so we don't pay a round trip each time.
    // A 400 here (even without the style hint) means the model cannot read aloud at all.
    const bench = res.status === 400 ? 10 * 60_000 : benchFor(res.status);
    if (bench) ttsBenched.set(model, now + bench);
  }
  return json({ error: 'Không tạo được giọng đọc.' }, 502);
}

const ttsBenched = new Map(); // model → time it may be tried again (per Worker isolate; best effort)

/** /api/forum routes:
 *  GET  /api/forum?topic=&before=   list threads     GET  /api/forum/:id          thread + replies
 *  POST /api/forum                  new thread       POST /api/forum/:id/reply    reply
  *  POST /api/forum/delete {kind,id,token|mod}        author deletes own post; a moderator deletes any post
 *  POST /api/forum/mod {password}                    moderator login → {token, exp}
 *  POST /api/forum/report {kind,id,reason,note}      anyone reports a post to the moderator
 *  POST /api/forum/reports {mod}                     moderator: open reports
 *  POST /api/forum/dismiss {id,mod}                  moderator: close a report without deleting the post */
async function forum(request, env, url) {
  const db = env.FORUM.get(env.FORUM.idFromName('global'));
  const who = visitor(request), { ip } = who;
  const [, , , id, action] = url.pathname.split('/');
  try {
    if (request.method === 'GET') {
      if (id) return json(await db.get(id));
      return json({ threads: await db.list({ topic: url.searchParams.get('topic'), before: url.searchParams.get('before') }), topics: FORUM_TOPICS });
    }
    if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
    if (Number(request.headers.get('content-length') || 0) > 32_000) return json({ error: 'Bài viết quá dài.' }, 413);
    const body = await request.json();
    if (id === 'mod') {
      if (!env.MODERATOR_PASSWORD) return json({ error: 'Máy chủ chưa đặt mật khẩu giảng viên (MODERATOR_PASSWORD).' }, 503);
      await db.guardLogin(ip); // throws after too many wrong passwords from this IP
      if (!sameText(await sha(String(body.password ?? '')), await sha(env.MODERATOR_PASSWORD))) return json({ error: 'Mật khẩu không đúng.' }, 403);
      await db.loginOk(ip);
      const exp = Date.now() + MOD_TTL;
      return json({ token: await signMod(env.MODERATOR_PASSWORD, exp), exp });
    }
    if (id === 'report') return json(await db.report(body, who));
    if (id === 'reports' || id === 'dismiss') {
      if (!(await verifyMod(env.MODERATOR_PASSWORD, body.mod))) return json({ error: 'Phiên giảng viên đã hết hạn. Hãy nhập lại mật khẩu.', modExpired: true }, 403);
      return json(id === 'reports' ? { reports: await db.reports() } : await db.dismiss(body.id));
    }
    if (id === 'delete') {
      const mod = body.mod ? await verifyMod(env.MODERATOR_PASSWORD, body.mod) : false;
      if (body.mod && !mod) return json({ error: 'Phiên giảng viên đã hết hạn. Hãy nhập lại mật khẩu.', modExpired: true }, 403);
      return json(await db.remove(body.kind, body.id, body.token, mod));
    }
    if (id && action === 'reply') return json(await db.reply(id, body, who));
    if (!id) return json(await db.create(body, who));
    return json({ error: 'Không tìm thấy.' }, 404);
  } catch (e) {
    // Errors thrown inside the Durable Object arrive here with their Vietnamese message intact.
    return json({ error: e.message || 'Lỗi diễn đàn.' }, 400);
  }
}

/** One global forum instance; SQLite storage (free plan). The author keeps a random token to delete their own post. */
export class Forum extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.posters = new Map();
    this.reporters = new Map(); // own budget: having just posted must not block a report
    this.sql.exec(`CREATE TABLE IF NOT EXISTS threads (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, body TEXT, author TEXT, topic TEXT, created INTEGER, last INTEGER, replies INTEGER DEFAULT 0, token TEXT);
      CREATE TABLE IF NOT EXISTS replies (id INTEGER PRIMARY KEY AUTOINCREMENT, thread INTEGER, body TEXT, author TEXT, created INTEGER, token TEXT);
      CREATE INDEX IF NOT EXISTS replies_thread ON replies(thread);
      CREATE TABLE IF NOT EXISTS reports (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT, target INTEGER, thread INTEGER, reason TEXT, note TEXT, created INTEGER, who TEXT);`);
  }

  throttle(who, book = this.posters) {
    const r = admitVisitor(book, { ...who, now: Date.now(), perPerson: Number(this.env.FORUM_PER_PERSON_RPM ?? 5), perNetwork: Number(this.env.FORUM_PER_IP_RPM ?? 30) });
    if (!r.ok) throw new Error('Bạn đăng quá nhanh. Đợi một phút rồi thử lại.');
  }

  list({ topic, before } = {}) {
    const args = [], where = [];
    if (FORUM_TOPICS.includes(topic)) { where.push('topic = ?'); args.push(topic); }
    if (Number(before) > 0) { where.push('last < ?'); args.push(Number(before)); }
    return this.sql.exec(`SELECT id, title, substr(body, 1, 200) AS preview, author, topic, created, last, replies FROM threads
      ${where.length ? `WHERE ${where.join(' AND ')}` : ''} ORDER BY last DESC LIMIT 30`, ...args).toArray();
  }

  get(id) {
    const [thread] = this.sql.exec('SELECT id, title, body, author, topic, created, replies FROM threads WHERE id = ?', Number(id)).toArray();
    if (!thread) throw new Error('Không tìm thấy bài viết.');
    return { thread, replies: this.sql.exec('SELECT id, body, author, created FROM replies WHERE thread = ? ORDER BY id LIMIT 500', thread.id).toArray() };
  }

  async create(p, who) {
    const v = validatePost(p);
    this.throttle(who);
    const token = crypto.randomUUID(), now = Date.now();
    const [{ id }] = this.sql.exec('INSERT INTO threads (title, body, author, topic, created, last, token) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id',
      v.title, v.body, v.author, v.topic, now, now, await sha(token)).toArray();
    return { id, token };
  }

  async reply(id, p, who) {
    const v = validatePost(p, { reply: true });
    this.get(id);
    this.throttle(who);
    const token = crypto.randomUUID(), now = Date.now();
    const [{ id: rid }] = this.sql.exec('INSERT INTO replies (thread, body, author, created, token) VALUES (?, ?, ?, ?, ?) RETURNING id', Number(id), v.body, v.author, now, await sha(token)).toArray();
    this.sql.exec('UPDATE threads SET replies = replies + 1, last = ? WHERE id = ?', now, Number(id));
    return { id: rid, token };
  }

  /** A report on a thread or reply, kept until a moderator deletes the post or dismisses it. One per person per post. */
  async report(p, from) {
    const v = validateReport(p);
    const [row] = v.kind === 'reply'
      ? this.sql.exec('SELECT thread FROM replies WHERE id = ?', v.id).toArray()
      : this.sql.exec('SELECT id AS thread FROM threads WHERE id = ?', v.id).toArray();
    if (!row) throw new Error('Bài viết không còn tồn tại.');
    const who = await sha(`report:${from.ip}`);
    if (this.sql.exec('SELECT 1 FROM reports WHERE kind = ? AND target = ? AND who = ?', v.kind, v.id, who).toArray().length) return { ok: true };
    this.throttle(from, this.reporters);
    this.sql.exec('INSERT INTO reports (kind, target, thread, reason, note, created, who) VALUES (?, ?, ?, ?, ?, ?, ?)', v.kind, v.id, row.thread, v.reason, v.note, Date.now(), who);
    return { ok: true };
  }

  reports() {
    return this.sql.exec(`SELECT r.id, r.kind, r.target, r.thread, r.reason, r.note, r.created, t.title,
      substr(CASE r.kind WHEN 'reply' THEN (SELECT body FROM replies WHERE id = r.target) ELSE t.body END, 1, 200) AS preview
      FROM reports r JOIN threads t ON t.id = r.thread ORDER BY r.created LIMIT 200`).toArray();
  }

  dismiss(id) { this.sql.exec('DELETE FROM reports WHERE id = ?', Number(id)); return { ok: true }; }

  // Wrong moderator passwords: 5 tries per IP per 15 minutes, then wait (stops guessing the password).
  guardLogin(ip) {
    const now = Date.now(), tries = (this.logins?.get(ip) || []).filter((t) => now - t < 15 * 60_000);
    if (tries.length >= 5) throw new Error(`Nhập sai quá nhiều lần. Thử lại sau ${Math.ceil((tries[0] + 15 * 60_000 - now) / 60_000)} phút.`);
    (this.logins ??= new Map()).set(ip, [...tries, now]);
    if (this.logins.size > 5000) this.logins.clear();
  }

  loginOk(ip) { this.logins?.delete(ip); }

  /** The author deletes with their token; a verified moderator (mod = true) deletes any post. */
  async remove(kind, id, token, mod = false) {
    const table = kind === 'reply' ? 'replies' : 'threads', hash = await sha(String(token || ''));
    const [row] = this.sql.exec(`SELECT id, ${kind === 'reply' ? 'thread' : 'id AS thread'} FROM ${table} WHERE id = ?${mod ? '' : ' AND token = ?'}`, ...(mod ? [Number(id)] : [Number(id), hash])).toArray();
    if (!row) throw new Error(mod ? 'Bài viết không còn tồn tại.' : 'Bạn chỉ xoá được bài của chính mình.');
    this.sql.exec(`DELETE FROM ${table} WHERE id = ?`, Number(id));
    if (kind === 'reply') {
      this.sql.exec('UPDATE threads SET replies = replies - 1 WHERE id = ?', row.thread);
      this.sql.exec("DELETE FROM reports WHERE kind = 'reply' AND target = ?", Number(id));
    } else {
      this.sql.exec('DELETE FROM replies WHERE thread = ?', Number(id));
      this.sql.exec('DELETE FROM reports WHERE thread = ?', Number(id));
    }
    return { ok: true };
  }
}
