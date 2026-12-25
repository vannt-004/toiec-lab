// Phần nghe theo bộ đề đang chọn: ETS 2026 (src/LISTENING) hoặc ETS 2027 (sinh bởi tools/toeic2027/build.py).
// Mỗi bộ có dữ liệu, bản dịch, từ vựng, audio/ảnh và khóa lưu tiến độ riêng. Các bộ khác không có phần nghe riêng
// nên trang Luyện nghe mở bộ 2026 như trước.
import VOCAB_2026 from "./vocab.json";
import { classifyItem } from "./topic.js";

const active = window.ETS_ACTIVE_SOURCE || { id: "ets-2026" };
const is2027 = active.id === "ets-2027";

export const hasListening = is2027 || active.id === "ets-2026";
// { itemId: [{ w, pos, vi, ex, dup?, skip? }] } — dup: từ đã có trong kho ETS 2026, không đưa vào kho học của bộ 2027; skip: quá cơ bản / ít gặp
export const LISTEN_VOCAB = is2027 ? active.listenVocab || {} : VOCAB_2026;
export const LISTEN_KEY = is2027 ? "ets-listening-2027-v1" : "ets-listening-v1";
export const AUDIO = is2027 ? "listening/audio-2027/" : "listening/audio/";
export const IMG = is2027 ? "listening/img-2027/" : "listening/img/";

let dataPromise = null;
export const loadListen = () =>
  (dataPromise ??= (is2027 ? import("./data-2027.json") : import("./data.json")).then((m) =>
    is2027 ? m.default.map((t) => ({ ...t, items: t.items.map((x) => ({ ...x, topic: classifyItem(x, LISTEN_VOCAB[x.id]) })) })) : m.default,
  ));

/* Bản dịch tiếng Việt + giải thích đáp án: mỗi đề một file T01.json…, chỉ tải khi mở bài của đề đó. */
const VI_FILES = is2027 ? import.meta.glob("./vi-2027/T*.json", { import: "default" }) : import.meta.glob("./vi/T*.json", { import: "default" });
// prefix: "T01" → hàm tải file, hoặc undefined nếu đề chưa có bản dịch
export const viLoader = (prefix) => VI_FILES[`./${is2027 ? "vi-2027" : "vi"}/${prefix}.json`];
