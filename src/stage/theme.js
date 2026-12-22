import Two from "two.js";

// Hình cơ bản + nhịp chuyển động dùng chung cho sân khấu Two.js (màu lấy theo bài từ illustLook).
const FONT = "Inter, system-ui, sans-serif";

export const ease = (a, b, k) => a + (b - a) * k;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ---- primitive (không tự thêm vào scene; gom vào group rồi two.add) ----
export const circle = (x, y, r) => new Two.Circle(x, y, r);
export const ellipse = (x, y, rx, ry) => new Two.Ellipse(x, y, rx, ry);
export const rrect = (x, y, w, h, r) => new Two.RoundedRectangle(x, y, w, h, r);
export const rect = (x, y, w, h) => new Two.Rectangle(x, y, w, h);
export const path = (pts, closed = false, curved = false) =>
  new Two.Path(
    pts.map(([x, y]) => new Two.Anchor(x, y)),
    closed,
    curved,
  );
export function solid(shape, color, opacity = 1) {
  shape.fill = color;
  shape.noStroke();
  shape.opacity = opacity;
  return shape;
}
export function group(...items) {
  const g = new Two.Group();
  g.add(...items);
  return g;
}

export const text = (value, x, y, o = {}) =>
  new Two.Text(value, x, y, { family: FONT, size: 14, weight: 600, fill: "#333", alignment: "center", baseline: "middle", ...o });

// đo chữ thật để bong bóng/khối vừa khít, không tràn
let ctx;
export function measure(s, size = 14, weight = 600) {
  ctx ||= document.createElement("canvas").getContext("2d");
  ctx.font = `${weight} ${size}px ${FONT}`;
  return ctx.measureText(s).width;
}
export function fit(s, size, max, weight = 600) {
  if (measure(s, size, weight) <= max) return s;
  let t = s;
  while (t.length > 1 && measure(t + "…", size, weight) > max) t = t.slice(0, -1);
  return t + "…";
}

// đường cong bậc hai a→c→b lấy mẫu thành n điểm (bỏ điểm đầu) để ghép path từ lệnh "Q" của SVG
export const qpts = (a, c, b, n = 8) =>
  Array.from({ length: n }, (_, i) => {
    const t = (i + 1) / n,
      u = 1 - t;
    return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]];
  });

// làm tối một màu dạng "hsl(H S% L%)" (dùng cho cánh tay cùng tông với thân)
export const darken = (hsl, d = 12) => hsl.replace(/(\d+(?:\.\d+)?)%\)$/, (_, l) => `${Math.max(0, +l - d)}%)`);

// nhịp chuyển động
export const k01 = (t, start, dur) => clamp((t - start) / dur, 0, 1);
export const outCubic = (x) => 1 - Math.pow(1 - x, 3);
export const inOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const outBack = (x) => 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2);
