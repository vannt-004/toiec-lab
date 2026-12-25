// Minigame ôn tập cho Ngữ pháp · Cấu trúc · Cụm từ · Mẫu câu.
// - QuizGame "Thử thách": trắc nghiệm có 3 tim, combo cộng điểm, giải thích sau mỗi câu.
// - PairGame "Ghép nghĩa": ghép tiếng Anh ↔ tiếng Việt theo vòng 5 cặp, tính giờ.
// - OrderGame "Xếp câu": bấm các mảnh để dựng lại câu.
// Kết quả mỗi câu ghi vào nhật ký học (mục Ngữ pháp); điểm cao nhất mỗi nhóm lưu để hiện trên thanh nhóm.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Heart, Zap, X, Check, RotateCcw, ArrowRight, Trophy, Clock, Lightbulb, Undo2, Star } from "lucide-react";
import { play, celebrate } from "./sound.js";
import { result as logResult } from "./study-log.js";
import { shuffle, tokensOf } from "./grammar-data.js";

const BEST_KEY = "ets-grammar-games-v1";
export function readBest() {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY) || "{}") || {};
  } catch {
    return {};
  }
}
function saveBest(key, game, pct, score) {
  const all = readBest();
  const g = (all[key] ||= {});
  const prev = g[game] || {};
  const isBest = !prev.score || score > prev.score;
  g[game] = { pct: Math.max(prev.pct || 0, pct), score: Math.max(prev.score || 0, score), plays: (prev.plays || 0) + 1, at: Date.now() };
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(all));
  } catch {}
  dispatchEvent(new CustomEvent("ets-grammar-games"));
  return isBest && (prev.plays || 0) > 0;
}
// % tốt nhất của một nhóm (lấy game tốt nhất) để vẽ thanh tiến độ trên thanh nhóm
export const groupBest = (best, key) => Math.max(0, ...Object.values(best[key] || {}).map((x) => x.pct || 0));

function Head({ title, i, n, onExit, children }) {
  return (
    <div className="gg-head">
      <button type="button" className="gg-exit" onClick={onExit} aria-label="Thoát minigame" title="Thoát">
        <X size={18} />
      </button>
      <div className="gg-title">
        <b>{title}</b>
        <span className="gg-progress" aria-label={`Câu ${Math.min(i + 1, n)} trên ${n}`}>
          <i style={{ width: `${(i / n) * 100}%` }} />
        </span>
      </div>
      <div className="gg-stats">{children}</div>
    </div>
  );
}

function Result({ title, score, ok, total, isBest, misses, onReplay, onExit, renderMiss }) {
  const pct = total ? Math.round((ok / total) * 100) : 0;
  const stars = pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0;
  return (
    <div className="gg-result" role="status">
      <div className="gg-stars" aria-label={`${stars} trên 3 sao`}>
        {[1, 2, 3].map((s) => (
          <Star key={s} size={s === 2 ? 46 : 36} className={s <= stars ? "on" : ""} fill="currentColor" style={{ "--d": `${s * 0.15}s` }} />
        ))}
      </div>
      <h3>{pct >= 90 ? "Xuất sắc!" : pct >= 70 ? "Làm tốt lắm!" : pct >= 40 ? "Cố thêm chút nữa!" : "Ôn lại rồi thử tiếp nhé"}</h3>
      <p className="gg-sub">{title}</p>
      <div className="gg-score">
        <div className="realm-sub">
          <span>Điểm</span>
          <b>{score.toLocaleString("vi-VN")}</b>
          {isBest && <em><Trophy size={13} /> Kỷ lục mới</em>}
        </div>
        <div className="realm-sub">
          <span>Đúng</span>
          <b>
            {ok}/{total}
          </b>
          <em className="muted">{pct}%</em>
        </div>
      </div>
      {misses.length > 0 && (
        <div className="gg-misses">
          <h4>Cần xem lại ({misses.length})</h4>
          <ul>{misses.map((m, i) => <li key={i} className="realm-sub is-no">{renderMiss(m)}</li>)}</ul>
        </div>
      )}
      <div className="gg-actions">
        <button type="button" className="gg-btn ghost" onClick={onExit}>
          Về bài
        </button>
        <button type="button" className="gg-btn" onClick={onReplay} autoFocus>
          <RotateCcw size={16} /> Chơi lại
        </button>
      </div>
    </div>
  );
}

