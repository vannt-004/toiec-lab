// Hiệu ứng Ngũ hành ở cấp màn hình, tối giản:
//  1. Đổi hành: một quầng màu mềm loé từ góc minh hoạ rồi tan (đi cùng lớp giấy trượt vào ở element-art).
//  2. Glyph hành (tĩnh) cho tiêu đề trang và mục menu đang mở.
//  3. Viền màn hình: một đường mảnh màu hành, đứng yên.
import "./element-fx.css";
import "./element-aura.css";
import "./element-edge.css";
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
const ANIM = {
  hoa: `<style>.a{transform-origin:20px 30px;animation:f 1.1s ease-in-out infinite}.b{transform-origin:20px 30px;animation:f .75s ease-in-out infinite reverse}@keyframes f{50%{transform:scale(.88,1.14) skewX(-4deg)}}</style><path class="a" fill="#f7845f" d="M20 4c1.5 5 9 8.5 9 17a9 9 0 0 1-18 0c0-4.5 2.2-7.2 4.5-9-.2 3.6 1.5 6 3.7 6.6C18.3 13.5 18.5 8.5 20 4z"/><path class="b" fill="#ffd166" d="M20 20c2 1.8 3.6 3.6 3.6 6a3.6 3.6 0 0 1-7.2 0c0-2.4 1.6-4.2 3.6-6z"/>`,
  thuy: `<style>.d{animation:b 1.6s ease-in-out infinite}.r{transform-origin:20px 35px;animation:r 1.6s ease-out infinite}@keyframes b{50%{transform:translateY(-3px)}}@keyframes r{0%{transform:scale(.3);opacity:1}100%{transform:scale(1.25);opacity:0}}</style><ellipse class="r" cx="20" cy="35" rx="14" ry="3" fill="none" stroke="#6fb0ee" stroke-width="1.8"/><g class="d"><path fill="#5ea7ee" d="M20 3S10 14.5 10 21a10 10 0 0 0 20 0C30 14.5 20 3 20 3z"/><path d="M15 21.5a5 5 0 0 0 4 5" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>`,
  moc: `<style>.l{transform-origin:20px 22px;animation:s 2s ease-in-out infinite}.m{transform-origin:20px 24px;animation:s 2s ease-in-out infinite reverse}@keyframes s{50%{transform:rotate(12deg)}}</style><path d="M20 37V20" stroke="#4c9e67" stroke-width="2.6" stroke-linecap="round"/><path class="l" fill="#5cb97a" d="M20 22C21 13 27 7 37 7c0 9.5-6.5 15-17 15z"/><path class="m" fill="#94d6a6" d="M20 25C19 17.5 14 13 4 13c0 7.5 5 12 16 12z"/>`,
  kim: `<style>.s{transform-box:fill-box;transform-origin:center;animation:t 1.6s ease-in-out infinite}.s2{animation-delay:-.8s}.h{animation:h 2.4s ease-in-out infinite}@keyframes t{0%,100%{transform:scale(.3);opacity:.3}50%{transform:scale(1) rotate(45deg);opacity:1}}@keyframes h{0%,60%{transform:translateX(-30px)}100%{transform:translateX(30px)}}</style><clipPath id="c"><path d="M12 10h16l6 7-14 17L6 17z"/></clipPath><path fill="#b9c3d0" d="M12 10h16l6 7-14 17L6 17z"/><path fill="#e6eaf0" d="M12 10h8l-4 7H6zM20 10h8l6 7H24z"/><path fill="#8d9aac" d="M20 34 24 17h10z"/><g clip-path="url(#c)"><path class="h" fill="#fff" opacity=".85" d="M14 6h5L9 38H4z"/></g><path class="s" fill="#e2bf5a" d="M33 1c.5 3 1.2 3.7 4 4-2.8.4-3.5 1-4 4-.5-3-1.2-3.6-4-4 2.8-.3 3.5-1 4-4z"/><path class="s s2" fill="#9aa6b6" d="M6 26c.3 2.2.9 2.7 3 3-2.1.3-2.7.8-3 3-.3-2.2-.9-2.7-3-3 2.1-.3 2.7-.8 3-3z"/>`,
  tho: `<style>.u{animation:u 2.4s ease-in-out infinite}.p{animation:p 2.4s ease-in-out infinite}@keyframes u{50%{transform:translateY(-4px)}}@keyframes p{50%{transform:translateY(-1.5px)}}</style><circle class="u" cx="29" cy="11" r="6" fill="#f2c96b"/><path class="p" fill="#d9ad62" d="M1 35 14 13l7 10 5-6 13 18z"/><path fill="#fff" opacity=".75" d="M14 13l3.4 5-2.2 1.2-1.2-2-2.2 2z"/><path fill="#b98d4e" d="M1 34.5h38V37H1z"/>`,
};
const STILL = "<style>*{animation:none!important}</style>";
const uri = (svg) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">${svg}${STILL}</svg>`)}")`;
function injectGlyphStyles() {
  const st = document.createElement("style");
  st.dataset.elFx = "";
  st.textContent = Object.entries(ANIM).map(([k, v]) => `html[data-el="${k}"]{--el-anim:${uri(v)}}`).join("\n");
  document.head.append(st);
}

/* ---------------- 3. Viền màn hình (element-edge.css) ---------------- */
function mountEdge() {
  const e = document.createElement("div");
  e.className = "el-edge";
  e.setAttribute("aria-hidden", "true");
  e.innerHTML = ["t", "r", "b", "l"].map((k) => `<i class="ee-rim ${k}"></i>`).join("");
  document.body.append(e);
}

export function installElementFx() {
  injectGlyphStyles();
  mountEdge();
  let last = document.documentElement.dataset.el;
  new MutationObserver(() => {
    const el = document.documentElement.dataset.el;
    if (el && el !== last && !reduced()) bloom(el);
    last = el;
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-el"] });
}
