import React, { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import {
  Search,
  X,
  BookOpen,
  Languages,
  LoaderCircle,
  ArrowRight,
  Volume2,
  History,
  Trash2,
  Download,
  Pause,
  Play,
  Globe,
  HelpCircle,
  Timer,
  Lock,
  CalendarDays,
} from "lucide-react";
import { lookupWords, real, say, SharedWordBadge } from "./shared.jsx";
import { names } from "./test-label.js";
import { searchLibrary, lookupTerm, translateOnline } from "./lookup-model.js";
import { bumpLookup } from "./watch.js";
import {
  readLog,
  onLogChange,
  logLookup,
  removeEntry,
  clearLog,
  setLogEnabled,
  setDailyLimit,
  quota,
  spendQuota,
  logStats,
  dayLabel,
  exportCSV,
} from "./lookup-log.js";
import { play } from "./sound.js";

const SRC_ICON = { library: BookOpen, translation: Globe, missing: HelpCircle };
const SRC_NAME = { library: "Thư viện", translation: "Dịch online", missing: "Không thấy" };
const time = (t) => new Date(t).toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });

function HistoryTab({ onPick }) {
  const [log, setLog] = useState(readLog);
  const [filter, setFilter] = useState("");
  const [src, setSrc] = useState("all");
  const [confirm, setConfirm] = useState(false);
  useEffect(() => onLogChange(() => setLog(readLog())), []);
  const stats = useMemo(() => logStats(log.entries), [log]);
  const q = quota();
  const list = useMemo(() => {
    const f = filter.trim().toLowerCase();
    return log.entries.filter(
      (e) => (src === "all" || (src === "exam" ? e.ctx?.kind === "exam" : e.src === src)) && (!f || e.q.includes(f) || (e.vi || "").toLowerCase().includes(f)),
    );
  }, [log, filter, src]);
  const groups = useMemo(() => {
    const m = new Map();
    for (const e of list.slice(0, 400)) {
      const k = dayLabel(e.t);
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(e);
    }
    return [...m];
  }, [list]);
  const FILTERS = [
    ["all", Search, "Tất cả", stats.total],
    ["library", BookOpen, "Thư viện", stats.library],
    ["translation", Globe, "Dịch online", stats.online],
    ["missing", HelpCircle, "Không thấy", stats.missing],
    ["exam", Timer, "Khi làm đề", stats.exam],
  ];
  return (
    <div className="lk-history">
      <div className="lk-stats">
        <span title="Lượt tra hôm nay">
          <CalendarDays size={15} /> <b>{stats.today}</b>
        </span>
        <span title="Lượt dịch online hôm nay / hạn mức" className={q.left ? "" : "warn"}>
          <Globe size={15} /> <b>{q.used}</b>/
          <input
            type="number"
            min="0"
            max="1000"
            aria-label="Hạn mức dịch online mỗi ngày"
            title="Hạn mức dịch online mỗi ngày (0 = tắt)"
            value={log.limit}
            onChange={(e) => setDailyLimit(e.target.value)}
          />
        </span>
        <span className="lk-tools">
          <button
            className="icon-btn"
            title={log.enabled ? "Tạm dừng ghi lịch sử" : "Tiếp tục ghi lịch sử"}
            aria-label={log.enabled ? "Tạm dừng ghi lịch sử" : "Tiếp tục ghi lịch sử"}
            aria-pressed={!log.enabled}
            onClick={() => setLogEnabled(!log.enabled)}
          >
            {log.enabled ? <Pause size={16} /> : <Play size={16} />}
          </button>
          <button className="icon-btn" title="Xuất CSV" aria-label="Xuất lịch sử ra CSV" disabled={!log.entries.length} onClick={exportCSV}>
            <Download size={16} />
          </button>
          <button
            className={"icon-btn" + (confirm ? " danger" : "")}
            title={confirm ? "Bấm lần nữa để xóa hết" : "Xóa toàn bộ lịch sử"}
            aria-label="Xóa toàn bộ lịch sử"
            disabled={!log.entries.length}
            onClick={() => {
              if (!confirm) {
                setConfirm(true);
                setTimeout(() => setConfirm(false), 2500);
                return;
              }
              clearLog();
              play("delete");
              setConfirm(false);
            }}
          >
            <Trash2 size={16} />
          </button>
        </span>
      </div>
      {!log.enabled && (
        <p className="realm-sub is-warn lk-paused">
          <Pause size={13} /> Đang tạm dừng ghi
        </p>
      )}
      <div className="lk-filter">
        <label className="lk-search-mini">
          <Search size={14} />
          <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Lọc" aria-label="Lọc lịch sử" />
        </label>
        <div className="seg" role="tablist" aria-label="Nguồn">
          {FILTERS.map(([k, Icon, name, n]) => (
            <button key={k} role="tab" aria-selected={src === k} className={src === k ? "on" : ""} title={`${name} · ${n}`} aria-label={name} onClick={() => setSrc(k)}>
              <Icon size={14} />
              <small>{n}</small>
            </button>
          ))}
        </div>
      </div>
      <div className="lk-list">
        {!groups.length ? (
          <div className="lk-empty">
            <History size={28} />
          </div>
        ) : (
          groups.map(([day, items]) => (
            <section key={day}>
              <h4>{day}</h4>
              <ul className="realm-sub">
                {items.map((e) => {
                  const Icon = SRC_ICON[e.src] || Search;
                  return (
                    <li key={e.id}>
                      <button className="lk-row" onClick={() => onPick(e.q)} title={SRC_NAME[e.src]}>
                        <span className={"lk-src " + e.src}>
                          <Icon size={14} />
                        </span>
                        <span className="lk-term">
                          <b>{e.q}</b>
                          {e.vi && <small>{e.vi}</small>}
                        </span>
                        {e.ctx?.kind === "exam" && (
                          <span className="lk-ctx" title={`Khi làm đề · ${e.ctx.label}`}>
                            <Timer size={13} />
                          </span>
                        )}
                        {e.n > 1 && <em>×{e.n}</em>}
                        <time>{time(e.t)}</time>
                      </button>
                      <button
                        className="icon-btn lk-del"
                        aria-label={`Xóa ${e.q} khỏi lịch sử`}
                        onClick={() => {
                          removeEntry(e.id);
                          play("delete");
                        }}
                      >
                        <X size={14} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          ))
        )}
      </div>
    </div>
  );
}

export function WordLookup() {
  const [open, O] = useState(false),
    [tab, setTab] = useState("search"),
    [query, Q] = useState(""),
    [result, R] = useState(null),
    [loading, L] = useState(false),
    [error, E] = useState(""),
    [selection, S] = useState(null),
    [locked, setLocked] = useState(false),
    [recent, setRecent] = useState(() => readLog().entries.slice(0, 10));
  const dialog = useRef(),
    input = useRef(),
    abort = useRef(),
    focus = useRef();
  const launch = (text = "") => {
    focus.current = document.activeElement;
    setLocked(!!window.ETS_LOOKUP_LOCK);
    if (window.ETS_LOOKUP_LOCK) play("warn");
    else play("open");
    setTab("search");
    Q(text);
    R(text ? { ...searchLibrary(text, lookupWords), source: "local-search" } : null);
    E("");
    S(null);
    setRecent(readLog().entries.slice(0, 10));
    O(true);
  };
  useEffect(() => {
    const trigger = (e) => launch(e.detail?.term || "");
    const key = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        launch();
      }
    };
    const selected = (e) => {
      if (window.ETS_LOOKUP_LOCK) return S(null);
      if (e.target.closest("input,textarea,select,button,dialog,.ets-dropdown-menu")) return;
      const text = window.getSelection()?.toString().trim();
      if (!text || text.length > 120 || !e.target.closest("main")) {
        S(null);
        return;
      }
      const range = window.getSelection().getRangeAt(0).getBoundingClientRect();
      S({
        text,
        x: Math.max(12, Math.min(range.left, innerWidth - 180)),
        y: range.bottom + 8,
      });
    };
    document.addEventListener("keydown", key);
    document.addEventListener("mouseup", selected);
    addEventListener("ets-lookup", trigger);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("mouseup", selected);
      removeEventListener("ets-lookup", trigger);
      abort.current?.abort();
    };
  }, []);
  useEffect(() => {
    if (open) {
      dialog.current.showModal();
      input.current?.focus();
    }
  }, [open]);
  const close = () => {
    abort.current?.abort();
    abort.current = null;
    O(false);
    L(false);
    play("close");
    focus.current?.focus?.({ preventScroll: true });
  };
  const localSearch = (value) => {
    abort.current?.abort();
    abort.current = null;
    Q(value);
    R(value ? { ...searchLibrary(value, lookupWords), source: "local-search" } : null);
    L(false);
    E("");
  };
  const q = quota();
  const translate = async () => {
    if (!q.left) {
      E(q.limit ? `Đã dùng hết ${q.limit} lượt dịch online hôm nay.` : "Dịch online đang tắt (hạn mức = 0).");
      play("warn");
      return;
    }
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    L(true);
    E("");
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const found = await lookupTerm(query, lookupWords, {
        translate: translateOnline,
        signal: controller.signal,
      });
      if (!controller.signal.aborted) {
        R(found);
        if (found.source === "translation") {
          spendQuota();
          logLookup({ q: query, src: "translation", vi: found.translation });
          play("select");
        }
      }
    } catch (e) {
      if (abort.current === controller) {
        E(controller.signal.aborted ? "Kết nối quá lâu. Thử lại sau." : e.message);
        play("wrong");
      }
    } finally {
      clearTimeout(timer);
      if (abort.current === controller) L(false);
    }
  };
  const word = result?.exact?.[0];
  // Ghi lượt tra khi từ tìm thấy được giữ trên màn hình ≥1,2 giây (tránh ghi khi đang gõ dở).
  useEffect(() => {
    if (!open || !word) return;
    const t = setTimeout(() => {
      bumpLookup(word.id);
      logLookup({ q: word.w, src: "library", wordId: word.id, vi: word.vi });
    }, 1200);
    return () => clearTimeout(t);
  }, [open, word?.id]);
  const submit = (e) => {
    e.preventDefault();
    const r = { ...searchLibrary(query, lookupWords), source: "local-search" };
    R(r);
    if (!r.exact.length && query.trim()) logLookup({ q: query, src: "missing" });
  };
  return (
    <>
      {selection &&
        createPortal(
          <button
            className="selection-lookup realm-pop"
            style={{
              left: selection.x,
              top: Math.min(selection.y, innerHeight - 50),
            }}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => launch(selection.text)}
            aria-label={`Tra “${selection.text}”`}
          >
            <Search size={14} /> {selection.text.length > 20 ? selection.text.slice(0, 20) + "…" : selection.text}
          </button>,
          document.body,
        )}
      {open &&
        createPortal(
          <dialog
            ref={dialog}
            className="realm-pop lookup-dialog lk"
            onCancel={(e) => {
              e.preventDefault();
              close();
            }}
            onClick={(e) => {
              if (e.target === dialog.current) close();
            }}
            aria-label="Tra từ"
          >
            <header className="lk-head">
              <div className="seg" role="tablist" aria-label="Tra từ">
                <button role="tab" aria-selected={tab === "search"} className={tab === "search" ? "on" : ""} onClick={() => setTab("search")} title="Tra từ">
                  <Search size={16} />
                </button>
                <button role="tab" aria-selected={tab === "history"} className={tab === "history" ? "on" : ""} onClick={() => setTab("history")} title="Lịch sử tra từ" disabled={locked}>
                  <History size={16} />
                </button>
              </div>
              <button className="icon-btn" aria-label="Đóng" onClick={close}>
                <X size={18} />
              </button>
            </header>
            {locked ? (
              <div className="lk-locked">
                <Lock size={30} />
                <b>Đang thi thật</b>
                <p>Tra từ đã khóa cho đến khi nộp bài.</p>
              </div>
            ) : tab === "history" ? (
              <HistoryTab
                onPick={(t) => {
                  setTab("search");
                  localSearch(t);
                }}
              />
            ) : (
              <>
                <form className="lookup-search" onSubmit={submit}>
                  <Search size={18} />
                  <input
                    ref={input}
                    aria-label="Từ cần tra"
                    value={query}
                    maxLength={120}
                    placeholder="Tra từ…"
                    onChange={(e) => localSearch(e.target.value)}
                  />
                  {query && (
                    <button type="button" className="icon-btn" aria-label="Xóa ô tra" onClick={() => localSearch("")}>
                      <X size={15} />
                    </button>
                  )}
                </form>
                <div className="lookup-results" aria-live="polite">
                  {!query.trim() ? (
                    recent.length ? (
                      <div className="lk-recent">
                        <h4>
                          <History size={13} /> Gần đây
                        </h4>
                        <div>
                          {recent.map((e) => {
                            const Icon = SRC_ICON[e.src] || Search;
                            return (
                              <button key={e.id} onClick={() => localSearch(e.q)}>
                                <Icon size={12} /> {e.q}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : (
                      <div className="lookup-empty">
                        <BookOpen size={30} />
                        <b>{real.length.toLocaleString("vi-VN")}</b>
                      </div>
                    )
                  ) : word ? (
                    <>
                      <div className="lookup-word-title">
                        <h3>{word.w}</h3>
                        <button aria-label={`Nghe ${word.w}`} onClick={() => say(word.w)}>
                          <Volume2 size={18} />
                        </button>
                        <span>{word.pos}</span>
                        <span className="lk-src library" title="Có trong thư viện">
                          <BookOpen size={13} />
                        </span>
                      </div>
                      {word.ipa && <p className="lookup-ipa">{word.ipa}</p>}
                      <SharedWordBadge word={word} />
                      <p className="lookup-meaning">{word.vi}</p>
                      {word.ex && <blockquote className="realm-sub">{word.ex}</blockquote>}
                      {word.fam && (
                        <p>
                          <b>Họ từ</b> {word.fam}
                        </p>
                      )}
                      {word.syn && (
                        <p>
                          <b>≈</b> {word.syn}
                        </p>
                      )}
                      <small className="lk-meta">
                        {names.list(word.tests)} · Part {word.parts.join(", ")}
                        {word.elsewhere && " · Đã có trong kho ETS 2026"}
                      </small>
                    </>
                  ) : (
                    <>
                      {result?.related?.length > 0 && (
                        <div className="realm-sub lookup-related">
                          {result.related.map((w) => (
                            <button key={w.id} onClick={() => localSearch(w.w)}>
                              <BookOpen size={13} />
                              <b>{w.w}</b>
                              <small>{w.vi}</small>
                              <ArrowRight size={13} />
                            </button>
                          ))}
                        </div>
                      )}
                      {result?.source === "translation" ? (
                        <div className="realm-sub online-translation">
                          <span>
                            <Globe size={14} /> {query.trim()}
                          </span>
                          <h3>{result.translation}</h3>
                        </div>
                      ) : (
                        <div className="lookup-online">
                          <button className="lookup-translate" disabled={loading || !query.trim()} onClick={translate}>
                            {loading ? <LoaderCircle className="spin" size={16} /> : <Languages size={16} />}
                            {loading ? "Đang dịch…" : "Dịch online"}
                            <small title="Lượt dịch online hôm nay / hạn mức">
                              {q.used}/{q.limit}
                            </small>
                          </button>
                        </div>
                      )}
                    </>
                  )}
                  {error && (
                    <p role="alert" className="realm-sub is-no lookup-error">
                      {error}
                    </p>
                  )}
                </div>
              </>
            )}
          </dialog>,
          document.body,
        )}
    </>
  );
}
