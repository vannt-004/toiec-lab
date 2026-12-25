import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Cloud, CloudOff, CloudUpload, CloudDownload, RefreshCw, LogOut, AlertTriangle, ExternalLink, FolderOpen } from "lucide-react";
import { enabled, snapshot, signIn, signOut, sync, useRemote, keepLocal } from "./cloud-sync.js";
import { aiConf } from "./ai.js";
import "./cloud.css";

const ago = (t) => {
  if (!t) return "chưa đồng bộ";
  const s = Math.round((Date.now() - t) / 1000);
  if (s < 60) return "vừa xong";
  if (s < 3600) return `${Math.floor(s / 60)} phút trước`;
  if (s < 86400) return `${Math.floor(s / 3600)} giờ trước`;
  return fmt(t);
};
const fmt = (t) => new Date(t).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" });

export function CloudSync() {
  const [st, setSt] = useState(snapshot),
    [open, setOpen] = useState(false),
    [pos, setPos] = useState(null);
  const btn = useRef(),
    panel = useRef();
  useEffect(() => {
    const f = (e) => setSt(e.detail);
    addEventListener("ets-cloud", f);
    return () => removeEventListener("ets-cloud", f);
  }, []);
  useEffect(() => {
    if (!open) return;
    setSt(snapshot());
    const tick = setInterval(() => setSt(snapshot()), 30000);
    const r = btn.current.getBoundingClientRect();
    setPos({ top: r.bottom + 8, right: Math.max(8, innerWidth - r.right) });
    const close = (e) => {
      if (e.type === "keydown" ? e.key === "Escape" : !panel.current?.contains(e.target) && !btn.current?.contains(e.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
      clearInterval(tick);
    };
  }, [open]);
  if (!enabled) return null;

  const busy = st.phase === "syncing",
    warn = st.phase === "error" || st.phase === "reauth",
    pending = st.phase === "update" || st.phase === "conflict";
  const Icon = !st.user ? CloudOff : warn ? AlertTriangle : busy ? RefreshCw : Cloud;
  const label = !st.user
    ? "Đồng bộ Google Drive: chưa đăng nhập"
    : st.phase === "reauth"
      ? "Đồng bộ tạm dừng: cần đăng nhập lại Google"
      : st.phase === "error"
        ? "Đồng bộ lỗi: " + st.error
        : st.phase === "update"
          ? "Có dữ liệu mới từ thiết bị khác trên Google Drive"
          : st.phase === "conflict"
            ? "Dữ liệu trên Drive và máy này khác nhau, cần chọn bản giữ lại"
            : busy
              ? "Đang đồng bộ…"
              : `Đã đồng bộ Google Drive · ${ago(st.lastSyncAt)}${st.dirty ? " · có thay đổi chưa lưu" : ""}`;

  return (
    <>
      <button
        ref={btn}
        type="button"
        className={"global-lookup-trigger cloud-trigger" + (open ? " on" : "") + (warn ? " warn" : "") + (busy ? " busy" : "") + (pending ? " pending" : "")}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={label}
        title={label}
        onClick={() => setOpen(!open)}
      >
        {st.user?.picture && !warn && !busy ? <img src={st.user.picture} alt="" referrerPolicy="no-referrer" /> : <Icon size={16} />}
        {st.user && !busy && !warn && (pending || st.dirty) && <i className={"cloud-dot" + (pending ? " new" : "")} aria-hidden="true" />}
      </button>
      {open &&
        pos &&
        createPortal(
          <div ref={panel} className="realm-pop cloud-pop" role="dialog" aria-label="Đồng bộ dữ liệu" style={{ top: pos.top, right: pos.right }}>
            {!st.user ? (
              <>
                <strong>Đồng bộ với Google Drive</strong>
                <p>Đăng nhập để sao lưu tiến độ, ghi chú và lịch học lên Drive, rồi dùng tiếp trên máy khác.</p>
                <p className="cloud-fine">Dữ liệu lưu vào file "toeic-lab-backup.json" trong thư mục "Toiect" trên Drive của bạn. Ứng dụng chỉ truy cập file do nó tạo, không xem được các file khác.</p>
                <button type="button" className="cloud-google" disabled={busy} onClick={signIn}>
                  <GoogleMark /> {busy ? "Đang mở Google…" : "Đăng nhập bằng Google"}
                </button>
              </>
            ) : (
              <>
                <div className="cloud-user">
                  {st.user.picture ? <img src={st.user.picture} alt="" referrerPolicy="no-referrer" /> : <Cloud size={20} />}
                  <div>
                    <strong>{st.user.name || st.user.email}</strong>
                    <small>{st.user.email}</small>
                  </div>
                </div>
                {pending && (
                  <div className="realm-sub is-warn cloud-pending" role="status">
                    {st.phase === "update" ? (
                      <>
                        <p>
                          Có dữ liệu mới từ thiết bị khác (lưu lúc {fmt(st.remoteAt)}). Tải về sẽ làm mới trang, nên hãy lưu bài đang làm trước.
                        </p>
                        <button type="button" className="primary" disabled={busy} onClick={useRemote}>
                          <CloudDownload size={15} /> Tải bản mới về
                        </button>
                      </>
                    ) : (
                      <>
                        <p>
                          Bản trên Drive (lưu lúc {fmt(st.remoteAt)}) và dữ liệu trên máy này
                          {st.localAt ? ` (sửa lúc ${fmt(st.localAt)})` : ""} đều có thay đổi. Chọn bản muốn giữ, bản còn lại sẽ bị ghi đè.
                        </p>
                        <button type="button" className="primary" disabled={busy} onClick={keepLocal}>
                          <CloudUpload size={15} /> Giữ dữ liệu máy này
                        </button>
                        <button type="button" disabled={busy} onClick={useRemote}>
                          <CloudDownload size={15} /> Dùng bản trên Drive
                        </button>
                      </>
                    )}
                  </div>
                )}
                <p className={"realm-sub cloud-state" + (warn ? " is-warn" : "")}>
                  {st.phase === "reauth"
                    ? "Phiên Google đã hết hạn. Đăng nhập lại để tiếp tục đồng bộ."
                    : st.phase === "error"
                      ? st.error
                      : busy
                        ? "Đang đồng bộ…"
                        : `Lần đồng bộ cuối: ${ago(st.lastSyncAt)}${st.dirty ? " · có thay đổi chờ lưu" : ""}`}
                  <small>Tự lưu lên Drive tối đa 5 phút một lần và khi bạn rời trang.</small>
                </p>
                {st.fileLink && (
                  <div className="cloud-links">
                    <a href={st.fileLink} target="_blank" rel="noopener noreferrer" title="Mở file sao lưu trên Google Drive để xem nội dung và thời gian cập nhật">
                      <ExternalLink size={14} /> Mở file trên Drive
                    </a>
                    {st.folderLink && (
                      <a href={st.folderLink} target="_blank" rel="noopener noreferrer" title="Mở thư mục Toiect trên Google Drive">
                        <FolderOpen size={14} /> Thư mục
                      </a>
                    )}
                  </div>
                )}
                {st.phase === "reauth" || !st.hasToken ? (
                  <button type="button" className="cloud-google" disabled={busy} onClick={signIn}>
                    <GoogleMark /> Đăng nhập lại
                  </button>
                ) : (
                  <div className="cloud-actions">
                    <button type="button" disabled={busy} onClick={() => sync("auto", { interactive: true })}>
                      <RefreshCw size={15} /> Đồng bộ ngay
                    </button>
                    <button type="button" disabled={busy} onClick={() => confirm("Ghi đè bản trên Google Drive bằng dữ liệu máy này?") && keepLocal()} title="Ghi đè bản trên Drive bằng dữ liệu máy này">
                      <CloudUpload size={15} /> Lưu lên Drive
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      title="Thay dữ liệu máy này bằng bản trên Drive"
                      onClick={() => confirm("Thay toàn bộ dữ liệu trên máy này bằng bản trên Google Drive?") && useRemote()}
                    >
                      <CloudDownload size={15} /> Tải bản Drive về
                    </button>
                  </div>
                )}
                <button
                  type="button"
                  className="cloud-out"
                  onClick={() => {
                    signOut();
                    setOpen(false);
                  }}
                >
                  <LogOut size={14} /> {aiConf().synced ? "Đăng xuất (tiến độ vẫn giữ, key AI đồng bộ sẽ gỡ khỏi máy này)" : "Đăng xuất (dữ liệu trên máy vẫn giữ nguyên)"}
                </button>
              </>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}

function GoogleMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}
