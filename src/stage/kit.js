import { circle, path, solid, group, qpts, outBack } from "./theme.js";

// Đồ nghề chung cho các hoạt cảnh (actions.js, props.js).

const NUM = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50 };
export const num = (w) => NUM[String(w || "").toLowerCase()] || parseInt(w, 10) || 0;

// tô nét (không nền), đầu nét tròn
export const stroke = (o, c, w) => ((o.fill = "transparent"), (o.stroke = c), (o.linewidth = w), (o.cap = "round"), (o.join = "round"), o);

// nảy vào: scale theo easeOutBack, hiện dần
export const pop = (o, x) => {
  o.scale = Math.max(0.001, outBack(x));
  o.opacity = Math.min(1, x * 3);
};

// điểm trên đường gấp khúc theo tỉ lệ f ∈ [0,1] (các điểm cách đều nhau)
export const at = (pts, f) => {
  const i = Math.min(pts.length - 2, Math.floor(f * (pts.length - 1)));
  const u = f * (pts.length - 1) - i;
  return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * u, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * u];
};

// các điểm trên cung tròn (0 = bên phải, -π/2 = đỉnh, chiều kim đồng hồ)
export const arcPts = (cx, cy, r, a0, a1, n = 16) => Array.from({ length: n + 1 }, (_, i) => [cx + r * Math.cos(a0 + ((a1 - a0) * i) / n), cy + r * Math.sin(a0 + ((a1 - a0) * i) / n)]);

// người tí hon (đầu + thân vòm), đáy ở y = 8
export function token(color, s = 1) {
  const g = group(solid(path([[-6, 8], ...qpts([-6, 8], [-6, 1], [0, 1], 5), ...qpts([0, 1], [6, 1], [6, 8], 5)], true), color), solid(circle(0, -4, 4.2), "#f6d5bd"));
  g.scale = s;
  return g;
}
