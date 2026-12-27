import { test } from 'node:test';
import assert from 'node:assert/strict';
import { admit, settle, estimateTokens, pacificDay } from '../worker/limits.js';
import { buildRequest, CRITICAL, extractJson } from '../worker/prompts.js';
import { FORMULA_BY_NAME } from '../worker/spoken.js';

const empty = { window: [], day: '', dayCount: 0 };
const L = { rpm: 3, tpm: 1000, rpd: 5 };
const T0 = Date.UTC(2026, 9, 19, 12, 0, 0);

test('admits until RPM is full, then reports retryAfter', () => {
  let s = empty;
  for (let i = 0; i < 3; i++) {
    const r = admit(s, { ...L, now: T0 + i * 1000, tokens: 10 });
    assert.equal(r.ok, true); s = r.state;
  }
  const r = admit(s, { ...L, now: T0 + 5000, tokens: 10 });
  assert.equal(r.ok, false); assert.equal(r.reason, 'rpm');
  assert.equal(r.retryAfter, 55); // oldest entry expires at T0+60s
  assert.equal(admit(r.state, { ...L, now: T0 + 60_001, tokens: 10 }).ok, true);
});

test('blocks when tokens would exceed TPM', () => {
  const s = admit(empty, { ...L, now: T0, tokens: 900 }).state;
  const r = admit(s, { ...L, now: T0 + 1000, tokens: 200 });
  assert.equal(r.ok, false); assert.equal(r.reason, 'tpm');
  assert.equal(admit(s, { ...L, now: T0 + 1000, tokens: 100 }).ok, true);
});

test('RPD caps the day and resets on a new Pacific day', () => {
  let s = { window: [], day: pacificDay(T0), dayCount: 5 };
  const r = admit(s, { ...L, now: T0, tokens: 1 });
  assert.equal(r.ok, false); assert.equal(r.reason, 'rpd'); assert.ok(r.retryAfter > 0);
  assert.equal(admit(s, { ...L, now: T0 + 86_400_000, tokens: 1 }).ok, true);
});

test('settle replaces the estimate with the actual count', () => {
  const s = admit(empty, { ...L, now: T0, tokens: 900 }).state;
  const s2 = settle(s, { t: T0, actual: 100 });
  assert.equal(admit(s2, { ...L, now: T0 + 1, tokens: 800 }).ok, true);
});

test('estimateTokens counts text, files and output budget', () => {
  assert.equal(estimateTokens(6, 1, 100), 2 + 1500 + 100);
});

test('buildRequest rejects unknown tasks, bad files and too many files', () => {
  assert.throws(() => buildRequest('chat', {}), /không hợp lệ/);
  assert.throws(() => buildRequest('grade', { files: [{ mimeType: 'text/html', data: 'x' }] }), /Chỉ nhận/);
  const f = { mimeType: 'image/png', data: 'x' };
  assert.throws(() => buildRequest('grade', { files: [f, f, f, f, f, f, f, f] }), /Tối đa/);
});

test('buildRequest puts Word text in the prompt and counts it toward the file limit', () => {
  const doc = { name: 'mau.docx', text: 'Bài 1. Tính $P(A)$.' };
  const { body } = buildRequest('practice', { kind: 'essay', topic: 'Khác', docs: [doc] });
  const text = body.contents[0].parts[0].text;
  assert.ok(text.includes('BÀI MẪU trong tệp Word') && text.includes('Bài 1. Tính $P(A)$.'));
  assert.ok(text.includes('TƯƠNG TỰ bài mẫu đó'));
  assert.equal(body.contents[0].parts.length, 1);
  const f = { mimeType: 'image/png', data: 'x' };
  assert.throws(() => buildRequest('grade', { files: [f, f, f, f], docs: [doc, doc, doc, doc] }), /Tối đa/);
  assert.throws(() => buildRequest('grade', { docs: [{ name: 'x' }] }), /Word không hợp lệ/);
});

test('similar keeps chapter and type and changes only the numbers', () => {
  const r = buildRequest('similar', { kind: 'mcq', question: 'Tỉ lệ 12%, chọn 3 xe…', options: ['0,1', '0,2', '0,3', '0,4'], topic: 'Phân phối thông dụng' });
  const text = r.body.contents[0].parts[0].text;
  assert.ok(text.includes('Tỉ lệ 12%, chọn 3 xe') && text.includes('A. 0,1 | B. 0,2'));
  assert.ok(text.includes('GIỮ NGUYÊN: chương, chủ đề, dạng bài') && text.includes('CHỈ THAY ĐỔI số liệu'));
  assert.ok(text.includes('"options"') && text.includes('"topic": "Phân phối thông dụng"'));
  assert.equal(r.body.generationConfig.temperature, 0.7);
  assert.ok(!buildRequest('similar', { kind: 'essay', question: 'Bài tự luận' }).body.contents[0].parts[0].text.includes('"options"'));
  assert.throws(() => buildRequest('similar', { kind: 'essay' }), /Thiếu đề bài gốc/);
});

test('grade tells the AI which files are the problem and which are the work, plus the typed answer', () => {
  const f = { mimeType: 'image/png', data: 'x' };
  const text = buildRequest('grade', { problem: 'Đề', answer: 'P = 0.3', problemFiles: 1, files: [f, f] }).body.contents[0].parts[0].text;
  assert.ok(text.includes('Bài làm sinh viên gõ:\nP = 0.3'));
  assert.ok(text.includes('1 tệp đầu là ĐỀ BÀI'));
  const plain = buildRequest('grade', { problem: 'Đề', files: [f] }).body.contents[0].parts[0].text;
  assert.ok(plain.includes('là BÀI LÀM của sinh viên') && !plain.includes('tệp đầu là ĐỀ BÀI'));
});

test('ocr copies the file as written, even in English mode', () => {
  const f = { mimeType: 'image/png', data: 'x' };
  const { body } = buildRequest('ocr', { files: [f], lang: 'en' });
  const text = body.contents[0].parts[0].text;
  assert.ok(text.includes('TOÀN BỘ') && !text.includes('LANGUAGE:') && !text.includes('NGÔN NGỮ:'));
  assert.ok(!body.systemInstruction.parts[0].text.includes('LANGUAGE OVERRIDE'));
  assert.equal(body.generationConfig.temperature, 0);
  assert.throws(() => buildRequest('ocr', {}), /ảnh hoặc PDF/);
});

