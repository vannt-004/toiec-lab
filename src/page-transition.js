// Màn chuyển cảnh khi phải tải lại trang (đổi bộ nội dung ETS ↔ Collection, nhận dữ liệu đồng bộ).
// Trang cũ: phủ màn mờ dần (~0.3s) rồi mới tải lại.
// Trang mới: script trong <head> của index.html bật lại màn phủ ngay từ lần vẽ đầu tiên
// (che khung HTML thô lúc chưa có giao diện); main.jsx gọi finishPageTransition() khi app đã vẽ xong.
// Toàn bộ CSS nằm trong <style id="critical"> của index.html để có hiệu lực trước khi bundle tải.
const KEY = "ets-switching";
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function reloadWithTransition(text, go = () => location.reload()) {
  const h = document.documentElement;
  try { sessionStorage.setItem(KEY, text); } catch {}
  h.dataset.switchLabel = text;
  h.classList.remove("sw-out");
  h.classList.add("sw-on");
  if (reduced()) return go();
  h.classList.add("sw-in");
  setTimeout(go, 320);
}

export function finishPageTransition() {
  const h = document.documentElement;
  if (!h.classList.contains("sw-on")) return;
  const started = performance.now();
  const ready = () => document.querySelector(".sidebar-brand") && document.querySelector("#motivation-root > *");
  const fonts = Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 600))]);
  const wait = () => {
    if (!ready() && performance.now() - started < 4000) return setTimeout(wait, 50);
    fonts.then(() => requestAnimationFrame(() => requestAnimationFrame(() => {
      h.classList.add("sw-out");
      setTimeout(() => {
        h.classList.remove("sw-on", "sw-in", "sw-out");
        delete h.dataset.switchLabel;
      }, reduced() ? 0 : 480);
    })));
  };
  wait();
}
