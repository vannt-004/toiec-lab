// Chuyển màn sang hành khác: một đợt hạt của hành mới quét qua màn hình đúng một lần (khoảng 1,5 giây) rồi gỡ hẳn canvas.
// Ngoài lúc đó không có hạt nào trên màn hình và không có vòng lặp nào chạy.
import "./element-wave.css";

const TAU = Math.PI * 2, MAX_DPR = 2, ALPHA = 0.85, SPEED = 1.35;
// Số hạt trên màn 1440×900, tự co theo diện tích.
const WAVES = {
  hoa: { ember: 46, flame: 26 }, thuy: { swell: 2, bubble: 26 }, moc: { leaf: 34, pollen: 16 },
  kim: { streak: 5, sparkle: 26 }, tho: { dust: 44, crystal: 9 },
};

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (list) => list[(Math.random() * list.length) | 0];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeOut = (k) => 1 - (1 - k) ** 3;
// Hiện nhanh, tan chậm.
const envelope = (k, inn = 0.12, out = 0.35) => clamp01(k / inn) * clamp01((1 - k) / out);

// Quầng sáng vẽ sẵn, mỗi màu một ảnh SVG.
const glows = new Map();
function drawGlow(ctx, color, x, y, r) {
  if (!glows.has(color)) {
    const img = new Image(64, 64);
    img.src = "data:image/svg+xml," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><radialGradient id="g"><stop stop-color="${color}"/><stop offset=".3" stop-color="${color}" stop-opacity=".53"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient><path fill="url(#g)" d="M0 0h64v64H0z"/></svg>`);
    glows.set(color, img);
  }
  const img = glows.get(color);
  if (img.complete && img.naturalWidth) ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
}
const dot = (ctx, color, x, y, r) => {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
};

// Hỏa: bốc lên theo đường sin, lan từ góc dưới phải sang trái, vừa bay vừa nhỏ dần.
function rising({ w, h }) {
  const x = rand(0, w);
  return { x, y: h + 14, travel: h * rand(0.6, 1.15), life: rand(0.9, 1.5), delay: (1 - x / w) * 0.35, freq: rand(0.006, 0.014), phase: rand(0, TAU), amp: rand(8, 30), drift: rand(-40, 30) };
}
function risingAt(p, k) {
  const y = p.y - p.travel * easeOut(k), turn = y * p.freq + p.phase;
  return { y, x: p.x + p.drift * k + Math.sin(turn) * p.amp, lean: Math.cos(turn) * p.amp * p.freq };
}

// spawn → dữ liệu hạt (life, delay tính bằng giây); draw → vẽ tại tuổi k ∈ [0,1].
const KINDS = {
  ember: {
    spawn: (env) => ({ ...rising(env), size: rand(2.4, 5.6), color: pick(["#FF4D2D", "#FF7A00", "#FF7A00", "#FFC42E"]) }),
    draw(ctx, p, k) {
      const { x, y } = risingAt(p, k), r = p.size * (1 - 0.7 * k);
      ctx.globalAlpha = ALPHA * envelope(k, 0.08, 0.6);
      drawGlow(ctx, "#FFC42E", x, y, r * 4.5);
      dot(ctx, p.color, x, y, r);
    },
  },
  flame: {
    spawn: (env) => ({ ...rising(env), size: rand(7.5, 15), color: pick(["#FF4D2D", "#FF7A00"]) }),
    draw(ctx, p, k, env) {
      const { x, y, lean } = risingAt(p, k), s = p.size * (1 - 0.65 * k), flick = 1 + 0.18 * Math.sin(env.time * 9 + p.phase);
      ctx.globalAlpha = ALPHA * 0.85 * envelope(k, 0.08, 0.6);
      ctx.save();
      ctx.translate(x, y); ctx.rotate(-lean); ctx.scale(s, s * flick);
      for (const [color, m] of [[p.color, 1], ["#FFC42E", 0.55]]) {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -1.5 * m);
        ctx.bezierCurveTo(0.2 * m, -0.7 * m, 0.72 * m, -0.2 * m, 0.62 * m, 0.4 * m);
        ctx.bezierCurveTo(0.5 * m, 1 * m, -0.5 * m, 1 * m, -0.62 * m, 0.4 * m);
        ctx.bezierCurveTo(-0.68 * m, -0.1 * m, -0.15 * m, -0.6 * m, 0, -1.5 * m);
        ctx.fill();
      }
      ctx.restore();
    },
  },
  // Thủy: con sóng dâng từ đáy rồi rút xuống, kèm bọt khí.
  swell: {
    spawn: () => ({ life: rand(1.5, 1.8), delay: 0, phase: rand(0, TAU), top: rand(0.42, 0.6), color: pick(["#48CAE4", "#00B4D8"]) }),
    draw(ctx, p, k, { w, h, time }) {
      const level = h + 40 - Math.sin(Math.PI * easeOut(k) ** 1.3) * (h * (1 - p.top) + 40);
      ctx.globalAlpha = 0.2 * envelope(k, 0.1, 0.4);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.moveTo(0, h);
      for (let x = 0; x <= w + 24; x += 24) ctx.lineTo(x, level + Math.sin(x * 0.006 + time * 4 + p.phase) * 26 + Math.sin(x * 0.015 - time * 3) * 8);
      ctx.lineTo(w + 24, h); ctx.fill();
    },
  },
  bubble: {
    spawn: ({ w, h }) => ({ x: rand(0, w), y: h + rand(0, 60), vx: rand(20, 90), vy: rand(220, 520), life: rand(1.1, 1.8), delay: 0, size: rand(5, 14), phase: rand(0, TAU) }),
    draw(ctx, p, k) {
      const t = k * p.life, x = p.x + p.vx * t, y = p.y - p.vy * t + Math.sin(x * 0.012 + p.phase) * 16, r = p.size, a = ALPHA * envelope(k, 0.15, 0.3);
      ctx.globalAlpha = a * 0.4;
      dot(ctx, "#CAF0F8", x, y, r);
      ctx.globalAlpha = a * 0.75;
      ctx.strokeStyle = "#00B4D8"; ctx.lineWidth = Math.max(0.9, r * 0.13);
      ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.stroke();
      ctx.strokeStyle = "#0077E6"; ctx.lineWidth = Math.max(1, r * 0.17); ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(x, y, r * 0.62, 3.5, 4.6); ctx.stroke();
    },
  },
  // Mộc: lá cuốn theo gió từ trái sang phải.
  leaf: {
    spawn({ w, h }) {
      const vx = rand(700, 1300);
      return { x: rand(-260, -20), y: rand(-0.05, 0.95) * h, vx, vy: rand(-60, 160), life: Math.min(1.6, (w * rand(0.9, 1.3)) / vx), delay: rand(0, 0.35), size: rand(10, 20), tilt: rand(-0.6, 0.6), swing: rand(2.4, 5), phase: rand(0, TAU), color: pick(["#2DC653", "#6EDE8A", "#1B9A3E"]) };
    },
    draw(ctx, p, k) {
      const t = k * p.life, sway = Math.sin(t * p.swing + p.phase), s = p.size * (0.88 + 0.12 * sway);
      ctx.globalAlpha = ALPHA * 0.8 * envelope(k, 0.12, 0.25);
      ctx.save();
      ctx.translate(p.x + p.vx * t, p.y + p.vy * t + sway * 16);
      ctx.rotate(p.tilt + sway * 0.55);
      ctx.scale(s, s * (0.62 + 0.38 * Math.cos(t * p.swing * 0.8 + p.phase)));
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.moveTo(-1, 0); ctx.bezierCurveTo(-0.5, -0.75, 0.45, -0.7, 1, 0); ctx.bezierCurveTo(0.45, 0.7, -0.5, 0.75, -1, 0); ctx.fill();
      ctx.strokeStyle = "#1B9A3E"; ctx.lineWidth = 0.09;
      ctx.beginPath(); ctx.moveTo(-1.25, 0.03); ctx.lineTo(0.75, 0); ctx.stroke();
      ctx.restore();
    },
  },
  pollen: {
    spawn: ({ w, h }) => ({ x: rand(-80, w * 0.6), y: rand(0, h), vx: rand(260, 620), vy: rand(-7, 3), life: rand(0.9, 1.6), delay: 0, size: rand(1.2, 2.6), phase: rand(0, TAU), color: pick(["#6EDE8A", "#B7EFC5"]) }),
    draw(ctx, p, k) {
      const t = k * p.life, x = p.x + p.vx * t, y = p.y + p.vy * t + Math.sin(t * 0.9 + p.phase) * 14;
      ctx.globalAlpha = ALPHA * envelope(k, 0.25, 0.35);
      drawGlow(ctx, p.color, x, y, p.size * 5);
      dot(ctx, "#2DC653", x, y, p.size * 0.6);
    },
  },
  // Kim: vệt sáng lướt chéo và các điểm loé.
  streak: {
    spawn: ({ w, h }) => ({ x: rand(-0.5, 0.5) * w, y: rand(0.5, 1.4) * h, len: rand(220, 460), travel: w * rand(0.7, 1.1), life: rand(0.6, 1), delay: rand(0, 0.35), width: rand(2, 5) }),
    draw(ctx, p, k) {
      const dx = 0.9, dy = -0.43, s = p.travel * k, x = p.x + dx * s, y = p.y + dy * s, tx = x - dx * p.len, ty = y - dy * p.len;
      const g = ctx.createLinearGradient(tx, ty, x, y);
      g.addColorStop(0, "#94A3B800"); g.addColorStop(0.7, "#94A3B8aa"); g.addColorStop(0.93, "#FEF08A"); g.addColorStop(1, "#FEF08A00");
      ctx.globalAlpha = ALPHA * Math.sin(Math.PI * k) * 0.8;
      ctx.strokeStyle = g; ctx.lineWidth = p.width; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke();
    },
  },
  sparkle: {
    spawn: ({ w, h }) => ({ x: rand(0, w), y: rand(0, h), life: rand(0.6, 1.1), delay: rand(0, 0.7), size: rand(8, 18), turn: rand(-0.4, 0.4) }),
    draw(ctx, p, k) {
      const b = Math.sin(Math.PI * k) ** 2;
      ctx.globalAlpha = ALPHA * b * 0.7;
      drawGlow(ctx, "#FEF08A", p.x, p.y, p.size * 1.7);
      ctx.save();
      ctx.translate(p.x, p.y); ctx.rotate(p.turn * k); ctx.scale(b, b);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const d = i % 2 ? p.size * 0.17 : p.size, a = (i * TAU) / 8;
        ctx[i ? "lineTo" : "moveTo"](Math.cos(a) * d, Math.sin(a) * d);
      }
      ctx.closePath();
      ctx.fillStyle = "#FEF08A"; ctx.fill();
      ctx.globalAlpha = ALPHA * b;
      ctx.strokeStyle = "#94A3B8"; ctx.lineWidth = 0.9; ctx.stroke();
      ctx.restore();
    },
  },
  // Thổ: bụi vàng và phiến đá dâng lên chậm.
  dust: {
    spawn: ({ w, h }) => ({ x: rand(0, w), y: h + 10, vx: rand(3, 13), rise: rand(180, 900), life: rand(1.2, 1.9), delay: 0, size: rand(1.7, 3.9), color: pick(["#DDB892", "#E9C46A", "#F4A261"]) }),
    draw(ctx, p, k) {
      const x = p.x + p.vx * k * p.life, y = p.y - p.rise * easeOut(k);
      ctx.globalAlpha = ALPHA * envelope(k, 0.2, 0.35);
      drawGlow(ctx, "#E9C46A", x, y, p.size * 4);
      dot(ctx, p.color, x, y, p.size);
    },
  },
  crystal: {
    spawn({ w, h }) {
      const n = pick([5, 6, 6]), turn = rand(0, TAU), size = rand(12, 26);
      return { x: rand(0, w), y: h * 1.05, rise: rand(180, 650), life: rand(1.4, 1.9), delay: 0, spin: rand(0.4, 1) * pick([-1, 1]), color: pick(["#9C6644", "#DDB892", "#E9C46A", "#F4A261"]),
        pts: [...Array(n)].map((_, i) => { const a = turn + (i / n) * TAU, r = rand(0.78, 1) * size; return [Math.cos(a) * r, Math.sin(a) * r]; }) };
    },
    draw(ctx, p, k) {
      const a = ALPHA * envelope(k, 0.2, 0.3);
      ctx.save();
      ctx.translate(p.x, p.y - p.rise * easeOut(k)); ctx.rotate(p.spin * k * p.life);
      p.pts.forEach(([x, y], i) => {
        const [nx, ny] = p.pts[(i + 1) % p.pts.length];
        ctx.globalAlpha = a * (0.12 + 0.1 * (i % 3));
        ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x, y); ctx.lineTo(nx, ny); ctx.fill();
      });
      ctx.restore();
    },
  },
};

let stop = () => {};
function play(el) {
  stop();
  const canvas = document.createElement("canvas"), ctx = canvas.getContext("2d");
  const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, MAX_DPR);
  canvas.className = "el-wave";
  canvas.setAttribute("aria-hidden", "true");
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  ctx.scale(dpr, dpr);
  document.body.append(canvas);
  const env = { w, h, time: 0 }, area = Math.min(1.5, Math.max(0.35, (w * h) / (1440 * 900)));
  let items = Object.entries(WAVES[el]).flatMap(([kind, n]) => [...Array(Math.max(1, Math.round(n * area)))].map(() => ({ kind, ...KINDS[kind].spawn(env) })));
  let raf = 0, last = performance.now();
  stop = () => { cancelAnimationFrame(raf); canvas.remove(); };
  const frame = (now) => {
    // Chặn hạt nhảy cóc khi quay lại tab.
    env.time += Math.min(0.05, Math.max(0, (now - last) / 1000)) * SPEED;
    last = now;
    ctx.clearRect(0, 0, w, h);
    items = items.filter((p) => env.time < p.delay + p.life);
    for (const p of items) if (env.time >= p.delay) KINDS[p.kind].draw(ctx, p, (env.time - p.delay) / p.life, env);
    if (items.length) raf = requestAnimationFrame(frame);
    else stop();
  };
  raf = requestAnimationFrame(frame);
}

export function installElementWave() {
  const html = document.documentElement, still = matchMedia("(prefers-reduced-motion: reduce)");
  let last = html.dataset.el;
  new MutationObserver(() => {
    const el = html.dataset.el;
    if (el === last) return;
    last = el;
    if (WAVES[el] && !still.matches) play(el);
  }).observe(html, { attributes: true, attributeFilter: ["data-el"] });
}
