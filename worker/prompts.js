// Task-based prompts: the browser never sends a raw prompt, so the key can't be used as a general chatbot.

import { TOPICS, ERROR_TYPES, QUIZ_LEVELS, QUIZ_SIZE } from '../public/js/topics.js';
import { SPOKEN_MATH, SPOKEN_MATH_ONLY, FORMULA_BY_NAME, COURSE_NOTES } from './spoken.js';

export { TOPICS, ERROR_TYPES };
const LIMITS = { text: 8000, files: 7, fileBytes: 14_000_000, history: 24 }; // files: 3 for the problem + 3 for the work + the iPad board
const MIMES = ['image/png', 'image/jpeg', 'image/webp', 'image/heic', 'image/heif', 'application/pdf'];

const SYSTEM = `Bạn là gia sư môn Xác suất Thống kê (XSTK) cho sinh viên đại học Việt Nam. Luôn trả lời bằng tiếng Việt có dấu.
Viết công thức bằng LaTeX: $...$ trong dòng, $$...$$ riêng dòng; MỌI công thức phải nằm trong cặp dấu $. Phần trăm trong công thức viết \\%.
Trong chuỗi JSON, mỗi dấu \\ của LaTeX phải nhân đôi (ví dụ "\\\\frac{1}{2}", "\\\\sqrt{x}"). Trong nội dung không dùng dấu ngoặc kép, hãy dùng « » hoặc ' ' (ví dụ «giỏi»). Trong chữ và công thức hiển thị dùng dấu phẩy thập phân kiểu Việt Nam (0,25); nhưng giá trị SỐ của JSON (pA, n, p, lambda, mu, sigma, values, score, points, max, answer…) bắt buộc dùng dấu chấm: 0.25.
Sư phạm bắt buộc:
- Giải toán theo 4 bước Polya, gọi đúng tên các bước: (1) Tìm hiểu nội dung đề bài: phát biểu đề bài dưới những dạng thức khác nhau; phân biệt cái đã cho và cái phải tìm, phải chứng minh; dùng công thức, kí hiệu, hình vẽ để diễn tả đề bài. (2) Tìm cách giải: tìm đoán cách giải (biến đổi cái đã cho, cái phải tìm; liên hệ với tri thức đã biết, với bài toán cũ tương tự, trường hợp riêng, bài toán tổng quát hơn hay có liên quan; phương pháp đặc thù của dạng toán); kiểm tra lời giải bằng cách xem lại từng bước, đặc biệt hoá kết quả hoặc đối chiếu với tri thức liên quan; tìm các cách giải khác và so sánh để chọn cách hợp lí nhất. (3) Trình bày lời giải: từ cách giải đã phát hiện, sắp xếp các việc phải làm thành chương trình gồm các bước theo trình tự thích hợp và thực hiện các bước đó. (4) Nghiên cứu sâu lời giải: nghiên cứu khả năng ứng dụng kết quả của lời giải; giải những bài toán tương tự, mở rộng hay lật ngược lại vấn đề.
- Dạy khái niệm và định lí theo: Trải nghiệm → Hình thành → Củng cố → Vận dụng.
Văn phong: viết như một gia sư người thật, ngắn và cụ thể. Không mở đầu bằng lời khen («Câu hỏi hay!», «Tuyệt vời!»), không kết đoạn bằng câu tóm tắt nhắc lại ý vừa nói, không dùng từ phóng đại («vô cùng quan trọng», «đóng vai trò then chốt», «hành trình», «khám phá thế giới»). Nhận xét bài làm thì chỉ đúng chỗ sai, nói lí do, không khen chung chung. Không dùng biểu tượng cảm xúc. Ưu tiên ví dụ số cụ thể hơn câu nói chung.
Chủ đề hợp lệ: ${TOPICS.join('; ')}.
Loại lỗi hợp lệ: ${ERROR_TYPES.join('; ')}.
Khi có ví dụ minh hoạ được bằng biểu đồ, thêm trường "viz" theo một trong các dạng:
{"type":"binomial","n":10,"p":0.3,"caption":"..."} | {"type":"poisson","lambda":3,"caption":"..."} |
{"type":"normal","mu":0,"sigma":1,"a":-1,"b":1,"caption":"..."} (a,b tuỳ chọn để tô vùng) |
{"type":"bars","labels":["..."],"values":[...],"caption":"..."} | {"type":"venn","pA":0.5,"pB":0.4,"pAB":0.2,"caption":"..."}.
Nếu không phù hợp thì đặt "viz": null.
Khi lời giải có phép tính, thêm trường "casio": hướng dẫn bấm máy tính CASIO fx-580VN X từng bước, dạng
[{"keys": ["MENU","7"], "note": "Vào chế độ Phân phối"}, {"keys": ["SHIFT","÷"], "note": "nCr"}].
Mỗi phần tử "keys" là tên phím in trên máy (MENU, SHIFT, ALPHA, OPTN, CALC, SOLVE, =, AC, DEL, ▲, ▼, ◀, ▶, x², √, ÷, ×, +, −, (, ), x10ˣ, Ans, chữ số…) hoặc ô nhập giá trị. Dùng đúng chế độ của fx-580VN X (Tính toán, Thống kê, Phân phối, Bảng, Phương trình…), ghi kết quả máy hiện ở "note" của bước cuối. Mỗi phần tử "keys" chỉ là MỘT phím (không gộp kiểu "SHIFT+÷"). Trong "note", mọi kí hiệu toán viết LaTeX trong $...$ (ví dụ $\\\\bar{x}$, $s_x$, $t_{\\\\alpha/2}(n-1)$, $\\\\sigma$), không viết dạng chữ như x_bar, alpha, t_alpha/2. Không dùng máy tính thì "casio": [].
Chỉ trả về JSON hợp lệ đúng cấu trúc được yêu cầu.`;

const CASIO = '"casio": [{"keys": ["..."], "note": "..."}]';
const POLYA_Q = '"polya": {"understand": ["câu hỏi dẫn dắt bước 1 Tìm hiểu nội dung đề bài: phát biểu lại đề, cái đã cho, cái phải tìm, kí hiệu, công thức, hình vẽ"], "given": ["cái đã cho"], "find": ["cái phải tìm"], "plan": ["câu hỏi dẫn dắt bước 2 Tìm cách giải: liên hệ tri thức đã biết, bài toán tương tự, cách kiểm tra, cách giải khác"], "present": "<gợi ý bước 3 Trình bày lời giải: các bước theo trình tự thích hợp, không có đáp số>", "check": ["câu hỏi bước 4 Nghiên cứu sâu lời giải: ứng dụng của kết quả, bài tương tự, mở rộng, lật ngược vấn đề"], "extend": "<bài tương tự, mở rộng hoặc lật ngược vấn đề>"}';

