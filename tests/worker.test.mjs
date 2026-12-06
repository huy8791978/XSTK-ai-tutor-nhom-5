import { test } from 'node:test';
import assert from 'node:assert/strict';
import { admit, settle, estimateTokens, pacificDay } from '../worker/limits.js';
import { buildRequest, extractJson } from '../worker/prompts.js';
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

test('model fallback: strongest first, benched models skipped, all-benched still tries', async () => {
  const { modelList, benchFor, usable, AI_MODELS } = await import('../worker/models.js');
  const list = modelList(undefined, AI_MODELS);
  assert.equal(list[0], 'gemini-3.8-flash');
  assert.deepEqual(modelList(' a , b ,,c', 'x'), ['a', 'b', 'c']);
  assert.equal(benchFor(429), 60_000);
  assert.equal(benchFor(404), 600_000);
  assert.equal(benchFor(503), 0);
  assert.equal(benchFor(400), 0);
  const benched = new Map([['a', 2000], ['b', 500]]);
  assert.deepEqual(usable(['a', 'b', 'c'], benched, 1000), ['b', 'c']);
  assert.deepEqual(usable(['a'], benched, 1000), ['a']);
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
  assert.equal(think('translate', { items: ['a'], to: 'en' }), 'low');
  assert.equal(think('mathNotes', { kind: 'spoken', text: 'đọc công thức Bernoulli' }), 'low'); // transcribing a formula
  assert.equal(think('similar', { kind: 'essay', question: 'Tính P(A).' }), 'low');
  assert.equal(think('similar', { kind: 'mcq', question: 'Tính P(A).', options: ['1', '2', '3', '4'] }), 'low');
  assert.equal(think('practice', { kind: 'essay', topic: 'Xác suất', level: 'Trung bình' }), undefined);
  assert.equal(think('practice', { kind: 'mcq', topic: 'Xác suất', level: 'Trung bình' }), undefined);
  assert.equal(think('quiz', { level: 'Trung bình' }), undefined);
  assert.equal(think('grade', { problem: 'Tung 2 đồng xu.', answer: '1/4' }), undefined);
  assert.equal(think('solve', { problem: 'Tung 2 đồng xu.' }), undefined);
  assert.equal(buildRequest('strategy', { problem: 'x' }).body.generationConfig.thinkingConfig, undefined); // set per model
});

test('thinkingFor speaks each model family\'s own setting', async () => {
  const { thinkingFor } = await import('../worker/models.js');
  assert.deepEqual(thinkingFor('gemini-3.8-flash', 'low'), { thinkingLevel: 'low' });
  assert.deepEqual(thinkingFor('gemini-3.5-flash-lite', 'low'), { thinkingLevel: 'low' });
  assert.deepEqual(thinkingFor('gemini-2.5-flash', 'low'), { thinkingBudget: 1024 });
  assert.equal(thinkingFor('gemini-2.5-flash-lite', 'low'), null); // thinks only when asked: a budget would slow it down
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

test('light tasks cut a slow model early and fall back; heavy tasks get the long budget', async () => {
  const { budgetFor } = await import('../worker/models.js');
  const { AI_TIMEOUT_MS } = await import('../public/js/api.js');
  const light = budgetFor('low'), heavy = budgetFor(undefined);
  assert.ok(light.call <= 60_000 && light.until >= light.call, 'a 2-minute stall on a small task moves to the next model');
  assert.ok(heavy.call >= 120_000, 'a whole lesson or game set has time to finish');
  for (const b of [light, heavy]) assert.ok(b.until + b.call + 5_000 <= AI_TIMEOUT_MS);
  for (const task of ['reflect', 'explain']) assert.equal(buildRequest(task, { answer: 'a', question: 'q', options: [] }).think, 'low', task);
});

test('the Worker gives up on Gemini before the browser gives up on the Worker', async () => {
  const { CALL_TIMEOUT_MS, TRY_UNTIL_MS } = await import('../worker/models.js');
  const { AI_TIMEOUT_MS } = await import('../public/js/api.js');
  assert.ok(CALL_TIMEOUT_MS >= 45_000, 'a long exercise set still has time to finish');
  assert.ok(TRY_UNTIL_MS + CALL_TIMEOUT_MS + 5_000 <= AI_TIMEOUT_MS, 'the last model tried still answers in time');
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
