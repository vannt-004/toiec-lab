import React, { useMemo, useState } from "react";
import { Search, Target } from "lucide-react";
import { LEVELS, nextLevel } from "./exposure.js";
import { useMastery } from "./use-mastery.js";
import { Title } from "./shared.jsx";
import { WordDetail } from "./Vocabulary.jsx";
import { WatchPanel } from "./WatchPanel.jsx";
import { vocabTests } from "./SourceSwitcher.jsx";
import { names } from "./test-label.js";

const PAGE = 120;
const SORTS = {
  score: ["Rank cao → thấp", (a, b) => b.m.score - a.m.score],
  exposure: ["Gặp nhiều trong đề", (a, b) => b.m.q - a.m.q || b.m.score - a.m.score],
  freq: [`Có trong nhiều ${names.one}`, (a, b) => b.w.tests.length - a.w.tests.length],
  alpha: ["A → Z", (a, b) => a.w.w.localeCompare(b.w.w)],
};
const rankIndex = (key) => LEVELS.findIndex((l) => l.key === key);

function Gems({ rank }) {
  return (
    <span className="tcg-gems" aria-hidden="true">
      {[1, 2, 3, 4].map((n) => (
        <i key={n} className={n <= rank ? "on" : ""} />
      ))}
    </span>
  );
}

function Card({ w, m, onOpen }) {
  const rank = rankIndex(m.level.key);
  const next = nextLevel(m.score);
  return (
    <div className={`tcg-slot lv-${m.level.key}`}>
      <article
        className="tcg"
        tabIndex={0}
        role="button"
        title={next ? `Còn ${next.min - m.score} điểm để lên ${next.label}` : "Rank cao nhất"}
        aria-label={`${w.w}, rank ${m.level.label}, ${m.score} điểm`}
        onClick={() => onOpen(w)}
        onKeyDown={(e) => e.key === "Enter" && onOpen(w)}
      >
        <div className="tcg-face">
          <div className="tcg-top">
            <Gems rank={rank} />
            <b>{rank ? m.score : ""}</b>
          </div>
          <strong className="tcg-word" style={{ fontSize: w.w.length > 12 ? 11.5 : w.w.length > 9 ? 13 : undefined }}>{w.w}</strong>
          <span className="tcg-pos">{w.pos || "từ"}</span>
          <span className="tcg-vi">{rank ? w.vi : "Gặp trong đề để mở"}</span>
          <div className="tcg-foot">
            <span className="tcg-bar"><i style={{ width: `${m.score}%` }} /></span>
            {m.q > 0 && <small>×{m.q}</small>}
          </div>
        </div>
      </article>
    </div>
  );
}

export function GridSkeleton({ n = 24 }) {
  return (
    <div className="tcg-grid is-skeleton" aria-busy="true" aria-label="Đang tải thẻ">
      {Array.from({ length: n }, (_, i) => (
        <div className="tcg-ghost" key={i} style={{ "--i": i }} />
      ))}
    </div>
  );
}

