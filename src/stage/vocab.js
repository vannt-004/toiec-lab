import { planLine } from "./actions.js";

// Chọn hoạt cảnh cho một từ vựng (thẻ ghi nhớ). Chỉ lấy hình ĐÚNG NGHĨA của từ, không đoán theo câu ví dụ
// (câu ví dụ nhắc nhiều thứ khác → dễ ra hình lạc đề):
//   1. chính từ tiếng Anh khớp luật của sân khấu (salary → đồng xu, shipment → xe tải…)
//   2. nghĩa tiếng Việt khớp bảng VI (quản lý → nhóm người, vận chuyển → xe tải, bánh → đồ ăn…)
//   3. hoạt cảnh khái niệm cho từ trừu tượng (concepts.js): tăng, giảm, kết nối, chọn, suy nghĩ… — theo từ
//      tiếng Anh (gốc từ) rồi theo nghĩa tiếng Việt
//   4. còn lại: chữ động ("word") — chính từ đó hiện ra từng chữ. Vì vậy mọi từ đều có hình.

// cụm nghĩa tiếng Việt phải đứng thành từ riêng
function viRe(alts) {
  return new RegExp(`(?:^|[\\s,;(/])(?:${alts})(?=$|[\\s,;)/.])`, "g");
}
// danh từ cụ thể bổ sung cho các hoạt cảnh sẵn có (đồ ăn, nhà cửa, cây cỏ, âm nhạc, tranh ảnh, giấy tờ, quần áo…)
const EXTRA = {
  food: "bánh|tiệm bánh|bánh nướng|quả|trái cây|hải sản|mứt|kem|dinh dưỡng|nướng|muỗng|khay|bát|đĩa|gia vị|nước sốt|ngũ cốc|rau|thịt|cá|sữa|bơ|trà|rượu|nước ép",
  building: "công ty|doanh nghiệp|tập đoàn|ban công|sân hiên|máng xối|tường|bức tường|mái|lợp mái|ngói|gạch|gạch ốp|lò sưởi|tủ|kệ|hệ kệ|ghế|ghế băng|cửa sổ|cầu thang|sàn|trần|nền|phòng thí nghiệm|sân vận động|bến cảng|địa danh|di sản",
  nature: "thực vật|nông trại|nông sản|hoa|cỏ|cỏ dại|bãi cỏ|lá|tán lá|củi|gỗ|đất|địa hình|khí hậu|bão|tuyết|dọn tuyết|nắng|gió|núi|sông|rừng|thu hoạch|oải hương|mặt trời|địa nhiệt|thuốc trừ sâu",
  show: "nhạc|âm nhạc|nhạc công|ban nhạc|vĩ cầm|đàn|jazz|khiêu vũ|vũ đạo|diễu hành|tranh|tranh tường|tranh ghép|ảnh|ảnh ghép|chân dung|đồ họa|phác thảo|minh họa|logo|biểu tượng|áp phích|hoạt hình|màu|sắc thái|quay video|tiếng cười|hư cấu|giai thoại|văn hóa",
  docs: "tạp chí|sách|sách giáo khoa|ấn phẩm|báo chí|thông cáo|tiểu sử|phụ lục|ghi chú|danh thiếp|phiếu|nộp|soạn thảo|tiêu chí|thủ tục|nghị quyết|định dạng|bằng|bằng cấp|cử nhân|chứng từ|biên lai",
  cart: "siêu thị|gian hàng|túi|túi vải|ví|túi xách|vali|trang phục|lễ phục|com-lê|cà vạt|vải|hàng dệt|đồ vải|kính mắt|dây chuyền|mặt dây chuyền|thời trang|đồ gia dụng|kem đánh răng|thùng|thùng hàng|đóng gói",
  plane: "hành lý|bay|bay thẳng|không phận|vệ tinh|không người lái|kính thiên văn",
  truck: "dỡ hàng|chất lên|pa-lét|taxi|điểm đón|dầu|diesel|xăng|ba bánh|mã lực",
  gear: "khoan|lắp ráp|tháo dỡ|khai thác|khai thác mỏ|mỏ|pin|tấm pin|chức năng|tự động|hỏng hóc|màn hình cảm ứng|bút cảm ứng|lấy nét|nhựa|chất trám|kỹ thuật|công nghệ",
  coins: "kế toán|kiếm|kiếm được|lợi suất|tài sản|tốn kém|thu ngân|thế chấp|nợ|còn nợ|trả|thanh toán|đắt|rẻ|chi tiêu|tiêu thụ",
  award: "thành công|may mắn|xứng đáng|tự hào|khen|khen ngợi|cột mốc|cuộc thi|giải đấu|thi đấu|thể thao|vô địch|chiến thắng|kỷ lục",
  bulb: "cơ hội|tiềm năng|khả năng|khả thi|mục tiêu|tầm quan trọng|ý nghĩa|then chốt|cốt lõi|yếu tố|lợi thế|ưu điểm",
  team: "ủy ban|thị trưởng|công ty con|lễ tân|hiệu trưởng",
  health: "vi-rút|thể dục|phòng tập|vật lý trị liệu|nhãn khoa|chẩn đoán|dinh dưỡng|y khoa",
  sign: "hứa|cam đoan|đóng dấu|nghĩa vụ|ràng buộc|quyền|được quyền|hiệu lực|có hiệu lực|vi phạm|công lý|luật",
  door: "lối ra|ra vào|chìa khóa|khóa",
  swap: "mượn|cho mượn|biến thành|chuyển đổi|đổi mới",
  warn: "vết bẩn|vết lem|rò rỉ|gián đoạn|đột ngột|bất ngờ|đáng ngờ|nghi ngờ|lo ngại|tiếc|đáng tiếc|vô tình|mảnh vụn|rác|thùng rác|bụi|phủi bụi|phai màu|ô nhiễm",
};
// [hoạt cảnh, các cụm nghĩa tiếng Việt]; cụm phải đứng thành từ riêng ("giá" không khớp "giám sát").
// Hai cụm khớp cùng vị trí thì luật đứng trước thắng (máy bay → plane trước máy → gear).
const VI = [
  ["plane", "máy bay|du lịch|chuyến bay|chuyến đi|điểm đến|nước ngoài|sân bay|hàng không"],
  ["laptop", "máy tính|trực tuyến|phần mềm|dữ liệu|điện tử|mạng|kỹ thuật số|trang web|trực tuyến"],
  ["award", "xuất sắc|nổi bật|nổi tiếng|giải thưởng|thành tích|kỷ niệm|biết ơn|cảm kích|cống hiến|hàng đầu|danh tiếng|thăng chức|vinh danh"],
  ["stairs", "hướng dẫn|đào tạo|khóa học|học tập|học viên|đăng ký học|kỹ năng|bài giảng|giảng viên|kinh nghiệm|chuyên môn|thực tập|thư viện"],
  ["team", "quản lý|giám đốc|giám sát|nhân viên|nhân sự|đồng nghiệp|hội đồng|ban giám đốc|bộ phận|trợ lý|thư ký|tổ chức|đội ngũ|công chúng|cư dân|người tham dự|khách hàng|thành viên|tình nguyện"],
  ["mail", "thông tin|thông báo|liên lạc|liên hệ|thư|thư từ|tin nhắn|phản hồi|trả lời|xuất bản|giới thiệu|gửi|lời mời|mời"],
  ["coins", "tài chính|chi phí|miễn phí|giá|giá cả|giá trị|tiền|ngân sách|lương|thu nhập|đầu tư|tiết kiệm|kinh tế|thương mại|giảm giá|khoản|lợi nhuận|thuế|phí|ngân hàng|tài khoản|số dư"],
  ["health", "sức khỏe|y tế|bác sĩ|bệnh|bệnh viện|thuốc|chăm sóc|y tá|bệnh nhân|nha sĩ"],
  ["truck", "vận chuyển|giao hàng|hàng hóa|kho|nhà kho|nhà cung cấp|xe|phương tiện|lô hàng|đơn hàng|tồn kho"],
  ["building", "xây dựng|tòa nhà|cơ sở|bất động sản|căn hộ|khu vực|thành phố|nội thất|cải tạo|tu sửa|công trình|nhà ở|chủ nhà"],
  ["gear", "thiết bị|kỹ thuật|bảo trì|sản xuất|sửa chữa|sửa|máy|máy móc|vận hành|lắp đặt|hệ thống|quy trình|xử lý|nhiên liệu|công cụ|nhà máy|cài đặt|thiết lập"],
  ["docs", "đăng ký|hồ sơ|tài liệu|chứng nhận|giấy|giấy tờ|văn bản|báo cáo|bản thảo|tóm tắt|bản tóm tắt|chi tiết|nội dung|quy định|điều kiện|điều khoản|mẫu đơn|đơn xin|đơn đăng ký|sơ yếu lý lịch|danh sách|in"],
  ["show", "trưng bày|tác phẩm|giải trí|nghệ thuật|triển lãm|biểu diễn|nhiếp ảnh|phim|bảo tàng|khán giả|sân khấu|buổi diễn"],
  ["hire", "tuyển dụng|tuyển|ứng viên|vị trí|việc làm|công việc|nhiệm vụ|vai trò|trách nhiệm|chức vụ"],
  ["check", "kiểm tra|xác định|chính xác|chắc chắn|xác nhận|hoàn thành|chấp nhận|phê duyệt|đảm bảo|hài lòng|thỏa đáng|phù hợp|đạt|hoàn tất"],
  ["chart", "đánh giá|phân tích|hiệu quả|phát triển|tăng|tăng trưởng|cạnh tranh|kết quả|doanh số|doanh thu|thị trường|năng suất|đáng kể|tiến bộ|cải thiện|nâng cao|thống kê"],
  ["bulb", "thiết kế|sáng tạo|đề xuất|ý tưởng|kế hoạch|dự án|sáng kiến|chiến lược|quảng bá|quảng cáo|tiếp thị|giải pháp|đổi mới"],
  ["food", "ăn uống|nhà hàng|món ăn|món tráng miệng|bữa|bữa ăn|bữa trưa|bữa tối|thực phẩm|nấu|đầu bếp|đồ uống|cà phê|tiệc|ăn"],
  ["calendar", "sự kiện|hằng năm|hàng năm|lịch|lịch trình|hằng ngày|hằng tuần|hằng tháng|tuần|tháng|thời hạn|hạn chót|dự kiến|kéo dài|cuộc hẹn|ngày lễ"],
  ["clock", "thời gian|đúng giờ|trễ|chậm trễ|sớm|nhanh|nhanh chóng|liên tục|thường xuyên|ngay lập tức|tạm thời|giờ|phút|chờ|trì hoãn"],
  ["meeting", "hội nghị|cuộc họp|họp|thảo luận|tư vấn|đàm phán|thuyết trình|hội thảo|đồng thuận|phỏng vấn"],
  ["nature", "cảnh quan|cây|cây cối|vườn|môi trường|thiên nhiên|hồ|ao|suối|biển|động vật|hoang dã|thời tiết|mưa|tái chế|nông nghiệp|canh tác"],
  ["cart", "sản phẩm|mua|mua sắm|cửa hàng|bán|bán lẻ|lựa chọn|đa dạng|dồi dào|quần áo|hàng tiêu dùng|người tiêu dùng|hàng chờ"],
  ["join", "tham gia|hợp tác|đối tác|đóng góp|hỗ trợ|thân thiện|sáp nhập|liên kết|kết nối|quyên góp|chào đón"],
  ["warn", "cẩn thận|chú ý|nguy hiểm|rủi ro|vấn đề|lỗi|sự cố|khó khăn|phàn nàn|bất tiện|sự bất tiện|hạn chế|cấm|xin lỗi|an toàn|khẩn cấp|hư hỏng|hình phạt"],
  ["sign", "hợp đồng|ký|chữ ký|chính thức|chính sách|giấy phép|cam kết|bảo hành|sở hữu|độc quyền|thỏa thuận"],
  ["door", "văn phòng|căn phòng|phòng họp|phòng ban|lối vào|tiếp tân|mở cửa|đóng cửa|có mặt|bên ngoài|nội bộ|cửa"],
  ["swap", "thay thế|đổi|đổi trả|điều chỉnh|chuyển|thay đổi|sắp xếp|sửa đổi|trả lại|hoàn trả"],
  ["map", "địa điểm|địa chỉ|ở gần|lân cận|liền kề|tiếp cận|đường|con đường|bản đồ|mặt đường|chỉ đường|tọa lạc"],
  ["ticket", "đặt chỗ|vé|đặt trước|chỗ ngồi|giữ chỗ"],
  ["phone", "điện thoại|gọi|cuộc gọi"],
].map(([id, alts]) => [id, viRe(EXTRA[id] ? `${alts}|${EXTRA[id]}` : alts)]);

