# ETS Reading 2026 — Modern EdTech

## Chạy và build

Yêu cầu Node.js 20.19+ hoặc 22.12+.

```sh
cd /Users/thevan/READING/site
npm install
npm run dev -- --port 3001
```

Mở http://127.0.0.1:3001/#/schedule. Bật **Xem thử 3.900 mục** để xem lịch mẫu đầy đủ màu sắc; chế độ xem thử được ghi nhớ trong tab. Mặc định dữ liệu thật và tiến độ đang có được giữ nguyên.

```sh
npm test
npm run build
npm run preview
```

`dist/` là bản website tĩnh có đầy đủ nội dung cũ. Cần dùng HTTP server/Vite, không mở index.html trực tiếp. `npm run data` hoặc `node build.js` ghép lại JSON nguồn theo quy trình ban đầu.

## Component và tích hợp

- `src/Sidebar.jsx` — Sidebar: toàn bộ menu cũ, icon Lucide, nút collapse, badge từ đến hạn và mục Lịch học từ. Collapse lưu trong localStorage; mobile dùng thanh menu cuộn ngang.
- `src/TopMotivationBar.jsx` — TopMotivationBar và PersistentChrome: streak, vòng mục tiêu hôm nay có link học tiếp, tổng từ đã thuộc. Hiển thị ở cả màn hình React lẫn các màn hình legacy.
- `src/Vocabulary.jsx` — VocabListView, thẻ hàng từ vựng, mastery ring, bộ lọc, Focus Mode, học nhanh từng từ hoặc 20 từ, modal chi tiết và ghi chú.
- `src/Flash.jsx` — FlashcardStudio, mặt trước/sau 3D, giọng US/UK, chip họ từ, SRS, Session Summary, XP, confetti và học tiếp 20 từ.
- `src/Quiz.jsx` — QuizArena: ba chế độ, phản hồi đúng/sai, nghĩa của bốn lựa chọn, kết quả và từ cần ôn.
- `src/Schedule.jsx` — StudyHeatmapView: chọn nhiều Test, giảm tải cuối tuần, phân bổ lịch, heatmap, tooltip, học bù, ba bước nhiệm vụ có progress và preview phát âm.
- `src/shared.jsx` — typography, bộ lọc, ring SVG, phát âm, highlight ví dụ và dữ liệu chuẩn hóa.
- `src/model.js`, `src/mock.js` — logic ngày địa phương, SRS, phân bổ có trọng số, streak, mock data.
- `src/ui.css`, `src/redesign.css` — Tailwind và hệ thống giao diện mới, responsive tại 580/820/1100/1500px, hỗ trợ prefers-reduced-motion.
- `src/main.jsx` — trạng thái học, lưu dữ liệu, gắn React và đồng bộ thanh động lực bằng sự kiện nội bộ `ets-progress`.

Bốn route React: `#/vocab`, `#/flash`, `#/vquiz`, `#/schedule`. Router `legacy-router.js` vẫn phục vụ Tổng quan, Ngữ pháp, Cấu trúc, Cụm từ, Mẫu câu, Đồng nghĩa Part 7 và Luyện đề; các trang này dùng hệ thống style và chrome mới. React unmount trước khi router cũ thay nội dung. `vite.config.js` sao chép `legacy-router.js`, `grammar.js`, `ets-2026-data.js`, `legacy-base.css` vào dist.

## Dữ liệu được bảo toàn

Không xóa hay rút gọn bất kỳ tệp JSON, dữ liệu câu hỏi, ngữ pháp, từ vựng hoặc tài liệu PDF nào. Dữ liệu từ trùng được hợp nhất theo cách cũ, giữ Test/Part và họ từ. 28 từ mẫu có thể bổ sung IPA/đồng nghĩa khi từ thực trùng khớp, không ghi đè câu ví dụ hoặc nghĩa gốc. Với từ chưa có thông tin bổ sung, UI báo rõ còn thiếu.