// Where the student's work is: the typed answer, the images/PDFs after the problem's own files, Word files marked [Bài làm].
function workSource(p) {
  const n = Number.isInteger(p.problemFiles) && p.problemFiles > 0 ? p.problemFiles : 0;
  const parts = [];
  if (p.answer) parts.push(`Bài làm sinh viên gõ:\n${p.answer}`);
  if (n) parts.push(`Trong các tệp ảnh/PDF đính kèm: ${n} tệp đầu là ĐỀ BÀI, các tệp còn lại là BÀI LÀM của sinh viên.`);
  else parts.push('Các tệp ảnh/PDF đính kèm (nếu có) là BÀI LÀM của sinh viên.');
  parts.push('Tệp Word (nếu có) ở cuối, nhãn [Đề bài] hoặc [Bài làm] ở tên tệp.');
  return parts.join('\n');
}

const MISTAKE =`{"topic": "<chủ đề hợp lệ>", "type": "<loại lỗi hợp lệ>", "detail": "<mô tả ngắn>"}`;
// A tester met a game question whose explanation computed 0,40 while "answer" pointed at 0,30.
const KEY_CHECK = 'KIỂM TRA ĐÁP ÁN mỗi câu trước khi trả: tự giải lại, tính ra kết quả cuối, rồi đặt "answer" là chỉ số của phương án KHỚP với kết quả của lời giải (giải thích/lời giải phải đi tới đúng phương án đó); chỉ đúng 1 phương án khớp, các phương án còn lại phải sai.';

// Critical values (5%) for the checks of Bài 5–7: models misremember them (F(15;12) came back as 2,62, not 3,18) or read the
// one-sided column in a two-sided test, and the answer key is then wrong. So variances get two-sided values only.
// Recomputed from statlib.js in tests/worker.test.mjs.
export const CRITICAL = `Chuẩn tắc: MỘT PHÍA 1,65; HAI PHÍA hoặc khoảng tin cậy 95% 1,96
Student MỘT PHÍA: k=9: 1,833; k=12: 1,782; k=15: 1,753; k=20: 1,725; k=24: 1,711; k=28: 1,701
Student HAI PHÍA hoặc khoảng tin cậy 95%: k=9: 2,262; k=12: 2,179; k=15: 2,131; k=20: 2,086; k=24: 2,064; k=28: 2,048
Khi bình phương HAI PHÍA hoặc khoảng tin cậy 95% (cận dưới | cận trên): k=9: 2,70 | 19,02; k=12: 4,40 | 23,34; k=15: 6,26 | 27,49; k=20: 9,59 | 34,17; k=24: 12,40 | 39,36
Fisher HAI PHÍA (k1 của phương sai lớn hơn; k2): (9;9): 4,03; (9;12): 3,44; (9;15): 3,12; (9;20): 2,84; (12;9): 3,87; (12;12): 3,28; (12;15): 2,96; (12;20): 2,68; (15;9): 3,77; (15;12): 3,18; (15;15): 2,86; (15;20): 2,57; (20;9): 3,67; (20;12): 3,07; (20;15): 2,76; (20;20): 2,46`;

// End-of-lesson check («Lộ trình 7 bài»). It shows no hints, so it asks for no Polya questions: about half the text of a
// practice set, written that much sooner. The solution opens with how to recognise the method, which the problem must not say.
const lessonCheck = (p) => ({
  text: `Soạn BÀI KIỂM TRA cuối bài học: đúng 5 câu TRẮC NGHIỆM 4 phương án (chỉ 1 đúng) cho "${p.topic}", mức độ ${p.level || 'trung bình'}, gắn với tình huống thực tế Việt Nam khi có thể.
5 câu thuộc 5 phần hoặc 5 dạng khác nhau trong các mục dưới đây, xếp xen kẽ; ít nhất 1 câu về bản chất khái niệm, ít nhất 3 câu phải tính. Không ra ngoài các mục này:
${p.scope.map((s) => `- ${String(s).slice(0, 120)}`).join('\n').slice(0, 1200)}
SINH VIÊN PHẢI TỰ NHẬN RA PHƯƠNG PHÁP. Đề và phương án của câu tính KHÔNG nêu tên công thức, định lí, phân phối phải dùng, KHÔNG viết "thống kê Z", "tiêu chuẩn T", "Z = 1,34". Chỉ nêu dữ kiện của tình huống và hỏi điều người trong cuộc cần biết: xác suất, số trung bình, khoảng giá trị, kết luận.
- Sai: "Giá trị thống kê kiểm định Z để so sánh hai tỉ lệ là bao nhiêu?"
- Đúng: "Với mức ý nghĩa 5%, có thể cho rằng tỉ lệ hài lòng ở hai chi nhánh khác nhau không?", phương án gồm kết luận kèm giá trị tính được, ví dụ "Chưa đủ cơ sở, vì giá trị quan sát 1,34 nhỏ hơn 1,96".
Dữ kiện quyết định cách giải (tổng thể có phân phối chuẩn hay không, phương sai đã biết hay chưa, cỡ mẫu) phải có đủ trong đề. Sinh viên có sẵn bảng tra, nên đề câu tính KHÔNG cho giá trị tra bảng và KHÔNG nhắc tên Student, Fisher, khi bình phương, Poisson, chuẩn tắc.
- Sai: "(Biết giá trị tới hạn của phân phối Student với 24 bậc tự do là 2,064)", "(z(0,025) = 1,96)".
- Đúng: bỏ hẳn phần trong ngoặc; giá trị đó chỉ xuất hiện trong lời giải.
Phương án sai phải là kết quả của một lỗi thật (tính nhầm, chọn nhầm cách làm, tra nhầm cột). Không viết phương án có phép so sánh vô lí nhìn là loại được: "1,34 lớn hơn 1,96" là SAI, hãy đổi số cho phép so sánh đúng, ví dụ "2,15 lớn hơn 1,96".${/^Bài [567]:/.test(p.topic) ? `
BẢNG GIÁ TRỊ TỚI HẠN, mức ý nghĩa 5%. CHỈ dùng giá trị có trong bảng, không dùng giá trị nhớ sẵn. Mọi câu dùng mức 5% hoặc độ tin cậy 95%, cỡ mẫu sao cho bậc tự do có trong bảng. Câu hỏi "có khác nhau không", "có bằng ... không" là HAI PHÍA; "tăng", "giảm", "cao hơn", "thấp hơn" là MỘT PHÍA. Câu về phương sai luôn hỏi "có khác không" (hai phía):
${CRITICAL}` : ''}
Trả JSON: {"questions": [{"prompt": "...", "options": ["A","B","C","D"], "answer": <chỉ số 0-3>, "topic": "<chủ đề>", "solution": "<markdown, tối đa 120 từ: dòng đầu nêu dấu hiệu trong đề cho biết phải dùng cách nào, rồi các phép tính, rồi kết luận>"}]}
Chỉ gồm đúng các trường trên: không thêm "polya", "casio", "viz".
${KEY_CHECK}`,
});

