// Quyết định một lượt đồng bộ key AI với Google Drive (hàm thuần, không đụng mạng/localStorage để dễ kiểm thử).
//
// conf    : cấu hình AI trên máy này { key, model, synced, syncedAt, syncFp }
//           synced   = máy này đang tham gia đồng bộ key
//           syncedAt = updatedAt của bản trên Drive mà máy này biết lần cuối
//           syncFp   = key|model lúc đồng bộ lần cuối (khác đi nghĩa là máy này vừa đổi key/model)
// remote  : file key trên Drive { id, updatedAt } hoặc null nếu không có
// pending : việc còn treo trên máy này { push, del, noAuto }
//           del    = đã gỡ key / tắt đồng bộ khi chưa xoá được trên Drive
//           noAuto = người dùng vừa tự gỡ key ở máy này → không tự kéo key từ Drive về nữa
//
// Kết quả: "delete-remote" | "done-delete" | "clear-local" | "push" | "pull" | "none"

export const keyFp = (c) => `${c?.key || ""}|${c?.model || ""}`;

// Key Gemini là chuỗi ASCII in được, không có khoảng trắng.
export const validKey = (k) => typeof k === "string" && /^[\x21-\x7e]{20,200}$/.test(k);

export function planKeySync({ conf = {}, remote = null, pending = {} }) {
  if (pending.del) return remote ? "delete-remote" : "done-delete";
  // Drive không còn file nhưng máy này đang đồng bộ → đã gỡ ở máy khác, gỡ theo.
  if (!remote) return conf.synced && conf.key ? "clear-local" : "none";
  if (conf.synced && conf.key && (pending.push || keyFp(conf) !== conf.syncFp)) return "push";
  if (!conf.key) return pending.noAuto ? "none" : "pull";
  if (conf.synced && remote.updatedAt > (conf.syncedAt || 0)) return "pull";
  return "none";
}
