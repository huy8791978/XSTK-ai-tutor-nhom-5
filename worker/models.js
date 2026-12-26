// Model fallback shared by the AI answers and the TTS voice: models are tried strongest → weakest; one that is
// out of quota or unavailable is skipped for a while, so the next request goes straight to a model that works.

/** Comma-separated list from wrangler.toml (so models can be added or reordered without code changes). */
export const modelList = (value, fallback) => String(value || fallback).split(',').map((s) => s.trim()).filter(Boolean);

// Time budget of one question, in ms. call: one Gemini call is cut after this. hedge: no answer yet → the next model
// starts too and the first answer wins. weakAfter: from here on the Lite models may help (see isWeak). until: no new model
// starts after this. total: everything has ended by then, before the browser gives up (AI_TIMEOUT_MS in public/js/api.js).
// Measured 27/12/2026: 3.8 and 3.5 Flash mostly answered 503 (overloaded) or took 15-110 s; 3.5 Flash-Lite 9-17 s
// when it thinks hard.
export const CALL_TIMEOUT_MS = 150_000;
export const budgetFor = (think) => ({
  quick: { call: 30_000, hedge: 6_000, weakAfter: 0, until: 60_000, total: 90_000 },
  low: { call: 90_000, hedge: 8_000, weakAfter: 20_000, until: 100_000, total: 145_000 },
}[think] || { call: CALL_TIMEOUT_MS, hedge: 20_000, weakAfter: 45_000, until: 120_000, total: 190_000 });
const MAX_PARALLEL = 3; // a hedged call costs quota too
const SLOW_BENCH_MS = 10 * 60_000;
const RETRIES_503 = 2, RETRY_DELAY_MS = 3_000, RETRY_429_MS = 20_000;

/**
 * Lite models are quick but get maths wrong when they think little: 3.5 Flash-Lite missed 3 of 18 course problems at
 * level low (sample variance, Bayes, four dice) and none of 18 at level high. So for maths they always think hard
 * (thinkingFor), and the stronger models get a head start.
 */
export const isWeak = (model) => /lite/i.test(model);

/** A model's own quota per minute and per day: on Google's free tier a Lite model gets far more than a strong one. */
export const modelLimits = (model, env) => (isWeak(model)
  ? { rpm: env.LIMIT_LITE_RPM ?? 14, rpd: env.LIMIT_LITE_RPD ?? 480 } : { rpm: env.LIMIT_RPM ?? 5, rpd: env.LIMIT_RPD ?? 20 });

/** How long to skip a model after this HTTP status (ms), or 0 to try it again next time. */
export function benchFor(status) {
  if (status === 429) return 60_000; // quota is per minute (or per day: it simply gets benched again)
  if (status === 403 || status === 404) return 10 * 60_000; // no access / model does not exist
  if (status === 0) return SLOW_BENCH_MS; // timed out or unreachable: the next student must not wait for it again
  return 0; // 5xx and 400 depend on the request or are transient
}

/**
 * Ask models strongest → weakest; the first answer wins. The next model starts when one fails, or after budget.hedge
 * without an answer (the slow one keeps running and may still win). Lite models wait until every other one has failed
 * or budget.weakAfter has passed, and start one at a time, that long apart; for kind 'quick' (translation, no maths) they go first instead. A benched model goes
 * behind the others of its group; an overloaded one (503) is tried again.
 * acquire(model, force) → { ok, reason, retryAfter }; call(model, timeout, slot, retry) → { status, data };
 * bench(model, kind, ms): kind 'all', or this kind of task only when the model was just too slow for it.
 * Returns { ok, data, model, tried } or { ok: false, lastStatus, wait, tried }; tried: [{ model, status, ms }].
 */
