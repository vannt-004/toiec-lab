// Dữ liệu cho 4 trang Ngữ pháp · Cấu trúc · Cụm từ · Mẫu câu (trước đây dựng trong legacy-router.js).
// Mỗi trang = danh sách nhóm; mỗi nhóm có các mục để đọc và nguồn câu cho minigame.
const fold = (s) =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
export { fold };
export const shuffle = (a) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const stripHtml = (s) => String(s || "").replace(/<[^>]+>/g, "");

const TOPIC_LABEL = {
  relative: "Mệnh đề quan hệ", comparison: "So sánh", "word-form": "Dạng từ", "verb-form": "Động từ (thì/bị động)",
  preposition: "Giới từ", conjunction: "Liên từ", pronoun: "Đại từ", vocab: "Từ vựng", adverb: "Trạng từ",
  participle: "Phân từ / V-ing / to V", quantifier: "Từ chỉ số lượng", grammar: "Ngữ pháp (Part 6)",
  "sentence-insert": "Chọn câu (Part 6)", other: "Khác",
};

// Nhãn tình huống của mẫu câu rất vụn: gom về vài nhóm (khớp nhóm đầu tiên).
const PT_GROUPS = [
  ["xin-loi", "Xin lỗi & khiếu nại", /xin lỗi|khiếu nại|sự cố|chậm trễ|gián đoạn|vướng lịch|cảnh báo/],
  ["cam-on", "Cảm ơn & chúc mừng", /cảm ơn|tri ân|chúc mừng|khen|ghi nhận|vinh danh|trao giải|nhận giải|thành tích|tin vui|chia tay|nghỉ hưu/],
  ["moi", "Mời tham dự", /mời|sự kiện|thiệp|triển lãm|kêu gọi tham gia|tuyển người tham gia/],
  ["tuyen-dung", "Tuyển dụng & nhân sự", /tuyển|ứng tuyển|nhân sự|\bhr\b|phỏng vấn|bổ nhiệm|onboarding|nhận việc|mô tả công việc|nhân viên mới|hồ sơ/],
  ["quang-cao", "Quảng cáo & khuyến mãi", /quảng cáo|quảng bá|khuyến mãi|marketing|coupon|ưu đãi|chào hàng|chào mời|bán hàng|brochure|giảm giá|giới thiệu|khách hàng thân thiết|bảng giá|ra mắt|khai trương|mở cửa/],
  ["xac-nhan", "Xác nhận & lịch hẹn", /xác nhận|lịch|hẹn|đặt chỗ|đặt phòng/],
  ["yeu-cau", "Yêu cầu & hỏi", /yêu cầu|hỏi|nhờ|xin|làm rõ|góp ý|ý kiến|khảo sát|follow|theo dõi/],
  ["de-nghi", "Đề nghị & đề xuất", /đề nghị|đề xuất|thuyết phục|lời khuyên|gợi ý|hợp tác|quyên góp|đóng góp/],
  ["bai-viet", "Bài báo & đánh giá", /bài báo|bài viết|blog|đánh giá|review|trang web|báo chí/],
  ["quy-dinh", "Quy định & hướng dẫn", /quy định|chính sách|điều khoản|điều kiện|hợp đồng|hướng dẫn|nội quy|bảo mật|cam kết|quy trình|lưu ý|biểu mẫu|phí/],
  ["don-hang", "Đơn hàng & dịch vụ", /đơn hàng|đặt hàng|giao hàng|gửi hàng|hàng|dịch vụ|khách hàng|hỗ trợ|báo giá|sửa chữa|bảo hành|hoàn chi/],
  ["thong-bao", "Thông báo nội bộ", /thông báo|memo|thông cáo|bản tin|nội bộ|tin kinh doanh|tin tức|báo cáo|tiến độ|cập nhật|biên bản|bảo trì|giao việc|điều hành|kế hoạch|nhắc/],
  ["ket-thu", "Trả lời & kết thư", /kết|xã giao|đồng ý|nhận lời|từ chối|đồng tình|trả lời|phản hồi|gửi tài liệu|đính kèm|tin nhắn|chat|cho phép|vắng mặt/],
];
const ptGroup = (u) => {
  const s = String(u || "").toLowerCase();
  return PT_GROUPS.find((g) => g[2].test(s))?.[0] || "khac";
};

// Cụm từ: nhóm theo thứ đi kèm phía sau (điều người học cần nhớ khi chọn đáp án Part 5).
const PH_GROUPS = [
  ["ving", "Đi với V-ing", "Sau cụm này là V-ing (hoặc N/V-ing)."],
  ["tov", "Đi với to V", "Sau cụm này là to + động từ nguyên mẫu."],
  ["clause", "Đi với mệnh đề", "Sau cụm này là một mệnh đề (S + V)."],
  ["noun", "Đi với danh từ", "Sau cụm này là danh từ / người / vật / thời gian / địa điểm."],
  ["fixed", "Cụm cố định", "Collocation đứng một mình, nhớ nguyên cụm."],
];
const phSlot = (en) => {
  const s = String(en).toLowerCase();
  if (/v-?ing/.test(s)) return "ving";
  if (/to \+ v\b|\+ to v\b|to-v|\bto v\b/.test(s)) return "tov";
  if (/clause|s \+ v|mệnh đề/.test(s)) return "clause";
  if (/\+/.test(s)) return "noun";
  return "fixed";
};