// Hoạt cảnh khái niệm: [id, nghĩa tiếng Việt, gốc từ tiếng Anh]. Gốc ≥ 5 chữ cái khớp đầu từ (expan → expand,
// expansion); gốc ngắn hơn phải là cả từ (kèm đuôi s/ed/ing/ly…) để "in" không khớp "infinitely", "sav" không khớp "savory".
const CONCEPT = [
  ["grow", "tăng|tăng cường|mở rộng|rộng|rộng rãi|rộng lớn|lớn|to lớn|nhiều|dồi dào|phong phú|đáng kể|bổ sung|thêm|tích lũy|tối đa|phóng to|nâng|nâng cấp|cao|vượt trội|lan rộng|lan|đông|khổng lồ|sâu rộng|quy mô",
    "expan|increas|grow|enlarg|extend|extens|boost|rais|maximi|accumulat|add|amplif|substantial|considerabl|spacious|large|huge|vast|abundan|ample|spread|escalat|magnif|massive|broad|wide|widen|rise|rising|soar|surg"],
  ["shrink", "giảm|giảm bớt|giảm thiểu|thu nhỏ|ít|nhỏ|thiếu|cắt|cắt giảm|tối thiểu|thu hẹp|nhẹ|ngắn|ngắn gọn|gọn|hẹp|sụt|thấp|hạ",
    "reduc|decreas|shrink|minim|cut|lower|declin|drop|less|small|slight|brief|concis|compact|narrow|diminish|scarc|short|tiny|lessen|fall|low"],
  ["link", "liên quan|gắn|gắn liền|đính kèm|kết hợp|bao gồm|kèm|kèm theo|gồm|tương ứng|thuộc|thuộc về|phụ thuộc|nối|tích hợp|liên tưởng|dán|móc nối|quan hệ|mối quan hệ",
    "attach|relat|link|connect|combin|includ|involv|integrat|associat|correspond|belong|depend|affiliat|tie|bond|join|pertain|regarding|concerning"],
  ["pick", "chọn|lựa|chọn lọc|quyết định|ưu tiên|ưa|ưa chuộng|bầu|đề cử|chỉ định|tuyển chọn",
    "select|choos|choice|chose|pick|decid|decis|prefer|priorit|opt|elected|election|vote|nominat|designat|assign"],
  ["adjust", "điều chỉnh|cân bằng|tinh chỉnh|cân đối|phối hợp|bố trí|bố cục|cấu hình|tùy chỉnh|sắp đặt|điều phối|thích nghi|thích ứng",
    "adjust|balanc|calibrat|tun|customi|configur|coordinat|layout|adapt|align|fine-tun|tweak|regulat|moderat"],
  ["look", "xem|nhìn|quan sát|nhận thấy|tìm|tìm kiếm|khám phá|phát hiện|nghiên cứu|khảo sát|rõ|rõ ràng|minh bạch|hiển thị|lộ|tiết lộ|lưu ý|theo dõi|giám định|thanh tra|soi|thấy|chứng kiến|hình dung|tầm nhìn",
    "look|see|seen|view|observ|notic|search|seek|explor|discover|detect|research|survey|inspect|examin|reveal|visib|vision|visual|clear|transparen|evident|obvious|apparent|monitor|track|watch|witness|scan|spot|glimps|investigat|audit"],
  ["repeat", "thường|lặp|lặp lại|định kỳ|tiếp tục|duy trì|luôn|luôn luôn|ổn định|bền|nhất quán|đều đặn|mãi|lâu dài|lại|tái|liên tiếp|vẫn|hằng|thói quen|thường lệ",
    "repeat|regular|routin|continu|maintain|sustain|consisten|always|usual|steady|stabl|durab|persist|ongoing|recurr|again|renew|frequen|habit|periodic|constant|perpetual|resum|revisit|reappear|restor|recycl|repeat"],
  ["start", "bắt đầu|khởi|khởi động|khởi đầu|khởi công|ra mắt|thành lập|lập|khai trương|khai mạc|mới|mở|đầu tiên|ban đầu|sáng lập|tung ra|mới mẻ|hiện đại|sáng tạo|phát minh|tiên phong",
    "start|begin|launch|found|establish|initia|commenc|open|new|first|debut|creat|invent|pioneer|modern|innovat|inaugur|kick|originat|premier|fresh|emerg"],
  ["finish", "kết thúc|cuối|cuối cùng|chấm dứt|ngừng|dừng|hủy|hủy bỏ|hết|hết hạn|bỏ|loại bỏ|xóa|bãi bỏ|chung cuộc|kết luận|rút|rút lui|từ bỏ|thôi",
    "end|finish|final|conclu|terminat|stop|ceas|cancel|quit|discontinu|expir|abolish|remov|eliminat|delet|withdraw|abandon|halt|suspend|retir|last|ultimat|eventual"],
  ["move", "di chuyển|đi|tiến|tiến hành|tiến triển|theo|đến|tới|rời|rời khỏi|chạy|qua|vượt|vượt qua|dẫn|dẫn dắt|hướng|hướng tới|đạt|đạt được|chuyển động|chuyển tiếp|đi đầu|thực hiện|thi hành|triển khai|hành động|nỗ lực|cố gắng",
    "move|go|went|proceed|progress|advanc|head|lead|led|follow|arriv|reach|pass|cross|forward|toward|direct|navigat|transit|implement|execut|perform|conduct|carry|act|undertak|deploy|pursu|strive|effort|attempt|achiev|accomplish|spearhead|drive|run|operat"],
  ["heart", "yêu|thích|vui|vui vẻ|vui lòng|hạnh phúc|tôn trọng|kính trọng|quý|quý trọng|trân trọng|ấn tượng|hấp dẫn|thu hút|cảm ơn|thân|thân thiết|tận tụy|tận tâm|nhiệt tình|đam mê|mừng|chúc mừng|trung thành|tin cậy|tin tưởng|ấm áp|tử tế|lịch sự|niềm nở|hiếu khách|thú vị|háo hức|mong|mong đợi|hào hứng",
    "love|lik|enjoy|happ|pleas|delight|appreciat|respect|valu|impress|attract|appeal|thank|grate|loyal|passion|enthusias|devot|dedicat|congratulat|trust|warm|kind|friend|courteous|polite|hospitab|excit|eager|fond|cheer|glad|thrill|fascinat|charm|admir|welcom|look forward"],
  ["think", "nghĩ|suy nghĩ|suy|cân nhắc|xét|xem xét|hiểu|biết|nhận ra|ý định|dự định|hy vọng|tin|nhớ|ghi nhớ|dự đoán|đoán|ước tính|tính toán|giả định|ý kiến|quan điểm|kiến thức|thông minh|hợp lý|logic|lý do|lý thuyết|trí|tâm trí|tưởng tượng|nhận thức|ý thức|khái niệm|giả thuyết|học",
    "think|thought|consider|understand|understood|know|realiz|recogni|intend|intent|expect|hope|believ|remember|recall|predict|estimat|calculat|assum|guess|opinion|knowledg|smart|intellig|reason|logic|wonder|aware|imagin|conscious|concept|theor|anticipat|deliberat|ponder|mind|mental|memor|figur|deduc|judg|learn|educat|academ|scien"],
  ["speak", "nói|phiên dịch|dịch thuật|phát biểu|giải thích|trình bày|yêu cầu|đề nghị|hỏi|nhấn mạnh|khẳng định|tuyên bố|nhắc|nhắc nhở|khuyên|khuyến nghị|khuyến khích|lời|lời khuyên|thuyết phục|tranh luận|bình luận|giao tiếp|ngôn ngữ|đàm thoại|diễn đạt|bày tỏ|phát ngôn|kêu gọi|mô tả|đề cập|truyền đạt|truyền thông|cảnh báo|hướng dẫn",
    "say|said|speak|spoke|talk|tell|told|explain|describ|request|ask|demand|requir|emphasi|stress|claim|stat|declar|remind|advis|advic|recommend|persuad|convinc|argu|comment|communicat|mention|express|languag|verbal|word|urg|insist|propos|answer|repl|quot|translat|narrat|articulat|voice|pronounc|discuss|negotiat|inquir|query|question|interview|consult"],
  ["shield", "bảo vệ|an toàn|bảo đảm|an ninh|bảo mật|giữ|giữ gìn|giữ lại|bảo quản|bảo tồn|phòng ngừa|ngăn|ngăn chặn|ngăn ngừa|chống|bảo hiểm|che chắn|che|bọc|bao bọc|tránh|kín|riêng tư|bảo lưu|lưu|lưu trữ|cất",
    "protect|secur|safe|guard|preserv|prevent|defend|defens|shield|insur|keep|kept|retain|conserv|resist|immun|avoid|privat|confidential|stor|reserv|sav|hold|cover|lock|seal|waterproof"],
  ["star", "tốt|tốt nhất|chất lượng|hoàn hảo|tuyệt vời|tuyệt|cao cấp|đặc biệt|độc đáo|tinh tế|sang trọng|đẹp|lý tưởng|tối ưu|chuyên nghiệp|đáng tin|xuất chúng|ưu việt|ưu tú|đỉnh cao|lộng lẫy|tinh xảo|thanh lịch|hiện đại|nổi|bóng|mượt|sạch|gọn gàng|ngăn nắp|giỏi|thành thạo|có năng lực|đáng giá|quý giá|hiếm",
    "good|great|excellen|perfect|premium|superior|qualit|special|uniqu|elegan|luxur|beautiful|fine|ideal|optim|outstand|exceptional|remarkabl|profession|reliab|exquisit|top|best|high-end|first-class|deluxe|stylish|sleek|attractiv|brilliant|superb|impeccab|pristin|clean|neat|tidy|skill|proficien|capab|competen|talent|gift|precious|rare|valuabl|worth|notab|prestig|renown|reput|distinguish|elite"],
  ["gift", "giúp|giúp đỡ|cung cấp|tặng|cho|phục vụ|chia sẻ|trao|trao tặng|cấp|phân phát|phân phối|tài trợ|hào phóng|ủng hộ|đáp ứng|mang lại|đem lại|ban tặng|hỗ trợ|cứu|phúc lợi|ưu đãi|khuyến mãi|quà",
    "help|assist|provid|offer|give|gave|given|gift|serv|shar|donat|grant|suppl|distribut|sponsor|generous|contribut|deliver|furnish|accommodat|cater|facilitat|enabl|benefit|bonus|perk|reward|treat|courtesy|complimentar|free|aid|rescu|relief"],
  ["scale", "so sánh|khác|khác nhau|khác biệt|tương tự|giống|giống nhau|thay vì|ngược lại|tuy nhiên|mặc dù|dù|trái|đối|đối lập|công bằng|bình đẳng|tương đương|hơn|thay|lựa|cân|ngang|chênh lệch|cạnh tranh|phân biệt|tương phản|nhưng|song|trong khi đó",
    "compar|differ|distinct|similar|alike|same|unlike|contrast|instead|rather|however|although|though|despite|whereas|versus|equal|equival|fair|opposit|other|altern|nevertheless|nonetheless|yet|but|otherwise|regardless|in spite|on the other|whether|either|neither|relativ|proportion|ratio|rival|compet"],
  ["chain", "do|vì|nên|dẫn đến|gây|gây ra|ảnh hưởng|tác động|hậu quả|vì vậy|do đó|nhờ|nhờ vào|bởi|bởi vì|thúc đẩy|kích thích|khiến|cho nên|thế nên|vì thế|từ đó|kết quả là|nguyên nhân|hệ quả|điều kiện|nếu|miễn là|trừ khi",
    "caus|becaus|due|therefor|thus|hence|consequen|result|lead to|effect|affect|impact|influenc|trigger|prompt|motivat|encourag|so that|thanks|since|accordingly|as a result|owing|if|unless|provided|stem|derive|contribut to|attribut|spur|stimulat|foster|induc|incentiv"],
  ["time", "trước|trước đó|trước khi|sau|sau khi|sau đó|trong khi|khi|lúc|sắp|sắp tới|gần đây|hiện tại|hiện|ngay|sẵn|sẵn sàng|thời điểm|giai đoạn|quá khứ|tương lai|cho đến|kể từ|đúng lúc|kịp|kịp thời|cũ|trước đây|lâu|mùa|năm|thế kỷ|thời đại|thời kỳ|lịch sử|cổ|cổ điển|truyền thống|tuổi|thế hệ|dài hạn|ngắn hạn",
    "before|after|prior|during|when|while|soon|recent|current|present|now|immediat|ready|already|yet|until|till|since|upcoming|previous|former|later|eventual|meanwhile|temporar|phase|stage|period|moment|histor|ancient|antique|classic|tradition|vintag|old|age|era|decade|centur|season|annual|year|timel|prompt|punctual|overdue|instant|momentar|interim|duration|lifetime|generation"],
  ["count", "tất cả|mỗi|toàn bộ|toàn|một số|khoảng|hầu hết|cả hai|gần như|vài|số lượng|lượng|đủ|đầy|đầy đủ|duy nhất|riêng|từng|các|những|số|con số|tổng|tổng cộng|phần|một phần|phần trăm|tỷ lệ|đa|nhiều loại|hàng loạt|bộ|nhóm|danh mục|loại|mức|mức độ|cấp độ|hạng|kích thước|kích cỡ|đơn vị",
    "all|each|every|entir|whole|total|some|several|approximat|about|most|both|almost|nearly|few|amount|quantit|enough|sufficien|full|fully|complet|only|sole|singl|individual|numer|many|multipl|various|variet|plent|number|count|sum|portion|part|percent|ratio|rate|level|degree|rank|size|dimension|measur|unit|categor|class|type|kind|sort|range|batch|set|series|array|bundle|group|majorit|minorit|dozen|pair|half|double|tripl"],
  ["place", "trong|ngoài|giữa|trên|dưới|bên cạnh|cạnh|quanh|xung quanh|khắp|nơi|chỗ|tại|ở|bên trong|nội|ngoại|trung tâm|địa phương|toàn cầu|quốc tế|vùng|khu|miền|quốc gia|nước|trong nước|đất|đất nước|thế giới|hải ngoại|biên giới|ranh giới|phía|hướng|bên|vị|cạnh|sát|xa|gần|lân|nội địa|tầng|góc",
    "in|into|inside|outsid|out|between|among|abov|over|under|below|beneath|besid|next|around|throughout|within|where|locat|local|global|international|regional|nation|domestic|abroad|central|place|site|area|zone|region|territor|border|boundar|world|worldwid|countr|overseas|far|distant|remot|near|adjacent|surround|interior|exterior|indoor|outdoor|upstairs|downstairs|corner|side|front|back|behind|across|along|beyond|nearby"],
  ["person", "người|nhà báo|nhà văn|nhà thiết kế|nhà khoa học|nhà đầu tư|nhà phân tích|nhà tài trợ|nhà sản xuất|nhà phê bình|nhà nghiên cứu|chủ nhà|chủ sở hữu|du khách|thợ|chuyên gia|đại diện|tác giả|họa sĩ|ca sĩ|nghệ sĩ|cá nhân|công dân|nhân vật|cộng đồng|xã hội|người dân|hàng xóm|bạn bè|gia đình|trẻ em|chuyên viên|kỹ sư|kiến trúc sư|luật sư|kế toán|biên tập viên|phóng viên|giáo viên|sinh viên|học sinh",
    "person|people|personal|individual|citizen|public|communit|societ|social|neighbo|friend|famil|child|kid|youth|adult|human|figure|author|artist|editor|reporter|journalist|teacher|student|engineer|architect|lawyer|accountant|expert|specialist|representativ|founder|owner|host|guest|visitor|patron|member|fan"],
  ["ease", "dễ|dễ dàng|đơn giản|thuận tiện|tiện|tiện lợi|linh hoạt|thoải mái|nhẹ nhàng|suôn sẻ|trơn tru|nhanh gọn|thuận lợi|êm|êm ái|mềm|mềm mại|tự nhiên|tự do|thư giãn|nghỉ|nghỉ ngơi|yên tĩnh|bình tĩnh|thanh thản|dịu",
    "easy|easi|eas|simpl|convenien|flexib|comfort|smooth|effortless|handy|user-friendly|accessib|relax|rest|calm|quiet|peace|gentl|soft|light|casual|leisur|free|natural|seamless|hassle|straightforward|intuitiv|cozy|serene|tranquil|mild"],
  ["strong", "khó|cứng|chắc|chắc chắn|mạnh|mạnh mẽ|vững|vững chắc|nghiêm|nghiêm ngặt|nghiêm túc|chặt chẽ|kỹ lưỡng|kỹ|chăm chỉ|siêng|siêng năng|cần cù|bền bỉ|quyết tâm|kiên trì|nỗ lực|vất vả|nặng|nặng nề|căng thẳng|bận|bận rộn|áp lực|thách thức|gắt|khắt khe|cố|cố định|tập trung|chuyên tâm|cẩn thận|cẩn trọng|tỉ mỉ",
    "hard|difficult|strong|strength|robust|solid|firm|rigor|strict|thorough|careful|diligen|tough|intens|sturdy|heav|busy|hectic|stress|pressur|challeng|demanding|serious|determin|persever|persist|focus|concentrat|meticul|cautious|vigorous|powerful|forc|endur|resilien|stern|stringent|thick|dense|tight"],
].map(([id, vi, en]) => [id, viRe(vi), en.split("|")]);

