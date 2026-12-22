// Hiệu ứng Ngũ hành nằm PHÍA TRÊN giao diện (không bị component che):
//  1. Chuyển cảnh toàn màn hình khi đổi hành.
//  2. Hạt hiệu ứng tại điểm bấm.
//  3. Glyph động (data-URI SVG) cho tiêu đề trang và mục menu đang mở.
//  4. Viền màn hình: ánh sáng rìa + vệt sáng chạy quanh chu vi (mountEdge).
import "./element-fx.css";
import "./element-aura.css";
import "./element-atmos.css";
import "./element-edge.css";
const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const R = (a, b) => a + Math.random() * (b - a);
const pick = (a) => a[(Math.random() * a.length) | 0];

export const PALETTE = {
  hoa: ["#e11d48", "#fb7185", "#fbbf24", "#be123c"],
  thuy: ["#0ea5e9", "#38bdf8", "#7dd3fc", "#1d4ed8"],
  moc: ["#10b981", "#34d399", "#6ee7b7", "#047857"],
  kim: ["#94a3b8", "#e2c275", "#cbd5e1", "#475569"],
  tho: ["#b45309", "#fbbf24", "#d97706", "#92400e"],
};

const SHAPE = {
  hoa: (c) => `<svg viewBox="0 0 10 14"><path fill="${c}" d="M5 0C6 3 10 5 10 9a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3C3 6 4 3 5 0z"/></svg>`,
  thuy: (c) => `<svg viewBox="0 0 10 14"><path fill="${c}" d="M5 0S0 6 0 9a5 5 0 0 0 10 0C10 6 5 0 5 0z"/><path d="M2.6 9.4a2.4 2.4 0 0 0 1.8 2.2" stroke="#fff" stroke-width="1" fill="none" opacity=".8"/></svg>`,
  moc: (c) => `<svg viewBox="0 0 14 10"><path fill="${c}" d="M0 9C2 3 7 0 14 0c-1 6-5 10-14 9z"/><path d="M1 8.5 10 2.5" stroke="#fff" stroke-width=".8" opacity=".7"/></svg>`,
  kim: (c) => `<svg viewBox="-12 -12 24 24"><path fill="${c}" d="M0-12C1.5-3 3-1.5 12 0 3 1.5 1.5 3 0 12-1.5 3-3 1.5-12 0-3-1.5-1.5-3 0-12Z"/></svg>`,
  tho: (c) => `<svg viewBox="0 0 10 10"><path fill="${c}" d="M2 1 7 0l3 4-2 5-5 1-3-4z"/></svg>`,
};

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
function spawn(html, css, keyframes, opts) {
  const n = document.createElement("div");
  n.className = "el-fx-p";
  n.innerHTML = html;
  Object.assign(n.style, css);
  layer().append(n);
  const a = n.animate(keyframes, { fill: "both", ...opts });
  a.onfinish = a.oncancel = () => n.remove();
  return n;
}

/* ---------------- 2. Phản hồi khi bấm: tinh giản ----------------
   Một vòng loang mảnh màu hành + 5 hạt nhỏ bay rất ngắn rồi tan (~450ms). */
function burst(el, x, y) {
  const col = PALETTE[el] || PALETTE.kim, shape = SHAPE[el] || SHAPE.kim;
  const at = (s) => ({ left: x - s / 2 + "px", top: y - s / 2 + "px", width: s + "px", height: s + "px" });
  spawn("", { ...at(16), border: `1.5px solid ${col[0]}`, borderRadius: "50%", opacity: 0 },
    [{ transform: "scale(.4)", opacity: 0.55 }, { transform: "scale(2.6)", opacity: 0 }],
    { duration: 460, easing: "cubic-bezier(.2,.7,.3,1)" });
  const N = 5, off = Math.random() * Math.PI * 2;
  for (let i = 0; i < N; i++) {
    const s = R(5, 8), a = off + (i / N) * Math.PI * 2, d = R(14, 24);
    const dx = Math.cos(a) * d, dy = Math.sin(a) * d - (el === "hoa" ? 8 : 0) + (el === "tho" || el === "thuy" ? 6 : 0);
    spawn(shape(i % 2 ? col[1] : col[0]), at(s),
      [{ transform: "translate(0,0) scale(.6) rotate(0)", opacity: 0.85 },
       { transform: `translate(${dx}px,${dy}px) scale(1) rotate(${el === "moc" || el === "kim" ? 90 : 0}deg)`, opacity: 0 }],
      { duration: R(380, 480), easing: "cubic-bezier(.2,.6,.3,1)" });
  }
}

