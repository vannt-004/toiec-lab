// Đoạn văn và hội thoại ngắn cho từng chủ đề, viết theo văn phong đề TOEIC Reading.
// Từ vựng trong bài được nhận diện tự động từ danh sách từ của bộ đề đang chọn.
export const TOPIC_TEXTS = {
  hr: {
    passage: {
      kind: "Email nội bộ",
      title: "Welcome to the Team",
      en: [
        "Dear Ms. Alvarez, we are pleased to offer you the position of project coordinator. Your qualifications and experience impressed the hiring manager during the interview, and we believe you will be a valuable addition to our staff.",
        "Your salary will be paid monthly, and you will be eligible for a performance bonus after your probation period. New employees also receive a benefits package that includes health insurance and paid vacation.",
        "Please attend the orientation on Monday at 9 A.M. A supervisor will introduce you to your colleagues and arrange your training program. If you have any questions about your contract, contact the personnel department.",
      ],
      vi: [
        "Kính gửi cô Alvarez, chúng tôi vui mừng đề nghị cô vị trí điều phối viên dự án. Trình độ và kinh nghiệm của cô đã gây ấn tượng với quản lý tuyển dụng trong buổi phỏng vấn, và chúng tôi tin cô sẽ là một bổ sung giá trị cho đội ngũ nhân viên.",
        "Lương của cô sẽ được trả hằng tháng, và cô đủ điều kiện nhận thưởng hiệu suất sau thời gian thử việc. Nhân viên mới cũng nhận gói phúc lợi gồm bảo hiểm y tế và nghỉ phép có lương.",
        "Vui lòng tham dự buổi định hướng vào thứ Hai lúc 9 giờ sáng. Một người giám sát sẽ giới thiệu cô với đồng nghiệp và sắp xếp chương trình đào tạo. Nếu có thắc mắc về hợp đồng, hãy liên hệ phòng nhân sự.",
      ],
    },
    dialogue: {
      title: "After the interview",
      lines: [
        ["Hana", "Thank you for coming in. Could you tell me about your previous experience?", "Cảm ơn bạn đã đến. Bạn có thể kể về kinh nghiệm trước đây không?"],
        ["Tom", "Of course. I worked as an assistant manager for three years, and I supervised a team of ten employees.", "Tất nhiên. Tôi làm trợ lý quản lý ba năm và giám sát một nhóm mười nhân viên."],
        ["Hana", "Excellent. Do you have a résumé and two references with you?", "Tuyệt. Bạn có mang sơ yếu lý lịch và hai người giới thiệu không?"],
        ["Tom", "Yes, here is my application with my certificate attached.", "Có, đây là đơn ứng tuyển của tôi kèm chứng chỉ."],
        ["Hana", "Great. We have an opening in the sales department, and the salary is negotiable.", "Tốt. Chúng tôi còn một vị trí ở phòng kinh doanh, và mức lương có thể thương lượng."],
        ["Tom", "That sounds good. Is there a training program for new hires?", "Nghe hay đấy. Có chương trình đào tạo cho nhân viên mới không?"],
        ["Hana", "Yes, a mentor will guide you during your first month. We will contact you by Friday.", "Có, một người hướng dẫn sẽ kèm bạn trong tháng đầu. Chúng tôi sẽ liên hệ bạn trước thứ Sáu."],
      ],
    },
  },
  office: {
    passage: {
      kind: "Thông báo nội bộ",
      title: "Notice: Schedule Change",
      en: [
        "Please note that the weekly staff meeting has been rescheduled from Tuesday to Thursday at 10 A.M. in the conference room. All attendees should submit their progress reports to the coordinator by Wednesday evening.",
        "The agenda will include the new filing procedure and the upcoming presentation to the board of directors. Executives will review the draft proposal, so please revise your documents carefully before the deadline.",
        "Office supplies are available at the front desk. If the printer is out of paper, notify the administrative assistant. Thank you for your cooperation.",
      ],
      vi: [
        "Xin lưu ý rằng cuộc họp nhân viên hằng tuần đã được dời từ thứ Ba sang thứ Năm lúc 10 giờ sáng tại phòng họp. Tất cả người tham dự cần nộp báo cáo tiến độ cho điều phối viên trước tối thứ Tư.",
        "Chương trình họp gồm quy trình lưu hồ sơ mới và bài thuyết trình sắp tới trước hội đồng quản trị. Ban điều hành sẽ xem xét bản đề xuất nháp, vì vậy hãy sửa tài liệu cẩn thận trước hạn chót.",
        "Văn phòng phẩm có sẵn ở quầy lễ tân. Nếu máy in hết giấy, hãy báo cho trợ lý hành chính. Cảm ơn sự hợp tác của quý vị.",
      ],
    },
    dialogue: {
      title: "Before the meeting",
      lines: [
        ["Mina", "Did you receive the memo about the new agenda?", "Bạn đã nhận bản ghi nhớ về chương trình họp mới chưa?"],
        ["Paul", "Yes, but I need to postpone my presentation. The draft isn't complete yet.", "Rồi, nhưng tôi cần hoãn bài thuyết trình. Bản nháp chưa hoàn tất."],
        ["Mina", "The deadline is Friday. Can you submit it to the coordinator by then?", "Hạn chót là thứ Sáu. Bạn có thể nộp cho điều phối viên trước đó không?"],
        ["Paul", "I think so. Could you remind me to book the conference room?", "Tôi nghĩ là được. Bạn nhắc tôi đặt phòng họp nhé?"],
        ["Mina", "Sure. I'll also email the attendees and check whether the projector works.", "Được. Tôi cũng sẽ gửi email cho người tham dự và kiểm tra máy chiếu."],
        ["Paul", "Thanks. Our supervisor wants to approve the final proposal first.", "Cảm ơn. Người giám sát của chúng ta muốn phê duyệt bản đề xuất cuối cùng trước."],
      ],
    },
  },
  finance: {
    passage: {
      kind: "Thư từ khách hàng",
      title: "Your Account Statement",
      en: [
        "Dear customer, your monthly statement is now available online. The total amount due is $450, and payment must be received by the 15th to avoid a late fee. You may pay by credit card or arrange a direct deposit from your bank account.",
        "If you believe there is an error on your invoice, please contact our accounting department. We will review the charge and, if necessary, issue a refund within ten business days. Itemized receipts are attached for your records.",
        "This quarter, the company has increased its investment in customer service while keeping the budget under control. Revenue has grown steadily, and we expect higher profits next year.",
      ],
      vi: [
        "Kính gửi quý khách, sao kê hằng tháng của quý khách hiện đã có trên mạng. Tổng số tiền cần thanh toán là 450 đô la, và khoản thanh toán phải được nhận trước ngày 15 để tránh phí trả chậm. Quý khách có thể trả bằng thẻ tín dụng hoặc cài đặt chuyển khoản trực tiếp từ tài khoản ngân hàng.",
        "Nếu quý khách cho rằng hóa đơn có sai sót, vui lòng liên hệ phòng kế toán. Chúng tôi sẽ xem xét khoản phí và, nếu cần, hoàn tiền trong vòng mười ngày làm việc. Biên lai chi tiết được đính kèm để quý khách lưu hồ sơ.",
        "Quý này, công ty đã tăng đầu tư vào dịch vụ khách hàng trong khi vẫn kiểm soát ngân sách. Doanh thu tăng đều và chúng tôi kỳ vọng lợi nhuận cao hơn vào năm tới.",
      ],
    },
    dialogue: {
      title: "At the bank",
      lines: [
        ["Clerk", "Good morning. How can I help you today?", "Chào buổi sáng. Tôi có thể giúp gì cho bạn?"],
        ["Ken", "I'd like to open a savings account and deposit this check.", "Tôi muốn mở tài khoản tiết kiệm và gửi tấm séc này."],
        ["Clerk", "Certainly. The interest rate is two percent, and there is no monthly fee for balances over $500.", "Được ạ. Lãi suất là hai phần trăm, và không có phí hằng tháng với số dư trên 500 đô la."],
        ["Ken", "Good. I also noticed an extra charge on my last statement.", "Tốt. Tôi cũng thấy một khoản phụ phí trên sao kê gần nhất."],
        ["Clerk", "Let me check the transaction. It looks like a late fee. I can arrange a refund.", "Để tôi kiểm tra giao dịch. Có vẻ là phí trả chậm. Tôi có thể làm thủ tục hoàn tiền."],
        ["Ken", "Thank you. Could you send the receipt to my accountant as well?", "Cảm ơn. Bạn có thể gửi biên lai cho kế toán của tôi luôn không?"],
      ],
    },
  },
  marketing: {
    passage: {
      kind: "Quảng cáo",
      title: "Spring Sale at Delmar Home",
      en: [
        "Delmar Home is launching its biggest promotion of the year! From April 1 to April 15, customers can enjoy a 30 percent discount on all furniture. Members of our loyalty program will receive an additional coupon at the register.",
        "Our new catalog features a wide range of products, and every purchase comes with a one-year warranty. Visit our showroom to see the latest collection, or place an order online with free delivery.",
        "We value your feedback. Please complete our short survey, and we will send you a voucher for your next visit. Offer valid while supplies last.",
      ],
      vi: [
        "Delmar Home đang tung ra chương trình khuyến mãi lớn nhất năm! Từ ngày 1 đến 15 tháng Tư, khách hàng được giảm giá 30 phần trăm cho toàn bộ đồ nội thất. Thành viên chương trình khách hàng thân thiết sẽ nhận thêm một phiếu giảm giá tại quầy thanh toán.",
        "Danh mục mới của chúng tôi gồm nhiều sản phẩm, và mỗi lần mua hàng đều kèm bảo hành một năm. Hãy đến phòng trưng bày để xem bộ sưu tập mới nhất, hoặc đặt hàng trực tuyến với giao hàng miễn phí.",
        "Chúng tôi trân trọng phản hồi của quý khách. Vui lòng hoàn thành khảo sát ngắn, và chúng tôi sẽ gửi phiếu mua hàng cho lần ghé tới. Ưu đãi có hiệu lực đến khi hết hàng.",
      ],
    },
    dialogue: {
      title: "Planning a campaign",
      lines: [
        ["Lena", "Our new advertising campaign starts next month. Who is our target audience?", "Chiến dịch quảng cáo mới của chúng ta bắt đầu vào tháng sau. Khách hàng mục tiêu là ai?"],
        ["Omar", "Mostly young professionals. Our survey shows they prefer online shopping.", "Chủ yếu là người trẻ đi làm. Khảo sát cho thấy họ thích mua sắm trực tuyến."],
        ["Lena", "Then we should promote the discount on social media.", "Vậy chúng ta nên quảng bá đợt giảm giá trên mạng xã hội."],
        ["Omar", "Agreed. Our competitors are offering free shipping, so we need an attractive deal too.", "Đồng ý. Đối thủ đang miễn phí vận chuyển, nên ta cũng cần ưu đãi hấp dẫn."],
        ["Lena", "What about a limited offer for loyal customers?", "Còn ưu đãi có hạn cho khách hàng thân thiết thì sao?"],
        ["Omar", "Good idea. I'll draft the slogan and send it to the brand manager for approval.", "Ý hay. Tôi sẽ soạn khẩu hiệu và gửi cho quản lý thương hiệu duyệt."],
      ],
    },
  },
  manufacturing: {
    passage: {
      kind: "Bản tin công ty",
      title: "Plant Expansion Update",
      en: [
        "Greenfield Manufacturing has completed the expansion of its main plant. The new assembly line will increase production capacity by 40 percent, and the upgraded machinery is more efficient and durable.",
        "Quality inspectors check every batch before shipment to make sure there are no defects. Raw materials come from local suppliers, and the warehouse now holds enough inventory to avoid shortages.",
        "Customers can track their orders online. Our distribution team coordinates with several carriers so that delivery is fast and on schedule, even for bulk orders shipped overseas.",
      ],
      vi: [
        "Greenfield Manufacturing đã hoàn tất việc mở rộng nhà máy chính. Dây chuyền lắp ráp mới sẽ tăng công suất sản xuất thêm 40 phần trăm, và máy móc được nâng cấp hiệu quả và bền hơn.",
        "Nhân viên kiểm định kiểm tra từng lô hàng trước khi vận chuyển để bảo đảm không có lỗi. Nguyên liệu thô đến từ các nhà cung cấp địa phương, và kho hiện có đủ hàng tồn để tránh thiếu hụt.",
        "Khách hàng có thể theo dõi đơn hàng trực tuyến. Đội phân phối phối hợp với nhiều hãng vận chuyển để việc giao hàng nhanh và đúng hẹn, kể cả các đơn hàng số lượng lớn gửi ra nước ngoài.",
      ],
    },
    dialogue: {
      title: "In the warehouse",
      lines: [
        ["Ravi", "The shipment from our supplier arrived this morning, but two crates are damaged.", "Lô hàng từ nhà cung cấp đến sáng nay, nhưng hai thùng bị hỏng."],
        ["Dana", "Please inspect them and record any defects before you update the inventory.", "Hãy kiểm tra và ghi lại mọi lỗi trước khi cập nhật hàng tồn kho."],
        ["Ravi", "Will we have a shortage if we return them?", "Nếu trả lại thì chúng ta có bị thiếu hàng không?"],
        ["Dana", "Not likely. We have extra stock, and the next delivery is scheduled for Friday.", "Có lẽ không. Chúng ta còn hàng dự trữ, và đợt giao tới dự kiến thứ Sáu."],
        ["Ravi", "Good. I'll label the packages and call the carrier to arrange the pickup.", "Tốt. Tôi sẽ dán nhãn các gói hàng và gọi hãng vận chuyển hẹn lấy hàng."],
        ["Dana", "Thanks. Quality is our priority, so don't send anything faulty to customers.", "Cảm ơn. Chất lượng là ưu tiên của ta, nên đừng gửi hàng lỗi cho khách."],
      ],
    },
  },
  travel: {
    passage: {
      kind: "Email xác nhận",
      title: "Your Reservation is Confirmed",
      en: [
        "Thank you for booking with Skyline Travel. Your flight departs from Terminal 2 at 7:45 A.M. on June 3, and you should arrive at the airport two hours early to check in and go through security.",
        "Your reservation at the Harbor View Hotel includes a suite for three nights and a complimentary airport shuttle. Check-in begins at 2 P.M., and the concierge can arrange sightseeing tours or a rental car.",
        "Please carry your passport and boarding pass at all times. If your flight is delayed or canceled, contact our office, and we will rebook your itinerary at no extra charge.",
      ],
      vi: [
        "Cảm ơn quý khách đã đặt chỗ với Skyline Travel. Chuyến bay của quý khách khởi hành từ Nhà ga số 2 lúc 7 giờ 45 sáng ngày 3 tháng Sáu, và quý khách nên đến sân bay sớm hai tiếng để làm thủ tục và qua kiểm tra an ninh.",
        "Việc đặt phòng tại khách sạn Harbor View của quý khách gồm một phòng suite trong ba đêm và xe đưa đón sân bay miễn phí. Nhận phòng bắt đầu lúc 2 giờ chiều, và nhân viên hướng dẫn có thể sắp xếp tour tham quan hoặc xe thuê.",
        "Vui lòng luôn mang theo hộ chiếu và thẻ lên máy bay. Nếu chuyến bay bị hoãn hoặc hủy, hãy liên hệ văn phòng chúng tôi, và chúng tôi sẽ đặt lại lịch trình mà không tính thêm phí.",
      ],
    },
    dialogue: {
      title: "At the airport",
      lines: [
        ["Agent", "Good afternoon. May I see your passport and ticket?", "Chào buổi chiều. Tôi xem hộ chiếu và vé của bạn được không?"],
        ["Mei", "Here you are. I'd like a window seat if possible.", "Của bạn đây. Nếu được tôi muốn ghế cạnh cửa sổ."],
        ["Agent", "No problem. Do you have any luggage to check?", "Không vấn đề. Bạn có hành lý ký gửi không?"],
        ["Mei", "Just one suitcase. By the way, is my flight on time?", "Chỉ một vali. Nhân tiện, chuyến bay của tôi có đúng giờ không?"],
        ["Agent", "There is a short delay. Boarding will start at Gate 12 in forty minutes.", "Có trễ một chút. Việc lên máy bay sẽ bắt đầu ở cổng 12 sau bốn mươi phút."],
        ["Mei", "Thanks. I have a reservation at a hotel downtown. Is there a shuttle?", "Cảm ơn. Tôi có đặt khách sạn ở trung tâm. Có xe đưa đón không?"],
        ["Agent", "Yes, the shuttle leaves from the arrival hall every thirty minutes.", "Có, xe đưa đón rời sảnh đến mỗi ba mươi phút."],
      ],
    },
  },
  dining: {
    passage: {
      kind: "Thông báo sự kiện",
      title: "Annual Charity Gala",
      en: [
        "You are cordially invited to the Annual Charity Gala on Saturday, May 20, at the Grand Plaza. The evening begins with a reception, followed by a three-course dinner prepared by our award-winning chef.",
        "The menu features local ingredients and a selection of vegetarian dishes. Guests may also enjoy a live orchestra performance and an exhibition of paintings by regional artists.",
        "Tickets are available at the box office or online. All proceeds will support the city museum. Please confirm your attendance and any dietary needs to the catering team by May 10.",
      ],
      vi: [
        "Trân trọng kính mời quý vị đến Dạ tiệc từ thiện thường niên vào thứ Bảy, ngày 20 tháng Năm, tại Grand Plaza. Buổi tối bắt đầu bằng tiệc chào mừng, tiếp theo là bữa tối ba món do đầu bếp từng đoạt giải của chúng tôi chuẩn bị.",
        "Thực đơn gồm nguyên liệu địa phương và nhiều món chay. Khách mời cũng có thể thưởng thức buổi biểu diễn của dàn nhạc sống và triển lãm tranh của các nghệ sĩ trong vùng.",
        "Vé có sẵn tại quầy vé hoặc trực tuyến. Toàn bộ số tiền thu được sẽ ủng hộ bảo tàng thành phố. Vui lòng xác nhận tham dự và nhu cầu ăn uống với nhóm phục vụ tiệc trước ngày 10 tháng Năm.",
      ],
    },
    dialogue: {
      title: "Booking a restaurant",
      lines: [
        ["Host", "Thank you for calling Bella Cucina. How can I help you?", "Cảm ơn bạn đã gọi Bella Cucina. Tôi có thể giúp gì?"],
        ["Sara", "I'd like to reserve a table for twelve for a farewell dinner on Friday.", "Tôi muốn đặt một bàn mười hai người cho bữa tối chia tay vào thứ Sáu."],
        ["Host", "We can arrange that. Would you like to see our banquet menu?", "Chúng tôi sắp xếp được. Bạn có muốn xem thực đơn tiệc không?"],
        ["Sara", "Yes, please. One guest is allergic to nuts, and two are vegetarian.", "Vâng. Một khách bị dị ứng hạt, và hai người ăn chay."],
        ["Host", "No problem. Our chef will prepare special dishes. Would you like dessert and beverages included?", "Không sao. Đầu bếp sẽ chuẩn bị món riêng. Bạn có muốn gồm cả tráng miệng và đồ uống không?"],
        ["Sara", "Yes, and could you decorate the room for the celebration?", "Có, và bạn trang trí phòng cho buổi tiệc giúp được không?"],
        ["Host", "Of course. We'll confirm the reservation by email.", "Dĩ nhiên. Chúng tôi sẽ xác nhận đặt bàn qua email."],
      ],
    },
  },
  property: {
    passage: {
      kind: "Thông báo tòa nhà",
      title: "Renovation Notice for Tenants",
      en: [
        "To all tenants of Maple Court: the building will undergo renovation starting next Monday. The contractor will repair the roof, replace the elevator, and upgrade the plumbing and heating systems.",
        "Construction work will take place between 8 A.M. and 5 P.M. on weekdays. During this period, the main lobby will be closed, and residents should use the side entrance. Parking spaces near the site will be temporarily unavailable.",
        "For safety reasons, please do not enter the construction area. Maintenance staff are available to answer questions. We apologize for any inconvenience, and we will notify you when the facility reopens.",
      ],
      vi: [
        "Gửi toàn thể người thuê tại Maple Court: tòa nhà sẽ được cải tạo bắt đầu từ thứ Hai tuần sau. Nhà thầu sẽ sửa mái, thay thang máy, và nâng cấp hệ thống ống nước và sưởi.",
        "Công việc thi công diễn ra từ 8 giờ sáng đến 5 giờ chiều các ngày trong tuần. Trong thời gian này, sảnh chính sẽ đóng, và cư dân nên dùng lối vào bên hông. Chỗ đậu xe gần công trường sẽ tạm thời không sử dụng được.",
        "Vì lý do an toàn, vui lòng không vào khu vực thi công. Nhân viên bảo trì luôn sẵn sàng giải đáp thắc mắc. Chúng tôi xin lỗi vì sự bất tiện, và sẽ thông báo khi cơ sở mở cửa lại.",
      ],
    },
    dialogue: {
      title: "Viewing an apartment",
      lines: [
        ["Agent", "This apartment has two bedrooms, and the lease starts on the first of next month.", "Căn hộ này có hai phòng ngủ, và hợp đồng thuê bắt đầu từ ngày mồng một tháng sau."],
        ["Joel", "How much is the monthly rent? Does it include utilities?", "Tiền thuê hằng tháng là bao nhiêu? Có gồm tiện ích không?"],
        ["Agent", "The rent is $1,200, and the landlord pays for water. Maintenance is handled by the building manager.", "Tiền thuê là 1.200 đô la, và chủ nhà trả tiền nước. Việc bảo trì do quản lý tòa nhà lo."],
        ["Joel", "I noticed the kitchen needs repair. Will it be renovated before I move in?", "Tôi thấy nhà bếp cần sửa. Nó có được cải tạo trước khi tôi dọn vào không?"],
        ["Agent", "Yes, the contractor will finish it by the end of the month.", "Có, nhà thầu sẽ hoàn tất trước cuối tháng."],
        ["Joel", "Great. Is parking available for tenants?", "Tuyệt. Người thuê có chỗ đậu xe không?"],
        ["Agent", "There is a garage in the basement. I'll send you the lease agreement tomorrow.", "Có một hầm để xe ở tầng hầm. Tôi sẽ gửi bạn hợp đồng thuê vào ngày mai."],
      ],
    },
  },
  tech: {
    passage: {
      kind: "Thông báo IT",
      title: "System Upgrade This Weekend",
      en: [
        "The IT department will upgrade the company network and install new security software this Saturday. During the update, the server will be offline from 10 P.M. to 4 A.M., and employees will not be able to log in to their accounts.",
        "Please back up your important files and save your data before leaving on Friday. After the installation, you will need to change your password and restart your laptop to complete the process.",
        "If your device is not compatible with the new version, or if you experience a technical problem, contact a technician at the help desk. Thank you for your patience as we improve our digital systems.",
      ],
      vi: [
        "Phòng IT sẽ nâng cấp mạng công ty và cài đặt phần mềm bảo mật mới vào thứ Bảy này. Trong lúc cập nhật, máy chủ sẽ ngừng hoạt động từ 10 giờ tối đến 4 giờ sáng, và nhân viên sẽ không thể đăng nhập vào tài khoản.",
        "Vui lòng sao lưu các tệp quan trọng và lưu dữ liệu trước khi ra về vào thứ Sáu. Sau khi cài đặt, quý vị cần đổi mật khẩu và khởi động lại máy tính xách tay để hoàn tất quá trình.",
        "Nếu thiết bị của quý vị không tương thích với phiên bản mới, hoặc gặp sự cố kỹ thuật, hãy liên hệ kỹ thuật viên ở bàn hỗ trợ. Cảm ơn sự kiên nhẫn của quý vị khi chúng tôi cải thiện hệ thống kỹ thuật số.",
      ],
    },
    dialogue: {
      title: "A computer problem",
      lines: [
        ["Eva", "My computer keeps crashing, and I can't open the database.", "Máy tính của tôi cứ bị treo, và tôi không mở được cơ sở dữ liệu."],
        ["Sam", "Have you tried to restart it? It might be a software glitch.", "Bạn đã thử khởi động lại chưa? Có thể là lỗi phần mềm."],
        ["Eva", "Yes, twice. I also forgot my password after the last update.", "Rồi, hai lần. Tôi cũng quên mật khẩu sau lần cập nhật gần nhất."],
        ["Sam", "I'll reset it. Is your antivirus up to date? I'm worried about a virus.", "Tôi sẽ đặt lại. Phần mềm diệt virus của bạn đã cập nhật chưa? Tôi lo có virus."],
        ["Eva", "I think so. Should I upgrade the application as well?", "Tôi nghĩ là rồi. Tôi có nên nâng cấp luôn ứng dụng không?"],
        ["Sam", "Yes, download the latest version, and I'll install a patch on the server this afternoon.", "Có, hãy tải phiên bản mới nhất, và chiều nay tôi sẽ cài bản vá trên máy chủ."],
      ],
    },
  },
  health: {
    passage: {
      kind: "Bài báo địa phương",
      title: "Riverside Goes Green",
      en: [
        "The Riverside city council has announced a new environmental program to reduce waste and conserve energy. Residents will receive free recycling bins, and solar panels will be installed on public buildings.",
        "The program also supports community health. A new clinic opens next month, offering affordable treatment and nutrition advice. Volunteers will help patients schedule appointments and refill their prescriptions.",
        "Officials say the plan will cut pollution and improve the quality of life in every neighborhood. Residents are encouraged to attend the public meeting at the community center to share their opinions.",
      ],
      vi: [
        "Hội đồng thành phố Riverside vừa công bố một chương trình môi trường mới nhằm giảm rác thải và tiết kiệm năng lượng. Cư dân sẽ nhận thùng tái chế miễn phí, và tấm pin mặt trời sẽ được lắp trên các tòa nhà công cộng.",
        "Chương trình cũng hỗ trợ sức khỏe cộng đồng. Một phòng khám mới mở cửa vào tháng tới, cung cấp điều trị giá phải chăng và tư vấn dinh dưỡng. Tình nguyện viên sẽ giúp bệnh nhân đặt lịch hẹn và lấy lại thuốc theo đơn.",
        "Các quan chức cho biết kế hoạch sẽ giảm ô nhiễm và cải thiện chất lượng cuộc sống ở mọi khu phố. Cư dân được khuyến khích tham dự buổi họp công khai tại trung tâm cộng đồng để chia sẻ ý kiến.",
      ],
    },
    dialogue: {
      title: "At the clinic",
      lines: [
        ["Nurse", "Good morning. Do you have an appointment with Dr. Lee?", "Chào buổi sáng. Bạn có lịch hẹn với bác sĩ Lee không?"],
        ["Anna", "Yes, at ten. I've had a headache and a fever for two days.", "Có, lúc mười giờ. Tôi bị đau đầu và sốt hai ngày rồi."],
        ["Nurse", "Please fill out this form, and show me your health insurance card.", "Vui lòng điền mẫu này và cho tôi xem thẻ bảo hiểm y tế."],
        ["Anna", "Here you are. I also need to refill my prescription.", "Của bạn đây. Tôi cũng cần lấy thêm thuốc theo đơn."],
        ["Nurse", "The doctor will examine you first. If you need medication, you can pick it up at the pharmacy next door.", "Bác sĩ sẽ khám cho bạn trước. Nếu cần thuốc, bạn có thể lấy ở hiệu thuốc bên cạnh."],
        ["Anna", "Thank you. Should I follow a special diet during the treatment?", "Cảm ơn. Tôi có nên ăn kiêng đặc biệt trong thời gian điều trị không?"],
      ],
    },
  },
  legal: {
    passage: {
      kind: "Trích hợp đồng",
      title: "Service Agreement Summary",
      en: [
        "This agreement is made between Harlow Consulting and the client. The contract is valid for twelve months and will be renewed automatically unless either party gives written notice thirty days before it expires.",
        "The client is responsible for providing accurate information, and Harlow must comply with all applicable regulations. Both parties shall keep confidential any information disclosed during the project.",
        "If the terms are violated, the other party may terminate the agreement. Any amendment must be approved in writing. The company guarantees its work under a one-year warranty, and disputes will be settled through negotiation.",
      ],
      vi: [
        "Thỏa thuận này được lập giữa Harlow Consulting và khách hàng. Hợp đồng có hiệu lực mười hai tháng và sẽ tự động gia hạn trừ khi một bên thông báo bằng văn bản ba mươi ngày trước khi hết hạn.",
        "Khách hàng chịu trách nhiệm cung cấp thông tin chính xác, và Harlow phải tuân thủ mọi quy định hiện hành. Cả hai bên phải giữ bí mật mọi thông tin được tiết lộ trong dự án.",
        "Nếu các điều khoản bị vi phạm, bên kia có thể chấm dứt thỏa thuận. Mọi sửa đổi phải được phê duyệt bằng văn bản. Công ty bảo đảm công việc của mình theo chế độ bảo hành một năm, và các tranh chấp sẽ được giải quyết thông qua đàm phán.",
      ],
    },
    dialogue: {
      title: "Reviewing a contract",
      lines: [
        ["Lawyer", "I've read the contract. Section 4 says you are liable for any damage.", "Tôi đã đọc hợp đồng. Điều 4 nói bạn chịu trách nhiệm cho mọi thiệt hại."],
        ["Chris", "That seems unfair. Can we negotiate that clause?", "Điều đó có vẻ không công bằng. Chúng ta thương lượng điều khoản đó được không?"],
        ["Lawyer", "Yes, we can propose an amendment. Also, note that the agreement expires in June.", "Được, ta có thể đề xuất một bản sửa đổi. Ngoài ra, lưu ý hợp đồng hết hạn vào tháng Sáu."],
        ["Chris", "Will it be renewed automatically?", "Nó có tự động gia hạn không?"],
        ["Lawyer", "Only if neither side cancels. We must also comply with the new safety regulations.", "Chỉ khi không bên nào hủy. Chúng ta cũng phải tuân thủ quy định an toàn mới."],
        ["Chris", "Understood. I'll sign once the changes are approved and the license is attached.", "Đã hiểu. Tôi sẽ ký khi các thay đổi được duyệt và giấy phép được đính kèm."],
      ],
    },
  },
  media: {
    passage: {
      kind: "Bài giới thiệu",
      title: "Lectures at Westbrook University",
      en: [
        "Westbrook University is pleased to announce a new series of public lectures. Professor Elena Park, a well-known researcher and author, will discuss recent studies in science and education.",
        "The lectures are open to students, teachers, and journalists. Registration is required, and a certificate will be given to anyone who completes the course. Scholarships are available for graduate students.",
        "Each session will be recorded, and a summary will be published in the university magazine. Visit the library or the campus website to read the latest edition and to enroll in the workshop.",
      ],
      vi: [
        "Đại học Westbrook vui mừng thông báo một chuỗi bài giảng công khai mới. Giáo sư Elena Park, một nhà nghiên cứu và tác giả nổi tiếng, sẽ thảo luận các nghiên cứu gần đây về khoa học và giáo dục.",
        "Các bài giảng mở cho sinh viên, giáo viên và nhà báo. Cần đăng ký trước, và chứng chỉ sẽ được cấp cho bất kỳ ai hoàn thành khóa học. Học bổng dành cho sinh viên sau đại học.",
        "Mỗi buổi sẽ được ghi hình, và bản tóm tắt sẽ được đăng trên tạp chí của trường. Hãy đến thư viện hoặc trang web của trường để đọc ấn bản mới nhất và ghi danh vào buổi hội thảo.",
      ],
    },
    dialogue: {
      title: "At the editorial office",
      lines: [
        ["Editor", "Is your article ready? We plan to publish it in the next issue.", "Bài viết của bạn xong chưa? Chúng tôi dự định đăng ở số tới."],
        ["Nora", "Almost. I still need to interview the author and check a few facts.", "Gần xong. Tôi còn phải phỏng vấn tác giả và kiểm tra vài thông tin."],
        ["Editor", "The deadline is Thursday. Please send the draft, and the photographer will add the pictures.", "Hạn chót là thứ Năm. Hãy gửi bản nháp, và nhiếp ảnh gia sẽ thêm hình."],
        ["Nora", "Will the story appear online as well?", "Bài có lên trang web luôn không?"],
        ["Editor", "Yes, and we'll promote it through our newsletter. Our subscribers love this series.", "Có, và chúng tôi sẽ quảng bá qua bản tin. Người đăng ký rất thích loạt bài này."],
        ["Nora", "Great. I'll also send a copy to the university library.", "Tuyệt. Tôi cũng sẽ gửi một bản cho thư viện trường."],
      ],
    },
  },
};
