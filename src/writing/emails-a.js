export default [
  {
    id: "em-hr-1", topic: "hr", title: "Job Offer Follow-up",
    from: "Linda Park, Human Resources Manager", subject: "Your Job Offer at Brightway Logistics",
    body: [
      "Dear Mr. Rivera,",
      "Thank you for interviewing for the operations coordinator position last week. We were impressed with your experience and would like to offer you the job. The offer letter is attached to this email.",
      "Please let us know whether you have any questions about the position. We would also like to know when you would be available to begin working with us."
    ],
    bodyVi: [
      "Kính gửi ông Rivera,",
      "Cảm ơn ông đã tham gia phỏng vấn vị trí điều phối viên vận hành vào tuần trước. Chúng tôi rất ấn tượng với kinh nghiệm của ông và muốn mời ông nhận công việc này. Thư mời làm việc được đính kèm trong email này.",
      "Xin cho chúng tôi biết nếu ông có bất kỳ câu hỏi nào về vị trí. Chúng tôi cũng muốn biết khi nào ông có thể bắt đầu làm việc với chúng tôi."
    ],
    task: "Respond to the email. In your response, ask two questions and make one request.",
    taskVi: "Hãy trả lời email. Trong thư, đặt hai câu hỏi và đưa ra một yêu cầu.",
    points: [
      { vi: "Hỏi về lương hoặc phúc lợi", keys: ["salary", "pay", "wage", "benefit", "bonus"] },
      { vi: "Hỏi về ngày bắt đầu hoặc giờ làm", keys: ["start", "begin", "first day", "schedule", "hours"] },
      { vi: "Yêu cầu thêm thời gian hoặc gửi thêm tài liệu", keys: ["request", "could you", "please send", "extra time", "more time", "document", "copy", "extend"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Ms. Park,",
        "Thank you very much for the offer. I am delighted to be considered for the operations coordinator position, and I have read the offer letter carefully.",
        "I have two questions. First, could you tell me more about the salary and the benefits that come with the position? Second, what would my first day and regular working hours be? In addition, could you please send me a copy of the job description so that I can review my responsibilities before I give you my final answer?",
        "I look forward to hearing from you.",
        "Best regards,\nCarlos Rivera"
      ],
      vi: [
        "Kính gửi bà Park,",
        "Cảm ơn bà rất nhiều về lời mời. Tôi rất vui khi được cân nhắc cho vị trí điều phối viên vận hành, và tôi đã đọc kỹ thư mời làm việc.",
        "Tôi có hai câu hỏi. Thứ nhất, bà có thể cho tôi biết thêm về mức lương và các phúc lợi đi kèm vị trí này không? Thứ hai, ngày làm việc đầu tiên và giờ làm việc thông thường của tôi sẽ như thế nào? Ngoài ra, bà vui lòng gửi cho tôi một bản mô tả công việc để tôi xem xét trách nhiệm của mình trước khi đưa ra câu trả lời cuối cùng được không?",
        "Tôi mong sớm nhận được phản hồi của bà.",
        "Trân trọng,\nCarlos Rivera"
      ]
    },
    phrases: [
      { en: "Thank you very much for the offer.", vi: "Cảm ơn bà rất nhiều về lời mời." },
      { en: "Could you tell me more about …?", vi: "Bà có thể cho tôi biết thêm về … không?" },
      { en: "Could you please send me a copy of …", vi: "Bà vui lòng gửi cho tôi một bản của …" },
      { en: "I look forward to hearing from you.", vi: "Tôi mong sớm nhận được phản hồi của bà." }
    ]
  },
  {
    id: "em-hr-2", topic: "hr", title: "Employee Training Schedule",
    from: "Daniel Moore, Training Coordinator", subject: "Mandatory Safety Training Next Month",
    body: [
      "Dear Ms. Alvarez,",
      "All department supervisors are required to attend a two-day workplace safety training session next month. The sessions will be held on March 10 and March 11 at our main office.",
      "I understand that your team is busy at the end of the quarter. Please let me know if you can attend, and tell me how we can help you arrange coverage for your department."
    ],
    bodyVi: [
      "Kính gửi cô Alvarez,",
      "Tất cả giám sát viên các phòng ban phải tham dự khóa đào tạo an toàn lao động kéo dài hai ngày vào tháng tới. Các buổi học sẽ diễn ra vào ngày 10 và 11 tháng Ba tại văn phòng chính của chúng ta.",
      "Tôi hiểu rằng nhóm của cô đang bận vào cuối quý. Xin cho tôi biết liệu cô có thể tham dự không, và cho tôi biết chúng tôi có thể giúp cô sắp xếp người thay thế cho phòng ban như thế nào."
    ],
    task: "Respond to the email. In your response, explain one problem and suggest one solution.",
    taskVi: "Hãy trả lời email. Trong thư, giải thích một vấn đề và đề xuất một giải pháp.",
    points: [
      { vi: "Giải thích vấn đề (bận, trùng lịch, thiếu người)", keys: ["busy", "deadline", "conflict", "unable", "cannot", "unfortunately", "problem", "short"] },
      { vi: "Đề xuất giải pháp (buổi khác, cử người thay, học trực tuyến)", keys: ["suggest", "propose", "instead", "alternative", "another", "session", "attend", "online"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Mr. Moore,",
        "Thank you for the information about the safety training. Unfortunately, I cannot attend on March 10 because my team has an important quarterly deadline, and I am the only supervisor in the department that day.",
        "As an alternative, I would like to suggest that I attend a later session. If another session is available in April, I could join it without any problem. My assistant supervisor could also attend the March session instead, so that our department is still represented.",
        "Please let me know which option works best for you.",
        "Sincerely,\nMaria Alvarez"
      ],
      vi: [
        "Kính gửi ông Moore,",
        "Cảm ơn ông về thông tin liên quan đến khóa đào tạo an toàn. Rất tiếc, tôi không thể tham dự vào ngày 10 tháng Ba vì nhóm của tôi có một hạn chót quan trọng của quý, và hôm đó tôi là giám sát viên duy nhất trong phòng.",
        "Thay vào đó, tôi xin đề xuất tôi sẽ tham dự một buổi học sau. Nếu có buổi khác vào tháng Tư, tôi có thể tham gia mà không gặp vấn đề gì. Trợ lý giám sát của tôi cũng có thể tham dự buổi học tháng Ba để phòng chúng tôi vẫn có người đại diện.",
        "Xin cho tôi biết phương án nào phù hợp nhất với ông.",
        "Trân trọng,\nMaria Alvarez"
      ]
    },
    phrases: [
      { en: "Unfortunately, I cannot attend because …", vi: "Rất tiếc, tôi không thể tham dự vì …" },
      { en: "As an alternative, I would like to suggest …", vi: "Thay vào đó, tôi xin đề xuất …" },
      { en: "Please let me know which option works best for you.", vi: "Xin cho tôi biết phương án nào phù hợp nhất với ông." },
      { en: "so that our department is still represented", vi: "để phòng chúng tôi vẫn có người đại diện" }
    ]
  },
  {
    id: "em-office-1", topic: "office", title: "Rescheduling a Meeting",
    from: "Karen Zhou, Executive Assistant", subject: "Quarterly Planning Meeting",
    body: [
      "Hello Mr. Patel,",
      "The quarterly planning meeting originally scheduled for Thursday at 2:00 P.M. needs to be moved because the director has a client visit. We are considering Friday morning or Monday afternoon.",
      "Could you tell me which time is better for you? Also, I would appreciate it if you could let me know whether you need any equipment in the conference room."
    ],
    bodyVi: [
      "Xin chào ông Patel,",
      "Cuộc họp lập kế hoạch hằng quý vốn dự kiến vào thứ Năm lúc 2 giờ chiều cần được dời lại vì giám đốc có chuyến thăm khách hàng. Chúng tôi đang cân nhắc sáng thứ Sáu hoặc chiều thứ Hai.",
      "Ông có thể cho tôi biết thời gian nào thuận tiện hơn với ông không? Ngoài ra, tôi sẽ rất cảm kích nếu ông cho tôi biết ông có cần thiết bị nào trong phòng hội nghị không."
    ],
    task: "Respond to the email. In your response, confirm one time and make two requests.",
    taskVi: "Hãy trả lời email. Trong thư, xác nhận một thời gian và đưa ra hai yêu cầu.",
    points: [
      { vi: "Chọn/xác nhận thời gian họp", keys: ["friday", "monday", "morning", "afternoon", "prefer", "confirm", "works"] },
      { vi: "Yêu cầu thiết bị trong phòng họp", keys: ["projector", "equipment", "screen", "laptop", "microphone", "need", "set up", "whiteboard"] },
      { vi: "Yêu cầu khác (gửi chương trình họp, nhắc lịch…)", keys: ["agenda", "send", "reminder", "invite", "calendar", "please", "request", "notify", "materials"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Hello Ms. Zhou,",
        "Thank you for letting me know. Friday morning works best for me, so I would like to confirm that time.",
        "I have two requests. First, could you please set up a projector and a screen in the conference room? I will be presenting the sales figures. Second, could you send me the agenda and the updated calendar invitation by Wednesday so that I can prepare my materials?",
        "Thank you for your help.",
        "Best regards,\nRaj Patel"
      ],
      vi: [
        "Xin chào cô Zhou,",
        "Cảm ơn cô đã báo cho tôi. Sáng thứ Sáu là thuận tiện nhất với tôi, vì vậy tôi muốn xác nhận thời gian đó.",
        "Tôi có hai yêu cầu. Thứ nhất, cô vui lòng lắp đặt máy chiếu và màn hình trong phòng hội nghị được không? Tôi sẽ trình bày số liệu bán hàng. Thứ hai, cô có thể gửi cho tôi chương trình họp và lời mời lịch đã cập nhật trước thứ Tư để tôi chuẩn bị tài liệu được không?",
        "Cảm ơn sự giúp đỡ của cô.",
        "Trân trọng,\nRaj Patel"
      ]
    },
    phrases: [
      { en: "Friday morning works best for me.", vi: "Sáng thứ Sáu là thuận tiện nhất với tôi." },
      { en: "I would like to confirm that time.", vi: "Tôi muốn xác nhận thời gian đó." },
      { en: "Could you please set up …?", vi: "Bạn vui lòng chuẩn bị/lắp đặt … được không?" },
      { en: "so that I can prepare my materials", vi: "để tôi có thể chuẩn bị tài liệu" }
    ]
  },
  {
    id: "em-office-2", topic: "office", title: "Office Renovation Notice",
    from: "Greg Hamilton, Facilities Manager", subject: "Third-Floor Renovation Schedule",
    body: [
      "Dear Ms. Tanaka,",
      "Beginning next Monday, the third floor will be renovated for two weeks. Employees on that floor will need to work in other areas of the building during this time.",
      "We would like your department to share your needs and concerns with us. Please reply with any questions you may have."
    ],
    bodyVi: [
      "Kính gửi cô Tanaka,",
      "Bắt đầu từ thứ Hai tuần sau, tầng ba sẽ được cải tạo trong hai tuần. Nhân viên ở tầng đó sẽ phải làm việc ở các khu vực khác của tòa nhà trong thời gian này.",
      "Chúng tôi muốn phòng của cô chia sẻ nhu cầu và mối lo ngại với chúng tôi. Xin trả lời kèm bất kỳ câu hỏi nào cô có."
    ],
    task: "Respond to the email. In your response, ask two questions and make one request.",
    taskVi: "Hãy trả lời email. Trong thư, đặt hai câu hỏi và đưa ra một yêu cầu.",
    points: [
      { vi: "Hỏi nhân viên sẽ làm việc ở đâu", keys: ["where", "location", "area", "floor", "desk", "space", "room"] },
      { vi: "Hỏi về tiếng ồn, mạng hoặc cách liên lạc trong thời gian cải tạo", keys: ["noise", "internet", "network", "wi-fi", "phone", "access", "parking", "contact", "how"] },
      { vi: "Yêu cầu (cho biết sớm, cung cấp bản đồ, bố trí chỗ ngồi)", keys: ["request", "please", "could you", "would you", "send", "provide", "notify", "inform", "let me know"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Mr. Hamilton,",
        "Thank you for the notice about the renovation. My team of twelve employees will be affected, so we have a few questions.",
        "First, where will my team be working during the two weeks? Second, will we still have access to the internet and our printers in the temporary area? I would also like to request a floor plan of the new workspace by Friday so that I can assign desks to everyone in advance.",
        "Thank you for your cooperation.",
        "Sincerely,\nYuki Tanaka"
      ],
      vi: [
        "Kính gửi ông Hamilton,",
        "Cảm ơn ông về thông báo cải tạo. Nhóm mười hai nhân viên của tôi sẽ bị ảnh hưởng, nên chúng tôi có vài câu hỏi.",
        "Thứ nhất, nhóm của tôi sẽ làm việc ở đâu trong hai tuần đó? Thứ hai, chúng tôi vẫn có thể dùng internet và máy in ở khu vực tạm thời chứ? Tôi cũng xin yêu cầu một sơ đồ mặt bằng của không gian làm việc mới trước thứ Sáu để tôi có thể phân bàn cho mọi người từ trước.",
        "Cảm ơn sự hợp tác của ông.",
        "Trân trọng,\nYuki Tanaka"
      ]
    },
    phrases: [
      { en: "Thank you for the notice about …", vi: "Cảm ơn về thông báo liên quan đến …" },
      { en: "I would also like to request …", vi: "Tôi cũng xin yêu cầu …" },
      { en: "Will we still have access to …?", vi: "Chúng tôi vẫn có thể sử dụng … chứ?" },
      { en: "in advance", vi: "trước, từ trước" }
    ]
  },
  {
    id: "em-finance-1", topic: "finance", title: "Questioning a Bank Fee",
    from: "Susan Clarke, Customer Service Representative", subject: "Your Recent Account Statement",
    body: [
      "Dear Mr. Okafor,",
      "Thank you for contacting Harbor Trust Bank. We received your message about the monthly service fee on your business account. According to our records, the fee was charged because your balance fell below the required minimum last month.",
      "We would be happy to review your account. Please tell us what you would like us to do."
    ],
    bodyVi: [
      "Kính gửi ông Okafor,",
      "Cảm ơn ông đã liên hệ Ngân hàng Harbor Trust. Chúng tôi đã nhận được tin nhắn của ông về phí dịch vụ hằng tháng trên tài khoản doanh nghiệp. Theo hồ sơ của chúng tôi, khoản phí này được tính do số dư của ông xuống dưới mức tối thiểu yêu cầu vào tháng trước.",
      "Chúng tôi sẵn lòng xem xét tài khoản của ông. Xin cho chúng tôi biết ông muốn chúng tôi làm gì."
    ],
    task: "Respond to the email. In your response, explain one problem and make one request.",
    taskVi: "Hãy trả lời email. Trong thư, giải thích một vấn đề và đưa ra một yêu cầu.",
    points: [
      { vi: "Giải thích vấn đề (số dư thấp do chậm thanh toán/chuyển khoản)", keys: ["balance", "payment", "transfer", "delay", "late", "deposit", "client", "problem", "because"] },
      { vi: "Yêu cầu hoàn phí hoặc miễn phí", keys: ["refund", "waive", "remove", "reverse", "cancel", "credit", "return", "request"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Ms. Clarke,",
        "Thank you for your quick reply. I understand why the fee was charged, but I would like to explain the problem. One of my largest clients paid an invoice late, so the deposit arrived four days after the end of the month. Because of that delay, my balance was temporarily below the minimum.",
        "Since this was an unusual situation, I would like to request that the bank waive the fee and refund the amount to my account. My balance is now well above the required minimum.",
        "I appreciate your help with this matter.",
        "Sincerely,\nDavid Okafor"
      ],
      vi: [
        "Kính gửi bà Clarke,",
        "Cảm ơn bà đã phản hồi nhanh chóng. Tôi hiểu vì sao khoản phí được tính, nhưng tôi xin giải thích vấn đề. Một trong những khách hàng lớn nhất của tôi thanh toán hóa đơn trễ, nên khoản tiền gửi đến sau cuối tháng bốn ngày. Do sự chậm trễ đó, số dư của tôi tạm thời thấp hơn mức tối thiểu.",
        "Vì đây là tình huống bất thường, tôi xin yêu cầu ngân hàng miễn khoản phí và hoàn lại số tiền vào tài khoản của tôi. Hiện số dư của tôi đã cao hơn nhiều so với mức tối thiểu yêu cầu.",
        "Tôi rất cảm kích sự giúp đỡ của bà trong việc này.",
        "Trân trọng,\nDavid Okafor"
      ]
    },
    phrases: [
      { en: "I would like to explain the problem.", vi: "Tôi xin giải thích vấn đề." },
      { en: "I would like to request that you waive the fee.", vi: "Tôi xin yêu cầu bà miễn khoản phí." },
      { en: "Because of that delay, …", vi: "Do sự chậm trễ đó, …" },
      { en: "I appreciate your help with this matter.", vi: "Tôi rất cảm kích sự giúp đỡ của bà trong việc này." }
    ]
  },
  {
    id: "em-finance-2", topic: "finance", title: "Expense Report Approval",
    from: "Peter Lindqvist, Accounting Supervisor", subject: "Missing Receipts on Your Expense Report",
    body: [
      "Dear Ms. Gomez,",
      "I have reviewed the expense report you submitted for your business trip to Chicago. The total is $1,240, but receipts are missing for two taxi rides and one dinner.",
      "Reimbursement cannot be processed until we receive the missing receipts. Please confirm that you will send them, and let me know if you have any questions about our reimbursement policy."
    ],
    bodyVi: [
      "Kính gửi cô Gomez,",
      "Tôi đã xem xét báo cáo chi phí cô nộp cho chuyến công tác đến Chicago. Tổng cộng là 1.240 đô la, nhưng thiếu biên lai cho hai chuyến taxi và một bữa tối.",
      "Việc hoàn chi phí không thể được xử lý cho đến khi chúng tôi nhận được các biên lai còn thiếu. Xin xác nhận rằng cô sẽ gửi chúng, và cho tôi biết nếu cô có thắc mắc về chính sách hoàn chi phí của chúng tôi."
    ],
    task: "Respond to the email. In your response, confirm one action and ask one question.",
    taskVi: "Hãy trả lời email. Trong thư, xác nhận một hành động và đặt một câu hỏi.",
    points: [
      { vi: "Xác nhận sẽ gửi biên lai", keys: ["receipt", "send", "submit", "provide", "will", "attach", "forward"] },
      { vi: "Hỏi về thời gian hoàn tiền hoặc chính sách", keys: ["when", "how long", "reimburse", "policy", "payment", "deposit", "receive", "process", "deadline"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Mr. Lindqvist,",
        "Thank you for reviewing my expense report. I apologize for the missing documents. I will send you the receipts for the two taxi rides by tomorrow afternoon. Since the restaurant provided only a paper copy, I will scan it and attach it to my reply as well.",
        "Could you please tell me how long the reimbursement process takes after you receive everything? Also, when can I expect the payment to appear in my bank account?",
        "Thank you for your patience.",
        "Best regards,\nLucia Gomez"
      ],
      vi: [
        "Kính gửi ông Lindqvist,",
        "Cảm ơn ông đã xem xét báo cáo chi phí của tôi. Tôi xin lỗi vì các giấy tờ còn thiếu. Tôi sẽ gửi cho ông biên lai của hai chuyến taxi trước chiều mai. Vì nhà hàng chỉ đưa bản giấy, tôi cũng sẽ quét và đính kèm vào thư trả lời của mình.",
        "Ông vui lòng cho tôi biết quy trình hoàn chi phí mất bao lâu sau khi ông nhận đủ không? Ngoài ra, khi nào tôi có thể nhận được khoản tiền trong tài khoản ngân hàng?",
        "Cảm ơn sự kiên nhẫn của ông.",
        "Trân trọng,\nLucia Gomez"
      ]
    },
    phrases: [
      { en: "I apologize for the missing documents.", vi: "Tôi xin lỗi vì các giấy tờ còn thiếu." },
      { en: "I will send you the receipts by …", vi: "Tôi sẽ gửi cho ông các biên lai trước …" },
      { en: "How long does the reimbursement process take?", vi: "Quy trình hoàn chi phí mất bao lâu?" },
      { en: "Thank you for your patience.", vi: "Cảm ơn sự kiên nhẫn của ông." }
    ]
  },
  {
    id: "em-marketing-1", topic: "marketing", title: "Customer Complaint About a Product",
    from: "Helen Brooks, Customer", subject: "Problem With My Blender",
    body: [
      "To the Customer Support Team,",
      "Two weeks ago I purchased the Vita-Mix 500 blender from your online store. Unfortunately, the motor stopped working after only five uses, and the machine now makes a strange noise.",
      "I would like to know what my options are. I have kept the box and the receipt."
    ],
    bodyVi: [
      "Gửi đội ngũ hỗ trợ khách hàng,",
      "Hai tuần trước, tôi đã mua máy xay sinh tố Vita-Mix 500 từ cửa hàng trực tuyến của quý công ty. Đáng tiếc là động cơ ngừng hoạt động chỉ sau năm lần sử dụng, và máy hiện phát ra tiếng ồn lạ.",
      "Tôi muốn biết các lựa chọn của mình là gì. Tôi vẫn giữ hộp và hóa đơn."
    ],
    task: "Respond to the email. In your response, apologize, and offer two solutions.",
    taskVi: "Hãy trả lời email. Trong thư, xin lỗi và đề xuất hai giải pháp.",
    points: [
      { vi: "Xin lỗi vì sự bất tiện", keys: ["sorry", "apologize", "apology", "regret", "inconvenience"] },
      { vi: "Đề xuất giải pháp thứ nhất (đổi sản phẩm mới)", keys: ["replace", "replacement", "exchange", "new", "send you"] },
      { vi: "Đề xuất giải pháp thứ hai (hoàn tiền)", keys: ["refund", "money back", "reimburse", "credit", "return"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Ms. Brooks,",
        "I am very sorry to hear about the problem with your blender, and I sincerely apologize for the inconvenience.",
        "We can offer you two solutions. First, we can send you a brand-new replacement blender free of charge, and we will include a prepaid label so that you can return the damaged one. Second, if you prefer, we can give you a full refund to your original payment method as soon as we receive the product.",
        "Please let me know which option you would like, and we will take care of it right away.",
        "Sincerely,\nTom Reyes\nCustomer Support"
      ],
      vi: [
        "Kính gửi bà Brooks,",
        "Tôi rất tiếc khi biết về sự cố với máy xay sinh tố của bà, và tôi chân thành xin lỗi vì sự bất tiện này.",
        "Chúng tôi có thể đưa ra hai giải pháp. Thứ nhất, chúng tôi có thể gửi cho bà một máy xay mới hoàn toàn để thay thế miễn phí, kèm nhãn gửi trả đã trả phí để bà gửi lại chiếc bị hỏng. Thứ hai, nếu bà muốn, chúng tôi có thể hoàn lại toàn bộ tiền vào phương thức thanh toán ban đầu ngay khi nhận được sản phẩm.",
        "Xin cho tôi biết bà muốn chọn phương án nào, và chúng tôi sẽ xử lý ngay.",
        "Trân trọng,\nTom Reyes\nHỗ trợ khách hàng"
      ]
    },
    phrases: [
      { en: "I sincerely apologize for the inconvenience.", vi: "Tôi chân thành xin lỗi vì sự bất tiện này." },
      { en: "We can send you a replacement free of charge.", vi: "Chúng tôi có thể gửi sản phẩm thay thế miễn phí." },
      { en: "a full refund to your original payment method", vi: "hoàn tiền đầy đủ vào phương thức thanh toán ban đầu" },
      { en: "We will take care of it right away.", vi: "Chúng tôi sẽ xử lý ngay." }
    ]
  },
  {
    id: "em-marketing-2", topic: "marketing", title: "Advertising Campaign Proposal",
    from: "Jason Wu, Marketing Director, SunPeak Outdoors", subject: "Spring Advertising Campaign",
    body: [
      "Dear Ms. Silva,",
      "We are planning a spring advertising campaign for our new line of hiking boots, and your agency was recommended to us. We would like to run both online and magazine advertisements for about six weeks.",
      "Before we make a decision, we need more information about your services and pricing."
    ],
    bodyVi: [
      "Kính gửi cô Silva,",
      "Chúng tôi đang lên kế hoạch cho chiến dịch quảng cáo mùa xuân cho dòng giày đi bộ đường dài mới, và công ty quảng cáo của cô đã được giới thiệu cho chúng tôi. Chúng tôi muốn chạy cả quảng cáo trực tuyến lẫn trên tạp chí trong khoảng sáu tuần.",
      "Trước khi quyết định, chúng tôi cần thêm thông tin về dịch vụ và giá của cô."
    ],
    task: "Respond to the email. In your response, give two pieces of information and make one request.",
    taskVi: "Hãy trả lời email. Trong thư, cung cấp hai thông tin và đưa ra một yêu cầu.",
    points: [
      { vi: "Cung cấp thông tin về dịch vụ", keys: ["service", "design", "social media", "online", "magazine", "offer", "provide", "include"] },
      { vi: "Cung cấp thông tin về giá hoặc thời gian", keys: ["price", "cost", "fee", "rate", "$", "week", "timeline", "package", "budget"] },
      { vi: "Yêu cầu họp hoặc cung cấp ngân sách/mục tiêu", keys: ["meeting", "meet", "call", "budget", "request", "please", "could you", "schedule", "discuss"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Mr. Wu,",
        "Thank you for considering our agency for your spring campaign. We would be glad to help SunPeak Outdoors.",
        "Our six-week package includes online banner advertisements, social media posts, and two full-page magazine advertisements, all designed by our creative team. The price for this package starts at $18,000, depending on the magazines you choose.",
        "To prepare a detailed proposal, could you please send me your target audience and your approximate budget? I would also be happy to schedule a short meeting next week to discuss your goals.",
        "Best regards,\nAna Silva"
      ],
      vi: [
        "Kính gửi ông Wu,",
        "Cảm ơn ông đã cân nhắc công ty chúng tôi cho chiến dịch mùa xuân. Chúng tôi rất vui được giúp SunPeak Outdoors.",
        "Gói sáu tuần của chúng tôi bao gồm quảng cáo biểu ngữ trực tuyến, bài đăng mạng xã hội và hai quảng cáo toàn trang trên tạp chí, tất cả do đội ngũ sáng tạo của chúng tôi thiết kế. Giá của gói này bắt đầu từ 18.000 đô la, tùy thuộc vào các tạp chí ông chọn.",
        "Để chuẩn bị một đề xuất chi tiết, ông vui lòng gửi cho tôi đối tượng mục tiêu và ngân sách dự kiến được không? Tôi cũng sẵn lòng sắp xếp một cuộc họp ngắn vào tuần tới để trao đổi về các mục tiêu của ông.",
        "Trân trọng,\nAna Silva"
      ]
    },
    phrases: [
      { en: "Thank you for considering our agency.", vi: "Cảm ơn ông đã cân nhắc công ty chúng tôi." },
      { en: "Our package includes …", vi: "Gói của chúng tôi bao gồm …" },
      { en: "depending on …", vi: "tùy thuộc vào …" },
      { en: "I would be happy to schedule a meeting.", vi: "Tôi sẵn lòng sắp xếp một cuộc họp." }
    ]
  },
  {
    id: "em-manufacturing-1", topic: "manufacturing", title: "Delayed Shipment",
    from: "Omar Hassan, Purchasing Manager", subject: "Order #4471 Has Not Arrived",
    body: [
      "Dear Ms. Fischer,",
      "We placed order #4471 for 500 steel brackets three weeks ago. The delivery was promised for last Friday, but nothing has arrived and we have not received any update.",
      "Our assembly line will stop on Thursday if we do not receive these parts. Please explain what happened and tell us what you plan to do."
    ],
    bodyVi: [
      "Kính gửi bà Fischer,",
      "Chúng tôi đã đặt đơn hàng số 4471 gồm 500 giá đỡ thép cách đây ba tuần. Việc giao hàng được hứa vào thứ Sáu tuần trước, nhưng chưa có gì đến và chúng tôi cũng không nhận được thông tin cập nhật nào.",
      "Dây chuyền lắp ráp của chúng tôi sẽ dừng vào thứ Năm nếu không nhận được các linh kiện này. Xin giải thích điều gì đã xảy ra và cho chúng tôi biết bà định làm gì."
    ],
    task: "Respond to the email. In your response, explain one problem and suggest one solution.",
    taskVi: "Hãy trả lời email. Trong thư, giải thích một vấn đề và đề xuất một giải pháp.",
    points: [
      { vi: "Giải thích nguyên nhân chậm trễ", keys: ["delay", "because", "due to", "caused", "shortage", "problem", "machine", "customs", "reason"] },
      { vi: "Đề xuất giải pháp (giao một phần, giao nhanh, đổi vận chuyển)", keys: ["express", "partial", "ship", "deliver", "arrive", "send", "overnight", "by thursday", "offer", "suggest"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Mr. Hassan,",
        "I sincerely apologize for the delay with order #4471. The problem was caused by a machine breakdown in our factory last week, and I should have informed you sooner.",
        "To solve this problem, I suggest that we ship 300 of the brackets by express delivery tomorrow, so they will arrive before Thursday. The remaining 200 will be sent on Monday. We will pay for the express shipping, and I will send you the tracking number as soon as it is available.",
        "Thank you for your understanding.",
        "Sincerely,\nAnna Fischer"
      ],
      vi: [
        "Kính gửi ông Hassan,",
        "Tôi chân thành xin lỗi về sự chậm trễ của đơn hàng số 4471. Vấn đề do một máy móc trong nhà máy của chúng tôi bị hỏng vào tuần trước, và lẽ ra tôi phải báo cho ông sớm hơn.",
        "Để giải quyết vấn đề này, tôi đề xuất chúng tôi giao 300 giá đỡ bằng chuyển phát nhanh vào ngày mai, để chúng đến trước thứ Năm. 200 chiếc còn lại sẽ được gửi vào thứ Hai. Chúng tôi sẽ chi trả phí chuyển phát nhanh, và tôi sẽ gửi ông mã theo dõi ngay khi có.",
        "Cảm ơn sự thông cảm của ông.",
        "Trân trọng,\nAnna Fischer"
      ]
    },
    phrases: [
      { en: "I sincerely apologize for the delay.", vi: "Tôi chân thành xin lỗi về sự chậm trễ." },
      { en: "The problem was caused by …", vi: "Vấn đề do … gây ra." },
      { en: "I suggest that we ship … by express delivery.", vi: "Tôi đề xuất chúng tôi giao … bằng chuyển phát nhanh." },
      { en: "the tracking number", vi: "mã theo dõi vận đơn" }
    ]
  },
  {
    id: "em-manufacturing-2", topic: "manufacturing", title: "Warehouse Inventory Check",
    from: "Rita Novak, Warehouse Supervisor", subject: "Annual Inventory Count",
    body: [
      "Hello Mr. Chen,",
      "The annual inventory count will take place this Saturday, and we need volunteers from the production department to help. The work will take about six hours, and employees will receive overtime pay.",
      "Please confirm whether you can join us. I would also like to know how many of your team members are available."
    ],
    bodyVi: [
      "Xin chào ông Chen,",
      "Đợt kiểm kê hàng tồn kho hằng năm sẽ diễn ra vào thứ Bảy này, và chúng tôi cần các tình nguyện viên từ bộ phận sản xuất đến giúp. Công việc sẽ mất khoảng sáu giờ, và nhân viên sẽ được trả lương làm thêm giờ.",
      "Xin xác nhận liệu ông có thể tham gia không. Tôi cũng muốn biết có bao nhiêu thành viên trong nhóm của ông sẵn sàng."
    ],
    task: "Respond to the email. In your response, confirm your participation, give one piece of information, and ask one question.",
    taskVi: "Hãy trả lời email. Trong thư, xác nhận tham gia, cung cấp một thông tin và đặt một câu hỏi.",
    points: [
      { vi: "Xác nhận tham gia", keys: ["join", "attend", "participate", "help", "available", "confirm", "can"] },
      { vi: "Cho biết số người của nhóm", keys: ["team", "members", "people", "employees", "workers", "five", "four", "three", "six", "eight"] },
      { vi: "Hỏi về giờ bắt đầu, trang bị hoặc nơi tập trung", keys: ["what time", "when", "start", "begin", "where", "meet", "safety", "equipment", "bring", "wear", "lunch"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Hello Ms. Novak,",
        "Thank you for the invitation. I am happy to confirm that I can join the inventory count this Saturday and help with the work.",
        "Six members of my team are also available, so we will have seven people from the production department in total. Could you tell me what time we should arrive and where we should meet? In addition, will we need to bring any safety equipment, such as gloves or vests?",
        "I appreciate the opportunity to help.",
        "Best regards,\nWei Chen"
      ],
      vi: [
        "Xin chào bà Novak,",
        "Cảm ơn lời mời của bà. Tôi vui lòng xác nhận rằng tôi có thể tham gia kiểm kê vào thứ Bảy này và giúp công việc.",
        "Sáu thành viên trong nhóm của tôi cũng sẵn sàng, nên chúng tôi sẽ có tổng cộng bảy người từ bộ phận sản xuất. Bà có thể cho tôi biết chúng tôi nên đến lúc mấy giờ và tập trung ở đâu không? Ngoài ra, chúng tôi có cần mang thiết bị bảo hộ nào như găng tay hay áo phản quang không?",
        "Tôi rất trân trọng cơ hội được giúp đỡ.",
        "Trân trọng,\nWei Chen"
      ]
    },
    phrases: [
      { en: "I am happy to confirm that I can join …", vi: "Tôi vui lòng xác nhận rằng tôi có thể tham gia …" },
      { en: "members of my team are also available", vi: "các thành viên trong nhóm của tôi cũng sẵn sàng" },
      { en: "Could you tell me what time we should arrive?", vi: "Bà có thể cho tôi biết chúng tôi nên đến lúc mấy giờ không?" },
      { en: "I appreciate the opportunity to help.", vi: "Tôi trân trọng cơ hội được giúp đỡ." }
    ]
  },
  {
    id: "em-travel-1", topic: "travel", title: "Hotel Reservation Change",
    from: "Maria Lopez, Guest Relations, Seaside Grand Hotel", subject: "Your Reservation 8820",
    body: [
      "Dear Mr. Anderson,",
      "Thank you for choosing Seaside Grand Hotel. We have received your reservation for three nights beginning on June 5. Unfortunately, the ocean-view room you requested is not available on the first night.",
      "We can offer a city-view room for that night at a lower price. Please tell us how you would like to proceed."
    ],
    bodyVi: [
      "Kính gửi ông Anderson,",
      "Cảm ơn ông đã chọn khách sạn Seaside Grand. Chúng tôi đã nhận đặt phòng của ông cho ba đêm bắt đầu từ ngày 5 tháng Sáu. Rất tiếc, phòng hướng biển mà ông yêu cầu không còn trống vào đêm đầu tiên.",
      "Chúng tôi có thể cung cấp phòng hướng thành phố cho đêm đó với giá thấp hơn. Xin cho chúng tôi biết ông muốn tiến hành như thế nào."
    ],
    task: "Respond to the email. In your response, ask two questions and make one request.",
    taskVi: "Hãy trả lời email. Trong thư, đặt hai câu hỏi và đưa ra một yêu cầu.",
    points: [
      { vi: "Hỏi về mức giảm giá hoặc chênh lệch giá", keys: ["price", "discount", "rate", "cost", "charge", "cheaper", "how much", "difference"] },
      { vi: "Hỏi về bữa sáng, đưa đón hoặc tiện ích", keys: ["breakfast", "shuttle", "airport", "parking", "wi-fi", "pool", "check-in", "late", "transfer"] },
      { vi: "Yêu cầu chuyển sang phòng hướng biển các đêm còn lại", keys: ["ocean", "move", "transfer", "second night", "remaining", "request", "please", "upgrade", "switch"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Ms. Lopez,",
        "Thank you for your prompt reply. I accept your offer of the city-view room for the first night, but I have two questions. How much lower will the price be for that night? Also, is breakfast still included in my reservation?",
        "I would like to request that you move me to the ocean-view room for the second and third nights, as I originally reserved. Please confirm this in writing.",
        "Thank you for your help.",
        "Sincerely,\nPaul Anderson"
      ],
      vi: [
        "Kính gửi bà Lopez,",
        "Cảm ơn bà đã phản hồi nhanh chóng. Tôi chấp nhận đề nghị phòng hướng thành phố cho đêm đầu, nhưng tôi có hai câu hỏi. Giá cho đêm đó sẽ thấp hơn bao nhiêu? Ngoài ra, bữa sáng vẫn được bao gồm trong đặt phòng của tôi chứ?",
        "Tôi xin yêu cầu bà chuyển tôi sang phòng hướng biển cho đêm thứ hai và thứ ba, như tôi đã đặt ban đầu. Xin xác nhận bằng văn bản.",
        "Cảm ơn sự giúp đỡ của bà.",
        "Trân trọng,\nPaul Anderson"
      ]
    },
    phrases: [
      { en: "I accept your offer of …", vi: "Tôi chấp nhận đề nghị … của bà." },
      { en: "How much lower will the price be?", vi: "Giá sẽ thấp hơn bao nhiêu?" },
      { en: "I would like to request that you move me to …", vi: "Tôi xin yêu cầu bà chuyển tôi sang …" },
      { en: "Please confirm this in writing.", vi: "Xin xác nhận việc này bằng văn bản." }
    ]
  },
  {
    id: "em-travel-2", topic: "travel", title: "Flight Cancellation Rebooking",
    from: "Nathan Cole, Reservations Agent, BlueSky Airlines", subject: "Cancellation of Flight BS 204",
    body: [
      "Dear Ms. Dubois,",
      "We regret to inform you that flight BS 204 to Toronto on October 12 has been cancelled because of severe weather. We are sorry for the inconvenience this may cause to your trip.",
      "We can place you on the next available flight on October 13 at 9:30 A.M. Please let us know if that is acceptable, or whether you would prefer a refund."
    ],
    bodyVi: [
      "Kính gửi cô Dubois,",
      "Chúng tôi rất tiếc phải thông báo rằng chuyến bay BS 204 đến Toronto vào ngày 12 tháng Mười đã bị hủy do thời tiết khắc nghiệt. Chúng tôi xin lỗi vì sự bất tiện có thể ảnh hưởng đến chuyến đi của cô.",
      "Chúng tôi có thể xếp cô vào chuyến bay có chỗ kế tiếp vào ngày 13 tháng Mười lúc 9 giờ 30 sáng. Xin cho chúng tôi biết nếu cô chấp nhận, hoặc cô muốn được hoàn tiền."
    ],
    task: "Respond to the email. In your response, explain one problem and make two requests.",
    taskVi: "Hãy trả lời email. Trong thư, giải thích một vấn đề và đưa ra hai yêu cầu.",
    points: [
      { vi: "Giải thích vấn đề (có cuộc họp/hội nghị cần dự đúng ngày)", keys: ["meeting", "conference", "appointment", "important", "need to", "problem", "arrive", "attend", "because"] },
      { vi: "Yêu cầu chuyến bay sớm hơn hoặc hãng khác", keys: ["earlier", "morning", "another", "different", "airline", "flight", "evening", "request", "rebook", "book"] },
      { vi: "Yêu cầu khách sạn/phí/xác nhận", keys: ["hotel", "fee", "charge", "compensation", "confirm", "voucher", "meal", "free", "cover", "please"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Mr. Cole,",
        "Thank you for informing me about the cancellation. Unfortunately, this creates a problem for me because I must attend an important client conference in Toronto on the morning of October 13, so a flight at 9:30 A.M. would be too late.",
        "I would like to request a seat on an earlier flight, such as an evening flight on October 12 with another airline. I would also ask that the airline cover the cost of any additional hotel night and send me written confirmation of the new booking.",
        "I look forward to your reply.",
        "Sincerely,\nClaire Dubois"
      ],
      vi: [
        "Kính gửi ông Cole,",
        "Cảm ơn ông đã thông báo về việc hủy chuyến. Rất tiếc, điều này gây khó khăn cho tôi vì tôi phải tham dự một hội nghị khách hàng quan trọng ở Toronto vào sáng ngày 13 tháng Mười, nên chuyến bay lúc 9 giờ 30 sáng sẽ quá muộn.",
        "Tôi xin yêu cầu một chỗ trên chuyến bay sớm hơn, chẳng hạn chuyến buổi tối ngày 12 tháng Mười của hãng khác. Tôi cũng đề nghị hãng bay chi trả chi phí cho thêm bất kỳ đêm khách sạn nào và gửi cho tôi xác nhận bằng văn bản về đặt chỗ mới.",
        "Tôi mong nhận được phản hồi của ông.",
        "Trân trọng,\nClaire Dubois"
      ]
    },
    phrases: [
      { en: "Thank you for informing me about the cancellation.", vi: "Cảm ơn ông đã thông báo về việc hủy chuyến." },
      { en: "This creates a problem for me because …", vi: "Điều này gây khó khăn cho tôi vì …" },
      { en: "I would like to request a seat on …", vi: "Tôi xin yêu cầu một chỗ trên …" },
      { en: "written confirmation of the new booking", vi: "xác nhận bằng văn bản về đặt chỗ mới" }
    ]
  }
];
