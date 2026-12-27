// Speech in and out (Web Speech API). Recognition: Chrome, Edge, Safari 14.5+ (Firefox has none → typed fallback).
import { getLang } from './i18n.js';
import { VISIT } from './api.js';
import { speakText } from './mathspeech.js';

const VI = /[ăâđêôơưạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ]/i;
/** Language to read a text in: Vietnamese when its words (not its formulas) carry Vietnamese letters, else the page language. */
const textLang = (text) => (VI.test(String(text).replace(/\$[^$]*\$/g, '')) ? 'vi' : getLang());
const hasMath = (t) => /[$\\^_]/.test(String(t));

export const FALLBACK = {
  vi: 'Vì tôi nghe không rõ, nghe được hoặc chưa hiểu rõ ý của bạn, bạn hãy nhập đề bài hoặc đáp án hoặc câu trả lời của bạn dưới đây.',
  en: "Sorry, I couldn't hear you clearly or didn't fully understand. Please type your problem, answer or reply in the box below.",
};
export const fallbackText = () => FALLBACK[getLang()];

const Rec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
export const canListen = () => Boolean(Rec);

// The microphone is shared: voice commands listen in the background and must pause while a feature (dictation,
// Q&A, Live) uses it. claimMic() returns release(); a 'mic' event carries how many features hold it.
let micHolders = 0;
export const micBusy = () => micHolders > 0;
export function claimMic() {
  micHolders++; globalThis.dispatchEvent?.(new CustomEvent('mic', { detail: micHolders }));
  let held = true;
  return () => { if (!held) return; held = false; micHolders--; globalThis.dispatchEvent?.(new CustomEvent('mic', { detail: micHolders })); };
}
const locale = () => (getLang() === 'en' ? 'en-US' : 'vi-VN');

/**
 * Listen once. onInterim(text) streams partial text. Resolves with the final transcript ('' if nothing heard).
 * Rejects with { code } for 'unsupported', 'not-allowed', 'audio-capture', 'network'….
 */
export function listen({ onInterim, continuous = false, silenceMs = 2800, maxMs = 90000 } = {}) {
  if (!Rec) return Promise.reject({ code: 'unsupported' });
  const release = claimMic();
  // continuous: a long formula is read with pauses ("… bằng một trừ an pha, suy ra …"). Keep listening across
  // pauses and stop only after silenceMs without new words (or on stop()); browsers that end the recognition at
  // every pause (Android, Safari) are restarted and the words so far kept.
  let done = '', text = '', r, stopped = false, timer, lastHeard = Date.now();
  const t0 = Date.now();
  let finish = () => {};
  const p = new Promise((resolve, reject) => {
    finish = () => { if (stopped) return; stopped = true; clearTimeout(timer); try { r.stop(); } catch { /* ended */ } resolve(text.trim()); };
    const arm = (ms = silenceMs) => { clearTimeout(timer); if (continuous) timer = setTimeout(finish, ms); };
    const open = () => {
      r = new Rec();
      r.lang = locale(); r.interimResults = true; r.continuous = continuous; r.maxAlternatives = 1;
      r.onresult = (e) => {
        text = `${done} ${[...e.results].map((x) => x[0].transcript).join(' ')}`.replace(/\s+/g, ' ').trim();
        lastHeard = Date.now(); arm();
        onInterim?.(text);
      };
      r.onerror = (e) => {
        if (e.error === 'no-speech' || e.error === 'aborted') return; // onend decides
        stopped = true; clearTimeout(timer); reject({ code: e.error });
      };
      r.onend = () => {
        if (stopped) return;
        const now = Date.now();
        if (continuous && (now - lastHeard < silenceMs || !text) && now - t0 < maxMs) { done = text; try { open(); return; } catch { /* fall through */ } }
        stopped = true; clearTimeout(timer); resolve(text.trim());
      };
      r.start();
    };
    try { open(); } catch (e) { stopped = true; reject({ code: e?.name || 'start' }); return; }
    arm(Math.max(silenceMs, 7000)); // time to start speaking
  });
  p.then(release, release);
  return Object.assign(p, { stop: () => finish() });
}

