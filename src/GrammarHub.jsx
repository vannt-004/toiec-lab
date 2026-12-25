// Ngữ pháp · Cấu trúc · Cụm từ · Mẫu câu trên khung Hành Thổ (Realm.jsx).
// Trên: chọn cách học + chủ đề, và nhiệm vụ (minigame của chủ đề). Dưới: quy tắc / danh sách, hoặc minigame đang chơi.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Swords, Shuffle, Puzzle, Search, Eye, EyeOff, Volume2, Lightbulb, ArrowRight, ChevronDown, BookOpen, FileText, Play, ScrollText, Trophy } from "lucide-react";
import { grammarData, shuffle, fold, orderable, stripHtml } from "./grammar-data.js";
import { names } from "./test-label.js";
import { QuizGame, PairGame, OrderGame, readBest, groupBest } from "./GrammarGames.jsx";
import { shortVi } from "./MatchGame.jsx";
import { sayWord } from "./voice.js";
import { RealmHead, RealmReward, RealmTabs, Seal, useElementPower } from "./Realm.jsx";
import { ElementIcon } from "./ElementIcon.jsx";
import "./grammar.css";

const PAGE = 40;
const META = {
  grammar: { title: "Ngữ pháp", note: "Quy tắc, ví dụ và câu thật trong đề theo từng chủ điểm" },
  structures: { title: "Cấu trúc theo câu", note: "Cấu trúc đứng sau từng câu hỏi trong đề", unit: "cấu trúc" },
  phrases: { title: "Cụm từ & collocation", note: "Cụm đi liền nhau, nhóm theo phần đứng sau", unit: "cụm từ" },
  patterns: { title: "Mẫu câu email & thông báo", note: "Câu dùng lại được, nhóm theo mục đích viết", unit: "mẫu câu" },
};
// Tên ngắn cho ô chọn; tên đầy đủ hiện ở tiêu đề danh sách.
const SHORT = {
  "word-form": "Từ loại", adverb: "Trạng từ", "verb-form": "Thì & Thể", participle: "Phân từ", preposition: "Giới từ", conjunction: "Liên từ", pronoun: "Đại từ",
  quantifier: "Lượng từ", relative: "Mệnh đề", comparison: "So sánh", "vocab-skill": "Từ vựng", "sentence-insert": "Part 6", part7: "Part 7",
};
const GAME_INFO = {
  quiz: { icon: Swords, name: "Thử thách" },
  fill: { icon: Swords, name: "Điền cụm" },
  pair: { icon: Puzzle, name: "Ghép nghĩa" },
  order: { icon: Shuffle, name: "Xếp câu" },
};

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
        shuffle(qs).slice(0, 10).map((q) => ({ id: q.id, stem: q.q, options: q.opts, answer: q.ans, explain: q.exp, src: `${names.label(q.test)} · Câu ${q.n}` }));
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
        shuffle(qs).slice(0, 10).map((x) => ({ id: x.q.id, stem: x.q.q, options: x.q.opts, answer: x.q.ans, explain: `${x.en} — ${x.vi}`, src: `${names.label(x.test)} · Câu ${x.n}` })); // tên cấu trúc lộ đáp án → chỉ hiện sau khi trả lời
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

