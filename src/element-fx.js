// Hiệu ứng Ngũ hành ở cấp màn hình, tối giản:
//  1. Đổi hành: một quầng màu mềm loé từ góc trên phải rồi tan.
//  2. Glyph hành (tĩnh) cho tiêu đề trang và mục menu đang mở.
import "./element-fx.css";
import "./element-aura.css";
import "./element-edge.css";
import { elementIconSvg } from "./element-icon.js";

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

let fxLayer;
function layer() {
  if (!fxLayer || !fxLayer.isConnected) {
    fxLayer = document.createElement("div");
    fxLayer.className = "el-fx";
    fxLayer.setAttribute("aria-hidden", "true");
    document.body.append(fxLayer);
  }
  return fxLayer;
}

/* ---------------- 1. Chuyển hành ---------------- */
const BLOOM = { hoa: "#ff6a3d", thuy: "#38a0f5", moc: "#3fbf75", kim: "#b8c2d0", tho: "#e8b04a" };
function bloom(el) {
  layer().querySelector(".el-bloom")?.remove();
  const n = document.createElement("div");
  n.className = "el-bloom";
  n.style.background = `radial-gradient(70% 60% at 88% 6%, ${BLOOM[el] || BLOOM.kim}2e, transparent 70%)`;
  layer().append(n);
  const a = n.animate([{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: 900, easing: "ease-out" });
  a.onfinish = a.oncancel = () => n.remove();
}

/* ---------------- Glyph hành cho tiêu đề & menu (tĩnh) ---------------- */
const uri = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
function injectGlyphStyles() {
  const st = document.createElement("style");
  st.dataset.elFx = "";
  st.textContent = Object.keys(BLOOM).map((k) => `html[data-el="${k}"]{--el-anim:${uri(elementIconSvg(k))}}`).join("\n");
  document.head.append(st);
}

export function installElementFx() {
  injectGlyphStyles();
  let last = document.documentElement.dataset.el;
  new MutationObserver(() => {
    const el = document.documentElement.dataset.el;
    if (el && el !== last && !reduced()) bloom(el);
    last = el;
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-el"] });
}
