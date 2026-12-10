import { activeSource } from "./SourceSwitcher.jsx";
import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Search,
  X,
  BookOpen,
  Languages,
  LoaderCircle,
  ArrowRight,
  Volume2,
  CornerDownLeft,
} from "lucide-react";
import { real, say, SharedWordBadge } from "./shared.jsx";
import { searchLibrary, lookupTerm, translateOnline } from "./lookup-model.js";
export function WordLookup() {
  const [open, O] = useState(false),
    [query, Q] = useState(""),
    [result, R] = useState(null),
    [loading, L] = useState(false),
    [error, E] = useState(""),
    [selection, S] = useState(null);
  const dialog = useRef(),
    input = useRef(),
    abort = useRef(),
    focus = useRef();
  const launch = (text = "") => {
    focus.current = document.activeElement;
    Q(text);
    R(text ? { ...searchLibrary(text, real), source: "local-search" } : null);
    E("");
    S(null);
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
      if (
        e.target.closest(
          "input,textarea,select,button,dialog,.ets-dropdown-menu",
        )
      )
        return;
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
    focus.current?.focus?.({ preventScroll: true });
  };
  const localSearch = (value) => {
    abort.current?.abort();
    abort.current = null;
    Q(value);
    R(value ? { ...searchLibrary(value, real), source: "local-search" } : null);
    L(false);
    E("");
  };
  const translate = async () => {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    L(true);
    E("");
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      const found = await lookupTerm(query, real, {
        translate: translateOnline,
        signal: controller.signal,
      });
      if (!controller.signal.aborted) R(found);
    } catch (e) {
      if (abort.current === controller)
        E(
          controller.signal.aborted
            ? "Kết nối quá lâu. Hãy kiểm tra mạng rồi thử lại."
            : e.message,
        );
    } finally {
      clearTimeout(timer);
      if (abort.current === controller) L(false);
    }
  };
  const word = result?.exact?.[0];
  return (
    <>
      {selection &&
        createPortal(
          <button
            className="selection-lookup"
            style={{
              left: selection.x,
              top: Math.min(selection.y, innerHeight - 50),
            }}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => launch(selection.text)}
          >
            <Search size={14} /> Tra “
            {selection.text.length > 20
              ? selection.text.slice(0, 20) + "…"
              : selection.text}
            ”
          </button>,
          document.body,
        )}
      {open &&
        createPortal(
          <dialog
            ref={dialog}
            className="lookup-dialog"
            onCancel={(e) => {
              e.preventDefault();
              close();
            }}
            onClick={(e) => {
              if (e.target === dialog.current) close();
            }}
            aria-labelledby="lookup-title"
          >
            <header>
              <span className="lookup-brand">
                <Search size={18} /> TRA TỪ NHANH
              </span>
              <button aria-label="Đóng tra từ" onClick={close}>
                <X size={19} />
              </button>
            </header>
            <h2 id="lookup-title">Tra cứu mà không rời bài học.</h2>
            <p className="lookup-subtitle">
              Ưu tiên {activeSource.label} · Chỉ dịch online khi chưa có từ
            </p>
            <form
              className="lookup-search"
              onSubmit={(e) => {
                e.preventDefault();
                R({ ...searchLibrary(query, real), source: "local-search" });
              }}
            >
              <Search size={19} />
              <input
                ref={input}
                aria-label="Từ cần tra"
                value={query}
                maxLength={120}
                placeholder="Nhập từ hoặc cụm từ tiếng Anh…"
                onChange={(e) => localSearch(e.target.value)}
              />
              <button type="submit" aria-label="Tìm trong thư viện">
                <CornerDownLeft size={16} />
              </button>
            </form>
            <div className="lookup-results" aria-live="polite">
              {!query.trim() ? (
                <div className="lookup-empty">
                  <BookOpen size={30} />
                  <b>Thư viện {real.length.toLocaleString("vi-VN")} từ</b>
                  <p>
                    Bôi đen một từ trong bài rồi chọn Tra từ, hoặc nhấn Ctrl / ⌘
                    + K.
                  </p>
                </div>
              ) : word ? (
                <>
                  <span className="lookup-source">
                    <BookOpen size={13} /> ĐÃ CÓ TRONG THƯ VIỆN · KHÔNG GỌI DỊCH
                  </span>
                  <div className="lookup-word-title">
                    <h3>{word.w}</h3>
                    <button
                      aria-label={`Nghe ${word.w}`}
                      onClick={() => say(word.w)}
                    >
                      <Volume2 size={18} />
                    </button>
                    <span>{word.pos}</span>
                  </div>
                  <p className="lookup-ipa">
                    {word.ipa || "Chưa có IPA trong dữ liệu gốc"}
                  </p>
                  <SharedWordBadge word={word} />
                  <p className="lookup-meaning">{word.vi}</p>
                  {word.ex && <blockquote>{word.ex}</blockquote>}
                  {word.fam && (
                    <p>
                      <b>Họ từ:</b> {word.fam}
                    </p>
                  )}
                  {word.syn && (
                    <p>
                      <b>Đồng nghĩa:</b> {word.syn}
                    </p>
                  )}
                  <small>
                    Nguồn: Test {word.tests.join(", ")} · Part{" "}
                    {word.parts.join(", ")}
                  </small>
                </>
              ) : (
                <>
                  <span className="lookup-source missing">
                    <Search size={13} /> ĐÃ KIỂM TRA THƯ VIỆN
                  </span>
                  <p className="lookup-not-found">
                    Chưa có mục từ khớp chính xác với <b>“{query.trim()}”</b>.
                  </p>
                  {result?.related?.length > 0 && (
                    <div className="lookup-related">
                      <span>Có thể bạn đang tìm:</span>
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
                    <div className="online-translation">
                      <span>
                        <Languages size={15} /> BẢN DỊCH EN → VI · MYMEMORY
                      </span>
                      <h3>{result.translation}</h3>
                      <small>
                        Bản dịch tham khảo; nghĩa có thể thay đổi theo ngữ cảnh
                        TOEIC.
                      </small>
                    </div>
                  ) : (
                    <div className="lookup-online">
                      <p>Dịch từ/cụm từ này sang tiếng Việt bằng MyMemory.</p>
                      <button
                        className="lookup-translate"
                        disabled={loading || !query.trim()}
                        onClick={translate}
                      >
                        {loading ? (
                          <LoaderCircle className="spin" size={16} />
                        ) : (
                          <Languages size={16} />
                        )}{" "}
                        {loading ? "Đang dịch…" : "Dịch từ này sang tiếng Việt"}
                      </button>
                      <small>
                        Chỉ nội dung ô tra từ được gửi tới dịch vụ khi bạn nhấn
                        Dịch.
                      </small>
                    </div>
                  )}
                </>
              )}
              {error && (
                <p role="alert" className="lookup-error">
                  {error}
                </p>
              )}
            </div>
            <footer>
              Tiến độ và đáp án của bài đang làm được giữ nguyên.<kbd>Esc</kbd>{" "}
              để đóng
            </footer>
          </dialog>,
          document.body,
        )}
    </>
  );
}
