// Đồng bộ API key Gemini qua Google Drive (tùy chọn, mặc định tắt).
// - Key nằm trong một file riêng ở thư mục ẩn appDataFolder: không hiện trong Drive, không nằm trong file sao lưu
//   tiến độ, chỉ app này đọc được. Chỉ xin thêm quyền drive.appdata khi người dùng bật.
// - Máy khác đăng nhập cùng tài khoản (quyền vẫn còn) tự nhận key ở lần đồng bộ; hoặc bấm "Lấy key đã lưu trên Drive".
// - Gỡ key / tắt đồng bộ: xoá file trên Drive; các máy khác tự gỡ key ở lần đồng bộ sau.
// - Đăng xuất đồng bộ hoặc đổi tài khoản Google: gỡ key đã đồng bộ khỏi máy này.
import { enabled as cloudEnabled, snapshot, appDataReady, grantAppData, appData, onCloudSync, onCloudSignOut } from "./cloud-sync.js";
import { aiConf, saveAiConf, onAiChange } from "./ai.js";
import { planKeySync, keyFp, validKey } from "./ai-key-plan.js";

const FILE = "toeic-ai-key.json";
const PENDING = "toeic-ai-sync"; // không bắt đầu bằng "ets-" → không nằm trong file sao lưu
const EVT = "toeic-ai-sync-changed";

let status = { busy: false, error: "", note: "" };
const emit = () => dispatchEvent(new CustomEvent(EVT));
const setStatus = (patch) => {
  status = { ...status, ...patch };
  emit();
};

function readPending() {
  try {
    return JSON.parse(localStorage.getItem(PENDING)) || {};
  } catch {
    return {};
  }
}
function writePending(patch) {
  const next = { ...readPending(), ...patch };
  for (const k of Object.keys(next)) if (!next[k]) delete next[k];
  try {
    if (Object.keys(next).length) localStorage.setItem(PENDING, JSON.stringify(next));
    else localStorage.removeItem(PENDING);
  } catch {}
  emit();
}

export function keySyncState() {
  const conf = aiConf(),
    p = readPending();
  return {
    available: cloudEnabled,
    signedIn: !!snapshot().user,
    ready: appDataReady(),
    on: !!conf.synced,
    pendingPush: !!p.push,
    pendingDelete: !!p.del,
    ...status,
  };
}
export function onKeySyncChange(fn) {
  const offAi = onAiChange(fn);
  addEventListener(EVT, fn);
  addEventListener("ets-cloud", fn);
  return () => {
    offAi();
    removeEventListener(EVT, fn);
    removeEventListener("ets-cloud", fn);
  };
}

// ---------- thao tác với Drive ----------
const payload = (c) => ({
  app: "toeic-lab",
  kind: "gemini-api-key",
  version: 1,
  key: c.key,
  model: c.model || "",
  models: (c.models || []).slice(0, 80),
});

async function findRemote() {
  const remote = await appData.find(FILE);
  if (remote) return remote;
  // Danh sách tìm kiếm của Drive có thể chậm vài giây sau khi tạo file → hỏi thẳng theo id đã biết.
  const id = aiConf().syncId;
  return id ? appData.get(id) : null;
}

async function pushNow(remote) {
  const c = aiConf();
  if (!c.key) return;
  const r = await appData.write(FILE, payload(c), remote?.id);
  saveAiConf({ synced: true, syncedAt: r.updatedAt, syncFp: keyFp(c), syncId: r.id });
  writePending({ push: false });
}

async function pullNow(remote) {
  const d = await appData.read(remote.id);
  if (!validKey(d?.key)) throw new Error("File key trên Google Drive không hợp lệ.");
  const models = Array.isArray(d.models) ? d.models.filter((m) => m && typeof m.id === "string").map((m) => ({ id: m.id, label: String(m.label || m.id) })) : [];
  const c = { key: d.key, model: typeof d.model === "string" ? d.model : "", models };
  saveAiConf({ ...c, synced: true, syncedAt: remote.updatedAt, syncFp: keyFp(c), syncId: remote.id });
  writePending({ noAuto: false });
}

async function deleteRemote(knownId) {
  // Xoá mọi bản (phòng khi hai máy cùng tạo), tối đa vài vòng.
  if (knownId) await appData.remove(knownId);
  for (let i = 0; i < 3; i++) {
    const r = await appData.find(FILE);
    if (!r) break;
    await appData.remove(r.id);
  }
  writePending({ del: false });
}

