// Giao diện AI của trang Luyện viết: kết nối key Google AI Studio, chữa bài, gợi ý ý tưởng.
import React, { useEffect, useRef, useState } from "react";
import { Sparkles, KeyRound, Loader2, ExternalLink, RefreshCw, Trash2, Check, X, Copy, Volume2, Lightbulb, AlertTriangle, ShieldCheck, Wand2, CloudDownload, Cloud } from "lucide-react";
import { aiConf, onAiChange, connect, saveAiConf, hasAi, KEY_URL } from "./ai.js";
import { keySyncState, onKeySyncChange, enableKeySync, disableKeySync, removeKey, fetchKeyFromDrive } from "./ai-key-sync.js";
import { reviewWriting, hintWriting, cachedReview, storeReview, wordDiff, goodEnough } from "./writing-ai.js";
import { say } from "./shared.jsx";
import "./writing-ai.css";

export function useAiConf() {
  const [c, setC] = useState(aiConf);
  useEffect(() => onAiChange(() => setC(aiConf())), []);
  return c;
}
export function useKeySync() {
  const [s, setS] = useState(keySyncState);
  useEffect(() => onKeySyncChange(() => setS(keySyncState())), []);
  return s;
}
const modelName = (conf, id = conf.model) => conf.models?.find((m) => m.id === id)?.label || id || "Gemini";

// ---------- kết nối ----------
export function AiSetup({ compact = false, onDone }) {
  const conf = useAiConf();
  const [key, setKey] = useState(""),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState(""),
    [ok, setOk] = useState("");
  const run = async (k) => {
    setBusy(true);
    setErr("");
    setOk("");
    try {
      const c = await connect(k);
      setKey("");
      setOk(`Đã kết nối · ${c.models.length} model dùng được`);
      onDone?.();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };
  if (conf.key)
    return (
      <div className="wa-setup">
        <div className="wa-setup-row">
          <span className="wa-dot" aria-hidden="true" />
          <b>Đã kết nối Gemini</b>
          <code>••••{conf.key.slice(-4)}</code>
        </div>
        <label className="wa-field">
          <span>Model chữa bài</span>
          <select value={conf.model} onChange={(e) => saveAiConf({ model: e.target.value })}>
            {(conf.models?.length ? conf.models : [{ id: conf.model, label: conf.model }]).map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
                {m.label !== m.id ? ` (${m.id})` : ""}
              </option>
            ))}
          </select>
        </label>
        <div className="wa-setup-btns">
          <button type="button" className="wt-btn realm-sub" disabled={busy} onClick={() => run(conf.key)}>
            {busy ? <Loader2 size={14} className="wa-spin" /> : <RefreshCw size={14} />} Kiểm tra lại
          </button>
          <button
            type="button"
            className="wt-btn realm-sub"
            onClick={() =>
              confirm(conf.synced ? "Gỡ API key khỏi máy này và khỏi Google Drive?\nCác máy khác đã nhận key qua Drive cũng sẽ tự gỡ ở lần đồng bộ sau." : "Gỡ API key khỏi máy này?") &&
              removeKey()
            }
          >
            <Trash2 size={14} /> Gỡ key
          </button>
        </div>
        {ok && <p className="wa-ok" role="status">{ok}</p>}
        {err && <p className="wa-err" role="alert">{err}</p>}
        {!compact && <KeySync />}
        {!compact && <Privacy synced={conf.synced} />}
      </div>
    );
  return (
    <div className="wa-setup">
      {!compact && (
        <ol className="wa-steps">
          <li>
            Mở{" "}
            <a href={KEY_URL} target="_blank" rel="noreferrer">
              Google AI Studio <ExternalLink size={12} />
            </a>{" "}
            và bấm <b>Create API key</b> (miễn phí với tài khoản Google).
          </li>
          <li>Sao chép key rồi dán vào ô dưới, bấm Kết nối.</li>
        </ol>
      )}
      <form
        className="wa-keyrow realm-sub"
        onSubmit={(e) => {
          e.preventDefault();
          run(key);
        }}
      >
        <KeyRound size={16} aria-hidden="true" />
        <input type="password" autoComplete="off" spellCheck="false" placeholder="Dán API key của Google AI Studio (AIza…)" value={key} onChange={(e) => setKey(e.target.value)} aria-label="API key Google AI Studio" />
        <button type="submit" className="wr-primary" disabled={busy || !key.trim()}>
          {busy ? <Loader2 size={14} className="wa-spin" /> : <Check size={14} />} Kết nối
        </button>
      </form>
      {compact && (
        <a className="wa-getkey" href={KEY_URL} target="_blank" rel="noreferrer">
          Chưa có key? Lấy miễn phí ở Google AI Studio <ExternalLink size={12} />
        </a>
      )}
      {err && <p className="wa-err" role="alert">{err}</p>}
      <FromDrive onDone={onDone} />
      <Privacy />
    </div>
  );
}
const Privacy = ({ synced = false }) => (
  <p className="wa-privacy">
    <ShieldCheck size={13} />
    {synced
      ? "Key lưu trên trình duyệt này và trong thư mục ẩn của app trên Google Drive (không hiện trong Drive, app khác không đọc được). Đăng xuất đồng bộ sẽ gỡ key khỏi máy này. "
      : "Key chỉ lưu trên trình duyệt này, không nằm trong file sao lưu trên Drive. "}
    Khi bấm chữa bài, nội dung bài viết được gửi tới Google Gemini để chấm.
  </p>
);

