// Browser → Worker proxy. The Gemini key never exists in the browser.
import { getLang } from './i18n.js';
import { ensureConsent } from './consent.js';
export class AIError extends Error {
  constructor(message, retryAfter) { super(message); this.retryAfter = retryAfter; }
}

// The Worker gives up on Gemini itself well before this; past it the spinner would only spin on.
export const AI_TIMEOUT_MS = 200_000;

export async function ai(task, payload = {}) {
  await ensureConsent(); // nothing reaches Gemini before the user has agreed
  let res;
  try {
    res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ task, payload: { ...payload, lang: getLang() } }),
      signal: AbortSignal.timeout(AI_TIMEOUT_MS),
    });
  } catch (e) {
    if (e?.name === 'TimeoutError') throw new AIError('AI trả lời quá lâu. Bấm thử lại.');
    throw new AIError('Mất kết nối mạng. Kiểm tra Internet rồi thử lại.');
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new AIError(body.error || `Máy chủ lỗi (${res.status}). Thử lại sau.`, body.retryAfter);
  if (!body.data || typeof body.data !== 'object') throw new AIError('AI trả về dữ liệu trống. Bấm thử lại.');
  return body.data;
}
