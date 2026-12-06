// Adaptive UI (bản /v2/): Howard Gardner's 8 intelligences, each a whole mode of the site. Picking one changes the
// palette, type, radius, motion, layout and the tool set (css/modes.css, js/studio/*); every original feature and
// all its content stay, the features that suit the mode come first in the menu. Design: docs/adaptive-ui/.
export const MI = [
  { id: 'khong-gian', icon: 'map', name: 'Không gian – Thị giác', short: 'Không gian', vibe: 'Sáng tạo, như Figma/Miro', scheme: 'light',
    about: 'Bạn nhớ bài qua hình vẽ, đồ thị, sơ đồ.', hint: 'Đồ thị, mô phỏng và bản đồ được đưa lên trước, vẽ to hơn.',
    routes: ['ban-do', 'mo-phong', 'bang-tra'],
    fonts: 'family=Space+Grotesk:wght@500;700&family=Plus+Jakarta+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400' },
  { id: 'logic', icon: 'sigma', name: 'Logic – Toán học', short: 'Logic', vibe: 'Tối giản, sắc nét như Notion/Linear', scheme: 'dark',
    about: 'Bạn thích lập luận từng bước, công thức và con số.', hint: 'Hộp cát công thức luôn mở bên phải, các bước giải đưa lên trước.',
    routes: ['kiem-dinh', 'uoc-luong', 'phan-phoi', 'trac-nghiem', 'bang-tra'],
    fonts: 'family=IBM+Plex+Sans:ital,wght@0,400;0,500;0,600;0,700;1,400&family=JetBrains+Mono:wght@400;600' },
  { id: 'ngon-ngu', icon: 'pen', name: 'Ngôn ngữ', short: 'Ngôn ngữ', vibe: 'Tinh tế, biên tập như Medium/Substack', scheme: 'light',
    about: 'Bạn hiểu bài nhất khi đọc, viết và giải thích bằng lời.', hint: 'Cột đọc rộng vừa mắt, mục lục nổi, đọc lướt hoặc đọc sâu.',
    routes: ['ly-thuyet', 'dinh-li', 'tu-luan', 'cong-thuc'],
    fonts: 'family=Newsreader:ital,opsz,wght@0,6..72,500;0,6..72,600;0,6..72,700;1,6..72,500&family=Literata:ital,opsz,wght@0,7..72,400;0,7..72,500;0,7..72,600;1,7..72,400' },
  { id: 'am-nhac', icon: 'music', name: 'Âm nhạc – Nhịp điệu', short: 'Âm nhạc', vibe: 'Chill, đa giác quan như Spotify/Lofi', scheme: 'dark',
    about: 'Bạn nhớ tốt qua âm thanh, giọng đọc và nhịp điệu.', hint: 'Máy phát nổi ở đáy: podcast bài học, âm nền tập trung, thơ vần công thức.',
    routes: ['giong-noi', 'mini-game', 'cong-thuc'], fonts: 'family=Lexend:wght@300;400;500;600;700' },
  { id: 'van-dong', icon: 'dice', name: 'Vận động – Tương tác', short: 'Vận động', vibe: 'Năng động, game hoá như Duolingo', scheme: 'light',
    about: 'Bạn học bằng cách tự tay làm: thử, kéo, vuốt, bấm.', hint: 'Thẻ lớn, nút to, XP và chuỗi ngày học; flashcard vuốt, kéo – thả, tình huống.',
    routes: ['mini-game', 'mo-phong', 'cham-bai'], fonts: 'family=Nunito:ital,wght@0,400;0,600;0,700;0,800;0,900;1,400' },
  { id: 'giao-tiep', icon: 'talk', name: 'Tương tác xã hội', short: 'Xã hội', vibe: 'Sôi nổi, kết nối như Discord', scheme: 'dark',
    about: 'Bạn học tốt khi hỏi đáp, trao đổi với người khác.', hint: 'Luồng thảo luận trực tiếp bên phải; phòng học nhóm, thăm dò, thách đấu.',
    routes: ['dien-dan', 'van-dap', 'giong-noi'], fonts: '' },
  { id: 'noi-tam', icon: 'card', name: 'Nội tâm', short: 'Nội tâm', vibe: 'Yên tĩnh, chữa lành, tối giản Zen', scheme: 'light',
    about: 'Bạn học tốt khi tự suy ngẫm, tự đánh giá và theo dõi tiến bộ.', hint: 'Chế độ tập trung: ẩn điều hướng và thông báo; Pomodoro, nhật ký, thang tự tin.',
    routes: ['on-tap', 'thong-ke', 'ho-so'], fonts: 'family=Quicksand:wght@400;500;600;700' },
  { id: 'tu-nhien', icon: 'leaf', name: 'Thiên nhiên – Thực tiễn', short: 'Thiên nhiên', vibe: 'Hữu cơ, tươi mới, eco-modern', scheme: 'light',
    about: 'Bạn thích quan sát số liệu thật, phân loại và tìm quy luật.', hint: 'Cây ảo lớn theo tiến độ; phân loại mẫu; kiến thức gắn với đời thực.',
    routes: ['so-lieu', 'phan-phoi', 'mo-phong'], fonts: 'family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800' },
];

/** The tools each mode adds (js/studio/*, ids of #cc-…): in the menu of that mode only, opening the tool on its home page. */
export const TOOLS = {"khong-gian":[["infographic", "Infographic toàn môn"], ["do-thi", "Đồ thị động"]], "logic":[["sandbox", "Hộp cát công thức"], ["neu-thi", "Sơ đồ Nếu → Thì"], ["quy-trinh", "Quy trình kiểm định"], ["ma-tran", "Ma trận so sánh"]], "ngon-ngu":[["phan-bien", "Góc phản biện"], ["lich-su-ke-chuyen", "Lịch sử kể chuyện"], ["ke-chuyen", "Bôi đen để kể chuyện"]], "am-nhac":[["podcast", "Podcast từng bài"], ["van-dieu", "Vần điệu công thức"], ["am-nen", "Âm nền tập trung"]], "van-dong":[["flashcard", "Flashcard"], ["ghep-cap", "Kéo – thả ghép cặp"], ["tinh-huong", "Tình huống chọn nhánh"]], "giao-tiep":[["thach-dau", "Thách đấu quiz"], ["phong-hoc", "Phòng học voice"], ["dong-thao-luan", "Đang thảo luận"]], "noi-tam":[["pomodoro", "Pomodoro"], ["nhat-ky", "Nhật ký học tập"], ["lich-su-tu-tin", "Thang tự tin"]], "tu-nhien":[["cay", "Cây của bạn"], ["phan-loai", "Phân loại mẫu"], ["thuc-tien", "Kiến thức ngoài đời"]]};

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

