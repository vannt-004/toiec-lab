// Ngữ pháp · Cấu trúc · Cụm từ · Mẫu câu: bố cục hai cột thay cho lưới ô chủ đề phải bấm từng ô.
// Trái: danh sách nhóm gọn (số mục + tiến độ minigame). Phải: nội dung nhóm đang chọn hiện ngay,
// kèm các minigame ôn tập chơi tại chỗ. Điện thoại: danh sách nhóm thành hàng chip cuộn ngang.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Swords, Shuffle, Puzzle, Search, Eye, EyeOff, Volume2, Lightbulb, ArrowRight, ChevronDown } from "lucide-react";
import { grammarData, shuffle, fold, orderable, stripHtml } from "./grammar-data.js";
import { QuizGame, PairGame, OrderGame, readBest, groupBest } from "./GrammarGames.jsx";
import { shortVi } from "./MatchGame.jsx";
import { sayWord } from "./voice.js";
import "./grammar.css";

const PAGE = 40;
const META = {
  grammar: { title: "Ngữ pháp" },
  structures: { title: "Cấu trúc theo câu" },
  phrases: { title: "Cụm từ & collocation" },
  patterns: { title: "Mẫu câu email & thông báo" },
};
const GAME_INFO = {
  quiz: { icon: Swords, name: "Thử thách" },
  fill: { icon: Swords, name: "Điền cụm" },
  pair: { icon: Puzzle, name: "Ghép nghĩa" },
  order: { icon: Shuffle, name: "Xếp câu" },
};
const LABEL = { quiz: "Thử thách", fill: "Điền cụm", pair: "Ghép nghĩa", order: "Xếp câu" };

const speak = (t) => sayWord(stripHtml(t).replace(/\.{3}|…/g, " "));
const Spk = ({ text }) => (
  <button type="button" className="gx-spk" onClick={() => speak(text)} aria-label="Nghe phát âm" title="Nghe">
    <Volume2 size={15} />
  </button>
);
// "…" là phần tự điền, "+ N" là chỗ ghép ngữ pháp
function En({ text }) {
  const parts = String(text).split(/(\+\s*[^+]+?(?=\s*\+|$)|\.{3}|…|\[[^\]]+\])/g).filter(Boolean);
  return (
    <span lang="en">
      {parts.map((p, i) =>
        /^\+/.test(p) ? (
          <span key={i} className="gx-slot">{p.trim()}</span>
        ) : /^(\.{3}|…)$/.test(p) ? (
          <span key={i} className="gx-gap">…</span>
        ) : /^\[/.test(p) ? (
          <span key={i} className="gx-gap">{p.slice(1, -1)}</span>
        ) : (
          <React.Fragment key={i}>{p}</React.Fragment>
        ),
      )}
    </span>
  );
}
const markCore = (ex, core) => {
  const i = core && core.length > 2 ? ex.toLowerCase().indexOf(core.toLowerCase()) : -1;
  if (i < 0) return ex;
  return (
    <>
      {ex.slice(0, i)}
      <mark>{ex.slice(i, i + core.length)}</mark>
      {ex.slice(i + core.length)}
    </>
  );
};

