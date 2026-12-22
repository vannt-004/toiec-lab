// Minh hoạ vector cho Ngũ hành: mỗi hành có một cảnh nền riêng ở góc trên phải
// và một glyph nhỏ dùng cho huy hiệu. Cảnh nằm sau nội dung (z-index -1), không bắt chuột,
// đổi bằng hiệu ứng mờ dần khi html[data-el] thay đổi.
import "./element-art.css";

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

// Số giả ngẫu nhiên ổn định để cảnh không "nhảy" mỗi lần vẽ lại.
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const f = (n) => Math.round(n * 10) / 10;

/* ---------------- Hỏa: ngọn lửa nhiều lớp, sắc ruby → hổ phách + tàn lửa bay lên ---------------- */
const FLAME = "M0 0C-70 0-96-52-72-108-58-140-42-150-40-188-12-162-2-140-6-110 10-132 26-170 16-222 72-182 98-110 82-58 74-24 46 0 0 0Z";
function hoa() {
  const r = rng(7);
  const flame = (x, y, s, mirror, d) => `
    <g transform="translate(${x} ${y}) scale(${mirror ? -s : s} ${s})">
      <g class="ea-flicker" style="animation-delay:${d}s"><path d="${FLAME}" fill="url(#ea-hoa-o)"/></g>
      <g class="ea-flicker ea-fast" style="animation-delay:${d + 0.3}s"><path d="${FLAME}" transform="translate(4 0) scale(.7)" fill="url(#ea-hoa-m)"/></g>
      <g class="ea-flicker ea-faster" style="animation-delay:${d + 0.1}s"><path d="${FLAME}" transform="translate(6 0) scale(.4)" fill="url(#ea-hoa-c)"/></g>
    </g>`;
  let embers = "";
  for (let i = 0; i < 14; i++)
    embers += `<circle class="ea-ember" cx="${f(130 + r() * 240)}" cy="${f(250 + r() * 30)}" r="${f(2 + r() * 3.5)}" fill="${r() > 0.5 ? "#fb7185" : "#fbbf24"}" style="animation-delay:${f(-r() * 6)}s;animation-duration:${f(4 + r() * 4)}s"/>`;
  const hero = `
    <defs>
      <radialGradient id="ea-hoa-glow" cx=".62" cy=".82" r=".62"><stop offset="0" stop-color="#fda4af" stop-opacity=".55"/><stop offset=".5" stop-color="#fecdd3" stop-opacity=".35"/><stop offset="1" stop-color="#fff1f2" stop-opacity="0"/></radialGradient>
      <linearGradient id="ea-hoa-o" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#be123c"/><stop offset=".55" stop-color="#e11d48"/><stop offset="1" stop-color="#fb7185" stop-opacity=".75"/></linearGradient>
      <linearGradient id="ea-hoa-m" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ea580c"/><stop offset="1" stop-color="#fdba74"/></linearGradient>
      <linearGradient id="ea-hoa-c" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#f59e0b"/><stop offset="1" stop-color="#fef3c7"/></linearGradient>
    </defs>
    <ellipse class="ea-pulse" cx="250" cy="236" rx="150" ry="120" fill="url(#ea-hoa-glow)"/>
    ${flame(135, 292, 0.5, true, -0.6)}
    ${flame(350, 294, 0.42, false, -1.1)}
    ${flame(248, 292, 1, false, 0)}
    <ellipse cx="248" cy="294" rx="150" ry="9" fill="#e11d48" opacity=".16"/>
    ${embers}`;
  return { hero };
}

/* ---------------- Thủy: giọt nước + gợn sóng + sóng chân trang ---------------- */
const DROP = "M0-140C0-140-72-58-72-6A72 72 0 0 0 72-6C72-58 0-140 0-140Z";
function thuy() {
  const drop = (x, y, s, d, cls = "ea-bob") => `
    <g transform="translate(${x} ${y}) scale(${s})"><g class="${cls}" style="animation-delay:${d}s">
      <path d="${DROP}" fill="url(#ea-thuy-d)"/>
      <path d="M-40-10a40 40 0 0 0 30 40" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".75"/>
      <ellipse cx="-30" cy="-58" rx="7" ry="13" fill="#fff" opacity=".7" transform="rotate(28 -30 -58)"/>
    </g></g>`;
  const ring = (d) => `<ellipse class="ea-ripple" cx="250" cy="262" rx="150" ry="26" fill="none" stroke="#8fbde9" stroke-width="2.5" style="animation-delay:${d}s"/>`;
  const hero = `
    <defs>
      <linearGradient id="ea-thuy-d" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#dcecfb"/><stop offset="1" stop-color="#78ade3"/></linearGradient>
      <radialGradient id="ea-thuy-g" cx=".6" cy=".7" r=".6"><stop offset="0" stop-color="#dcebfa"/><stop offset="1" stop-color="#eef5fc" stop-opacity="0"/></radialGradient>
    </defs>
    <circle cx="250" cy="190" r="165" fill="url(#ea-thuy-g)"/>
    ${ring(0)}${ring(-1.4)}${ring(-2.8)}
    <ellipse cx="250" cy="262" rx="70" ry="11" fill="#b9d6f2" opacity=".7"/>
    ${drop(250, 224, 1, 0)}
    ${drop(140, 150, 0.36, -1.2)}
    ${drop(358, 120, 0.28, -2.1)}
    ${drop(330, 236, 0.2, -0.7)}`;
  return { hero };
}