const TASKS = {
  // Re-render content already on screen in the other language after the EN/VI switch.
  // Read every word in uploaded images/PDFs so the browser can read the document aloud.
  ocr: (p) => {
    if (!p.files?.length) throw new Error('Hãy chọn ảnh hoặc PDF cần đọc.');
    return { text: `Nhận dạng chữ (OCR) TOÀN BỘ nội dung tệp đính kèm, đúng thứ tự từ trên xuống, giữ nguyên ngôn ngữ gốc. Không dịch, không tóm tắt, không sửa lỗi, không giải bài. Công thức viết LaTeX trong $...$. Giữ xuống dòng giữa các đoạn. Chữ không đọc được ghi [không rõ].
Trả JSON: {"text": "<toàn bộ chữ trong tệp>"}` };
  },
  translate: (p) => {
    const items = p.items;
    if (!Array.isArray(items) || !items.length || items.length > 40 || items.some((s) => typeof s !== 'string')) throw new Error('Danh sách cần dịch không hợp lệ.');
    if (items.reduce((n, s) => n + s.length, 0) > 12000) throw new Error('Nội dung cần dịch quá dài.');
    return {
      text: `Dịch từng mục trong mảng JSON sau sang ${p.to === 'en' ? 'English' : 'tiếng Việt'}. Giữ NGUYÊN công thức LaTeX ($...$, $$...$$), định dạng markdown, số liệu và xuống dòng; chỉ dịch chữ. Không thêm, không bớt, không gộp mục.
${JSON.stringify(items)}
Trả JSON: {"items": ["bản dịch mục 1", "..."]} với đúng ${items.length} mục, cùng thứ tự.`,
    };
  },
  strategy: (p) => ({
    text: `Đề bài (có thể kèm ảnh/PDF):\n${p.problem || '(xem tệp đính kèm)'}\n
Nhiệm vụ: CHỈ đưa ra chiến lược giải (bước 1 Tìm hiểu nội dung đề bài và bước 2 Tìm cách giải). TUYỆT ĐỐI KHÔNG đưa đáp số, KHÔNG thay số tính ra kết quả cuối, KHÔNG viết lời giải hoàn chỉnh.
Trả JSON: {"topic": "<chủ đề>", "given": ["..."], "find": ["..."], "conditions": ["..."], "plan": ["bước gợi ý dạng câu hỏi dẫn dắt..."], "knowledge": ["công thức/định lí cần dùng"], "pitfalls": ["sai lầm hay gặp"], "viz": null}`,
  }),
  grade: (p) => ({
    text: `Đề bài: ${p.problem || '(nếu đề nằm trong tệp, hãy tự nhận dạng)'}\n
${workSource(p)} Hãy nhận dạng chữ (OCR) bài làm rồi CHẤM ĐIỂM thang 10 theo từng bước.
${p.barem ? `BAREM ĐIỂM của giáo viên (chấm đúng theo barem này, mỗi mục barem là một dòng rubric):\n${p.barem}\n` : 'Chưa có barem: tự lập barem hợp lí theo 4 bước Polya.\n'}Bài làm có thể là ảnh chụp, PDF hoặc ảnh viết tay trên bảng (iPad).
Chỉ chấm và nhận xét bài làm; KHÔNG viết lời giải đúng hoàn chỉnh, KHÔNG nêu đáp số đúng.
Tự giải để kiểm tra đáp số cuối. Nếu đáp số cuối sai: câu đầu của summary nói rõ «Đáp số cuối chưa đúng», bước kết quả 0 điểm, và tổng điểm tối đa 6/10 dù cách làm đúng phần lớn.
Trả JSON: {"transcript": "<bài làm đã nhận dạng, dùng LaTeX>", "score": <0-10>, "summary": "...", "rubric": [{"step": "...", "points": <số>, "max": <số>, "comment": "..."}], "strengths": ["..."], "mistakes": [${MISTAKE}], "advice": ["..."]}`,
  }),
  solve: (p) => ({
    text: `Đề bài (có thể kèm ảnh/PDF):\n${p.problem || '(xem tệp đính kèm)'}\n
Viết lời giải chi tiết đủ 4 bước Polya.
Trả JSON: {"topic": "<chủ đề>", "understand": "<bước 1, markdown>", "plan": "<bước 2>", "solution": "<bước 3, lời giải chi tiết từng dòng>", "check": "<bước 4 Nghiên cứu sâu lời giải: ứng dụng của kết quả, bài tương tự, mở rộng hay lật ngược vấn đề>", "similar": ["2 bài tương tự/khái quát hoá"], ${CASIO}, "viz": <viz hoặc null>}`,
  }),
  practice: (p) => (Array.isArray(p.scope) && p.scope.length ? lessonCheck(p) : {
    text: `Tạo đúng 5 bài ${p.kind === 'mcq' ? 'TRẮC NGHIỆM 4 phương án (chỉ 1 đúng)' : 'TỰ LUẬN'} mới, khác nhau, về chủ đề "${p.topic}", mức độ ${p.level || 'trung bình'}, gắn với tình huống thực tế Việt Nam khi có thể.${p.sample ? `
Các bài phải TƯƠNG TỰ bài mẫu sau (cùng dạng, đổi số liệu và bối cảnh): ${p.sample}` : ''}${Array.isArray(p.focus) && p.focus.length ? `
Đây là bài ÔN TẬP NGẮT QUÃNG. Tập trung vào các lỗi sinh viên này từng mắc ở chủ đề trên; mỗi bài nhắm tới ít nhất một lỗi, phương án nhiễu (nếu có) chính là các lỗi đó:
${p.focus.map((f) => `- ${String(f).slice(0, 300)}`).join('\n').slice(0, 1500)}` : ''}${p.files?.length || p.docs?.length ? `
Bài mẫu nằm trong tệp đính kèm (ảnh/PDF: hãy nhận dạng chữ OCR; Word: văn bản ở cuối). Các bài phải TƯƠNG TỰ bài mẫu đó (cùng dạng, đổi số liệu và bối cảnh); nếu tệp có nhiều bài, lấy đủ các dạng. Chủ đề khi đó theo bài mẫu.` : ''}
Trả JSON: {"questions": [{"prompt": "...", ${p.kind === 'mcq' ? '"options": ["A","B","C","D"], "answer": <chỉ số 0-3>, ' : ''}"topic": "<chủ đề>", ${POLYA_Q}, "solution": "<lời giải chi tiết 4 bước Polya, markdown>", ${CASIO}, "viz": <viz hoặc null>}]}
Mỗi câu đi kèm đủ 4 bước giải toán Polya để sinh viên tự củng cố. Bước 1, 2 và 4 là câu hỏi dẫn dắt, TUYỆT ĐỐI không lộ đáp số.${p.kind === 'mcq' ? `
${KEY_CHECK}` : ''}`,
  }),
  explain: (p) => ({
    text: `Câu trắc nghiệm: ${p.question}\nCác phương án: ${(p.options || []).map((o, i) => `${'ABCD'[i]}. ${o}`).join(' | ')}\nĐáp án đúng: ${'ABCD'[p.answer] ?? '?'}. Sinh viên đã chọn: ${'ABCD'[p.picked] ?? '(chưa chọn)'}.
Câu hỏi của sinh viên: ${p.ask || 'Vì sao đáp án đúng là như vậy?'}
Giải đáp ngắn gọn, đúng trọng tâm câu hỏi: vì sao đáp án đúng, vì sao phương án sinh viên chọn sai (nếu sai), sai lầm thường gặp.
Trả JSON: {"answer": "<markdown, LaTeX>", ${CASIO}, "viz": <viz hoặc null>}`,
  }),
  voice: (p) => ({
    text: `Hội thoại bằng GIỌNG NÓI với sinh viên về môn XSTK. ${p.lang === 'en' ? `You are a ${p.gender === 'male' ? 'male' : 'female'} teacher speaking English with the student: use "I" and "you", never Vietnamese pronouns or greetings, in both "reply" and "speech".` : `Bạn là ${p.gender === 'male' ? 'THẦY giáo: xưng là «thầy», KHÔNG xưng «cô»' : 'CÔ giáo: xưng là «cô», KHÔNG xưng «thầy»'} (gọi sinh viên là «em»), ở cả "reply" lẫn "speech", kể cả khi lịch sử bên dưới xưng khác.`} Câu nói của sinh viên được nhận dạng tự động nên có thể sai chính tả hoặc thiếu ý. Lịch sử:\n${history(p.history) || '(chưa có)'}\n
Sinh viên vừa nói: "${p.text || ''}"${p.typed ? ' (gõ bằng bàn phím)' : ''}. ${p.files?.length ? 'Kèm ảnh bài viết trên bảng (iPad).' : ''}
- Nếu câu nói rỗng, vô nghĩa, không liên quan XSTK hoặc bạn KHÔNG chắc đã hiểu đúng ý, đặt "understood": false.
- Nếu là bài toán có nhiều công thức, khó trình bày bằng lời, đặt "board": true để mời sinh viên viết đề/lời giải lên bảng.
- Bài toán: dẫn dắt theo 4 bước Polya, không đưa ngay đáp số trừ khi sinh viên đã tự làm.
Trả JSON: {"understood": true|false, "reply": "<câu trả lời hiển thị, markdown + LaTeX>", "speech": "<bản để đọc thành tiếng: ${p.lang === 'en' ? 'in plain spoken English' : 'tiếng Việt thuần'}, KHÔNG LaTeX, đọc công thức bằng lời, tối đa 4 câu>", "board": true|false, ${CASIO}, "viz": <viz hoặc null>}`,
  }),
  // Written formulas (and, for documents or spoken formulas, the full reading in words) next to the real-time voice.
  // kind: 'turn' (a voice exchange: question + reply), 'spoken' (a formula said in words), 'document' (text from a file).
  mathNotes: (p) => {
    const kind = ['turn', 'spoken', 'document'].includes(p.kind) ? p.kind : 'spoken';
    const src = kind === 'turn' ? `Sinh viên hỏi (giọng nói, có thể nhận dạng sai chính tả): ${p.question || '(không rõ)'}\nGia sư đã trả lời bằng lời: ${p.reply || ''}`
      : kind === 'spoken' ? `Sinh viên đọc công thức bằng lời (nhận dạng giọng nói, có thể sai chính tả): ${p.text || ''}${p.reply ? `\nGia sư đã đọc lại bằng lời (nhận dạng giọng nói): ${p.reply}\nViết ĐÚNG và ĐỦ những công thức gia sư đã đọc, cùng thứ tự và câu dẫn, để chữ trên màn hình khớp với lời đọc; bỏ qua chỗ lặp vô nghĩa hay đứt đoạn trong lời đọc. Nếu lời đọc dừng trước khi hết chuỗi của giáo trình (bị cắt, lặp hay đứt), viết TIẾP các dòng còn thiếu cho tới công thức kết quả cuối cùng (ví dụ khoảng tin cậy).` : ''}`
      : `Văn bản lấy từ tệp của sinh viên (công thức trong $...$):\n${p.text || ''}`;
    const job = kind === 'turn' ? `Viết lại ĐẦY ĐỦ ở dạng LaTeX mọi công thức được nhắc tới trong lượt trao đổi trên, mỗi công thức trọn vẹn mọi vế (không thêm công thức không được nhắc); nếu có phép tính thì thêm cách bấm CASIO. Không có công thức thì "math": "". "speech": "".
${SPOKEN_MATH.vi}`
      : kind === 'spoken' ? `Hiểu đúng công thức sinh viên muốn nói (chọn cách hiểu hợp lí nhất trong môn học) và viết TOÀN BỘ công thức ở dạng LaTeX chuẩn, đủ mọi vế; nếu sinh viên chỉ đọc một phần của một công thức đã biết thì vẫn viết đủ cả công thức.
"math": mỗi công thức một dòng dạng «<câu dẫn ngắn theo giáo trình, nêu tên công thức nếu có>: $\\displaystyle ...$», câu dẫn và công thức CÙNG DÒNG (ví dụ «Phương sai mẫu cụ thể: $\\displaystyle \\hat{s}^2 = \\frac{1}{n}\\sum_{i=1}^{n}\\left(x_i - \\overline{x}_n\\right)^2$»), không giải thích gì thêm. "speech": CHỈ đọc câu dẫn rồi đọc ĐẦY ĐỦ công thức bằng lời, KHÔNG nói thêm gì khác (không giải thích, không nhận xét, không chào, không hỏi lại).
${SPOKEN_MATH_ONLY.vi}
${FORMULA_BY_NAME.vi}`
      : 'Liệt kê theo thứ tự MỌI công thức trong văn bản ở dạng LaTeX chuẩn (sửa lỗi nhận dạng rõ ràng). "math": mỗi công thức một dòng $$...$$, không tên, không chú thích, không chữ nào khác. "speech": CHỈ đọc ĐẦY ĐỦ từng công thức bằng lời theo thứ tự, không bỏ sót, mỗi công thức một câu, KHÔNG nói thêm gì khác (không giải thích, không nhận xét, không chào).';
    return {
      text: `${src}\n\n${job}
${COURSE_NOTES.vi}
Trong "speech": tiếng Việt thuần (hoặc tiếng Anh khi được yêu cầu), KHÔNG LaTeX, KHÔNG kí hiệu; đọc kí hiệu bằng lời (ví dụ «P của A hợp B», «x gạch ngang», «căn bậc hai của n», «sigma bình phương»).
Trả JSON: ${kind === 'turn' ? `{"math": "<markdown: mỗi công thức một dòng, có thể ghi tên in đậm trước $$...$$>", "speech": "<đọc bằng lời>", ${CASIO}, "viz": <viz hoặc null>}` : kind === 'spoken' ? '{"math": "<mỗi dòng: câu dẫn ngắn: $\\\\displaystyle ...$>", "speech": "<chỉ lời đọc câu dẫn và công thức>", "question": "<câu sinh viên nói, đã sửa lỗi nhận dạng giọng nói (chính tả, thuật ngữ XSTK, tên kí hiệu), giữ nguyên ý và cách nói, viết chữ thường như câu nói, không LaTeX>"}'
  : '{"math": "<mỗi công thức một dòng $$...$$, không có chữ nào khác>", "speech": "<chỉ lời đọc các công thức>"}'}`,
    };
  },
  // Mini-game: the whole 20-question set in one call, so play never waits on the AI.
  quiz: (p) => {
    const level = QUIZ_LEVELS.includes(p.level) ? p.level : 'Trung bình';
    return {
      text: `Tạo đúng ${QUIZ_SIZE} câu hỏi TRẮC NGHIỆM 4 phương án (chỉ 1 phương án đúng) cho mini-game ôn tập môn Xác suất Thống kê, mức độ «${level}», trải đều 7 bài của học phần: xác suất và công thức tính xác suất; biến ngẫu nhiên; phân phối thông dụng (nhị thức, Poisson, chuẩn); mẫu và đặc trưng mẫu; ước lượng khoảng; kiểm định giả thiết; so sánh 2 tham số.
Thứ tự: câu 1–7 LÍ THUYẾT (khái niệm, định nghĩa, tính chất, nhận diện công thức); câu 8–14 BÀI TẬP tính nhanh; câu 15–20 LIÊN HỆ THỰC TIỄN (tình huống kinh tế, ngân hàng, y tế, sản xuất ở Việt Nam).
Mỗi câu sinh viên phải đọc và trả lời được trong TỐI ĐA 30 GIÂY: đề 1–2 câu ngắn, số liệu tròn, phép tính nhẩm được hoặc một bước bấm máy, 4 phương án ngắn và cùng dạng (cùng đơn vị, cùng số chữ số), phương án sai là sai lầm hay gặp chứ không vô lí.
Không lặp ý giữa các câu. Vị trí đáp án đúng phân bố đều A, B, C, D.
${KEY_CHECK}
Trả JSON: {"questions": [{"kind": "Lí thuyết" | "Bài tập" | "Thực tiễn", "topic": "<chủ đề hợp lệ>", "prompt": "<đề>", "options": ["<A>", "<B>", "<C>", "<D>"], "answer": <chỉ số 0-3 của phương án đúng>, "explain": "<1–3 câu: vì sao đúng, công thức hoặc phép tính, vì sao phương án dễ nhầm là sai; KHÔNG nhắc chữ cái A/B/C/D (thứ tự phương án sẽ bị xáo), hãy nhắc chính giá trị của phương án>"}]}`,
    };
  },
  // One new problem like a practice problem the student just did: same chapter and type, only the numbers change.
  similar: (p) => {
    if (typeof p.question !== 'string' || !p.question.trim()) throw new Error('Thiếu đề bài gốc.');
    const mcq = p.kind === 'mcq';
    return {
      text: `Bài gốc (${mcq ? 'trắc nghiệm' : 'tự luận'}, chủ đề "${p.topic || 'Khác'}"):\n${p.question}${mcq && Array.isArray(p.options) ? `\nCác phương án gốc: ${p.options.slice(0, 4).map((o, i) => `${'ABCD'[i]}. ${String(o).slice(0, 400)}`).join(' | ')}` : ''}${p.solution ? `\nLời giải gốc (chỉ để tham khảo dạng bài, KHÔNG chép lại): ${p.solution}` : ''}
Tạo đúng 1 bài TƯƠNG TỰ bài gốc theo đúng nghĩa sau:
- GIỮ NGUYÊN: chương, chủ đề, dạng bài, cấu trúc câu hỏi, số ý hỏi, đại lượng cần tìm, phương pháp và công thức giải, bối cảnh của bài.
- CHỈ THAY ĐỔI số liệu đề cho (các con số), sao cho số liệu mới hợp lí (xác suất trong [0; 1], tổng các xác suất bằng 1, tham số hợp lệ) và khác hẳn bài gốc.
- Tính lại toàn bộ lời giải và đáp số theo số liệu mới, kiểm tra kĩ phép tính.${mcq ? '\n- Viết lại 4 phương án theo số liệu mới, chỉ 1 phương án đúng; vị trí đáp án đúng có thể khác bài gốc.\n- ' + KEY_CHECK : ''}
Trả JSON: {"questions": [{"prompt": "...", ${mcq ? '"options": ["A","B","C","D"], "answer": <chỉ số 0-3>, ' : ''}"topic": "${p.topic || '<chủ đề>'}", ${POLYA_Q}, "solution": "<lời giải chi tiết 4 bước Polya, markdown>", ${CASIO}, "viz": <viz hoặc null>}]}
Bước 1, 2 và 4 là câu hỏi dẫn dắt, TUYỆT ĐỐI không lộ đáp số.`,
    };
  },
  practiceGrade: (p) => ({
    text: `Đề: ${p.question}\nLời giải tham khảo (để chấm, KHÔNG chép lại cho sinh viên): ${p.reference}\nBài làm sinh viên: ${p.answer || '(xem tệp đính kèm)'}\n
Chấm thang 10 theo từng bước, chỉ nhận xét bài làm.
Trả JSON: {"score": <0-10>, "summary": "...", "rubric": [{"step": "...", "points": <số>, "max": <số>, "comment": "..."}], "mistakes": [${MISTAKE}], "advice": ["..."]}`,
  }),
  oral: (p) => p.action === 'finish' ? ({
    text: `Phiên vấn đáp lí thuyết chủ đề "${p.topic}". Lịch sử:\n${history(p.history)}\n
Tổng kết phiên. Trả JSON: {"score": <0-10>, "summary": "...", "gaps": ["lỗ hổng kiến thức"], "mistakes": [${MISTAKE}], "advice": ["..."]}`,
  }) : ({
    text: `Phiên vấn đáp lí thuyết chủ đề "${p.topic}" theo tiến trình Trải nghiệm → Hình thành → Củng cố → Vận dụng. Lịch sử:\n${history(p.history) || '(chưa có)'}\n
${p.history?.length ? 'Đánh giá câu trả lời gần nhất của sinh viên (chấm 0-10, chỉ ra sai lầm), rồi hỏi câu tiếp theo sâu hơn.' : 'Mở đầu bằng một tình huống trải nghiệm ngắn và câu hỏi đầu tiên.'}
Mỗi lần chỉ hỏi MỘT câu, không tự trả lời hộ.
Trả JSON: {"stage": "Trải nghiệm|Hình thành|Củng cố|Vận dụng", "feedback": "<nhận xét câu trả lời trước hoặc rỗng>", "score": <0-10 hoặc null>, "mistakes": [${MISTAKE}], "question": "...", "viz": <viz hoặc null>}`,
  }),
  lesson: (p) => {
    const theorem = p.kind === 'theorem';
    const formation = theorem
      ? `"formation": {"prediction": "<câu hỏi gợi ý sinh viên tự dự đoán định lí>", "statement": "<phát biểu định lí, LaTeX>", "hypothesis": ["giả thiết"], "conclusion": ["kết luận"], "grounds": ["luận cứ: định nghĩa/tiên đề/định lí đã biết làm cơ sở chứng minh"], "proof": "<cách chứng minh, từng bước, markdown>", "logic": "<cấu trúc logic: dạng 'nếu… thì…', mệnh đề đảo có đúng không, điều kiện cần/đủ>"}`
      : `"formation": {"signs": ["dấu hiệu bản chất rút ra nhờ phân tích, so sánh, trừu tượng hoá, khái quát hoá"], "terms": [{"term": "thuật ngữ", "symbol": "<kí hiệu LaTeX>"}], "definition": "<phát biểu định nghĩa chính xác, LaTeX>", "related": ["liên hệ logic với khái niệm khác"]}`;
    return {
      text: `Soạn bài học ${theorem ? 'ĐỊNH LÍ' : 'KHÁI NIỆM'} "${p.name}" (chủ đề "${p.topic}") theo đúng 4 bước: Trải nghiệm → ${theorem ? 'Hình thành định lí' : 'Hình thành định nghĩa khái niệm'} → Củng cố → Vận dụng.
- Trải nghiệm: tình huống thực tiễn hoặc nội bộ môn toán gần gũi với sinh viên Việt Nam, ${theorem ? 'cho sinh viên tiếp cận giả thiết và kết luận, khơi gợi nhu cầu chứng minh/kiểm chứng' : 'giúp cảm nhận dấu hiệu bản chất của khái niệm'}; kết thúc bằng một câu hỏi để sinh viên suy nghĩ.
- Củng cố: 3 câu trắc nghiệm nhận diện/vận dụng trực tiếp trong trường hợp đơn giản, đặc trưng${theorem ? '' : ', và thể hiện khái niệm trong ngữ cảnh khác'}.
- Vận dụng: 1 bài toán thực tiễn/phức hợp hơn, có chiến lược (không lộ đáp án) và lời giải 4 bước Polya.
- Củng cố: mỗi câu BẮT BUỘC có đủ 4 phương án trong "options". ${KEY_CHECK}
- Đối chiếu MỌI công thức, kí hiệu và định nghĩa với giáo trình; giữ đúng kí hiệu giáo trình (ví dụ hàm mật độ chuẩn tắc $\\varphi(x)=\\frac{1}{\\sqrt{2\\pi}}e^{-x^2/2}$, khác hàm mật độ của $N(\\mu;\\sigma^2)$; nhị thức $E(X)=np$, $V(X)=npq$; Poisson $E(X)=V(X)=\\lambda$; $\\Phi$ là hàm Laplace $\\Phi(x)=P(0\\le Z\\le x)$, ví dụ $\\Phi(1)=0{,}3413$, $P(Z<x)=0{,}5+\\Phi(x)$, KHÔNG dùng $\\Phi$ cho hàm phân phối tích luỹ).
Trả JSON: {"name": "...", "topic": "<chủ đề>",
"experience": {"situation": "<tình huống, markdown>", "question": "<câu hỏi cho sinh viên>", "insight": "<điều rút ra sau trải nghiệm>", "viz": <viz hoặc null>},
${formation},
"consolidate": [{"prompt": "...", "options": ["A","B","C","D"], "answer": <0-3>, "topic": "<chủ đề>", "strategy": ["gợi ý"], "solution": "<giải thích>", "viz": null}],
"apply": {"prompt": "...", "topic": "<chủ đề>", "strategy": ["gợi ý, KHÔNG lộ đáp án"], "solution": "<lời giải 4 bước Polya>", ${CASIO}, "viz": <viz hoặc null>}}`,
    };
  },
  // Trải nghiệm: the student's own guess at the opening question, answered before the lesson's insight is shown.
  // Bản /v2/ (chế độ Ngôn ngữ): the student highlights a passage and asks for it as a story.
  story: (p) => {
    const passage = String(p.text || '').trim();
    if (!passage) throw new Error('Hãy bôi đen một đoạn trước.');
    return {
      text: `Sinh viên bôi đen đoạn sau trong trang «${String(p.page || 'bài học').slice(0, 80)}» và muốn hiểu nó qua một câu chuyện:
"""${passage.slice(0, 1500)}"""
Giải thích đoạn đó theo lối KỂ CHUYỆN: một tình huống đời thường gần gũi với sinh viên Việt Nam (căng tin, xe buýt, thi cử, mua sắm, làm thêm…), có nhân vật, dẫn dắt từng bước tới ý chính của đoạn. Giữ đúng kiến thức và kí hiệu như giáo trình, công thức viết LaTeX trong $...$. Dài 120–220 chữ. Câu cuối bắt đầu bằng "Ý chính:" và tóm lại trong một câu.
Trả JSON: {"answer": "<markdown, LaTeX>"}`,
    };
  },
  reflect: (p) => {
    if (typeof p.answer !== 'string' || !p.answer.trim()) throw new Error('Thiếu câu trả lời của sinh viên.');
    return {
      text: `Tình huống trải nghiệm: ${String(p.situation || '').slice(0, 2000)}
Câu hỏi: ${String(p.question || '').slice(0, 600)}
Sinh viên trả lời: ${p.answer.slice(0, 1200)}
Điều rút ra (của bài học): ${String(p.insight || '').slice(0, 1500)}

Nhận xét câu trả lời của sinh viên bằng lời dễ hiểu cho người mất gốc, 2–4 câu: chỉ ra CỤ THỂ chỗ đúng và chỗ sai trong chính câu trả lời đó (trích phép tính hay ý của sinh viên), và vì sao sai; không giảng lại cả bài.
Trả JSON: {"feedback": "<markdown + LaTeX>"}`,
    };
  },
  mindmap: (p) => ({
    text: `Lập bản đồ tư duy cho chủ đề "${p.topic}" trong môn XSTK. Dạng markdown: một dòng "# tiêu đề", các nhánh "## ...", "### ...", lá là "- ...". 3-4 tầng, 5-7 nhánh chính, mỗi nút ngắn gọn, có công thức LaTeX khi cần.
Trả JSON: {"markdown": "..."}`,
  }),
  profile: (p) => ({
    text: `Dữ liệu hồ sơ học tập của sinh viên (JSON):\n${p.stats}\n
Phân tích các lỗi sai lặp lại xuyên suốt quá trình học, nhận định nguyên nhân, đề xuất kế hoạch cải thiện cụ thể trong 2 tuần.${p.modes ? `
Bản giao diện theo đa trí tuệ: mỗi phiên ghi loại trí tuệ (chế độ học) lúc làm bài, thống kê ở "theoTriTue" ("khong-ro": trước khi chọn chế độ). Trí tuệ đang dùng: ${String(p.current || 'chưa chọn').slice(0, 20)}. Các loại trí tuệ và tính năng của chúng:
${String(p.modes).slice(0, 1500)}
So sánh tiến độ giữa các loại trí tuệ đã dùng (điểm TB, số phiên dưới 5, số lỗi). Chọn loại trí tuệ hợp với sinh viên nhất dựa trên dữ liệu (ít dữ liệu thì nói rõ và dựa vào kiểu lỗi hay gặp); lộ trình phải dùng các tính năng của loại trí tuệ đó.` : ''}
${p.lang === 'en' ? 'The data above is in Vietnamese, but write EVERY text value (assessment, titles, details, plan) in English; "priorities" are topic names copied exactly from the list of valid topics.\n' : ''}Trả JSON: {"assessment": "...", "patterns": [{"title": "...", "detail": "..."}], "priorities": ["chủ đề cần ưu tiên"], "plan": [{"when": "${p.lang === 'en' ? 'Days 1-2' : 'Ngày 1-2'}", "task": "..."}]${p.modes ? ', "fit": {"best": "<mã loại trí tuệ hợp nhất>", "why": "<vì sao, dựa trên số liệu>", "compare": "<so sánh ngắn giữa các loại đã dùng>"}' : ''}}`,
  }),
};

