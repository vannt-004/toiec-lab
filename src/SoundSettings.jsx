import React, { useEffect, useState } from "react";
import { Volume2, Sparkles, AudioLines, ShieldCheck, Play, Mic, Bot, Trash2 } from "lucide-react";
import { VoicePanel } from "./VoiceSettings.jsx";
import { Title } from "./shared.jsx";
import { soundOn, setSound, play, audioSettings, setAudioSettings } from "./sound.js";
import { AMBIENTS, previewAmbient } from "./ambient.js";
import { EL_META, glyphSvg } from "./element-art.js";
import { AiSetup } from "./WritingAI.jsx";
import "./sound-settings.css";

const ORDER = ["thuy", "moc", "hoa", "tho", "kim"];
const Glyph = ({ el, size = 22 }) => <span className="snd-glyph" data-el={el} dangerouslySetInnerHTML={{ __html: glyphSvg(el, size) }} />;

function Switch({ on, onChange, label, hint }) {
  return (
    <label className="snd-row">
      <span className="snd-row-t">
        <b>{label}</b>
        {hint && <small>{hint}</small>}
      </span>
      <input type="checkbox" role="switch" className="snd-switch" checked={on} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}
function Slider({ value, onChange, label, disabled, onTry }) {
  return (
    <div className={"snd-row" + (disabled ? " off" : "")}>
      <span className="snd-row-t">
        <b>{label}</b>
      </span>
      <span className="snd-slider">
        <input type="range" min="0" max="100" step="1" value={Math.round(value * 100)} disabled={disabled}
          aria-label={label} style={{ "--v": value * 100 + "%" }} onChange={(e) => onChange(+e.target.value / 100)} />
        <output>{Math.round(value * 100)}</output>
        {onTry && (
          <button type="button" className="snd-try" disabled={disabled} onClick={onTry} data-silent>
            <Play size={13} /> Thử
          </button>
        )}
      </span>
    </div>
  );
}

export function SoundSettings() {
  const [s, setS] = useState(audioSettings);
  const [ui, setUi] = useState(soundOn);
  useEffect(() => {
    const a = () => setS(audioSettings());
    const b = () => setUi(soundOn());
    addEventListener("ets-audio-changed", a);
    addEventListener("ets-sound-changed", b);
    return () => {
      removeEventListener("ets-audio-changed", a);
      removeEventListener("ets-sound-changed", b);
    };
  }, []);
  const set = (patch) => setS(setAudioSettings(patch));
  const pickMode = (mode) => {
    set({ ambMode: mode });
    if (!s.amb) previewAmbient(mode === "auto" ? document.documentElement.dataset.el || "thuy" : mode);
  };
  const autoKey = document.documentElement.dataset.el || "kim";

  return (
    <div className="snd">
      <Title title="Cài đặt">Giọng đọc, âm thao tác, âm nền giúp tập trung và trợ lý AI chữa bài viết.</Title>

      <nav className="snd-jump" aria-label="Mục cài đặt">
        {[["snd-voice", "Giọng đọc"], ["snd-ui", "Âm thao tác"], ["snd-amb", "Âm nền"], ["snd-guard", "Bài nghe"], ["snd-ai", "AI chữa bài"], ["snd-data", "Dữ liệu học"]].map(([id, l]) => (
          <a key={id} href={"#/settings"} onClick={(e) => { e.preventDefault(); document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>{l}</a>
        ))}
      </nav>

      <section className="realm-card snd-card" id="snd-voice">
        <h2><Mic size={18} /> Giọng đọc</h2>
        <p className="snd-sub">Giọng phát âm từ vựng, câu ví dụ và đoạn đọc. Bấm một giọng để nghe thử.</p>
        <VoicePanel />
        <Switch on={s.flipSay} onChange={(v) => set({ flipSay: v })} label="Tự đọc từ khi lật thẻ"
          hint="Lật thẻ sang mặt sau là nghe ngay phát âm của từ; đọc xong mới chuyển hoặc lật sang từ mới để nghe trọn vẹn." />
      </section>

      <section className="realm-card snd-card" id="snd-ui">
        <h2><Volume2 size={18} /> Âm thao tác</h2>
        <Switch on={ui} onChange={setSound} label="Bật âm thanh giao diện" hint="Tiếng bấm, chuyển trang, đúng/sai…" />
        <Slider label="Âm lượng" value={s.uiVol} disabled={!ui} onChange={(v) => set({ uiVol: v })}
          onTry={() => play(s.fx ? "tap-" + autoKey : "tap")} />
        <Switch on={s.fx} onChange={(v) => set({ fx: v })} label="Âm riêng theo khu vực"
          hint="Mỗi khu vực học có tiếng bấm và âm chuyển cảnh riêng: lửa, nước, lá, chuông, đất." />
        <div className={"snd-chips" + (!ui || !s.fx ? " off" : "")}>
          <span>Nghe thử chuyển cảnh:</span>
          {ORDER.map((el) => (
            <button key={el} type="button" data-el={el} data-silent disabled={!ui || !s.fx} onClick={() => play("sweep-" + el)}>
              <Glyph el={el} size={15} /> {EL_META[el].sound}
            </button>
          ))}
        </div>
      </section>

      <section className="realm-card snd-card" id="snd-amb">
        <h2><AudioLines size={18} /> Âm nền tập trung</h2>
        <Switch on={s.amb} onChange={(v) => set({ amb: v })} label="Phát âm nền khi học"
          hint="Nhạc ambient êm dịu tự sinh (không lặp lại y hệt) kèm âm thiên nhiên rất khẽ, phát liên tục khắp trang để giữ nhịp tập trung." />
        <div className="snd-modes" role="radiogroup" aria-label="Chọn âm nền">
          <button type="button" role="radio" aria-checked={s.ambMode === "auto"} data-el={autoKey} data-silent
            className={"realm-sub snd-mode" + (s.ambMode === "auto" ? " on" : "")} onClick={() => pickMode("auto")}>
            <span className="snd-mode-ico"><Sparkles size={20} /></span>
            <b>Theo trang đang học</b>
            <small>Tự đổi theo khu vực: Luyện nghe có mưa đêm, Từ vựng có sớm mai, Luyện đề có lò sưởi…</small>
          </button>
          {ORDER.map((el) => (
            <button key={el} type="button" role="radio" aria-checked={s.ambMode === el} data-el={el} data-silent
              className={"realm-sub snd-mode" + (s.ambMode === el ? " on" : "")} onClick={() => pickMode(el)}>
              <span className="snd-mode-ico"><Glyph el={el} /></span>
              <b>{AMBIENTS[el].name}</b>
              <small>{AMBIENTS[el].desc}</small>
              <em>{EL_META[el].area}</em>
            </button>
          ))}
        </div>
        <Slider label="Âm lượng nền" value={s.ambVol} onChange={(v) => set({ ambVol: v })}
          onTry={() => previewAmbient(s.ambMode === "auto" ? autoKey : s.ambMode)} />
        {!s.amb && <p className="snd-note">Âm nền đang tắt — chọn một cảnh ở trên để nghe thử 8 giây.</p>}
      </section>

      <section className="realm-card snd-card" id="snd-guard">
        <h2><ShieldCheck size={18} /> Không lẫn với bài nghe</h2>
        <Switch on={s.duck} onChange={(v) => set({ duck: v })} label="Tự hạ âm nền khi có âm học"
          hint="Khi phát bài nghe, câu chép chính tả hay phát âm từ, âm nền lặng hẳn và chỉ trở lại sau khi âm đó dừng." />
        <Switch on={s.muteListen} onChange={(v) => set({ muteListen: v })} label="Tắt âm nền trong trang Luyện nghe"
          hint="Giữ trang nghe hoàn toàn yên tĩnh, kể cả lúc chưa bấm phát." />
      </section>

      <section className="realm-card snd-card" id="snd-ai">
        <h2><Bot size={18} /> AI chữa bài viết</h2>
        <p className="snd-sub">Kết nối Google AI Studio (Gemini) để chấm điểm, sửa lỗi và gợi ý trong trang Luyện viết.</p>
        <AiSetup />
      </section>

      <section className="realm-card snd-card" id="snd-data">
        <h2><Trash2 size={18} /> Dữ liệu học</h2>
        <div className="snd-row">
          <span className="snd-row-t">
            <b>Xoá tiến độ</b>
            <small>Xoá từ đã học, câu đã làm, sao, ghi chú từ và lịch học của bộ đề đang chọn. Không thể hoàn tác.</small>
          </span>
          <button type="button" className="snd-try" onClick={() => window.ETS_RESET_PROGRESS?.()}>
            <Trash2 size={13} /> Xoá
          </button>
        </div>
      </section>
    </div>
  );
}