/* ---------------- Mộc: cành cây đung đưa + lá rơi + cỏ chân trang ---------------- */
const LEAF = "M0 0C14-20 44-24 66 0 44 24 14 20 0 0Z";
function moc() {
  const r = rng(11);
  const fills = ["#a9dfb8", "#86cf9c", "#c4ebcf", "#6fbf88"];
  const leaf = (x, y, a, s, i) => `
    <g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><g class="ea-sway" style="animation-delay:${f(-i * 0.37)}s">
      <path d="${LEAF}" fill="${fills[i % 4]}"/><path d="M2 0H58" stroke="#fff" stroke-width="2" opacity=".6" stroke-linecap="round"/>
    </g></g>`;
  const pts = [
    [372, 26, 120, 1], [342, 40, 30, 0.85], [318, 62, 140, 1.05], [292, 80, 20, 0.9], [262, 98, 150, 1.1],
    [238, 110, 10, 0.95], [205, 124, 160, 1], [182, 140, 30, 0.85], [158, 162, 170, 0.9], [138, 184, 60, 0.8], [118, 206, 120, 0.75],
  ];
  let falling = "";
  for (let i = 0; i < 6; i++)
    falling += `<g transform="translate(${f(90 + r() * 280)} ${f(40 + r() * 60)})"><g class="ea-fall" style="animation-delay:${f(-r() * 9)}s;animation-duration:${f(8 + r() * 5)}s"><path d="${LEAF}" transform="scale(.32)" fill="${fills[i % 4]}"/></g></g>`;
  const hero = `
    <defs><radialGradient id="ea-moc-g" cx=".55" cy=".45" r=".6"><stop offset="0" stop-color="#ddf3e3"/><stop offset="1" stop-color="#eef8f1" stop-opacity="0"/></radialGradient></defs>
    <circle cx="260" cy="130" r="160" fill="url(#ea-moc-g)"/>
    <g class="ea-branch">
      <path d="M420 6C340 36 296 86 236 108 186 126 142 160 110 214" fill="none" stroke="#b39270" stroke-width="7" stroke-linecap="round"/>
      <path d="M300 82C318 104 322 130 314 152M210 120C214 140 210 158 198 172" fill="none" stroke="#b39270" stroke-width="4" stroke-linecap="round"/>
      ${pts.map(([x, y, a, s], i) => leaf(x, y, a, s, i)).join("")}
      ${leaf(314, 152, 80, 0.7, 2)}${leaf(198, 172, 110, 0.65, 3)}
    </g>
    ${falling}`;
  return { hero };
}

