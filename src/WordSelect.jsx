import React, { useState, useRef, useCallback } from "react";
import { PARTS } from "./shared.jsx";
import {
  Search,
  X,
  LayoutGrid,
  List,
  Star,
  Shapes,
  ChevronLeft,
  ChevronRight,
  Layers,
  ArrowUpRight,
  Trash2,
  Undo2,
  CheckSquare,
  FileText,
  Tag,
  Layers3,
} from "lucide-react";
import { LEVELS, nextLevel } from "./exposure.js";
import { ICONS } from "./Topics.jsx";
import { RankCard, RankGem } from "./RankCard.jsx";

const nf = (n) => n.toLocaleString("vi-VN");
// "Tuyển dụng & Nhân sự" → "Tuyển dụng": tên ngắn để vừa dưới biểu tượng.
export const shortName = (t) => (t.key === "general" ? "Dùng chung" : t.name.split(/[,&]/)[0].trim());

// Dải "vai trò" như màn chọn tướng: mỗi chủ đề là một biểu tượng tròn phát sáng.
export function RoleStrip({ topics, counts, total, value, onChange }) {
  const roles = [{ key: "", name: "Tất cả", hue: 236, Icon: LayoutGrid, n: total }].concat(
    topics.map((t) => ({ key: t.key, name: shortName(t), full: t.name, hue: t.hue, Icon: ICONS[t.icon] || Shapes, n: counts[t.key] || 0 })),
  );
  return (
    <div className="ws-roles" role="group" aria-label="Lọc theo chủ đề">
      {roles.map(({ key, name, full, hue, Icon, n }) => (
        <button
          key={key || "all"}
          type="button"
          aria-pressed={value === key}
          className={`ws-role ${value === key ? "on" : ""}`}
          style={{ "--h": hue }}
          disabled={!n}
          title={`${full || "Tất cả chủ đề"} · ${nf(n)} từ`}
          onClick={() => onChange(key)}
        >
          <span className="ws-role-ico">
            <Icon size={22} />
            <b>{nf(n)}</b>
          </span>
          <span className="ws-role-name">{name}</span>
        </button>
      ))}
    </div>
  );
}

// Lọc theo rank (rarity): khối tinh thể + tên + số từ, màu theo từng hạng.
export function RarityStrip({ counts, ready, value, onChange }) {
  return (
    <div className="ws-rarity" role="group" aria-label="Lọc theo rank">
      <button
        type="button"
        aria-pressed={value === "all"}
        aria-label="Mọi rank"
        title="Mọi rank"
        className={`ws-rar ${value === "all" ? "on" : ""}`}
        data-lv="all"
        onClick={() => onChange("all")}
      >
        <LayoutGrid size={14} />
      </button>
      {LEVELS.map((l) => (
        <button
          key={l.key}
          type="button"
          aria-pressed={value === l.key}
          className={`ws-rar ${value === l.key ? "on" : ""}`}
          data-lv={l.key}
          title={`${l.label} · ${l.hint}`}
          aria-label={l.label}
          onClick={() => onChange(l.key)}
        >
          <RankGem tier={l.key} />
          <span className="ws-rar-name">{l.label}</span>
          <b>{ready ? nf(counts[l.key] || 0) : "–"}</b>
        </button>
      ))}
    </div>
  );
}