export async function askModels(models, { acquire, call, bench, kind, budget, retryDelay = RETRY_DELAY_MS }) {
  const start = Date.now(), running = new Map(), tried = [], item = (model) => ({ model, force: false, retry: 0 });
  const weak = models.filter(isWeak).map(item), strong = models.filter((m) => !isWeak(m)).map(item), later = [];
  if (kind === 'quick') strong.unshift(...weak.splice(0));
  let wait = Infinity, lastStatus = 0, weakDue = budget.weakAfter; // when the next Lite model may start
  const spent = () => Date.now() - start;
  const group = (model) => (isWeak(model) && kind !== 'quick' ? weak : strong);
  /** The group to take the next model from, or null. */
  const line = () => {
    for (const x of later.splice(0)) (x.ripe <= Date.now() ? group(x.model) : later).push(x);
    if (spent() >= budget.until) return null;
    if (weak.length && (spent() >= weakDue || (!strong.length && !running.size))) return weak;
    return strong.length && running.size < MAX_PARALLEL ? strong : null;
  };
  const startNext = async () => {
    for (let from = line(); from; from = line()) {
      const { model, force, retry } = from.shift();
      const slot = await acquire(model, force);
      if (slot.reason === 'bench') { from.push({ model, force: true, retry }); continue; }
      // Out of this minute's quota: worth another try while a different model is still working.
      if (!slot.ok) { wait = Math.min(wait, slot.retryAfter); later.push({ model, force, retry, ripe: Date.now() + slot.retryAfter * 1000 }); continue; }
      const at = Date.now();
      if (from === weak) weakDue = spent() + budget.weakAfter;
      const reply = new Promise((r) => { setTimeout(r, retry ? retryDelay : 0); })
        .then(() => call(model, Math.min(budget.call, budget.total - spent()), slot, retry)).catch(() => ({ status: 0, data: {} }));
      running.set(model, { at, force, retry, reply: reply.then((res) => ({ model, res })) });
      return;
    }
  };
  await startNext();
  while (running.size) {
    let timer;
    // Wake up to start another model: after the hedge delay, or when the Lite models may join.
    const due = [strong.length && running.size < MAX_PARALLEL ? budget.hedge : Infinity, weak.length ? Math.max(0, weakDue - spent()) : Infinity,
      ...later.map((x) => Math.max(1, x.ripe - Date.now()))];
    const delay = spent() < budget.until ? Math.min(...due) : Infinity;
    const alarm = delay < Infinity ? [new Promise((r) => { timer = setTimeout(r, delay); })] : [];
    const got = await Promise.race([...[...running.values()].map((r) => r.reply), ...alarm]);
    clearTimeout(timer);
    if (!got) { await startNext(); continue; }
    const { model, res } = got, { at, force, retry } = running.get(model);
    running.delete(model);
    tried.push({ model, status: res.status, ms: Date.now() - at });
    if (res.status >= 200 && res.status < 300) {
      for (const [slow, r] of running) if (r.at < at) { tried.push({ model: slow, status: 'slow', ms: Date.now() - r.at }); bench(slow, kind, SLOW_BENCH_MS); }
      return { ok: true, data: res.data, model, tried };
    }
    lastStatus = res.status || 599; // 0 = timeout or network error
    if (isWeak(model)) weakDue = budget.weakAfter; // it failed: the next Lite model need not wait for it
    const ms = benchFor(res.status);
    if (ms) bench(model, res.status ? 'all' : kind, ms);
    // Overloaded: the next model starts now, and this one gets another chance right after it.
    if (res.status === 503 && retry < RETRIES_503) group(model).splice(1, 0, { model, force, retry: retry + 1 });
    if (res.status === 429 && !retry) later.push({ model, force: true, retry: 1, ripe: Date.now() + RETRY_429_MS });
    if (!running.size) await startNext();
  }
  return { ok: false, lastStatus, wait, tried };
}

/**
 * thinkingConfig for a kind of task ('quick' | 'low' | undefined = full), in the model's own terms: Gemini 3.x takes
 * thinkingLevel, 2.5 only thinkingBudget (sending both is a 400). null = the model's default. A Lite model hardly
 * thinks by default, so for anything with maths in it, it must be told to.
 */
export function thinkingFor(model, kind) {
  const old = /^gemini-2\./.test(model);
  if (isWeak(model) && kind !== 'quick') return old ? { thinkingBudget: 8192 } : { thinkingLevel: 'high' };
  if (old || !kind) return null;
  return { thinkingLevel: 'low' };
}

export const AI_MODELS = 'gemini-helium,gemini-4-hydrogen,gemini-3.8-flash,gemini-3.6-flash,gemini-3-flash-preview,gemini-3.5-flash-lite,gemini-3.1-flash-lite';
export const TTS_MODELS = 'gemini-3.8-flash-tts,gemini-3.8-flash-lite-tts,gemini-3.1-flash-tts-preview,gemini-2.5-flash-preview-tts';