/* ---------------- 1. Chuyển cảnh toàn màn hình ---------------- */
const FLAME_D = "M50 0C58 26 100 42 100 86a50 50 0 0 1-100 0c0-22 12-36 24-44-2 20 8 32 20 34C40 52 40 26 50 0z";
function sweep(el) {
  const W = innerWidth, H = innerHeight, col = PALETTE[el];
  const wash = (bg, dur = 1000) =>
    spawn("", { inset: "0", background: bg }, [{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 0 }], { duration: dur, easing: "ease-in-out" });

  if (el === "hoa") {
    wash(`linear-gradient(to top, ${col[0]}66, ${col[2]}22 55%, transparent)`, 1100);
    const n = Math.ceil(W / 64) + 2;
    for (let i = 0; i < n; i++) {
      const w = R(90, 170), h = w * 1.4 * R(1.2, 2.1), c1 = pick(col), c2 = col[2];
      spawn(`<svg viewBox="0 0 100 136" preserveAspectRatio="none"><defs><linearGradient id="g${i}" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><path fill="url(#g${i})" d="${FLAME_D}"/></svg>`,
        { left: i * 64 - 40 + R(-20, 20) + "px", bottom: "-20px", width: w + "px", height: h + "px", transformOrigin: "50% 100%", opacity: 0.9 },
        [{ transform: "translateY(100%) scaleY(.6)" }, { transform: `translateY(${R(-6, 6)}%) scaleY(1.1)`, offset: 0.4 },
         { transform: "translateY(-30%) scaleY(.4)", opacity: 0 }],
        { duration: R(850, 1150), delay: R(0, 160), easing: "cubic-bezier(.3,.6,.4,1)" });
    }
  } else if (el === "thuy") {
    const wave = (c, delay, op) =>
      spawn(`<svg viewBox="0 0 100 100" preserveAspectRatio="none"><defs><linearGradient id="wv${delay}" x1="0" x2="1"><stop offset="0" stop-color="${c}" stop-opacity="0"/><stop offset=".7" stop-color="${c}" stop-opacity=".85"/><stop offset="1" stop-color="${c}"/></linearGradient></defs><path fill="url(#wv${delay})" d="M0 0H82C92 8 76 17 86 25S76 42 86 50 76 67 86 75 76 92 82 100H0Z"/><path fill="none" stroke="#fff" stroke-opacity=".8" stroke-width=".6" vector-effect="non-scaling-stroke" d="M82 0C92 8 76 17 86 25S76 42 86 50 76 67 86 75 76 92 82 100"/></svg>`,
        { top: "0", left: "0", width: W * 0.7 + "px", height: "100%", opacity: op },
        [{ transform: `translateX(${-W * 0.7}px)` }, { transform: `translateX(${W}px)` }],
        { duration: 1050, delay, easing: "cubic-bezier(.55,.1,.35,1)" });
    wave(col[2], 0, 0.85); wave(col[1], 90, 0.7); wave(col[0], 170, 0.45);
    for (let i = 0; i < 22; i++) {
      const s = R(8, 22), x = R(0, W);
      spawn("", { left: x + "px", top: H + "px", width: s + "px", height: s + "px", borderRadius: "50%", border: `2px solid ${col[0]}`, background: "#ffffff66" },
        [{ transform: "translateY(0)", opacity: 0 }, { opacity: 0.9, offset: 0.2 }, { transform: `translate(${R(-30, 30)}px,${-H * R(0.4, 0.9)}px)`, opacity: 0 }],
        { duration: R(900, 1300), delay: R(100, 400), easing: "ease-out" });
    }
  } else if (el === "moc") {
    wash(`radial-gradient(ellipse at 0% 60%, ${col[2]}88, transparent 70%)`, 1200);
    for (let i = 0; i < 34; i++) {
      const s = R(18, 40), y0 = R(-0.1, 1) * H, rot = R(360, 900);
      spawn(SHAPE.moc(pick(col)), { left: "0", top: y0 + "px", width: s + "px", height: s * 0.72 + "px" },
        [{ transform: `translate(${-60}px,0) rotate(0)`, opacity: 0 },
         { transform: `translate(${W * 0.45}px,${R(-120, 80)}px) rotate(${rot / 2}deg)`, opacity: 1, offset: 0.5 },
         { transform: `translate(${W + 60}px,${R(-60, 160)}px) rotate(${rot}deg)`, opacity: 0.2 }],
        { duration: R(1000, 1500), delay: R(0, 260), easing: "cubic-bezier(.4,.1,.5,1)" });
    }
  } else if (el === "kim") {
    wash(`linear-gradient(120deg, transparent, ${col[2]}55, transparent)`, 900);
    spawn("", { top: -H * 0.5 + "px", left: "0", width: W * 0.35 + "px", height: H * 2 + "px",
      background: `linear-gradient(90deg, transparent, #ffffffdd 40%, ${col[1]}66 50%, #ffffffdd 60%, transparent)` },
      [{ transform: `translateX(${-W * 0.5}px) rotate(18deg)` }, { transform: `translateX(${W * 1.2}px) rotate(18deg)` }],
      { duration: 900, easing: "cubic-bezier(.5,0,.3,1)" });
    for (let i = 0; i < 26; i++) {
      const s = R(14, 34);
      spawn(SHAPE.kim(pick([col[0], col[1], col[1]])), { left: R(0, W) + "px", top: R(0, H) + "px", width: s + "px", height: s + "px" },
        [{ transform: "scale(0) rotate(0)", opacity: 0 }, { transform: "scale(1.2) rotate(90deg)", opacity: 1, offset: 0.5 }, { transform: "scale(0) rotate(180deg)", opacity: 0 }],
        { duration: R(500, 800), delay: R(0, 500), easing: "ease-in-out" });
    }
  } else if (el === "tho") {
    const hill = (c, d, delay, hgt) =>
      spawn(`<svg viewBox="0 0 100 40" preserveAspectRatio="none"><path fill="${c}" d="${d}"/></svg>`,
        { left: "0", bottom: "0", width: "100%", height: H * hgt + "px" },
        [{ transform: "translateY(100%)" }, { transform: "translateY(0)", offset: 0.42 }, { transform: "translateY(0)", offset: 0.55 }, { transform: "translateY(100%)" }],
        { duration: 1150, delay, easing: "cubic-bezier(.5,0,.3,1)" });
    hill("#f3e1b6", "M0 40V14L18 4 34 16 52 2 72 18 86 8 100 16V40Z", 0, 0.62);
    hill("#e2c080", "M0 40V22C20 12 36 20 52 14S82 12 100 20V40Z", 70, 0.45);
    hill("#c9a063", "M0 40V28C24 22 50 30 70 24S92 26 100 28V40Z", 140, 0.28);
    for (let i = 0; i < 26; i++) {
      const s = R(6, 14);
      spawn(SHAPE.tho(pick(col)), { left: R(0, W) + "px", top: H * R(0.45, 0.75) + "px", width: s + "px", height: s + "px" },
        [{ transform: "translate(0,40px) rotate(0)", opacity: 0 }, { transform: `translate(${R(-30, 30)}px,${-R(40, 140)}px) rotate(${R(90, 200)}deg)`, opacity: 1, offset: 0.4 },
         { transform: `translate(${R(-50, 50)}px,${R(60, 160)}px) rotate(${R(200, 400)}deg)`, opacity: 0 }],
        { duration: R(900, 1250), delay: R(150, 400), easing: "cubic-bezier(.3,.5,.6,1)" });
    }
  }
}

