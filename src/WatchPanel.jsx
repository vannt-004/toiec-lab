import React, { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Search, Target, Check, X } from "lucide-react";
import {
  readWatch,
  onWatchChange,
  clearWeak,
  clearLookup,
  clearAllWeak,
  FREQUENT_AT,
} from "./watch.js";

// Hai danh sách cần để mắt tới: từ bị cảnh báo (nằm trong câu làm sai) và từ hay tra.
export function WatchPanel({ words, start, onOpen }) {
  const [data, setData] = useState(readWatch);
  useEffect(() => onWatchChange(() => setData(readWatch())), []);
  const byId = useMemo(() => new Map(words.map((w) => [w.id, w])), [words]);
  const weak = useMemo(
    () =>
      Object.entries(data.weak)
        .map(([id, v]) => ({ w: byId.get(id), ...v }))
        .filter((x) => x.w)
        .sort((a, b) => b.last - a.last),
    [data, byId],
  );
  const often = useMemo(
    () =>
      Object.entries(data.lookups)
        .map(([id, v]) => ({ w: byId.get(id), ...v }))
        .filter((x) => x.w && x.n >= FREQUENT_AT)
        .sort((a, b) => b.n - a.n || b.last - a.last),
    [data, byId],
  );
  if (!weak.length && !often.length) return null;
  return (
    <section className="watch-panel" aria-label="Từ cần chú ý">
      {weak.length > 0 && (
        <div className="realm-card watch-block">
          <header>
            <h2>
              <AlertTriangle size={20} className="watch-warn" /> Chưa thuộc · {weak.length}
            </h2>
            <button className="rp-row-go" onClick={() => start("flash", weak.map((x) => x.w))}>
              <Target size={14} /> Ôn
            </button>
            <button className="rp-row-go" onClick={clearAllWeak} title="Xóa hết cảnh báo" aria-label="Xóa hết cảnh báo"><X size={14} /></button>
          </header>
          <ul>
            {weak.slice(0, 40).map(({ w, n, ctx }) => (
              <li key={w.id} className="realm-sub">
                <button className="watch-word" onClick={() => onOpen(w)}>
                  <b>{w.w}</b>
                  <small>{w.vi}</small>
                  {n > 1 && <em>×{n}</em>}
                </button>
                {ctx && <p>{ctx}</p>}
                <button
                  className="watch-x"
                  title="Đã thuộc — bỏ cảnh báo"
                  aria-label={`Bỏ cảnh báo ${w.w}`}
                  onClick={() => clearWeak(w.id)}
                >
                  <Check size={14} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {often.length > 0 && (
        <div className="realm-card watch-block">
          <header>
            <h2>
              <Search size={20} /> Hay tra · {often.length}
            </h2>
            <button className="rp-row-go" onClick={() => start("flash", often.map((x) => x.w))}>
              <Target size={14} /> Ôn
            </button>
          </header>
          <ul>
            {often.slice(0, 40).map(({ w, n }) => (
              <li key={w.id} className="realm-sub">
                <button className="watch-word" onClick={() => onOpen(w)}>
                  <b>{w.w}</b>
                  <small>{w.vi}</small>
                  <em>×{n}</em>
                </button>
                <button
                  className="watch-x"
                  title="Bỏ khỏi danh sách"
                  aria-label={`Bỏ ${w.w} khỏi danh sách hay tra`}
                  onClick={() => clearLookup(w.id)}
                >
                  <X size={14} />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
