import { reloadWithTransition } from "./page-transition.js";
// Đồng bộ tiến độ học lên Google Drive, chạy hoàn toàn trên trình duyệt (không cần backend, deploy tĩnh trên Vercel được).
// - Đăng nhập: Google Identity Services (OAuth token client), chỉ xin quyền drive.file + email/profile.
//   drive.file chỉ cho app đọc/ghi những file do chính app tạo, không xem được file khác trên Drive.
// - Lưu trữ: file "toeic-lab-backup.json" trong thư mục "Toiect" ở Drive của người dùng (xem và mở được bằng link).
// - Dữ liệu: mọi khóa localStorage bắt đầu bằng "ets-" (trừ cache/tùy chọn riêng của từng máy).
// - Thư mục ẩn appDataFolder (quyền drive.appdata, chỉ xin khi người dùng bật một tính năng cần nó, ví dụ đồng bộ key AI):
//   không hiện trong Drive, chỉ app này đọc được. Dùng qua appData.* và các hook onCloudSync / onCloudSignOut.
//
// Nhịp đồng bộ (ưu tiên không làm giật giao diện, không cần liên tục):
// - Ghi localStorage chỉ bật cờ "có thay đổi" (O(1), không đọc lại giá trị cũ, không ghi gì thêm).
// - Đẩy lên Drive: sớm nhất PUSH_FIRST sau thay đổi đầu tiên, và cách lần đẩy trước ít nhất PUSH_GAP.
//   Gom/serialize dữ liệu chạy trong requestIdleCallback; nội dung không đổi (so hash) thì bỏ qua.
// - Rời tab / đóng trang: đẩy ngay phần còn lại. Mất mạng thì chờ có mạng.
// - Kiểm tra bản mới từ máy khác: lúc mở trang và khi quay lại tab (cách nhau ít nhất CHECK_GAP).
// - Có bản mới: chỉ tự áp dụng ngay lúc mới mở trang (người dùng chưa thao tác); còn lại báo trên nút
//   đám mây để người dùng tự bấm tải về — không bao giờ tự tải lại trang giữa lúc đang học.
// - Hai bên cùng đổi: báo xung đột trong menu đồng bộ, người dùng chọn bản giữ lại. Không trộn từng trường.

export const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || "";
export const enabled = !!CLIENT_ID;

const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";
const APPDATA_SCOPE = "https://www.googleapis.com/auth/drive.appdata";
const SCOPE = `${DRIVE_SCOPE} openid email profile`;
const FILE_NAME = "toeic-lab-backup.json";
const FOLDER_NAME = "Toiect";
const FOLDER_MIME = "application/vnd.google-apps.folder";
const PREFIX = "ets-";
const EXCLUDE = new Set(["ets-voice-audio-v1", "ets-sidebar"]);
// Khóa trạng thái đồng bộ: không bắt đầu bằng "ets-" nên không bị đẩy lên Drive.
const META_KEY = "toeic-sync-meta";
const TOKEN_KEY = "toeic-sync-token";

const PUSH_FIRST = 30 * 1000; // chờ sau thay đổi đầu tiên
const PUSH_GAP = 5 * 60 * 1000; // khoảng cách tối thiểu giữa hai lần tự đẩy
const CHECK_GAP = 10 * 60 * 1000; // khoảng cách tối thiểu giữa hai lần kiểm tra bản mới khi quay lại tab
const BOOT_DELAY = 2000; // để trang vẽ xong rồi mới đồng bộ lần đầu
const BOOT_WINDOW = 20 * 1000; // trong khoảng này và chưa thao tác thì được tự áp dụng bản mới

const synced = (k) => typeof k === "string" && k.startsWith(PREFIX) && !EXCLUDE.has(k);
const readJSON = (k, fb) => {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? fb;
  } catch {
    return fb;
  }
};
const whenIdle = (fn) => (window.requestIdleCallback ? requestIdleCallback(fn, { timeout: 10000 }) : setTimeout(fn, 300));