/** True when the transcript is too thin to act on. */
export function unclear(text) {
  const t = String(text || '').trim();
  return t.length < 3 || !/[\p{L}\p{N}]{2}/u.test(t);
}

/** Built-in browser voice (fallback). onStart/onEnd fire when it actually starts and stops (also on error/cancel). */
function browserSpeak(text, { onStart, onEnd, rate = 1 } = {}, retried = false) {
  if (!('speechSynthesis' in window) || !text) { onEnd?.(); return; }
  speechSynthesis.cancel();
  // Chrome loads its voice list late; speaking before that uses the default voice whatever gender was picked.
  if (!retried && !voices().length) {
    let done = false;
    const go = () => { if (!done) { done = true; browserSpeak(text, { onStart, onEnd, rate }, true); } };
    speechSynthesis.addEventListener('voiceschanged', go, { once: true });
    setTimeout(go, 800);
    return;
  }
  const u = new SpeechSynthesisUtterance(hasMath(text) ? speakText(text, getLang()) : String(text));
  u.lang = locale(); u.rate = rate;
  const v = currentVoice();
  if (v) u.voice = v;
  u.pitch = pitchFor(v?.name, getGender());
  u.onstart = () => onStart?.();
  u.onend = u.onerror = () => onEnd?.();
  speechSynthesis.speak(u);
}

/**
 * Read a document aloud with the browser's own voice (no AI, no quota). Long text is queued sentence by sentence:
 * Chrome stops a single long utterance after ~15 s. Starts right away so iOS keeps the tap as the user gesture.
 */
export function readAloud(text, { onEnd } = {}) {
  if (!('speechSynthesis' in window)) { onEnd?.(); return false; }
  speechSynthesis.cancel();
  const lang = textLang(text), plain = speakText(text, lang);
  const parts = plain.match(/(?:[^.!?;\n]|\.(?=\d))+[.!?;]*|\n/g)?.map((s) => s.trim()).filter(Boolean) || [];
  const chunks = [];
  for (const s of parts) { if (chunks.length && (chunks.at(-1) + ' ' + s).length < 220) chunks[chunks.length - 1] += ' ' + s; else chunks.push(s); }
  if (!chunks.length) { onEnd?.(); return false; }
  const v = lang === 'vi' ? 'vi-VN' : 'en-US';
  const voice = speechSynthesis.getVoices().find((x) => x.lang?.toLowerCase().startsWith(v.slice(0, 2)));
  chunks.forEach((c, i) => {
    const u = new SpeechSynthesisUtterance(c);
    u.lang = v; if (voice) u.voice = voice;
    if (i === chunks.length - 1) u.onend = u.onerror = () => onEnd?.();
    speechSynthesis.speak(u);
  });
  return true;
}

// ---- Voice choice. Browsers expose no gender, so it is guessed from the voice name (e.g. "Microsoft An" and
// "NamMinh" are male Vietnamese voices; "HoaiMy" and "Google Tiếng Việt" are female). Unknown → female.
const MALE = /\b(an|nam\s?minh|namminh|minh|male|nam|david|mark|guy|andrew|brian|christopher|eric|ryan|daniel|thomas|george|james|roger|steffan|davis|tony|jason)\b/i;
const FEMALE = /\b(hoai\s?my|hoaimy|linh|mai|lan|female|zira|aria|jenny|samantha|susan|hazel|emma|ava|michelle|sonia|libby|google)\b/i;
export function voiceGender(name = '') {
  const n = String(name).replace(/[()\-–,]/g, ' ');
  if (FEMALE.test(n)) return 'female';
  if (MALE.test(n)) return 'male';
  return 'female';
}