export function GrammarHub({ kind }) {
  const data = useMemo(grammarData, []);
  const meta = META[kind];
  const groups = useMemo(() => {
    if (kind === "grammar") return data.grammar;
    const d = data[kind];
    return [...d.groups, { id: "all", label: "Tất cả", items: d.all }];
  }, [kind, data]);
  const [gid, setGid] = useState(() => initialGroup(kind, groups));
  const [tab, setTab] = useState("learn"); // learn · quiz · fill · pair · order
  const [game, setGame] = useState(null); // { type, items, seed }
  const [best, setBest] = useState(readBest);
  const power = useElementPower("tho");
  const g = groups.find((x) => x.id === gid) || groups[0];
  const storeKey = `${kind}:${g?.id}`;
  const games = useMemo(() => (g ? gamesFor(kind, g, data) : {}), [kind, g, data]);
  const sizes = useMemo(() => Object.fromEntries(Object.entries(games).map(([t, make]) => [t, make().length])), [games]);
  const play = useRef(null);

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
  };
  const start = (type) => {
    setGame({ type, items: games[type](), seed: Date.now() });
    requestAnimationFrame(() => play.current?.scrollIntoView({ block: "start", behavior: "smooth" }));
  };

  if (!groups.length || !g)
    return (
      <div className="gx rp">
        <RealmHead el="tho" title={meta.title} power={power} />
        <section className="realm-card rp-list">
          <p className="rp-empty realm-sub">Bộ nội dung này chưa có mục này. Chọn bộ ETS Reading 2026 ở bộ chọn nội dung trên thanh bên.</p>
        </section>
      </div>
    );

  const types = Object.keys(GAME_INFO).filter((t) => games[t]);
  const now = games[tab] ? tab : "learn";
  const next = now === "learn" ? types[0] : now; // minigame của nút bắt đầu
  const bestOf = (t) => best[storeKey]?.[t === "fill" ? "quiz" : t]?.pct;
  const scores = groups.map((x) => groupBest(best, `${kind}:${x.id}`));
  const mastered = scores.filter((v) => v >= 80).length;
  const full = kind === "grammar" ? g.full : g.label;
  const facts =
    kind === "grammar"
      ? [[ScrollText, `${g.rules.length} quy tắc`], [BookOpen, `${g.ex.length} ví dụ`], g.qs.length > 0 && [FileText, `${g.qs.length} câu đề thật`]]
      : [[ScrollText, `${g.items.length.toLocaleString("vi-VN")} ${meta.unit}`]];
  return (
    <div className="gx rp" data-kind={kind}>
      <RealmHead el="tho" title={meta.title} power={power} note={meta.note} />
      <div className="rp-top">
        <section className="realm-card rp-pick" aria-label="Chọn chủ đề">
          <RealmTabs
            label="Cách học"
            items={[
              { key: "learn", label: kind === "grammar" ? "Lý thuyết & Quy tắc" : "Danh sách", icon: BookOpen, on: now === "learn", onClick: () => (setTab("learn"), setGame(null)) },
              ...types.map((t) => ({ key: t, label: GAME_INFO[t].name, icon: GAME_INFO[t].icon, on: now === t, onClick: () => setTab(t) })),
            ]}
          />
          <div className={"rp-cells wide" + (kind === "grammar" ? " five" : "")} role="group" aria-label="Chủ đề">
            {groups.map((x, i) => (
              <button key={x.id} type="button" className={"rp-cell" + (x.id === "all" ? " all" : "") + (x.id === g.id ? " on" : "")} aria-pressed={x.id === g.id} title={x.full || x.label} onClick={() => pick(x.id)}>
                {x.id === g.id && <Seal el="tho" />}
                {SHORT[x.id] || x.label}
                {scores[i] > 0 && (
                  <span className="rp-done" title={`Minigame tốt nhất: ${scores[i]}%`}>
                    <i style={{ width: scores[i] + "%" }} />
                  </span>
                )}
              </button>
            ))}
          </div>
          <p className="rp-foot">
            <span>{groups.length} chủ đề</span>
            <span title="Đạt từ 80% ở một minigame">
              {mastered}/{groups.length} vững (từ 80%)
            </span>
          </p>
        </section>

        <section className="realm-card rp-mission" aria-labelledby="gx-mission">
          <h2 id="gx-mission">
            <ElementIcon element="tho" size={28} /> Nhiệm vụ Hành Thổ: {SHORT[g.id] || g.label}
          </h2>
          {g.sum && <p className="rp-lead">{g.sum}</p>}
          <div className="rp-facts">
            {facts.filter(Boolean).map(([Icon, text]) => (
              <span key={text}>
                <Icon size={15} /> {text}
              </span>
            ))}
            {next && bestOf(next) != null && (
              <span>
                <Trophy size={15} /> {GAME_INFO[next].name} tốt nhất {bestOf(next)}%
              </span>
            )}
          </div>
          <button type="button" className="btn rp-go" disabled={!next} onClick={() => start(next)}>
            {next ? (
              <>
                <Play size={18} fill="currentColor" /> Bắt đầu {GAME_INFO[next].name} — {sizes[next]} {next === "pair" ? "cặp" : "câu"}
              </>
            ) : (
              "Nhóm này chưa đủ câu để tạo minigame"
            )}
          </button>
          <RealmReward el="tho" power={power} questions={next ? sizes[next] : 0} />
        </section>
      </div>

      <section className={"realm-card rp-list gx-main" + (game ? " is-plain" : "")} ref={play} aria-live="polite">
        {game ? (
          (() => {
            const common = {
              key: game.seed,
              title: `${GAME_INFO[game.type].name} · ${g.label}`,
              label: GAME_INFO[game.type].name,
              storeKey,
              onExit: () => setGame(null),
              onReplay: () => start(game.type),
            };
            if (game.type === "pair") return <PairGame {...common} pairs={game.items} />;
            if (game.type === "order") return <OrderGame {...common} items={game.items} />;
            return <QuizGame {...common} items={game.items} prompt={game.type === "fill" ? "Chọn cụm đúng" : "Chọn đáp án đúng"} />;
          })()
        ) : kind === "grammar" ? (
          <Lesson g={g} />
        ) : (
          <>
            <h2>
              <ScrollText size={21} /> {full}
            </h2>
            <ItemList key={g.id} kind={kind} items={g.items} tests={data.tests} />
          </>
        )}
      </section>
    </div>
  );
}

