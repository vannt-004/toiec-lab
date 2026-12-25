import { sharedWordIndex, wordIdentity } from "./collections-model.js";
import { sayWord, sayWordUntilDone } from "./voice.js";
import { names } from "./test-label.js";
import { vocabTests, activeSource, progressKey } from "./SourceSwitcher.jsx";
import { KEEP_2026 } from "./vocab-keep-2026.js";
import React, { useState, useEffect, useRef } from "react";
import { Search, Volume2 } from "lucide-react";
import {
  dateKey,
  normalize,
  MOCK,
  maskExample,
  SAMPLE_WORDS,
} from "./model.js";
import { hasListening, LISTEN_VOCAB } from "./listen/source.js";
import { listeningTests, listeningIndex } from "./listen/vocab-merge.js";
import { audioSettings } from "./sound.js";
export const today = dateKey();
const sharedIndex = sharedWordIndex(window.ETS_SOURCES || []);
// Phần nghe có ở bộ ETS 2026, ETS 2027 và 600 từ vựng (xem listen/source.js).
export { hasListening };
const listenIndex = hasListening ? listeningIndex(LISTEN_VOCAB) : new Map();
export const PARTS = hasListening ? [1, 2, 3, 4, 5, 6, 7] : [5, 6, 7];
const baseTests = window.DATA?.tests || [];
// Kho học ETS 2026 chỉ gồm các từ chọn tay (vocab-keep-2026.js) + từ người học đã tự gắn sao / ghi chú.
const marked = (() => {
  try {
    const s = JSON.parse(localStorage.getItem(progressKey) || "null") || {};
    return (id) => !!(s.stars?.[id] || s.notes?.[id]);
  } catch {
    return () => false;
  }
})();
const kept = activeSource.id === "ets-2026" ? (id) => KEEP_2026.has(id) || marked(id) : () => true;
const allWords = normalize(hasListening ? [...baseTests, ...listeningTests(LISTEN_VOCAB)] : baseTests).map((original) => {
  const w = {
    ...original,
    sharedSources: sharedIndex.get(wordIdentity(original.w)) || [],
  };
  const listen = listenIndex.get(original.id);
  if (listen) w.listen = listen;
  const sample = SAMPLE_WORDS.find((s) => s.w === w.w.toLowerCase());
  return sample
    ? {
        ...sample,
        ...w,
        ipa: w.ipa || sample.ipa,
        syn: w.syn || sample.syn,
        context: sample.context,
        fam: w.fam || sample.fam,
        mock: false,
      }
    : w;
});
export const real = allWords.filter((w) => kept(w.id));
const offIds = new Set(allWords.filter((w) => !kept(w.id)).map((w) => w.id));
export const offLibrary = offIds.size ? (id) => offIds.has(id) : null;
// Tra từ: ngoài kho học còn tìm được các từ của bộ này không nằm trong kho học: đã có ở ETS 2026, hoặc quá cơ bản / ít gặp.
const ownIds = new Set(real.map((w) => w.id));
export const lookupWords = [
  ...real,
  ...allWords.filter((w) => offIds.has(w.id)),
  ...normalize([
    ...baseTests.map((t) => ({ test: t.test, vocab: t.known || [] })),
    ...(hasListening ? listeningTests(LISTEN_VOCAB, true) : []),
  ])
    .filter((w) => !ownIds.has(w.id))
    .map((w) => ({ ...w, tests: w.tests.sort((a, b) => a - b), parts: w.parts.sort((a, b) => a - b), elsewhere: !w.skip, sharedSources: [] })),
];
// Phát âm một từ: bản ghi âm người thật nếu có, không thì giọng máy tốt nhất (xem voice.js).
export const say = (w, accent) => {
  sayWord(w, accent);
};
// Lật thẻ sang mặt sau → tự đọc từ (bật/tắt ở Cài đặt › Giọng đọc).
// Trễ một nhịp để tiếng lật thẻ và hoạt ảnh lật đi qua trước. onDone được gọi khi đã đọc xong
// (hoặc ngay lập tức nếu tắt tính năng) để nơi gọi mở khoá việc chuyển sang từ mới. Trả về hàm huỷ.
export function sayOnFlip(word, onDone = () => {}, delay = 160) {
  if (!word || !audioSettings().flipSay) {
    onDone();
    return () => {};
  }
  let alive = true;
  const t = setTimeout(() => sayWordUntilDone(word).then(() => alive && onDone()), delay);
  return () => {
    alive = false;
    clearTimeout(t);
  };
}
export const labels = {
  new: "Chưa học",
  review: "Đang ôn tập",
  known: "Đã thuộc",
};
export const IconButton = ({ children, ...p }) => (
  <button type="button" className="icon-button" {...p}>
    {children}
  </button>
);
// Tiêu đề trang gọn kiểu iOS: chỉ tiêu đề lớn, mô tả (nếu có) chuyển vào title khi rê chuột.
export function Title({ title, children }) {
  return (
    <header className="page-heading" title={typeof children === "string" ? children : undefined}>
      <h1>{title}</h1>
    </header>
  );
}
export function Filters({ filter, setFilter, extra = true }) {
  const change = (k, v) => setFilter({ ...filter, [k]: v });
  return (
    <div className="filters">
      <label className="search">
        <Search size={17} />
        <input
          aria-label="Tìm từ hoặc nghĩa"
          placeholder="Tìm từ hoặc nghĩa…"
          value={filter.q || ""}
          onChange={(e) => change("q", e.target.value)}
        />
      </label>
      <select
        aria-label="Nguồn đề"
        value={filter.test || ""}
        onChange={(e) => change("test", e.target.value)}
      >
        <option value="">{names.all(vocabTests.length)}</option>
        {vocabTests.map((test) => (
          <option key={test} value={test}>
            {names.long(test)}
          </option>
        ))}
      </select>
      {extra && (
        <>
          <select
            aria-label="Từ loại"
            value={filter.pos || ""}
            onChange={(e) => change("pos", e.target.value)}
          >
            <option value="">Mọi từ loại</option>
            {[
              ...new Set(
                real
                  .concat(MOCK)
                  .map((w) => w.pos)
                  .filter(Boolean),
              ),
            ]
              .sort()
              .map((p) => (
                <option key={p}>{p}</option>
              ))}
          </select>
          <select
            aria-label="Part"
            value={filter.part || ""}
            onChange={(e) => change("part", e.target.value)}
          >
            <option value="">Mọi Part</option>
            {PARTS.map((p) => (
              <option key={p} value={p}>
                Part {p}
              </option>
            ))}
          </select>
        </>
      )}
    </div>
  );
}
export const filterWords = (words, f) =>
  words.filter(
    (w) =>
      (!f.q || (w.w + " " + w.vi).toLowerCase().includes(f.q.toLowerCase())) &&
      (!f.test || w.tests.includes(+f.test)) &&
      (!f.pos || (w.pos || "").includes(f.pos)) &&
      (!f.part || w.parts.includes(+f.part)),
  );
