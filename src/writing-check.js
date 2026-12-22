// Chấm tự động phần luyện viết: chỉ kiểm tra những gì máy xác định chắc chắn
// (dùng từ khóa, độ dài, bố cục, từ nối). Không đánh giá ngữ pháp.
import { stem } from "./exposure.js";

const WORD = /[A-Za-z]+(?:['’][A-Za-z]+)*/g;
export const wordTokens = (t) => String(t || "").match(WORD) || [];
export const countWords = (t) => wordTokens(t).length;
const st = (t) => stem(t.toLowerCase().replace(/['’]s$/, ""));
const stems = (t) => wordTokens(t).map(st);

// Từ/cụm trong dữ liệu có thể là "remove", "hiring manager", "removal / remove", "refund (v)".
export const baseOf = (w) => String(w).replace(/\(.*?\)/g, " ").split("/")[0].trim();
export function usesPhrase(text, phrase) {
  const need = stems(baseOf(phrase));
  if (!need.length) return false;
  const have = stems(text);
  for (let i = 0; i + need.length <= have.length; i++)
    if (need.every((t, j) => have[i + j] === t)) return true;
  return false;
}
const usesAny = (text, keys) => keys.some((k) => usesPhrase(text, k));
const item = (status, label, detail = "") => ({ status, label, detail });
const sentences = (t) => (String(t).match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g) || []).map((s) => s.trim()).filter(Boolean);

// status: "ok" | "warn" | "bad"
export const passed = (checks) => checks.every((c) => c.status !== "bad");
export const allGood = (checks) => checks.every((c) => c.status === "ok");

export function checkSentence(text, words) {
  const t = String(text || "").trim();
  const n = countWords(t);
  const out = words.map((w) =>
    usesPhrase(t, w.w)
      ? item("ok", `Đã dùng “${baseOf(w.w)}”`)
      : item("bad", `Chưa dùng “${baseOf(w.w)}”`, "Có thể chia thể khác (số nhiều, -ed, -ing) nhưng phải giữ nguyên gốc từ."),
  );
  out.push(
    n >= 6 && n <= 30
      ? item("ok", `Độ dài hợp lý (${n} từ)`)
      : item(n < 6 ? "bad" : "warn", n < 6 ? `Câu quá ngắn (${n} từ)` : `Câu khá dài (${n} từ)`, "Câu tốt thường dài 8–25 từ."),
  );
  out.push(
    /^[A-Z]/.test(t) && /[.!?]$/.test(t)
      ? item("ok", "Viết hoa đầu câu và có dấu kết thúc câu")
      : item("bad", "Cần viết hoa chữ đầu và kết thúc bằng dấu câu"),
  );
  const s = sentences(t).length;
  out.push(s <= 1 ? item("ok", "Chỉ một câu hoàn chỉnh") : item("warn", `Có ${s} câu`, "Đề yêu cầu viết một câu."));
  return out;
}

const GREET = /^\s*(dear|hello|hi|good (morning|afternoon|evening))\b/i;
const CLOSE = /(sincerely|regards|best wishes|yours|thank you|thanks|look forward|cordially)/i;
export function checkEmail(text, task) {
  const t = String(text || "").trim();
  const n = countWords(t);
  const min = task.minWords || 50;
  const out = [
    n >= min ? item("ok", `Đủ độ dài (${n}/${min} từ)`) : item("bad", `Cần ít nhất ${min} từ (hiện ${n})`),
    GREET.test(t) ? item("ok", "Có lời chào đầu thư") : item("warn", "Nên mở đầu bằng lời chào", "Ví dụ: Dear Ms. Lee,"),
    CLOSE.test(t) ? item("ok", "Có lời kết/cảm ơn") : item("warn", "Nên kết thư lịch sự", "Ví dụ: Thank you. / Best regards,"),
  ];
  for (const p of task.points || [])
    out.push(usesAny(t, p.keys) ? item("ok", `Đã đề cập: ${p.vi}`) : item("bad", `Chưa thấy ý: ${p.vi}`, `Gợi ý từ khóa: ${p.keys.slice(0, 4).join(", ")}`));
  const q = (t.match(/\?/g) || []).length;
  if (/\bask\b/i.test(task.task || "")) out.push(q ? item("ok", `Có ${q} câu hỏi`) : item("warn", "Đề yêu cầu đặt câu hỏi nhưng chưa thấy dấu “?”"));
  return out;
}

export const TRANSITIONS = [
  "first", "firstly", "second", "secondly", "third", "finally", "in addition", "additionally", "moreover", "furthermore",
  "however", "on the other hand", "in contrast", "although", "while", "therefore", "as a result", "consequently",
  "for example", "for instance", "such as", "in conclusion", "to sum up", "overall", "in summary", "because", "since",
];
const hit = (t, list) => list.filter((x) => new RegExp(`\\b${x}\\b`, "i").test(t));
const STOP = new Set("the a an and or but of to in on for with is are was were be been it this that these those i you we they he she as at by from not have has had can will would should may more very so if than then there their our your my can also".split(" "));
export function checkEssay(text, task) {
  const t = String(text || "").trim();
  const n = countWords(t);
  const min = task.minWords || 150;
  const paras = t.split(/\n\s*\n|\n/).filter((p) => countWords(p) > 3).length;
  const trans = hit(t, TRANSITIONS);
  const out = [
    n >= min ? item("ok", `Đủ độ dài (${n}/${min} từ)`) : item("bad", `Cần ít nhất ${min} từ (hiện ${n})`),
    paras >= 3 ? item("ok", `Bố cục ${paras} đoạn`) : item("bad", `Mới có ${paras} đoạn`, "Nên có mở bài, thân bài (1–2 đoạn), kết bài. Xuống dòng giữa các đoạn."),
    /\b(i (strongly )?(believe|think|agree|disagree|prefer|feel|would)|in my (opinion|view)|from my perspective)\b/i.test(t)
      ? item("ok", "Nêu rõ quan điểm cá nhân")
      : item("bad", "Chưa nêu rõ quan điểm", "Ví dụ: In my opinion, … / I strongly agree that …"),
    trans.length >= 3 ? item("ok", `Dùng ${trans.length} từ nối (${trans.slice(0, 4).join(", ")}…)`) : item("warn", `Mới có ${trans.length} từ nối`, "Thử: First, In addition, However, For example, In conclusion."),
    hit(t, ["for example", "for instance", "such as"]).length ? item("ok", "Có ví dụ minh họa") : item("warn", "Chưa có ví dụ cụ thể", "Thêm “For example, …”"),
    hit(t, ["in conclusion", "to sum up", "in summary", "overall", "all in all"]).length ? item("ok", "Có câu kết luận") : item("warn", "Nên có câu kết luận", "Ví dụ: In conclusion, …"),
  ];
  const kw = (task.keywords || []).filter((k) => usesPhrase(t, k));
  if ((task.keywords || []).length) out.push(kw.length >= 2 ? item("ok", `Dùng ${kw.length} từ gợi ý của đề`) : item("warn", `Mới dùng ${kw.length} từ gợi ý`, `Thử: ${task.keywords.slice(0, 5).join(", ")}`));
  const freq = new Map();
  for (const w of wordTokens(t).map((x) => x.toLowerCase())) if (!STOP.has(w) && w.length > 3) freq.set(w, (freq.get(w) || 0) + 1);
  const rep = [...freq].filter(([, c]) => c >= 6).map(([w, c]) => `${w} ×${c}`);
  if (rep.length) out.push(item("warn", `Lặp nhiều: ${rep.slice(0, 3).join(", ")}`, "Thử dùng từ đồng nghĩa để bài phong phú hơn."));
  return out;
}