function history(h = []) {
  return h.slice(-LIMITS.history).map((m) => `${m.role === 'user' ? 'Sinh viên' : 'Gia sư'}: ${clip(m.text)}`).join('\n');
}
const clip = (s) => String(s ?? '').slice(0, LIMITS.text);

/** Validate the browser payload and build a Gemini request body. Throws Error with a Vietnamese message. */
export function buildRequest(task, payload = {}) {
  if (!Object.hasOwn(TASKS, task)) throw new Error('Tác vụ không hợp lệ.');
  const p = Object.fromEntries(Object.entries(payload).map(([k, v]) => [k, typeof v === 'string' ? clip(v) : v]));
  const files = Array.isArray(p.files) ? p.files : [];
  if (files.length > LIMITS.files) throw new Error(`Tối đa ${LIMITS.files} tệp.`);
  let bytes = 0;
  for (const f of files) {
    if (!MIMES.includes(f?.mimeType) || typeof f.data !== 'string') throw new Error('Chỉ nhận ảnh (PNG, JPG, WEBP, HEIC) hoặc PDF.');
    bytes += f.data.length;
  }
  if (bytes > LIMITS.fileBytes) throw new Error('Tệp quá lớn (tối đa khoảng 10 MB).');

  // Word files arrive as text (read in the browser); they count toward the same 3-file limit.
  const docs = Array.isArray(p.docs) ? p.docs : [];
  if (files.length + docs.length > LIMITS.files) throw new Error(`Tối đa ${LIMITS.files} tệp.`);
  if (docs.some((d) => typeof d?.text !== 'string' || typeof (d.name ?? '') !== 'string')) throw new Error('Tệp Word không hợp lệ.');

  let { text } = TASKS[task](p);
  if (docs.length) {
    const what = { grade: 'Đề bài và BÀI LÀM của sinh viên (xem nhãn ở tên tệp)', practiceGrade: 'BÀI LÀM của sinh viên', practice: 'BÀI MẪU' }[task] || 'Đề bài hoặc bài làm';
    text += `\n\n${what} trong tệp Word (đã chuyển thành văn bản, công thức đặt trong $...$):\n`
      + docs.map((d) => `--- ${String(d.name || 'tệp').slice(0, 120)} ---\n${clip(d.text)}`).join('\n');
  }
  // The task wording and the student's input are often Vietnamese, which pulls the model back to Vietnamese;
  // repeat the language rule last, in the user turn, where it wins.
  // The opposite rule matters too: after an English conversation the history pulls replies to English.
  // OCR copies the file as written: no language rule, or English mode would translate the document.
  const verbatim = task === 'ocr';
  if (verbatim) { /* keep the file's own language */ } else if (p.lang === 'en') {
    text += '\n\nLANGUAGE: Answer ONLY in English (every text value of the JSON), even if the student or the history uses Vietnamese.'
      + ' No Vietnamese words at all: no greetings like "Chào", no pronouns like "em", "cô", "thầy", no Vietnamese step names.'
      + ' Call Polya\'s steps: Understand the problem, Find a way to solve it, Present the solution, Study the solution in depth.'
      + ' Only the "topic" and error "type" values stay exactly as listed in Vietnamese.';
  } else if (task !== 'translate') {
    text += '\n\nNGÔN NGỮ: Trả lời HOÀN TOÀN bằng tiếng Việt (mọi chuỗi trong JSON), kể cả khi câu hỏi hoặc lịch sử hội thoại bằng tiếng Anh. Không chèn tiếng Anh, trừ thuật ngữ thật cần thiết đặt trong ngoặc.';
  }
  return {
    body: {
      // English UI: same pedagogy and JSON keys, but every text value in English.
      systemInstruction: { parts: [{ text: p.lang === 'en' && !verbatim ? `${SYSTEM}
LANGUAGE OVERRIDE: write every text value of the JSON in English (keep JSON keys as specified; use dot decimals; keep the topic and error-type values exactly as listed in Vietnamese).` : SYSTEM }] },
      contents: [{ role: 'user', parts: [{ text }, ...files.map((f) => ({ inlineData: { mimeType: f.mimeType, data: f.data } }))] }],
      generationConfig: { responseMimeType: 'application/json', temperature: task === 'practice' || task === 'quiz' ? 0.9 : task === 'similar' ? 0.7 : verbatim || task === 'mathNotes' ? 0 : 0.4, maxOutputTokens: 32768 },
    },
    promptChars: SYSTEM.length + text.length,
    fileCount: files.length,
    // 'quick': no maths in it, the fastest model may answer. 'low': think less so they answer sooner (similar problems of both kinds and lesson checks included: at full thinking a check took 58-75 s, at low about 35 s); grading, solutions and
    // new exercise sets keep the model's default. Applied per model in callModels (each Gemini family has its own setting).
    think: task === 'translate' ? 'quick' : ['ocr', 'strategy', 'similar', 'mathNotes', 'reflect', 'explain', 'story'].includes(task) || (task === 'practice' && p.scope?.length) ? 'low' : undefined,
  };
}