const GENDER_KEY = 'xstk.voiceGender';
/** Voices for the current language (all voices if the device has none for it). */
export function voices() {
  if (!('speechSynthesis' in window)) return [];
  const all = speechSynthesis.getVoices(), mine = all.filter((x) => x.lang?.toLowerCase().startsWith(locale().slice(0, 2)));
  return mine.length ? mine : all;
}
/** The gender the student picked with the Nam/Nữ toggle (default: female). */
export function getGender() {
  try { return localStorage.getItem(GENDER_KEY) === 'male' ? 'male' : 'female'; } catch { return 'female'; }
}
export function setGender(g) { try { localStorage.setItem(GENDER_KEY, g); } catch { /* private mode: this page only */ } }
/** A voice matching the picked gender, else the first voice for the language. */
export function currentVoice() {
  const list = voices(), g = getGender();
  return list.find((v) => voiceGender(v.name) === g) || list[0] || null;
}
// Many devices have one voice per language: Windows ships only the male "Microsoft An" for Vietnamese, phones
// often only a female one. When the picked gender has no voice, shift the pitch of the one we have.
export function pitchFor(voiceName, gender) {
  const actual = voiceGender(voiceName);
  if (gender === 'male' && actual !== 'male') return 0.55;
  if (gender === 'female' && actual === 'male') return 1.7;
  return 1;
}
/** Run cb now and whenever the browser finishes loading its voice list (Chrome loads it asynchronously). */
export function onVoices(cb) {
  if (!('speechSynthesis' in window)) return cb();
  speechSynthesis.addEventListener('voiceschanged', cb);
  cb();
}

// ---- Gemini voices via /api/tts: a real female or male voice on every device. Falls back to the browser voice.
/** Wrap raw 16-bit mono PCM (what Gemini TTS returns) in a WAV header so an <audio> element can play it. */
export function pcmToWav(pcm, rate = 24000) {
  const out = new Uint8Array(44 + pcm.length), v = new DataView(out.buffer);
  const str = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); v.setUint32(4, 36 + pcm.length, true); str(8, 'WAVE'); str(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true);
  str(36, 'data'); v.setUint32(40, pcm.length, true); out.set(pcm, 44);
  return out;
}

const ttsCache = new Map(); // "gender|lang|text" → object URL, so "Nghe lại" costs nothing
async function ttsUrl(text) {
  const key = `${getGender()}|${getLang()}|${text}`;
  if (ttsCache.has(key)) return ttsCache.get(key);
  const res = await fetch('/api/tts', { method: 'POST', headers: { 'content-type': 'application/json', 'x-visit': VISIT }, body: JSON.stringify({ text, gender: getGender(), lang: getLang() }) });
  if (!res.ok) throw new Error('tts');
  const { mime, data } = await res.json();
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  const blob = /wav/i.test(mime) ? new Blob([bytes], { type: 'audio/wav' }) : new Blob([pcmToWav(bytes, Number(/rate=(\d+)/i.exec(mime)?.[1] || 24000))], { type: 'audio/wav' });
  const url = URL.createObjectURL(blob);
  return keep(key, url);
}
function keep(key, url) {
  if (ttsCache.size > 20) { const [k, u] = ttsCache.entries().next().value; URL.revokeObjectURL(u); ttsCache.delete(k); }
  ttsCache.set(key, url);
  return url;
}

// Phones (iOS Safari above all) only let a page start sound inside a tap. The answer's voice arrives seconds after
// the tap (AI reply + TTS download), so a fresh `new Audio().play()` was blocked and stayed silent until the user
// tapped "Nghe lại". Fix: one <audio> element for the whole page, unlocked by playing silence on the first tap;
// an element that has played once may play again later without a tap. The browser voice is unlocked the same way.
let player = null, unlocked = false, speakId = 0, silence = '';
const getPlayer = () => (player ??= Object.assign(new Audio(), { preload: 'auto' }));
export function unlockAudio() {
  if (unlocked || typeof window === 'undefined') return;
  unlocked = true;
  const p = getPlayer();
  p.src = silence ||= URL.createObjectURL(new Blob([pcmToWav(new Uint8Array(4800))], { type: 'audio/wav' })); // 0.1 s of silence
  p.play().catch((e) => { if (e?.name === 'NotAllowedError') unlocked = false; }); // not a real tap: retry on the next
  if ('speechSynthesis' in window) speechSynthesis.speak(new SpeechSynthesisUtterance(''));
}
if (typeof document !== 'undefined') {
  for (const ev of ['touchend', 'click', 'keydown']) document.addEventListener(ev, unlockAudio, { capture: true, passive: true });
}