/** Công tắc đồng bộ key qua thư mục ẩn của app trên Google Drive (khi đã kết nối key). */
function KeySync() {
  const ks = useKeySync();
  if (!ks.available) return null;
  if (!ks.signedIn)
    return (
      <p className="wa-sync-hint">
        <Cloud size={14} /> Muốn dùng key này trên máy khác? Đăng nhập đồng bộ Google Drive (biểu tượng đám mây ở thanh trên) rồi bật đồng bộ key tại đây.
      </p>
    );
  const toggle = (on) => {
    if (on) enableKeySync().catch(() => {});
    else if (confirm("Xoá key khỏi Google Drive?\nMáy này vẫn giữ key. Các máy khác đã nhận key qua Drive sẽ tự gỡ ở lần đồng bộ sau.")) disableKeySync().catch(() => {});
  };
  return (
    <div className={"wa-sync realm-sub" + (ks.on ? " on" : "")}>
      <label className="wa-sync-row">
        <span className="wa-sync-t">
          <b>Đồng bộ key qua Google Drive</b>
          <small>Lưu riêng trong thư mục ẩn của app: không hiện trong Drive, không nằm trong file sao lưu, app khác không đọc được. Máy khác đăng nhập cùng tài khoản sẽ tự nhận key.</small>
        </span>
        <input type="checkbox" role="switch" className="wa-switch" checked={ks.on} disabled={ks.busy} onChange={(e) => toggle(e.target.checked)} />
      </label>
      <SyncStatus ks={ks} />
    </div>
  );
}

function SyncStatus({ ks }) {
  return (
    <>
      {ks.busy ? (
        <p className="wa-sync-st">
          <Loader2 size={13} className="wa-spin" /> Đang làm việc với Google Drive…
        </p>
      ) : ks.note ? (
        <p className="wa-sync-st ok" role="status">
          <Check size={13} /> {ks.note}
        </p>
      ) : ks.on ? (
        <p className="wa-sync-st ok">
          <Check size={13} /> {ks.pendingPush ? "Có thay đổi chờ lưu lên Drive ở lần đồng bộ tới." : "Đang đồng bộ qua Google Drive."}
        </p>
      ) : null}
      {ks.pendingDelete && !ks.busy && <p className="wa-sync-st">Key trên Drive sẽ được xoá ở lần đồng bộ tới (cần đăng nhập Google còn hiệu lực).</p>}
      {ks.error && !ks.busy && (
        <p className="wa-err" role="alert">
          {ks.error}
        </p>
      )}
    </>
  );
}

/** Máy chưa có key: lấy key đã lưu trên Drive (khi đã đăng nhập đồng bộ). */
function FromDrive({ onDone }) {
  const ks = useKeySync();
  if (!ks.available || !ks.signedIn) return ks.note ? <SyncStatus ks={{ ...ks, on: false }} /> : null;
  return (
    <div className="wa-fromdrive">
      <button type="button" className="wt-btn realm-sub" disabled={ks.busy} onClick={() => fetchKeyFromDrive().then(() => onDone?.(), () => {})}>
        {ks.busy ? <Loader2 size={14} className="wa-spin" /> : <CloudDownload size={14} />} Lấy key đã lưu trên Google Drive
      </button>
      <SyncStatus ks={{ ...ks, on: false }} />
    </div>
  );
}

/** Nút trạng thái AI ở đầu trang Luyện viết. */
export function AiStatus({ open, onToggle }) {
  const conf = useAiConf();
  return (
    <button type="button" className={"wa-status wt-btn realm-sub" + (conf.key || open ? " on" : "")} aria-expanded={open} onClick={onToggle}>
      <Sparkles size={15} />
      <span>{conf.key ? <>AI chữa bài · <b>{modelName(conf)}</b></> : <>Kết nối AI chữa bài</>}</span>
    </button>
  );
}

