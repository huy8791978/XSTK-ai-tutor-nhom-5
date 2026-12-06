# Đề xuất thiết kế: AI Classroom "Giao diện biến hình" (Adaptive UI)

Bản sao của trang chính, chạy ở `/v2/`. Cùng Worker, cùng AI, cùng diễn đàn và cùng dữ liệu trong trình duyệt (hồ sơ học tập, lựa chọn trí tuệ). Trang chính `/` giữ nguyên.

Người dùng: sinh viên đại học (Gen Z) học Xác suất Thống kê, thường học một mình trên laptop ở giảng đường và trên điện thoại khi di chuyển.

Nguyên tắc chung: **đổi chế độ là đổi cả thế giới** (màu, chữ, bo góc, chuyển động, bố cục, bộ công cụ), nhưng **nội dung và tính năng gốc không mất**. 21 tính năng cũ vẫn ở đủ trong thanh điều hướng; mỗi chế độ đưa lên trước những tính năng hợp với nó và thêm bộ công cụ riêng.

---

## 1. Hệ thống nhận diện và bảng màu

Mỗi chế độ có bảng sáng và tối. Chế độ tự chọn giao diện mặc định theo bối cảnh dùng (cột "Mặc định"); nút sáng/tối vẫn đổi được và được nhớ riêng cho từng chế độ. Màu chữ trên nền nút chính đều đạt WCAG AA (≥ 4,5:1).

| Chế độ | Vibe | Mặc định | Nền | Bề mặt | Chữ | Nhấn (nút chính) | Font tiêu đề / nội dung | Bo góc | Chuyển động |
|---|---|---|---|---|---|---|---|---|---|
| Không gian – Thị giác | Figma / Miro: sáng, nhiều khoảng trắng, lưới chấm | Sáng | `#F7F8FC` + lưới chấm | `#FFFFFF` | `#16181F` | `#3B5BFF` | Space Grotesk / Plus Jakarta Sans | 18px | Nảy nhẹ khi ô bento xuất hiện |
| Logic – Toán học | Notion / Linear: tối giản, sắc nét | Tối | `#0F1014` | `#16171C` | `#E8E9ED` | `#5E6AD2` | IBM Plex Sans / JetBrains Mono cho số | 6px | Nhanh, 120 ms, không nảy |
| Ngôn ngữ | Medium / Substack: biên tập, dễ đọc | Sáng | `#FFFFFF` | `#FFFFFF` | `#242424` | `#1A8917` | Newsreader / Literata 18px, dòng 1,75 | 4px | Mờ dần chậm, 400 ms |
| Âm nhạc – Nhịp điệu | Spotify / Lofi: tối dịu, kính mờ | Tối | `#121212` + quầng tím và cam đèn ngủ | kính `rgba(255,255,255,.06)` + blur | `#F2F2F2` | `#1ED760` (chữ tối trên nút) | Lexend | 16px | Thở chậm 600 ms, cột sóng âm |
| Vận động – Tương tác | Duolingo: năng động, game hoá | Sáng | `#FFFFFF` | `#FFFFFF`, viền 2px | `#3C3C3C` | `#2A8000` (thanh XP `#58CC02`) | Nunito 800 | 16px, nút có gờ dưới 4px | Lò xo, thẻ vuốt |
| Tương tác xã hội | Discord / Study-with-me: sôi nổi, kết nối | Tối | `#313338` | `#2B2D31`, thanh điều hướng `#1E1F22` | `#F2F3F5` | `#5865F2` | Be Vietnam Pro | 8px | Bật nhanh, chấm "đang trực tuyến" |
| Nội tâm | Zen: yên tĩnh, pastel | Sáng | `#F4F2F7` (sương oải hương) | `#FBFAFD` | `#2E2A38` | `#557363` (xanh xô thơm) | Quicksand | 22px | Rất chậm 700 ms, không nảy |
| Thiên nhiên – Thực tiễn | Eco-modern: hữu cơ, màu đất | Sáng | `#F1F4EC` | `#FBFCF8` | `#1F2A1F` | `#2F6B3A` (đất `#8A5A33` cho thân cây, nhãn) | Bricolage Grotesque / Be Vietnam Pro | 20–28px | Mọc lên từ đáy |

Bảng tối tương ứng (nền / bề mặt / chữ / nhấn):
Không gian `#12141B / #1A1D26 / #ECEEF5 / #7C93FF` · Logic `#0F1014 / #16171C / #E8E9ED / #7C86E0` · Ngôn ngữ `#161616 / #1C1C1C / #E6E6E6 / #4CC74A` · Âm nhạc `#121212 / kính / #F2F2F2 / #1ED760` · Vận động `#131F24 / #1A2B33 / #F1F7FB / #58CC02` · Xã hội `#313338 / #2B2D31 / #F2F3F5 / #949CF7` · Nội tâm `#1B1A21 / #23212B / #ECE8F3 / #9CC3AD` · Thiên nhiên `#141A14 / #1C241C / #E8EFE2 / #8CCB8F`.