/* ---------------- Kim: cụm pha lê nhiều mặt + vòng kim loại + lấp lánh ---------------- */
function crystal(x, y, s, a) {
  return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">
    <polygon points="-38,-150 0,-205 -10,-150 -14,0 -28,0" fill="#dfe5ec"/>
    <polygon points="0,-205 12,-150 8,0 -14,0 -10,-150" fill="#f8fafc"/>
    <polygon points="0,-205 38,-150 28,0 8,0 12,-150" fill="#b7c2d0"/>
    <polygon points="-38,-150 -10,-150 12,-150 38,-150 0,-205" fill="#fff" opacity=".35"/>
    <path d="M-38-150-28 0H28L38-150 0-205Z" fill="none" stroke="#a3afbf" stroke-width="2" stroke-linejoin="round"/>
  </g>`;
}
const SPARK = "M0-12C1.5-3 3-1.5 12 0 3 1.5 1.5 3 0 12-1.5 3-3 1.5-12 0-3-1.5-1.5-3 0-12Z";
function kim() {
  const spark = (x, y, s, c, d) => `<g transform="translate(${x} ${y}) scale(${s})"><path class="ea-twinkle" style="animation-delay:${d}s" d="${SPARK}" fill="${c}"/></g>`;
  const hero = `
    <defs>
      <radialGradient id="ea-kim-g" cx=".55" cy=".6" r=".6"><stop offset="0" stop-color="#e6eaf0"/><stop offset="1" stop-color="#f2f4f7" stop-opacity="0"/></radialGradient>
      <linearGradient id="ea-kim-sheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
      <clipPath id="ea-kim-clip"><path d="M212 100 250 45 288 100 278 250H222Z"/></clipPath>
    </defs>
    <circle cx="250" cy="170" r="160" fill="url(#ea-kim-g)"/>
    <g class="ea-spin"><circle cx="250" cy="170" r="128" fill="none" stroke="#c9d1dc" stroke-width="2" stroke-dasharray="2 10" stroke-linecap="round"/></g>
    <g class="ea-spin ea-rev"><circle cx="250" cy="170" r="104" fill="none" stroke="#dde2e9" stroke-width="5" stroke-dasharray="40 14"/></g>
    ${crystal(186, 262, 0.62, -16)}
    ${crystal(318, 262, 0.52, 18)}
    ${crystal(250, 250, 1, 0)}
    <g clip-path="url(#ea-kim-clip)"><g transform="skewX(-18)"><rect class="ea-sheen" x="150" y="30" width="44" height="240" fill="url(#ea-kim-sheen)"/></g></g>
    <ellipse cx="250" cy="262" rx="120" ry="8" fill="#cfd6df" opacity=".7"/>
    ${spark(312, 70, 1.4, "#d9be74", 0)}${spark(168, 110, 1, "#a7b2c1", -0.8)}${spark(352, 170, 0.8, "#a7b2c1", -1.6)}${spark(140, 200, 0.7, "#d9be74", -2.2)}${spark(276, 40, 0.6, "#a7b2c1", -1.1)}`;
  return { hero };
}

/* ---------------- Thổ: núi tầng lớp + mặt trời + bụi đất ---------------- */
function tho() {
  const r = rng(5);
  let motes = "";
  for (let i = 0; i < 10; i++)
    motes += `<circle class="ea-mote" cx="${f(110 + r() * 270)}" cy="${f(70 + r() * 150)}" r="${f(1.5 + r() * 2.5)}" fill="#d7b46e" style="animation-delay:${f(-r() * 8)}s"/>`;
  const hero = `
    <defs>
      <radialGradient id="ea-tho-s" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#f6dfa4"/><stop offset=".7" stop-color="#f8e8c2"/><stop offset="1" stop-color="#fcf7ea" stop-opacity="0"/></radialGradient>
      <linearGradient id="ea-tho-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3dfae"/><stop offset="1" stop-color="#f8ecd0"/></linearGradient>
      <linearGradient id="ea-tho-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2c080"/><stop offset="1" stop-color="#efd7a4"/></linearGradient>
      <linearGradient id="ea-tho-c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfa465"/><stop offset="1" stop-color="#e0bf86"/></linearGradient>
    </defs>
    <circle class="ea-float" cx="306" cy="92" r="72" fill="url(#ea-tho-s)"/>
    <path d="M30 270 132 118 186 180 262 78 400 270Z" fill="url(#ea-tho-a)"/>
    <path d="M262 78 282 104 270 112 252 96 238 110Z" fill="#fff" opacity=".7"/>
    <path d="M90 270 182 160 240 218 322 146 400 206V270Z" fill="url(#ea-tho-b)"/>
    <path d="M60 270C120 236 170 226 230 234S340 252 400 236V270Z" fill="url(#ea-tho-c)"/>
    <path d="M86 258C140 240 190 236 240 244S330 258 384 250" fill="none" stroke="#b98d4e" stroke-width="2" stroke-dasharray="1 9" stroke-linecap="round" opacity=".7"/>
    <ellipse cx="150" cy="262" rx="10" ry="5" fill="#c49a5c"/><ellipse cx="168" cy="265" rx="6" ry="3.5" fill="#d4ad70"/><ellipse cx="320" cy="260" rx="8" ry="4" fill="#c49a5c"/>
    ${motes}`;
  return { hero };
}

const SCENES = { hoa, thuy, moc, kim, tho };
const cache = {};
const scene = (el) => (cache[el] ||= (SCENES[el] || kim)());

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
  const { hero } = scene(el);
  const layer = document.createElement("div");
  layer.className = "el-layer";
  layer.dataset.scene = el;
  layer.innerHTML = `
    <svg class="el-hero" viewBox="0 0 420 300" preserveAspectRatio="xMaxYMin meet">${hero}</svg>`;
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