// ---------- trạng thái ----------
// meta: { user:{email,name,picture}, fileId, folderId, lastRemoteAt, lastHash, dirty, localAt, lastSyncAt }
let meta = readJSON(META_KEY, {});
let token = readJSON(TOKEN_KEY, null); // { access_token, scope, exp, appdata }
// phase: idle | syncing (chỉ khi người dùng bấm) | update (Drive có bản mới) | conflict | error | reauth
let status = { phase: "idle", error: "" };
let pendingRemote = null,
  applying = false,
  changeSeq = 0,
  pushTimer = 0,
  lastPushAt = 0,
  lastCheckAt = 0,
  running = null,
  userActive = false;
const bootAt = Date.now();

const rawSet = Storage.prototype.setItem,
  rawRemove = Storage.prototype.removeItem;
const saveMeta = () => rawSet.call(localStorage, META_KEY, JSON.stringify(meta));
const emit = () => dispatchEvent(new CustomEvent("ets-cloud", { detail: snapshot() }));
const setStatus = (phase, error = "") => {
  if (status.phase === phase && status.error === error) return;
  status = { phase, error };
  emit();
};
const tokenValid = () => !!token && token.scope === SCOPE && token.exp > Date.now() + 60000;

export function snapshot() {
  return {
    enabled,
    user: meta.user || null,
    dirty: !!meta.dirty,
    lastSyncAt: meta.lastSyncAt || null,
    hasToken: tokenValid(),
    appData: tokenValid() && !!token.appdata,
    remoteAt: pendingRemote?.updatedAt || null,
    localAt: meta.localAt || null,
    fileLink: meta.fileId ? `https://drive.google.com/file/d/${meta.fileId}/view` : null,
    folderLink: meta.folderId ? `https://drive.google.com/drive/folders/${meta.folderId}` : null,
    ...status,
  };
}

// ---------- theo dõi thay đổi cục bộ ----------
// Gọi trên mọi lần ghi khóa "ets-*": giữ thật rẻ. Chỉ lần đầu chuyển sang "có thay đổi" mới ghi meta.
function markDirty() {
  if (applying) return;
  changeSeq++;
  if (!meta.dirty) {
    meta.dirty = true;
    meta.localAt = Date.now();
    saveMeta();
    emit();
  }
  schedulePush();
}

function patchStorage() {
  Storage.prototype.setItem = function (k, v) {
    rawSet.call(this, k, v);
    if (this === localStorage && synced(k)) markDirty();
  };
  Storage.prototype.removeItem = function (k) {
    rawRemove.call(this, k);
    if (this === localStorage && synced(k)) markDirty();
  };
}

// Hẹn một lần đẩy (không dời lại khi có thêm thay đổi, nên học liên tục vẫn được lưu đều đặn).
function schedulePush() {
  if (pushTimer || !meta.user || !tokenValid()) return;
  const wait = Math.max(PUSH_FIRST, lastPushAt + PUSH_GAP - Date.now());
  pushTimer = setTimeout(() => whenIdle(() => ((pushTimer = 0), sync())), wait);
}

function collect() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (synced(k)) data[k] = localStorage.getItem(k);
  }
  return data;
}
// Hash FNV-1a trên nội dung dữ liệu: bỏ qua lần đẩy khi dữ liệu thực ra không đổi (ghi lại cùng giá trị).
function hashData(data) {
  let h = 0x811c9dc5;
  for (const k of Object.keys(data).sort()) {
    const s = k + "\u0000" + data[k] + "\u0001";
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  }
  return (h >>> 0).toString(36);
}
const hasLocalProgress = () => Object.keys(collect()).some((k) => k.startsWith("ets-reading-") || k === "ets-quick-notes-v1");