function Lesson({ g }) {
  const sample = g.qs.filter((q) => q.part === 5 && q.q).slice(0, 3);
  const L = "ABCD";
  return (
    <div className="gx-lesson">
      <h2>
        <ScrollText size={21} /> {g.full}
      </h2>
      <ol className="rp-rows gx-rules">
        {g.rules.map((r, i) => (
          <li key={i} className="rp-row">
            <b aria-hidden="true">{i + 1}</b>
            <span dangerouslySetInnerHTML={{ __html: r }} />
          </li>
        ))}
      </ol>
      {g.ex.length > 0 && (
        <>
          <h3>Ví dụ ứng dụng</h3>
          <ul className="rp-rows gx-examples">
            {g.ex.map((e, i) => (
              <li key={i} className="rp-row">
                <span lang="en" dangerouslySetInnerHTML={{ __html: e[0] }} />
                <small>{e[1]}</small>
                <Spk text={e[0]} />
              </li>
            ))}
          </ul>
        </>
      )}
      {g.tip && (
        <p className="gx-tip realm-sub is-warn">
          <Lightbulb size={16} /> <span dangerouslySetInnerHTML={{ __html: g.tip }} />
        </p>
      )}
      {sample.length > 0 && (
        <>
          <h3>Trong đề thật</h3>
          <ul className="rp-rows gx-samples">
            {sample.map((q) => (
              <li key={q.id} className="rp-row">
                <span lang="en">
                  {String(q.q)
                    .split(/_{3,}/)
                    .map((p, i, a) => (
                      <React.Fragment key={i}>
                        {p}
                        {i < a.length - 1 && <mark>{q.opts[q.ans]}</mark>}
                      </React.Fragment>
                    ))}
                </span>
                <small>
                  {names.label(q.test)} · Câu {q.n} · Đáp án {L[q.ans]}. {q.exp}
                </small>
              </li>
            ))}
          </ul>
          <a className="rp-row-go" href={`#/practice?topic=${window.GRAMMAR?.find((x) => x.id === g.id)?.topic || ""}`}>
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
    <>
      <div className="gx-tools">
        <label className="gx-search">
          <Search size={16} />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tiếng Anh hoặc tiếng Việt…" aria-label="Tìm" />
        </label>
        <label className="gx-select">
          <select value={test} onChange={(e) => setTest(e.target.value)} aria-label={`Lọc theo ${names.one}`}>
            <option value="">Mọi {names.byLesson ? names.one.toLowerCase() : names.one}</option>
            {tests.map((t) => (
              <option key={t} value={t}>
                {names.long(t)}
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
        <p className="rp-empty realm-sub">Không có mục phù hợp.</p>
      ) : (
        <ul className={"rp-rows gx-list k-" + kind}>
          {list.slice(0, limit).map((x) => {
            const shown = !hide || open.has(x.k);
            return (
              <li key={x.k} className="rp-row gx-item">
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
                  {kind === "structures" ? `${names.label(x.test)} · Câu ${x.n}` : names.list(x.tests)}
                </small>
              </li>
            );
          })}
        </ul>
      )}
      {list.length > limit && (
        <button type="button" className="rp-more" onClick={() => setLimit(limit + PAGE)}>
          Xem thêm {Math.min(PAGE, list.length - limit)} mục · {limit}/{list.length.toLocaleString("vi-VN")}
        </button>
      )}
    </>
  );
}