// ---------- chữa bài ----------
const KIND = { grammar: "Ngữ pháp", vocab: "Từ vựng", spelling: "Chính tả", punctuation: "Dấu câu", style: "Diễn đạt", task: "Yêu cầu đề" };

/**
 * Dùng: const ai = useAiReview({ id, text, build, log });  ai.button trong khung soạn, ai.panel bên dưới.
 * build(): spec gửi cho Gemini. onResult(res, ok): để dạng bài tự ghi nhật ký học (mỗi câu một lần).
 */
export function useAiReview({ id, text, build, onResult, label = "Chữa bằng AI" }) {
  const [entry, setEntry] = useState(() => cachedReview(id)),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState(null),
    ctl = useRef(null);
  useEffect(() => {
    setEntry(cachedReview(id));
    setErr(null);
    ctl.current?.abort();
    setBusy(false);
  }, [id]);
  useEffect(() => () => ctl.current?.abort(), []);
  const run = async () => {
    if (!text.trim()) return;
    if (!hasAi()) return setErr({ code: "nokey", message: "Kết nối Google AI Studio để AI chữa bài cho bạn." });
    ctl.current?.abort();
    const c = (ctl.current = new AbortController());
    setBusy(true);
    setErr(null);
    try {
      const res = await reviewWriting(build(), text, c.signal);
      const e = { text, res };
      storeReview(id, e);
      setEntry(e);
      onResult?.(res, goodEnough(res));
    } catch (e) {
      if (e.code !== "abort") setErr({ code: e.code, message: e.message });
    } finally {
      if (ctl.current === c) setBusy(false);
    }
  };
  const stale = entry && entry.text.trim() !== text.trim();
  const button = (
    <button type="button" className="btn ghost" disabled={busy || !text.trim()} onClick={run}>
      {busy ? <Loader2 size={15} className="wa-spin" /> : <Sparkles size={15} />} {busy ? "Đang chữa…" : entry && !stale ? "Chữa lại" : label}
    </button>
  );
  const panel = (
    <>
      {busy && (
        <div className="wa-busy realm-card is-plain" role="status">
          <Loader2 size={16} className="wa-spin" /> Gemini đang đọc bài của bạn…
          <button type="button" className="wt-btn realm-sub" onClick={() => ctl.current?.abort()}>
            Hủy
          </button>
        </div>
      )}
      {err && (err.code === "nokey" || err.code === "key") ? (
        <div className="wa-need realm-card is-plain">
          <p>
            <Sparkles size={15} /> {err.message}
          </p>
          <AiSetup compact onDone={() => (setErr(null), setTimeout(run, 0))} />
        </div>
      ) : err ? (
        <p className="wa-err wa-err-box realm-card is-plain" role="alert">
          <AlertTriangle size={15} /> {err.message}{" "}
          <button type="button" className="wt-btn realm-sub" onClick={run}>
            Thử lại
          </button>
        </p>
      ) : null}
      {entry && !busy && <AiResult res={entry.res} text={entry.text} stale={stale} onRerun={run} />}
    </>
  );
  return { button, panel, run, entry, busy };
}

function ScoreBadge({ score, max }) {
  const r = score / max,
    tone = r >= 0.85 ? "good" : r >= 0.5 ? "warn" : "bad",
    card = { good: "is-ok", warn: "is-warn", bad: "is-no" }[tone];
  const word = { good: "Tốt", warn: "Khá", bad: "Cần sửa" }[tone];
  return (
    <div className={"wa-score realm-sub " + card} aria-label={`Điểm ${score} trên ${max}`}>
      <b>
        {score}
        <small>/{max}</small>
      </b>
      <span>{word}</span>
    </div>
  );
}

export function Diff({ a, b }) {
  const parts = wordDiff(a, b);
  return (
    <p className="wa-diff realm-sub" lang="en">
      {parts.map((p, i) => {
        const sp = i > 0 && !/^[\n.,!?;:%)\]}]/.test(p.s) && !/\n$/.test(parts[i - 1].s) ? " " : "";
        const body = p.s.split(/(\n+)/).map((x, k) => (/^\n/.test(x) ? <br key={k} /> : x));
        return (
          <React.Fragment key={i}>
            {sp}
            {p.t === "same" ? body : p.t === "del" ? <del>{body}</del> : <ins>{body}</ins>}
          </React.Fragment>
        );
      })}
    </p>
  );
}

