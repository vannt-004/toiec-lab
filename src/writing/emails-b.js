export default [
  {
    id: "em-dining-1", topic: "dining", title: "Company Banquet Booking",
    from: "Linda Park, Event Coordinator at Harbor Bistro", subject: "Your annual banquet reservation",
    body: [
      "Thank you for choosing Harbor Bistro for your company's annual banquet on March 12. We have reserved our private dining room for you, and it can seat up to 80 guests.",
      "To finalize the arrangements, we need to know how many guests will attend and whether any of them have dietary restrictions. Please also let us know which of our three set menus you prefer. We will need your reply by Friday."
    ],
    bodyVi: [
      "Cảm ơn quý vị đã chọn Harbor Bistro cho bữa tiệc thường niên của công ty vào ngày 12 tháng 3. Chúng tôi đã giữ phòng ăn riêng cho quý vị, có sức chứa tối đa 80 khách.",
      "Để hoàn tất việc sắp xếp, chúng tôi cần biết có bao nhiêu khách sẽ tham dự và có ai ăn kiêng hay không. Xin cho chúng tôi biết quý vị thích thực đơn nào trong ba thực đơn cố định của chúng tôi. Chúng tôi cần phản hồi của quý vị trước thứ Sáu."
    ],
    task: "Respond to the email. In your response, ask two questions and make one request.",
    taskVi: "Hãy trả lời email. Trong thư, đặt hai câu hỏi và đưa ra một yêu cầu.",
    points: [
      { vi: "Hỏi về giá hoặc chi phí cho mỗi khách", keys: ["price", "cost", "fee", "charge", "rate"] },
      { vi: "Hỏi về thiết bị âm thanh/trình chiếu hoặc giờ giấc", keys: ["microphone", "projector", "equipment", "time", "arrive", "setup", "sound"] },
      { vi: "Yêu cầu gửi thực đơn hoặc xác nhận bằng văn bản", keys: ["send", "menu", "confirm", "email", "copy", "please"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Ms. Park,",
        "Thank you for your message. We are delighted that the private dining room is available for our banquet on March 12.",
        "I have two questions. What is the price per guest for each of the three set menus? Also, does the room include a microphone and a projector for our short awards ceremony?",
        "In addition, could you please send me a copy of all three menus by email? I will share them with my team and give you our final guest number and dietary needs before Friday.",
        "Best regards,\nDaniel Moore"
      ],
      vi: [
        "Kính gửi cô Park,",
        "Cảm ơn thư của cô. Chúng tôi rất vui vì phòng ăn riêng còn trống cho bữa tiệc ngày 12 tháng 3 của chúng tôi.",
        "Tôi có hai câu hỏi. Giá cho mỗi khách của từng trong ba thực đơn cố định là bao nhiêu? Ngoài ra, phòng có micro và máy chiếu cho buổi trao giải ngắn của chúng tôi không?",
        "Ngoài ra, cô vui lòng gửi cho tôi bản sao của cả ba thực đơn qua email được không? Tôi sẽ chia sẻ với nhóm và báo cô số khách cuối cùng cùng nhu cầu ăn uống trước thứ Sáu.",
        "Trân trọng,\nDaniel Moore"
      ]
    },
    phrases: [
      { en: "Thank you for your message.", vi: "Cảm ơn thư của quý vị." },
      { en: "Could you please send me …?", vi: "Bạn vui lòng gửi cho tôi … được không?" },
      { en: "I have two questions.", vi: "Tôi có hai câu hỏi." },
      { en: "I will let you know by Friday.", vi: "Tôi sẽ báo cho bạn trước thứ Sáu." }
    ]
  },
  {
    id: "em-dining-2", topic: "dining", title: "Catering Complaint",
    from: "Omar Reyes, Manager at Sunrise Catering", subject: "Feedback about yesterday's luncheon",
    body: [
      "I received your comment card saying that the lunch served at yesterday's training seminar was cold and arrived forty minutes late. I sincerely apologize for the inconvenience this caused your staff.",
      "Our delivery van broke down on the way to your office. We would like to make this right. Please tell me how you would like us to handle it."
    ],
    bodyVi: [
      "Tôi đã nhận được thẻ góp ý của quý vị cho biết bữa trưa phục vụ tại buổi hội thảo đào tạo hôm qua bị nguội và đến trễ bốn mươi phút. Tôi thành thật xin lỗi vì sự bất tiện đã gây ra cho nhân viên của quý vị.",
      "Xe giao hàng của chúng tôi bị hỏng trên đường đến văn phòng quý vị. Chúng tôi muốn khắc phục việc này. Xin cho tôi biết quý vị muốn chúng tôi xử lý như thế nào."
    ],
    task: "Respond to the email. In your response, explain how the problem affected your company and suggest one solution.",
    taskVi: "Hãy trả lời email. Trong thư, giải thích vấn đề đã ảnh hưởng đến công ty bạn như thế nào và đề xuất một giải pháp.",
    points: [
      { vi: "Giải thích ảnh hưởng của sự cố", keys: ["late", "cold", "delay", "affect", "waiting", "schedule", "hungry", "problem"] },
      { vi: "Đề xuất giải pháp (hoàn tiền, giảm giá…)", keys: ["refund", "discount", "credit", "suggest", "propose", "compensat", "free"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Mr. Reyes,",
        "Thank you for your apology and for your quick reply. I appreciate that you want to resolve this matter.",
        "Unfortunately, the late delivery affected our seminar badly. Thirty employees had to wait for forty minutes, so the afternoon schedule was delayed, and the food was cold when it finally arrived.",
        "To resolve the problem, I suggest a full refund for this order and a ten percent discount on our next booking. If you agree, please confirm the details in writing.",
        "Sincerely,\nHelen Brooks"
      ],
      vi: [
        "Kính gửi ông Reyes,",
        "Cảm ơn lời xin lỗi và phản hồi nhanh chóng của ông. Tôi đánh giá cao việc ông muốn giải quyết vấn đề này.",
        "Tiếc là việc giao hàng trễ đã ảnh hưởng nặng đến hội thảo của chúng tôi. Ba mươi nhân viên phải chờ bốn mươi phút nên lịch buổi chiều bị chậm, và khi đồ ăn đến thì đã nguội.",
        "Để giải quyết, tôi đề xuất hoàn tiền toàn bộ cho đơn hàng này và giảm giá mười phần trăm cho lần đặt tiếp theo. Nếu ông đồng ý, xin vui lòng xác nhận chi tiết bằng văn bản.",
        "Trân trọng,\nHelen Brooks"
      ]
    },
    phrases: [
      { en: "I appreciate your quick reply.", vi: "Tôi đánh giá cao phản hồi nhanh của ông/bà." },
      { en: "The delay affected our schedule.", vi: "Sự chậm trễ đã ảnh hưởng đến lịch trình của chúng tôi." },
      { en: "I suggest a full refund.", vi: "Tôi đề xuất hoàn tiền toàn bộ." },
      { en: "Please confirm the details in writing.", vi: "Vui lòng xác nhận chi tiết bằng văn bản." }
    ]
  },
  {
    id: "em-property-1", topic: "property", title: "Apartment Lease Renewal",
    from: "Karen Mills, Property Manager at Elm Court Apartments", subject: "Lease renewal for Apartment 4B",
    body: [
      "Your current lease for Apartment 4B will expire on June 30. We would be happy to have you stay for another year, and we are offering a renewal at the current monthly rent of $1,150.",
      "If you wish to renew, please let us know by May 15. We are also planning to repaint all hallways this summer, so some noise is expected during working hours."
    ],
    bodyVi: [
      "Hợp đồng thuê hiện tại của căn hộ 4B sẽ hết hạn vào ngày 30 tháng 6. Chúng tôi rất vui nếu quý vị ở thêm một năm nữa, và chúng tôi đề nghị gia hạn với giá thuê hiện tại là 1.150 đô la mỗi tháng.",
      "Nếu quý vị muốn gia hạn, xin cho chúng tôi biết trước ngày 15 tháng 5. Chúng tôi cũng dự định sơn lại tất cả hành lang vào mùa hè này, nên có thể sẽ có tiếng ồn trong giờ làm việc."
    ],
    task: "Respond to the email. In your response, confirm your decision, ask one question, and make one request.",
    taskVi: "Hãy trả lời email. Trong thư, xác nhận quyết định của bạn, đặt một câu hỏi và đưa ra một yêu cầu.",
    points: [
      { vi: "Xác nhận muốn gia hạn hợp đồng", keys: ["renew", "extend", "stay", "continue", "happy", "would like"] },
      { vi: "Hỏi một câu (thời gian sơn, thời hạn hợp đồng…)", keys: ["when", "how long", "which", "what", "date", "schedule", "paint"] },
      { vi: "Yêu cầu (sửa chữa, gửi hợp đồng mới…)", keys: ["request", "please", "could you", "repair", "fix", "send", "ask"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Ms. Mills,",
        "Thank you for your offer. I would like to renew my lease for another year at the current rent of $1,150.",
        "I have one question about the painting work. When will the hallway on the fourth floor be painted, and how long will it take?",
        "Also, could you please repair the leaking kitchen faucet in my apartment before the renewal begins? In addition, please send me the new lease agreement so I can sign it before May 15.",
        "Best regards,\nTom Alvarez"
      ],
      vi: [
        "Kính gửi cô Mills,",
        "Cảm ơn đề nghị của cô. Tôi muốn gia hạn hợp đồng thêm một năm với giá thuê hiện tại là 1.150 đô la.",
        "Tôi có một câu hỏi về việc sơn. Khi nào hành lang tầng bốn sẽ được sơn, và sẽ mất bao lâu?",
        "Ngoài ra, cô vui lòng sửa vòi nước nhà bếp đang bị rò trong căn hộ của tôi trước khi hợp đồng mới bắt đầu được không? Bên cạnh đó, xin gửi cho tôi hợp đồng thuê mới để tôi ký trước ngày 15 tháng 5.",
        "Trân trọng,\nTom Alvarez"
      ]
    },
    phrases: [
      { en: "I would like to renew my lease.", vi: "Tôi muốn gia hạn hợp đồng thuê." },
      { en: "Could you please repair …?", vi: "Bạn vui lòng sửa … được không?" },
      { en: "How long will it take?", vi: "Sẽ mất bao lâu?" },
      { en: "so I can sign it before …", vi: "để tôi có thể ký trước …" }
    ]
  },
  {
    id: "em-property-2", topic: "property", title: "Office Renovation Schedule",
    from: "Greg Hanson, Project Supervisor at Titan Builders", subject: "Renovation of your second-floor office",
    body: [
      "We are ready to begin renovating your second-floor office next Monday. The work includes new flooring, fresh paint, and updated lighting, and we expect it to take about three weeks.",
      "Because the work will be noisy, we recommend that your employees work elsewhere during the first week. Please tell us how you would like to proceed."
    ],
    bodyVi: [
      "Chúng tôi đã sẵn sàng bắt đầu cải tạo văn phòng tầng hai của quý vị vào thứ Hai tới. Công việc gồm lát sàn mới, sơn mới và nâng cấp hệ thống chiếu sáng, và chúng tôi dự kiến mất khoảng ba tuần.",
      "Vì công việc sẽ gây ồn, chúng tôi khuyên nhân viên của quý vị nên làm việc ở nơi khác trong tuần đầu tiên. Xin cho chúng tôi biết quý vị muốn tiến hành như thế nào."
    ],
    task: "Respond to the email. In your response, explain one concern and propose one solution.",
    taskVi: "Hãy trả lời email. Trong thư, nêu một mối lo ngại và đề xuất một giải pháp.",
    points: [
      { vi: "Nêu mối lo ngại (tiếng ồn, tiến độ, khách hàng…)", keys: ["concern", "worry", "noise", "noisy", "client", "customer", "problem", "disturb"] },
      { vi: "Đề xuất giải pháp (làm sau giờ, làm theo từng khu…)", keys: ["suggest", "propose", "recommend", "instead", "evening", "weekend", "after", "phase"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Mr. Hanson,",
        "Thank you for the update. We are glad that the renovation can start next Monday.",
        "My main concern is the noise. Our customer service team takes phone calls all day, and loud drilling would make it impossible to speak with clients.",
        "I would like to propose a different schedule. Could your crew do the noisiest work in the evenings and on weekends, and finish the quieter painting during the day? That way our employees could stay in the office.",
        "Please let me know if this is possible.",
        "Sincerely,\nRachel Kim"
      ],
      vi: [
        "Kính gửi ông Hanson,",
        "Cảm ơn ông đã cập nhật. Chúng tôi rất vui vì việc cải tạo có thể bắt đầu vào thứ Hai tới.",
        "Mối lo ngại chính của tôi là tiếng ồn. Nhóm chăm sóc khách hàng của chúng tôi nghe điện thoại cả ngày, và tiếng khoan lớn sẽ khiến việc nói chuyện với khách hàng là không thể.",
        "Tôi muốn đề xuất một lịch trình khác. Đội thợ của ông có thể làm những việc ồn nhất vào buổi tối và cuối tuần, còn việc sơn yên tĩnh hơn thì hoàn thành vào ban ngày không? Như vậy nhân viên của chúng tôi có thể ở lại văn phòng.",
        "Xin cho tôi biết liệu điều này có khả thi không.",
        "Trân trọng,\nRachel Kim"
      ]
    },
    phrases: [
      { en: "My main concern is …", vi: "Mối lo ngại chính của tôi là …" },
      { en: "I would like to propose …", vi: "Tôi muốn đề xuất …" },
      { en: "That way, our employees could …", vi: "Như vậy, nhân viên của chúng tôi có thể …" },
      { en: "Please let me know if this is possible.", vi: "Xin cho tôi biết điều này có khả thi không." }
    ]
  },
  {
    id: "em-tech-1", topic: "tech", title: "Software Upgrade Inquiry",
    from: "Priya Nair, Account Manager at CloudDesk Software", subject: "Upgrade to CloudDesk Pro",
    body: [
      "Thank you for being a CloudDesk customer for the past two years. We have just released CloudDesk Pro, which offers faster reporting, larger storage, and round-the-clock technical support.",
      "As a valued client, you can upgrade this month at a 20 percent discount. If you are interested, please tell me how many users your team has and when you would like the new version installed."
    ],
    bodyVi: [
      "Cảm ơn quý vị đã là khách hàng của CloudDesk trong hai năm qua. Chúng tôi vừa phát hành CloudDesk Pro, với khả năng báo cáo nhanh hơn, dung lượng lưu trữ lớn hơn và hỗ trợ kỹ thuật suốt ngày đêm.",
      "Là khách hàng quý giá, quý vị có thể nâng cấp trong tháng này với mức giảm giá 20 phần trăm. Nếu quý vị quan tâm, xin cho tôi biết nhóm của quý vị có bao nhiêu người dùng và khi nào quý vị muốn cài đặt phiên bản mới."
    ],
    task: "Respond to the email. In your response, ask two questions and make one request.",
    taskVi: "Hãy trả lời email. Trong thư, đặt hai câu hỏi và đưa ra một yêu cầu.",
    points: [
      { vi: "Hỏi về dữ liệu cũ có được chuyển sang không", keys: ["data", "file", "transfer", "migrate", "existing", "current", "compatible"] },
      { vi: "Hỏi về giá hoặc đào tạo/hỗ trợ", keys: ["price", "cost", "training", "support", "fee", "how much", "free"] },
      { vi: "Yêu cầu bản dùng thử hoặc tài liệu", keys: ["trial", "demo", "request", "send", "brochure", "details", "please"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Ms. Nair,",
        "Thank you for telling me about CloudDesk Pro. We have been happy with the current version, and the new features sound interesting.",
        "I have two questions. Will all of our existing data and reports be transferred automatically during the upgrade? Also, is training for new users included in the price?",
        "In addition, could you please send me a free trial version of the software? I would like my team of twelve users to test it before we make a final decision.",
        "Thank you for your help.",
        "Best regards,\nAndrew Cole"
      ],
      vi: [
        "Kính gửi cô Nair,",
        "Cảm ơn cô đã cho tôi biết về CloudDesk Pro. Chúng tôi hài lòng với phiên bản hiện tại, và các tính năng mới nghe rất thú vị.",
        "Tôi có hai câu hỏi. Toàn bộ dữ liệu và báo cáo hiện có của chúng tôi sẽ được chuyển tự động trong quá trình nâng cấp chứ? Ngoài ra, việc đào tạo cho người dùng mới có nằm trong giá không?",
        "Bên cạnh đó, cô vui lòng gửi cho tôi bản dùng thử miễn phí của phần mềm được không? Tôi muốn nhóm mười hai người dùng của mình thử nghiệm trước khi chúng tôi đưa ra quyết định cuối cùng.",
        "Cảm ơn sự giúp đỡ của cô.",
        "Trân trọng,\nAndrew Cole"
      ]
    },
    phrases: [
      { en: "Will our existing data be transferred?", vi: "Dữ liệu hiện có của chúng tôi có được chuyển không?" },
      { en: "Is training included in the price?", vi: "Việc đào tạo có nằm trong giá không?" },
      { en: "Could you please send me a free trial?", vi: "Bạn vui lòng gửi cho tôi bản dùng thử miễn phí được không?" },
      { en: "before we make a final decision", vi: "trước khi chúng tôi đưa ra quyết định cuối cùng" }
    ]
  },
  {
    id: "em-tech-2", topic: "tech", title: "Faulty Laptop Delivery",
    from: "Jason Wu, Customer Support at TechNova", subject: "Your order #58213",
    body: [
      "We received your message regarding the ten laptops delivered to your office on Tuesday. We are sorry to hear that two of them do not turn on.",
      "To help us solve this problem quickly, please describe exactly what happens when you try to start the laptops. We will then decide whether to send replacements or arrange a repair."
    ],
    bodyVi: [
      "Chúng tôi đã nhận được tin nhắn của quý vị về mười chiếc máy tính xách tay được giao đến văn phòng vào thứ Ba. Chúng tôi rất tiếc khi biết có hai chiếc không khởi động được.",
      "Để giúp chúng tôi giải quyết vấn đề nhanh chóng, xin hãy mô tả chính xác điều xảy ra khi quý vị cố khởi động các máy. Sau đó chúng tôi sẽ quyết định gửi máy thay thế hay sắp xếp sửa chữa."
    ],
    task: "Respond to the email. In your response, describe the problem and request one specific solution.",
    taskVi: "Hãy trả lời email. Trong thư, mô tả vấn đề và yêu cầu một giải pháp cụ thể.",
    points: [
      { vi: "Mô tả vấn đề của máy", keys: ["screen", "black", "power", "turn on", "start", "battery", "charge", "not work", "problem"] },
      { vi: "Yêu cầu giải pháp (thay máy, sửa chữa, hoàn tiền)", keys: ["replace", "replacement", "repair", "refund", "exchange", "request", "send"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Mr. Wu,",
        "Thank you for your quick response to our complaint.",
        "Here is the problem. When we press the power button on the two laptops, nothing happens. The screen stays black, and the battery light does not turn on, even after charging them overnight. The other eight laptops work well.",
        "Since our new employees start on Monday, I would like to request two replacement laptops as soon as possible. Please send them by express delivery and include a return label for the faulty ones.",
        "Sincerely,\nMaria Lopez"
      ],
      vi: [
        "Kính gửi ông Wu,",
        "Cảm ơn ông đã phản hồi nhanh chóng khiếu nại của chúng tôi.",
        "Vấn đề như sau. Khi chúng tôi nhấn nút nguồn trên hai chiếc máy tính xách tay, không có gì xảy ra. Màn hình vẫn đen và đèn pin không sáng, ngay cả sau khi sạc qua đêm. Tám chiếc còn lại hoạt động tốt.",
        "Vì nhân viên mới của chúng tôi bắt đầu làm việc vào thứ Hai, tôi muốn yêu cầu hai máy thay thế càng sớm càng tốt. Xin gửi bằng giao hàng nhanh và kèm nhãn trả hàng cho những máy bị lỗi.",
        "Trân trọng,\nMaria Lopez"
      ]
    },
    phrases: [
      { en: "Here is the problem.", vi: "Vấn đề như sau." },
      { en: "Nothing happens when we press …", vi: "Không có gì xảy ra khi chúng tôi nhấn …" },
      { en: "I would like to request a replacement.", vi: "Tôi muốn yêu cầu một sản phẩm thay thế." },
      { en: "as soon as possible", vi: "càng sớm càng tốt" }
    ]
  },
  {
    id: "em-health-1", topic: "health", title: "Clinic Appointment Change",
    from: "Dr. Susan Clarke, Riverside Medical Clinic", subject: "Rescheduling your annual checkup",
    body: [
      "I am writing to let you know that I must travel to a medical conference next week, so I need to move your annual checkup from Wednesday at 10:00 to the following Monday.",
      "Please note that you should not eat anything for eight hours before the blood test. Let me know whether the new date is convenient for you."
    ],
    bodyVi: [
      "Tôi viết thư để báo rằng tôi phải đi dự một hội nghị y khoa vào tuần tới, nên tôi cần dời buổi khám sức khỏe định kỳ của quý vị từ thứ Tư lúc 10 giờ sang thứ Hai tuần sau.",
      "Xin lưu ý rằng quý vị không được ăn gì trong tám giờ trước khi xét nghiệm máu. Hãy cho tôi biết ngày mới có thuận tiện với quý vị không."
    ],
    task: "Respond to the email. In your response, confirm or decline the new date, ask one question, and make one request.",
    taskVi: "Hãy trả lời email. Trong thư, xác nhận hoặc từ chối ngày mới, đặt một câu hỏi và đưa ra một yêu cầu.",
    points: [
      { vi: "Xác nhận hoặc từ chối ngày mới", keys: ["monday", "convenient", "date", "works", "available", "unable", "confirm", "fine"] },
      { vi: "Hỏi một câu (giờ khám, xét nghiệm, nước uống…)", keys: ["time", "what", "when", "can i", "water", "drink", "how long", "which"] },
      { vi: "Yêu cầu (nhắc lịch, gửi kết quả, giờ sớm hơn…)", keys: ["request", "please", "could you", "remind", "send", "result", "earlier"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Dr. Clarke,",
        "Thank you for letting me know about the change. The new date on Monday is convenient for me, so please confirm my appointment.",
        "I have one question. Is it all right to drink water during the eight hours before the blood test, and what time should I arrive?",
        "I would also like to ask for an earlier time slot, if one is available, because I have an important meeting at noon. Please also send me a short reminder by email the day before.",
        "Best regards,\nPeter Han"
      ],
      vi: [
        "Kính gửi bác sĩ Clarke,",
        "Cảm ơn bác sĩ đã báo cho tôi về sự thay đổi. Ngày mới vào thứ Hai thuận tiện với tôi, vì vậy xin hãy xác nhận cuộc hẹn của tôi.",
        "Tôi có một câu hỏi. Tôi có được uống nước trong tám giờ trước khi xét nghiệm máu không, và tôi nên đến lúc mấy giờ?",
        "Tôi cũng muốn xin một khung giờ sớm hơn, nếu có, vì tôi có một cuộc họp quan trọng vào buổi trưa. Ngoài ra, xin gửi cho tôi một lời nhắc ngắn qua email vào ngày hôm trước.",
        "Trân trọng,\nPeter Han"
      ]
    },
    phrases: [
      { en: "The new date is convenient for me.", vi: "Ngày mới thuận tiện với tôi." },
      { en: "Please confirm my appointment.", vi: "Xin hãy xác nhận cuộc hẹn của tôi." },
      { en: "Is it all right to …?", vi: "Tôi có được … không?" },
      { en: "I would like to ask for an earlier time slot.", vi: "Tôi muốn xin một khung giờ sớm hơn." }
    ]
  },
  {
    id: "em-health-2", topic: "health", title: "Community Cleanup Volunteers",
    from: "Maya Torres, Coordinator at Green Valley Association", subject: "Volunteers needed for river cleanup",
    body: [
      "Our association is organizing a river cleanup on Saturday, April 20, from 8:00 a.m. to noon. Your company has helped us in the past, and we would be grateful for your support again.",
      "We are looking for at least fifteen volunteers. We will provide gloves and trash bags. Please let us know if your employees can take part."
    ],
    bodyVi: [
      "Hiệp hội của chúng tôi đang tổ chức dọn dẹp bờ sông vào thứ Bảy, ngày 20 tháng 4, từ 8 giờ sáng đến trưa. Công ty của quý vị đã từng giúp đỡ chúng tôi, và chúng tôi sẽ rất biết ơn nếu nhận được sự hỗ trợ của quý vị một lần nữa.",
      "Chúng tôi đang tìm ít nhất mười lăm tình nguyện viên. Chúng tôi sẽ cung cấp găng tay và túi rác. Xin cho chúng tôi biết nhân viên của quý vị có thể tham gia hay không."
    ],
    task: "Respond to the email. In your response, agree to help and ask two questions.",
    taskVi: "Hãy trả lời email. Trong thư, đồng ý giúp đỡ và đặt hai câu hỏi.",
    points: [
      { vi: "Đồng ý tham gia, nêu số người", keys: ["volunteer", "join", "participate", "take part", "happy", "glad", "employees", "agree"] },
      { vi: "Hỏi về địa điểm tập trung hoặc trang phục", keys: ["where", "meet", "location", "wear", "clothes", "boots", "bring", "address"] },
      { vi: "Hỏi về đồ ăn/nước uống hoặc an toàn", keys: ["lunch", "water", "drink", "food", "safety", "insurance", "snack", "provide"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Ms. Torres,",
        "Thank you for inviting us. We are glad to take part in the river cleanup again, and at least eighteen of our employees have already volunteered.",
        "I have two questions. Where should our group meet on Saturday morning? Also, will drinking water be provided, or should everyone bring their own?",
        "We are looking forward to working with you and helping to protect our community.",
        "Best regards,\nBen Carter"
      ],
      vi: [
        "Kính gửi cô Torres,",
        "Cảm ơn cô đã mời chúng tôi. Chúng tôi rất vui được tham gia dọn dẹp bờ sông một lần nữa, và đã có ít nhất mười tám nhân viên đăng ký tình nguyện.",
        "Tôi có hai câu hỏi. Nhóm của chúng tôi nên tập trung ở đâu vào sáng thứ Bảy? Ngoài ra, nước uống sẽ được cung cấp hay mọi người nên tự mang theo?",
        "Chúng tôi mong được làm việc cùng cô và góp phần bảo vệ cộng đồng của mình.",
        "Trân trọng,\nBen Carter"
      ]
    },
    phrases: [
      { en: "We are glad to take part in …", vi: "Chúng tôi rất vui được tham gia …" },
      { en: "Where should our group meet?", vi: "Nhóm chúng tôi nên tập trung ở đâu?" },
      { en: "Will … be provided?", vi: "… có được cung cấp không?" },
      { en: "We are looking forward to working with you.", vi: "Chúng tôi mong được làm việc cùng bạn." }
    ]
  },
  {
    id: "em-legal-1", topic: "legal", title: "Service Contract Revision",
    from: "Alan Fisher, Legal Advisor at Westgate Consulting", subject: "Draft service contract for review",
    body: [
      "Attached is the draft service contract between our firms. It covers a twelve-month period and includes monthly payments of $4,000 and a confidentiality clause.",
      "Please review the document carefully, especially Section 5 on termination. If you would like any changes, tell me which sections concern you so that we can finalize the agreement by the end of the month."
    ],
    bodyVi: [
      "Đính kèm là bản thảo hợp đồng dịch vụ giữa hai công ty. Hợp đồng có thời hạn mười hai tháng, bao gồm các khoản thanh toán hằng tháng 4.000 đô la và một điều khoản bảo mật.",
      "Xin xem xét kỹ tài liệu, đặc biệt là Mục 5 về chấm dứt hợp đồng. Nếu quý vị muốn thay đổi gì, hãy cho tôi biết mục nào khiến quý vị quan ngại để chúng ta có thể hoàn tất thỏa thuận trước cuối tháng."
    ],
    task: "Respond to the email. In your response, explain one concern about the contract and propose one change.",
    taskVi: "Hãy trả lời email. Trong thư, giải thích một mối lo ngại về hợp đồng và đề xuất một thay đổi.",
    points: [
      { vi: "Nêu mối lo ngại về điều khoản", keys: ["concern", "section", "termination", "clause", "worry", "notice", "problem", "unclear"] },
      { vi: "Đề xuất thay đổi cụ thể", keys: ["propose", "suggest", "change", "revise", "amend", "extend", "reduce", "would like"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Mr. Fisher,",
        "Thank you for sending the draft contract. I have reviewed it with my team, and most of the terms are acceptable.",
        "However, I have a concern about Section 5. It allows either party to end the agreement with only seven days' notice, which is too short for us to find a replacement provider.",
        "I would like to propose changing the notice period to thirty days. If you can revise the section, I am confident that we can sign the agreement before the end of the month.",
        "Sincerely,\nCarol Winters"
      ],
      vi: [
        "Kính gửi ông Fisher,",
        "Cảm ơn ông đã gửi bản thảo hợp đồng. Tôi đã xem xét cùng nhóm của mình, và hầu hết các điều khoản đều chấp nhận được.",
        "Tuy nhiên, tôi lo ngại về Mục 5. Mục này cho phép mỗi bên chấm dứt thỏa thuận chỉ với thông báo trước bảy ngày, quá ngắn để chúng tôi tìm nhà cung cấp thay thế.",
        "Tôi muốn đề xuất đổi thời hạn thông báo thành ba mươi ngày. Nếu ông có thể sửa mục này, tôi tin rằng chúng ta có thể ký thỏa thuận trước cuối tháng.",
        "Trân trọng,\nCarol Winters"
      ]
    },
    phrases: [
      { en: "I have a concern about Section 5.", vi: "Tôi lo ngại về Mục 5." },
      { en: "I would like to propose changing …", vi: "Tôi muốn đề xuất thay đổi …" },
      { en: "notice period", vi: "thời hạn thông báo trước" },
      { en: "sign the agreement", vi: "ký thỏa thuận" }
    ]
  },
  {
    id: "em-legal-2", topic: "legal", title: "Warranty Claim for a Printer",
    from: "Nina Patel, Warranty Department at BrightPrint", subject: "Warranty claim received",
    body: [
      "We have received your warranty claim for the BrightPrint X200 printer that you purchased six months ago. Our records show that the product is covered by a one-year limited warranty.",
      "To process your claim, we need a copy of your receipt and a description of the problem. We can either repair the printer or replace it, depending on the damage."
    ],
    bodyVi: [
      "Chúng tôi đã nhận được yêu cầu bảo hành của quý vị cho máy in BrightPrint X200 mà quý vị mua cách đây sáu tháng. Hồ sơ của chúng tôi cho thấy sản phẩm được bảo hành giới hạn một năm.",
      "Để xử lý yêu cầu, chúng tôi cần bản sao hóa đơn và mô tả sự cố. Chúng tôi có thể sửa hoặc thay máy in, tùy theo mức độ hư hỏng."
    ],
    task: "Respond to the email. In your response, confirm the information you are sending, ask one question, and make one request.",
    taskVi: "Hãy trả lời email. Trong thư, xác nhận thông tin bạn gửi, đặt một câu hỏi và đưa ra một yêu cầu.",
    points: [
      { vi: "Xác nhận thông tin gửi kèm (hóa đơn, mô tả lỗi)", keys: ["attach", "receipt", "enclose", "include", "problem", "paper", "jam", "print"] },
      { vi: "Hỏi một câu (thời gian xử lý, chi phí vận chuyển…)", keys: ["how long", "when", "how many days", "cost", "shipping", "who", "what", "will"] },
      { vi: "Yêu cầu thay máy mới hoặc xử lý nhanh", keys: ["replace", "replacement", "repair", "request", "quickly", "urgent", "please", "soon"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Ms. Patel,",
        "Thank you for your reply. I have attached a copy of my receipt and a short description of the problem. The printer pulls in several sheets of paper at once and then jams every time I print.",
        "I have one question. How long will the repair take, and who will pay for the shipping?",
        "Because our office depends on this printer every day, I would like to request a replacement unit rather than a repair, if possible. Please let me know as soon as you decide.",
        "Best regards,\nSteven Ross"
      ],
      vi: [
        "Kính gửi cô Patel,",
        "Cảm ơn phản hồi của cô. Tôi đã đính kèm bản sao hóa đơn và mô tả ngắn về sự cố. Máy in kéo nhiều tờ giấy cùng lúc rồi bị kẹt mỗi lần tôi in.",
        "Tôi có một câu hỏi. Việc sửa chữa sẽ mất bao lâu, và ai sẽ trả phí vận chuyển?",
        "Vì văn phòng chúng tôi phụ thuộc vào chiếc máy in này mỗi ngày, nên nếu có thể, tôi muốn yêu cầu một máy thay thế thay vì sửa chữa. Xin cho tôi biết ngay khi cô quyết định.",
        "Trân trọng,\nSteven Ross"
      ]
    },
    phrases: [
      { en: "I have attached a copy of my receipt.", vi: "Tôi đã đính kèm bản sao hóa đơn của mình." },
      { en: "How long will the repair take?", vi: "Việc sửa chữa sẽ mất bao lâu?" },
      { en: "I would like to request a replacement.", vi: "Tôi muốn yêu cầu thay thế." },
      { en: "depends on … every day", vi: "phụ thuộc vào … mỗi ngày" }
    ]
  },
  {
    id: "em-media-1", topic: "media", title: "Magazine Interview Invitation",
    from: "Elena Rossi, Editor at Business Today Magazine", subject: "Interview for our June issue",
    body: [
      "We are preparing a special feature on successful local start-ups for our June issue, and we would love to interview you about how your company grew so quickly.",
      "The interview would take about forty-five minutes, and a photographer would join us. Please let us know if you are interested and suggest a day that works for you."
    ],
    bodyVi: [
      "Chúng tôi đang chuẩn bị một bài đặc biệt về các công ty khởi nghiệp địa phương thành công cho số tháng Sáu, và chúng tôi rất muốn phỏng vấn quý vị về việc công ty đã phát triển nhanh như thế nào.",
      "Cuộc phỏng vấn sẽ kéo dài khoảng bốn mươi lăm phút, và một nhiếp ảnh gia sẽ đi cùng. Xin cho chúng tôi biết nếu quý vị quan tâm và đề xuất một ngày thuận tiện cho quý vị."
    ],
    task: "Respond to the email. In your response, accept the invitation, suggest a day, and ask one question.",
    taskVi: "Hãy trả lời email. Trong thư, nhận lời mời, đề xuất một ngày và đặt một câu hỏi.",
    points: [
      { vi: "Nhận lời phỏng vấn", keys: ["accept", "pleased", "glad", "happy", "delighted", "interview", "honored"] },
      { vi: "Đề xuất ngày/giờ phù hợp", keys: ["tuesday", "monday", "wednesday", "thursday", "friday", "available", "day", "morning", "afternoon", "date"] },
      { vi: "Hỏi một câu (chủ đề, câu hỏi trước, ảnh…)", keys: ["question", "topic", "what", "will", "photo", "prepare", "focus", "how"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Ms. Rossi,",
        "Thank you for your invitation. I am delighted to accept and to share our company's story with your readers.",
        "I am available on Tuesday, May 7, in the afternoon, and the interview could take place at our headquarters.",
        "I have one question. Could you tell me which topics you would like to focus on, so that I can prepare the right information and figures in advance?",
        "I look forward to meeting you and the photographer.",
        "Sincerely,\nDavid Nguyen"
      ],
      vi: [
        "Kính gửi cô Rossi,",
        "Cảm ơn lời mời của cô. Tôi rất vui được nhận lời và chia sẻ câu chuyện của công ty với độc giả của quý tạp chí.",
        "Tôi rảnh vào buổi chiều thứ Ba, ngày 7 tháng 5, và cuộc phỏng vấn có thể diễn ra tại trụ sở của chúng tôi.",
        "Tôi có một câu hỏi. Cô có thể cho tôi biết cô muốn tập trung vào những chủ đề nào không, để tôi có thể chuẩn bị trước thông tin và số liệu phù hợp?",
        "Tôi mong được gặp cô và nhiếp ảnh gia.",
        "Trân trọng,\nDavid Nguyen"
      ]
    },
    phrases: [
      { en: "I am delighted to accept.", vi: "Tôi rất vui được nhận lời." },
      { en: "I am available on …", vi: "Tôi rảnh vào …" },
      { en: "Could you tell me which topics …?", vi: "Bạn có thể cho tôi biết những chủ đề nào …?" },
      { en: "in advance", vi: "trước, từ trước" }
    ]
  },
  {
    id: "em-media-2", topic: "media", title: "Workshop Registration",
    from: "Prof. Henry Walsh, Director of the Professional Training Center", subject: "Registration for the Data Skills Workshop",
    body: [
      "Thank you for your interest in our two-day Data Skills Workshop, which will be held at the university's conference center on October 9 and 10. The registration fee is $250 per person, and lunch is included.",
      "Seats are limited, and early registration closes on September 20. Please tell me how many colleagues will join you and whether you have any special requirements."
    ],
    bodyVi: [
      "Cảm ơn quý vị đã quan tâm đến Hội thảo Kỹ năng Dữ liệu hai ngày của chúng tôi, sẽ được tổ chức tại trung tâm hội nghị của trường đại học vào ngày 9 và 10 tháng 10. Phí đăng ký là 250 đô la mỗi người và đã bao gồm bữa trưa.",
      "Số chỗ có hạn, và đăng ký sớm sẽ đóng vào ngày 20 tháng 9. Xin cho tôi biết có bao nhiêu đồng nghiệp sẽ tham gia cùng quý vị và quý vị có yêu cầu đặc biệt nào không."
    ],
    task: "Respond to the email. In your response, give the number of participants, ask one question, and make one request.",
    taskVi: "Hãy trả lời email. Trong thư, cho biết số người tham dự, đặt một câu hỏi và đưa ra một yêu cầu.",
    points: [
      { vi: "Cho biết số người đăng ký", keys: ["colleague", "people", "participant", "attend", "register", "three", "four", "five", "two", "join"] },
      { vi: "Hỏi một câu (giảm giá nhóm, chứng chỉ, tài liệu…)", keys: ["discount", "certificate", "material", "group", "parking", "hotel", "how", "will", "is there"] },
      { vi: "Yêu cầu (hóa đơn, suất ăn chay, xác nhận…)", keys: ["request", "invoice", "vegetarian", "confirm", "please", "could you", "receipt", "send"] }
    ],
    minWords: 60,
    sample: {
      en: [
        "Dear Professor Walsh,",
        "Thank you for the detailed information about the Data Skills Workshop. I would like to register myself and four colleagues, so five people will attend in total.",
        "I have one question. Is there a group discount for companies that register more than three participants?",
        "I also have a request. One of my colleagues is vegetarian, so could you please arrange a suitable lunch for her? In addition, please send an invoice to my email address and confirm our registration before September 20.",
        "Best regards,\nLaura Evans"
      ],
      vi: [
        "Kính gửi giáo sư Walsh,",
        "Cảm ơn thầy về thông tin chi tiết của Hội thảo Kỹ năng Dữ liệu. Tôi muốn đăng ký cho bản thân và bốn đồng nghiệp, vậy tổng cộng năm người sẽ tham dự.",
        "Tôi có một câu hỏi. Có giảm giá nhóm cho các công ty đăng ký hơn ba người tham dự không?",
        "Tôi cũng có một yêu cầu. Một đồng nghiệp của tôi ăn chay, vậy thầy vui lòng sắp xếp bữa trưa phù hợp cho cô ấy được không? Ngoài ra, xin gửi hóa đơn đến địa chỉ email của tôi và xác nhận đăng ký của chúng tôi trước ngày 20 tháng 9.",
        "Trân trọng,\nLaura Evans"
      ]
    },
    phrases: [
      { en: "I would like to register …", vi: "Tôi muốn đăng ký …" },
      { en: "Is there a group discount?", vi: "Có giảm giá nhóm không?" },
      { en: "Could you please arrange …?", vi: "Bạn vui lòng sắp xếp … được không?" },
      { en: "confirm our registration", vi: "xác nhận đăng ký của chúng tôi" }
    ]
  }
];
