// Adaptive UI: Howard Gardner's 8 intelligences, each a whole mode of the site. Picking one changes the
// palette, type, radius, motion, layout and the tool set (css/modes.css, js/studio/*); every original feature and
// all its content stay, the features that suit the mode come first in the menu. Design: docs/adaptive-ui/.
export const MI = [
  { id: 'khong-gian', icon: 'map', name: 'Không gian – Thị giác', short: 'Không gian', vibe: 'Sáng tạo, như Figma/Miro', scheme: 'light',
    about: 'Bạn nhớ bài qua hình vẽ, đồ thị, sơ đồ.', hint: 'Đồ thị, mô phỏng và bản đồ được đưa lên trước, vẽ to hơn.',
    routes: ['ban-do', 'mo-phong', 'bang-tra'] },
  { id: 'logic', icon: 'sigma', name: 'Logic – Toán học', short: 'Logic', vibe: 'Tối giản, sắc nét như Notion/Linear', scheme: 'dark',
    about: 'Bạn thích lập luận từng bước, công thức và con số.', hint: 'Hộp cát công thức mở sẵn ở các trang tính toán, các bước giải đưa lên trước.',
    routes: ['kiem-dinh', 'uoc-luong', 'phan-phoi', 'trac-nghiem', 'bang-tra'] },
  { id: 'ngon-ngu', icon: 'pen', name: 'Ngôn ngữ', short: 'Ngôn ngữ', vibe: 'Tinh tế, biên tập như Medium/Substack', scheme: 'light',
    about: 'Bạn hiểu bài nhất khi đọc, viết và giải thích bằng lời.', hint: 'Cột đọc rộng vừa mắt, mục lục nổi, đọc lướt hoặc đọc sâu.',
    routes: ['ly-thuyet', 'dinh-li', 'tu-luan', 'cong-thuc'] },
  { id: 'am-nhac', icon: 'music', name: 'Âm nhạc – Nhịp điệu', short: 'Âm nhạc', vibe: 'Chill, đa giác quan như Spotify/Lofi', scheme: 'dark',
    about: 'Bạn nhớ tốt qua âm thanh, giọng đọc và nhịp điệu.', hint: 'Máy phát nổi ở đáy: podcast bài học, âm nền tập trung, thơ vần công thức.',
    routes: ['giong-noi', 'mini-game', 'cong-thuc'] },
  { id: 'van-dong', icon: 'dice', name: 'Vận động – Tương tác', short: 'Vận động', vibe: 'Năng động, game hoá như Duolingo', scheme: 'light',
    about: 'Bạn học bằng cách tự tay làm: thử, kéo, vuốt, bấm.', hint: 'Thẻ lớn, nút to, XP và chuỗi ngày học; flashcard vuốt, kéo – thả, tình huống.',
    routes: ['mini-game', 'mo-phong', 'cham-bai'] },
  { id: 'giao-tiep', icon: 'talk', name: 'Tương tác xã hội', short: 'Xã hội', vibe: 'Sôi nổi, kết nối như Discord', scheme: 'dark',
    about: 'Bạn học tốt khi hỏi đáp, trao đổi với người khác.', hint: 'Luồng thảo luận trực tiếp bên phải; phòng học nhóm nói chuyện bằng giọng, thách đấu câu đố.',
    routes: ['dien-dan', 'van-dap', 'giong-noi'] },
  { id: 'noi-tam', icon: 'card', name: 'Nội tâm', short: 'Nội tâm', vibe: 'Yên tĩnh, chữa lành, tối giản Zen', scheme: 'light',
    about: 'Bạn học tốt khi tự suy ngẫm, tự đánh giá và theo dõi tiến bộ.', hint: 'Chế độ tập trung: ẩn điều hướng và thông báo; Pomodoro, nhật ký, thang tự tin.',
    routes: ['on-tap', 'thong-ke', 'ho-so'] },
  { id: 'tu-nhien', icon: 'leaf', name: 'Thiên nhiên – Thực tiễn', short: 'Thiên nhiên', vibe: 'Hữu cơ, tươi mới, eco-modern', scheme: 'light',
    about: 'Bạn thích quan sát số liệu thật, phân loại và tìm quy luật.', hint: 'Cây ảo lớn theo tiến độ; phân loại mẫu; kiến thức gắn với đời thực.',
    routes: ['so-lieu', 'phan-phoi', 'mo-phong'] },
];

/** The tools each mode adds (js/studio/*, ids of #cc-…): in the menu of that mode only, opening the tool on its home page. */
export const TOOLS = {"khong-gian":[["infographic", "Infographic toàn môn", "chart"], ["do-thi", "Đồ thị động", "scale"]], "logic":[["sandbox", "Hộp cát công thức", "formula"], ["neu-thi", "Sơ đồ Nếu → Thì", "branch"], ["quy-trinh", "Quy trình kiểm định", "steps"], ["ma-tran", "Ma trận so sánh", "grid"]], "ngon-ngu":[["phan-bien", "Góc phản biện", "talk"], ["lich-su-ke-chuyen", "Lịch sử kể chuyện", "book"], ["ke-chuyen", "Bôi đen để kể chuyện", "spark"]], "am-nhac":[["podcast", "Podcast từng bài", "queue"], ["van-dieu", "Vần điệu công thức", "music"], ["am-nen", "Âm nền tập trung", "speaker"]], "van-dong":[["flashcard", "Flashcard", "stack"], ["ghep-cap", "Kéo – thả ghép cặp", "swap"], ["tinh-huong", "Tình huống chọn nhánh", "branch"]], "giao-tiep":[["thach-dau", "Thách đấu quiz", "flame"], ["phong-hoc", "Phòng học voice", "mic"], ["dong-thao-luan", "Đang thảo luận", "forum"]], "noi-tam":[["nhat-ky", "Nhật ký học tập", "pen"], ["lich-su-tu-tin", "Thang tự tin", "gauge"]], "tu-nhien":[["cay", "Cây của bạn", "leaf"], ["phan-loai", "Phân loại mẫu", "grid"], ["thuc-tien", "Kiến thức ngoài đời", "globe"]]};

/** The 8 modes and their tools, short, for the AI profile analysis (task «profile», field «modes»). */
export const modesForAI = () => MI.map((x) => `${x.id}: ${x.name}. ${x.hint} Công cụ: ${(TOOLS[x.id] || []).map(([, t]) => t).join(', ')}`).join(String.fromCharCode(10));

const KEY = 'xstk.mi'; // shared with the main site: the same intelligence is emphasised there
export const miOf = (id) => MI.find((m) => m.id === id) || null;
export const getMI = () => { try { return miOf(localStorage.getItem(KEY))?.id || null; } catch { return null; } };

/** Pick a mode (null: back to the original look). Listeners of «michange» rebuild what depends on it. */
export function setMI(id) {
  if (id !== null && !miOf(id)) return;
  try { id ? localStorage.setItem(KEY, id) : localStorage.removeItem(KEY); } catch { /* private mode: this visit only */ }
  dispatchEvent(new CustomEvent('michange', { detail: id }));
}

