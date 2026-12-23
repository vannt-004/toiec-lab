// Minh hoạ Ngũ hành: mỗi hành có một cảnh giấy cắt riêng ở góc trên phải (paper-art.js)
// và một glyph nhỏ dùng cho huy hiệu. Cảnh nằm sau nội dung (z-index -1), không bắt chuột,
// đổi bằng hiệu ứng mờ dần khi html[data-el] thay đổi.
import "./element-art.css";
import { paperMarkup } from "./paper-art.js";
import "./paper-art.css";

// name: tên nội bộ; sound: nhãn hiển thị cho âm; area: khu vực học tương ứng (hiển thị cho người dùng).
export const EL_META = {
  kim: { name: "Kim", sound: "Chuông", area: "Tổng quan" },
  moc: { name: "Mộc", sound: "Lá", area: "Từ vựng · Bài đọc" },
  thuy: { name: "Thủy", sound: "Nước", area: "Nghe · Dịch · Viết" },
  hoa: { name: "Hỏa", sound: "Lửa", area: "Luyện đề" },
  tho: { name: "Thổ", sound: "Đất", area: "Ngữ pháp" },
};

// Glyph 24×24, tô bằng currentColor.
export const GLYPH = {
  hoa: `<path d="M12 2.5c.6 3.2 4.8 5.3 4.8 10.2a4.8 4.8 0 0 1-9.6 0c0-2.4 1.2-3.9 2.4-4.9-.1 2 .8 3.3 2 3.6-.5-3.3-.4-6.2.4-8.9z" fill="currentColor" opacity=".9"/><path d="M12 14.2c1.1.9 1.9 1.9 1.9 3.1a1.9 1.9 0 0 1-3.8 0c0-1.2.8-2.2 1.9-3.1z" fill="#fff" opacity=".75"/>`,
  thuy: `<path d="M12 2.8s-6.2 7-6.2 11.4a6.2 6.2 0 0 0 12.4 0C18.2 9.8 12 2.8 12 2.8z" fill="currentColor" opacity=".9"/><path d="M9.2 14.6a3 3 0 0 0 2.4 2.9" fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`,
  moc: `<path d="M4.5 19.5C4.2 11 9.6 4.9 20 4c-.4 10.3-6.6 15.8-15.5 15.5z" fill="currentColor" opacity=".9"/><path d="M5 19 15 9" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`,
  kim: `<path d="M7 4h10l4.5 5.2L12 20.5 2.5 9.2z" fill="currentColor" opacity=".9"/><path d="M2.5 9.2h19M9.4 4 12 20.5 14.6 4" fill="none" stroke="#fff" stroke-width="1.3" stroke-linejoin="round" opacity=".75"/>`,
  tho: `<circle cx="17" cy="6.5" r="2.6" fill="currentColor" opacity=".55"/><path d="M1.8 20.5 8.6 9.4l4 6.2 2.7-3.8 6.9 8.7z" fill="currentColor" opacity=".9"/><path d="M6 17.4h4.5M12.6 18.6h3.8" stroke="#fff" stroke-width="1.3" stroke-linecap="round" opacity=".7"/>`,
};

export const glyphSvg = (el, size = 16) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${GLYPH[el] || GLYPH.kim}</svg>`;

let host, current;
function render(el) {
  if (el === current) return;
  current = el;
  if (!host) {
    host = document.createElement("div");
    host.className = "el-scene";
    host.setAttribute("aria-hidden", "true");
    document.body.prepend(host);
  }
  const layer = document.createElement("div");
  layer.className = "el-layer";
  layer.dataset.scene = el;
  layer.innerHTML = `<div class="el-hero">${paperMarkup(el, { sky: false })}</div>`;
  for (const old of host.querySelectorAll(".el-layer:not(.out)")) {
    old.classList.add("out");
    setTimeout(() => old.remove(), 700);
  }
  host.append(layer);
  requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add("in")));
}

export function installElementArt() {
  const sync = () => render(document.documentElement.dataset.el || "kim");
  sync();
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ["data-el"] });
}
