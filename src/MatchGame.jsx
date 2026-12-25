// Mini game "Ghép đôi": ghép từ tiếng Anh với nghĩa tiếng Việt, 3 vòng × 6 cặp.
// Ưu tiên từ đến hạn ôn → từ bị cảnh báo → từ đang học → từ mới.
// Ghép đúng ngay lần đầu một từ đến hạn = tính một lượt ôn; ghép sai = từ vào danh sách cảnh báo (Cần ôn).
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Puzzle, Clock, Zap, Trophy, RotateCcw, Layers, Check, X } from "lucide-react";
import { isDue, status } from "./model.js";
import { readWatch } from "./watch.js";
import { play, celebrate } from "./sound.js";

const PAIRS = 6;
const ROUNDS = 3;
const BEST_KEY = (window.ETS_PROGRESS_KEY || "ets-reading-2026-v1") + ":match-best";

export const shortVi = (vi) => {
  const s = String(vi || "").split(/[;/]|,\s|\s-\s|\(/)[0].trim();
  return s.length > 38 ? s.slice(0, 36) + "…" : s;
};
const shuffle = (a) => {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    const j = (Math.random() * (i + 1)) | 0;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Chọn bộ từ cho một ván: nghĩa ngắn không trùng nhau để không có hai đáp án giống hệt.
export function pickMatchWords(pool, state, n = PAIRS * ROUNDS) {
  const weak = readWatch().weak || {};
  const tiers = [[], [], [], []];
  for (const w of pool) {
    if (!w.vi || !w.w) continue;
    const t = isDue(w, state) ? 0 : weak[w.id] ? 1 : status(state.srs?.[w.id]) === "review" ? 2 : 3;
    tiers[t].push(w);
  }
  const out = [],
    seen = new Set();
  for (const tier of tiers)
    for (const w of shuffle(tier)) {
      if (out.length >= n) break;
      const k = shortVi(w.vi).toLowerCase();
      if (!k || seen.has(k)) continue;
      seen.add(k);
      out.push(w);
    }
  return shuffle(out);
}

export function MatchGame({ words, state, record, flag, onReplay, onReview }) {
  const rounds = useMemo(() => {
    const r = [];
    for (let i = 0; i < words.length; i += PAIRS) r.push(words.slice(i, i + PAIRS));
    return r.filter((x) => x.length >= 2).slice(0, ROUNDS);
  }, [words]);
  const [round, setRound] = useState(0);
  const cur = rounds[round] || [];
  const left = useMemo(() => shuffle(cur), [round, rounds]);
  const right = useMemo(() => shuffle(cur), [round, rounds]);
  const [sel, setSel] = useState(null); // { side: "en"|"vi", id }
  const [done, setDone] = useState(() => new Set());
  const [bad, setBad] = useState(null); // [enId, viId] đang rung
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [secs, setSecs] = useState(0);
  const [finished, setFinished] = useState(false);
  const mistakes = useRef(new Map());
  const [best] = useState(() => +localStorage.getItem(BEST_KEY) || 0);
  const [final, setFinal] = useState(null);

  useEffect(() => {
    if (finished) return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [finished]);

  const total = rounds.reduce((s, r) => s + r.length, 0);
  const finish = (sc) => {
    const bonus = Math.max(0, total * 6 - secs) * 5;
    const f = sc + bonus;
    setFinal({ score: f, bonus });
    setFinished(true);
    const missed = words.filter((w) => mistakes.current.has(w.id));
    if (missed.length) flag(missed);
    if (f > best) localStorage.setItem(BEST_KEY, String(f));
    celebrate(total ? 1 - missed.length / total : 1);
  };

  const attempt = (en, vi) => {
    if (en === vi) {
      const w = cur.find((x) => x.id === en);
      const nextCombo = combo + 1;
      const gained = 100 + Math.min(nextCombo - 1, 5) * 20;
      setCombo(nextCombo);
      setScore((s) => s + gained);
      const nd = new Set(done).add(en);
      setDone(nd);
      setSel(null);
      play("correct");
      if (!mistakes.current.has(en) && isDue(w, state)) record(w, 1, "review");
      if (nd.size === cur.length)
        setTimeout(() => {
          if (round + 1 < rounds.length) {
            setRound(round + 1);
            setDone(new Set());
            play("nav");
          } else finish(score + gained);
        }, 450);
    } else {
      mistakes.current.set(en, (mistakes.current.get(en) || 0) + 1);
      setCombo(0);
      setBad([en, vi]);
      play("wrong");
      setTimeout(() => {
        setBad(null);
        setSel(null);
      }, 480);
    }
  };
  const pick = (side, id) => {
    if (bad || done.has(id)) return;
    if (!sel || sel.side === side) {
      setSel(sel?.side === side && sel.id === id ? null : { side, id });
      play("select");
      return;
    }
    side === "en" ? attempt(id, sel.id) : attempt(sel.id, id);
  };

  if (!rounds.length)
    return (
      <div className="ses-end realm-card">
        <Puzzle size={30} />
      </div>
    );

  if (finished && final) {
    const missed = words.filter((w) => mistakes.current.has(w.id));
    const acc = Math.round((total / (total + [...mistakes.current.values()].reduce((a, b) => a + b, 0))) * 100);
    return (
      <div className="ses-end realm-card">
        <span className="ses-cup">
          <Trophy size={32} />
        </span>
        <b className="mg-final">{final.score.toLocaleString("vi-VN")}</b>
        {final.score > best && best > 0 && <span className="mg-record">Kỷ lục mới</span>}
        <div className="mg-stats">
          <span title="Thời gian">
            <Clock size={15} /> {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
          </span>
          <span title="Độ chính xác">
            <Check size={15} /> {acc}%
          </span>
          <span title="Thưởng tốc độ">
            <Zap size={15} /> +{final.bonus}
          </span>
          <span title="Kỷ lục">
            <Trophy size={15} /> {Math.max(best, final.score).toLocaleString("vi-VN")}
          </span>
        </div>
        {missed.length > 0 && (
          <div className="mg-missed">
            {missed.map((w) => (
              <span key={w.id}>
                <X size={12} /> <b>{w.w}</b> {shortVi(w.vi)}
              </span>
            ))}
          </div>
        )}
        <div className="mg-actions">
          <button className="btn" onClick={onReplay}>
            <RotateCcw size={16} /> Chơi lại
          </button>
          {missed.length > 0 && (
            <button className="btn ghost" onClick={() => onReview(missed)} title="Ôn các từ ghép sai bằng thẻ ghi nhớ">
              <Layers size={16} /> {missed.length}
            </button>
          )}
        </div>
      </div>
    );
  }

  const tile = (side, w) => {
    const id = w.id;
    const cls =
      "realm-sub mg-tile" +
      (done.has(id) ? " is-ok" : "") +
      (bad && bad[side === "en" ? 0 : 1] === id ? " is-no" : sel?.side === side && sel.id === id ? " on" : "");
    return (
      <button key={side + id} className={cls} disabled={done.has(id)} onClick={() => pick(side, id)} data-silent lang={side === "en" ? "en" : "vi"}>
        {side === "en" ? w.w : shortVi(w.vi)}
      </button>
    );
  };

  return (
    <div className="ses">
      <div className="ses-bar">
        <span className="mg-title">
          <Puzzle size={18} /> Ghép đôi
        </span>
        <span className="mg-rounds" aria-label={`Vòng ${round + 1}/${rounds.length}`}>
          {rounds.map((_, i) => (
            <i key={i} className={i < round ? "ok" : i === round ? "cur" : ""} />
          ))}
        </span>
        <span className="mg-spacer" />
        {combo > 1 && (
          <span className="mg-combo" key={combo}>
            <Zap size={14} /> ×{combo}
          </span>
        )}
        <span className="mg-pill" title="Điểm">
          <Trophy size={14} /> {score}
        </span>
        <span className="mg-pill" title="Thời gian">
          <Clock size={14} /> {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
        </span>
      </div>
      <div className="realm-card is-plain mg-board" key={round}>
        <div className="mg-col">{left.map((w) => tile("en", w))}</div>
        <div className="mg-col">{right.map((w) => tile("vi", w))}</div>
      </div>
    </div>
  );
}
