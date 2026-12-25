import React, { Suspense, useState, useEffect, useRef, useMemo } from "react";
import {
  Star,
  X,
  Layers,
  Sparkles,
  ArrowUpRight,
  EyeOff,
  Eye,
  Volume2,
  CheckCircle2,
  BookOpen,
  Trash2,
  Undo2,
  Check,
  Sparkles as SparkIco,
  RotateCcw as ReviewIco,
  CheckCircle2 as KnownIco,
  Copy as SharedIco,
  LayoutList as AllIco,
  Headphones,
  Play,
  Puzzle,
  Repeat,
  Sprout,
  Target,
  TrendingUp,
} from "lucide-react";
import { dateKey, isDue, status, SAMPLE_WORDS } from "./model.js";
import { useMastery } from "./use-mastery.js";
import { SentenceList } from "./SentenceList.jsx";
import { LEVELS } from "./exposure.js";
// hình động minh hoạ nghĩa (Two.js nặng → tải lười, dùng chung với thẻ ghi nhớ)
const WordStage = React.lazy(() => import("./WordStage.jsx"));
import { TOPICS, OTHER, groupByTopic, topicMeta } from "./topics.js";
import { vocabTests } from "./SourceSwitcher.jsx";
import { names } from "./test-label.js";
import { shortName, RarityStrip, SelectBar, ViewToggle, Pager, Roster, SelectToggle, SelectionBar } from "./WordSelect.jsx";
import { trashedWords, trashWords, restoreWords } from "./trash.js";
import { parseItemId } from "./listen/vocab-merge.js";
import { TopicPanel } from "./Topics.jsx";
import { WatchPanel } from "./WatchPanel.jsx";
import { ElementIcon } from "./ElementIcon.jsx";
import { RealmHead, RealmReward, RealmTabs, Seal, useElementPower } from "./Realm.jsx";
import { pickMatchWords } from "./MatchGame.jsx";
import { shuffled } from "./Quiz.jsx";
import {
  SharedWordBadge,
  say,
  labels,
  IconButton,
  Filters,
  filterWords,
  Example,
  Ring,
  Pronounce,
} from "./shared.jsx";
function FocusMeaning({ meaning, hidden }) {
  const [revealed, R] = useState(false);
  useEffect(() => R(false), [hidden]);
  return (
    <button
      className={`focus-meaning ${hidden && !revealed ? "is-hidden" : ""}`}
      aria-label={hidden && !revealed ? "Hé lộ nghĩa" : meaning}
      aria-pressed={revealed}
      onClick={(e) => {
        e.stopPropagation();
        R(!revealed);
      }}
    >
      <span>{meaning}</span>
      {hidden && !revealed && <small>Di chuột hoặc chạm để hé lộ</small>}
    </button>
  );
}
const store = {
  get: (k, d) => {
    try {
      return localStorage.getItem(k) || d;
    } catch {
      return d;
    }
  },
  set: (k, v) => {
    try {
      localStorage.setItem(k, v);
    } catch {
      /* bỏ qua */
    }
  },
};
const PAGE_SIZES = { list: [8, 20, 40], cards: [24, 48, 96] };
const nf = (n) => n.toLocaleString("vi-VN");
const SET = 20; // số từ của một lượt học
const learnedOf = (c) => c.known + c.review;

