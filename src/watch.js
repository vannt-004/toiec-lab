// Theo dõi "từ cần chú ý": từ hay tra cứu + từ nằm trong câu làm sai (cảnh báo chưa thuộc).
// Lưu riêng ở localStorage để không đụng vào định dạng tiến độ SRS hiện có.
import { buildIndex, segment } from "./topics.js";

const KEY = "ets-watch-v1";
export const FREQUENT_AT = 3; // tra từ đủ số lần này thì xếp vào "hay tra"
const EVENT = "ets-watch-changed";

const empty = () => ({ lookups: {}, weak: {} });

export function readWatch() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || "null");
    return { ...empty(), ...(d && typeof d === "object" ? d : {}) };
  } catch {
    return empty();
  }
}

function write(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* bộ nhớ đầy: bỏ qua, không làm hỏng bài đang học */
  }
  dispatchEvent(new CustomEvent(EVENT));
}

export const onWatchChange = (fn) => {
  addEventListener(EVENT, fn);
  addEventListener("storage", fn);
  return () => {
    removeEventListener(EVENT, fn);
    removeEventListener("storage", fn);
  };
};

export function bumpLookup(id) {
  if (!id) return;
  const d = readWatch();
  const prev = d.lookups[id] || { n: 0 };
  d.lookups[id] = { n: prev.n + 1, last: Date.now() };
  write(d);
}

// Đánh dấu một nhóm từ là chưa thuộc (thường là mọi từ trong một câu làm sai).
// `sentence` chỉ để hiển thị lại ngữ cảnh trong danh sách cảnh báo.
export function flagWords(ids, sentence = "") {
  if (!ids.length) return;
  const d = readWatch();
  const now = Date.now();
  for (const id of new Set(ids)) {
    const prev = d.weak[id] || { n: 0 };
    d.weak[id] = { n: prev.n + 1, last: now, ctx: sentence ? sentence.slice(0, 200) : prev.ctx };
  }
  write(d);
}

export function clearWeak(id) {
  const d = readWatch();
  delete d.weak[id];
  write(d);
}

export function clearLookup(id) {
  const d = readWatch();
  delete d.lookups[id];
  write(d);
}

export function clearAllWeak() {
  const d = readWatch();
  d.weak = {};
  write(d);
}

// Từ vựng xuất hiện trong một câu (kể cả từ cùng gốc), theo kho `pool`.
let cached = { pool: null, idx: null };
export function wordsInSentence(text, pool) {
  if (!text || !pool?.length) return [];
  if (cached.pool !== pool) cached = { pool, idx: buildIndex(pool) };
  const out = new Map();
  for (const seg of segment(text, cached.idx))
    if (typeof seg !== "string") for (const w of seg.group || [seg.word]) out.set(w.id, w);
  return [...out.values()];
}