export function Mastery({ words, state, update, start }) {
  const meta = useMastery(words, state);
  const [level, L] = useState("all"),
    [q, Q] = useState(""),
    [test, T] = useState(""),
    [sort, S] = useState("score"),
    [limit, Lim] = useState(PAGE),
    [selected, D] = useState(null);
  const all = useMemo(() => (meta.ready ? words.map((w) => ({ w, m: meta(w) })) : []), [words, meta]);
  const counts = useMemo(() => {
    const c = Object.fromEntries(LEVELS.map((l) => [l.key, 0]));
    all.forEach((x) => c[x.m.level.key]++);
    return c;
  }, [all]);
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all
      .filter(
        (x) =>
          (level === "all" || x.m.level.key === level) &&
          (!test || x.w.tests.includes(+test)) &&
          (!needle || (x.w.w + " " + x.w.vi).toLowerCase().includes(needle)),
      )
      .sort(SORTS[sort][1]);
  }, [all, level, q, test, sort]);
  const reset = (fn) => (v) => (fn(v), Lim(PAGE));
  const exam = Object.keys(state.ans || {}).length;
  const unlocked = all.length - counts.new;
  const pct = (n) => (all.length ? (n / all.length) * 100 : 0);
  return (
    <>
      <Title title="Bộ sưu tập">
        Gặp từ trong đề để mở khóa thẻ. Gặp càng nhiều, rank càng cao.
      </Title>
      <WatchPanel words={words} start={start} onOpen={D} />
      <div className="mt-bar">
        <label className="mt-search">
          <Search size={16} />
          <input
            aria-label="Tìm từ hoặc nghĩa"
            placeholder="Tìm từ hoặc nghĩa"
            value={q}
            onChange={(e) => reset(Q)(e.target.value)}
          />
        </label>
        <select aria-label="Nguồn đề" value={test} onChange={(e) => reset(T)(e.target.value)}>
          <option value="">{names.all(vocabTests.length)}</option>
          {vocabTests.map((t) => (
            <option key={t} value={t}>{names.long(t)}</option>
          ))}
        </select>
        <select aria-label="Sắp xếp" value={sort} onChange={(e) => reset(S)(e.target.value)}>
          {Object.entries(SORTS).map(([k, [label]]) => (
            <option key={k} value={k}>{label}</option>
          ))}
        </select>
        <button
          className="primary"
          disabled={!list.length}
          onClick={() => start("flash", list.slice(0, 20).map((x) => x.w))}
        >
          <Target size={16} /> Ôn 20 thẻ đang xem
        </button>
      </div>
      <section className="binder" aria-label="Bộ sưu tập">
        <div className="binder-head">
          <div className="binder-count">
            <strong>{meta.ready ? unlocked.toLocaleString("vi-VN") : "…"}</strong>
            <span>/ {words.length.toLocaleString("vi-VN")} thẻ đã mở · {exam} câu đã làm</span>
          </div>
          <div className="rank-strip" aria-hidden="true">
            {LEVELS.map((l) => (
              <i key={l.key} className={`lv-${l.key}`} style={{ flexGrow: counts[l.key] || 0 }} />
            ))}
          </div>
          <div className="rank-chips" role="group" aria-label="Lọc theo rank">
            <button className={level === "all" ? "on" : ""} aria-pressed={level === "all"} onClick={() => reset(L)("all")}>
              Tất cả
            </button>
            {LEVELS.map((l) => (
              <button
                key={l.key}
                className={`lv-${l.key} ${level === l.key ? "on" : ""}`}
                aria-pressed={level === l.key}
                onClick={() => reset(L)(l.key)}
                title={l.hint}
              >
                <i /> {l.label} <b>{meta.ready ? counts[l.key].toLocaleString("vi-VN") : "–"}</b>
              </button>
            ))}
          </div>
        </div>
        {!meta.ready ? (
          <GridSkeleton />
        ) : (
          <>
            {!exam && (
              <p className="binder-hint">
                Chưa có thẻ nào được mở. Làm vài câu ở <a href="#/practice">Luyện đề</a> để bắt đầu sưu tập.
              </p>
            )}
            <div className="tcg-grid" key={`${level}-${test}-${sort}`}>
              {list.slice(0, limit).map(({ w, m }, i) => (
                <Card key={w.id} w={w} m={m} onOpen={D} />
              ))}
            </div>
            {!list.length && <p className="binder-hint">Chưa có thẻ nào ở rank này.</p>}
            {list.length > limit && (
              <button className="mastery-more" onClick={() => Lim(limit + PAGE)}>
                Mở thêm {Math.min(PAGE, list.length - limit)} thẻ · {limit}/{list.length}
              </button>
            )}
          </>
        )}
      </section>
      {selected && <WordDetail word={selected} state={state} update={update} close={() => D(null)} />}
    </>
  );
}
