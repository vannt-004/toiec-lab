// Phân loại từ vựng theo chủ đề TOEIC.
// Không cần dữ liệu gắn nhãn sẵn: mỗi từ được chấm điểm theo (1) chính từ đó và họ từ,
// (2) nghĩa tiếng Việt, (3) các từ trong câu ví dụ. Chủ đề có điểm cao nhất thắng.
import { stem } from "./exposure.js";

const L = (s) => s.split(/[\s,]+/).filter(Boolean);

export const TOPICS = [
  {
    key: "hr",
    name: "Tuyển dụng & Nhân sự",
    en: "Hiring & HR",
    icon: "Users",
    hue: 262,
    desc: "Ứng tuyển, phỏng vấn, lương thưởng, đào tạo, nghỉ phép.",
    en_words: L(`hire recruit applicant application candidate resume interview position vacancy opening employ employee employer
      staff personnel workforce salary wage payroll bonus benefit promotion promote retire retirement resign resignation
      training trainee orientation mentor supervisor manager qualification qualify experience skill talent probation
      internship intern career job occupation workplace leave vacation overtime shift colleague coworker department
      evaluation appraisal reference referral colleague headhunter seminar certificate license expertise
      assignment appoint appointment relocate transfer reassign dismiss fire layoff union`),
    vi: L(`tuyển ứng-viên phỏng-vấn nhân-viên nhân-sự lương thưởng thăng-chức nghỉ-hưu từ-chức đào-tạo kỹ-năng
      kinh-nghiệm trình-độ chứng-chỉ thực-tập đồng-nghiệp giám-sát nghỉ-phép tăng-ca sa-thải`),
  },
  {
    key: "office",
    name: "Văn phòng & Công việc hằng ngày",
    en: "Office & Meetings",
    icon: "Briefcase",
    hue: 221,
    desc: "Họp hành, lịch trình, báo cáo, thông báo nội bộ, thiết bị văn phòng.",
    en_words: L(`meeting agenda attend attendee conference schedule reschedule postpone cancel appointment deadline submit
      report memo notice announce announcement email correspondence document file copy print printer photocopier stationery
      office supply supplies cubicle desk presentation proposal draft revise revision review colleague supervisor
      assign task project team committee board director executive chairman delegate coordinate coordinator
      administrative assistant secretary receptionist reception clerk routine workload procedure policy guideline
      remind reminder notify inform update memo minutes brainstorm collaborate collaboration approve approval
      authorize signature sign form fill complete deadline urgent priority colleague extension`),
    vi: L(`cuộc-họp họp lịch-trình hạn-chót báo-cáo thông-báo văn-phòng tài-liệu đồng-nghiệp thuyết-trình đề-xuất
      phê-duyệt trợ-lý thư-ký công-văn nhắc-nhở`),
  },
  {
    key: "finance",
    name: "Tài chính, Kế toán & Ngân hàng",
    en: "Finance & Banking",
    icon: "Landmark",
    hue: 160,
    desc: "Ngân sách, hóa đơn, thuế, đầu tư, tài khoản, hoàn tiền.",
    en_words: L(`budget finance financial fund funding invoice bill billing payment pay payable receipt refund reimburse
      reimbursement expense expenditure cost price fee charge rate fare revenue income profit loss earn earnings
      tax taxation audit auditor accountant accounting account bank banking loan mortgage credit debit deposit withdraw
      withdrawal balance transaction transfer invest investment investor stock share shareholder dividend asset liability
      capital cash currency exchange interest fiscal quarter annual estimate forecast subsidy grant donation donor
      afford affordable economy economic inflation recession deficit surplus wealth thrifty overdue penalty fine
      installment statement quote quotation discount deduct deduction total sum amount subtotal remit remittance`),
    vi: L(`ngân-sách tài-chính hóa-đơn thanh-toán hoàn-tiền chi-phí doanh-thu lợi-nhuận thuế kiểm-toán kế-toán
      ngân-hàng khoản-vay tín-dụng tiền-gửi đầu-tư cổ-phiếu cổ-đông tài-sản lãi-suất quỹ khoản-phí giá phạt`),
  },
  {
    key: "marketing",
    name: "Marketing, Bán hàng & Khách hàng",
    en: "Marketing & Sales",
    icon: "Megaphone",
    hue: 330,
    desc: "Quảng cáo, khuyến mãi, khảo sát, chăm sóc khách hàng.",
    en_words: L(`advertise advertisement advertising ad campaign promote promotion promotional marketing market brand
      customer client consumer shopper buyer seller retail retailer wholesale merchandise product catalog catalogue
      discount sale coupon voucher offer deal bargain launch release unveil survey feedback testimonial review rating
      loyal loyalty subscribe subscription subscriber membership member publicity slogan logo target audience demographic
      competitor competition competitive trend demand preference satisfaction satisfied complaint inquiry
      purchase buy order store storefront showroom outlet boutique vendor commercial sponsor sponsorship endorse
      popular popularity appeal attract attractive exclusive limited bundle sample trial warranty guarantee`),
    vi: L(`quảng-cáo khuyến-mãi tiếp-thị thương-hiệu khách-hàng người-tiêu-dùng bán-lẻ bán-buôn giảm-giá phiếu-giảm
      khảo-sát phản-hồi đối-thủ cạnh-tranh nhu-cầu hài-lòng khiếu-nại ra-mắt đăng-ký mua`),
  },
  {
    key: "manufacturing",
    name: "Sản xuất, Kho vận & Giao hàng",
    en: "Production & Logistics",
    icon: "Factory",
    hue: 28,
    desc: "Nhà máy, hàng tồn kho, nhà cung cấp, vận chuyển, chất lượng.",
    en_words: L(`manufacture manufacturer manufacturing factory plant production produce producer assemble assembly
      machinery machine equipment tool raw material materials component part parts inventory stock warehouse storage store
      supplier supply vendor shipment ship shipping freight cargo deliver delivery courier dispatch distribute distributor
      distribution logistics order packaging package pack crate pallet transport transportation carrier import export
      customs quality inspect inspection defect defective faulty standard specification batch capacity output
      efficiency efficient productivity prototype design industrial industry mill fabricate durable bulk shortage
      backlog restock reorder tracking track label shipment fulfil fulfill`),
    vi: L(`sản-xuất nhà-máy chế-tạo lắp-ráp máy-móc thiết-bị nguyên-liệu hàng-tồn kho nhà-cung-cấp vận-chuyển giao-hàng
      lô-hàng hàng-hóa xuất-khẩu nhập-khẩu hải-quan chất-lượng kiểm-tra lỗi năng-suất công-suất đóng-gói`),
  },
  {
    key: "travel",
    name: "Du lịch, Khách sạn & Di chuyển",
    en: "Travel & Transport",
    icon: "Plane",
    hue: 199,
    desc: "Chuyến bay, đặt phòng, lịch trình, phương tiện công cộng.",
    en_words: L(`travel traveler traveller trip journey tour tourist tourism flight airline airport airfare terminal gate
      boarding passenger luggage baggage suitcase check-in itinerary destination reservation reserve book booking hotel
      lodging accommodation resort suite guest concierge lobby shuttle taxi cab rental rent car vehicle driver parking
      train railway station subway bus commuter commute route ferry cruise voyage depart departure arrive arrival
      delay layover transit visa passport customs overseas abroad international domestic sightseeing excursion
      vacation holiday getaway scenic tourist attraction landmark map guidebook traffic highway road toll`),
    vi: L(`du-lịch chuyến-bay sân-bay hành-lý hành-khách lịch-trình điểm-đến đặt-phòng khách-sạn nghỉ-dưỡng thuê-xe
      tàu xe-buýt tuyến khởi-hành đến-nơi hộ-chiếu nước-ngoài tham-quan phòng`),
  },
  {
    key: "dining",
    name: "Nhà hàng, Sự kiện & Giải trí",
    en: "Dining & Events",
    icon: "UtensilsCrossed",
    hue: 12,
    desc: "Ẩm thực, tiệc, triển lãm, lễ kỷ niệm, nghệ thuật.",
    en_words: L(`restaurant cafe café cafeteria menu dish meal cuisine chef cook kitchen catering caterer catered banquet
      buffet reception dinner lunch breakfast beverage drink food ingredient recipe tasting waiter waitress server
      event festival celebration celebrate ceremony anniversary gala party host hostess invitation invite guest
      exhibit exhibition gallery museum art artist artwork painting sculpture performance perform theater theatre
      concert orchestra musician audience ticket venue stage show film movie premiere screening award prize winner
      entertainment amusement recreation fundraiser charity auction convention expo fair booth`),
    vi: L(`nhà-hàng thực-đơn món-ăn đầu-bếp tiệc đồ-ăn thức-uống sự-kiện lễ-hội lễ-kỷ-niệm triển-lãm bảo-tàng nghệ-sĩ
      buổi-biểu-diễn khán-giả vé địa-điểm giải-thưởng phim gây-quỹ hội-chợ`),
  },
  {
    key: "property",
    name: "Xây dựng, Bất động sản & Cơ sở vật chất",
    en: "Property & Facilities",
    icon: "Building2",
    hue: 45,
    desc: "Thi công, sửa chữa, thuê nhà, bảo trì, tiện ích tòa nhà.",
    en_words: L(`construction construct contractor builder building architect architecture blueprint renovate renovation
      remodel repair fix maintenance maintain facility facilities property real estate realtor landlord tenant lease
      rent rental mortgage apartment condominium residence residential commercial site zoning permit demolish
      foundation structure structural floor ceiling wall roof door window elevator escalator stairs corridor hallway
      lobby plumbing plumber electrician wiring pipe heating cooling ventilation inspect inspection safety hazard
      scaffold crane concrete steel lumber paint install installation lighting fixture furnish furniture renovate
      premises parking lot garage landscape garden lawn square footage occupancy vacant spacious`),
    vi: L(`xây-dựng nhà-thầu kiến-trúc-sư sửa-chữa cải-tạo bảo-trì cơ-sở-vật-chất bất-động-sản chủ-nhà người-thuê
      hợp-đồng-thuê căn-hộ tòa-nhà thang-máy hành-lang đường-ống an-toàn lắp-đặt nội-thất mặt-bằng`),
  },
  {
    key: "tech",
    name: "Công nghệ & Thiết bị",
    en: "Technology",
    icon: "Cpu",
    hue: 190,
    desc: "Phần mềm, mạng, dữ liệu, bảo mật, nâng cấp hệ thống.",
    en_words: L(`technology technological technical technician software hardware computer laptop device gadget application app
      program programmer code coding system network server database data digital online internet website web browser
      download upload install installation upgrade update patch version platform cloud storage backup password login
      username account security secure virus malware encrypt firewall screen display monitor keyboard battery charger
      wireless connect connection connectivity bandwidth cable electronic electronics automate automation robot
      innovation innovative innovate invent invention prototype interface user smartphone tablet digital technician
      troubleshoot malfunction glitch crash reboot restart configure compatible compatibility capacity processor`),
    vi: L(`công-nghệ phần-mềm phần-cứng máy-tính thiết-bị ứng-dụng hệ-thống mạng máy-chủ dữ-liệu trực-tuyến trang-web
      tải-xuống cài-đặt nâng-cấp bản-vá mật-khẩu bảo-mật virus màn-hình pin kết-nối không-dây tự-động-hóa sáng-tạo`),
  },
  {
    key: "health",
    name: "Y tế, Môi trường & Cộng đồng",
    en: "Health, Environment & Community",
    icon: "HeartPulse",
    hue: 140,
    desc: "Sức khỏe, bệnh viện, năng lượng, tái chế, hoạt động cộng đồng.",
    en_words: L(`health healthy healthcare medical medicine medication clinic hospital doctor physician nurse patient pharmacy
      prescription treatment therapy symptom illness disease injury wellness fitness exercise gym nutrition diet
      insurance coverage dental dentist surgeon surgery emergency ambulance vaccine epidemic hygiene sanitary
      environment environmental ecology ecological green sustainable sustainability recycle recycling waste pollution
      emission carbon climate energy solar wind renewable conservation conserve preserve nature natural wildlife
      park forest water drought flood weather community volunteer charity nonprofit resident neighborhood municipal
      city council mayor public citizen government agency official regulation library`),
    vi: L(`sức-khỏe y-tế thuốc phòng-khám bệnh-viện bác-sĩ y-tá bệnh-nhân đơn-thuốc điều-trị triệu-chứng bệnh
      chấn-thương dinh-dưỡng bảo-hiểm môi-trường tái-chế rác-thải ô-nhiễm khí-thải khí-hậu năng-lượng bảo-tồn
      thiên-nhiên tình-nguyện cộng-đồng cư-dân thành-phố chính-phủ`),
  },
  {
    key: "legal",
    name: "Hợp đồng, Pháp lý & Quy định",
    en: "Contracts & Regulations",
    icon: "Scale",
    hue: 280,
    desc: "Hợp đồng, điều khoản, tuân thủ, bảo hành, giấy phép.",
    en_words: L(`contract contractual agreement agree clause provision term terms condition conditions stipulate stipulation
      legal legally law lawyer attorney lawsuit sue court judge ruling verdict liable liability responsible responsibility
      regulation regulate regulatory rule comply compliance compliant policy guideline requirement require mandatory
      obligation obligate oblige permit license licence authorize authorization approval approve prohibit prohibited
      restrict restriction violate violation penalty fine breach terminate termination renew renewal expire expiration
      warranty guarantee insurance claim patent copyright trademark confidential confidentiality disclose disclosure
      negotiate negotiation settle settlement arbitration amend amendment revise binding void valid validity eligible
      eligibility entitle entitlement sign signature witness notarize clause statute ordinance`),
    vi: L(`hợp-đồng thỏa-thuận điều-khoản pháp-lý luật luật-sư kiện tòa-án trách-nhiệm quy-định tuân-thủ chính-sách
      yêu-cầu bắt-buộc nghĩa-vụ giấy-phép cho-phép cấm hạn-chế vi-phạm chấm-dứt gia-hạn hết-hạn bảo-hành bằng-sáng-chế
      bản-quyền bảo-mật đàm-phán đủ-điều-kiện`),
  },
  {
    key: "media",
    name: "Truyền thông, Xuất bản & Giáo dục",
    en: "Media & Education",
    icon: "Newspaper",
    hue: 85,
    desc: "Báo chí, xuất bản, nghiên cứu, học tập, hội thảo.",
    en_words: L(`newspaper magazine journal journalist journalism editor editorial publish publisher publication article
      press media broadcast television radio reporter column feature headline interview author writer novel book
      manuscript chapter edition issue subscription circulation copy publicity release statement
      education educational school university college campus student teacher professor instructor lecture lecturer
      course class curriculum lesson seminar workshop tutorial degree diploma graduate graduation scholarship
      research researcher study survey experiment laboratory science scientist scientific academic academy
      scholar thesis library literacy tuition enroll enrollment register registration semester exam test
      knowledge learn learning translate translation interpreter language`),
    vi: L(`báo tạp-chí nhà-báo biên-tập xuất-bản bài-viết phát-sóng truyền-hình tác-giả sách giáo-dục trường đại-học
      sinh-viên giáo-viên giảng-viên bài-giảng khóa-học chương-trình hội-thảo bằng học-bổng nghiên-cứu khoa-học
      học-thuật ghi-danh học-phí dịch`),
  },
];