export function SelectBar({ filter, setFilter, poses, tests }) {
  const set = (k, v) => setFilter({ ...filter, [k]: v });
  return (
    <div className="ws-bar">
      <label className="ws-search">
        <Search size={18} />
        <input aria-label="Tìm từ hoặc nghĩa" placeholder="Tìm từ hoặc nghĩa…" value={filter.q || ""} onChange={(e) => set("q", e.target.value)} />
        {filter.q && (
          <button type="button" className="ws-clear" aria-label="Xóa nội dung tìm" onClick={() => set("q", "")}>
            <X size={14} />
          </button>
        )}
      </label>
      <label className={"ws-pick" + (filter.test ? " on" : "")} title="Nguồn đề">
        <FileText size={15} />
        <select aria-label="Nguồn đề" value={filter.test || ""} onChange={(e) => set("test", e.target.value)}>
          <option value="">Test</option>
          {tests.map((t) => (
            <option key={t} value={t}>
              Test {t}
            </option>
          ))}
        </select>
      </label>
      <label className={"ws-pick" + (filter.pos ? " on" : "")} title="Từ loại">
        <Tag size={15} />
        <select aria-label="Từ loại" value={filter.pos || ""} onChange={(e) => set("pos", e.target.value)}>
          <option value="">Loại</option>
          {poses.map((p) => (
            <option key={p}>{p}</option>
          ))}
        </select>
      </label>
      <label className={"ws-pick" + (filter.part ? " on" : "")} title="Part">
        <Layers3 size={15} />
        <select aria-label="Part" value={filter.part || ""} onChange={(e) => set("part", e.target.value)}>
          <option value="">Part</option>
          {PARTS.map((p) => (
            <option key={p} value={p}>
              Part {p}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

export function ViewToggle({ value, onChange }) {
  return (
    <div className="ws-view" role="group" aria-label="Kiểu hiển thị">
      <button type="button" aria-pressed={value === "cards"} aria-label="Dạng thẻ" title="Dạng thẻ" className={value === "cards" ? "on" : ""} onClick={() => onChange("cards")}>
        <LayoutGrid size={16} />
      </button>
      <button type="button" aria-pressed={value === "list"} aria-label="Danh sách" title="Danh sách" className={value === "list" ? "on" : ""} onClick={() => onChange("list")}>
        <List size={16} />
      </button>
    </div>
  );
}

export function Pager({ page, pages, total, size, sizes, onPage, onSize }) {
  const from = total ? page * size + 1 : 0,
    to = Math.min((page + 1) * size, total);
  return (
    <div className="ws-pager">
      <label title="Số từ mỗi trang">
        <select aria-label="Số từ mỗi trang" value={size} onChange={(e) => onSize(+e.target.value)}>
          {sizes.map((n) => (
            <option key={n} value={n}>
              {n} từ
            </option>
          ))}
        </select>
      </label>
      <span className="ws-pager-info">
        {nf(from)}–{nf(to)} / {nf(total)}
      </span>
      <div className="ws-pager-nav">
        <button type="button" disabled={page <= 0} onClick={() => onPage(page - 1)} aria-label="Trang trước">
          <ChevronLeft size={16} />
        </button>
        <b>
          {page + 1} <i>/ {nf(pages)}</i>
        </b>
        <button type="button" disabled={page + 1 >= pages} onClick={() => onPage(page + 1)} aria-label="Trang sau">
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

// Lưới thẻ toàn chiều rộng; mỗi lúc chỉ một thẻ được lật.
export function Roster({ items, topicByWord, state, inTrash, selecting, picked, onPick, onStar, onStudy, onOpen, onTrash, onRestore }) {
  const [flip, setFlip] = useState(null),
    [busy, setBusy] = useState(false),
    flipRef = useRef(null),
    busyRef = useRef(false);
  flipRef.current = flip;
  // Đang đọc từ của thẻ vừa lật → chưa cho lật thẻ khác (gập thẻ hiện tại vẫn được).
  const onFlip = useCallback((id) => {
    if (id && id !== flipRef.current && busyRef.current) return;
    setFlip(id);
  }, []);
  const onBusy = useCallback((b) => {
    busyRef.current = b;
    setBusy(b);
  }, []);
  return (
    <div className={"wc-grid" + (busy ? " is-speaking" : "")} aria-busy={busy}>
      {items.map(({ w, m }) => (
        <RankCard
          key={w.id}
          w={w}
          m={m}
          topic={topicByWord.get(w.id)}
          flipped={flip === w.id}
          onFlip={onFlip}
          onBusy={onBusy}
          starred={!!state.stars?.[w.id]}
          inTrash={inTrash}
          onStar={onStar}
          onStudy={onStudy}
          onOpen={onOpen}
          onTrash={onTrash}
          onRestore={onRestore}
          selecting={selecting}
          picked={!!picked?.has(w.id)}
          onPick={onPick}
        />
      ))}
    </div>
  );
}

// Nút bật chế độ chọn nhiều (để chuyển hàng loạt vào / ra khỏi thùng rác).
export function SelectToggle({ on, onChange }) {
  return (
    <button
      type="button"
      className={`ws-pick-toggle ${on ? "on" : ""}`}
      aria-pressed={on}
      aria-label={on ? "Xong chọn" : "Chọn nhiều"}
      title={on ? "Xong chọn" : "Chọn nhiều"}
      onClick={() => onChange(!on)}
    >
      <CheckSquare size={16} />
      {on && <span>Xong</span>}
    </button>
  );
}

// Thanh thao tác khi đang chọn nhiều: dính ở đáy màn hình khi cuộn.
export function SelectionBar({ count, pageCount, total, inTrash, onPage, onAll, onClear, onApply }) {
  return (
    <div className="ws-selbar" role="region" aria-label="Thao tác với các từ đã chọn">
      <span className="ws-selbar-n">
        <b>{nf(count)}</b> từ đã chọn
      </span>
      <div className="ws-selbar-tools">
        <button type="button" onClick={onPage} disabled={!pageCount}>
          Chọn trang này ({pageCount})
        </button>
        {total > pageCount && (
          <button type="button" onClick={onAll}>
            Chọn tất cả {nf(total)} từ đang lọc
          </button>
        )}
        <button type="button" onClick={onClear} disabled={!count}>
          Bỏ chọn
        </button>
      </div>
      <button type="button" className={`ws-selbar-go ${inTrash ? "restore" : "dump"}`} disabled={!count} onClick={onApply}>
        {inTrash ? <Undo2 size={15} /> : <Trash2 size={15} />}
        {inTrash ? "Khôi phục " : "Chuyển vào thùng rác "}
        {count ? "(" + nf(count) + ")" : ""}
      </button>
    </div>
  );
}
