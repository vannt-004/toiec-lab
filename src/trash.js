// Thùng rác từ vựng: các từ "không cần ôn nữa".
// Lưu trong state tiến độ (state.trash = { [idTừ]: thờiĐiểm }) nên tách riêng theo từng bộ nội dung,
// còn tiến độ SRS của từ vẫn được giữ nguyên để khôi phục lại không mất gì.

export const isTrashed = (state, id) => !!state?.trash?.[id];
export const trashCount = (state) => Object.keys(state?.trash || {}).length;

// Danh sách từ còn ôn (loại từ trong thùng rác). Giữ nguyên tham chiếu khi thùng rác trống.
export function activeWords(words, state) {
  return trashCount(state) ? words.filter((w) => !state.trash[w.id]) : words;
}
export function trashedWords(words, state) {
  return trashCount(state) ? words.filter((w) => state.trash[w.id]) : [];
}

// State dùng để hiển thị: bỏ từ trong thùng rác khỏi lịch học (plan.days) để mục tiêu ngày, bản đồ nhiệt khớp số từ còn ôn.
// activity (chuỗi ngày học, từ đã học) cố ý không đụng tới: bỏ từ vào thùng rác không được làm mất chuỗi ngày.
// off(id): từ đã bị loại khỏi kho học (vocab-keep-2026.js) cũng được bỏ khỏi lịch như vậy.
export function viewState(state, off) {
  if ((!trashCount(state) && !off) || !state.plan?.days) return state;
  const t = state.trash || {};
  const days = {};
  for (const [d, ids] of Object.entries(state.plan.days)) days[d] = ids.filter((id) => !t[id] && !off?.(id));
  return { ...state, plan: { ...state.plan, days } };
}

// Hàm thuần: trả state mới với các từ `ids` được đưa vào / lấy ra khỏi thùng rác.
export function withTrash(state, ids, on, now = Date.now()) {
  const trash = { ...(state.trash || {}) };
  for (const id of ids) {
    if (on) trash[id] = now;
    else delete trash[id];
  }
  return { ...state, trash };
}

// Các màn không cần truyền props: gửi sự kiện, App xử lý, lưu và hiện thông báo "Hoàn tác".
const send = (words, on) => dispatchEvent(new CustomEvent("ets-trash", { detail: { words: [].concat(words), on } }));
export const trashWords = (words) => send(words, true);
export const restoreWords = (words) => send(words, false);
