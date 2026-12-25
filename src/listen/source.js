// Phần nghe theo bộ đề đang chọn. Mỗi bộ có dữ liệu, bản dịch, từ vựng, audio/ảnh và khóa lưu tiến độ riêng.
// Các bộ khác không có phần nghe riêng nên trang Luyện nghe mở bộ 2026 như trước.
import VOCAB_2026 from "./vocab.json";
import { classifyItem } from "./topic.js";

const active = window.ETS_ACTIVE_SOURCE || { id: "ets-2026" };
const SETS = {
  // src/LISTENING; chủ đề đã gán sẵn trong dữ liệu
  "ets-2026": { key: "ets-listening-v1", audio: "listening/audio/", img: "listening/img/", data: () => import("./data.json"), viDir: "vi", vi: import.meta.glob("./vi/T*.json", { import: "default" }) },
  // sinh bởi tools/toeic2027/build.py
  "ets-2027": { key: "ets-listening-2027-v1", audio: "listening/audio-2027/", img: "listening/img-2027/", data: () => import("./data-2027.json"), classify: true, viDir: "vi-2027", vi: import.meta.glob("./vi-2027/T*.json", { import: "default" }) },
  // 600 Essential Words: 27 bài có phần nghe, mỗi bài 9 câu
  "essential-600": { key: "ets-listening-600-v1", audio: "listening/audio-600/", img: "listening/img-600/", data: () => import("./data-600.json"), classify: true, viDir: "vi-600", vi: import.meta.glob("./vi-600/T*.json", { import: "default" }) },
};
export const hasListening = Object.hasOwn(SETS, active.id);
const set = hasListening ? SETS[active.id] : SETS["ets-2026"];

// { itemId: [{ w, pos, vi, ex, dup?, skip? }] } — dup: từ đã có trong kho ETS 2026, không đưa vào kho học của bộ này; skip: quá cơ bản / ít gặp
export const LISTEN_VOCAB = set === SETS["ets-2026"] ? VOCAB_2026 : active.listenVocab || {};
export const LISTEN_KEY = set.key;
export const AUDIO = set.audio;
export const IMG = set.img;

let dataPromise = null;
export const loadListen = () =>
  (dataPromise ??= set.data().then((m) =>
    set.classify ? m.default.map((t) => ({ ...t, items: t.items.map((x) => ({ ...x, topic: classifyItem(x, LISTEN_VOCAB[x.id]) })) })) : m.default,
  ));

/* Bản dịch tiếng Việt + giải thích đáp án: mỗi đề một file T01.json…, chỉ tải khi mở bài của đề đó. */
// prefix: "T01" → hàm tải file, hoặc undefined nếu đề chưa có bản dịch
export const viLoader = (prefix) => set.vi[`./${set.viDir}/${prefix}.json`];