const SUFFIX = /^(?:s|es|ed|d|ing|ly|er|ers|est|y|ies|ied|ment|ments|ness|ity|ion|ions|al|ally|ful|ive|ively)?$/;
const enHit = (stems, w) => {
  const toks = w.toLowerCase().split(/[\s\-/]+/).filter(Boolean);
  return stems.some((st) =>
    st.includes(" ")
      ? w.toLowerCase().startsWith(st)
      : toks.some((t) => t.startsWith(st) && (st.length >= 5 || SUFFIX.test(t.slice(st.length)))),
  );
};

// cụm khớp sớm nhất trong nghĩa (bỏ cụm bị phủ định: "không chấp nhận được" ≠ chấp nhận)
function viBest(rules, word) {
  const vi = ` ${String(word.vi || "").toLowerCase()}`;
  let best = null;
  for (const [id, re] of rules) {
    re.lastIndex = 0;
    let m;
    while ((m = re.exec(vi)) && /(?:không|chưa|chẳng)\s*$/.test(vi.slice(0, m.index + 1)));
    if (m && (!best || m.index < best.at)) best = { id, at: m.index, word: m[0].trim().replace(/^[,;(/]/, "") };
  }
  return best;
}

const SKIP = new Set(["wave", "nod", "cheer", "ask", "handover", "timeline"]);

export function planWord(word) {
  if (!word?.w) return null;
  const m = [word.w];
  // 1. chính từ tiếng Anh khớp luật sân khấu
  const own = planLine(word.w, { solo: true }).find((s) => !SKIP.has(s.id));
  if (own) return { ...own, by: "word" };
  // 2. nghĩa tiếng Việt → hoạt cảnh đồ vật
  const vi = viBest(VI, word);
  if (vi) return { id: vi.id, m, word: vi.word, by: "vi" };
  // 3. khái niệm: gốc từ tiếng Anh, rồi nghĩa tiếng Việt
  const en = CONCEPT.find(([, , stems]) => enHit(stems, word.w));
  if (en) return { id: en[0], m, word: word.w, by: "concept" };
  const cv = viBest(CONCEPT, word);
  if (cv) return { id: cv.id, m, word: cv.word, by: "concept" };
  // 4. chữ động
  return { id: "word", m, word: word.w, by: "word-type" };
}