// ---------- Google Identity Services ----------
let gisPromise = null;
function loadGis() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  return (gisPromise ||= new Promise((ok, fail) => {
    const s = Object.assign(document.createElement("script"), { src: "https://accounts.google.com/gsi/client", async: true });
    s.onload = ok;
    s.onerror = () => {
      gisPromise = null;
      fail(new Error("Không tải được Google Sign-In (kiểm tra mạng hoặc trình chặn quảng cáo)."));
    };
    document.head.appendChild(s);
  }));
}

// Phải gọi trực tiếp từ thao tác click để trình duyệt không chặn popup.
// appdata: xin thêm quyền thư mục ẩn (cấp quyền tăng dần, các quyền đã cấp trước vẫn giữ nhờ include_granted_scopes).
function requestToken(prompt, { appdata = false } = {}) {
  return loadGis().then(
    () =>
      new Promise((ok, fail) => {
        const client = google.accounts.oauth2.initTokenClient({
          client_id: CLIENT_ID,
          scope: appdata ? `${SCOPE} ${APPDATA_SCOPE}` : SCOPE,
          include_granted_scopes: true,
          callback: (r) => {
            if (r.error) return fail(new Error(r.error_description || r.error));
            if (!google.accounts.oauth2.hasGrantedAllScopes(r, DRIVE_SCOPE))
              return fail(new Error("Cần tích chọn quyền truy cập Google Drive để đồng bộ."));
            const hasAppData = google.accounts.oauth2.hasGrantedAllScopes(r, APPDATA_SCOPE);
            if (appdata && !hasAppData) return fail(new Error("Cần tích chọn quyền lưu dữ liệu riêng của ứng dụng trên Google Drive."));
            token = { access_token: r.access_token, scope: SCOPE, exp: Date.now() + (Number(r.expires_in) || 3600) * 1000, appdata: hasAppData };
            rawSet.call(localStorage, TOKEN_KEY, JSON.stringify(token));
            ok(token);
          },
          error_callback: (e) => fail(new Error(e?.type === "popup_closed" ? "Đã đóng cửa sổ đăng nhập." : e?.message || "Đăng nhập thất bại.")),
        });
        client.requestAccessToken({ prompt, login_hint: meta.user?.email });
      }),
  );
}

async function api(url, opts = {}) {
  if (!tokenValid()) throw Object.assign(new Error("Phiên Google đã hết hạn."), { reauth: true });
  const res = await fetch(url, { ...opts, headers: { Authorization: `Bearer ${token.access_token}`, ...opts.headers } });
  if (res.status === 401) {
    token = null;
    rawRemove.call(localStorage, TOKEN_KEY);
    throw Object.assign(new Error("Phiên Google đã hết hạn."), { reauth: true });
  }
  if (!res.ok) throw Object.assign(new Error(`Google Drive lỗi ${res.status}: ${(await res.text()).slice(0, 200)}`), { status: res.status });
  return res;
}

// ---------- Google Drive ----------
const DRIVE = "https://www.googleapis.com/drive/v3/files";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";

async function findRemote() {
  // drive.file: truy vấn chỉ thấy file do app tạo. Người dùng có thể chuyển file sang thư mục khác, miễn giữ tên.
  const q = encodeURIComponent(`name='${FILE_NAME}' and mimeType='application/json' and trashed=false`);
  const r = await (await api(`${DRIVE}?q=${q}&fields=files(id,parents,appProperties,modifiedTime)&orderBy=modifiedTime desc`)).json();
  lastCheckAt = Date.now();
  const f = r.files?.[0];
  const fileId = f?.id || null,
    folderId = f?.parents?.[0] || meta.folderId;
  if (fileId !== meta.fileId || folderId !== meta.folderId) {
    meta.fileId = fileId;
    meta.folderId = folderId;
    saveMeta();
  }
  return f ? { id: f.id, updatedAt: Number(f.appProperties?.updatedAt) || Date.parse(f.modifiedTime) } : null;
}

