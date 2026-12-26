// Model fallback shared by the AI answers and the TTS voice: models are tried strongest → weakest; one that is
// out of quota or unavailable is skipped for a while, so the next request goes straight to a model that works.

/** Comma-separated list from wrangler.toml (so models can be added or reordered without code changes). */
export const modelList = (value, fallback) => String(value || fallback).split(',').map((s) => s.trim()).filter(Boolean);

// Time budget of one question, in ms. call: one Gemini call is cut after this. hedge: no answer yet → the next model
// starts too and the first answer wins (a stuck model used to hold every question for 45-150 s). until: no new model
// starts after this. total: everything has ended by then, before the browser gives up (AI_TIMEOUT_MS in public/js/api.js).
// A long lesson or game set can take 90-140 s, so heavy tasks wait longer before a second model starts.
export const CALL_TIMEOUT_MS = 150_000;
export const budgetFor = (think) => (think === 'low'
  ? { call: 45_000, hedge: 12_000, until: 100_000, total: 145_000 }
  : { call: CALL_TIMEOUT_MS, hedge: 60_000, until: 110_000, total: 190_000 });
const MAX_PARALLEL = 3; // a hedged call costs quota too
const SLOW_BENCH_MS = 10 * 60_000;

/** How long to skip a model after this HTTP status (ms), or 0 to try it again next time. */
export function benchFor(status) {
  if (status === 429) return 60_000; // quota is per minute (or per day: it simply gets benched again)
  if (status === 403 || status === 404) return 10 * 60_000; // no access / model does not exist
  if (status === 0) return SLOW_BENCH_MS; // timed out or unreachable: the next student must not wait for it again
  return 0; // 5xx and 400 depend on the request or are transient
}

/**
 * Ask models strongest → weakest; the first answer wins. The next model starts when one fails, or after budget.hedge
 * without an answer (the slow one keeps running and may still win). A model that is benched goes to the end of the line.
 * acquire(model, force) → { ok, reason, retryAfter }; call(model, timeout, slot) → { status, data }; bench(model, kind, ms):
 * kind 'all', or this kind of task only when the model was just too slow for it.
 * Returns { ok, data, model, tried } or { ok: false, lastStatus, wait, tried }; tried: [{ model, status, ms }].
 */
export async function askModels(models, { acquire, call, bench, kind, budget }) {
  const start = Date.now(), line = models.map((model) => ({ model, force: false })), running = new Map(), tried = [];
  let wait = Infinity, lastStatus = 0;
  const canStart = () => line.length > 0 && running.size < MAX_PARALLEL && Date.now() - start < budget.until;
  const startNext = async () => {
    while (canStart()) {
      const { model, force } = line.shift();
      const slot = await acquire(model, force);
      if (slot.reason === 'bench') { line.push({ model, force: true }); continue; }
      if (!slot.ok) { wait = Math.min(wait, slot.retryAfter); continue; }
      const at = Date.now();
      const reply = call(model, Math.min(budget.call, budget.total - (at - start)), slot).catch(() => ({ status: 0, data: {} }));
      running.set(model, { at, reply: reply.then((res) => ({ model, res })) });
      return;
    }
  };
  await startNext();
  while (running.size) {
    let timer;
    const hedge = canStart() ? [new Promise((r) => { timer = setTimeout(r, budget.hedge); })] : [];
    const got = await Promise.race([...[...running.values()].map((r) => r.reply), ...hedge]);
    clearTimeout(timer);
    if (!got) { await startNext(); continue; }
    const { model, res } = got, { at } = running.get(model);
    running.delete(model);
    tried.push({ model, status: res.status, ms: Date.now() - at });
    if (res.status >= 200 && res.status < 300) {
      for (const [slow, r] of running) if (r.at < at) { tried.push({ model: slow, status: 'slow', ms: Date.now() - r.at }); bench(slow, kind, SLOW_BENCH_MS); }
      return { ok: true, data: res.data, model, tried };
    }
    lastStatus = res.status || 599; // 0 = timeout or network error
    const ms = benchFor(res.status);
    if (ms) bench(model, res.status ? 'all' : kind, ms);
    if (!running.size) await startNext();
  }
  return { ok: false, lastStatus, wait, tried };
}

/**
 * thinkingConfig for a requested level, in the model's own terms: Gemini 3.x takes thinkingLevel, 2.5 only
 * thinkingBudget (sending both is a 400). 2.5 Flash-Lite does not think unless asked, so it gets nothing.
 */
export function thinkingFor(model, level) {
  if (level !== 'low') return null;
  if (/^gemini-2\./.test(model)) return /lite/.test(model) ? null : { thinkingBudget: 1024 };
  return { thinkingLevel: 'low' };
}

export const AI_MODELS = 'gemini-3.8-flash,gemini-3.5-flash,gemini-3.5-flash-lite,gemini-2.5-flash,gemini-2.5-flash-lite';
export const TTS_MODELS = 'gemini-3.8-flash-tts,gemini-3.8-flash-lite-tts,gemini-3.1-flash-tts-preview,gemini-2.5-flash-preview-tts';