/* ---------------- 3. Glyph động cho tiêu đề & menu ---------------- */
const ANIM = {
  hoa: `<style>.a{transform-origin:20px 30px;animation:f 1.1s ease-in-out infinite}.b{transform-origin:20px 30px;animation:f .75s ease-in-out infinite reverse}@keyframes f{50%{transform:scale(.88,1.14) skewX(-4deg)}}</style><path class="a" fill="#f7845f" d="M20 4c1.5 5 9 8.5 9 17a9 9 0 0 1-18 0c0-4.5 2.2-7.2 4.5-9-.2 3.6 1.5 6 3.7 6.6C18.3 13.5 18.5 8.5 20 4z"/><path class="b" fill="#ffd166" d="M20 20c2 1.8 3.6 3.6 3.6 6a3.6 3.6 0 0 1-7.2 0c0-2.4 1.6-4.2 3.6-6z"/>`,
  thuy: `<style>.d{animation:b 1.6s ease-in-out infinite}.r{transform-origin:20px 35px;animation:r 1.6s ease-out infinite}@keyframes b{50%{transform:translateY(-3px)}}@keyframes r{0%{transform:scale(.3);opacity:1}100%{transform:scale(1.25);opacity:0}}</style><ellipse class="r" cx="20" cy="35" rx="14" ry="3" fill="none" stroke="#6fb0ee" stroke-width="1.8"/><g class="d"><path fill="#5ea7ee" d="M20 3S10 14.5 10 21a10 10 0 0 0 20 0C30 14.5 20 3 20 3z"/><path d="M15 21.5a5 5 0 0 0 4 5" stroke="#fff" stroke-width="2.2" fill="none" stroke-linecap="round"/></g>`,
  moc: `<style>.l{transform-origin:20px 22px;animation:s 2s ease-in-out infinite}.m{transform-origin:20px 24px;animation:s 2s ease-in-out infinite reverse}@keyframes s{50%{transform:rotate(12deg)}}</style><path d="M20 37V20" stroke="#4c9e67" stroke-width="2.6" stroke-linecap="round"/><path class="l" fill="#5cb97a" d="M20 22C21 13 27 7 37 7c0 9.5-6.5 15-17 15z"/><path class="m" fill="#94d6a6" d="M20 25C19 17.5 14 13 4 13c0 7.5 5 12 16 12z"/>`,
  kim: `<style>.s{transform-box:fill-box;transform-origin:center;animation:t 1.6s ease-in-out infinite}.s2{animation-delay:-.8s}.h{animation:h 2.4s ease-in-out infinite}@keyframes t{0%,100%{transform:scale(.3);opacity:.3}50%{transform:scale(1) rotate(45deg);opacity:1}}@keyframes h{0%,60%{transform:translateX(-30px)}100%{transform:translateX(30px)}}</style><clipPath id="c"><path d="M12 10h16l6 7-14 17L6 17z"/></clipPath><path fill="#b9c3d0" d="M12 10h16l6 7-14 17L6 17z"/><path fill="#e6eaf0" d="M12 10h8l-4 7H6zM20 10h8l6 7H24z"/><path fill="#8d9aac" d="M20 34 24 17h10z"/><g clip-path="url(#c)"><path class="h" fill="#fff" opacity=".85" d="M14 6h5L9 38H4z"/></g><path class="s" fill="#e2bf5a" d="M33 1c.5 3 1.2 3.7 4 4-2.8.4-3.5 1-4 4-.5-3-1.2-3.6-4-4 2.8-.3 3.5-1 4-4z"/><path class="s s2" fill="#9aa6b6" d="M6 26c.3 2.2.9 2.7 3 3-2.1.3-2.7.8-3 3-.3-2.2-.9-2.7-3-3 2.1-.3 2.7-.8 3-3z"/>`,
  tho: `<style>.u{animation:u 2.4s ease-in-out infinite}.p{animation:p 2.4s ease-in-out infinite}@keyframes u{50%{transform:translateY(-4px)}}@keyframes p{50%{transform:translateY(-1.5px)}}</style><circle class="u" cx="29" cy="11" r="6" fill="#f2c96b"/><path class="p" fill="#d9ad62" d="M1 35 14 13l7 10 5-6 13 18z"/><path fill="#fff" opacity=".75" d="M14 13l3.4 5-2.2 1.2-1.2-2-2.2 2z"/><path fill="#b98d4e" d="M1 34.5h38V37H1z"/>`,
};
const uri = (svg) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">${svg}</svg>`)}")`;
function injectGlyphStyles() {
  const st = document.createElement("style");
  st.dataset.elFx = "";
  st.textContent = Object.entries(ANIM).map(([k, v]) => `html[data-el="${k}"]{--el-anim:${uri(v)}}`).join("\n");
  document.head.append(st);
}

/* ---------------- 4. Viền màn hình (element-edge.css) ----------------
   Ánh sáng rìa 4 cạnh + vệt sáng chạy quanh chu vi + hai vùng sáng góc.
   Thay cho hình trang trí lặp dọc viền trên/dưới. */
function mountEdge() {
  const e = document.createElement("div");
  e.className = "el-edge";
  e.setAttribute("aria-hidden", "true");
  e.innerHTML =
    '<i class="ee-glow"></i><i class="ee-corner tl"></i><i class="ee-corner br"></i>' +
    ["t", "r", "b", "l"].map((k) => `<i class="ee-rim ${k}"><b></b></i>`).join("");
  document.body.append(e);
}

/* ---------------- Cài đặt ---------------- */
// Lớp không khí phủ trên cùng: color grading + light leak + grain (xem element-atmos.css).
function mountAtmosphere() {
  const a = document.createElement("div");
  a.className = "el-atmos";
  a.setAttribute("aria-hidden", "true");
  a.innerHTML = '<div class="el-atmos-wash"></div><div class="el-atmos-leak"></div><div class="el-atmos-grain"></div>';
  document.body.append(a);
}

export function installElementFx() {
  injectGlyphStyles();
  mountEdge();
  mountAtmosphere();
  let last = document.documentElement.dataset.el;
  new MutationObserver(() => {
    const el = document.documentElement.dataset.el;
    if (el && el !== last && !reduced()) sweep(el);
    last = el;
  }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-el"] });

  document.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || reduced()) return;
    const t = e.target.closest?.("button,a[href],[role=button],[role=tab],summary,label,select,.opt,.wc-inner,.card.tile");
    if (!t || t.disabled) return;
    burst(document.documentElement.dataset.el || "kim", e.clientX, e.clientY);
  }, true);
}