test('buildRequest attaches files and asks for JSON', () => {
  const { body, fileCount } = buildRequest('grade', { problem: 'Tính P(A)', files: [{ mimeType: 'application/pdf', data: 'QUJD' }] });
  assert.equal(fileCount, 1);
  assert.equal(body.contents[0].parts[1].inlineData.mimeType, 'application/pdf');
  assert.equal(body.generationConfig.responseMimeType, 'application/json');
});

test('strategy prompt forbids the final answer', () => {
  assert.match(buildRequest('strategy', { problem: 'x' }).body.contents[0].parts[0].text, /KHÔNG đưa đáp số/);
});

test('extractJson tolerates fences and prose', () => {
  assert.deepEqual(extractJson('```json\n{"a":1}\n```'), { a: 1 });
  assert.deepEqual(extractJson('Đây: {"b":[1,2]} xong'), { b: [1, 2] });
  assert.throws(() => extractJson('không có json'), /định dạng/);
});

test('lesson prompt follows the concept and theorem workflows', () => {
  const c = buildRequest('lesson', { kind: 'concept', name: 'Biến cố độc lập', topic: 'x' }).body.contents[0].parts[0].text;
  assert.match(c, /Hình thành định nghĩa khái niệm/);
  assert.match(c, /"signs"/);
  const t = buildRequest('lesson', { kind: 'theorem', name: 'Bayes', topic: 'x' }).body.contents[0].parts[0].text;
  assert.match(t, /"hypothesis"/);
  assert.match(t, /"proof"/);
});

test('solutions ask for CASIO fx-580VN X key steps', () => {
  assert.match(buildRequest('solve', { problem: 'x' }).body.contents[0].parts[0].text, /"casio"/);
  assert.match(buildRequest('solve', { problem: 'x' }).body.systemInstruction.parts[0].text, /fx-580VN X/);
});

test('grade prompt uses the teacher barem when given', () => {
  assert.match(buildRequest('grade', { barem: 'Bước 1: 2 điểm' }).body.contents[0].parts[0].text, /BAREM ĐIỂM[\s\S]*Bước 1: 2 điểm/);
});

test('practice questions carry the 4 Polya steps', () => {
  assert.match(buildRequest('practice', { kind: 'essay', topic: 'x' }).body.contents[0].parts[0].text, /"polya"/);
});

test('voice prompt asks whether the student was understood', () => {
  assert.match(buildRequest('voice', { text: 'xin chào' }).body.contents[0].parts[0].text, /"understood"/);
});

test('English mode switches the answer language', () => {
  assert.match(buildRequest('solve', { problem: 'x', lang: 'en' }).body.systemInstruction.parts[0].text, /in English/);
  assert.doesNotMatch(buildRequest('solve', { problem: 'x' }).body.systemInstruction.parts[0].text, /in English/);
});

test('validatePost cleans and checks forum input', async () => {
  const { validatePost, FORUM_TOPICS } = await import('../worker/forum.js');
  assert.throws(() => validatePost({ title: 'ab', body: 'nội dung' }), /Tiêu đề/);
  assert.throws(() => validatePost({ title: 'Câu hỏi', body: 'x'.repeat(4001) }), /tối đa/);
  const v = validatePost({ title: '  Hỏi về Bayes ', body: 'Vì sao?', topic: 'không có' });
  assert.equal(v.title, 'Hỏi về Bayes'); assert.equal(v.author, 'Ẩn danh'); assert.equal(v.topic, FORUM_TOPICS[0]);
  assert.equal(validatePost({ body: 'trả lời' }, { reply: true }).body, 'trả lời');
});

// Gemini often writes LaTeX with single backslashes inside JSON strings.
const BS = String.fromCharCode(92);
test('extractJson repairs invalid LaTeX escapes (\sqrt, \overline, \cdot)', () => {
  const raw = `{"a": "$${BS}sqrt{2}$ và $${BS}overline{x}$ = $a${BS}cdot b$"}`;
  assert.equal(extractJson(raw).a, `$${BS}sqrt{2}$ và $${BS}overline{x}$ = $a${BS}cdot b$`);
});

test('extractJson keeps LaTeX commands that look like JSON escapes (\frac, \text, \beta, \right, \nu)', () => {
  const raw = `{"a": "${BS}frac{1}{2} ${BS}text{x} ${BS}beta ${BS}left( ${BS}right) ${BS}nu ${BS}neq ${BS}times ${BS}underline{u}", "b": "dòng 1${BS}ndòng 2"}`;
  const d = extractJson(raw);
  assert.equal(d.a, `${BS}frac{1}{2} ${BS}text{x} ${BS}beta ${BS}left( ${BS}right) ${BS}nu ${BS}neq ${BS}times ${BS}underline{u}`);
  assert.equal(d.b, 'dòng 1\ndòng 2'); // a real newline escape survives
});

test('extractJson leaves correctly escaped JSON alone', () => {
  const ok = JSON.stringify({ a: `${BS}frac{a}{b} ${BS}sqrt{x}`, q: 'say "hi"' });
  assert.deepEqual(extractJson(ok), { a: `${BS}frac{a}{b} ${BS}sqrt{x}`, q: 'say "hi"' });
});

test('extractJson closes a reply cut off at the token limit', () => {
  const d = extractJson('{"questions": [{"prompt": "Câu 1", "answer": 0}, {"prompt": "Câu 2 bị cắ');
  assert.equal(d.questions[0].prompt, 'Câu 1');
});

test('extractJson repairs unescaped quotes inside Vietnamese text', () => {
  const raw = '{"name": "Xác suất", "situation": "Có 60% sinh viên đạt loại "giỏi" môn XSTK.", "n": 1}';
  const d = extractJson(raw);
  assert.equal(d.situation, 'Có 60% sinh viên đạt loại "giỏi" môn XSTK.');
  assert.equal(d.n, 1);
});

test('extractJson repairs raw newlines and tabs inside strings', () => {
  const d = extractJson('{"a": "dòng 1\ndòng 2\tcột", "b": [1]}');
  assert.equal(d.a, 'dòng 1\ndòng 2\tcột');
});

test('extractJson error carries the parse position for logging', () => {
  let err;
  try { extractJson('{"a": 1 "b": 2}'); } catch (e) { err = e; }
  assert.match(String(err?.detail), /position|JSON|Unexpected|Expected/i);
});

test('extractJson fixes Vietnamese decimal commas in JSON numbers but not in text or arrays', () => {
  const d = extractJson('{"viz": {"type": "venn", "pA": 0,5, "pB": 0,6, "pAB": 0,3}, "score": 7,5, "t": "P = 0,5", "v": [1,2,3]}');
  assert.deepEqual(d.viz, { type: 'venn', pA: 0.5, pB: 0.6, pAB: 0.3 });
  assert.equal(d.score, 7.5);
  assert.equal(d.t, 'P = 0,5');
  assert.deepEqual(d.v, [1, 2, 3]);
});

