import React, { memo, useEffect } from "react";
import { Shapes, Check, Layers, Star, Trash2, Undo2, ArrowUpRight } from "lucide-react";
import { LEVELS, nextLevel } from "./exposure.js";
import { ICONS } from "./Topics.jsx";
import { Pronounce, sayOnFlip } from "./shared.jsx";

export const rankIndex = (key) => LEVELS.findIndex((l) => l.key === key);
// Tiến độ trong rank hiện tại (0–100), để thanh dưới thẻ cho thấy còn bao xa tới rank kế.
const tierPct = (score, level, next) =>
  next ? Math.max(4, Math.round(((score - level.min) / (next.min - level.min)) * 100)) : 100;

// Khối tinh thể rank (kiểu huy hiệu bậc skin): rank càng cao, khối càng nhiều mặt cắt.
// Mỗi mặt tô một sắc (f1 sáng → f4 tối) lấy từ biến --g1..--g4 của rank (cards.css);
// Kim cương đổi màu liên tục, Vàng/Kim cương có ánh lóe và hạt lấp lánh.
const GEMS = {
  // đá thô chưa mài
  new: [
    ["f2", "12,3 19,8 20,19 13,25 5,21 4,9"],
    ["f1", "12,3 19,8 12,12 4,9"],
    ["f3", "12,12 19,8 20,19 13,25"],
  ],
  // viên thoi 4 mặt
  seen: [
    ["f1", "12,2 21,14 12,14"],
    ["f2", "12,2 12,14 3,14"],
    ["f3", "3,14 12,14 12,26"],
    ["f4", "12,14 21,14 12,26"],
  ],
  // tinh thể lục giác 6 mặt
  learning: [
    ["f1", "12,1 20,6 12,14"],
    ["f2", "4,6 12,1 12,14"],
    ["f2", "20,6 20,21 12,14"],
    ["f3", "4,21 4,6 12,14"],
    ["f4", "12,27 20,21 12,14"],
    ["f3", "4,21 12,14 12,27"],
  ],
  // ngọc giác cắt kiểu brilliant: mặt bàn, vai, đáy nhọn
  solid: [
    ["f1", "8,4 16,4 14,10 10,10"],
    ["f2", "2,10 8,4 10,10"],
    ["f2", "16,4 22,10 14,10"],
    ["f3", "2,10 10,10 12,26"],
    ["f1", "10,10 14,10 12,26"],
    ["f4", "14,10 22,10 12,26"],
  ],
  // cụm tinh thể ba mũi
  master: [
    ["f3", "2,13 5,8 8,12 8,24 4,24"],
    ["f4", "22,13 19,8 16,12 16,24 20,24"],
    ["f1", "12,1 16,6 12,9"],
    ["f2", "12,1 12,9 8,6"],
    ["f1", "8,6 12,9 12,27 8,22"],
    ["f3", "16,6 16,22 12,27 12,9"],
  ],
};
export function RankGem({ tier = "new", className = "" }) {
  const shape = GEMS[tier] || GEMS.new;
  return (
    <span className={"rk-gem " + className} data-gem={tier} aria-hidden="true">
      <svg viewBox="0 0 24 28" focusable="false">
        {shape.map(([f, pts], k) => (
          <polygon key={k} className={f} points={pts} />
        ))}
        <polygon className="glint" points={tier === "solid" ? "9,5 12,5 11,9 9.5,9" : "11,3 13,5 11,10"} />
      </svg>
      <i className="rk-spark s1" />
      <i className="rk-spark s2" />
      <i className="rk-spark s3" />
    </span>
  );
}