// ---------------- Thử thách (trắc nghiệm) ----------------
// items: [{ id, stem, options, answer, explain, src }]; stem dùng ____ làm chỗ trống.
const Stem = ({ text, fill, ok }) => {
  const parts = String(text || "").split(/_{3,}/);
  if (parts.length < 2) return <p className="gg-stem">{text}</p>;
  return (
    <p className="gg-stem" lang="en">
      {parts.map((p, i) => (
        <React.Fragment key={i}>
          {p}
          {i < parts.length - 1 && <span className={"gg-blank" + (fill ? (ok ? " ok" : " no") : "")}>{fill || "\u00a0"}</span>}
        </React.Fragment>
      ))}
    </p>
  );
};

export function QuizGame({ title, items, label, storeKey, onExit, onReplay, prompt }) {
  const [i, setI] = useState(0),
    [picked, setPicked] = useState(null),
    [lives, setLives] = useState(3),
    [combo, setCombo] = useState(0),
    [score, setScore] = useState(0),
    [log, setLog] = useState([]),
    [end, setEnd] = useState(null),
    [pop, setPop] = useState(null);
  const q = items[i];
  const answered = picked != null;
  const over = answered && (lives === 0 || i + 1 >= items.length);
  const choose = (k) => {
    if (answered || !q) return;
    const ok = k === q.answer;
    setPicked(k);
    setLog((l) => [...l, { q, k, ok }]);
    logResult("grammar", ok, label);
    if (ok) {
      const gain = 100 + Math.min(combo, 5) * 20;
      setScore((s) => s + gain);
      setCombo((c) => c + 1);
      setPop({ key: Date.now(), text: `+${gain}` });
      play("correct");
    } else {
      setLives((h) => h - 1);
      setCombo(0);
      play("wrong");
    }
  };
  const next = () => {
    if (!answered) return;
    if (over) {
      const ok = log.filter((x) => x.ok).length;
      const total = log.length;
      const isBest = saveBest(storeKey, "quiz", total ? Math.round((ok / items.length) * 100) : 0, score);
      celebrate(items.length ? ok / items.length : 0);
      setEnd({ ok, total: items.length, isBest });
      return;
    }
    setI(i + 1);
    setPicked(null);
    play("nav");
  };
  useEffect(() => {
    const onKey = (e) => {
      if (end || e.target.closest?.("input,textarea,select")) return;
      const k = "1234".indexOf(e.key) >= 0 ? "1234".indexOf(e.key) : "abcd".indexOf(e.key.toLowerCase());
      if (!answered && k >= 0 && k < (q?.options.length || 0)) choose(k);
      else if (answered && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        next();
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  });
  if (end)
    return (
      <Result
        title={title}
        score={score}
        ok={end.ok}
        total={end.total}
        isBest={end.isBest}
        misses={log.filter((x) => !x.ok)}
        onReplay={onReplay}
        onExit={onExit}
        renderMiss={(m) => (
          <>
            <Stem text={m.q.stem} fill={m.q.options[m.q.answer]} ok />
            {m.q.explain && <small>{m.q.explain}</small>}
          </>
        )}
      />
    );
  if (!q) return null;
  return (
    <div className="gg gg-quiz">
      <Head title={title} i={i + (answered ? 1 : 0)} n={items.length} onExit={onExit}>
        <span className="gg-lives" aria-label={`Còn ${lives} tim`}>
          {[0, 1, 2].map((h) => (
            <Heart key={h} size={17} className={h < lives ? "on" : ""} fill="currentColor" />
          ))}
        </span>
        <span className={"gg-combo" + (combo >= 2 ? " hot" : "")} title="Combo">
          <Zap size={15} fill="currentColor" /> x{combo}
        </span>
        <b className="gg-pts">
          {score}
          {pop && (
            <i key={pop.key} className="gg-pop">
              {pop.text}
            </i>
          )}
        </b>
      </Head>
      <div className="gg-card" key={q.id}>
        {prompt && <span className="gg-prompt">{prompt}</span>}
        {q.src && <span className="gg-src">{q.src}</span>}
        <Stem text={q.stem} fill={answered ? q.options[q.answer] : null} ok={picked === q.answer} />
        <div className="gg-opts">
          {q.options.map((o, k) => (
            <button
              key={k}
              type="button"
              className={"realm-sub gg-opt" + (answered ? (k === q.answer ? " is-ok" : k === picked ? " is-no" : " dim") : "")}
              onClick={() => choose(k)}
              disabled={answered}
            >
              <kbd>{"ABCD"[k]}</kbd>
              <span lang="en">{o}</span>
              {answered && k === q.answer && <Check size={17} />}
              {answered && k === picked && k !== q.answer && <X size={17} />}
            </button>
          ))}
        </div>
        {answered && (
          <div className={"realm-sub gg-feedback " + (picked === q.answer ? "is-ok" : "is-no")}>
            <b>{picked === q.answer ? (combo >= 3 ? `Chuẩn! Combo x${combo} 🔥` : "Chính xác!") : lives === 0 ? "Hết tim rồi!" : "Chưa đúng"}</b>
            {q.explain && <p>{q.explain}</p>}
            <button type="button" className="gg-btn" onClick={next} autoFocus>
              {over ? "Xem kết quả" : "Câu tiếp"} <ArrowRight size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// ---------------- Ghép nghĩa ----------------
// pairs: [{ id, en, vi }]; chơi theo vòng 5 cặp.
const PER = 5;
export function PairGame({ title, pairs, label, storeKey, onExit, onReplay }) {
  const rounds = useMemo(() => {
    const r = [];
    for (let k = 0; k < pairs.length; k += PER) r.push(pairs.slice(k, k + PER));
    return r.filter((x) => x.length >= 2);
  }, [pairs]);
  const [round, setRound] = useState(0),
    [sel, setSel] = useState(null),
    [done, setDone] = useState(() => new Set()),
    [bad, setBad] = useState(null),
    [combo, setCombo] = useState(0),
    [score, setScore] = useState(0),
    [secs, setSecs] = useState(0),
    [end, setEnd] = useState(null);
  const miss = useRef(new Set());
  const cur = rounds[round] || [];
  const left = useMemo(() => shuffle(cur), [cur]);
  const right = useMemo(() => shuffle(cur), [cur]);
  const total = rounds.reduce((s, r) => s + r.length, 0);
  useEffect(() => {
    if (end) return;
    const t = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [end]);
  const attempt = (en, vi) => {
    if (en === vi) {
      const gain = 100 + Math.min(combo, 5) * 20;
      const nd = new Set(done).add(en);
      setDone(nd);
      setSel(null);
      setCombo((c) => c + 1);
      setScore((s) => s + gain);
      play("correct");
      if (!miss.current.has(en)) logResult("grammar", true, label);
      if (nd.size === cur.length)
        setTimeout(() => {
          if (round + 1 < rounds.length) {
            setRound(round + 1);
            setDone(new Set());
            play("nav");
          } else {
            const final = score + gain + Math.max(0, total * 8 - secs) * 5;
            const ok = total - miss.current.size;
            setScore(final);
            const isBest = saveBest(storeKey, "pair", Math.round((ok / total) * 100), final);
            celebrate(ok / total);
            setEnd({ ok, isBest });
          }
        }, 420);
    } else {
      if (!miss.current.has(en)) logResult("grammar", false, label);
      miss.current.add(en);
      setCombo(0);
      setBad([en, vi]);
      play("wrong");
      setTimeout(() => {
        setBad(null);
        setSel(null);
      }, 460);
    }
  };
  const pick = (side, id) => {
    if (bad || done.has(id)) return;
    if (!sel || sel.side === side) return setSel({ side, id }), play("select");
    side === "en" ? attempt(id, sel.id) : attempt(sel.id, id);
  };
  if (end)
    return (
      <Result
        title={title}
        score={score}
        ok={end.ok}
        total={total}
        isBest={end.isBest}
        misses={pairs.filter((p) => miss.current.has(p.id))}
        onReplay={onReplay}
        onExit={onExit}
        renderMiss={(p) => (
          <>
            <b lang="en">{p.en}</b> <span>{p.vi}</span>
          </>
        )}
      />
    );
  const cell = (side, p) => {
    const id = p.id;
    const st = done.has(id) ? " is-ok" : bad && bad[side === "en" ? 0 : 1] === id ? " is-no" : sel?.side === side && sel.id === id ? " on" : "";
    return (
      <button key={side + id} type="button" className={"realm-sub gg-pair " + side + st} onClick={() => pick(side, id)} disabled={done.has(id)} lang={side === "en" ? "en" : undefined}>
        {side === "en" ? p.en : p.vi}
      </button>
    );
  };
  return (
    <div className="gg gg-pairs">
      <Head title={title} i={round * PER + done.size} n={total} onExit={onExit}>
        <span className="gg-time">
          <Clock size={15} /> {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, "0")}
        </span>
        <span className={"gg-combo" + (combo >= 2 ? " hot" : "")}>
          <Zap size={15} fill="currentColor" /> x{combo}
        </span>
        <b className="gg-pts">{score}</b>
      </Head>
      <p className="gg-hint">
        Vòng {round + 1}/{rounds.length} · bấm một ô bên trái rồi ô nghĩa tương ứng bên phải
      </p>
      <div className="gg-board" key={round}>
        <div>{left.map((p) => cell("en", p))}</div>
        <div>{right.map((p) => cell("vi", p))}</div>
      </div>
    </div>
  );
}

// ---------------- Xếp câu ----------------
// items: [{ id, text, vi }]
export function OrderGame({ title, items, label, storeKey, onExit, onReplay }) {
  const [i, setI] = useState(0),
    [placed, setPlacedState] = useState([]),
    [state, setState] = useState(null), // null | "ok" | "no" | "shown"
    [score, setScore] = useState(0),
    [okN, setOkN] = useState(0),
    [misses, setMisses] = useState([]),
    [tried, setTried] = useState(false),
    [end, setEnd] = useState(null);
  // Giữ bản mới nhất ngoài render: hai lần chạm trước khi React vẽ lại vẫn được tính đủ.
  const placedRef = useRef([]);
  const setPlaced = (arr) => {
    placedRef.current = arr;
    setPlacedState(arr);
  };
  const it = items[i];
  const target = useMemo(() => (it ? tokensOf(it.text) : []), [it]);
  const pool = useMemo(() => {
    if (!it) return [];
    let p = target.map((w, k) => ({ w, k }));
    for (let n = 0; n < 5; n++) {
      p = shuffle(p);
      if (p.some((x, j) => x.k !== j)) break;
    }
    return p;
  }, [it, target]);
  const finish = (finalScore, finalOk, finalMisses) => {
    const isBest = saveBest(storeKey, "order", Math.round((finalOk / items.length) * 100), finalScore);
    celebrate(finalOk / items.length);
    setEnd({ isBest, misses: finalMisses });
  };
  const advance = (s, o, m) => {
    if (i + 1 >= items.length) return finish(s, o, m);
    setI(i + 1);
    setPlaced([]);
    setState(null);
    setTried(false);
  };
  const check = (arr) => {
    const ok = arr.map((x) => x.w).join(" ") === target.join(" ");
    if (ok) {
      const gain = tried ? 50 : 100 + Math.min(okN, 5) * 10;
      const s = score + gain,
        o = okN + 1;
      setScore(s);
      setOkN(o);
      setState("ok");
      play("correct");
      if (!tried) logResult("grammar", true, label);
      setTimeout(() => advance(s, o, misses), 900);
    } else {
      if (!tried) logResult("grammar", false, label);
      setTried(true);
      setState("no");
      play("wrong");
    }
  };
  const put = (x) => {
    if (state === "ok" || state === "shown" || placedRef.current.includes(x)) return;
    const arr = [...placedRef.current, x];
    setPlaced(arr);
    setState(null);
    play("tap");
    if (arr.length === target.length) check(arr);
  };
  const back = (x) => {
    if (state === "ok" || state === "shown") return;
    setPlaced(placedRef.current.filter((p) => p !== x));
    setState(null);
  };
  const reveal = () => {
    setPlaced(target.map((w, k) => pool.find((p) => p.k === k)));
    setState("shown");
    const m = [...misses, it];
    setMisses(m);
  };
  if (end)
    return (
      <Result
        title={title}
        score={score}
        ok={okN}
        total={items.length}
        isBest={end.isBest}
        misses={end.misses}
        onReplay={onReplay}
        onExit={onExit}
        renderMiss={(m) => (
          <>
            <b lang="en">{m.text}</b>
            {m.vi && <small>{m.vi}</small>}
          </>
        )}
      />
    );
  if (!it) return null;
  const used = new Set(placed);
  return (
    <div className="gg gg-order">
      <Head title={title} i={i + (state === "ok" || state === "shown" ? 1 : 0)} n={items.length} onExit={onExit}>
        <span className="gg-combo">
          <Check size={15} /> {okN}
        </span>
        <b className="gg-pts">{score}</b>
      </Head>
      <div className="gg-card" key={it.id}>
        {it.vi && (
          <p className="gg-vi realm-sub is-warn">
            <Lightbulb size={15} /> {it.vi}
          </p>
        )}
        <div className={"realm-sub gg-line" + (state ? { ok: " is-ok", no: " is-no", shown: " on" }[state] : "")} aria-label="Câu bạn đang xếp" lang="en">
          {placed.length ? (
            placed.map((x, j) => (
              <button
                key={x.k}
                type="button"
                className={"realm-sub gg-tok" + (state === "no" && x.w !== target[j] ? " is-no" : "")}
                onClick={() => back(x)}
              >
                {x.w}
              </button>
            ))
          ) : (
            <span className="gg-ph">Bấm các mảnh bên dưới theo đúng thứ tự…</span>
          )}
        </div>
        <div className="gg-pool" lang="en">
          {pool.map((x) => (
            <button key={x.k} type="button" className="realm-sub gg-tok" disabled={used.has(x)} onClick={() => put(x)}>
              {x.w}
            </button>
          ))}
        </div>
        <div className="gg-row">
          {state === "shown" ? (
            <button type="button" className="gg-btn" onClick={() => advance(score, okN, misses)} autoFocus>
              {i + 1 >= items.length ? "Xem kết quả" : "Câu tiếp"} <ArrowRight size={16} />
            </button>
          ) : (
            <>
              <button type="button" className="gg-btn ghost" onClick={() => (setPlaced([]), setState(null))} disabled={!placed.length || state === "ok"}>
                <Undo2 size={15} /> Xếp lại
              </button>
              <button type="button" className="gg-btn ghost" onClick={reveal} disabled={state === "ok"}>
                Xem đáp án
              </button>
              {state === "no" && <span className="gg-no">Chưa đúng, các mảnh đỏ đang sai chỗ</span>}
              {state === "ok" && <span className="gg-yes">Chính xác!</span>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
