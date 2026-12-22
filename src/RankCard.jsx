import React, { memo, useEffect } from "react";
import { Lock, Shapes, Check, Layers, Star, Trash2, Undo2, ArrowUpRight } from "lucide-react";
import { LEVELS, nextLevel } from "./exposure.js";
import { ICONS } from "./Topics.jsx";
import { Pronounce, sayOnFlip } from "./shared.jsx";

export const rankIndex = (key) => LEVELS.findIndex((l) => l.key === key);

// Thẻ từ phẳng, pastel: dải màu trên đầu theo rank, chủ đề là icon nhỏ.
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
          <div className="wc-top">
            <span className="wc-gems" aria-hidden="true">
              {[1, 2, 3, 4].map((n) => (
                <i key={n} className={n <= rank ? "on" : ""} />
              ))}
            </span>
            {selecting ? (
              <span className="wc-check" aria-hidden="true">
                {picked && <Check size={12} strokeWidth={3.2} />}
              </span>
            ) : locked ? (
              <Lock size={13} className="wc-lock" aria-label="Chưa gặp trong đề" />
            ) : (
              <b className="wc-score">{m.score}</b>
            )}
          </div>
          <span className="wc-topic" aria-hidden="true">
            <Art size={16} strokeWidth={1.8} />
          </span>
          <strong className="wc-word" style={{ fontSize: w.w.length > 14 ? 14 : w.w.length > 10 ? 16 : undefined }}>
            {w.w}
          </strong>
          <span className="wc-pos">{w.pos || "từ"}</span>
          {!locked && <span className="wc-vi">{w.vi}</span>}
          <span className="wc-bar" aria-hidden="true">
            <i style={{ width: `${m.score}%` }} />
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
