// Độ thông thạo từ vựng = SRS (thẻ ghi nhớ) + mức "gặp trong đề" khi luyện đề.
// Mỗi câu đã làm mà có chứa từ đó (đề bài, đáp án, bài đọc) được tính là một lần gặp.
export const LEVELS = [
  { key: "new", label: "Chưa mở", icon: "?", min: 0, hint: "Chưa gặp trong đề" },
  { key: "seen", label: "Đồng", icon: "I", min: 1, hint: "Đã gặp vài lần" },
  { key: "learning", label: "Bạc", icon: "II", min: 25, hint: "Gặp thường xuyên" },
  { key: "solid", label: "Vàng", icon: "III", min: 55, hint: "Nhận ra ngay trong đề" },
  { key: "master", label: "Kim cương", icon: "IV", min: 85, hint: "Nhuần nhuyễn" },
];
export const nextLevel = (score) => LEVELS.find((l) => l.min > score) || null;
export const levelOf = (score) =>
  [...LEVELS].reverse().find((l) => score >= l.min) || LEVELS[0];

const EXAM_CAP = 60,
  SRS_CAP = 40;
// Stem rất nhẹ cho cả từ vựng lẫn đề bài: updated/updates/updating → updat.
export const stem = (t) => {
  if (t.length <= 3) return t;
  let s = t;
  if (s.endsWith("ies") && s.length > 4) s = s.slice(0, -3) + "y";
  else if (s.endsWith("ing") && s.length > 5) s = s.slice(0, -3);
  else if (s.endsWith("ed") && s.length > 4) s = s.slice(0, -2);
  else if (s.endsWith("es") && s.length > 4) s = s.slice(0, -2);
  else if (s.endsWith("s") && !s.endsWith("ss") && s.length > 3)
    s = s.slice(0, -1);
  if (s.endsWith("e") && s.length > 3) s = s.slice(0, -1);
  return s;
};
export const tokens = (text) =>
  (String(text || "").toLowerCase().match(/[a-z]+(?:['’-][a-z]+)*/g) || [])
    .flatMap((t) => t.split(/['’-]/))
    .filter(Boolean)
    .map(stem);
const phraseKey = (text) => {
  const t = tokens(text);
  return t.length ? ` ${t.join(" ")} ` : "";
};

// Gom văn bản của từng câu hỏi theo đúng id mà trang luyện đề dùng (`test-số câu`).
export function buildQuestionIndex(tests = []) {
  const out = new Map();
  const add = (id, ...parts) => {
    const text = parts.flat().filter(Boolean).join(" ");
    const list = tokens(text);
    out.set(id, { set: new Set(list), flat: ` ${list.join(" ")} ` });
  };
  for (const t of tests) {
    for (const q of t.part5 || []) add(`${t.test}-${q.n}`, q.q, q.opts);
    for (const g of t.part6 || [])
      for (const q of g.qs || []) add(`${t.test}-${q.n}`, g.text, q.opts);
    for (const g of t.part7 || [])
      for (const q of g.qs || [])
        add(
          `${t.test}-${q.n}`,
          (g.docs || []).map((d) => (typeof d === "string" ? d : d.text)),
          q.q,
          q.opts,
        );
  }
  return out;
}

// ans: { [questionId]: { ok, t, n?, c? } } → Map(wordId → { q, ok, tries, points })
export function computeExposure(index, words, ans = {}) {
  const answered = Object.entries(ans).filter(([id]) => index.has(id));
  const single = new Map(); // stem → [word]
  const phrases = [];
  for (const w of words) {
    const toks = tokens(w.w);
    if (!toks.length) continue;
    if (toks.length === 1) {
      if (!single.has(toks[0])) single.set(toks[0], []);
      single.get(toks[0]).push(w);
    } else phrases.push([w, ` ${toks.join(" ")} `, toks[0]]);
  }
  const stats = new Map();
  const hit = (w, a) => {
    const s = stats.get(w.id) || { q: 0, ok: 0, tries: 0, points: 0 };
    const tries = Math.max(1, a.n || 1);
    s.q++;
    s.tries += tries;
    if (a.ok) s.ok++;
    // 5 điểm mỗi câu khác nhau, +3 nếu làm đúng, +2 cho mỗi lần làm lại (tối đa 2 lần).
    s.points += 5 + (a.ok ? 3 : 0) + Math.min(tries - 1, 2) * 2;
    stats.set(w.id, s);
  };
  for (const [id, a] of answered) {
    const q = index.get(id);
    const matched = new Set();
    for (const t of q.set)
      for (const w of single.get(t) || []) matched.add(w);
    for (const [w, key, first] of phrases)
      if (q.set.has(first) && q.flat.includes(key)) matched.add(w);
    for (const w of matched) hit(w, a);
  }
  return stats;
}

// Điểm 0–100: tối đa 60 từ luyện đề, 40 từ thẻ ghi nhớ (SRS).
export function masteryScore(srs, exposure) {
  const exam = Math.min(EXAM_CAP, exposure?.points || 0);
  const card = !srs || srs.review ? 0 : Math.min(SRS_CAP, (srs.b / 6) * SRS_CAP);
  return Math.round(exam + card);
}