/** Play `url` for request `id`, from second `at`, at speed `rate`. onTime(second, length) follows the sound. */
function playUrl(id, url, { onStart, onEnd, onTime, at = 0, rate = 1 }) {
  const a = getPlayer();
  a.defaultPlaybackRate = rate; // loading a source resets the speed to this
  a.onplaying = () => { if (id === speakId) onStart?.(); };
  a.onended = () => { if (id === speakId) onEnd?.(); };
  a.onloadedmetadata = () => { if (at) a.currentTime = at; };
  a.ontimeupdate = () => { if (id === speakId && a.readyState && !a.seeking) onTime?.(a.currentTime, a.duration); };
  a.src = url;
  return a.play();
}
/** Move inside the sound now playing. False when there is none to move in (the browser's own voice cannot jump). */
export function seekTo(sec) {
  if (!player?.ontimeupdate || !player.readyState) return false;
  player.currentTime = sec;
  return true;
}

/** Change the speed of the sound now playing. */
export const setRate = (rate) => { if (player?.ontimeupdate) player.playbackRate = rate; };

/**
 * Read text aloud with the picked teacher's voice. onStart/onEnd fire when sound really starts and stops;
 * onStop when something else on the page takes the voice or silences it.
 */
export function speak(text, { onStart, onEnd, onTime, onStop, at, rate } = {}) {
  stopSpeaking();
  stopped = onStop;
  if (!text) { onEnd?.(); return; }
  if (hasMath(text)) text = speakText(text, getLang()); // the AI voice, like the browser's, gets formulas in words
  const id = ++speakId;
  ttsUrl(text).then((url) => {
    if (id !== speakId) return; // a newer request or "Dừng đọc" won
    return playUrl(id, url, { onStart, onEnd, onTime, at, rate });
  }).catch(() => { if (id !== speakId) return; onTime?.(0, NaN); browserSpeak(text, { onStart, onEnd, rate }); });
}
/** Play a ready-made audio file through the same player (iOS unlock, «Dừng đọc»); if it fails, read the text instead. */
export function playFile(url, text, opts = {}) {
  stopSpeaking();
  stopped = opts.onStop;
  const id = ++speakId;
  const fallback = () => { if (id === speakId) { stopped = null; speak(text, opts); } }; // the same request goes on: not a stop
  fileUrl(url).then((u) => {
    if (id !== speakId) return undefined;
    getPlayer().onerror = fallback;
    return playUrl(id, u, opts);
  }).catch(fallback);
}
// The whole file first (at most ~350 KB): the host sends no byte ranges, and without them a browser cannot jump.
export async function fileUrl(url) {
  if (ttsCache.has(url)) return ttsCache.get(url);
  const res = await fetch(url);
  if (!res.ok) throw new Error('audio');
  return keep(url, URL.createObjectURL(await res.blob()));
}
/** True while the page is speaking (its own voice must not be heard as a command). */
export const isSpeaking = () => Boolean((typeof speechSynthesis !== 'undefined' && speechSynthesis.speaking) || (player && !player.paused && !player.ended && player.src !== silence));
let stopped = null; // onStop of the request now playing
export function stopSpeaking() {
  speakId++;
  const tell = stopped; stopped = null; tell?.();
  // Let the unlocking silence finish: cut short before it starts, iOS may not count it.
  if (player) { player.onplaying = player.onended = player.onerror = player.ontimeupdate = player.onloadedmetadata = null; if (player.src !== silence) player.pause(); }
  window.speechSynthesis?.cancel();
}

/**
 * Replies written while the other voice was picked say «cô»/«thầy» for the wrong teacher. Before reading aloud,
 * swap the standalone word to match the voice now picked (case kept; «cố», «cốt», «thầy thuốc» untouched).
 */
export function matchPronoun(text, gender) {
  const [from, to] = gender === 'male' ? ['cô', 'thầy'] : ['thầy', 'cô'];
  const re = new RegExp(`(?<![\p{L}\p{M}])(${from}|${from[0].toUpperCase()}${from.slice(1)})(?![\p{L}\p{M}])(?!\s+thuốc)`, 'gu');
  return String(text).normalize('NFC').replace(re, (w) => (w[0] === w[0].toUpperCase() ? to[0].toUpperCase() + to.slice(1) : to));
}