export const OTHER = {
  key: "general",
  name: "Từ dùng chung khác",
  en: "General",
  icon: "Shapes",
  hue: 220,
  desc: "Động từ, tính từ, trạng từ thường gặp chưa thuộc chủ đề nào rõ rệt.",
};

const sk = (t) => stem(t.toLowerCase());
const compiled = TOPICS.map((t) => ({
  key: t.key,
  en: new Set(t.en_words.map(sk)),
  vi: t.vi.map((p) => p.replace(/-/g, " ")),
}));

const toks = (s) =>
  String(s || "")
    .toLowerCase()
    .match(/[a-z]+/g) || [];

// Trả về { key, score } cho một từ. `fam` là họ từ ("removal, remove").
export function classifyWord(w) {
  const own = toks(w.w).map(stem);
  const fam = toks(w.fam).map(stem);
  const vi = String(w.vi || "").toLowerCase();
  const ex = toks(w.ex).map(stem);
  let best = { key: OTHER.key, score: 0 },
    second = 0;
  for (const c of compiled) {
    let s = 0;
    for (const t of own) if (c.en.has(t)) s += 5;
    for (const t of fam) if (c.en.has(t)) s += 2;
    for (const p of c.vi) if (vi.includes(p)) s += 3;
    // Ví dụ là tín hiệu phụ: 1 điểm mỗi từ khóa, tối đa 3 để không lấn át chính từ.
    let e = 0;
    for (const t of ex) if (c.en.has(t)) e++;
    s += Math.min(3, e);
    if (s > best.score) {
      second = best.score;
      best = { key: c.key, score: s };
    } else if (s > second) second = s;
  }
  // Cần ít nhất 3 điểm (một tín hiệu rõ) và hơn đối thủ.
  if (best.score < 3 || best.score - second < 0.5)
    return { key: OTHER.key, score: 0 };
  return best;
}

