import React, { Suspense, useState, useEffect, useRef, useMemo } from "react";
import {
  Star,
  X,
  ChevronLeft,
  ChevronRight,
  Layers,
  Sparkles,
  ArrowUpRight,
  EyeOff,
  Eye,
  Volume2,
  ArrowRight,
  CheckCircle2,
  BookOpen,
  Clock3,
  Trash2,
  Undo2,
  Check,
  Sparkles as SparkIco,
  RotateCcw as ReviewIco,
  CheckCircle2 as KnownIco,
  Copy as SharedIco,
  LayoutList as AllIco,
  Headphones,
} from "lucide-react";
import { status, SAMPLE_WORDS } from "./model.js";
import { useMastery } from "./use-mastery.js";
import { SentenceList } from "./SentenceList.jsx";
import { LEVELS } from "./exposure.js";
// hình động minh hoạ nghĩa (Two.js nặng → tải lười, dùng chung với thẻ ghi nhớ)
const WordStage = React.lazy(() => import("./WordStage.jsx"));
import { TOPICS, OTHER, groupByTopic, topicMeta } from "./topics.js";
import { availableTests } from "./SourceSwitcher.jsx";
import { RoleStrip, RarityStrip, SelectBar, ViewToggle, Pager, Roster, SelectToggle, SelectionBar } from "./WordSelect.jsx";
import { trashedWords, trashWords, restoreWords } from "./trash.js";
import { parseItemId } from "./listen/vocab-merge.js";
import { TopicPanel } from "./Topics.jsx";
import { WatchPanel } from "./WatchPanel.jsx";
import { Lottie } from "./lottie.jsx";
import "./vocab-tree.css";
import {
  SharedWordBadge,
  say,
  labels,
  IconButton,
  Title,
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
// Mộc: icon của thẻ "Đã thuộc" là cây Lottie mọc theo vốn từ (căn bậc hai để vài chục từ đầu đã thấy cây nhú).
function Progress({ words, state }) {
  const counts = { new: 0, review: 0, known: 0 };
  words.forEach((w) => counts[status(state.srs[w.id])]++);
  const grow = 0.5 + 0.5 * Math.sqrt((counts.known + 0.35 * counts.review) / (words.length || 1));
  return (
    <section className="hub-stats">
      {[
        ["new", "Chưa học", BookOpen],
        ["review", "Đang ôn tập", Clock3],
        ["known", "Đã thuộc", null],
      ].map(([key, title, Icon]) => (
        <div className={`hub-stat ${key}-stat`} key={key}>
          {Icon ? (
            <span className="stat-icon">
              <Icon size={20} />
            </span>
          ) : (
            <span className="stat-icon stat-tree">
              <Lottie name="tree" progress={grow} growMs={1800} viewBox="90 180 543 880" label="Cây từ vựng" />
            </span>
          )}
          <div>
            <span>{title}</span>
            <strong>
              {counts[key].toLocaleString("vi-VN")}
              <small>từ</small>
            </strong>
          </div>
          <div className="stat-bottom-line">
            <i
              style={{
                width: `${words.length ? (counts[key] / words.length) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
      ))}
    </section>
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
  const topicList = useMemo(() => [...TOPICS, OTHER], []);
  const topicByWord = useMemo(() => {
    const m = new Map();
    for (const [k, arr] of groupsAll) {
      const t = topicMeta(k);
      for (const w of arr) m.set(w.id, t);
    }
    return m;
  }, [groupsAll]);
  const topicCounts = useMemo(() => {
    const c = {};
    for (const w of base) {
      const k = topicByWord.get(w.id)?.key;
      if (k) c[k] = (c[k] || 0) + 1;
    }
    return c;
  }, [base, topicByWord]);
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
    <>
      <div className="heading-with-action">
        <Title title="Từ vựng" />
        <button
          className="primary"
          disabled={!list.length || inTrash}
          onClick={() => start("flash", list.slice(0, 20))}
        >
          <Layers size={17} /> Học nhanh {inTrash ? 0 : Math.min(20, list.length)} từ{" "}
          <ArrowRight size={16} />
        </button>
      </div>
      <WatchPanel words={words} start={start} onOpen={D} />
      <Progress words={words} state={state} />
      <section className="vocabulary-collection ws">
        <div className="ws-head">
          <div>
            <h2>
              Thư viện từ vựng <span className="ws-count">{words.length.toLocaleString("vi-VN")}</span>
            </h2>
          </div>
          <button
            className={"focus-toggle " + (focus ? "active" : "")}
            aria-pressed={focus}
            onClick={() => H(!focus)}
          >
            {focus ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        <RoleStrip topics={topicList} counts={topicCounts} total={base.length} value={topic} onChange={T} />
        {inTrash ? (
          <div className="ws-trash-note">
            <Trash2 size={18} />
            <p>
              <b>Thùng rác</b>
            </p>
            <button type="button" disabled={!trashList.length} onClick={() => restoreWords(trashList)}>
              <Undo2 size={14} /> Khôi phục tất cả ({trashList.length})
            </button>
          </div>
        ) : topic && groupsAll.has(topic) ? (
          <TopicPanel key={topic} tkey={topic} words={words} list={topicActive} state={state} start={start} open={D} />
        ) : (
null
        )}
        <SelectBar filter={filter} setFilter={F} poses={poses} tests={availableTests} />
        <div className="ws-filters">
          <RarityStrip counts={rankCounts} ready={meta.ready} value={rank} onChange={R} />
          <div className="ws-right">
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
        <div className="ws-status" role="group" aria-label="Trạng thái học">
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
              className={"ws-st " + (kind === key ? "on" : "")}
              onClick={() => K(key)}
            >
              <I size={15} />
              {kind === key && <span>{label}</span>}
            </button>
          ))}
          <button
            className={"ws-trash-tab " + (inTrash ? "on" : "")}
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
          <div className="empty-state ws-trash-empty">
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
            <div className="word-row-list">
              {visible.map((w) => (
                <article
                  className={
                    "vocabulary-row " +
                    (w.sharedSources?.length > 1 ? "shared-word-row " : "") +
                    (selecting ? "is-selecting " : "") +
                    (picked.has(w.id) ? "is-picked" : "")
                  }
                  key={w.id}
                  onClick={(e) => {
                    if (e.target.closest("button")) return;
                    selecting ? pick(w) : D(w);
                  }}
                >
                  {selecting && (
                    <span className="row-check" aria-hidden="true">
                      {picked.has(w.id) && <Check size={14} strokeWidth={3.2} />}
                    </span>
                  )}
                  <div className="word-identity">
                    <Ring value={meta(w).score} label size={45} />
                    <div>
                      <div className="word-line">
                        <button className="word-link" onClick={() => (selecting ? pick(w) : D(w))}>
                          {w.w}
                        </button>
                        <Pronounce word={w.w} />
                        <span className={"pos-badge pos-" + (w.pos || "").replace(/[^a-z]/g, "").slice(0, 3)}>
                          {w.pos || "từ"}
                        </span>
                      </div>
                      <span className="ipa">{w.ipa || ""}</span>
                      <small className="source-tag">
                        Test {w.tests.join(", ")} <i /> Part {w.parts.join(", ")}
                      </small>
                    </div>
                  </div>
                  <div className="word-meaning">
                    <SharedWordBadge word={w} />
                    <FocusMeaning meaning={w.vi} hidden={focus} />
                    <Example word={w} />
                    {w.fam && <small className="family-preview">Họ từ: {w.fam}</small>}
                  </div>
                  <div className="word-actions">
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
                        className="restore-word"
                        title="Khôi phục từ này"
                        aria-label={"Khôi phục " + w.w}
                        onClick={() => restoreWords([w])}
                      >
                        <Undo2 size={14} /> <span className="rw-text">Khôi phục</span>
                      </button>
                    ) : (
                      <>
                        <button
                          className="quick-word"
                          title={"Học nhanh " + w.w}
                          aria-label={"Học nhanh " + w.w}
                          onClick={() => start("flash", [w])}
                        >
                          <ArrowUpRight size={17} />
                        </button>
                        <IconButton
                          className="icon-button trash-word"
                          title="Không cần ôn từ này nữa"
                          aria-label={"Chuyển " + w.w + " vào thùng rác"}
                          onClick={() => trashWords([w])}
                        >
                          <Trash2 size={16} />
                        </IconButton>
                      </>
                    )}
                    <span className={"word-status " + status(state.srs[w.id])}>
                      {labels[status(state.srs[w.id])]}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
        {!list.length && !(inTrash && !trashList.length) && (
          <div className="empty-state">
            <SearchIcon />
            <h3>Chưa tìm thấy từ phù hợp</h3>
            <p>Thử thay đổi từ khóa hoặc bộ lọc của bạn.</p>
            <button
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
    </>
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
      className="word-dialog"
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
              className="dialog-trash restore"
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
              className="dialog-trash"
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
                  <Headphones size={13} /> Test {info.test} · Câu {info.label}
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