test('voice reply is spoken in the page language', () => {
  assert.match(buildRequest('voice', { text: 'hi', lang: 'en' }).body.contents[0].parts[0].text, /"speech": "<[^"]*English/);
  assert.match(buildRequest('voice', { text: 'xin chào' }).body.contents[0].parts[0].text, /"speech": "<[^"]*tiếng Việt/);
});

test('buildTts picks a female or male Gemini voice and strips LaTeX', async () => {
  const { buildTts, ttsAudio, TTS_VOICES } = await import('../worker/tts.js');
  const B = String.fromCharCode(92);
  const f = buildTts({ text: `Xác suất $P(A${B}mid B)$`, gender: 'female' });
  assert.equal(f.generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, TTS_VOICES.female);
  assert.deepEqual(f.generationConfig.responseModalities, ['AUDIO']);
  assert.ok(!f.contents[0].parts[0].text.includes('$'));
  assert.equal(buildTts({ text: 'hi', gender: 'male', lang: 'en' }).generationConfig.speechConfig.voiceConfig.prebuiltVoiceConfig.voiceName, TTS_VOICES.male);
  assert.throws(() => buildTts({ text: '' }), /Không có nội dung/);
  assert.throws(() => buildTts({ text: 'x'.repeat(1300) }), /quá dài/);
  assert.deepEqual(ttsAudio({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/L16;rate=24000', data: 'AAA' } }] } }] }), { mime: 'audio/L16;rate=24000', data: 'AAA' });
  assert.equal(ttsAudio({}), null);
});

test('voice tutor refers to itself as cô or thầy to match the picked voice', () => {
  const f = buildRequest('voice', { text: 'Bayes là gì', gender: 'female' }).body.contents[0].parts[0].text;
  assert.match(f, /xưng là «cô»/);
  assert.match(f, /KHÔNG xưng «thầy»/);
  const m = buildRequest('voice', { text: 'Bayes là gì', gender: 'male' }).body.contents[0].parts[0].text;
  assert.match(m, /xưng là «thầy»/);
});

test('buildTts sends only the words to read, no spoken instruction', async () => {
  const { buildTts } = await import('../worker/tts.js');
  assert.equal(buildTts({ text: 'Xin chào em', gender: 'female', lang: 'vi' }).contents[0].parts[0].text, 'Xin chào em');
  assert.equal(buildTts({ text: 'Hello', gender: 'male', lang: 'en' }).contents[0].parts[0].text, 'Hello');
});

test('buildTts puts the reading style in systemInstruction, never in the spoken text', async () => {
  const { buildTts, TTS_STYLE } = await import('../worker/tts.js');
  const b = buildTts({ text: 'Xin chào em', gender: 'female', lang: 'vi' });
  assert.equal(b.systemInstruction.parts[0].text, TTS_STYLE.vi);
  assert.equal(b.contents[0].parts[0].text, 'Xin chào em');
  assert.equal(buildTts({ text: 'Hi', lang: 'en' }).systemInstruction.parts[0].text, TTS_STYLE.en);
});

test('English mode also tells every task, in the user turn, to answer in English even for Vietnamese input', () => {
  for (const task of ['voice', 'grade', 'practice', 'oral', 'lesson', 'mindmap', 'explain']) {
    const t = buildRequest(task, { text: 'định lí bayes là gì', problem: 'x', topic: 'x', name: 'x', lang: 'en' }).body.contents[0].parts[0].text;
    assert.match(t, /Answer ONLY in English/, task);
  }
  assert.doesNotMatch(buildRequest('voice', { text: 'xin chào' }).body.contents[0].parts[0].text, /Answer ONLY in English/);
});

test('translate task keeps item count/order and validates size', () => {
  const t = buildRequest('translate', { items: ['Xác suất $P(A)$', 'Lời giải'], to: 'en' }).body.contents[0].parts[0].text;
  assert.match(t, /English/);
  assert.match(t, /"items"/);
  assert.ok(t.includes('Xác suất $P(A)$'));
  assert.throws(() => buildRequest('translate', { items: 'x', to: 'en' }), /Danh sách/);
  assert.throws(() => buildRequest('translate', { items: ['x'.repeat(13000)], to: 'en' }), /quá dài/);
});

test('English mode forbids Vietnamese words and Vietnamese teacher pronouns', () => {
  const t = buildRequest('voice', { text: 'bayes', gender: 'female', lang: 'en' }).body.contents[0].parts[0].text;
  assert.match(t, /female teacher/);
  assert.doesNotMatch(t, /xưng là «cô»/);
  assert.match(t, /No Vietnamese words/);
  assert.match(t, /Understand the problem/);
});

test('Vietnamese mode answers in Vietnamese even after an English conversation', () => {
  const t = buildRequest('voice', { text: 'bayes', history: [{ role: 'ai', text: 'Hello! Bayes theorem…' }] }).body.contents[0].parts[0].text;
  assert.match(t, /HOÀN TOÀN bằng tiếng Việt/);
  for (const task of ['grade', 'practice', 'oral', 'lesson', 'explain']) {
    assert.match(buildRequest(task, { problem: 'x', topic: 'x', name: 'x' }).body.contents[0].parts[0].text, /HOÀN TOÀN bằng tiếng Việt/, task);
  }
  assert.doesNotMatch(buildRequest('voice', { text: 'hi', lang: 'en' }).body.contents[0].parts[0].text, /HOÀN TOÀN bằng tiếng Việt/);
});

test('wrongLanguage spots a Vietnamese reply in English mode and an English reply in Vietnamese mode', async () => {
  const { wrongLanguage } = await import('../worker/prompts.js');
  const vi = { reply: 'Chào em, định lí Bayes giúp cập nhật xác suất khi có thêm thông tin mới. Chúng ta hãy cùng khám phá.', topic: 'Xác suất có điều kiện & Bayes' };
  const en = { reply: 'Bayes theorem lets us update a probability when new information arrives. Let us explore it together with a real example from medicine and spam filters.', topic: 'Xác suất có điều kiện & Bayes' };
  assert.equal(wrongLanguage(vi, 'en'), true);
  assert.equal(wrongLanguage(en, 'en'), false); // the Vietnamese topic label is ignored
  assert.equal(wrongLanguage(en, 'vi'), true);
  assert.equal(wrongLanguage(vi, 'vi'), false);
  assert.equal(wrongLanguage({ score: 7, reply: 'OK' }, 'vi'), false); // too short to judge
});

test('model list: strongest first; how long each failure benches a model', async () => {
  const { modelList, benchFor, AI_MODELS } = await import('../worker/models.js');
  const list = modelList(undefined, AI_MODELS);
  assert.equal(list[0], 'gemini-helium');
  assert.deepEqual(modelList(' a , b ,,c', 'x'), ['a', 'b', 'c']);
  assert.equal(benchFor(429), 60_000);
  assert.equal(benchFor(404), 600_000);
  assert.equal(benchFor(503), 0);
  assert.equal(benchFor(400), 0);
  assert.ok(benchFor(0) > 0, 'a model that timed out is not waited for again by the next request');
});

/** Run fn on a clock of its own: timers fire in order and at once, so a slow test machine changes nothing. */
async function virtualTime(fn) {
  const real = { setTimeout, clearTimeout, now: Date.now }, timers = new Map();
  let now = 1e12, id = 0, done = false;
  globalThis.setTimeout = (f, ms = 0) => { timers.set(++id, { at: now + ms, f }); return id; };
  globalThis.clearTimeout = (i) => timers.delete(i);
  Date.now = () => now;
  try {
    const result = fn();
    result.then(() => { done = true; }, () => { done = true; });
    for (;;) {
      for (let i = 0; i < 100 && !done; i++) await null; // let everything that is ready run
      if (done) return { ...(await result), took: now - 1e12 };
      const [key, next] = [...timers].sort((a, b) => a[1].at - b[1].at || a[0] - b[0])[0] || [];
      if (!next) throw new Error('nothing left to wait for');
      timers.delete(key); now = Math.max(now, next.at); next.f();
    }
  } finally { Object.assign(globalThis, { setTimeout: real.setTimeout, clearTimeout: real.clearTimeout }); Date.now = real.now; }
}

/** askModels with fake models: { name: { ms, status } | { busy } | { benched } }; records the calls and the benches. */
async function ask(models, budget = {}) {
  const { askModels } = await import('../worker/models.js');
  const calls = [], benches = [];
  const { kind = 'low', ...times } = budget;
  const got = await virtualTime(() => askModels(Object.keys(models), {
    kind, retryDelay: 1, budget: { call: 200, hedge: 20, weakAfter: 100, until: 150, total: 300, ...times },
    acquire: async (m, force) => (models[m].busy ? { ok: false, reason: 'rpm', retryAfter: 9 } : models[m].benched && !force ? { ok: false, reason: 'bench' } : { ok: true, t: 1 }),
    call: async (m, limit) => { calls.push(m); const { ms = 0 } = models[m], st = models[m].status ?? 200, status = Array.isArray(st) ? st.shift() ?? 200 : st; await new Promise((r) => setTimeout(r, Math.min(ms, limit))); return ms > limit ? { status: 0, data: {} } : { status, data: { from: m } }; },
    bench: (m, kind) => benches.push(`${m}:${kind}`),
  }));
  return { ...got, calls, benches };
}

test('askModels: a quick strongest model answers alone', async () => {
  const r = await ask({ a: { ms: 2 }, b: {} });
  assert.deepEqual([r.ok, r.model, r.calls, r.benches], [true, 'a', ['a'], []]);
});

test('askModels: a stuck model is overtaken by the next one and benched for this kind of task', async () => {
  const r = await ask({ a: { ms: 5000 }, b: { ms: 2 } });
  assert.deepEqual([r.ok, r.model, r.data.from, r.calls, r.benches], [true, 'b', 'b', ['a', 'b'], ['a:low']]);
  assert.ok(r.took < 30, 'the student does not wait for the stuck model to time out');
});

test('askModels: a slow model that still wins the race is used and not benched', async () => {
  const r = await ask({ a: { ms: 40 }, b: { ms: 5000 } });
  assert.deepEqual([r.model, r.calls, r.benches], ['a', ['a', 'b'], []]);
});

test('askModels: failures move on at once; out-of-quota models are skipped; benched ones are tried last', async () => {
  const r = await ask({ a: { benched: true }, b: { status: 429 }, c: { busy: true }, d: { status: 503 } }, { hedge: 100 });
  assert.deepEqual([r.ok, r.model, r.calls, r.benches], [true, 'a', ['b', 'd', 'a'], ['b:all']]);
});

test('askModels: every model failing ends in an error, with the wait when all are only busy', async () => {
  const bad = await ask({ a: { status: 500 }, b: { status: 400 } });
  assert.deepEqual([bad.ok, bad.lastStatus], [false, 400]);
  const busy = await ask({ a: { busy: true }, b: { busy: true } });
  assert.deepEqual([busy.ok, busy.lastStatus, busy.wait, busy.calls], [false, 0, 9, []]);
});

test('askModels: never more than three calls at once, and all of them end before the total', async () => {
  const r = await ask({ a: { ms: 9e3 }, b: { ms: 9e3 }, c: { ms: 9e3 }, d: { ms: 9e3 } }, { until: 70 });
  assert.deepEqual([r.ok, r.calls], [false, ['a', 'b', 'c']]);
  assert.ok(r.took <= 300);
});

test('askModels: a quick Lite model never beats a stronger one that is still working on maths', async () => {
  const r = await ask({ strong: { ms: 60 }, 'fast-lite': { ms: 1 } });
  assert.deepEqual([r.model, r.calls], ['strong', ['strong']]);
  const last = await ask({ strong: { status: 500 }, 'fast-lite': { ms: 1 } });
  assert.deepEqual([last.model, last.calls], ['fast-lite', ['strong', 'fast-lite']], 'the last resort when every stronger one failed');
  const late = await ask({ strong: { ms: 5000 }, 'fast-lite': { ms: 1 } }, { weakAfter: 50 });
  assert.equal(late.model, 'fast-lite', 'or when they took too long');
});

test('askModels: a model out of its minute quota gets another turn while a different one is stuck', async () => {
  const { askModels } = await import('../worker/models.js');
  const calls = [];
  let asked = 0;
  const r = await virtualTime(() => askModels(['strong', 'fast-lite'], {
    kind: 'low', budget: { call: 90_000, hedge: 8_000, weakAfter: 20_000, until: 100_000, total: 145_000 }, bench: () => {},
    acquire: async (m) => (m === 'fast-lite' && !asked++ ? { ok: false, reason: 'rpm', retryAfter: 15 } : { ok: true, t: 1 }),
    call: async (m, limit) => { calls.push(m); if (m === 'strong') await new Promise((f) => setTimeout(f, limit)); return m === 'strong' ? { status: 0, data: {} } : { status: 200, data: {} }; },
  }));
  assert.deepEqual([r.ok, r.model, calls], [true, 'fast-lite', ['strong', 'fast-lite']]);
  assert.ok(r.took < 40_000, 'not after the stuck model has used up its 90 seconds');
});

test('askModels: a second Lite model does not race the first; it steps in when the first fails or hangs', async () => {
  const { askModels } = await import('../worker/models.js');
  const run = async (reply) => {
    const calls = [], t0 = [];
    const r = await virtualTime(() => { t0.push(Date.now()); return askModels(['strong', 'a-lite', 'b-lite'], {
      kind: 'low', budget: { call: 90_000, hedge: 8_000, weakAfter: 20_000, until: 100_000, total: 145_000 }, bench: () => {},
      acquire: async () => ({ ok: true, t: 1 }),
      call: async (m, limit) => { calls.push(`${m} ${Math.round((Date.now() - t0[0]) / 1000)}`); const [status, ms] = reply[m]; await new Promise((f) => setTimeout(f, Math.min(ms, limit))); return { status, data: {} }; },
    }); });
    return [r.model, ...calls];
  };
  const stuck = [0, 1e9];
  assert.deepEqual(await run({ strong: stuck, 'a-lite': [200, 12_000], 'b-lite': [200, 1_000] }), ['a-lite', 'strong 0', 'a-lite 20']);
  assert.deepEqual(await run({ strong: stuck, 'a-lite': [404, 1_000], 'b-lite': [200, 1_000] }), ['b-lite', 'strong 0', 'a-lite 20', 'b-lite 21']);
  assert.deepEqual(await run({ strong: stuck, 'a-lite': stuck, 'b-lite': [200, 1_000] }), ['b-lite', 'strong 0', 'a-lite 20', 'b-lite 40']);
});

test('modelLimits: a strong model has a small quota of its own, a Lite one a larger one', async () => {
  const { modelLimits } = await import('../worker/models.js');
  const env = { LIMIT_RPM: '5', LIMIT_RPD: '20', LIMIT_LITE_RPM: '14', LIMIT_LITE_RPD: '480' };
  assert.deepEqual(modelLimits('gemini-helium', env), { rpm: '5', rpd: '20' });
  assert.deepEqual(modelLimits('gemini-3.5-flash-lite', env), { rpm: '14', rpd: '480' });
});

test('askModels: translation, with no maths in it, goes to the Lite model first', async () => {
  const r = await ask({ strong: { ms: 60 }, 'fast-lite': { ms: 1 } }, { kind: 'quick' });
  assert.deepEqual([r.model, r.calls], ['fast-lite', ['fast-lite']]);
});

test('askModels: an overloaded strong model (503) is asked again before a Lite one', async () => {
  const r = await ask({ strong: { status: [503, 503, 200] }, 'fast-lite': {} });
  assert.deepEqual([r.model, r.calls], ['strong', ['strong', 'strong', 'strong']]);
  const down = await ask({ strong: { status: 503 }, 'fast-lite': {} });
  assert.deepEqual([down.model, down.calls.length], ['fast-lite', 4]);
});

test('visitors: a class on one Wi-Fi is not one person, and one person cannot take the whole network share', async () => {
  const { admitVisitor } = await import('../worker/limits.js');
  const book = new Map(), now = Date.UTC(2026, 11, 27, 3), cap = { perPerson: 6, perNetwork: 50, perNetworkDay: 100, days: { day: '', n: {} }, dayKey: 'k' };
  const hit = (id, t = now) => admitVisitor(book, { ip: '1.2.3.4', id, now: t, ...cap });
  for (let i = 0; i < 30; i++) assert.ok(hit(`student-${i}`).ok, `student ${i}`);
  for (let i = 0; i < 5; i++) assert.ok(hit('student-0').ok);
  const r = hit('student-0', now + 10_000);
  assert.deepEqual([r.ok, r.reason, r.retryAfter], [false, 'person', 50]);
  for (let i = 0; i < 15; i++) assert.ok(hit(`classmate-${i}`).ok);
  assert.equal(hit('one-more').reason, 'network');
  assert.ok(admitVisitor(book, { ip: '5.6.7.8', id: 'student-0', now, ...cap, dayKey: 'other' }).ok, 'another network is not affected');
  for (let i = 0; i < 50; i++) assert.ok(hit(`afternoon-${i}`, now + 61_000).ok);
  book.clear(); // the Durable Object slept and lost its memory: the stored day count still holds
  const day = hit('fresh-id', now + 200_000);
  assert.deepEqual([day.ok, day.reason], [false, 'day']);
  assert.ok(hit('fresh-id', now + 86_400_000).ok, 'a new day starts again');
});

test('visitors: the day limit counts model calls, so a question that needed three uses three', async () => {
  const { admitVisitor, chargeDay } = await import('../worker/limits.js');
  const days = { day: '', n: {} }, now = Date.UTC(2026, 11, 27, 3);
  const ask = (t = now) => admitVisitor(new Map(), { ip: '1.2.3.4', id: 'student-1', now: t, perPerson: 6, perNetwork: 50, perNetworkDay: 4, days, dayKey: 'k' });
  assert.ok(ask().ok);
  chargeDay(days, 'k', now); chargeDay(days, 'k', now); // two more models were asked for it
  assert.ok(ask().ok);
  assert.equal(ask().reason, 'day');
  chargeDay(days, 'k', now + 86_400_000); // a late call after midnight counts for the new day only
  assert.deepEqual(days.n, { k: 1 });
});

test('visitors: without an id the whole network counts as one person (scripts, old pages)', async () => {
  const { admitVisitor } = await import('../worker/limits.js');
  const book = new Map(), hit = (id) => admitVisitor(book, { ip: '1.2.3.4', id, now: 1e12, perPerson: 2, perNetwork: 50 });
  assert.deepEqual([hit(undefined).ok, hit('<bad id>').ok, hit('').ok], [true, true, false]);
});

test('visitors: IPv6 addresses of one /64 are one network', async () => {
  const { network } = await import('../worker/limits.js');
  assert.equal(network('2001:db8:1:2:aaaa::1'), network('2001:0db8:0001:0002:ffff:1:2:3'));
  assert.equal(network('2001:db8::1'), '2001:db8:0:0');
  assert.ok(network('2001:db8:1:3::1') !== network('2001:db8:1:2::1'));
  assert.equal(network('1.2.3.4'), '1.2.3.4');
});

test('moderator token: signed with the password, expires, cannot be forged', async () => {
  const { signMod, verifyMod, sameText, MOD_TTL } = await import('../worker/forum.js');
  const now = 1_000_000, exp = now + MOD_TTL;
  const tok = await signMod('mat-khau', exp);
  assert.equal(await verifyMod('mat-khau', tok, now), true);
  assert.equal(await verifyMod('mat-khau', tok, exp + 1), false); // expired
  assert.equal(await verifyMod('khac', tok, now), false); // password changed
  assert.equal(await verifyMod('mat-khau', `${exp + 1}.${tok.split('.')[1]}`, now), false); // expiry edited
  assert.equal(await verifyMod('mat-khau', 'rac', now), false);
  assert.equal(await verifyMod('', tok, now), false);
  assert.equal(sameText('abc', 'abc'), true);
  assert.equal(sameText('abc', 'abd'), false);
  assert.equal(sameText('abc', 'abcd'), false);
});

test('mathNotes asks for written formulas and a full reading in words', () => {
  const t = (p) => buildRequest('mathNotes', p).body.contents[0].parts[0].text;
  assert.ok(t({ kind: 'spoken', text: 'p của a hợp b' }).includes('p của a hợp b') && t({ kind: 'spoken', text: 'x' }).includes('"speech"'));
  assert.ok(t({ kind: 'document', text: '$P(A)$' }).includes('MỌI công thức'));
  assert.ok(t({ kind: 'turn', question: 'q', reply: 'r' }).includes('Gia sư đã trả lời bằng lời: r'));
  assert.ok(t({ kind: 'lạ', text: 'y' }).includes('đọc công thức bằng lời'));
});

test('spoken formulas: the model learns letter names, grouping, N(mean, variance) and to complete a partial formula', () => {
  const t = (p) => buildRequest('mathNotes', p).body.contents[0].parts[0].text;
  const s = t({ kind: 'spoken', text: 'ép có phân phối chuẩn pê, pê quy chia nờ suy ra ép trừ pê chia căn pê quy chia nờ có phân phối chuẩn tắc không một' });
  for (const k of ['ép/phờ = F', 'quy/cu = q', 'nờ/en nờ = n', 'PHƯƠNG SAI', 'chuẩn tắc', 'NHÓM ĐÚNG', 'MỘT PHẦN',
    String.raw`$F \sim N\left(p, \frac{pq}{n}\right) \Rightarrow \frac{F-p}{\sqrt{\frac{pq}{n}}} \sim N(0,1)$`]) assert.ok(s.includes(k), k);
  assert.ok(t({ kind: 'turn', question: 'q', reply: 'r' }).includes('NHÓM ĐÚNG'));
  // The formula page reads the formula and nothing else; only the voice page (turn) still says which part was added.
  assert.ok(!s.includes('phần bổ sung') && t({ kind: 'turn', question: 'q', reply: 'r' }).includes('phần bổ sung'));
});

test('a long spoken formula with «suy ra» must come back with both sides', () => {
  const s = buildRequest('mathNotes', { kind: 'spoken', text: 'xốc của trừ z alpha trên 2 …' }).body.contents[0].parts[0].text;
  assert.ok(s.includes('xốc của') && s.includes('CẢ HAI vế') && s.includes(String.raw`P\left\{F - z_{\alpha/2}\sqrt{\frac{pq}{n}} \le p \le F + z_{\alpha/2}\sqrt{\frac{pq}{n}}\right\} = 1-\alpha`));
});

test('the AI is told the 4 Polya steps by their new names', () => {
  const sys = buildRequest('solve', { problem: 'x' }).body.systemInstruction.parts[0].text;
  for (const k of ['Tìm hiểu nội dung đề bài', 'Tìm cách giải', 'Trình bày lời giải', 'Nghiên cứu sâu lời giải', 'lật ngược lại vấn đề']) assert.ok(sys.includes(k), k);
});

test('profile asks for English values in English mode; proseLeaves skips topics and priorities', async () => {
  const { proseLeaves } = await import('../worker/prompts.js');
  assert.ok(buildRequest('profile', { stats: '{}', lang: 'en' }).body.contents[0].parts[0].text.includes('write EVERY text value'));
  const d = { assessment: 'Sinh viên yếu', priorities: ['Phân phối thông dụng'], patterns: [{ title: 'Nhầm', detail: 'Chi tiết' }], mistakes: [{ topic: 'Khác', type: 'Tính toán sai', detail: 'Sai số' }] };
  const leaves = proseLeaves(d);
  assert.deepEqual(leaves.map((l) => l.text), ['Sinh viên yếu', 'Nhầm', 'Chi tiết', 'Sai số']);
  leaves.forEach((l) => l.set(`EN ${l.text}`));
  assert.equal(d.patterns[0].detail, 'EN Chi tiết');
  assert.equal(d.priorities[0], 'Phân phối thông dụng');
  assert.equal(d.mistakes[0].topic, 'Khác');
});

test('critical values given to lesson checks are the exact ones, and only Bài 5–7 get them', async () => {
  const { zUpper, tUpper, chiUpper, fUpper } = await import('../public/js/statlib.js');
  const num = (s) => Number(s.replace(',', '.')), near = (got, want, what) => assert.ok(Math.abs(num(got) - want) < 0.0051, `${what}: ${got} ≠ ${want}`);
  const [z, t05, t025, chi, f] = CRITICAL.split('\n'); let n = 0;
  assert.match(z, /z\(0,05\)=1,65;/); // as the lecturer's slides round it
  near(z.match(/0,025\)=([\d,]+)/)[1], zUpper(0.025), 'z');
  for (const [line, a] of [[t05, 0.05], [t025, 0.025]]) for (const [, k, v] of line.matchAll(/k=(\d+): (\d+,\d+)/g)) { near(v, tUpper(a, +k), `t ${k}`); n++; }
  for (const [, k, ...v] of chi.matchAll(/k=(\d+): (\S+) \| (\S+) \| (\S+) \| (\d+,\d+)/g)) [0.975, 0.95, 0.05, 0.025].forEach((a, i) => { near(v[i], chiUpper(a, +k), `χ² ${k}`); n++; });
  for (const [, a, b, x, y] of f.matchAll(/\((\d+);(\d+)\): (\S+) \| (\d+,\d+)/g)) { near(x, fUpper(0.05, +a, +b), `F ${a};${b}`); near(y, fUpper(0.025, +a, +b), `F ${a};${b}`); n += 2; }
  assert.equal(n, 64);
  const has = (topic) => buildRequest('practice', { kind: 'mcq', topic, scope: ['x'] }).body.contents.at(-1).parts.map((p) => p.text || '').join('').includes(CRITICAL);
  assert.ok(has('Bài 5: Ước lượng khoảng') && has('Bài 7: So sánh 2 tham số') && !has('Bài 3: Một số phân phối thông dụng'));
});

test('a lesson check covers the sections of its lesson, capped in length', () => {
  const text = (x) => buildRequest('practice', { kind: 'mcq', topic: 'Bài 7: So sánh 2 tham số', ...x }).body.contents.at(-1).parts.map((p) => p.text || '').join('');
  assert.ok(text({ scope: ['1. So sánh 2 tỉ lệ'] }).includes('BÀI KIỂM TRA') && text({ scope: ['1. So sánh 2 tỉ lệ'] }).includes('- 1. So sánh 2 tỉ lệ'));
  assert.ok(!text({}).includes('BÀI KIỂM TRA'));
  // No hints are shown in a check: asking for them only makes the student wait. The method must not be named.
  const check = text({ scope: ['1. So sánh 2 tỉ lệ'] });
  assert.ok(!check.includes('"understand"') && text({}).includes('"understand"'));
  assert.ok(check.includes('TỰ NHẬN RA PHƯƠNG PHÁP') && check.includes('KHÔNG cho giá trị tra bảng') && check.includes('KIỂM TRA ĐÁP ÁN'));
  assert.ok(text({ scope: Array(99).fill('x'.repeat(500)) }).length - check.length < 1500);
});

test('practice can target the mistakes a student made (spaced review), capped in length', () => {
  const text = (p) => JSON.stringify(buildRequest('practice', { kind: 'mcq', topic: 'Kiểm định giả thuyết', ...p }));
  assert.ok(text({ focus: ['Nhầm miền bác bỏ một phía', 'Quên chia căn n'] }).includes('Nhầm miền bác bỏ một phía'));
  assert.ok(!text({}).includes('Tập trung vào'));
  assert.ok(text({ focus: ['x'.repeat(5000)] }).length - text({}).length < 2000);
});

test('mathNotes for a spoken formula or a file shows and reads only the full formulas, nothing else', () => {
  // The instructions only: the course map is reference material («mức ý nghĩa α»).
  const text = (kind) => JSON.stringify(buildRequest('mathNotes', { kind, text: 'P A hợp B' })).replace(/KIẾN THỨC MÔN HỌC.*?(?=Trong \\"speech\\")/, '');
  for (const kind of ['spoken', 'document']) {
    assert.ok(text(kind).includes('KHÔNG nói thêm'), kind);
    assert.ok(!/ý nghĩa|phần bổ sung|kèm tên công thức|\*\*tên\*\*/.test(text(kind)), kind);
  }
  assert.ok(text('turn').includes('CASIO')); // the voice page (turn) keeps its calculator steps
});

test('quick tasks and similar problems ask for low thinking; grading, solutions and new exercise sets keep the default', async () => {
  const think = (task, p) => buildRequest(task, p).think;
  const files = [{ mimeType: 'image/png', data: 'AAAA' }];
  assert.equal(think('strategy', { problem: 'Tung 2 đồng xu.' }), 'low');
  assert.equal(think('ocr', { files }), 'low');
  assert.equal(think('translate', { items: ['a'], to: 'en' }), 'quick'); // the only task without maths
  assert.equal(think('mathNotes', { kind: 'spoken', text: 'đọc công thức Bernoulli' }), 'low'); // transcribing a formula
  assert.equal(think('similar', { kind: 'essay', question: 'Tính P(A).' }), 'low');
  assert.equal(think('similar', { kind: 'mcq', question: 'Tính P(A).', options: ['1', '2', '3', '4'] }), 'low');
  assert.equal(think('practice', { kind: 'essay', topic: 'Xác suất', level: 'Trung bình' }), undefined);
  assert.equal(think('practice', { kind: 'mcq', topic: 'Xác suất', level: 'Trung bình' }), undefined);
  assert.equal(think('practice', { kind: 'mcq', topic: 'Bài 1: Xác suất', scope: ['Bayes'] }), 'low');
  assert.equal(think('quiz', { level: 'Trung bình' }), undefined);
  assert.equal(think('grade', { problem: 'Tung 2 đồng xu.', answer: '1/4' }), undefined);
  assert.equal(think('solve', { problem: 'Tung 2 đồng xu.' }), undefined);
  assert.equal(buildRequest('strategy', { problem: 'x' }).body.generationConfig.thinkingConfig, undefined); // set per model
});

test('thinkingFor speaks each model family\'s own setting', async () => {
  const { thinkingFor } = await import('../worker/models.js');
  assert.deepEqual(thinkingFor('gemini-3.8-flash', 'low'), { thinkingLevel: 'low' });
  assert.deepEqual(thinkingFor('gemini-3.5-flash-lite', 'quick'), { thinkingLevel: 'low' });
  // A Lite model that hardly thinks gets sums wrong: with maths in the task it always thinks hard.
  for (const kind of ['low', undefined]) {
    assert.deepEqual(thinkingFor('gemini-3.5-flash-lite', kind), { thinkingLevel: 'high' });
    assert.deepEqual(thinkingFor('gemini-2.5-flash-lite', kind), { thinkingBudget: 8192 });
  }
  assert.equal(thinkingFor('gemini-2.5-flash', 'low'), null); // decides by itself how much to think
  assert.equal(thinkingFor('gemini-3.8-flash', undefined), null);
});

test('mathNotes for a spoken formula follows the by-name rule: the whole chain, one line each', () => {
  const s = buildRequest('mathNotes', { kind: 'spoken', text: 'đọc công thức sai số chuẩn của tỉ lệ mẫu' }).body.contents[0].parts[0].text;
  assert.ok(s.includes('GỌI TÊN') && s.includes('KHÔNG dài dòng'));
  assert.ok(s.includes('Muốn sử dụng bảng phân phối chuẩn, ta chuẩn hoá:') && s.includes('$\\displaystyle')); // lead-in and formula on one line
  assert.ok(!buildRequest('mathNotes', { kind: 'document', text: 'x' }).body.contents[0].parts[0].text.includes('GỌI TÊN'));
});

test('extractJson unwraps a reply the model wrapped in a one-item array', () => {
  assert.deepEqual(extractJson('[{"name": "x", "a": 1}]'), { name: 'x', a: 1 });
  assert.deepEqual(extractJson('[1, 2]'), [1, 2]); // a real list stays a list
});

test('every generated multiple-choice set must pick the option its own solution computes', () => {
  const text = (task, p) => buildRequest(task, p).body.contents[0].parts[0].text;
  for (const [task, p] of [['quiz', {}], ['practice', { kind: 'mcq', topic: 'x' }], ['similar', { kind: 'mcq', question: 'x', options: ['1', '2', '3', '4'] }], ['lesson', { name: 'x', topic: 'x' }]]) {
    assert.ok(text(task, p).includes('KHỚP với kết quả của lời giải'), task);
  }
  assert.ok(!text('practice', { kind: 'essay', topic: 'x' }).includes('KHỚP với kết quả của lời giải')); // essays have no options
});

test('a lesson checks its formulas against the course, without the whole course map', () => {
  const s = buildRequest('lesson', { name: 'phân phối chuẩn', topic: 'x' }).body.contents[0].parts[0].text;
  assert.ok(s.includes('Đối chiếu MỌI công thức') && s.includes('\\varphi(x)=\\frac{1}{\\sqrt{2\\pi}}'));
  assert.ok(!s.includes('## Bài 3')); // the 10 KB map made a lesson run past 2 minutes and Gemini timed out
  assert.ok(s.includes('hàm Laplace') && s.includes('0{,}3413')); // a live lesson used Φ(1) = 0,8413 (the CDF), not the course's Laplace Φ
});

test('reflect comments on the student\'s own answer to the opening question', () => {
  const s = buildRequest('reflect', { situation: 's', question: 'q', answer: 'Em nghĩ 0,2 + 0,5 = 0,7', insight: 'i' }).body.contents[0].parts[0].text;
  assert.ok(s.includes('Em nghĩ 0,2 + 0,5 = 0,7') && s.includes('chỉ ra CỤ THỂ'));
  assert.throws(() => buildRequest('reflect', { question: 'q', answer: '' }));
});

test('grading says plainly when the final answer is wrong and caps the score', () => {
  const s = buildRequest('grade', { problem: 'P(tổng = 7)?', answer: 'P = 7/36' }).body.contents[0].parts[0].text;
  assert.ok(s.includes('Đáp số cuối chưa đúng') && s.includes('tối đa 6/10'));
  assert.ok(s.includes('KHÔNG nêu đáp số đúng')); // the student still finds the answer: the tutor does not give it away
});

test('time budgets: a stuck model never holds a question, and all ends before the browser gives up', async () => {
  const { budgetFor } = await import('../worker/models.js');
  const { AI_TIMEOUT_MS } = await import('../public/js/api.js');
  const quick = budgetFor('quick'), light = budgetFor('low'), heavy = budgetFor(undefined);
  assert.ok(light.hedge <= 15_000, 'a stuck model does not hold a small task for half a minute');
  assert.ok(heavy.call >= 120_000, 'a whole lesson or game set has time to finish');
  assert.ok(light.weakAfter > 2 * light.hedge && heavy.weakAfter > 2 * heavy.hedge, 'the stronger models get a head start on the Lite one');
  for (const b of [quick, light, heavy]) assert.ok(b.total + 5_000 <= AI_TIMEOUT_MS && b.until < b.total && b.weakAfter < b.until);
  for (const task of ['reflect', 'explain']) assert.equal(buildRequest(task, { answer: 'a', question: 'q', options: [] }).think, 'low', task);
});

test('the model mean interval uses s, not σ, when σ² is unknown and n ≥ 30', () => {
  for (const lang of ['vi', 'en']) {
    const s = FORMULA_BY_NAME[lang];
    assert.ok(!/n \\ge 30\$ (hoặc|or)/.test(s), lang); // «n ≥ 30 or σ² known» with σ in the formula is wrong
    assert.ok(s.includes('z_{\\alpha/2}\\frac{s}{\\sqrt{n}}'), lang);
  }
});

test('mathNotes for a spoken formula writes exactly what the tutor read back, when given', () => {
  const s = buildRequest('mathNotes', { kind: 'spoken', text: 'khoảng tin cậy trung bình', reply: 'Khoảng tin cậy là x ngang trừ z an pha trên hai' }).body.contents[0].parts[0].text;
  assert.ok(s.includes('Khoảng tin cậy là x ngang trừ z an pha trên hai') && s.includes('ĐÚNG và ĐỦ'));
  assert.ok(!buildRequest('mathNotes', { kind: 'spoken', text: 'x' }).body.contents[0].parts[0].text.includes('Gia sư đã đọc'));
});

test('mathNotes carries the course map as its reference', () => {
  for (const kind of ['spoken', 'turn', 'document']) {
    const s = buildRequest('mathNotes', { kind, text: 'x', question: 'x', reply: 'x' }).body.contents[0].parts[0].text;
    assert.ok(s.includes('KIẾN THỨC MÔN HỌC') && s.includes('Khoảng ước lượng của tỉ lệ'), kind);
  }
});

test('mathNotes for a spoken formula also returns the question with recognition errors fixed', () => {
  const s = buildRequest('mathNotes', { kind: 'spoken', text: 'hãy đọc công thức khoản ước lượng của chung bình' }).body.contents[0].parts[0].text;
  assert.ok(s.includes('"question"') && s.includes('sửa lỗi nhận dạng'));
  assert.ok(!buildRequest('mathNotes', { kind: 'document', text: 'x' }).body.contents[0].parts[0].text.includes('"question"'));
});

test('the same formula question gets the same written answer: mathNotes runs at temperature 0', () => {
  assert.equal(buildRequest('mathNotes', { kind: 'spoken', text: 'x' }).body.generationConfig.temperature, 0);
});

test('story (bản /v2/, chế độ Ngôn ngữ) retells a highlighted passage as a story, with quick thinking', () => {
  const r = buildRequest('story', { text: 'Khoảng tin cậy 95% của trung bình', page: 'Học lí thuyết' });
  const s = r.body.contents[0].parts[0].text;
  assert.match(s, /Khoảng tin cậy 95% của trung bình/);
  assert.match(s, /KỂ CHUYỆN/);
  assert.match(s, /"answer"/);
  assert.equal(r.think, 'low');
  assert.throws(() => buildRequest('story', { text: '   ' }));
});

test('profile (bản /v2/) compares the intelligences used and asks which suits the student best', () => {
  const s = buildRequest('profile', { stats: '{"theoTriTue":[]}', modes: 'logic: Logic – Toán học', current: 'logic' }).body.contents[0].parts[0].text;
  assert.match(s, /loại trí tuệ/);
  assert.match(s, /"fit"/);
  assert.match(s, /logic: Logic – Toán học/);
  assert.doesNotMatch(buildRequest('profile', { stats: '{}' }).body.contents[0].parts[0].text, /"fit"/, 'the main site keeps the old answer');
});
