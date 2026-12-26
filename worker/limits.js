// Pure rate-limit logic (no Cloudflare APIs) so it can be unit-tested with `node --test`.

/** Gemini RPD resets at midnight Pacific time. */
export function pacificDay(now) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Los_Angeles' }).format(now);
}

/**
 * Decide whether a request fits the global budget.
 * state: { window: [{t, tokens}], day: 'YYYY-MM-DD', dayCount }
 * Returns { ok, retryAfter (s), state } — state is a new object; caller persists it.
 */
export function admit(state, { now, tokens, rpm, tpm, rpd }) {
  const day = pacificDay(now);
  const window = state.window.filter((e) => now - e.t < 60_000);
  const dayCount = state.day === day ? state.dayCount : 0;
  const base = { window, day, dayCount };

  if (dayCount >= rpd) return { ok: false, retryAfter: secondsToPacificMidnight(now), reason: 'rpd', state: base };
  const used = window.reduce((s, e) => s + e.tokens, 0);
  if (window.length >= rpm || used + tokens > tpm) {
    // Wait until enough of the oldest entries expire.
    let freedTokens = 0, retryAt = now + 60_000;
    for (let i = 0; i < window.length; i++) {
      freedTokens += window[i].tokens;
      if (window.length - (i + 1) < rpm && used - freedTokens + tokens <= tpm) { retryAt = window[i].t + 60_000; break; }
    }
    return { ok: false, retryAfter: Math.max(1, Math.ceil((retryAt - now) / 1000)), reason: window.length >= rpm ? 'rpm' : 'tpm', state: base };
  }
  return { ok: true, retryAfter: 0, state: { window: [...window, { t: now, tokens }], day, dayCount: dayCount + 1 } };
}

/** Replace the reserved estimate with the real token count reported by Gemini. */
export function settle(state, { t, actual }) {
  return { ...state, window: state.window.map((e) => (e.t === t ? { ...e, tokens: actual } : e)) };
}

/** One network: an IPv4 address, or the /64 of an IPv6 one (every home gets a whole /64, so a single address means nothing). */
export function network(ip) {
  if (!ip.includes(':')) return ip;
  const [head, tail] = ip.split('::').map((s) => (s ? s.split(':') : []));
  const full = tail ? [...head, ...Array(Math.max(0, 8 - head.length - tail.length)).fill('0'), ...tail] : head;
  return full.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':');
}

/** One visitor: the network plus the page's own random id. Without a valid id, everyone on the network shares one. */
export const visitorKey = (ip, id) => `${network(ip)} ${/^[\w-]{8,40}$/.test(id ?? '') ? id : ''}`;

/** One more model call by a network today. days: { day, n: { dayKey: count } }, changed in place. */
export function chargeDay(days, dayKey, now) {
  if (days.day !== pacificDay(now)) Object.assign(days, { day: pacificDay(now), n: {} });
  days.n[dayKey] = (days.n[dayKey] || 0) + 1;
}

/**
 * Speed limit per visitor. A class behind one Wi-Fi shares one IP, so each page is counted by its id; ids are free to
 * make up, so the network as a whole has its own (higher) limit per minute and per day.
 * book: Map visitor → times in the last minute (memory only). days: see chargeDay; the caller stores it, or a pause of a minute or two (the Durable Object sleeps) would give the network a new day's share.
 */
export function admitVisitor(book, { ip, id, now, perPerson, perNetwork, perNetworkDay, days, dayKey }) {
  const net = network(ip), me = visitorKey(ip, id);
  const recent = (key) => (book.get(key) || []).filter((t) => now - t < 60_000);
  const all = recent(net), mine = recent(me);
  if (days?.day === pacificDay(now) && days.n[dayKey] >= perNetworkDay) return { ok: false, reason: 'day', retryAfter: secondsToPacificMidnight(now) };
  const reason = mine.length >= perPerson ? 'person' : all.length >= perNetwork ? 'network' : null;
  if (reason) return { ok: false, reason, retryAfter: Math.ceil(((reason === 'person' ? mine : all)[0] + 60_000 - now) / 1000) };
  for (const [k, times] of book) if (now - times.at(-1) >= 60_000) book.delete(k);
  book.set(net, [...all, now]);
  book.set(me, [...mine, now]);
  if (days) chargeDay(days, dayKey, now);
  return { ok: true, retryAfter: 0 };
}

function secondsToPacificMidnight(now) {
  const p = new Date(new Date(now).toLocaleString('en-US', { timeZone: 'America/Los_Angeles' }));
  const midnight = new Date(p); midnight.setHours(24, 0, 0, 0);
  return Math.ceil((midnight - p) / 1000);
}

/** Rough token estimate: ~3 chars/token for Vietnamese text, flat cost per attached file. */
export function estimateTokens(chars, files, maxOutput) {
  return Math.ceil(chars / 3) + files * 1500 + maxOutput;
}
