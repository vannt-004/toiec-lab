// Tên gọi của từng "đề" theo bộ đang chọn. Các bộ ETS: "Test N". Bộ có `unit` (600 từ vựng: "Bài"):
// "Bài N" cho bài học, tên ôn tập ("Ôn tập bài 1–5") cho các bài ôn.
export function makeLabels(source) {
  const unit = source?.unit || "";
  const byTest = new Map((unit && source.data?.tests ? source.data.tests : []).map((t) => [t.test, t]));
  const title = (t) => byTest.get(+t)?.title || "";
  const isReview = (t) => /^Ôn tập/i.test(title(t));
  const label = (t) => (!unit ? `Test ${t}` : isReview(t) ? title(t) : `${unit} ${t}`);
  const span = (t) => title(t).replace(/^\D+/, "") || String(t); // "Ôn tập bài 1–5" → "1–5"
  // ô lưới chật: chỉ số bài, bài ôn là "Ôn 1–5"
  const short = (t) => (isReview(t) ? `Ôn ${span(t)}` : String(t));
  // chỗ rộng: kèm tên bài
  const long = (t) => (unit && !isReview(t) && title(t) ? `${label(t)} · ${title(t)}` : label(t));
  // nhiều đề: "Test 1, 2, 3" · "Bài 1–3, 7 · Ôn tập bài 1–5"
  const list = (tests) => {
    if (!unit) return `Test ${tests.join(", ")}`;
    const lessons = tests.filter((t) => !isReview(t)), reviews = tests.filter(isReview);
    return [lessons.length && `${unit} ${ranges(lessons)}`, reviews.length && `Ôn tập bài ${reviews.map(span).join(", ")}`].filter(Boolean).join(" · ");
  };
  return {
    byLesson: !!unit, // bộ gồm nhiều bài ngắn, không phải đề đủ 100 câu
    isReview, label, short, long, list,
    one: unit || "Test",
    many: unit ? "bài học" : "đề",
    all: (n) => `Tất cả ${n} ${unit ? unit.toLowerCase() : "Test"}`,
    every: unit ? "mọi bài" : "mọi đề",
    whole: unit ? "Trọn bài" : "Full test",
  };
}
// [1,2,3,7] → "1–3, 7" (gộp từ 3 bài liền nhau)
function ranges(list) {
  const out = [];
  const l = [...list].sort((a, b) => a - b);
  for (let i = 0, j; i < l.length; i = j + 1) {
    for (j = i; l[j + 1] === l[j] + 1; ) j++;
    if (j - i >= 2) out.push(`${l[i]}–${l[j]}`);
    else out.push(...l.slice(i, j + 1));
  }
  return out.join(", ");
}

// Số câu của một bài nghe: "7" · "32–34" (bộ 600 từ vựng ghi "04-06" → "4–6")
export const qRange = (x) => String(x.group || x.q).replace(/\b0+/g, "").replace("-", "–");

export const names = makeLabels(globalThis.window?.ETS_ACTIVE_SOURCE);
