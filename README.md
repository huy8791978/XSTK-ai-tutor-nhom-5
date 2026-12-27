# AI Classroom — Gia sư AI môn Xác suất Thống kê

Web tĩnh (HTML/CSS/JS, không cần build) chạy trên **Cloudflare Workers (miễn phí)**. Worker làm proxy tới **Gemini, model mới nhất trước (`gemini-helium`)** (hết lượt hoặc lỗi thì tự chuyển ngầm sang model khác): API key chỉ nằm ở server (lấy từ GitHub Secret), trình duyệt không bao giờ thấy key.

## Tính năng

| Mục trên menu | Nội dung |
|---|---|
| **Gia sư chấm bài** | Bài làm bằng ảnh, PDF hoặc **viết tay trên bảng (iPad / Apple Pencil)**. Nút **Cập nhật barem điểm** để AI chấm đúng barem của giáo viên. Nút **Chiến lược giải** (không lộ đáp án), **Chấm điểm**, **Lời giải chi tiết**. |
| **Lộ trình 7 bài** | 7 bài của đề cương theo thứ tự, mỗi bài có mức Chưa học → Đã thử → Nắm được → Thành thạo → Vững. Mức chỉ tăng bằng bài kiểm tra 5 câu trộn dạng, làm kém thì xuống một mức. Khác với kế hoạch 2 tuần trong Hồ sơ (AI viết từ lỗi sai). |
| **Học lí thuyết** | Một khái niệm qua 4 bước: Trải nghiệm → Hình thành định nghĩa → Củng cố (có chấm) → Vận dụng. |
| **Học định lí** | Trải nghiệm để dự đoán → Hình thành định lí (giả thiết, kết luận, luận cứ, chứng minh, cấu trúc logic) → Củng cố → Vận dụng. |
| **Bài tập tự luận** | Tạo ngẫu nhiên 5 bài (hoặc 5 bài tương tự một bài mẫu). Mỗi bài có **4 nút bước giải toán**: Tìm hiểu đề → Chương trình giải → Trình bày (chấm bài, viết bảng) → Kiểm tra & nghiên cứu (lời giải, bài tương tự). |
| **Bài tập trắc nghiệm** | 5 câu, chấm ngay. Cũng đi qua 4 bước giải toán; nút **Hỏi AI: vì sao?** để hỏi lại đáp án. |
| **Vấn đáp** | Hỏi lí thuyết theo 4 giai đoạn, chấm từng câu, tổng kết lỗ hổng kiến thức và sai lầm. |
| **Hỏi đáp giọng nói** | Bấm micro, hỏi bằng giọng nói; AI trả lời bằng chữ và đọc thành tiếng. Bài nhiều công thức thì viết lên bảng. Nếu không nghe rõ / chưa hiểu, AI nói và hiện: *"Vì tôi nghe không rõ, nghe được hoặc chưa hiểu rõ ý của bạn, bạn hãy nhập đề bài hoặc đáp án hoặc câu trả lời của bạn dưới đây."* rồi đưa bạn tới ô nhập. Mọi ô nhập khác cũng có nút **Nói** để đọc chính tả. |
| **Thống kê lỗi sai** | Thống kê câu sai theo vấn đáp, trắc nghiệm, tự luận, chấm bài…; lọc theo từng mục; AI nhận định chung và hướng khắc phục. |
| **Bản đồ tư duy** | Bản đồ toàn môn + AI vẽ theo chủ đề; thu/mở nhánh, kéo, phóng to. |
| **Diễn đàn XSTK** | Đăng câu hỏi, trả lời, lọc theo chủ đề, gõ công thức; người viết xoá được bài của mình. Lưu trên server (Durable Object, miễn phí). |
| **Hồ sơ học tập** | Điểm, nhật kí, AI đề xuất lộ trình 2 tuần; xuất/nhập hồ sơ. |

Nút **EN / VI** ở góc trên đổi toàn bộ giao diện sang tiếng Anh, và AI trả lời bằng tiếng Anh.

Mọi ô nhập văn bản đều có nút **Nhập công thức**: mở bàn phím toán (MathLive) với trang **XSTK** gồm các mẫu P(A|B), E(X), D(X), tổ hợp, chỉnh hợp, phân số, mũ, căn, tổng, tích phân, x̄, chữ Hy Lạp…; bấm mẫu rồi chỉ cần điền giá trị vào các ô, bấm **Chèn vào bài**. Lời giải có thêm khung **Bấm máy CASIO fx-580VN X** từng bước. Chân trang luôn nhắc: nội dung do AI tạo, cần đối chiếu đề cương hoặc hỏi giáo viên. Các ví dụ có **biểu đồ minh hoạ** (nhị thức, Poisson, chuẩn có tô vùng, Venn, biểu đồ cột) và **bảng Galton** động.