async function ensureFolder() {
  const q = encodeURIComponent(`name='${FOLDER_NAME}' and mimeType='${FOLDER_MIME}' and trashed=false`);
  const r = await (await api(`${DRIVE}?q=${q}&fields=files(id)`)).json();
  if (r.files?.[0]) return r.files[0].id;
  const f = await (
    await api(`${DRIVE}?fields=id`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: FOLDER_NAME, mimeType: FOLDER_MIME }),
    })
  ).json();
  return f.id;
}

const markClean = (seq) => {
  if (seq === changeSeq) meta.dirty = false; // có thay đổi mới trong lúc đồng bộ thì để lần sau đẩy tiếp
  meta.lastSyncAt = Date.now();
  saveMeta();
  emit();
  if (meta.dirty) schedulePush();
};

async function upload(fileId, force = false) {
  const seq = changeSeq,
    data = collect(),
    hash = hashData(data);
  if (fileId && !force && hash === meta.lastHash) return markClean(seq);
  const updatedAt = Date.now();
  let size = 0;
  for (const k in data) size += data[k].length;
  // Phần "info" chỉ để người dùng đọc khi mở file trên Drive; khôi phục chỉ dùng "data".
  const info = {
    "Cập nhật lúc": new Date(updatedAt).toLocaleString("vi-VN"),
    "Thiết bị": navigator.userAgent,
    "Số mục dữ liệu": Object.keys(data).length,
    "Dung lượng (KB)": Math.round(size / 1024),
  };
  const body = JSON.stringify({ app: "toeic-lab", version: 1, updatedAt, info, data }, null, 1);
  if (!fileId) meta.folderId = await ensureFolder();
  const metadata = fileId
    ? { appProperties: { updatedAt: String(updatedAt) } }
    : { name: FILE_NAME, parents: [meta.folderId], mimeType: "application/json", appProperties: { updatedAt: String(updatedAt) } };
  const boundary = "toeiclab" + Math.random().toString(36).slice(2);
  const multipart =
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${body}\r\n--${boundary}--`;
  const r = await (
    await api(`${UPLOAD}${fileId ? "/" + fileId : ""}?uploadType=multipart&fields=id`, {
      method: fileId ? "PATCH" : "POST",
      headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
      body: multipart,
    })
  ).json();
  meta.fileId = r.id;
  meta.lastRemoteAt = updatedAt;
  meta.lastHash = hash;
  lastPushAt = Date.now();
  pendingRemote = null;
  markClean(seq);
}

// ---------- thư mục ẩn appDataFolder ----------
// Chỉ app này đọc/ghi được, không hiện trong giao diện Drive. Cần token có quyền drive.appdata.
export const appDataReady = () => enabled && !!meta.user && tokenValid() && !!token.appdata;

/** Xin quyền thư mục ẩn (mở popup nếu cần) — phải gọi từ thao tác click. */
export async function grantAppData() {
  if (!enabled) throw new Error("Bản này chưa bật đồng bộ Google Drive.");
  if (!meta.user) throw new Error("Đăng nhập đồng bộ Google Drive (nút đám mây ở thanh trên) trước.");
  if (appDataReady()) return;
  await requestToken("", { appdata: true });
  emit();
}

export const appData = {
  /** Tìm file theo tên → { id, updatedAt } | null */
  async find(name) {
    const q = encodeURIComponent(`name='${name}' and trashed=false`);
    const r = await (await api(`${DRIVE}?spaces=appDataFolder&q=${q}&fields=files(id,appProperties,modifiedTime)&orderBy=modifiedTime desc`)).json();
    const f = r.files?.[0];
    return f ? { id: f.id, updatedAt: Number(f.appProperties?.updatedAt) || Date.parse(f.modifiedTime) } : null;
  },
  /** Lấy theo id (khi danh sách tìm kiếm chưa kịp cập nhật) → { id, updatedAt } | null nếu đã xoá */
  async get(id) {
    try {
      const f = await (await api(`${DRIVE}/${id}?fields=id,trashed,appProperties,modifiedTime`)).json();
      return f.trashed ? null : { id: f.id, updatedAt: Number(f.appProperties?.updatedAt) || Date.parse(f.modifiedTime) };
    } catch (e) {
      if (e.status === 404) return null;
      throw e;
    }
  },
  async read(id) {
    return (await api(`${DRIVE}/${id}?alt=media`)).json();
  },
  /** Ghi đè (có id) hoặc tạo mới → { id, updatedAt } */
  async write(name, obj, id = null) {
    const updatedAt = Date.now();
    const metadata = id
      ? { appProperties: { updatedAt: String(updatedAt) } }
      : { name, parents: ["appDataFolder"], mimeType: "application/json", appProperties: { updatedAt: String(updatedAt) } };
    const boundary = "toeiclab" + Math.random().toString(36).slice(2);
    const body =
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ ...obj, updatedAt })}\r\n--${boundary}--`;
    const r = await (
      await api(`${UPLOAD}${id ? "/" + id : ""}?uploadType=multipart&fields=id`, {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
        body,
      })
    ).json();
    return { id: r.id, updatedAt };
  },
  async remove(id) {
    try {
      await api(`${DRIVE}/${id}`, { method: "DELETE" });
    } catch (e) {
      if (e.status !== 404) throw e; // đã xoá rồi
    }
  },
};