// Một lượt đồng bộ key (chạy trong nhịp đồng bộ của cloud-sync và sau khi đổi key/model).
let running = null;
async function tick() {
  if (!appDataReady()) return;
  if (running) return running;
  running = (async () => {
    try {
      const remote = await findRemote();
      const action = planKeySync({ conf: aiConf(), remote, pending: readPending() });
      if (action === "delete-remote") await deleteRemote(remote.id);
      else if (action === "done-delete") writePending({ del: false });
      else if (action === "clear-local") {
        saveAiConf(null);
        setStatus({ note: "Key AI đã được gỡ khỏi Google Drive ở máy khác nên cũng đã gỡ khỏi máy này." });
      } else if (action === "push") await pushNow(remote);
      else if (action === "pull") {
        await pullNow(remote);
        setStatus({ note: "Đã nhận key AI từ Google Drive." });
      }
      if (status.error) setStatus({ error: "" });
    } catch (e) {
      if (!e?.reauth) setStatus({ error: e?.message || String(e) });
      throw e;
    } finally {
      running = null;
    }
  })();
  return running;
}

async function withBusy(fn) {
  setStatus({ busy: true, error: "", note: "" });
  try {
    return await fn();
  } catch (e) {
    setStatus({ error: e?.reauth ? "Phiên Google đã hết hạn. Bấm lại để đăng nhập." : e?.message || String(e) });
    throw e;
  } finally {
    setStatus({ busy: false });
  }
}

// ---------- dùng từ giao diện (gọi trong thao tác click: có thể mở popup xin quyền) ----------

/** Bật đồng bộ: lưu key của máy này lên Drive (thay bản cũ nếu có). */
export const enableKeySync = () =>
  withBusy(async () => {
    if (!aiConf().key) throw new Error("Kết nối key trước rồi mới bật đồng bộ.");
    await grantAppData();
    await pushNow(await findRemote());
    writePending({ noAuto: false, del: false });
    setStatus({ note: "Đã lưu key vào thư mục ẩn của app trên Google Drive." });
  });

/** Tắt đồng bộ: xoá key trên Drive, máy này vẫn giữ key. */
export const disableKeySync = () =>
  withBusy(async () => {
    const id = aiConf().syncId;
    saveAiConf({ synced: false, syncedAt: 0, syncFp: "", syncId: "" });
    writePending({ push: false, del: true });
    try {
      await grantAppData();
      await deleteRemote(id);
      setStatus({ note: "Đã xoá key khỏi Google Drive. Máy này vẫn giữ key." });
    } catch (e) {
      setStatus({ note: "Chưa xoá được trên Drive lúc này — sẽ tự xoá ở lần đồng bộ tới." });
      if (!/đóng cửa sổ|popup/i.test(e?.message || "")) console.warn("[ai-key-sync]", e);
    }
  });

/** Gỡ key khỏi máy này; nếu key đang đồng bộ thì xoá luôn trên Drive (các máy khác tự gỡ theo). */
export async function removeKey() {
  const c = aiConf();
  saveAiConf(null);
  if (!c.synced) {
    // Máy này không đồng bộ: chỉ gỡ ở đây, và đừng tự kéo key trên Drive về lại.
    writePending({ noAuto: true, push: false });
    setStatus({ note: "", error: "" });
    return;
  }
  writePending({ push: false, del: true });
  await withBusy(async () => {
    try {
      await grantAppData();
      await deleteRemote(c.syncId);
      setStatus({ note: "Đã gỡ key khỏi máy này và khỏi Google Drive." });
    } catch {
      setStatus({ note: "Đã gỡ key khỏi máy này. Key trên Drive sẽ được xoá ở lần đồng bộ tới." });
    }
  }).catch(() => {});
}

/** Lấy key đã lưu trên Drive về máy này. */
export const fetchKeyFromDrive = () =>
  withBusy(async () => {
    await grantAppData();
    const remote = await findRemote();
    if (!remote) throw new Error("Google Drive chưa có key nào. Ở máy đã kết nối key, bật “Đồng bộ key qua Google Drive” trước.");
    await pullNow(remote);
    setStatus({ note: "Đã lấy key từ Google Drive." });
  });

// ---------- cài đặt lúc khởi động ----------
let installed = false,
  pushTimer = 0;
export function installAiKeySync() {
  if (installed || !cloudEnabled) return;
  installed = true;
  onCloudSync(tick);
  onCloudSignOut(() => {
    // Key đã đồng bộ thuộc về tài khoản Google vừa đăng xuất → gỡ khỏi máy này.
    if (aiConf().synced) saveAiConf(null);
    writePending({ push: false, noAuto: false });
    setStatus({ busy: false, error: "", note: "" });
  });
  // Đổi key/model trên máy đang đồng bộ → lưu lên Drive (gom các thay đổi liền nhau).
  onAiChange(() => {
    const c = aiConf();
    if (!c.synced || !c.key || keyFp(c) === c.syncFp) return;
    if (!readPending().push) writePending({ push: true });
    clearTimeout(pushTimer);
    pushTimer = setTimeout(() => appDataReady() && tick().catch(() => {}), 1500);
  });
}
