// Thành phần dùng chung của trang Luyện viết (các dạng bài cũ và mới đều dùng).
import React, { useState } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Check } from "lucide-react";
import { TOPICS } from "./topics.js";
import { countWords, passed, allGood } from "./writing-check.js";

export const nf = (n) => n.toLocaleString("vi-VN");

// ---- lưu nháp/tiến độ ----
export const WR_KEY = "ets-writing-v1";
const readStore = () => {
  try {
    return { drafts: {}, done: {}, ...JSON.parse(localStorage.getItem(WR_KEY) || "{}") };
  } catch {
    return { drafts: {}, done: {} };
  }
};
export function useStore() {
  const [s, setS] = useState(readStore);
  const update = (fn) =>
    setS((cur) => {
      const next = fn(cur);
      try {
        localStorage.setItem(WR_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  return [s, update];
}

export function Feedback({ checks, note = "Máy chỉ kiểm tra từ khóa, độ dài và bố cục. Ngữ pháp và độ tự nhiên: bấm “Chữa bằng AI” hoặc tự đối chiếu với bài mẫu." }) {
  const Icon = { ok: CheckCircle2, warn: AlertTriangle, bad: XCircle };
  const good = allGood(checks);
  return (
    <div className={`wr-feedback ${good ? "all" : passed(checks) ? "mostly" : "fail"}`} role="status">
      <strong>
        {good ? "Rất tốt! Đạt mọi tiêu chí tự động." : passed(checks) ? "Gần xong, còn vài điểm nên cải thiện." : "Chưa đạt, hãy xem các mục đỏ."}
      </strong>
      <ul>
        {checks.map((c, i) => {
          const I = Icon[c.status];
          return (
            <li key={i} className={c.status}>
              <I size={16} />
              <span>
                {c.label}
                {c.detail && c.status !== "ok" && <small>{c.detail}</small>}
              </span>
            </li>
          );
        })}
      </ul>
      {note && <small className="wr-note">{note}</small>}
    </div>
  );
}

export function Editor({ value, onChange, min, rows = 8, placeholder, onCheck, disabled, extra, checkLabel = "Kiểm tra bài viết" }) {
  const n = countWords(value);
  return (
    <div className="wr-editor">
      <textarea
        value={value}
        rows={rows}
        spellCheck="true"
        lang="en"
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === "Enter" && (e.preventDefault(), onCheck?.())}
        aria-label="Bài viết của bạn"
      />
      <div className="wr-editor-foot">
        <span className={min && n >= min ? "ok" : ""}>
          {nf(n)} từ{min ? ` / tối thiểu ${min}` : ""}
        </span>
        <div className="wr-editor-btns">
          {extra}
          {onCheck && (
            <button type="button" className="wr-primary" disabled={disabled || !value.trim()} onClick={onCheck}>
              <Check size={15} /> {checkLabel}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function TopicChips({ value, onChange, counts }) {
  return (
    <div className="wr-chips" role="group" aria-label="Lọc theo chủ đề">
      <button type="button" className={!value ? "on" : ""} onClick={() => onChange("")}>
        Tất cả
      </button>
      {TOPICS.filter((t) => !counts || counts[t.key]).map((t) => (
        <button key={t.key} type="button" className={value === t.key ? "on" : ""} style={{ "--h": t.hue }} onClick={() => onChange(t.key)}>
          {t.name.split(/[,&]/)[0].trim()}
          {counts && <b>{counts[t.key]}</b>}
        </button>
      ))}
    </div>
  );
}
