// Khung chung cho các màn chính của từng hành: tiêu đề + linh vật, tab, thẻ nhiệm vụ, dải khí lực.
// Kiểu dáng ở realm-page.css; khung ngoài (nền, menu, thanh trên) ở realm.css.
import React, { useEffect, useState } from "react";
import { Flame, Zap } from "lucide-react";
import { ElementIcon } from "./ElementIcon.jsx";
import { EL_META } from "./element-art.js";
import { PER_RIGHT, elementPower } from "./realm-power.js";
import { Totem } from "./realm/Totem.jsx";
import { readLog } from "./study-log.js";
import "./realm-page.css";

const vi = (n) => n.toLocaleString("vi-VN");
const forceName = (el) => (el === "hoa" ? "Khí lực" : EL_META[el].name + " lực");

export function useElementPower(el) {
  const [power, setPower] = useState(() => elementPower(readLog(), el));
  useEffect(() => {
    const sync = () => setPower(elementPower(readLog(), el));
    sync();
    addEventListener("ets-study-log", sync);
    return () => removeEventListener("ets-study-log", sync);
  }, [el]);
  return power;
}

export function RealmHead({ el, title, note, power }) {
  const { name } = EL_META[el], force = forceName(el);
  return (
    <header className="realm-head">
      <div className="realm-title">
        <h1>
          {title} <ElementIcon element={el} size={36} /> <em>Hành {name}</em>
        </h1>
        {note && <p>{note}</p>}
      </div>
      <div className="realm-status" title={`Câu đúng +10, câu sai +2, mỗi phút học +1. Còn ${vi(power.to - power.power)} ${force.toLowerCase()} để lên cấp ${power.level + 1}.`}>
        <Totem el={el} />
        <div>
          <b>Hành {name}</b>
          <span className="realm-bar" role="progressbar" aria-label={`${force} hành ${name}`} aria-valuemin={power.from} aria-valuemax={power.to} aria-valuenow={power.power}>
            <i style={{ width: `${Math.max(3, ((power.power - power.from) / (power.to - power.from)) * 100)}%` }} />
          </span>
          <small>
            Cấp {power.level} / {force}: {vi(power.power)}
          </small>
        </div>
      </div>
    </header>
  );
}

// items: { key, label, icon, on, title?, href? | onClick? }
export function RealmTabs({ label, items }) {
  return (
    <div className="rp-tabs" role="tablist" aria-label={label}>
      {items.map(({ key, label: text, icon: Icon, on = false, title, href, onClick }) => {
        const Tag = href ? "a" : "button";
        return (
          <Tag key={key} {...(href ? { href } : { type: "button", onClick })} role="tab" aria-selected={on} className={on ? "on" : ""} title={title}>
            <Icon size={17} /> {text}
          </Tag>
        );
      })}
    </div>
  );
}

// Dấu của hành trên ô đang chọn.
export const Seal = ({ el }) => (
  <span className="rp-seal" aria-hidden="true">
    <ElementIcon element={el} />
  </span>
);

// Dải khí lực dưới nút bắt đầu. questions: số câu sắp làm (0 = không tính điểm theo câu).
export function RealmReward({ el, power, questions = 0 }) {
  const { name } = EL_META[el], force = forceName(el).toLowerCase(), times = power.boost.toLocaleString("vi-VN");
  return (
    <div className="rp-reward">
      {questions > 0 && (
        <span className="gold" title={`${PER_RIGHT} ${force} cho mỗi câu đúng, đã nhân hệ số chuỗi ngày`}>
          <Zap size={15} /> Tối đa +{vi(Math.round(questions * PER_RIGHT * power.boost))} {force}
        </span>
      )}
      <span title={power.streak ? `Đã học hành ${name} ${power.streak} ngày liên tiếp. Mỗi ngày nối tiếp thêm 0,1, tối đa ×1,5.` : `Học hành ${name} nhiều ngày liên tiếp để nhân ${force}, tối đa ×1,5.`}>
        <Flame size={15} /> Chuỗi {name} ×{times}
      </span>
    </div>
  );
}
