// Từ vựng phần nghe (ô "어휘" trong sách transcript, xem tools/listening/vocab.py) → dạng `tests[].vocab`
// mà normalize() trong model.js đã hiểu, để gộp vào kho từ chung của bộ ETS 2026.
import { names } from "../test-label.js";

const LAST = names.byLesson ? [1, 3, 6] : [6, 31, 70]; // câu cuối của Part 1, 2, 3
export const partOfQ = (q) => (q <= LAST[0] ? 1 : q <= LAST[1] ? 2 : q <= LAST[2] ? 3 : 4);

// "T01-32-34" → { test: 1, q: 32, part: 3, label: "32–34" }
export function parseItemId(id) {
  const m = /^T(\d+)-(\d+)(?:-(\d+))?$/.exec(id);
  if (!m) return null;
  const q = +m[2];
  return { test: +m[1], q, part: partOfQ(q), label: m[3] ? `${q}–${+m[3]}` : String(q) };
}

export const listenSrc = (info) => `Nghe · ${names.label(info.test)} · Part ${info.part} · Câu ${info.label}`;

// map: { itemId: [{ w, pos, vi, ex?, exVi?, ipa?, dup?, skip? }] }
// dup = từ đã có ở bộ đề khác, skip = từ không được chọn vào kho học (quá cơ bản hoặc ít gặp):
// mặc định bỏ qua cả hai, hoặc chỉ lấy những từ đó khi onlyExtra = true.
export function listeningTests(map, onlyExtra = false) {
  const byTest = new Map();
  for (const [id, list] of Object.entries(map || {})) {
    const info = parseItemId(id);
    if (!info) continue;
    const src = listenSrc(info);
    if (!byTest.has(info.test)) byTest.set(info.test, { test: info.test, vocab: [] });
    for (const { dup, ...v } of list)
      if (!!(dup || v.skip) === onlyExtra) byTest.get(info.test).vocab.push({
        ...v,
        src,
        sourceParts: [info.part],
        examples: v.ex ? [{ src, ex: v.ex, ...(v.exVi && { vi: v.exVi }) }] : [],
      });
  }
  return [...byTest.values()].sort((a, b) => a.test - b.test);
}

// Từ (chữ thường) → danh sách bài nghe chứa từ đó, để trang từ vựng dẫn sang bài nghe.
export function listeningIndex(map) {
  const index = new Map();
  for (const [id, list] of Object.entries(map || {}))
    for (const v of list) {
      const k = v.w.toLowerCase().trim();
      if (!index.has(k)) index.set(k, []);
      if (!index.get(k).includes(id)) index.get(k).push(id);
    }
  return index;
}
