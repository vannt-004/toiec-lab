// Khí lực và cấp của từng hành, tính lại từ nhật ký học (study-log.js) nên không lưu thêm gì.
//   mỗi câu đúng +10 · câu sai +2 · mỗi phút học +1
//   học liên tiếp ngày thứ 2, 3… ở cùng hành: nhân 1,1 → 1,2 → … tối đa 1,5
//   lên cấp L+1 cần thêm 200 × L khí lực (cấp 4 ở mốc 1.200)
import { SECTIONS } from "./study-log.js";
import { addDays, dateKey } from "./model.js";

export const PER_RIGHT = 10, PER_WRONG = 2, STEP = 200;
const boostOf = (run) => 1 + Math.min(5, Math.max(0, run - 1)) / 10;

export function levelOf(power) {
  let level = 1, from = 0;
  while (power >= from + STEP * level) from += STEP * level++;
  return { level, from, to: from + STEP * level };
}

// el: hoa | thuy | moc | tho; "kim" (tổng quan) cộng cả bốn hành.
export function elementPower(log, el, today = dateKey()) {
  const keys = SECTIONS.filter((s) => el === "kim" || s.el === el).map((s) => s.key);
  let power = 0, run = 0, last = null;
  for (const day of Object.keys(log?.days || {}).sort()) {
    const base = keys.reduce((sum, k) => {
      const b = log.days[day][k];
      return b ? sum + (b.ok || 0) * PER_RIGHT + (b.no || 0) * PER_WRONG + Math.floor((b.s || 0) / 60) : sum;
    }, 0);
    if (!base) continue;
    run = last && addDays(last, 1) === day ? run + 1 : 1;
    last = day;
    power += base * boostOf(run);
  }
  power = Math.round(power);
  const alive = !!last && (last === today || addDays(last, 1) === today);
  // Hệ số áp dụng nếu học hôm nay.
  const next = last === today ? run : alive ? run + 1 : 1;
  return { power, ...levelOf(power), streak: alive ? run : 0, boost: boostOf(next) };
}