28 từ mẫu khác nhau có IPA, nghĩa, ví dụ tự biên soạn theo ngữ cảnh TOEIC, họ từ, đồng nghĩa và ghi chú cách dùng. Không tuyên bố ví dụ mẫu là trích nguyên văn đề ETS. Dữ liệu này mở rộng thành 3.900 thẻ ID độc lập để kiểm thử tải và phân bổ lịch; không phải 3.900 từ mẫu khác nhau. Heatmap demo có đúng 60 ngày, từ 29 ngày trước đến 30 ngày sau hôm nay, đủ ngày bỏ lỡ, bốn mức hoàn thành, hôm nay và tương lai. Tiến độ demo trong bộ nhớ tách khỏi dữ liệu thật và được khởi tạo lại khi tải trang hoặc quay từ legacy vào React.

Dữ liệu thật lưu ở khóa `ets-reading-2026-v1`: giữ srs/ans/days, thêm stars/notes/activity/plan/xp. Dữ liệu này nằm trong trình duyệt; nếu đã cấu hình Google Client ID thì có thể đăng nhập Google để đồng bộ lên Drive (xem mục bên dưới).

## Đăng nhập Google & đồng bộ Google Drive

Chạy hoàn toàn phía trình duyệt (không có backend), nên deploy tĩnh lên Vercel là đủ. Code nằm ở `src/cloud-sync.js` và nút trên thanh trên cùng là `src/CloudSync.jsx`.

- Mọi khóa localStorage `ets-*` (tiến độ từng bộ đề, ghi chú, lịch, luyện nghe, bài viết…) được gói vào file **`Toiect/toeic-lab-backup.json`** trong Drive của người dùng. Trong menu đồng bộ có nút *Mở file trên Drive* để xem nội dung và thời gian cập nhật. App xin quyền `drive.file`, quyền này chỉ cho app truy cập những file do chính app tạo. Có thể chuyển file sang thư mục khác nhưng **không được đổi tên file**. Hai khóa không đồng bộ vì chỉ dùng cho từng máy: `ets-voice-audio-v1` (cache âm thanh) và `ets-sidebar`.
- **Nhịp đồng bộ**, được thiết kế để không làm giật giao diện:
  - Mỗi lần ghi dữ liệu, app chỉ bật cờ "có thay đổi", rất nhẹ. Khoảng 30 giây sau thay đổi đầu tiên, app mới đẩy lên Drive, và hai lần đẩy luôn cách nhau ít nhất **5 phút**. Việc gom và đóng gói dữ liệu chỉ chạy khi trình duyệt rảnh (`requestIdleCallback`). Nếu dữ liệu không thật sự đổi (so bằng hash) thì app không tải lên.
  - Khi rời tab hoặc đóng trang, app đẩy ngay phần chưa lưu. Nếu lần đẩy đó không kịp, lần mở sau sẽ đẩy tiếp. Khi mất mạng, app chờ có mạng rồi mới đồng bộ.
  - App kiểm tra bản mới từ máy khác lúc mở trang và khi quay lại tab, các lần kiểm tra cách nhau ít nhất 10 phút.
  - **Không bao giờ tự tải lại trang khi đang học.** App chỉ tự áp dụng bản mới ngay lúc vừa mở trang, khi bạn chưa thao tác gì. Các trường hợp khác, nút đám mây hiện chấm xanh và menu có nút "Tải bản mới về".
  - Nếu cả hai bên cùng có thay đổi, menu sẽ hỏi giữ bản máy này hay bản trên Drive. App ghi đè cả bản, không trộn từng trường.
  - Các mốc thời gian là hằng số `PUSH_FIRST`, `PUSH_GAP` và `CHECK_GAP` ở đầu `src/cloud-sync.js`.
- Token Google hết hạn sau khoảng 1 giờ. Khi đó nút chuyển sang trạng thái cảnh báo, bấm "Đăng nhập lại" để đồng bộ tiếp. Lúc này mọi thay đổi vẫn được lưu trên máy.