## Triển khai (khoảng 10 phút)

1. **Đưa code lên GitHub**: tạo repo mới, rồi chạy:
   ```bash
   git init && git add . && git commit -m "XSTK AI" && git branch -M main && git remote add origin https://github.com/<ban>/<repo>.git && git push -u origin main
   ```
2. **Tạo tài khoản Cloudflare** (miễn phí) tại https://dash.cloudflare.com.
   - *My Profile → API Tokens → Create Token →* mẫu **Edit Cloudflare Workers** → tạo và chép token.
   - Chép **Account ID** (trang Workers & Pages, cột phải).
3. **Lấy Gemini API key** tại https://aistudio.google.com/apikey.
4. **Thêm 3 secret** ở GitHub repo → *Settings → Secrets and variables → Actions → New repository secret*:
   - `CLOUDFLARE_API_TOKEN`
   - `CLOUDFLARE_ACCOUNT_ID`
   - `GEMINI_API_KEY`
5. Vào tab **Actions** → chạy workflow *Test & Deploy* (hoặc push lên `main`). Workflow chạy test, deploy, và đẩy `GEMINI_API_KEY` vào Worker dưới dạng secret mã hoá.
6. Trang chạy tại `https://xstk-ai.<subdomain>.workers.dev`.
7. **Mật khẩu giảng viên kiểm duyệt diễn đàn**: Cloudflare → *Workers & Pages → xstk-ai → Settings → Variables and Secrets → Add* → loại **Secret**, tên `MODERATOR_PASSWORD`, giá trị là mật khẩu bạn chọn. Chưa đặt thì nút đổi vai trò báo "Máy chủ chưa đặt mật khẩu giảng viên". Đổi mật khẩu là mọi giảng viên đang đăng nhập bị đăng xuất; phiên giảng viên tự hết hạn sau 12 giờ; nhập sai 5 lần thì khoá 15 phút.

### Quay về bản trước khi site hỏng (rollback)
1. **Quay lại ngay, khoảng 1 phút:** Cloudflare → *Workers & Pages → xstk-ai → Deployments*, chọn bản chạy tốt gần nhất → *Rollback*. Cả mã worker, giao diện và các biến trong `wrangler.toml` trở về bản đó.
2. **Sửa cả trên GitHub**, nếu không lần push kế tiếp (kể cả của workflow podcast) sẽ đưa bản lỗi trở lại: `git revert <mã commit lỗi>` rồi `git push`. Test chạy lại và deploy bản đã lùi.
3. **Kiểm tra:** mở trang, hỏi AI một câu, mở Diễn đàn.

Rollback không đụng tới dữ liệu diễn đàn và các bộ đếm (Durable Object). Cloudflare không cho rollback qua một bản có `[[migrations]]` mới trong `wrangler.toml`; khi đó dùng bước 2.

### Đổi tên miền
- **Tên miền riêng**: Cloudflare → *Workers & Pages → xstk-ai → Settings → Domains & Routes → Add → Custom domain*. Tên miền phải dùng DNS của Cloudflare (thêm site miễn phí, đổi nameserver ở nhà đăng kí).
- **Đổi đuôi workers.dev**: sửa `name = "xstk-ai"` trong `wrangler.toml` rồi push.

## Giới hạn tần suất (nhiều người dùng cùng lúc)

Mọi yêu cầu đi qua **một Durable Object toàn cục**, nên các giới hạn là chính xác cho cả hệ thống:

| Biến (`wrangler.toml` → `[vars]`) | Mặc định | Ý nghĩa |
|---|---|---|
| `LIMIT_RPM` / `LIMIT_RPD` | 5 / 20 | Yêu cầu/phút và mỗi ngày cho **mỗi** model mạnh (ngày đặt lại lúc 0h giờ Thái Bình Dương, giống Google) |
| `LIMIT_LITE_RPM` / `LIMIT_LITE_RPD` | 14 / 480 | Như trên, cho mỗi model Lite |
| `LIMIT_TPM` | 225000 | Token/phút (ước tính trước, hiệu chỉnh theo số token thật Gemini trả về) |
| `LIMIT_PER_PERSON_RPM` | 6 | Yêu cầu/phút cho mỗi người (mỗi trang đang mở có một mã ngẫu nhiên) |
| `LIMIT_PER_IP_RPM` / `LIMIT_PER_IP_RPD` | 50 / 700 | Yêu cầu/phút và số lần gọi model/ngày cho cả một mạng (IP). Một lớp dùng chung Wi-Fi có chung một IP; mã của trang có thể giả được nên đây mới là mức trần thật |
| `FORUM_PER_PERSON_RPM` / `FORUM_PER_IP_RPM` | 5 / 30 | Số bài/trả lời mỗi phút trên diễn đàn, cho mỗi người / cả mạng |
| `LIVE_PER_PERSON` / `LIVE_PER_IP` / `LIVE_PER_IP_RPD` | 2 / 15 / 150 | Cuộc trò chuyện giọng nói mở cùng lúc cho mỗi người / cả mạng, và số cuộc mỗi ngày cho cả mạng |
| `LIVE_MAX_MINUTES` | 20 | Độ dài tối đa của một cuộc trò chuyện giọng nói |
| `GEMINI_TTS_MODELS` | 3.8 → 3.1 → 2.5 | Các mô hình đọc giọng (giọng nam/nữ thật), thử từ mới đến cũ: mô hình nào hết lượt thì dùng mô hình kế tiếp; hết cả thì dùng giọng của máy |
| `LIMIT_TTS_RPM` / `LIMIT_TTS_RPD` | 12 / 40 | Giới hạn riêng cho đọc giọng (tính chung các mô hình TTS), không ăn vào lượt AI trả lời |

Khi vượt giới hạn, người dùng thấy thông báo tiếng Việt và nút tự đếm ngược tới lúc thử lại. Các số này theo hạn mức **gói miễn phí** của Google AI Studio (https://aistudio.google.com/rate-limit, xem ngày 27/12/2026), tổng cộng khoảng 1100 lượt gọi AI mỗi ngày. Bật thanh toán thì tăng các số này theo bảng hạn mức mới, và sửa câu về gói miễn phí trong `chinh-sach.html` và `consent.js` (cả hai bản). Gói Google AI Pro của ứng dụng Gemini không làm tăng hạn mức API. Danh sách model (mạnh → yếu) nằm ở biến `GEMINI_MODELS`; giới hạn được đếm riêng cho từng model. Model trả lời chậm quá 8 giây (bài dài: 20 giây) thì model kế tiếp được hỏi song song, ai xong trước dùng câu của model đó, và model chậm bị bỏ qua 10 phút. Model Lite dễ tính sai khi suy luận ít, nên với bài có tính toán nó chỉ vào sau 20 giây (bài dài: 45 giây) hoặc khi các model mạnh đều không trả lời được, và luôn suy luận ở mức cao; riêng dịch thuật thì hỏi model Lite trước. Thời gian của từng model nằm trong header `Server-Timing` của `/api/ai`.

## Bảo mật

- Key chỉ tồn tại trong GitHub Secret và Worker secret; không có trong mã nguồn hay trình duyệt.
- Trình duyệt chỉ gửi **tên tác vụ + dữ liệu**; prompt được dựng ở server, nên không thể dùng key như chatbot tuỳ ý.
- Proxy từ chối yêu cầu từ trang khác (kiểm tra `Origin`), giới hạn kích thước tệp (ảnh/PDF ≤ 10 MB, tối đa 3 tệp).
- Hồ sơ học tập chỉ lưu trong trình duyệt (localStorage) của người dùng.

## Phát triển cục bộ

```bash
npm install
```
```bash
echo GEMINI_API_KEY=your-key > .dev.vars
```
```bash
npx wrangler dev
```
Cảnh 3D (lồng cầu, bàn Galton) viết bằng React và three.js trong `lab/`. Sửa xong thì chạy `npm install` rồi `npm run build:lab` và commit cả `public/lab/`; test sẽ báo nếu quên. Phần còn lại của trang không cần build.

Chạy test: `npm test` (Node 20+). Kiểm tra trang trong Chrome thật, AI trả lời giả: `npm ci` rồi `npm run test:browser` (cần Node 22 và Chrome); bài này đỏ thì GitHub Actions không deploy. Không có Node: phục vụ thư mục gốc bằng bất kì web server tĩnh nào và mở `/tests/browser.html`.

## Cấu trúc

```
public/            giao diện (index.html, css/, js/, js/views/)
v1/                bản đầu tiên của trang: giữ lại để tham khảo, không đưa lên web
worker/index.js    proxy Gemini + Durable Object giới hạn tần suất
worker/limits.js   logic RPM/TPM/RPD (thuần, có test)
worker/prompts.js  prompt theo quy trình sư phạm (Polya; Trải nghiệm → Vận dụng)
tests/             test node:test (+ trình chạy trên trình duyệt)
.github/workflows/deploy.yml   test + deploy khi push main
```