function CopyBtn({ text }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" className="wa-mini realm-sub" onClick={() => navigator.clipboard?.writeText(text).then(() => (setDone(true), setTimeout(() => setDone(false), 1500)))} aria-label="Sao chép">
      {done ? <Check size={13} /> : <Copy size={13} />}
    </button>
  );
}
const SpeakBtn = ({ text }) => (
  <button type="button" className="wa-mini realm-sub" onClick={() => say(text)} aria-label="Nghe">
    <Volume2 size={13} />
  </button>
);

export function AiResult({ res, text, stale, onRerun }) {
  const same = res.corrected.trim() === text.trim() || !res.corrected.trim();
  return (
    <section className="wa-res realm-card is-plain" aria-label="Kết quả AI chữa bài">
      <header>
        <ScoreBadge score={res.score} max={res.max} />
        <div>
          <p className="wa-verdict">{res.verdict}</p>
          <small>
            <Sparkles size={11} /> {res.model}
          </small>
        </div>
      </header>
      {stale && (
        <p className="wa-stale realm-sub is-warn">
          Bài đã sửa sau lần chữa này.{" "}
          <button type="button" className="wt-btn realm-sub" onClick={onRerun}>
            <Wand2 size={13} /> Chữa bản mới
          </button>
        </p>
      )}
      <div className="wa-block">
        <h5>
          Bản sửa của bạn <CopyBtn text={same ? text : res.corrected} />
        </h5>
        {same ? <p className="wa-clean realm-sub is-ok"><Check size={14} /> Không có lỗi cần sửa.</p> : <Diff a={text} b={res.corrected} />}
      </div>
      {res.edits.length > 0 && (
        <ul className="wa-edits">
          {res.edits.map((e, i) => (
            <li key={i} className="realm-sub">
              <span className={"wa-kind k-" + e.kind}>{KIND[e.kind] || "Sửa"}</span>
              <span className="wa-fix" lang="en">
                {e.from && <del>{e.from}</del>}
                {e.from && e.to && <i>→</i>}
                {e.to && <ins>{e.to}</ins>}
              </span>
              <small>{e.why}</small>
            </li>
          ))}
        </ul>
      )}
      {res.targets.length > 0 && (
        <ul className="wa-targets">
          {res.targets.map((t, i) => (
            <li key={i} className={t.ok ? "ok" : "no"}>
              {t.ok ? <Check size={14} /> : <X size={14} />}
              <b lang="en">{t.item}</b>
              <span>{t.note}</span>
            </li>
          ))}
        </ul>
      )}
      {res.better && (
        <div className="wa-block wa-better">
          <h5>
            Viết tự nhiên hơn <SpeakBtn text={res.better} /> <CopyBtn text={res.better} />
          </h5>
          <p className="realm-sub" lang="en">{res.better}</p>
        </div>
      )}
      {res.alternatives.length > 0 && (
        <div className="wa-block">
          <h5>Cách nói khác</h5>
          <ul className="wa-alts">
            {res.alternatives.map((a, i) => (
              <li key={i} lang="en">
                {a} <SpeakBtn text={a} />
              </li>
            ))}
          </ul>
        </div>
      )}
      {res.tips.length > 0 && (
        <ul className="wa-tips realm-sub is-warn">
          {res.tips.map((t, i) => (
            <li key={i}>
              <Lightbulb size={14} /> {t}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

// ---------- gợi ý ý tưởng (không viết hộ) ----------
export function AiHint({ id, build }) {
  const [res, setRes] = useState(null),
    [busy, setBusy] = useState(false),
    [err, setErr] = useState(""),
    [setup, setSetup] = useState(false);
  useEffect(() => (setRes(null), setErr(""), setSetup(false)), [id]);
  const run = async () => {
    if (!hasAi()) return setSetup(true);
    setBusy(true);
    setErr("");
    try {
      setRes(await hintWriting(build()));
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="wa-hint">
      <button type="button" className="wt-btn realm-sub" disabled={busy} onClick={run}>
        {busy ? <Loader2 size={14} className="wa-spin" /> : <Lightbulb size={14} />} {res ? "Gợi ý khác" : "AI gợi ý ý tưởng"}
      </button>
      {setup && !hasAi() && (
        <div className="wa-hint-body realm-sub">
          <AiSetup compact onDone={() => (setSetup(false), run())} />
        </div>
      )}
      {err && <p className="wa-err">{err}</p>}
      {res && (
        <div className="wa-hint-body realm-sub">
          {res.ideas.length > 0 && (
            <ul className="wa-ideas">
              {res.ideas.map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          )}
          {res.starters.length > 0 && (
            <ul className="wa-starters">
              {res.starters.map((s, i) => (
                <li key={i} className="realm-sub">
                  <b lang="en">{s.en}</b>
                  <span>{s.vi}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