Mã màu phân loại kiến thức (Color-coding, dùng chung cho mọi chế độ, đậm nhất ở chế độ Không gian): Bài 1 Xác suất `#3B5BFF` · Bài 2 Biến ngẫu nhiên `#FF6B4A` · Bài 3 Phân phối `#12B886` · Bài 4 Mẫu `#E0A100` · Bài 5 Ước lượng `#9C5DE8` · Bài 6 Kiểm định `#00A3C4` · Bài 7 So sánh 2 tham số `#E8488A`.

Font chỉ tải khi chế độ được chọn (một lần, `display=swap`), nên đổi chế độ không làm chậm lần mở đầu. Tất cả font đều có bộ chữ tiếng Việt.

---

## 2. Bố cục màn hình chính và bộ chuyển đổi chế độ

### 2.1 Bộ chuyển đổi (luôn ở đầu trang)

```
┌──────────────────────────────────────────────────────────────────────────────┐
│ [Check Vibe 30s]  Không gian · Logic · Ngôn ngữ · Âm nhạc · Vận động ·        │
│                   Xã hội · Nội tâm · Thiên nhiên    Hôm nay: 25 phút · Ôn thi │
└──────────────────────────────────────────────────────────────────────────────┘
```
- 8 nút chế độ, bấm là đổi ngay (không tải lại trang, không mất bài đang làm).
- Trên điện thoại thanh này cuộn ngang, nút cao 44px.
- "Check Vibe" mở bài test 30 giây (5 câu chạm nhanh): tâm trạng, mục tiêu, thời gian có, hai tình huống chọn cách học. Kết quả: gợi ý chế độ + kế hoạch hôm nay vừa đúng số phút đã chọn.

### 2.2 Khung chung

```
Máy tính (≥ 1280px)                                  Điện thoại (< 860px)
┌────────┬──────────────────────────────┬─────────┐   ┌──────────────────────┐
│ Điều   │ Thanh chế độ                  │         │   │ Thanh chế độ (cuộn)  │
│ hướng  ├──────────────────────────────┤ Cột phụ │   ├──────────────────────┤
│ (hợp   │ Tiêu đề trang · ≈ 15 phút     │ (tuỳ    │   │ Tiêu đề · ≈ 15 phút  │
│ với    │                              │ chế độ) │   │ Nội dung             │
│ bạn    │ Nội dung trang               │         │   │ Cột phụ xếp dưới     │
│ lên    │                              │         │   │                      │
│ đầu)   │                              │         │   ├──────────────────────┤
└────────┴──────────────────────────────┴─────────┘   │ Thanh điều hướng đáy │
                                                       └──────────────────────┘
```
Mỗi tính năng trong điều hướng có thời lượng ước tính ("≈ 10′"), và tiêu đề trang ghi rõ "≈ 15 phút" (minh bạch thời gian).

### 2.3 Bố cục từng chế độ

**Không gian – Thị giác:** trang chủ là lưới Bento, ô to nhỏ khác nhau, nền lưới chấm như canvas.
```
┌───────────────┬───────┬───────┐
│ Infographic    │ Đồ thị │ Thẻ   │
│ toàn môn (2×2) │ trượt  │ màu   │
│                ├───────┴───────┤
│                │ Kế hoạch hôm nay │
├───────┬────────┴───────────────┤
│ Bản đồ│ Mọi tính năng (bento)    │
└───────┴──────────────────────────┘
```

**Logic – Toán học:** chia đôi màn hình theo lưới Thuỵ Sĩ: trái là trang đang học, phải là Hộp cát công thức luôn mở.
```
┌──────────────────────────┬───────────────────┐
│ Nội dung / bài tập        │ SANDBOX            │
│                          │ [Poisson ▾] λ=__ k=__│
│ Quy trình 5 bước          │ = 0,1804           │
│ Ma trận so sánh           │ Sơ đồ Nếu → Thì    │
└──────────────────────────┴───────────────────┘
```

**Ngôn ngữ:** một cột đọc khoảng 68 kí tự, mục lục nổi bên cạnh, công tắc "Đọc lướt / Đọc sâu". Bôi đen đoạn bất kì hiện nút "Kể chuyện giúp mình".
```
┌──────────┬──────────────────────────────┐
│ Mục lục   │ [Đọc lướt ≈3′ | Đọc sâu ≈12′] │
│ • Định    │ Tiêu đề serif                 │
│   nghĩa   │ Đoạn văn dễ đọc …  [Kể chuyện]│
│ • Ví dụ   │ Góc phản biện nhanh           │
└──────────┴──────────────────────────────┘
```