export function Example({ word, blank = false }) {
  const m = maskExample(word);
  return (
    <p className="example">
      {m ? (
        <>
          {m.before}
          {blank ? <b className="blank-word">___</b> : <mark>{m.word}</mark>}
          {m.after}
        </>
      ) : blank ? (
        "Chưa có ví dụ chứa chính xác từ này trong dữ liệu gốc."
      ) : (
        word.ex || "Chưa có ví dụ."
      )}
    </p>
  );
}

export function Ring({ value = 0, size = 42, label = false }) {
  const percent = Math.max(0, Math.min(100, value)),
    radius = 17,
    c = 2 * Math.PI * radius;
  return (
    <span
      className="mastery-ring"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`Thành thạo ${Math.round(percent)}%`}
    >
      <svg viewBox="0 0 42 42" width={size} height={size}>
        <circle
          cx="21"
          cy="21"
          r={radius}
          fill="none"
          className="ring-track"
          strokeWidth="3.5"
        />
        <circle
          cx="21"
          cy="21"
          r={radius}
          fill="none"
          className={"ring-value " + (percent >= 90 ? "is-done" : percent >= 40 ? "is-mid" : "is-low")}
          strokeWidth="3.5"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - percent / 100)}
          strokeLinecap="round"
          transform="rotate(-90 21 21)"
        />
      </svg>
      {label && (
        <b>
          {Math.round(percent)}
          <sup>%</sup>
        </b>
      )}
    </span>
  );
}
export function Pronounce({ word, accent, label }) {
  const [playing, P] = useState(false);
  return (
    <button
      type="button"
      className={`pronounce icon-button ${playing ? "playing" : ""}`}
      aria-label={label || `Nghe ${word}`}
      title={accent === "en-GB" ? "Giọng Anh-Anh" : "Giọng Anh-Mỹ"}
      onClick={(e) => {
        e.stopPropagation();
        say(word, accent);
        P(true);
        setTimeout(() => P(false), 1000);
      }}
    >
      <Volume2 size={17} />
      {label && <span>{label}</span>}
      <span className="sound-wave">
        <i />
        <i />
        <i />
      </span>
    </button>
  );
}

export function SharedWordBadge({ word }) {
  const sources = word.sharedSources || [];
  if (sources.length < 2) return null;
  return (
    <span
      className="shared-word-badge"
      title={sources.map((s) => s.label).join(" · ")}
    >
      <span aria-hidden="true">↔</span> Trùng giữa các bộ{" "}
      <small>{sources.map((s) => s.short).join(" + ")}</small>
    </span>
  );
}

// Phím tắt toàn trang: bỏ qua khi đang gõ chữ, có hộp thoại mở hoặc giữ Ctrl/⌘/Alt.
// handler(e) trả về true nếu đã xử lý phím (khi đó chặn hành vi mặc định, tránh bấm đúp nút đang focus).
export function useKeys(handler, enabled = true) {
  const ref = useRef(handler);
  ref.current = handler;
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (document.querySelector("dialog[open]")) return;
      if (ref.current(e)) e.preventDefault();
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, [enabled]);
}