// ---- dựng câu hỏi minigame cho một nhóm ----
function gamesFor(kind, g, data) {
  const out = {};
  if (kind === "grammar") {
    const qs = g.qs.filter((q) => q.part === 5 && q.q && q.ans >= 0);
    if (qs.length >= 3)
      out.quiz = () =>
        shuffle(qs).slice(0, 10).map((q) => ({ id: q.id, stem: q.q, options: q.opts, answer: q.ans, explain: q.exp, src: `Test ${q.test} · Câu ${q.n}` }));
    const topic = window.GRAMMAR?.find((x) => x.id === g.id)?.topic;
    const sents = [
      ...g.ex.map((e, k) => ({ id: "ex" + k, text: stripHtml(e[0]), vi: e[1] })),
      ...data.structures.all.filter((x) => x.g === topic).map((x) => ({ id: "st" + x.k, text: x.ex, vi: x.en })),
    ].filter((x) => orderable(x.text));
    if (sents.length >= 3) out.order = () => shuffle(sents).slice(0, 6);
  } else if (kind === "structures") {
    const qs = g.items.filter((x) => x.q?.part === 5 && x.q.q && x.q.ans >= 0);
    if (qs.length >= 3)
      out.quiz = () =>
        shuffle(qs).slice(0, 10).map((x) => ({ id: x.q.id, stem: x.q.q, options: x.q.opts, answer: x.q.ans, explain: `${x.en} — ${x.vi}`, src: `Test ${x.test} · Câu ${x.n}` })); // tên cấu trúc lộ đáp án → chỉ hiện sau khi trả lời
    const sents = g.items.filter((x) => orderable(x.ex)).map((x) => ({ id: "st" + x.k, text: x.ex, vi: x.en }));
    if (sents.length >= 3) out.order = () => shuffle(sents).slice(0, 6);
  } else if (kind === "phrases") {
    const pairs = uniqVi(g.items.filter((x) => x.vi && x.en.length <= 42));
    if (pairs.length >= 5) out.pair = () => shuffle(pairs).slice(0, 15).map((x) => ({ id: x.k, en: x.en, vi: shortVi(x.vi) }));
    const fills = g.items.filter((x) => x.ex && x.core.length > 2 && x.ex.toLowerCase().includes(x.core.toLowerCase()));
    if (fills.length >= 4)
      out.fill = () =>
        shuffle(fills).slice(0, 10).map((x) => {
          const i = x.ex.toLowerCase().indexOf(x.core.toLowerCase());
          const others = shuffle(g.items.filter((y) => y.core.length > 2 && y.core.toLowerCase() !== x.core.toLowerCase() && !x.ex.toLowerCase().includes(y.core.toLowerCase())))
            .map((y) => y.core)
            .filter((c, k, a) => a.indexOf(c) === k)
            .slice(0, 3);
          const options = shuffle([x.core, ...others]);
          return { id: x.k, stem: x.ex.slice(0, i) + "_____" + x.ex.slice(i + x.core.length), options, answer: options.indexOf(x.core), explain: `${x.en}: ${x.vi}` };
        });
  } else if (kind === "patterns") {
    const pairs = uniqVi(g.items.filter((x) => x.vi && x.en.length <= 64));
    if (pairs.length >= 5) out.pair = () => shuffle(pairs).slice(0, 10).map((x) => ({ id: x.k, en: x.en, vi: x.vi }));
    const sents = g.items
      .map((x) => ({ id: x.k, text: x.en.replace(/\s*(?:\.{3}|…)\s*/g, " … ").trim(), vi: x.vi }))
      .filter((x) => orderable(x.text));
    if (sents.length >= 3) out.order = () => shuffle(sents).slice(0, 6);
  }
  return out;
}
const uniqVi = (arr) => {
  const seen = new Set();
  return arr.filter((x) => {
    const k = shortVi(x.vi).toLowerCase();
    if (!k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

function initialGroup(kind, groups) {
  const [path, qs = ""] = location.hash.replace(/^#\/?/, "").split("?");
  const id = path.split("/")[1] || new URLSearchParams(qs).get("g");
  return groups.some((g) => g.id === id) ? id : groups[0]?.id;
}

// Thổ: đồi giấy với một bậc ruộng cho mỗi nhóm (dưới rộng, trên hẹp). Bậc ≥80% vàng đậm,
// bậc đang luyện ngả vàng theo điểm, bậc chưa làm màu đất nhạt.
function Terraces({ scores }) {
  const n = scores.length || 1, top = 6, base = 46, h = (base - top) / n;
  const hill = "M2 46C10 40 16 22 26 12Q32 4 38 12C48 22 54 40 62 46Z";
  return (
    <svg className="gx-terrace" viewBox="0 0 64 48" aria-hidden="true">
      <defs><clipPath id="gx-hill"><path d={hill} /></clipPath></defs>
      <path d={hill} fill="#f3e8cf" />
      <g clipPath="url(#gx-hill)">
        {scores.map((s, i) => (
          <rect key={i} x="0" width="64" y={base - (i + 1) * h + 0.5} height={h - 0.8}
            fill={s >= 80 ? "#d39a35" : "#e2b45e"} opacity={s >= 80 ? 1 : (s / 100) * 0.75} />
        ))}
      </g>
      <path d={hill} fill="none" stroke="#c99343" strokeOpacity=".45" strokeWidth=".8" />
    </svg>
  );
}
export function GrammarHub({ kind }) {
  const data = useMemo(grammarData, []);
  const meta = META[kind];
  const groups = useMemo(() => {
    if (kind === "grammar") return data.grammar;
    const d = data[kind];
    return [{ id: "all", label: "Tất cả", items: d.all }, ...d.groups];
  }, [kind, data]);
  const [gid, setGid] = useState(() => initialGroup(kind, groups));
  const [game, setGame] = useState(null); // { type, items, seed }
  const [best, setBest] = useState(readBest);
  const g = groups.find((x) => x.id === gid) || groups[0];
  const storeKey = `${kind}:${g?.id}`;
  const games = useMemo(() => (g ? gamesFor(kind, g, data) : {}), [kind, g, data]);

  // đưa nhóm đang chọn vào giữa thanh nhóm (chỉ cuộn thanh, không cuộn trang) — cần trên mobile khi thanh nằm ngang
  const railRef = useRef(null);
  useEffect(() => {
    const rail = railRef.current,
      el = rail?.querySelector(".gx-group.on");
    if (!el) return;
    const r = rail.getBoundingClientRect(),
      e = el.getBoundingClientRect();
    if (rail.scrollWidth > rail.clientWidth) rail.scrollLeft += e.left - r.left - (r.width - e.width) / 2;
    if (rail.scrollHeight > rail.clientHeight) rail.scrollTop += e.top - r.top - (r.height - e.height) / 2;
  }, [gid]);
  useEffect(() => {
    const f = () => setBest(readBest());
    addEventListener("ets-grammar-games", f);
    return () => removeEventListener("ets-grammar-games", f);
  }, []);
  // nhớ nhóm đang chọn trên URL (không phát hashchange để trang không dựng lại)
  const pick = (id) => {
    setGid(id);
    setGame(null);
    history.replaceState(null, "", kind === "grammar" ? `#/grammar/${id}` : `#/${kind}?g=${id}`);
    document.querySelector(".gx-main")?.scrollIntoView({ block: "nearest" });
  };
  const start = (type) => {
    setGame({ type, items: games[type](), seed: Date.now() });
    requestAnimationFrame(() => document.querySelector(".gx-main")?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };

  if (!groups.length || !g)
    return (
      <div className="gx">
        <header className="page-heading">
          <h1>{meta.title}</h1>
        </header>
        <p className="gx-empty">Bộ nội dung này chưa có mục này. Chọn bộ ETS Reading 2026 ở bộ chọn nội dung trên thanh bên.</p>
      </div>
    );

  const count = (x) => (kind === "grammar" ? x.qs.filter((q) => q.part === 5).length : x.items.length);
  // Thổ · nền móng: mỗi nhóm là một bậc ruộng trên đồi, sáng dần theo điểm minigame cao nhất.
  const scores = groups.map((x) => groupBest(best, `${kind}:${x.id}`));
  const mastered = scores.filter((v) => v >= 80).length;
  return (
    <div className="gx" data-kind={kind}>
      <header className="page-heading gx-heading">
        <h1>{meta.title}</h1>
        <span className="gx-pyr" title={`${mastered}/${groups.length} nhóm đạt từ 80%`}>
          <Terraces scores={scores} />
          <b>
            {mastered}
            <small>/{groups.length}</small>
          </b>
        </span>
      </header>
      <div className="gx-layout">
        <nav className="gx-rail" aria-label="Nhóm" ref={railRef}>
          {groups.map((x) => {
            const pct = groupBest(best, `${kind}:${x.id}`);
            return (
              <button key={x.id} type="button" className={"gx-group" + (x.id === g.id ? " on" : "")} aria-current={x.id === g.id ? "true" : undefined} onClick={() => pick(x.id)}>
                <span className="gx-group-name">{x.label}</span>
                <small>{count(x) ? count(x).toLocaleString("vi-VN") : "–"}</small>
                <i className="gx-group-bar" aria-hidden="true">
                  <i style={{ width: `${pct}%` }} />
                </i>
              </button>
            );
          })}
        </nav>
        <section className="gx-main" aria-live="polite">
          {game ? (
            (() => {
              const common = {
                key: game.seed,
                title: `${LABEL[game.type]} · ${g.label}`,
                label: LABEL[game.type],
                storeKey,
                onExit: () => setGame(null),
                onReplay: () => start(game.type),
              };
              if (game.type === "pair") return <PairGame {...common} pairs={game.items} />;
              if (game.type === "order") return <OrderGame {...common} items={game.items} />;
              return <QuizGame {...common} items={game.items} prompt={game.type === "fill" ? "Chọn cụm đúng" : "Chọn đáp án đúng"} />;
            })()
          ) : (
            <>
              <div className="gx-head">
                <div>
                  <h2>{kind === "grammar" ? g.full : g.label}</h2>
                  {(g.sum || kind !== "grammar") && <p>{g.sum || `${g.items.length.toLocaleString("vi-VN")} mục`}</p>}
                </div>
              </div>
              <div className="gx-games">
                {Object.keys(GAME_INFO)
                  .filter((t) => games[t])
                  .map((t) => {
                    const I = GAME_INFO[t].icon,
                      b = best[storeKey]?.[t === "fill" ? "quiz" : t];
                    return (
                      <button key={t} type="button" className={"gx-game g-" + t} onClick={() => start(t)}>
                        <span className="gx-game-ico">
                          <I size={20} />
                        </span>
                        <span className="gx-game-txt">
                          <b>{GAME_INFO[t].name}</b>
                          {b && <small>{b.pct}%</small>}
                        </span>
                        <ArrowRight size={17} className="gx-game-go" />
                      </button>
                    );
                  })}
                {!Object.keys(games).length && <p className="gx-nogame">Nhóm này chưa đủ câu để tạo minigame.</p>}
              </div>
              {kind === "grammar" ? <Lesson g={g} /> : <ItemList key={g.id} kind={kind} items={g.items} tests={data.tests} />}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

function Lesson({ g }) {
  const sample = g.qs.filter((q) => q.part === 5 && q.q).slice(0, 3);
  const L = "ABCD";
  return (
    <div className="gx-lesson">
      <h3>Quy tắc</h3>
      <ol className="gx-rules">
        {g.rules.map((r, i) => (
          <li key={i} dangerouslySetInnerHTML={{ __html: r }} />
        ))}
      </ol>
      {g.ex.length > 0 && (
        <>
          <h3>Ví dụ</h3>
          <ul className="gx-examples">
            {g.ex.map((e, i) => (
              <li key={i}>
                <p lang="en">
                  <span dangerouslySetInnerHTML={{ __html: e[0] }} /> <Spk text={e[0]} />
                </p>
                <small>{e[1]}</small>
              </li>
            ))}
          </ul>
        </>
      )}
      {g.tip && (
        <p className="gx-tip">
          <Lightbulb size={16} /> <span dangerouslySetInnerHTML={{ __html: g.tip }} />
        </p>
      )}
      {sample.length > 0 && (
        <>
          <h3>Trong đề thật</h3>
          <ul className="gx-examples">
            {sample.map((q) => (
              <li key={q.id}>
                <p lang="en">
                  {String(q.q)
                    .split(/_{3,}/)
                    .map((p, i, a) => (
                      <React.Fragment key={i}>
                        {p}
                        {i < a.length - 1 && <mark>{q.opts[q.ans]}</mark>}
                      </React.Fragment>
                    ))}
                </p>
                <small>
                  Test {q.test} · Câu {q.n} · Đáp án {L[q.ans]}. {q.exp}
                </small>
              </li>
            ))}
          </ul>
          <a className="gx-more" href={`#/practice?topic=${window.GRAMMAR?.find((x) => x.id === g.id)?.topic || ""}`}>
            Luyện {g.qs.length} câu chủ điểm này trong Luyện đề <ArrowRight size={15} />
          </a>
        </>
      )}
    </div>
  );
}

let hideMeaning = (() => {
  try {
    return localStorage.getItem("ets-list-hide") === "1";
  } catch {
    return false;
  }
})();
function ItemList({ kind, items, tests }) {
  const [q, setQ] = useState(""),
    [test, setTest] = useState(""),
    [hide, setHide] = useState(hideMeaning),
    [open, setOpen] = useState(() => new Set()),
    [limit, setLimit] = useState(PAGE);
  const list = useMemo(() => {
    const n = fold(q.trim());
    return items.filter((x) => (!test || x.tests.includes(+test)) && (!n || x.h.includes(n)));
  }, [items, q, test]);
  useEffect(() => setLimit(PAGE), [q, test]);
  const toggleHide = () => {
    hideMeaning = !hide;
    setHide(!hide);
    setOpen(new Set());
    try {
      localStorage.setItem("ets-list-hide", hideMeaning ? "1" : "0");
    } catch {}
  };
  return (
    <div className="gx-list-wrap">
      <div className="gx-tools">
        <label className="gx-search">
          <Search size={16} />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tiếng Anh hoặc tiếng Việt…" aria-label="Tìm" />
        </label>
        <label className="gx-select">
          <select value={test} onChange={(e) => setTest(e.target.value)} aria-label="Lọc theo Test">
            <option value="">Mọi Test</option>
            {tests.map((t) => (
              <option key={t} value={t}>
                Test {t}
              </option>
            ))}
          </select>
          <ChevronDown size={15} />
        </label>
        <button type="button" className={"gx-hide" + (hide ? " on" : "")} aria-pressed={hide} onClick={toggleHide}>
          {hide ? <EyeOff size={15} /> : <Eye size={15} />} Ẩn nghĩa
        </button>
        <span className="gx-count">{list.length.toLocaleString("vi-VN")} mục</span>
      </div>
      {!list.length ? (
        <p className="gx-empty">Không có mục phù hợp.</p>
      ) : (
        <ul className={"gx-list k-" + kind}>
          {list.slice(0, limit).map((x) => {
            const shown = !hide || open.has(x.k);
            return (
              <li key={x.k} className="gx-item">
                <div className="gx-en">
                  {kind === "structures" ? <span>{x.en}</span> : <En text={x.en} />}
                  {kind !== "structures" && <Spk text={x.en} />}
                </div>
                <button
                  type="button"
                  className={"gx-vi" + (shown ? "" : " hidden")}
                  onClick={() => setOpen((s) => new Set(s).add(x.k))}
                  disabled={shown}
                  aria-label={shown ? undefined : "Xem nghĩa"}
                >
                  {shown ? x.vi : "Bấm để xem nghĩa"}
                </button>
                {x.ex && (
                  <p className="gx-ex" lang="en">
                    {kind === "phrases" ? markCore(x.ex, x.core) : x.ex}
                  </p>
                )}
                <small className="gx-meta">
                  {x.use && <span className="gx-tag">{x.use}</span>}
                  {kind === "structures" ? `Test ${x.test} · Câu ${x.n}` : `Test ${x.tests.join(", ")}`}
                </small>
              </li>
            );
          })}
        </ul>
      )}
      {list.length > limit && (
        <button type="button" className="gx-loadmore" onClick={() => setLimit(limit + PAGE)}>
          Xem thêm {Math.min(PAGE, list.length - limit)} mục · {limit}/{list.length.toLocaleString("vi-VN")}
        </button>
      )}
    </div>
  );
}
