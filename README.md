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

Dữ liệu thật lưu ở khóa `ets-reading-2026-v1`: giữ srs/ans/days, thêm stars/notes/activity/plan/xp. Dữ liệu này chỉ ở trình duyệt hiện tại, chưa có tài khoản hoặc đồng bộ thiết bị.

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