// Đầu màn theo khung Hành Mộc: chọn cách học + chủ đề, nhiệm vụ, tích lũy theo chủ đề.
function Journey({ words, state, start, topic, onTopic }) {
  const [tab, setTab] = useState("new"); // new · review
  const [showAll, setShowAll] = useState(false);
  const power = useElementPower("moc");
  const topics = useMemo(() => {
    const byTopic = groupByTopic(words);
    return [...TOPICS, OTHER].map((t) => {
      const list = byTopic.get(t.key) || [], c = { new: 0, review: 0, known: 0 };
      for (const w of list) c[status(state.srs[w.id])]++;
      return { t, list, c, done: learnedOf(c) / (list.length || 1) };
    });
  }, [words, state.srs]);
  const picked = topics.find((x) => x.t.key === topic);
  const pool = picked ? picked.list : words;
  const sum = topics.reduce((a, { c }) => ({ review: a.review + c.review, known: a.known + c.known }), { review: 0, known: 0 });
  const fresh = useMemo(() => pool.filter((w) => !state.srs[w.id]), [pool, state.srs]);
  const due = useMemo(() => pool.filter((w) => isDue(w, state)), [pool, state]);
  const learnedToday = new Set(state.activity?.[dateKey()]?.learned || []).size;
  const review = tab === "review", set = (review ? due : fresh).slice(0, SET);
  const rows = [...topics].filter((x) => x.list.length).sort((a, b) => b.done - a.done);
  return (
    <>
      <RealmHead el="moc" title="Hành trình Từ vựng" power={power} note={`${nf(words.length)} từ theo ${rows.length} chủ đề TOEIC · đã học ${nf(learnedOf(sum))} từ`} />
      <div className="rp-top">
        <section className="realm-card rp-pick" aria-label="Chọn chủ đề">
          <RealmTabs
            label="Cách học"
            items={[
              { key: "new", label: "Học từ mới", icon: Sprout, on: !review, onClick: () => setTab("new") },
              { key: "review", label: due.length ? `Ôn tập (${nf(due.length)})` : "Ôn tập", icon: Repeat, on: review, onClick: () => setTab("review") },
            ]}
          />
          <div className="rp-cells wide five" role="group" aria-label="Chủ đề">
            {topics.map(({ t, list, c, done }) => (
              <button key={t.key} type="button" className={"rp-cell" + (topic === t.key ? " on" : "")} aria-pressed={topic === t.key} disabled={!list.length} title={`${t.name} · đã học ${learnedOf(c)}/${nf(list.length)} từ`} onClick={() => onTopic(t.key)}>
                {topic === t.key && <Seal el="moc" />}
                {shortName(t)}
                {done > 0 && (
                  <span className="rp-done">
                    <i style={{ width: Math.max(6, done * 100) + "%" }} />
                  </span>
                )}
              </button>
            ))}
            <button type="button" className={"rp-cell all" + (topic ? "" : " on")} aria-pressed={!topic} onClick={() => onTopic("")}>
              {!topic && <Seal el="moc" />}
              Tất cả
            </button>
          </div>
          <hr className="rp-sep" />
          <dl className="rp-figures">
            {[
              [words.length, "từ tổng"],
              [learnedToday, "học hôm nay"],
              [sum.review, "đang ôn"],
              [sum.known, "đã thuộc"],
            ].map(([n, text]) => (
              <div key={text}>
                <dd>{nf(n)}</dd>
                <dt>{text}</dt>
              </div>
            ))}
          </dl>
        </section>

        <section className="realm-card rp-mission" aria-labelledby="vb-mission">
          <h2 id="vb-mission">
            <ElementIcon element="moc" size={28} /> Nhiệm vụ Hành Mộc: {picked ? shortName(picked.t) : "mọi chủ đề"}
          </h2>
          {picked && <p className="rp-lead">{picked.t.desc}</p>}
          <div className="rp-facts">
            <span>
              <BookOpen size={15} /> {review ? `${nf(due.length)} từ đến hạn` : `${nf(fresh.length)} từ chưa học`}
            </span>
            <span>
              <Layers size={15} /> Thẻ ghi nhớ
            </span>
            <span>
              <Volume2 size={15} /> Có phát âm
            </span>
          </div>
          <button type="button" className="btn rp-go" disabled={!set.length} onClick={() => start(review ? "review" : "flash", set)}>
            {set.length ? (
              <>
                <Play size={18} fill="currentColor" /> {review ? "Ôn ngay" : "Bắt đầu học ngay"} — {set.length} từ
              </>
            ) : review ? (
              "Chưa có từ nào đến hạn ôn"
            ) : (
              "Đã học hết từ của chủ đề này"
            )}
          </button>
          <div className="rp-also">
            <button type="button" disabled={pool.length < 4} onClick={() => start("quiz", Object.assign(shuffled(pool).slice(0, 15), { mode: "en" }))}>
              <Target size={14} /> Kiểm tra nhanh
            </button>
            <button type="button" disabled={pool.length < 4} onClick={() => start("match", pickMatchWords(pool, state))}>
              <Puzzle size={14} /> Ghép đôi
            </button>
          </div>
          <RealmReward el="moc" power={power} questions={set.length} />
        </section>
      </div>

      <section className="realm-card rp-list" aria-labelledby="vb-topics">
        <h2 id="vb-topics">
          <TrendingUp size={21} /> Tích lũy theo chủ đề
        </h2>
        <ul className="rp-rows vb-topics">
          {(showAll ? rows : rows.slice(0, 4)).map(({ t, list, c, done }) => {
            const again = list.filter((w) => isDue(w, state)), next = again.length ? again : list.filter((w) => !state.srs[w.id]);
            return (
              <li key={t.key} className="rp-row" style={{ "--p": done * 100 + "%" }}>
                <b>{t.name}</b>
                <span>
                  Đã học {nf(learnedOf(c))}/{nf(list.length)} từ
                </span>
                <small>{nf(c.known)} đã thuộc</small>
                <button type="button" className="rp-row-go" disabled={!next.length} onClick={() => start(again.length ? "review" : "flash", next.slice(0, SET))}>
                  {again.length ? `Ôn lại ${Math.min(SET, again.length)} từ` : "Học tiếp"}
                </button>
              </li>
            );
          })}
        </ul>
        <button type="button" className="rp-more" onClick={() => setShowAll(!showAll)}>
          {showAll ? "Thu gọn" : `Xem tất cả ${rows.length} chủ đề`}
        </button>
      </section>
    </>
  );
}
export function VocabListView({ words, allWords = words, state, update, start }) {
  const hashQ = new URLSearchParams(location.hash.split("?")[1] || "");
  const [filter, F] = useState({ part: hashQ.get("part") || "" }),
    [kind, K] = useState("all"),
    [focus, H] = useState(false),
    [page, P] = useState(0),
    [sizes, setSizes] = useState({ list: 8, cards: 24 }),
    [selected, D] = useState(null),
    [topic, T] = useState(hashQ.get("t") || ""),
    [rank, R] = useState("all"),
    [view, setView] = useState(() =>
      location.hash.startsWith("#/mastery") ? "cards" : store.get("ets-vocab-view", "list") === "cards" ? "cards" : "list",
    ),
    [selecting, setSelecting] = useState(false),
    [picked, setPicked] = useState(() => new Map());
  const inTrash = kind === "trash";
  // meta tính trên allWords để từ trong thùng rác vẫn có điểm/rank khi xem hoặc khôi phục.
  const meta = useMastery(allWords, state);
  const trashList = useMemo(() => trashedWords(allWords, state), [allWords, state.trash]);
  const base = inTrash ? trashList : words;
  const groupsAll = useMemo(() => groupByTopic(allWords), [allWords]);
  const topicByWord = useMemo(() => {
    const m = new Map();
    for (const [k, arr] of groupsAll) {
      const t = topicMeta(k);
      for (const w of arr) m.set(w.id, t);
    }
    return m;
  }, [groupsAll]);
  const poses = useMemo(() => [...new Set(allWords.map((w) => w.pos).filter(Boolean))].sort(), [allWords]);
  const rankCounts = useMemo(() => {
    const c = Object.fromEntries(LEVELS.map((l) => [l.key, 0]));
    if (meta.ready) base.forEach((w) => c[meta(w).level.key]++);
    return c;
  }, [base, meta]);
  const topicSet = useMemo(
    () => (topic && groupsAll.has(topic) ? new Set(groupsAll.get(topic).map((w) => w.id)) : null),
    [topic, groupsAll],
  );
  const topicActive = useMemo(
    () => (topic && groupsAll.has(topic) ? groupsAll.get(topic).filter((w) => !state.trash?.[w.id]) : []),
    [topic, groupsAll, state.trash],
  );
  const list = useMemo(
    () =>
      filterWords(base, filter)
        .filter((w) => !topicSet || topicSet.has(w.id))
        .filter((w) => rank === "all" || !meta.ready || meta(w).level.key === rank)
        .filter(
          (w) =>
            kind === "all" ||
            kind === "trash" ||
            (kind === "star" && state.stars?.[w.id]) ||
            (kind === "shared" && w.sharedSources?.length > 1) ||
            kind === status(state.srs[w.id]),
        ),
    [base, filter, topicSet, rank, meta, kind, state.stars, state.srs],
  );
  const size = sizes[view];
  const pages = Math.max(1, Math.ceil(list.length / size));
  const pg = Math.min(page, pages - 1);
  useEffect(() => P(0), [filter, kind, topic, rank, view, size]);
  // Đổi giữa thùng rác và danh sách thường thì bỏ các từ đã chọn (thao tác khác nghĩa nhau).
  useEffect(() => setPicked(new Map()), [inTrash]);
  const star = (w) =>
    update((s) => ({ ...s, stars: { ...s.stars, [w.id]: !s.stars?.[w.id] } }));
  const visible = useMemo(() => list.slice(pg * size, pg * size + size), [list, pg, size]);
  const items = useMemo(() => visible.map((w) => ({ w, m: meta(w) })), [visible, meta]);
  const changeView = (v) => (setView(v), store.set("ets-vocab-view", v));
  const pick = (w) =>
    setPicked((m) => {
      const n = new Map(m);
      n.has(w.id) ? n.delete(w.id) : n.set(w.id, w);
      return n;
    });
  const pickMany = (arr) => setPicked((m) => new Map([...m, ...arr.map((w) => [w.id, w])]));
  const applyPicked = () => {
    const arr = [...picked.values()];
    (inTrash ? restoreWords : trashWords)(arr);
    setPicked(new Map());
  };
  const pager = (
    <Pager
      page={pg}
      pages={pages}
      total={list.length}
      size={size}
      sizes={PAGE_SIZES[view]}
      onPage={P}
      onSize={(n) => setSizes((s) => ({ ...s, [view]: n }))}
    />
  );
  return (
    <div className="rp">
      <Journey words={words} state={state} start={start} topic={topic} onTopic={T} />
      <WatchPanel words={words} start={start} onOpen={D} />
      <section className="realm-card rp-list wl" aria-labelledby="vb-library">
        <div className="rp-list-head">
          <h2 id="vb-library">
            <BookOpen size={21} /> Thư viện từ vựng <span className="wl-count">{words.length.toLocaleString("vi-VN")}</span>
          </h2>
          <button
            className={"realm-sub wl-tool" + (focus ? " on" : "")}
            aria-pressed={focus}
            onClick={() => H(!focus)}
          >
            {focus ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        {inTrash ? (
          <div className="realm-sub is-no wl-trash-note">
            <Trash2 size={18} />
            <p>
              <b>Thùng rác</b>
            </p>
            <button type="button" className="rp-row-go" disabled={!trashList.length} onClick={() => restoreWords(trashList)}>
              <Undo2 size={14} /> Khôi phục tất cả ({trashList.length})
            </button>
          </div>
        ) : topic && groupsAll.has(topic) ? (
          <TopicPanel key={topic} tkey={topic} words={words} list={topicActive} state={state} start={start} open={D} />
        ) : (
null
        )}
        <SelectBar filter={filter} setFilter={F} poses={poses} tests={vocabTests} />
        <div className="wl-filters">
          <RarityStrip counts={rankCounts} ready={meta.ready} value={rank} onChange={R} />
          <div className="wl-right">
            <SelectToggle
              on={selecting}
              onChange={(v) => {
                setSelecting(v);
                if (!v) setPicked(new Map());
              }}
            />
            <ViewToggle value={view} onChange={changeView} />
          </div>
        </div>
        <div className="wl-status" role="group" aria-label="Trạng thái học">
          {[
            ["all", "Tất cả", AllIco],
            ["new", "Chưa học", SparkIco],
            ["review", "Cần ôn", ReviewIco],
            ["known", "Đã thuộc", KnownIco],
            ["star", "Từ khó", Star],
            ["shared", "Trùng giữa các bộ", SharedIco],
          ].map(([key, label, I]) => (
            <button
              key={key}
              aria-pressed={kind === key}
              aria-label={label}
              title={label}
              className={kind === key ? "on" : ""}
              onClick={() => K(key)}
            >
              <I size={15} />
              {kind === key && <span>{label}</span>}
            </button>
          ))}
          <button
            className={"wl-trash-tab" + (inTrash ? " on" : "")}
            aria-pressed={inTrash}
            title="Thùng rác"
            aria-label="Thùng rác"
            onClick={() => K("trash")}
          >
            <Trash2 size={15} />
            {inTrash && <span>Thùng rác</span>}
            {trashList.length > 0 && <b>{trashList.length}</b>}
          </button>
          <span title="Số từ phù hợp">{list.length.toLocaleString("vi-VN")}</span>
        </div>
        {pager}
        {inTrash && !trashList.length ? (
          <div className="wl-empty">
            <Trash2 size={32} />
            <h3>Thùng rác đang trống</h3>
            
          </div>
        ) : view === "cards" ? (
          <Roster
            items={items}
            topicByWord={topicByWord}
            state={state}
            inTrash={inTrash}
            selecting={selecting}
            picked={picked}
            onPick={pick}
            onStar={star}
            onStudy={(w) => start("flash", [w])}
            onOpen={D}
            onTrash={trashWords}
            onRestore={restoreWords}
          />
        ) : (
          <>
            <div className="vr-list">
              {visible.map((w) => (
                <article
                  className={"realm-sub vr" + (selecting ? " is-selecting" : "") + (picked.has(w.id) ? " on" : "")}
                  key={w.id}
                  onClick={(e) => {
                    if (e.target.closest("button")) return;
                    selecting ? pick(w) : D(w);
                  }}
                >
                  {selecting && (
                    <span className="vr-check" aria-hidden="true">
                      {picked.has(w.id) && <Check size={14} strokeWidth={3.2} />}
                    </span>
                  )}
                  <div className="vr-id">
                    <Ring value={meta(w).score} label size={45} />
                    <div>
                      <div className="vr-line">
                        <button className="vr-word" onClick={() => (selecting ? pick(w) : D(w))}>
                          {w.w}
                        </button>
                        <Pronounce word={w.w} />
                        <span className={"pos-badge pos-" + (w.pos || "").replace(/[^a-z]/g, "").slice(0, 3)}>
                          {w.pos || "từ"}
                        </span>
                      </div>
                      <span className="ipa">{w.ipa || ""}</span>
                      <small>
                        {names.list(w.tests)} · Part {w.parts.join(", ")}
                      </small>
                    </div>
                  </div>
                  <div className="vr-mean">
                    <SharedWordBadge word={w} />
                    <FocusMeaning meaning={w.vi} hidden={focus} />
                    <Example word={w} />
                    {w.fam && <small>Họ từ: {w.fam}</small>}
                  </div>
                  <div className="vr-act">
                    <IconButton
                      aria-label={"Gắn sao " + w.w}
                      aria-pressed={!!state.stars?.[w.id]}
                      onClick={() => star(w)}
                    >
                      <Star
                        size={18}
                        className={state.stars?.[w.id] ? "starred" : ""}
                        fill={state.stars?.[w.id] ? "currentColor" : "none"}
                      />
                    </IconButton>
                    {inTrash ? (
                      <button
                        className="rp-row-go"
                        title="Khôi phục từ này"
                        aria-label={"Khôi phục " + w.w}
                        onClick={() => restoreWords([w])}
                      >
                        <Undo2 size={14} /> <span>Khôi phục</span>
                      </button>
                    ) : (
                      <>
                        <button
                          className="icon-button"
                          title={"Học nhanh " + w.w}
                          aria-label={"Học nhanh " + w.w}
                          onClick={() => start("flash", [w])}
                        >
                          <ArrowUpRight size={17} />
                        </button>
                        <IconButton
                          className="icon-button vr-trash"
                          title="Không cần ôn từ này nữa"
                          aria-label={"Chuyển " + w.w + " vào thùng rác"}
                          onClick={() => trashWords([w])}
                        >
                          <Trash2 size={16} />
                        </IconButton>
                      </>
                    )}
                    <span className="vr-status" data-status={status(state.srs[w.id])}>
                      {labels[status(state.srs[w.id])]}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
        {!list.length && !(inTrash && !trashList.length) && (
          <div className="wl-empty">
            <SearchIcon />
            <h3>Chưa tìm thấy từ phù hợp</h3>
            <p>Thử thay đổi từ khóa hoặc bộ lọc của bạn.</p>
            <button
              className="rp-row-go"
              onClick={() => {
                F({});
                K("all");
                T("");
                R("all");
              }}
            >
              Đặt lại bộ lọc
            </button>
          </div>
        )}
        {selecting && (
          <SelectionBar
            count={picked.size}
            pageCount={visible.length}
            total={list.length}
            inTrash={inTrash}
            onPage={() => pickMany(visible)}
            onAll={() => pickMany(list)}
            onClear={() => setPicked(new Map())}
            onApply={applyPicked}
          />
        )}
        {list.length > size && pager}
      </section>
      {selected && (
        <WordDetail
          word={selected}
          state={state}
          update={update}
          close={() => D(null)}
        />
      )}
    </div>
  );
}
function SearchIcon() {
  return <BookOpen size={32} />;
}
export const Vocabulary = VocabListView;
export function WordDetail({ word: w, state, update, close }) {
  const ref = useRef();
  useEffect(() => {
    const prev = document.activeElement;
    ref.current.showModal();
    return () => prev?.focus();
  }, []);
  return (
    <dialog
      ref={ref}
      className="realm-pop word-dialog"
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="flex justify-between items-center">
        <span className="eyebrow">CHI TIẾT TỪ VỰNG</span>
        <span className="word-dialog-tools">
          {state.trash?.[w.id] ? (
            <button
              type="button"
              className="rp-row-go"
              onClick={() => {
                restoreWords([w]);
                close();
              }}
            >
              <Undo2 size={14} /> Khôi phục từ này
            </button>
          ) : (
            <button
              type="button"
              className="ses-danger"
              title="Từ sẽ không xuất hiện trong thẻ ghi nhớ, kiểm tra và lịch học nữa"
              onClick={() => {
                trashWords([w]);
                close();
              }}
            >
              <Trash2 size={14} /> Không cần ôn từ này nữa
            </button>
          )}
          <IconButton aria-label="Đóng chi tiết" onClick={close}>
            <X />
          </IconButton>
        </span>
      </div>
      <div className="wd-head">
        <div className="wd-head-text">
          <h2>
            {w.w}{" "}
            <IconButton aria-label="Phát âm" onClick={() => say(w.w)}>
              <Volume2 />
            </IconButton>
          </h2>
          <p>
            {w.pos} · {w.ipa || "Chưa có phiên âm IPA trong dữ liệu gốc"}
          </p>
          <SharedWordBadge word={w} />
          <h3>Nghĩa tiếng Việt</h3>
          <p>{w.vi}</p>
        </div>
        <Suspense fallback={null}>
          <WordStage word={w} active />
        </Suspense>
      </div>
      <h3>Ví dụ</h3>
      <p>{w.ex || "Chưa có ví dụ trong dữ liệu gốc."}</p>
      {w.exVi && <p className="example-translation">{w.exVi}</p>}
      {(w.sourceExamples || w.examples || []).length > 1 && (
        <details className="source-examples">
          <summary>
            Xem đầy đủ {(w.sourceExamples || w.examples).length} ví dụ theo
            nguồn
          </summary>
          {(w.sourceExamples || w.examples).map((ex, i) => (
            <div key={i}>
              <small>{ex.src}</small>
              <p>{ex.ex}</p>
              {ex.vi && <p className="example-translation">{ex.vi}</p>}
            </div>
          ))}
        </details>
      )}
      {w.listen?.length > 0 && (
        <>
          <h3>Gặp trong bài nghe</h3>
          <p className="listen-links">
            {w.listen.slice(0, 8).map((id) => {
              const info = parseItemId(id);
              return (
                <a key={id} href={`#/listening?id=${id}&tab=vocab`} title="Mở bài nghe">
                  <Headphones size={13} /> {names.label(info.test)} · Câu {info.label}
                </a>
              );
            })}
          </p>
        </>
      )}
      <h3>Câu trong đề chứa từ này</h3>
      <SentenceList word={w} limit={5} />
      <h3>Họ từ / Word family</h3>
      <p>{w.fam || "Chưa có dữ liệu họ từ."}</p>
      <h3>Đồng nghĩa TOEIC</h3>
      <p>{w.syn || "Chưa có dữ liệu đồng nghĩa."}</p>
      {w.ant && (
        <>
          <h3>Trái nghĩa</h3>
          <p>{w.ant}</p>
        </>
      )}
      {w.col?.length > 0 && (
        <>
          <h3>Cụm hay gặp</h3>
          {w.col.map(([en, vi]) => (
            <p key={en}>
              <b lang="en">{en}</b> · {vi}
            </p>
          ))}
        </>
      )}
      {w.tip && (
        <>
          <h3>Mẹo dùng từ</h3>
          <p>{w.tip}</p>
        </>
      )}
      <label className="block mt-5">
        Ghi chú cá nhân
        <textarea
          className="w-full mt-2"
          rows={4}
          value={state.notes?.[w.id] || ""}
          onChange={(e) =>
            update((s) => ({
              ...s,
              notes: { ...s.notes, [w.id]: e.target.value },
            }))
          }
          placeholder="Mẹo ghi nhớ, ngữ cảnh sử dụng…"
        />
      </label>
      <small>Ghi chú được lưu tự động trên trình duyệt.</small>
    </dialog>
  );
}
