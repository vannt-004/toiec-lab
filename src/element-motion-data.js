// Hạt của hành bắn từ viền nút ra ngoài khi bấm: animation Lottie tự dựng theo đúng cỡ px của nút, chạy một lần.
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).concat(1);

const PALETTE = {
  kim: ["#d9b24a", "#94a3b8", "#e2bf5a"],
  moc: ["#22a865", "#5cb97a", "#8fce6a"],
  thuy: ["#0a84ff", "#38bdf8", "#48cae4"],
  hoa: ["#ff4d2d", "#ff7a00", "#ffb02e"],
  tho: ["#b9772c", "#e0a526", "#ddb892"],
};
/* ---------- Hình ---------- */
const still = (k) => ({ a: 0, k });
// Đường cong từ danh sách [đỉnh, tiếp tuyến vào, tiếp tuyến ra].
const path = (pts, closed = true) => ({ ty: "sh", ks: still({ c: closed, v: pts.map((p) => p[0]), i: pts.map((p) => p[1] || [0, 0]), o: pts.map((p) => p[2] || [0, 0]) }) });
const circle = (d) => ({ ty: "el", p: still([0, 0]), s: still([d, d]) });
const fill = (c) => ({ ty: "fl", c: still(rgb(c)), o: still(100) });
const stroke = (c, w, o = 100) => ({ ty: "st", c: still(rgb(c)), o: still(o), w: still(w), lc: 2, lj: 2 });

// Mỗi hình rộng khoảng 30 đơn vị; tỉ lệ thật đặt ở từng hạt.
const SHAPES = {
  flame: (c) => [path([[[0, -16], [-2, 6], [2, 6]], [[10, 5], [0, -7], [0, 7]], [[0, 14], [7, 0], [-7, 0]], [[-10, 5], [0, 7], [0, -7]]]), fill(c)],
  ember: (c) => [circle(18), fill(c)],
  bubble: (c) => [circle(22), stroke(c, 5)],
  drop: (c) => [path([[[0, -13], [0, 0], [0, 0]], [[8, 4], [-1, -5], [0, 5]], [[0, 12], [5, 0], [-5, 0]], [[-8, 4], [0, 5], [1, -5]]]), fill(c)],
  leaf: (c) => [path([[[-15, 0], [0, 0], [6, -11]], [[15, -1], [-7, -10], [-7, 10]], [[-15, 0], [6, 11], [0, 0]]]), fill(c)],
  spark: (c) => [path([[[0, -16]], [[3.5, -3.5]], [[16, 0]], [[3.5, 3.5]], [[0, 16]], [[-3.5, 3.5]], [[-16, 0]], [[-3.5, -3.5]]]), fill(c)],
  pebble: (c) => [path([[[-8, -3]], [[1, -9]], [[9, -1]], [[5, 8]], [[-6, 7]]]), fill(c)],
  grain: (c) => [circle(12), fill(c)],
};

/* ---------- Khung hình ---------- */
const TAU = Math.PI * 2, FPS = 30;
const TR = { ty: "tr", p: still([0, 0]), a: still([0, 0]), s: still([100, 100]), r: still(0), o: still(100) };
const size = (v) => [v, v, 100];
const key = (t, v) => ({ t, s: Array.isArray(v) ? v : [v], o: { x: [0], y: [0] }, i: { x: [1], y: [1] } });

// Lấy mẫu chuyển động theo t∈[0,1] thành keyframe tuyến tính.
function track(frames, fn, step = 3) {
  const k = [];
  for (let f = 0; f <= frames; f += step) k.push(key(f, fn(f / frames)));
  return { a: 1, k };
}
const layer = (frames, shapes, ks = {}) => ({
  ddd: 0, ty: 4, sr: 1, ip: 0, op: frames, st: 0, bm: 0, ao: 0,
  ks: { p: still([0, 0, 0]), s: still([100, 100, 100]), r: still(0), o: still(100), a: still([0, 0, 0]), ...ks },
  shapes: [{ ty: "gr", it: [...shapes, TR] }],
});
function particle(frames, shape, color, motion) {
  const at = (name, dflt) => track(frames, (t) => motion(t)[name] ?? dflt);
  return layer(frames, SHAPES[shape](color), { p: at("p"), s: at("s", [100, 100, 100]), r: at("r", 0), o: at("o", 100) });
}
const comp = (w, h, frames, layers) => ({ v: "5.7.4", fr: FPS, ip: 0, op: frames, w, h, assets: [], layers: layers.map((l, i) => ({ ...l, ind: i + 1 })) });

/* ---------- Đường viền ---------- */
// Khung bo góc (bốn bán kính riêng). point(u): điểm trên chu vi và góc pháp tuyến hướng ra ngoài.
function outline(w, h, radii) {
  const max = Math.min(w, h) / 2;
  const [a, b, c, d] = radii.map((r) => Math.min(max, r));
  const corners = [
    { r: b, cx: w - b, cy: b, from: -90 }, { r: c, cx: w - c, cy: h - c, from: 0 },
    { r: d, cx: d, cy: h - d, from: 90 }, { r: a, cx: a, cy: a, from: 180 },
  ];
  const on = (k, deg) => [k.cx + k.r * Math.cos((deg * Math.PI) / 180), k.cy + k.r * Math.sin((deg * Math.PI) / 180)];
  const parts = [];
  let prev = on(corners[3], 270), length = 0;
  corners.forEach((k) => {
    const p = on(k, k.from);
    const line = Math.hypot(p[0] - prev[0], p[1] - prev[1]), arc = (Math.PI / 2) * k.r, start = prev;
    parts.push({ len: line, at: (u) => ({ x: start[0] + (p[0] - start[0]) * u, y: start[1] + (p[1] - start[1]) * u, deg: k.from }) });
    parts.push({ len: arc, at: (u) => { const [x, y] = on(k, k.from + 90 * u); return { x, y, deg: k.from + 90 * u }; } });
    length += line + arc;
    prev = on(k, k.from + 90);
  });
  const point = (u) => {
    let s = (((u % 1) + 1) % 1) * length;
    for (const part of parts) {
      if (s <= part.len && part.len) return part.at(s / part.len);
      s -= part.len;
    }
    return parts[0].at(0);
  };
  return { point, length };
}

/* ---------- Bấm nút ---------- */
export const BURST_PAD = 44;
const FLY = { hoa: ["flame", "ember"], thuy: ["drop", "bubble"], moc: ["leaf", "leaf"], kim: ["spark", "spark"], tho: ["pebble", "grain"] };

export function burstScene(el, { w, h, radii }) {
  const frames = 21, line = outline(w, h, radii), n = Math.min(26, Math.max(12, Math.round(line.length / 34)));
  return comp(w + BURST_PAD * 2, h + BURST_PAD * 2, frames, [...Array(n)].map((_, i) => {
    const p = line.point((i + 0.5) / n), rad = (p.deg * Math.PI) / 180, far = i % 2 ? 18 : 30;
    return particle(frames, FLY[el][i % 2], PALETTE[el][i % 3], (u) => {
      const e = 6 + far * (1 - (1 - u) ** 3);
      return { p: [BURST_PAD + p.x + Math.cos(rad) * e, BURST_PAD + p.y + Math.sin(rad) * e, 0], o: u >= 1 ? 0 : Math.min(1, (1 - u) * 1.8) * 100, s: size((i % 2 ? 34 : 48) * (1 - 0.6 * u)), r: p.deg + 90 + u * 120 };
    });
  }));
}