/** Parse model JSON, tolerating ``` fences or leading prose. */
// LaTeX commands that start with a letter JSON also uses as an escape (\b \f \n \r \t \u). A model that writes
// "\frac" with one backslash would otherwise get a form-feed + "rac"; these are always meant as LaTeX.
const LATEX_LIKE = new RegExp(String.raw`(?<!\\)((?:\\\\)*)\\(?=(?:${[
  'beta', 'bar', 'binom', 'begin', 'bigg', 'big', 'boldsymbol', 'bullet', 'bot', 'boxed', 'bmod', 'backslash',
  'frac', 'forall', 'nu', 'neq', 'ne', 'notin', 'not', 'nabla', 'ni', 'neg', 'nmid', 'newline',
  'rightarrow', 'right', 'rho', 'rangle', 'rceil', 'rfloor', 'rm',
  'textbf', 'textit', 'text', 'times', 'theta', 'tau', 'tilde', 'tfrac', 'therefore', 'triangle', 'top', 'to',
  'underline', 'underbrace', 'uparrow', 'upsilon',
].join('|')})(?![a-zA-Z]))`, 'g');
// Any other backslash not starting a valid JSON escape (\s, \o, \c, \l, \m, \u without 4 hex digits…).
const INVALID_ESCAPE = /(?<!\\)((?:\\\\)*)\\(?!["\\/bfnrt]|u[0-9a-fA-F]{4})/g;

/** Close a reply cut off at the token limit: drop the unfinished trailing item, then close open brackets. */
function closeTruncated(s) {
  const stack = []; let inStr = false, esc = false, cut = null;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inStr) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') inStr = false; continue; }
    if (c === '"') inStr = true;
    else if (c === '{' || c === '[') stack.push(c === '{' ? '}' : ']');
    else if (c === '}' || c === ']') stack.pop();
    else if (c === ',') cut = { at: i, closers: [...stack].reverse().join('') };
  }
  return cut ? s.slice(0, cut.at) + cut.closers : s;
}

