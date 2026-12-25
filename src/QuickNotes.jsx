import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { NotebookPen, X, Trash2, Pencil, Check, Download, Copy, Search, FileText, Braces, ArrowDownUp, ChevronDown, StickyNote } from "lucide-react";
import "./pop.css";

const KEY = "ets-quick-notes-v1";
const PROGRESS_KEY = window.ETS_PROGRESS_KEY || "ets-reading-2026-v1";

const read = () => {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
// Ghi chú gắn với từng từ vựng (nút "Ghi chú cá nhân" trong chi tiết từ) nằm trong dữ liệu tiến độ.
const readWordNotes = () => {
  try {
    const n = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}").notes || {};
    return Object.entries(n)
      .filter(([, t]) => String(t || "").trim())
      .map(([word, text]) => ({ word, text: String(text).trim() }))
      .sort((a, b) => a.word.localeCompare(b.word));
  } catch {
    return [];
  }
};
const pad = (n) => String(n).padStart(2, "0");
const stamp = (t) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
const dayLabel = (t) => {
  const k = (x) => stamp(x).slice(0, 10);
  if (k(t) === k(Date.now())) return "Hôm nay";
  if (k(t) === k(Date.now() - 864e5)) return "Hôm qua";
  return k(t).split("-").reverse().join("/");
};
const split = (text) => {
  const [first, ...rest] = text.trim().split("\n");
  return { title: first, body: rest.join("\n").trim() };
};
const dayStamp = () => stamp(Date.now()).slice(0, 10);