// Tính năng khác gắn vào nhịp đồng bộ / lúc đăng xuất (ví dụ đồng bộ key AI) mà cloud-sync không cần biết chi tiết.
const syncHooks = new Set(),
  signOutHooks = new Set();
export const onCloudSync = (fn) => (syncHooks.add(fn), () => syncHooks.delete(fn));
export const onCloudSignOut = (fn) => (signOutHooks.add(fn), () => signOutHooks.delete(fn));
async function runSyncHooks() {
  for (const fn of syncHooks) {
    try {
      await fn();
    } catch (e) {
      if (e?.reauth) throw e;
      console.warn("[cloud-sync] hook:", e);
    }
  }
}
const runSignOutHooks = () => signOutHooks.forEach((fn) => {
  try {
    fn();
  } catch (e) {
    console.warn("[cloud-sync] sign-out hook:", e);
  }
});

async function download(remote) {
  const file = await (await api(`${DRIVE}/${remote.id}?alt=media`)).json();
  if (!file || typeof file.data !== "object") throw new Error("File sao lưu trên Drive không hợp lệ.");
  applying = true;
  try {
    for (const k of Object.keys(collect())) if (!(k in file.data)) rawRemove.call(localStorage, k);
    for (const [k, v] of Object.entries(file.data)) if (synced(k)) rawSet.call(localStorage, k, String(v));
  } finally {
    applying = false;
  }
  meta.fileId = remote.id;
  meta.lastRemoteAt = remote.updatedAt;
  meta.lastHash = hashData(collect());
  meta.lastSyncAt = Date.now();
  meta.dirty = false;
  saveMeta();
  // Nhiều màn hình giữ dữ liệu trong bộ nhớ; tải lại trang để mọi nơi đọc bản mới.
  reloadWithTransition("Đang cập nhật dữ liệu đã đồng bộ…");
}

