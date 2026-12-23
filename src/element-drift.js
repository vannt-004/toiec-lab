// Không khí Ngũ hành ở mức vừa phải: vài hạt trôi ngang qua màn hình theo hành đang mở.
//  Hỏa: tro lửa bay chéo lên · Mộc: lá rơi chéo · Thủy: bọt nước nổi · Kim: ánh lấp lánh · Thổ: bụi nắng trôi.
// Mỗi hạt là một phần tử với hoạt ảnh CSS (chỉ transform/opacity → GPU), không có vòng lặp JS.
import "./element-drift.css";

const R = (a, b) => a + Math.random() * (b - a);
// n: số hạt; mỗi hạt: vị trí xuất phát, quãng trôi, thời lượng, cỡ
const KIND = {
  hoa: { n: 11, make: () => ({ x: R(-5, 85) + "vw", y: R(92, 104) + "vh", dx: R(12, 34) + "vw", dy: -R(55, 105) + "vh", dur: R(9, 16), s: R(8, 15) }) },
  moc: { n: 6, make: () => ({ x: R(30, 105) + "vw", y: -R(4, 10) + "vh", dx: -R(18, 42) + "vw", dy: R(100, 118) + "vh", dur: R(16, 24), s: R(11, 17), rot: R(260, 560) + "deg" }) },
  thuy: { n: 8, make: () => ({ x: R(0, 98) + "vw", y: R(96, 106) + "vh", dx: R(-6, 6) + "vw", dy: -R(60, 108) + "vh", dur: R(12, 20), s: R(6, 14) }) },
  kim: { n: 8, make: () => ({ x: R(4, 96) + "vw", y: R(8, 92) + "vh", dx: R(-2, 2) + "vw", dy: -R(2, 5) + "vh", dur: R(5, 9), s: R(8, 15) }) },
  tho: { n: 10, make: () => ({ x: -R(4, 10) + "vw", y: R(20, 90) + "vh", dx: R(104, 118) + "vw", dy: R(-10, 6) + "vh", dur: R(22, 34), s: R(4, 7) }) },
};

let host;
function render(el) {
  if (!host) {
    host = document.createElement("div");
    host.className = "el-drift";
    host.setAttribute("aria-hidden", "true");
    document.body.append(host);
  }
  for (const old of host.querySelectorAll(".dr-set:not(.out)")) {
    old.classList.add("out");
    setTimeout(() => old.remove(), 800);
  }
  const k = KIND[el];
  if (!k || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const set = document.createElement("div");
  set.className = "dr-set";
  set.dataset.el = el;
  for (let i = 0; i < k.n; i++) {
    const p = k.make(), d = document.createElement("i");
    // độ trễ âm: hạt đã ở giữa hành trình ngay khi vào trang, không ùa ra cùng lúc
    d.style.cssText = `--x:${p.x};--y:${p.y};--dx:${p.dx};--dy:${p.dy};--dur:${p.dur.toFixed(1)}s;--delay:${(-Math.random() * p.dur).toFixed(1)}s;--s:${p.s.toFixed(1)}px;--rot:${p.rot || "0deg"};--sway:${R(1.8, 3.6).toFixed(1)}s`;
    d.innerHTML = "<b></b>";
    set.append(d);
  }
  host.append(set);
  requestAnimationFrame(() => requestAnimationFrame(() => set.classList.add("in")));
}

export function installElementDrift() {
  let cur;
  const sync = () => {
    const el = document.documentElement.dataset.el || "kim";
    if (el !== cur) render((cur = el));
  };
  sync();
  new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ["data-el"] });
}