function toMarkdown(notes, wordNotes) {
  const out = [`# Ghi chú TOEIC Lab — ${dayStamp()}`, ""];
  if (notes.length) {
    out.push("## Ghi chú nhanh", "");
    for (const n of notes) out.push(`### ${stamp(n.at)}`, "", n.text.trim(), "");
  }
  if (wordNotes.length) {
    out.push("## Ghi chú từ vựng", "");
    for (const n of wordNotes) out.push(`- **${n.word}**: ${n.text.replace(/\n+/g, " ")}`);
    out.push("");
  }
  return out.join("\n");
}
function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type: `${type};charset=utf-8` }));
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function QuickNotes() {
  const [open, setOpen] = useState(false),
    [notes, setNotes] = useState(read),
    [draft, setDraft] = useState(""),
    [q, setQ] = useState(""),
    [oldest, setOldest] = useState(false),
    [editing, setEditing] = useState(null),
    [editText, setEditText] = useState(""),
    [confirm, setConfirm] = useState(null),
    [expanded, setExpanded] = useState(() => new Set()),
    [withWords, setWithWords] = useState(true),
    [msg, setMsg] = useState("");
  const panel = useRef(),
    area = useRef(),
    btn = useRef(),
    editingRef = useRef(null);
  editingRef.current = editing;
  const save = (next) => {
    setNotes(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      setMsg("Không thể lưu: bộ nhớ trình duyệt đầy hoặc bị chặn.");
    }
  };
  useEffect(() => {
    const sync = (e) => (!e.key || e.key === KEY) && setNotes(read());
    addEventListener("storage", sync);
    addEventListener("ets-notes-changed", sync);
    return () => {
      removeEventListener("storage", sync);
      removeEventListener("ets-notes-changed", sync);
    };
  }, []);
  useEffect(() => {
    if (!open) return;
    setConfirm(null);
    const t = setTimeout(() => area.current?.focus(), 60);
    const esc = (e) => {
      if (e.key !== "Escape" || editingRef.current) return;
      setOpen(false);
      btn.current?.focus();
    };
    document.addEventListener("keydown", esc);
    document.body.classList.add("qn-lock");
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", esc);
      document.body.classList.remove("qn-lock");
    };
  }, [open]);
  useEffect(() => {
    if (!msg) return;
    const id = setTimeout(() => setMsg(""), 2600);
    return () => clearTimeout(id);
  }, [msg]);

  const add = () => {
    const text = draft.trim();
    if (!text) return;
    save([{ id: crypto.randomUUID(), text, at: Date.now() }, ...notes]);
    setDraft("");
    area.current?.focus();
  };
  const commit = () => {
    const text = editText.trim();
    save(text ? notes.map((n) => (n.id === editing ? { ...n, text, edited: Date.now() } : n)) : notes.filter((n) => n.id !== editing));
    setEditing(null);
  };
  const toggle = (id) =>
    setExpanded((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  // Nhóm theo ngày để dễ duyệt: Hôm nay / Hôm qua / dd/mm/yyyy.
  const groups = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = (s ? notes.filter((n) => n.text.toLowerCase().includes(s)) : notes)
      .slice()
      .sort((a, b) => (oldest ? a.at - b.at : b.at - a.at));
    const out = [];
    for (const n of list) {
      const label = dayLabel(n.at);
      if (out.at(-1)?.label !== label) out.push({ label, items: [] });
      out.at(-1).items.push(n);
    }
    return { out, count: list.length };
  }, [notes, q, oldest]);
  const wordNotes = open ? readWordNotes() : [];
  const total = notes.length + (withWords ? wordNotes.length : 0);

  const exportMd = () => {
    download(`ets-notes-${dayStamp()}.md`, toMarkdown(notes, withWords ? wordNotes : []), "text/markdown");
    setMsg("Đã xuất file Markdown.");
  };
  const exportJson = () => {
    const data = { exportedAt: new Date().toISOString(), notes, wordNotes: withWords ? wordNotes : [] };
    download(`ets-notes-${dayStamp()}.json`, JSON.stringify(data, null, 2), "application/json");
    setMsg("Đã xuất file JSON.");
  };
  const copyAll = async () => {
    try {
      await navigator.clipboard.writeText(toMarkdown(notes, withWords ? wordNotes : []));
      setMsg("Đã sao chép vào clipboard.");
    } catch {
      setMsg("Không sao chép được, hãy dùng nút tải file.");
    }
  };

  return (
    <>
      <button
        ref={btn}
        type="button"
        className={`qn-trigger ${open ? "on" : ""}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Ghi chú nhanh${notes.length ? `, ${notes.length} ghi chú` : ""}`}
        onClick={() => setOpen(!open)}
      >
        <NotebookPen size={17} />
        {notes.length > 0 && <b>{notes.length > 99 ? "99+" : notes.length}</b>}
      </button>
      {open &&
        createPortal(
          <div className="qn-root">
            <div className="qn-backdrop" onClick={() => setOpen(false)} />
            <aside ref={panel} className="realm-pop qn-drawer" role="dialog" aria-modal="true" aria-label="Ghi chú nhanh">
              <header className="qn-head">
                <span className="qn-badge">
                  <StickyNote size={18} />
                </span>
                <div>
                  <strong>Ghi chú</strong>
                  <small>
                    {notes.length ? `${notes.length} ghi chú` : "Chưa có ghi chú"}
                    {wordNotes.length ? ` · ${wordNotes.length} ghi chú từ vựng` : ""}
                  </small>
                </div>
                <button type="button" className="qn-x" aria-label="Đóng" onClick={() => setOpen(false)}>
                  <X size={18} />
                </button>
              </header>

              <div className="realm-sub qn-compose">
                <textarea
                  ref={area}
                  className="qn-input"
                  rows={3}
                  value={draft}
                  placeholder="Viết ghi chú mới… dòng đầu sẽ là tiêu đề"
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => (e.ctrlKey || e.metaKey) && e.key === "Enter" && (e.preventDefault(), add())}
                />
                <div className="qn-row">
                  <small>
                    <kbd>Ctrl</kbd> + <kbd>Enter</kbd> để lưu
                  </small>
                  <button type="button" className="qn-save" disabled={!draft.trim()} onClick={add}>
                    <Check size={15} /> Lưu ghi chú
                  </button>
                </div>
              </div>

              <div className="qn-tools">
                <label className="qn-search">
                  <Search size={15} />
                  <input aria-label="Tìm trong ghi chú" placeholder="Tìm ghi chú" value={q} onChange={(e) => setQ(e.target.value)} />
                  {q && (
                    <button type="button" aria-label="Xóa tìm kiếm" onClick={() => setQ("")}>
                      <X size={13} />
                    </button>
                  )}
                </label>
                <button type="button" className="qn-sort" onClick={() => setOldest(!oldest)} title="Đổi thứ tự sắp xếp">
                  <ArrowDownUp size={14} /> {oldest ? "Cũ nhất" : "Mới nhất"}
                </button>
              </div>

              <div className="qn-scroll">
                {groups.out.map((g) => (
                  <section key={g.label} className="qn-group">
                    <h4>
                      {g.label} <span>{g.items.length}</span>
                    </h4>
                    {g.items.map((n) => {
                      const { title, body } = split(n.text);
                      const long = body.length > 220 || body.split("\n").length > 5;
                      const isOpen = expanded.has(n.id);
                      return (
                        <article key={n.id} className={`realm-sub qn-card ${editing === n.id ? "on" : ""}`}>
                          {editing === n.id ? (
                            <>
                              <textarea
                                className="qn-input"
                                rows={5}
                                autoFocus
                                value={editText}
                                onChange={(e) => setEditText(e.target.value)}
                                onKeyDown={(e) => {
                                  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") commit();
                                  if (e.key === "Escape") setEditing(null);
                                }}
                              />
                              <div className="qn-row">
                                <small>Xóa hết chữ để xóa ghi chú</small>
                                <span>
                                  <button type="button" className="qn-ghost" onClick={() => setEditing(null)}>
                                    Hủy
                                  </button>
                                  <button type="button" className="qn-save" onClick={commit}>
                                    <Check size={14} /> Xong
                                  </button>
                                </span>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="qn-card-top">
                                <h5>{title}</h5>
                                <span className="qn-actions">
                                  <button type="button" className="qn-ico" aria-label="Sửa ghi chú" onClick={() => (setEditing(n.id), setEditText(n.text))}>
                                    <Pencil size={14} />
                                  </button>
                                  {confirm === n.id ? (
                                    <button type="button" className="qn-ico danger" onClick={() => (save(notes.filter((x) => x.id !== n.id)), setConfirm(null))}>
                                      Xóa?
                                    </button>
                                  ) : (
                                    <button type="button" className="qn-ico" aria-label="Xóa ghi chú" onClick={() => setConfirm(n.id)} onBlur={() => setConfirm(null)}>
                                      <Trash2 size={14} />
                                    </button>
                                  )}
                                </span>
                              </div>
                              {body && <p className={long && !isOpen ? "clamp" : ""}>{body}</p>}
                              {long && (
                                <button type="button" className="qn-more" onClick={() => toggle(n.id)} aria-expanded={isOpen}>
                                  <ChevronDown size={14} style={{ transform: isOpen ? "rotate(180deg)" : "none" }} /> {isOpen ? "Thu gọn" : "Xem đầy đủ"}
                                </button>
                              )}
                              <small className="qn-time">
                                {stamp(n.at).slice(11)}
                                {n.edited ? " · đã sửa" : ""}
                              </small>
                            </>
                          )}
                        </article>
                      );
                    })}
                  </section>
                ))}
                {!notes.length && (
                  <div className="qn-empty">
                    <StickyNote size={34} />
                    <b>Chưa có ghi chú nào</b>
                  </div>
                )}
                {notes.length > 0 && !groups.count && <div className="qn-empty"><span>Không có ghi chú khớp “{q}”.</span></div>}
              </div>

              <footer className="qn-foot">
                <label className="qn-check" title="Ghi chú cá nhân bạn đã viết trong chi tiết từng từ vựng">
                  <input type="checkbox" checked={withWords} onChange={(e) => setWithWords(e.target.checked)} />
                  Kèm {wordNotes.length} ghi chú từ vựng khi xuất
                </label>
                <div className="qn-export">
                  <button type="button" disabled={!total} onClick={exportMd} title="Tải file Markdown (.md)">
                    <FileText size={14} /> .md
                  </button>
                  <button type="button" disabled={!total} onClick={exportJson} title="Tải file JSON (.json)">
                    <Braces size={14} /> .json
                  </button>
                  <button type="button" disabled={!total} onClick={copyAll} title="Sao chép toàn bộ">
                    <Copy size={14} /> Sao chép
                  </button>
                </div>
                <span className="qn-msg" role="status">
                  {msg || (total ? <><Download size={12} /> Sẽ xuất {total} ghi chú</> : "Chưa có gì để xuất")}
                </span>
              </footer>
            </aside>
          </div>,
          document.body,
        )}
    </>
  );
}