// mode: "auto" (so phiên bản), "push" (ghi đè Drive bằng máy này), "pull" (lấy bản Drive về)
// interactive: người dùng bấm nút → hiện trạng thái đang đồng bộ và được tự tải bản mới về.
export function sync(mode = "auto", { interactive = false, boot = false } = {}) {
  if (!enabled || !meta.user) return Promise.resolve();
  if (running) return interactive || mode !== "auto" ? running.then(() => sync(mode, { interactive })) : running;
  clearTimeout(pushTimer);
  pushTimer = 0;
  if (!tokenValid()) {
    setStatus("reauth");
    return Promise.resolve();
  }
  if (!navigator.onLine) {
    if (interactive) setStatus("error", "Đang mất mạng. Dữ liệu vẫn lưu trên máy và sẽ đồng bộ khi có mạng.");
    addEventListener("online", () => sync(), { once: true });
    return Promise.resolve();
  }
  if (interactive) setStatus("syncing");
  let failed = false;
  running = (async () => {
    try {
      await runSyncHooks();
      const remote = await findRemote();
      if (mode === "pull") {
        if (!remote) throw new Error("Chưa có bản sao lưu nào trên Drive.");
        return await download(remote);
      }
      if (!remote || mode === "push") return await upload(remote?.id, true);
      if (remote.updatedAt === meta.lastRemoteAt) {
        pendingRemote = null;
        if (meta.dirty) return await upload(remote.id);
        return markClean(changeSeq);
      }
      // Drive có bản khác với bản máy này biết lần cuối (thiết bị khác vừa lưu, hoặc lần đầu trên máy này).
      const localChanged = meta.lastRemoteAt == null ? hasLocalProgress() : meta.dirty;
      const canApply = interactive || (boot && !userActive && Date.now() - bootAt < BOOT_WINDOW);
      if (!localChanged && canApply) return await download(remote);
      pendingRemote = remote;
      setStatus(localChanged ? "conflict" : "update");
    } catch (e) {
      failed = true;
      if (e.reauth) setStatus("reauth");
      else setStatus("error", e.message || String(e));
      if (meta.dirty) schedulePush(); // thử lại ở nhịp sau
    } finally {
      running = null;
    }
  })().then(() => {
    // Thành công thì xoá trạng thái lỗi/đang đồng bộ cũ; còn bản mới/xung đột chờ người dùng thì giữ nguyên.
    if (!failed && !pendingRemote) setStatus("idle");
  });
  return running;
}

// Người dùng chọn cách xử lý khi có bản mới / xung đột.
export const useRemote = () => sync("pull", { interactive: true });
export const keepLocal = () => sync("push", { interactive: true });

export async function signIn() {
  try {
    setStatus("syncing");
    await requestToken(meta.user ? "" : "consent");
    const u = await (await api("https://www.googleapis.com/oauth2/v3/userinfo")).json();
    if (meta.user && meta.user.email !== u.email) {
      // Đổi tài khoản: coi như lần đầu với tài khoản mới (dữ liệu riêng của tài khoản cũ như key AI đồng bộ thì gỡ).
      runSignOutHooks();
      meta = { dirty: meta.dirty, localAt: meta.localAt };
      pendingRemote = null;
    }
    meta.user = { email: u.email, name: u.name, picture: u.picture };
    saveMeta();
    await sync("auto", { interactive: true });
  } catch (e) {
    setStatus("error", e.message || String(e));
  }
}

export function signOut() {
  runSignOutHooks();
  if (token && window.google?.accounts?.oauth2) google.accounts.oauth2.revoke(token.access_token, () => {});
  token = null;
  pendingRemote = null;
  clearTimeout(pushTimer);
  pushTimer = 0;
  meta = { dirty: meta.dirty, localAt: meta.localAt };
  rawRemove.call(localStorage, TOKEN_KEY);
  saveMeta();
  setStatus("idle");
}

export function installCloudSync() {
  if (!enabled) return;
  patchStorage();
  const active = () => (userActive = true);
  addEventListener("pointerdown", active, { once: true, capture: true });
  addEventListener("keydown", active, { once: true, capture: true });
  if (meta.user) {
    if (tokenValid()) setTimeout(() => whenIdle(() => sync("auto", { boot: true })), BOOT_DELAY);
    else setStatus("reauth");
  }
  const ready = () => meta.user && tokenValid() && !running;
  document.addEventListener("visibilitychange", () => {
    if (!ready()) return;
    if (document.visibilityState === "hidden") {
      // Rời tab/đóng trang: đẩy ngay phần chưa lưu (không chờ nhịp PUSH_GAP).
      if (meta.dirty) sync();
    } else if (Date.now() - lastCheckAt > CHECK_GAP) whenIdle(() => sync());
  });
}