**Âm nhạc – Nhịp điệu:** nền tối, các khối kính mờ, máy phát nổi ở đáy (giữ nguyên khi chuyển trang).
```
│ … nội dung …                                              │
╞═══════════════════════════════════════════════════════════╡
│ ▶ Podcast Bài 3 │ Mưa · Lo-fi · Binaural │ Vần điệu │ Âm lượng │
```

**Vận động – Tương tác:** thẻ lớn, nút có gờ, thanh XP và chuỗi ngày học luôn ở đầu.
```
│ Chuỗi 4 ngày · XP ▓▓▓▓▓░░ 120/200                         │
│ ┌──────────┐  ← Ôn lại      Đã nhớ →                        │
│ │ Flashcard │  Kéo – thả ghép cặp · Tình huống chọn nhánh     │
```

**Tương tác xã hội:** chia cột như Discord: bài học ở giữa, luồng thảo luận trực tiếp bên phải.
```
┌──────────────────────────┬─────────────────┐
│ Bài học / bài tập          │ Đang thảo luận   │
│                          │ • bài mới nhất…  │
│ Phòng học nhóm · Thăm dò   │ Thách đấu Quiz   │
│                          │ Bảng xếp hạng    │
└──────────────────────────┴─────────────────┘
```

**Nội tâm:** Focus Mode: ẩn thanh điều hướng (mở bằng nút Menu), tắt thông báo và hiệu ứng ăn mừng. Cột phải là Pomodoro và Nhật ký riêng.
```
┌──────────────────────────────┬────────────┐
│ Trước khi học: tự tin 1 2 3 4 5 │ 24:13      │
│ Nội dung (rất nhiều khoảng   │ Nhật ký     │
│ trắng)                       │ (tự lưu)    │
│ Sau khi học: tự tin 1 2 3 4 5   │             │
└──────────────────────────────┴────────────┘
```

**Thiên nhiên – Thực tiễn:** bo tròn mềm, màu đất; cây ảo mọc theo tiến độ, trò phân loại mẫu, thẻ "kiến thức ngoài đời".
```
│  Cây của bạn (lớn dần)     │ Phân loại mẫu: kéo tình huống vào   │
│                            │ [Nhị thức][Poisson][Chuẩn][Siêu bội]│
│  Thẻ: Poisson ↔ số cuộc gọi đến tổng đài trong 1 phút …        │
```

---

## 3. Thành phần tương tác nổi bật (UI Components)

Chung cho mọi chế độ:
1. **Thanh chuyển chế độ** (8 nút, `aria-pressed`, đi bằng phím Tab được).
2. **Check Vibe 30 giây**: hộp thoại từng bước, có thanh tiến độ; đồng hồ 30 giây chỉ để tham khảo, không ép.
3. **Kế hoạch hôm nay**: 2–4 việc vừa khít số phút đã chọn, mỗi việc ghi thời lượng.
4. **Nhãn thời lượng** trên mỗi tính năng và đầu mỗi trang.
5. **Bảng tóm tắt 1 trang (Cheat-sheet)**: công thức cả 7 bài, mẹo giải nhanh, khung tiểu luận / bài tập lớn, case study thực tế; in được.
6. **Mang sang thiết bị khác**: một đường link chứa chế độ, nhật ký, chuỗi ngày, cây ảo… (dữ liệu nằm sau dấu `#`, không gửi lên máy chủ). Mở link trên điện thoại là học tiếp.

Theo chế độ:

| Chế độ | Thành phần |
|---|---|
| Không gian | Infographic toàn môn (7 bài, mã màu); đồ thị nhị thức có thanh trượt n, p kèm đường cong chuẩn xấp xỉ; thẻ màu phân loại kiến thức; lối vào sơ đồ tư duy (bấm mở nhánh) và phòng mô phỏng |
| Logic | Hộp cát công thức (Bernoulli, Poisson, chuẩn, khoảng tin cậy, cỡ mẫu) tự nhập số; quy trình kiểm định bấm từng bước; ma trận so sánh phân phối (ưu/nhược, khi nào dùng); sơ đồ Nếu → Thì chọn công thức khoảng ước lượng / tiêu chuẩn kiểm định |
| Ngôn ngữ | Mục lục nổi tự sinh từ tiêu đề, đánh dấu mục đang đọc; công tắc Đọc lướt / Đọc sâu kèm số phút đọc; bôi đen để AI giải thích theo lối kể chuyện; góc phản biện (ngộ nhận thường gặp, bấm để lật) |
| Âm nhạc | Máy phát nổi; podcast tóm tắt từng bài bằng giọng AI (Gemini TTS, dự phòng giọng máy), công thức đọc thành lời; âm nền tổng hợp ngay trong trình duyệt (mưa, lo-fi, sóng binaural 10 Hz, cần tai nghe); thơ vần nhớ công thức |
| Vận động | Thanh XP và chuỗi ngày học; flashcard vuốt trái/phải (kèm nút và phím mũi tên); kéo – thả ghép phân phối với kì vọng/phương sai; tình huống giả lập chọn nhánh, xem hậu quả ngay |
| Xã hội | Luồng thảo luận trực tiếp (bài mới nhất trên diễn đàn, tự làm mới); phòng học nhóm (chủ đề diễn đàn có tiền tố "[Phòng học]"); thăm dò nhanh (đếm phiếu từ trả lời); thách đấu quiz 5 câu tính giờ, bảng xếp hạng |
| Nội tâm | Focus Mode; Pomodoro 25/5 có chuông nhẹ; nhật ký học tập riêng (tự lưu theo mã hồ sơ, chỉ trong trình duyệt); thanh tự tin trước và sau bài học, lịch sử thay đổi |
| Thiên nhiên | Cây ảo lớn lên theo số phần đã học; trò phân loại mẫu (kéo tình huống vào đúng phân phối); thẻ liên hệ quy luật tự nhiên và bối cảnh kinh tế – xã hội |

Trạng thái đều có: đang tải, rỗng (hướng dẫn cách bắt đầu), lỗi (nói rõ lỗi gì, cách thử lại), giảm chuyển động (`prefers-reduced-motion`).

---

## 4. Luồng trải nghiệm (từ lúc vào web đến khi xong 1 bài)

```
Mở /v2/ lần đầu
   │
   ▼
Check Vibe (30 giây) ──"Để sau"──► giao diện cổ điển, nút Check Vibe vẫn ở đầu trang
   │ 1. Hôm nay bạn thấy thế nào?  (hào hứng / bình thường / mệt / căng thẳng)
   │ 2. Mục tiêu?                  (qua môn / ôn thi gấp / hiểu sâu / làm bài tập lớn)
   │ 3. Bạn có bao lâu?            (10 / 25 / 45 / 90 phút)
   │ 4–5. Hai tình huống chọn cách học → điểm cho 8 loại trí tuệ
   ▼
Kết quả: "Hợp với bạn nhất: Âm nhạc – Nhịp điệu" (+ chế độ thứ 2 để thử)
   │  (căng thẳng → gợi ý Nội tâm; mệt → ưu tiên nghe; hào hứng → Vận động)
   ▼
Toàn bộ giao diện biến hình (màu, font, bố cục, công cụ) + Kế hoạch hôm nay 25 phút:
   ① Nghe podcast (≈ 6′)  ② Vần điệu công thức (≈ 4′)  ③ Mini-game (≈ 10′)  ④ Ghi lại (≈ 5′)
   │
   ▼
Học bài: Học lí thuyết → chủ đề Phân phối chuẩn (tính năng gốc, AI soạn bài)
   │  Không gian: hình vẽ lên trước │ Ngôn ngữ: đọc lướt/đọc sâu, bôi đen để hỏi
   │  Logic: sandbox kiểm chứng số ngay bên cạnh │ Nội tâm: chấm tự tin trước khi học
   ▼
Luyện: trắc nghiệm / flashcard / phân loại mẫu / thách đấu (tuỳ chế độ)
   │  Gia sư chấm theo 4 bước Polya, lỗi sai được ghi vào hồ sơ
   ▼
Hoàn thành phần học: +XP, chuỗi ngày +1, cây ảo lớn thêm, chấm tự tin sau bài
   │
   ▼
Đóng laptop → "Mang sang điện thoại" → mở link trên điện thoại khi đi xe buýt:
   cùng chế độ, nghe tiếp podcast, lướt flashcard
```

---

## Ghi chú triển khai

- Mã nguồn bản sao: `public/v2/`. Phần mới: `js/mi.js` (8 chế độ), `js/vibe.js`, `js/modebar.js`, `js/studio/*.js` (công cụ theo chế độ), `js/views/cheatsheet.js`, `css/modes.css`.
- Không dùng Three.js: các thành phần trực quan ở đây là đồ thị 2D và SVG; Three.js (khoảng 600 KB) sẽ làm chậm lần tải đầu, nhất là trên điện thoại, và trang chủ vừa được tối ưu khung hình. Sơ đồ tư duy 3D có sẵn vẫn giữ.
- Phòng học nhóm, thăm dò và thách đấu dựa trên diễn đàn có sẵn (chung với trang chính), nên là dữ liệu thật, không có số liệu giả.
- Không có tài khoản: "tự động lưu theo tài khoản" được hiểu là lưu theo mã hồ sơ học tập trong trình duyệt; đồng bộ sang máy khác bằng đường link.