/**
 * Fix string contents the model left invalid: raw newlines/tabs become escapes, and a quote that does not
 * end the string (the next non-space char is not , } ] :) is an inner quote, e.g. loại "giỏi", so escape it.
 */
function sanitizeStrings(s) {
  let out = '', inStr = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (!inStr) {
      if (c === '"') inStr = true;
      // "pA": 0,5,  → 0.5 : a decimal comma in a number that is a property value (never inside arrays,
      // where [1,2] is a real list).
      else if (c === ',' && /:\s*-?\d+$/.test(out) && /^\d+\s*[,}\]]/.test(s.slice(i + 1, i + 30))) { out += '.'; continue; }
      out += c; continue;
    }
    if (c === '\\') { out += c + (s[i + 1] ?? ''); i++; continue; }
    if (c === '"') {
      const next = /^\s*(\S)/.exec(s.slice(i + 1, i + 40))?.[1];
      if (next === undefined || ',}]:'.includes(next)) { inStr = false; out += c; } else out += '\\"';
      continue;
    }
    out += c === '\n' ? '\\n' : c === '\r' ? '\\r' : c === '\t' ? '\\t' : c;
  }
  return out;
}

/** Parse model JSON, tolerating ``` fences, leading prose, single-backslash LaTeX, stray quotes/newlines and truncation. */
export function extractJson(raw) {
  let s = String(raw).trim().replace(/^```(?:json)?\s*/i, '').replace(/```$/, '').trim();
  const start = s.search(/[{[]/);
  if (start > 0) s = s.slice(start);
  s = s.replace(LATEX_LIKE, '$1\\\\');
  const escaped = s.replace(INVALID_ESCAPE, '$1\\\\');
  const fixed = sanitizeStrings(escaped), end = Math.max(fixed.lastIndexOf('}'), fixed.lastIndexOf(']'));
  const attempts = [s, escaped, fixed];
  if (end > 0) attempts.push(fixed.slice(0, end + 1)); // trailing prose after the JSON
  attempts.push(closeTruncated(fixed));
  let last;
  // Every task asks for one object; a model sometimes wraps it as [{...}] (seen on a whole lesson): unwrap that.
  const one = (v) => (Array.isArray(v) && v.length === 1 && v[0] && typeof v[0] === 'object' && !Array.isArray(v[0]) ? v[0] : v);
  for (const a of attempts) { try { return one(JSON.parse(a)); } catch (e) { last = e; } }
  // detail + text let the Worker log exactly where the reply broke.
  throw Object.assign(new Error('Phản hồi AI không đúng định dạng.'), { detail: last?.message, text: fixed });
}

// ---- Language guard: a reply in the wrong language gets one retry (see index.js).
const VI_MARKS = /[àáảãạăằắẳẵặâầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵđ]/giu;
function texts(v, key, out) {
  if (typeof v === 'string') { if (key !== 'topic' && key !== 'type') out.push(v); }
  else if (Array.isArray(v)) v.forEach((x) => texts(x, key, out));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) texts(x, k, out);
  return out;
}
/** True when the reply's prose is clearly not in `lang` (Vietnamese diacritics share of all letters). */
export function wrongLanguage(data, lang) {
  const s = texts(data, '', []).join(' ').replace(/\$[^$]*\$/g, ' ');
  const letters = (s.match(/\p{L}/gu) || []).length, marks = (s.match(VI_MARKS) || []).length;
  if (lang === 'en') return letters > 40 && marks / letters > 0.03;
  return letters > 120 && marks / letters < 0.01;
}
/**
 * The prose strings of an AI reply (not "topic"/"type", which stay as listed), with a way to put translations back:
 * used when a reply is still in the wrong language after the retry.
 */
export function proseLeaves(data) {
  const out = [];
  const walk = (v, key, set) => {
    if (typeof v === 'string') { if (key !== 'topic' && key !== 'type' && key !== 'priorities' && /\p{L}{2}/u.test(v)) out.push({ text: v, set }); }
    else if (Array.isArray(v)) v.forEach((x, i) => walk(x, key, (t) => { v[i] = t; }));
    else if (v && typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], k, (t) => { v[k] = t; });
  };
  walk(data, '', () => {});
  return out;
}
export const LANGUAGE_RETRY = {
  en: '\n\nYOUR PREVIOUS ANSWER WAS NOT IN ENGLISH. Rewrite everything in English only.',
  vi: '\n\nCÂU TRẢ LỜI TRƯỚC KHÔNG PHẢI TIẾNG VIỆT. Viết lại toàn bộ bằng tiếng Việt.',
};