// Thẻ từ kiểu thẻ game: khối tinh thể, khung và nền đổi theo rank; chủ đề là icon nhỏ.
// Bấm để lật tại chỗ: mặt sau có IPA, ví dụ và các nút icon (nghe, học, từ khó, thùng rác, chi tiết).
function Card({ w, m, topic, flipped, onFlip, onBusy, starred, inTrash, onStar, onStudy, onOpen, onTrash, onRestore, selecting = false, picked = false, onPick }) {
  const rank = rankIndex(m.level.key);
  const locked = rank === 0;
  const next = nextLevel(m.score);
  const Art = ICONS[topic?.icon] || Shapes;
  const act = (fn) => (e) => {
    e.stopPropagation();
    fn();
  };
  const toggle = () => (selecting ? onPick(w) : onFlip(flipped ? null : w.id));
  // lật sang mặt sau → đọc từ tiếng Anh; báo "bận" cho lưới tới khi đọc xong
  useEffect(() => {
    if (!flipped || selecting) return;
    onBusy?.(true);
    const cancel = sayOnFlip(w.w, () => onBusy?.(false));
    return () => {
      cancel();
      onBusy?.(false);
    };
  }, [flipped, selecting, w.w]);
  return (
    <div
      className={`wc lv-${m.level.key}${locked ? " is-locked" : ""}${flipped && !selecting ? " is-flipped" : ""}${selecting ? " is-selecting" : ""}${picked ? " is-picked" : ""}`}
      style={{ "--h": topic?.hue ?? 220 }}
    >
      <div
        className="wc-inner"
        tabIndex={0}
        role={selecting ? "checkbox" : "button"}
        aria-checked={selecting ? picked : undefined}
        aria-pressed={selecting ? undefined : !!flipped}
        aria-label={`${w.w}, ${m.level.label}, ${m.score} điểm`}
        title={next ? `${m.level.label} · còn ${next.min - m.score} điểm lên ${next.label}` : m.level.label}
        data-sound={selecting ? "select" : "flip"}
        onClick={toggle}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            toggle();
          }
        }}
      >
        <div className="wc-face wc-front" inert={flipped ? true : undefined}>
          {!locked && <RankGem tier={m.level.key} className="wc-ghost" />}
          {rank >= 3 && (
            <span className="wc-bling" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
          )}
          <div className="wc-top">
            <span className="wc-tier">
              <RankGem tier={m.level.key} />
              <span className="wc-tier-name">{m.level.label}</span>
            </span>
            {selecting ? (
              <span className="wc-check" aria-hidden="true">
                {picked && <Check size={12} strokeWidth={3.2} />}
              </span>
            ) : (
              !locked && <b className="wc-score">{m.score}</b>
            )}
          </div>
          <span className="wc-topic" aria-hidden="true">
            <Art size={15} strokeWidth={1.9} />
          </span>
          <strong className="wc-word" style={{ fontSize: w.w.length > 14 ? 14 : w.w.length > 10 ? 16 : undefined }}>
            {w.w}
          </strong>
          <span className="wc-pos">{w.pos || "từ"}</span>
          {!locked && <span className="wc-vi">{w.vi}</span>}
          <span className="wc-foot" aria-hidden="true">
            {locked ? (
              <small>Gặp trong đề để mở</small>
            ) : (
              <>
                <span className="wc-bar">
                  <i style={{ width: `${tierPct(m.score, m.level, next)}%` }} />
                </span>
                <small>{next ? `${next.min - m.score} → ${next.label}` : "Tối đa"}</small>
              </>
            )}
          </span>
        </div>
        <div className="wc-face wc-back" inert={flipped ? undefined : true}>
          <div className="wc-back-head">
            <strong>{w.w}</strong>
            {w.ipa && <small>{w.ipa}</small>}
          </div>
          <p className="wc-back-vi">{w.vi}</p>
          {w.ex && <p className="wc-ex">{w.ex}</p>}
          <div className="wc-actions" onClick={(e) => e.stopPropagation()}>
            <Pronounce word={w.w} />
            {inTrash ? (
              <button type="button" title="Khôi phục" aria-label="Khôi phục" onClick={act(() => onRestore([w]))}>
                <Undo2 size={15} />
              </button>
            ) : (
              <button type="button" title="Học thẻ" aria-label="Học thẻ" onClick={act(() => onStudy(w))}>
                <Layers size={15} />
              </button>
            )}
            <button type="button" className={starred ? "on" : ""} title="Từ khó" aria-label="Từ khó" aria-pressed={starred} onClick={act(() => onStar(w))}>
              <Star size={15} fill={starred ? "currentColor" : "none"} />
            </button>
            {!inTrash && (
              <button type="button" className="danger" title="Không cần ôn nữa" aria-label="Không cần ôn từ này nữa" onClick={act(() => onTrash([w]))}>
                <Trash2 size={15} />
              </button>
            )}
            <button type="button" title="Chi tiết" aria-label="Chi tiết" onClick={act(() => onOpen(w))}>
              <ArrowUpRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export const RankCard = memo(Card);