const cache = new WeakMap();
// Gom danh sách từ theo chủ đề. Kết quả: Map<key, word[]> theo đúng thứ tự TOPICS (+ OTHER).
export function groupByTopic(words) {
  if (cache.has(words)) return cache.get(words);
  const map = new Map([...TOPICS, OTHER].map((t) => [t.key, []]));
  for (const w of words) map.get(classifyWord(w).key).push(w);
  cache.set(words, map);
  return map;
}
export const topicMeta = (key) =>
  TOPICS.find((t) => t.key === key) || (key === OTHER.key ? OTHER : null);

// ---- Đánh dấu từ vựng trong văn bản ----
const wordKey = (text) => {
  const t = toks(text).map(stem);
  return t.join(" ");
};
// Chỉ mục: khóa stem (cả cụm) → từ. Dùng để tô sáng từ vựng trong đoạn văn/hội thoại.
export function buildIndex(words) {
  const index = new Map();
  const groups = new Map(); // khóa stem → mọi từ cùng gốc (term / terms...)
  let maxLen = 1;
  for (const w of words) {
    // "removal / remove": bỏ phần chú thích trong ngoặc, lấy dạng chính.
    const base = String(w.w).replace(/\(.*?\)/g, " ").split("/")[0];
    const k = wordKey(base);
    if (!k) continue;
    if (!index.has(k)) index.set(k, w);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(w);
    maxLen = Math.max(maxLen, k.split(" ").length);
  }
  return { index, groups, maxLen: Math.min(maxLen, 4) };
}
// Cắt văn bản thành các đoạn: chuỗi thường hoặc { text, word }.
export function segment(text, { index, groups, maxLen }) {
  const re = /[A-Za-z]+(?:['’][A-Za-z]+)?/g;
  const found = [];
  let m;
  while ((m = re.exec(text))) found.push({ s: m.index, e: m.index + m[0].length, t: stem(m[0].toLowerCase().replace(/['’]s$/, "")) });
  const out = [];
  let pos = 0;
  for (let i = 0; i < found.length; ) {
    let hit = null, hitKey = "";
    for (let n = Math.min(maxLen, found.length - i); n >= 1; n--) {
      const key = found.slice(i, i + n).map((f) => f.t).join(" ");
      const w = index.get(key);
      if (w) {
        hit = { n, w };
        hitKey = key;
        break;
      }
    }
    if (!hit) {
      i++;
      continue;
    }
    const s = found[i].s,
      e = found[i + hit.n - 1].e;
    if (s > pos) out.push(text.slice(pos, s));
    out.push({ text: text.slice(s, e), word: hit.w, group: groups?.get(hitKey) || [hit.w] });
    pos = e;
    i += hit.n;
  }
  if (pos < text.length) out.push(text.slice(pos));
  return out;
}
