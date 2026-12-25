import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AudioLines, Mic, Play, X, Check, Shuffle, Loader2 } from "lucide-react";
import { readPref, savePref, voicesFor, randomPool, onVoices, sayWord, speakTTS, quality, accentOf } from "./voice.js";

const short = (n) =>
  n
    .replace(/^(Microsoft|Google|Apple)\s+/i, "")
    .replace(/\s*Online\s*\(Natural\)/i, "")
    .replace(/\s*-\s*English.*$/i, "")
    .replace(/\s*\((United States|United Kingdom|Enhanced|Premium)\)/gi, "")
    .trim();
const SAMPLE = "The quarterly report is due on Friday.";

// Nội dung cài đặt giọng đọc — dùng trong màn Cài đặt và trong hộp thoại cũ.
export function VoicePanel() {
  const [p, setP] = useState(readPref);
  const [, tick] = useState(0);
  useEffect(() => onVoices(() => tick((n) => n + 1)), []);
  const set = (patch) => {
    const n = { ...p, ...patch };
    setP(n);
    savePref(n);
    return n;
  };
  const list = voicesFor(p.accent).slice(0, 8);
  const slot = p.accent === "en-GB" ? "gb" : "us";
  const chosen = p.random ? null : list.find((v) => v.voiceURI === p[slot]) || list[0];
  const pool = randomPool();
  const accents = [...new Set(pool.map((v) => accentOf(v.lang)))];
  const hasNeural = list.some((v) => quality(v) === "Neural");
  return (
    <div className="vs-sheet vs-panel">
      <div className={"seg" + (p.random ? " is-dim" : "")} role="tablist">
        {[
          ["en-US", "Anh-Mỹ"],
          ["en-GB", "Anh-Anh"],
        ].map(([k, l]) => (
          <button
            key={k}
            className={p.accent === k && !p.random ? "on" : ""}
            aria-selected={p.accent === k}
            onClick={() => set({ accent: k, random: false })}
          >
            {l}
          </button>
        ))}
      </div>
      <label className="snd-row" title="Từ đơn: phát bản ghi âm người thật từ từ điển mở (cần mạng). Cụm từ và câu dùng giọng máy.">
        <span className="snd-row-t">
          <b>Ưu tiên ghi âm người thật</b>
        </span>
        <input type="checkbox" role="switch" className="snd-switch" checked={p.human} onChange={(e) => set({ human: e.target.checked })} />
      </label>
      <ul className="realm-sub vs-list" role="radiogroup" aria-label="Giọng máy">
        <li>
          <button
            role="radio"
            aria-checked={p.random}
            className={"vs-rand" + (p.random ? " on" : "")}
            disabled={pool.length < 2}
            onClick={() => {
              set({ random: true });
              setTimeout(() => speakTTS(SAMPLE), 30);
            }}
          >
            <span className="vs-dot">{p.random ? <Check size={13} /> : <Shuffle size={12} />}</span>
            <b>Ngẫu nhiên</b>
            <em className="vs-tag mix">
              {pool.length} giọng · {accents.join("/")}
            </em>
          </button>
        </li>
        {list.map((v, i) => {
          const on = chosen?.voiceURI === v.voiceURI;
          return (
            <li key={v.voiceURI}>
              <button
                role="radio"
                aria-checked={on}
                className={on ? "on" : ""}
                onClick={() => {
                  set({ [slot]: v.voiceURI, random: false });
                  setTimeout(() => speakTTS(SAMPLE), 30);
                }}
              >
                <span className="vs-dot">{on && <Check size={13} />}</span>
                <b>{short(v.name)}</b>
                <em className={"vs-tag " + quality(v).toLowerCase()}>{quality(v)}</em>
                {i === 0 && <small title="Đề xuất">★</small>}
              </button>
            </li>
          );
        })}
        {!list.length && <li className="vs-none">—</li>}
      </ul>
      {!hasNeural && list.length > 0 && <p className="vs-hint">Mở bằng Microsoft Edge để có giọng Neural tự nhiên hơn.</p>}
      <div className="vs-rate">
        <span>Tốc độ</span>
        <div className="seg">
          {[0.75, 0.9, 1].map((r) => (
            <button key={r} className={p.rate === r ? "on" : ""} onClick={() => set({ rate: r })}>
              {r}×
            </button>
          ))}
        </div>
      </div>
      <div className="vs-try">
        {["schedule", "itinerary", "reimbursement"].map((w) => (
          <button key={w} onClick={() => sayWord(w)}>
            <Play size={13} /> {w}
          </button>
        ))}
      </div>
    </div>
  );
}

function Sheet({ onClose }) {
  const ref = useRef(null);
  useEffect(() => ref.current?.showModal(), []);
  return (
    <dialog
      ref={ref}
      className="vs-sheet"
      onCancel={(e) => (e.preventDefault(), onClose())}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <header>
        <AudioLines size={20} />
        <h3>Giọng đọc</h3>
        <button className="vs-x" onClick={onClose} aria-label="Đóng">
          <X size={16} />
        </button>
      </header>
      <VoicePanel />
    </dialog>
  );
}

// Thanh trạng thái nổi: đang tải → đang đọc (giọng nào) → ẩn.
export function VoiceStatus() {
  const [s, S] = useState({ state: "idle" });
  const [show, setShow] = useState(false);
  useEffect(() => {
    let t1, t2;
    const h = (e) => {
      const d = e.detail;
      clearTimeout(t1);
      clearTimeout(t2);
      if (d.state === "loading") {
        S((o) => ({ ...d }));
        // Chỉ hiện "đang tải" nếu chờ quá 180ms, tránh nháy khi phát ngay.
        t1 = setTimeout(() => setShow(true), 180);
      } else if (d.state === "playing") {
        S(d);
        setShow(true);
      } else {
        S((o) => ({ ...o, state: "done" }));
        t2 = setTimeout(() => setShow(false), 500);
      }
    };
    addEventListener("ets-say", h);
    return () => (removeEventListener("ets-say", h), clearTimeout(t1), clearTimeout(t2));
  }, []);
  const word = String(s.word || "");
  return createPortal(
    <div className={`realm-pop vs-status ${show ? "show" : ""} is-${s.state}`} role="status" aria-live="polite">
      {s.state === "loading" ? (
        <Loader2 size={15} className="vs-spin" />
      ) : (
        <span className="vs-bars" aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
      )}
      <b lang="en">{word.length > 32 ? word.slice(0, 30) + "…" : word}</b>
      {s.state === "loading" ? (
        <small>Đang tải…</small>
      ) : (
        s.voice && (
          <small>
            {s.source === "human" ? <Mic size={12} /> : null}
            {s.voice}
            {s.accent ? ` · ${s.accent}` : ""}
          </small>
        )
      )}
    </div>,
    document.body,
  );
}

export function VoiceButton({ className = "icon-btn" }) {
  const [open, O] = useState(false);
  const [state, setState] = useState("idle");
  useEffect(() => {
    const h = (e) => setState(e.detail.state);
    addEventListener("ets-say", h);
    return () => removeEventListener("ets-say", h);
  }, []);
  return (
    <>
      <button
        type="button"
        className={`${className} vs-btn is-${state}`}
        aria-label="Giọng đọc"
        title="Giọng đọc"
        onClick={() => O(true)}
      >
        {state === "loading" ? <Loader2 size={17} className="vs-spin" /> : <AudioLines size={17} />}
      </button>
      <VoiceStatus />
      {open && createPortal(<Sheet onClose={() => O(false)} />, document.body)}
    </>
  );
}