### Cấu hình (làm một lần)

1. Vào [Google Cloud Console](https://console.cloud.google.com/), tạo hoặc chọn một project, rồi bật **Google Drive API** trong *APIs & Services → Library*.
2. Mở *OAuth consent screen*: chọn loại External, thêm scope `.../auth/drive.file`. Khi app còn ở chế độ Testing, thêm email người dùng vào *Test users*.
3. Mở *Credentials → Create credentials → OAuth client ID*, chọn loại **Web application**. Trong *Authorized JavaScript origins*, thêm `http://127.0.0.1:5173` (dev), `https://<tên-app>.vercel.app` và domain riêng nếu có. Không cần redirect URI.
4. Chạy local: tạo `.env.local` với nội dung `VITE_GOOGLE_CLIENT_ID=<client-id>.apps.googleusercontent.com`.
5. Trên Vercel, vào *Project → Settings → Environment Variables*, thêm `VITE_GOOGLE_CLIENT_ID`, rồi deploy lại. Biến này được nhúng lúc build nên phải redeploy sau khi đổi. `vercel.json` đã đặt sẵn framework Vite và thư mục `dist`.

Khi không có `VITE_GOOGLE_CLIENT_ID`, nút đồng bộ bị ẩn và app chạy như cũ.

## Kho từ vựng ETS 2026 được chọn tay

Bộ 2026 có 4.396 từ trong đề, nhưng kho học chỉ gồm các từ trong `src/vocab-keep-2026.js`: hay dùng trong đề hoặc công việc và đáng học. Từ quá cơ bản, quá hiếm hoặc trùng biến thể được bỏ khỏi thẻ nhớ, quiz, lịch và thống kê, nhưng vẫn tra được và vẫn hiện trong bài nghe. Từ đã gắn sao hoặc ghi chú luôn được giữ. Tiến độ đã lưu không bị xóa: thêm từ trở lại danh sách là tiến độ hiện lại.

## Bộ ETS 2027 (Listening & Reading)

Chọn **ETS 2027** ở ô bộ nội dung cuối thanh bên. Bộ này có 10 đề đủ 200 câu, bản dịch và giải thích lấy từ sách trong `src/TOEIC 2027`. Tiến độ lưu riêng (`ets-reading-ets-2027-v1`, `ets-listening-2027-v1`).

- **Tạo lại dữ liệu** (cần Python và PyMuPDF): `py -X utf8 tools/toeic2027/build.py`. Lệnh này đọc PDF (`reading.py`, `listening.py`) rồi ghi `ets-2027-data.js`, `src/reading/vi-2027/`, `src/listen/data-2027.json`, `src/listen/vi-2027/` và `src/LISTENING/img-2027/`. Đừng sửa tay các file này.
- **Kho từ vựng được chọn tay**: chỉ các từ trong `tools/toeic2027/vocab-keep.txt` (đáng học, hay gặp trong đề hoặc công việc) vào kho học. Muốn thêm bớt thì sửa file đó rồi chạy lại `build.py`.
- **Từ vựng không lặp lại ETS 2026**: từ đã có ở bộ 2026, hoặc chỉ khác số nhiều, -ed/-ing, gạch nối, không vào kho học. Các từ đó vẫn tra được và vẫn hiện trong từng bài nghe với nhãn "Đã có ở ETS 2026".
- **Audio** để nguyên trong `src/TOEIC 2027/…/t1…t10`. `vite.config.js` phục vụ tại `/listening/audio-2027/T01-32-34.mp3` và chép vào `dist` khi build (khoảng 390 MB). Thiếu thư mục này thì đề nghe vẫn mở được nhưng không có tiếng.
- Part 1–2 không có giải thích vì sách không có. Mục "Mẫu câu" cũng trống ở bộ này.

## Bộ 600 Essential Words

Chọn **600 từ TOEIC** ở ô bộ nội dung. Bộ này gồm 50 bài theo chủ đề (mỗi bài 12 từ và 14 câu Part 5–7) và 10 bài ôn tập. 27 bài (1, 12, 26–50) có thêm 9 câu nghe Part 1–4; các bài khác không có audio trong tài liệu nguồn. Tiến độ lưu riêng (`ets-reading-essential-600-v1`, `ets-listening-600-v1`).

- **Tạo lại dữ liệu**: `py -X utf8 tools/essential600/build.py` ghi `essential-600-data.js`. Nghĩa, phiên âm và bản dịch ví dụ sửa trong `tools/essential600/vocab1–3.txt` và `ex2-a/b.txt`; câu hỏi và giải thích sửa trong `reading.json`. Đừng sửa tay file sinh ra.
- **Bản dịch**: phần đọc ở `src/reading/vi-600/`, phần nghe ở `src/listen/vi-600/`.
- **Audio** đã cắt theo câu nằm ở `src/LISTENING/audio-600`, bản đọc từng từ ở `src/LISTENING/words-600` (thiếu bài 14 và 15, app dùng giọng đọc thường). Thư mục tài liệu gốc `src/600 Essential Words…` không cần khi chạy app.
- **Đáp án in sai trong sách** đã được sửa và ghi rõ trong phần giải thích: bài 1 (câu nghe 2, sách in đáp án không hợp nghĩa nên chọn câu hợp lý nhất), bài 14 (câu 10, 11, 12, 14, 15), bài 19 (câu 13, 14, 15), bài 35 (câu nghe 1), bài 41 (câu nghe 6), bài 43 (câu nghe 9), bài 46 (câu 18), bài 48 (câu nghe 3).

## Hành vi học tập

- Focus Mode ẩn nghĩa bằng blur; hover, bàn phím hoặc chạm hé lộ. Các thông tin từ, ví dụ, họ từ vẫn có trong chi tiết.
- Phát âm dùng SpeechSynthesis, chọn giọng en-US/en-GB nếu thiết bị có. Sóng âm phản hồi thao tác; chất lượng và giọng phụ thuộc trình duyệt/hệ điều hành.
- Space lật thẻ, R nghe lại, 1/2/3 đánh giá sau khi lật. Mặt không hiển thị được đặt inert. Modal dùng dialog để giữ focus và hỗ trợ Escape.
- Quên: 10 phút. Hơi nhớ: 1 ngày. Đã thuộc: từ 4 ngày, tăng theo mức SRS trước đó. XP tương ứng 5/10/15. Tỷ lệ ở tổng kết flashcard là tỷ lệ **tự đánh giá đã thuộc**, không phải độ chính xác đã được kiểm tra. Quiz hiển thị độ chính xác thực.
- Sai quiz lập tức đưa từ về Cần ôn tập. Không hiển thị gợi ý nghĩa ở chế độ điền từ.
- Tạo lịch chia toàn bộ ID đúng một lần, khoảng ngày bao gồm hai đầu, tối đa 1.096 ngày. Chế độ đều chênh tối đa 1 từ/ngày; chế độ cuối tuần dùng trọng số 0,5 vào T7–CN, 1 vào các ngày khác, làm tròn có kiểm soát.
- Chọn nhiều Test lấy hợp của nhóm và không nhân đôi từ xuất hiện ở nhiều đề. Thay thiết lập cần nhấn Áp dụng lịch học; heatmap luôn thể hiện lịch đang áp dụng. KPI mới/ngày là trung bình làm tròn lên; mục tiêu thực từng ngày nằm trong lịch, đặc biệt khi giảm tải cuối tuần.
- KPI ôn/ngày là gợi ý chia đều số từ đang tồn đọng, không phải dự báo SRS tương lai. Số từ đến hạn ở ngày khác dựa vào SRS hiện tại, không phải ảnh chụp lịch sử.
- Ngày quá khứ không học có màu đỏ. Ngày học một phần giữ màu xanh theo mức hoàn thành và có nút Học bù nếu còn từ chưa học; hôm nay có viền pulse xanh. Chọn ô bằng click hoặc bàn phím để xem nhiệm vụ.
- Học bù hoặc học trước luôn ghi vào ngày thực học, không sửa lịch sử ngày quá khứ. Học từ mới bỏ qua những ID đã có trong nhật ký học. Nút ôn mở tối đa 100 thẻ một lượt để tránh phiên quá dài; số đến hạn vẫn hiển thị tổng.
- Mục tiêu hôm nay trên thanh trạng thái mở các từ còn lại theo lịch (hoặc 20 từ mới nếu chưa có lịch). Session Summary cho phép bắt đầu phiên 20 từ khác.

## Kiểm tra

`npm test` kiểm tra phân bổ 3.900 ID, số ngày và ngày nhuận, SRS, bảo toàn tham chiếu nguồn, giảm tải cuối tuần, dữ liệu demo 28 từ/60 ngày và trạng thái tiến độ rỗng. Đã kiểm tra các luồng học một từ → tổng kết → học tiếp, quiz sai, áp dụng giảm tải, học bù và điều hướng legacy trên trình duyệt; kiểm tra responsive 1440px và 390px.

## Tối ưu cuộn dọc trên PC (1366 × 768)

Đợt rà soát bổ sung kiểm tra 10 mục điều hướng và trạng thái học/đáp án/tổng kết. Tổng quan, thiết lập Flashcard, thiết lập Quiz, hai mặt flashcard, tổng kết flashcard/quiz, phản hồi quiz và bài làm Part 6–7 đã được đo trực tiếp trên trình duyệt. Mục tiêu là để nút thao tác chính trong vùng nhìn thấy; không dùng khóa cuộn toàn trang hoặc cắt nội dung.

- Thiết lập Flashcard chia hai cột; banner giới thiệu không đẩy nút bắt đầu xuống cuối trang.
- Quiz dùng lưới hai cột cho đáp án và phần giải thích trên PC.
- Các bộ Cấu trúc/Cụm từ/Mẫu câu phân trang 6 mục, tìm kiếm và lọc áp dụng trên toàn bộ bộ dữ liệu. Part 7 có tìm kiếm, lọc Test và 6 dòng/trang.
- Vocabulary mặc định 8 từ/trang, có thể chọn 20/40; phân trang nằm phía trên và sticky. Vẫn cuộn tự nhiên khi đọc các hàng từ có nhiều thông tin.
- Trang danh mục ngữ pháp dùng bốn cột từ 1280px; bài ngữ pháp giữ đầy đủ quy tắc, ví dụ và liên kết luyện tập, nên vẫn cuộn khi nội dung dài.
- Part 6–7 chia bài đọc và đáp án thành hai cột. Chỉ khung bài đọc dài cần cuộn riêng; giữ đầy đủ tất cả tài liệu của bộ câu hỏi, không chia mỗi tài liệu thành nhiều khung cuộn lồng nhau.
- Chuyển màn hình React hoặc mở/đóng phiên học đưa trang về đầu, tránh giữ vị trí cuộn của danh sách trước đó.

## Luyện đề, dropdown và tra từ tại chỗ

- Luyện đề mặc định Test 1 và toàn bộ phạm vi đã chọn. Chọn Test 1 + Part 5 lấy đủ 30 câu (101–130); Part 6 có 16 câu; Part 7 có 54 câu. Preview hiển thị tổng và số câu từng Part trước khi bắt đầu.
- Ba thẻ luyện nhanh mở toàn bộ Part 5/6/7 của Test đang chọn; không chịu giới hạn số câu tùy chỉnh hay bộ lọc chủ đề. Làm trọn Test lấy đủ 100 câu, sắp xếp theo số câu gốc. Có chế độ tùy chỉnh số câu và ôn sai trong đúng phạm vi.
- Xáo trộn theo nhóm để giữ câu cùng đoạn Part 6/7 liền nhau. Trong bài có nút Chọn lại phạm vi, nút Tra từ và phím Ctrl/⌘+K. Bấm mục Luyện đề khi đang làm cũng trở về thiết lập.
- `DropdownLayer.jsx` thay menu hệ điều hành bằng popover tùy biến dùng chung cho các select: tìm kiếm khi nhiều lựa chọn, dấu chọn, trạng thái disabled, Arrow/Home/End/Enter/Escape. Select gốc giữ giá trị và sự kiện input/change để tương thích React lẫn legacy.
- `WordLookup.jsx` là modal độc lập với root bài học: không thay route, không tạo lại phiên làm bài. Truy cập từ thanh trên cùng, Ctrl/⌘+K hoặc bôi đen văn bản trong main rồi chọn Tra từ.
- `lookup-model.js` kiểm tra thư viện thật của 10 Test trước. Khớp chính xác hiển thị dữ liệu nguồn và không gọi API dịch; có gợi ý từ liên quan, kể cả dạng số nhiều đơn giản, để người học chọn mục từ gốc.
- Nếu không có mục từ khớp, chỉ khi nhấn **Dịch từ này sang tiếng Việt** mới gửi từ/cụm từ trong ô tra cứu tới MyMemory EN→VI. Không gửi cả đoạn bài đọc hoặc dữ liệu tiến độ. Bản dịch là tham khảo, không tự ghi đè hay thêm vào dữ liệu gốc.
- Adapter dịch có timeout 12 giây, hủy request khi đổi truy vấn/đóng modal, cache kết quả trong bộ nhớ và thông báo lỗi mạng/hạn mức. Cần kết nối Internet và phụ thuộc hạn mức MyMemory; tra thư viện vẫn hoạt động khi không có mạng. Không cần API key với endpoint công khai này. Tài liệu: https://mymemory.translated.net/doc/spec.php
- Đã kiểm tra thực tế: Test 1/2 full Part 5 mở 30 câu, tùy chỉnh 5 câu, dropdown trên trang legacy và React, lookup inventory từ thư viện, bôi đen attendees từ câu hỏi, dịch photosynthesis → sự quang hợp, giữ nguyên câu 101 sau khi đóng tra từ.

## Chế độ bộ nội dung từ English 2

Bộ chọn **BỘ NỘI DUNG** ở đầu sidebar chuyển giữa ETS Reading 2026 và các Collection. Các chế độ dùng chung UI từ vựng, flashcard, quiz, lịch học, luyện đề và tra từ; dữ liệu hiện hành được chọn trước khi khởi tạo cả hai router.

- **ETS 2026**: giữ nguyên 3.900 từ, 10 Test và 1.000 câu.
- **TOEIC LR Collection 1**: nhập từ `English 2/toeic-web/data.js`, đủ 966 từ, 10 Test và 1.000 câu (mỗi Test 30 Part 5 / 16 Part 6 / 54 Part 7). Giữ IPA, từ loại, họ từ, ví dụ và bản dịch ví dụ, metadata nguồn, toàn bộ đáp án/giải thích và bản dịch bài đọc. Các đoạn HTML nguồn được lưu dưới trường sourceHtml/explanationHtml nhưng hiển thị bằng text đã làm sạch, không chạy script/tracking trong các trang STUDY4 lưu kèm.
- **Collection 3 — bản một phần**: nguồn riêng trong English 2 chỉ có Test 2, 46 câu Part 5–6; không có Part 7 hay bộ từ vựng biên soạn. UI ghi rõ giới hạn và khóa các lựa chọn không có dữ liệu. Không sao chép câu/từ của bộ khác để giả lập phần thiếu.

Chạy lại import:

```sh
npm run import:collections
```

`tools/import-collections.cjs` tạo `collections-data.js`. `source-mode.js` chọn nguồn từ query `?collection=collection-1` / `?collection=collection-3` hoặc lựa chọn đã lưu. `ets-2026-data.js` gốc và mọi tệp trong English 2 không bị sửa. Build sao chép đủ hai script mới vào dist.

Tiến độ lưu riêng: ETS tiếp tục dùng `ets-reading-2026-v1`, Collection 1 dùng `ets-reading-collection-1-v1`, Collection 3 dùng `ets-reading-collection-3-v1`. Đổi bộ tải lại ứng dụng ở route hiện tại, không chuyển hoặc xóa tiến độ của bộ cũ. Mock được tắt khi dùng bộ chọn nguồn.

### Từ trùng giữa hai bộ

Có **572 từ cùng mục từ** giữa ETS 2026 và Collection 1. So sánh chuẩn hóa Unicode, chữ thường và khoảng trắng; chỉ đếm xuất hiện ở hai bộ khác nhau, không coi lặp nhiều Test trong một bộ là trùng giữa mode. Không ghép dạng số ít/số nhiều hoặc từ gần nghĩa một cách suy đoán.

- Tô nền/viền tím nhạt trên Vocabulary Row Card và thêm nhãn **Trùng giữa các bộ** kèm ETS 2026 + Collection 1.
- Bộ lọc cùng tên xem riêng 572 từ này trên cả hai mode.
- Nhãn cũng có ở modal chi tiết, flashcard và tra từ.
- Nghĩa, ví dụ, nguồn và tiến độ của mỗi mode vẫn tách riêng. Highlight không tự đánh dấu từ đã học ở bộ còn lại.

Kiểm tra bổ sung: xác nhận 966 mục từ/1.000 câu, số câu từng Part, bản dịch bài đọc, Collection 3 có đúng 46 câu, nhận diện từ trùng và tách namespace tiến độ. Đã thử đổi mode qua dropdown trên trình duyệt, mở Collection 1 Part 5 từ câu 101 và Part 6 từ câu 131, xem bản dịch, lọc 572 từ trùng ở cả ETS và Collection 1, kiểm tra Part 7 bị khóa ở Collection 3.
# toiec-lab

## Luyện nghe & chép chính tả (`#/listening`)

Dựa trên bộ ETS 2026 LC trong `src/LISTENING` (10 đề, 540 file mp3, sách đề và sách transcript bản scan).

- `src/Listening.jsx`, `src/listening.css` — trang tổng (chọn Test/Part, lọc **theo chủ đề** xuyên 10 đề, tiến độ, bài ngẫu nhiên, học tiếp) và màn một bài gồm trình phát (tốc độ 0.6–1.3×, lùi/tiến 3 giây, lặp) với bốn tab:
  - **Nghe & trả lời**: Part 1 có ảnh, Part 2 ẩn câu hỏi như đề thật, Part 3–4 có câu hỏi in sẵn và hình “Look at the graphic”. Sau khi chấm có thể nghe lại từng phương án.
  - **Chép chính tả**: từng câu được căn thời gian tự động; ba mức *Điền từ · dễ* (ẩn ~25% từ có nghĩa), *Điền từ · khó* (~55%), *Chép cả câu* (so khớp từng từ: đúng / sai / thiếu / thừa, chấp nhận “I'm” = “I am”, “5” = “five”). Phím tắt: `Enter` kiểm tra/câu tiếp, `Ctrl+Space` hoặc `Shift+Enter` nghe lại câu, `Ctrl+↑/↓` đổi câu.
  - **Từ vựng**: các từ/cụm từ trong ô “어휘” của sách transcript, kèm loại từ, nghĩa tiếng Việt, phát âm, câu chứa từ trong bài (tô sáng, bấm để nghe đúng câu đó trong audio) và chế độ ẩn nghĩa để tự kiểm tra.
  - **Transcript**: bấm câu để nghe đúng đoạn đó, câu đang phát được tô sáng, kèm đáp án; bôi đen để tra từ.
- `src/listen/model.js` (+ `model.test.js`) — tách câu, căn thời gian câu theo khoảng lặng của audio (Web Audio + quy hoạch động theo độ dài câu), chấm chính tả, chọn từ ẩn.
- `src/listen/data.json` — 1.000 câu hỏi/10 đề (transcript, phương án, đáp án, tên file audio, ảnh, chủ đề). Được nạp lười thành chunk riêng khi mở trang.
- `src/listen/vocab.json` — ~1.850 từ vựng phần nghe theo từng bài (`{ "T01-32-34": [{ w, pos, vi, ex }] }`). `src/shared.jsx` gộp vào kho từ chung khi đang dùng bộ ETS 2026 (qua `src/listen/vocab-merge.js`), nên từ nghe xuất hiện ở Từ vựng / Flashcard / Quiz với Part 1–4; chi tiết từ có liên kết “Gặp trong bài nghe”.
- `src/listen/topic.js` — chủ đề bài nghe dùng chung bộ chủ đề của `src/topics.js`; nhãn lấy từ dữ liệu (gán tay), không có nhãn thì chấm theo từ khóa.
- Tiến độ lưu ở `localStorage["ets-listening-v1"]`.
- `vite.config.js` phục vụ `src/LISTENING/Audio/Audio` và `src/LISTENING/img` tại `listening/audio/…`, `listening/img/…` (có hỗ trợ Range để tua) và chép sang `dist/listening/` khi build (~390 MB).

### Tạo lại dữ liệu từ PDF

Hai PDF là bản scan nên dữ liệu được OCR bằng Windows OCR (en-US). Quy trình nằm trong `tools/listening/` (cần Windows, Python 3 và PyMuPDF; thư mục làm việc mặc định `tools/listening/.work`):

```sh
py -m pip install --target tools/listening/.work/pylib pymupdf
set PYTHONPATH=tools/listening/.work/pylib
py tools/listening/render_cols.py "src/LISTENING/TRANSCRIPT.pdf" tools/listening/.work/cols
py tools/listening/render_cols.py "src/LISTENING/LISTENING ETS 2026.pdf" tools/listening/.work/qcols
powershell -ExecutionPolicy Bypass -File tools/listening/ocr.ps1 -Dir tools/listening/.work/cols -Out tools/listening/.work/ocr
powershell -ExecutionPolicy Bypass -File tools/listening/ocr.ps1 -Dir tools/listening/.work/qcols -Out tools/listening/.work/qocr
py tools/listening/parse.py    # transcript → câu, lượt thoại, đáp án (màu hồng + bảng đáp án)
py tools/listening/qparse.py   # sách đề → bù câu hỏi/phương án, cắt ảnh Part 1 và hình minh hoạ
py tools/listening/vocab.py    # ô “어휘” (nhận diện nhãn hồng trong ảnh) → .work/vocab_raw.json
py tools/listening/build.py    # gộp → src/listen/data.json + src/listen/vocab.json
```

`build.py` có bảng `PATCH_Q` sửa tay 4 chỗ OCR không đọc được; `parse.py` in ra các mục còn thiếu để kiểm tra.

OCR en-US không đọc được nghĩa tiếng Hàn trong sách, nên nghĩa tiếng Việt lấy từ dữ liệu ETS/Collection sẵn có; từ chưa có nghĩa hoặc nghĩa không hợp ngữ cảnh nghe được soạn trong `tools/listening/vocab_vi.json` (ưu tiên hơn dữ liệu sẵn có; giá trị `null` = bỏ mảnh OCR lỗi, chuỗi = sửa chính tả). Chủ đề gán tay nằm trong `tools/listening/topics_p12.json` (Part 1–2) và `topics_p34.json` (Part 3–4).
