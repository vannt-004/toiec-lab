import React, { memo, useEffect } from "react";
import { Shapes, Check, Layers, Star, Trash2, Undo2, ArrowUpRight } from "lucide-react";
import { LEVELS, nextLevel } from "./exposure.js";
import { ICONS } from "./Topics.jsx";
import { Pronounce, sayOnFlip } from "./shared.jsx";

export const rankIndex = (key) => LEVELS.findIndex((l) => l.key === key);
// Tiến độ trong rank hiện tại (0–100), để thanh dưới thẻ cho thấy còn bao xa tới rank kế.
const tierPct = (score, level, next) =>
  next ? Math.max(4, Math.round(((score - level.min) / (next.min - level.min)) * 100)) : 100;

// Huy hiệu rank: lục giác pastel phẳng (cùng kiểu ô icon pastel của app, không bóng đổ),
// bên trong là viên đá vẽ nét mảnh như icon lucide, càng lên rank càng được mài kỹ:
// khoá → đá thoi → đá cắt giác → ngọc giác (Vàng) → ngọc giác sáng (Kim cương).
// Màu, ánh kim chạy qua và hạt lấp lánh nằm ở cards.css (.rk[data-tier]).
const GEM = ["M8.6 7h6.8l2.2 3.3-5.6 7.3-5.6-7.3Z", "M11.4 7 9.8 10.3l2.2 7.3 2.2-7.3L12.6 7", "M6.4 10.3h11.2"];
const GLYPH = {
  new: ["M9.4 11V9.3a2.6 2.6 0 0 1 5.2 0V11", "M8.6 11h6.8a1 1 0 0 1 1 1v4.2a1 1 0 0 1-1 1H8.6a1 1 0 0 1-1-1V12a1 1 0 0 1 1-1Z"],
  seen: ["M12 6.8 17 12 12 17.2 7 12Z"],
  learning: ["M12 6.6 17.2 10.8 12 17.6 6.8 10.8Z", "M6.8 10.8h10.4", "M12 10.8v6.8"],
  solid: GEM,
  master: GEM,
};
export function RankBadge({ tier = "new", className = "" }) {
  const g = GLYPH[tier] || GLYPH.new;
  return (
    <span className={"rk " + className} data-tier={tier} aria-hidden="true">
      <i className="rk-hex" />
      <svg viewBox="0 0 24 24" focusable="false">
        {tier === "master" && <path className="rk-fill" d={g[0]} />}
        {g.map((d) => (
          <path key={d} d={d} />
        ))}
      </svg>
      {tier === "master" && <i className="rk-star" />}
    </span>
  );
}

// Thẻ từ kiểu thẻ game: huy hiệu, khung và nền đổi theo rank; chủ đề là icon nhỏ.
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
            <span className="wc-tier">
              <RankBadge tier={m.level.key} />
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