// "..." là phần tự điền; "+ N"… là chỗ ghép ngữ pháp. Phần cố định của cụm để tô/đục lỗ trong câu ví dụ.
export const phraseCore = (en) =>
  String(en)
    .split(/\+|\.{3}|…|\b(?:sb|sth|someone|something|one's)\b/)[0]
    .replace(/\/.*$/, "")
    .trim();

let cache = null;
export function grammarData() {
  if (cache) return cache;
  const T = window.DATA?.tests || [];
  const GRAMMAR = window.GRAMMAR || [];
  const L = "ABCD";
  // câu Part 5/6 theo id "test-số"
  const QS = new Map();
  for (const t of T) {
    for (const q of t.part5 || [])
      QS.set(`${t.test}-${q.n}`, { id: `${t.test}-${q.n}`, test: t.test, n: q.n, part: 5, q: q.q, opts: cleanOpts(q.opts), ans: L.indexOf(q.ans), topic: q.topic || "other", exp: q.exp });
    for (const p of t.part6 || [])
      for (const q of p.qs || [])
        QS.set(`${t.test}-${q.n}`, { id: `${t.test}-${q.n}`, test: t.test, n: q.n, part: 6, q: null, opts: cleanOpts(q.opts), ans: L.indexOf(q.ans), topic: q.type || "grammar", exp: q.exp });
  }
  const qList = [...QS.values()];

  // ---- Ngữ pháp: mỗi bài là một nhóm ----
  const grammar = GRAMMAR.map((g) => ({
    id: g.id,
    label: g.title.replace(/\s*\(.*\)\s*$/, ""),
    full: g.title,
    sum: g.sum,
    rules: g.rules || [],
    ex: g.ex || [],
    tip: g.tip,
    qs: qList.filter((q) => q.topic === g.topic),
    items: [],
  }));

  // ---- Cấu trúc theo câu: nhóm theo chủ điểm của câu hỏi gốc ----
  const st = [];
  for (const t of T)
    for (const s of t.structures || []) {
      const n = +String(s.q || "").replace(/^Q/i, "");
      const q = QS.get(`${t.test}-${n}`);
      st.push({ k: st.length, en: s.en, vi: s.vi, ex: s.ex, test: t.test, n, q, g: q?.topic || "other", tests: [t.test], h: fold([s.en, s.vi, s.ex].join(" ")) });
    }
  const stGroups = groupBy(st, (x) => x.g, (k) => TOPIC_LABEL[k] || k).sort((a, b) => b.items.length - a.items.length);

  // ---- Cụm từ & mẫu câu: gộp trùng giữa các Test ----
  const merge = (kind) => {
    const m = new Map();
    for (const t of T)
      for (const x of t[kind] || []) {
        const key = fold(x.en).replace(/\.{3}|…|\[[^\]]*\]/g, " ").replace(/[^a-z0-9]+/g, " ").trim();
        const o = m.get(key);
        if (o) {
          if (!o.tests.includes(t.test)) o.tests.push(t.test);
          if (!o.ex && x.ex) o.ex = x.ex;
          continue;
        }
        m.set(key, { ...x, tests: [t.test] });
      }
    return [...m.values()].map((x, k) => ({ ...x, k, h: fold([x.en, x.vi, x.ex, x.use].join(" ")) }));
  };
  const ph = merge("phrases").map((x) => ({ ...x, g: phSlot(x.en), core: phraseCore(x.en) }));
  const phGroups = PH_GROUPS.map(([id, label, sum]) => ({ id, label, sum, items: ph.filter((x) => x.g === id) })).filter((g) => g.items.length);
  const pt = merge("patterns").map((x) => ({ ...x, g: ptGroup(x.use) }));
  const ptGroups = [...PT_GROUPS.map(([id, label]) => ({ id, label })), { id: "khac", label: "Khác" }]
    .map((g) => ({ ...g, items: pt.filter((x) => x.g === g.id) }))
    .filter((g) => g.items.length);

  cache = { grammar, structures: { all: st, groups: stGroups }, phrases: { all: ph, groups: phGroups }, patterns: { all: pt, groups: ptGroups }, QS, tests: T.map((t) => t.test) };
  return cache;
}

function cleanOpt(o) {
  return String(o).replace(/^\(?[A-D][\).:]\s+/, "").replace(/^\([A-D]\)\s*/, "");
}
// Một số Test ghi đáp án kiểu "A complete", "B proceed": chỉ bỏ chữ cái khi cả 4 đáp án đều theo đúng thứ tự A–D
// (tránh cắt nhầm đáp án thật như "A lot").
function cleanOpts(opts = []) {
  const o = opts.map(cleanOpt);
  return o.every((x, i) => x.startsWith("ABCD"[i] + " ")) ? o.map((x) => x.slice(2)) : o;
}
function groupBy(arr, key, label) {
  const m = new Map();
  for (const x of arr) {
    const k = key(x);
    if (!m.has(k)) m.set(k, { id: k, label: label(k), items: [] });
    m.get(k).items.push(x);
  }
  return [...m.values()];
}

// ---- câu hỏi cho minigame ----
// Câu tách thành các "mảnh" để xếp lại; bỏ câu quá ngắn/dài.
export const tokensOf = (text) => stripHtml(text).replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
export const orderable = (text) => {
  const n = tokensOf(text).length;
  return n >= 4 && n <= 14;
};
export { stripHtml };
