import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronLeft,
  ChevronRight,
  Languages,
  Eye,
  EyeOff,
  Volume2,
  Square,
  BookOpenText,
  MessageSquareText,
  LayoutGrid,
  Search,
  Check,
  Layers,
  X,
  Shapes,
  Clapperboard,
  Play,
  Pause,
  Repeat,
} from "lucide-react";
import { Title, say, useKeys } from "./shared.jsx";
import { TOPICS, OTHER, groupByTopic, topicMeta, buildIndex, segment } from "./topics.js";
import { TOPIC_LIB } from "./topic-library.js";
import { ICONS } from "./Topics.jsx";
import { Illust } from "./Illust.jsx";
import { RealmTabs } from "./Realm.jsx";
import { play } from "./sound.js";
import { speakTTS, randomPool, readPref } from "./voice.js";
import { chunksOf } from "./speech-chunks.js";
const TwoStage = React.lazy(() => import("./TwoStage.jsx"));
// Sân khấu Two.js cho mọi bài; người dùng tắt thì nhớ lựa chọn.
const STAGE_KEY = "ets-stage";
const LOOP_KEY = "ets-stage-loop";
const hasVoices = () => !!window.speechSynthesis && speechSynthesis.getVoices().length > 0;
const estMs = (t) => (String(t).split(/\s+/).length * 390) / (readPref().rate || 0.9);

const PKEY = window.ETS_PROGRESS_KEY || "ets-reading-2026-v1";
const RKEY = PKEY + ":read";
const readSet = () => {
  try {
    return new Set(JSON.parse(localStorage.getItem(RKEY) || "[]"));
  } catch {
    return new Set();
  }
};

// Toàn bộ bài: { id, topic, kind, n, item }
const ALL = Object.entries(TOPIC_LIB).flatMap(([topic, lib]) => [
  ...lib.passages.map((item, n) => ({ id: `${topic}.p${n}`, topic, kind: "passage", n, item })),
  ...lib.dialogues.map((item, n) => ({ id: `${topic}.d${n}`, topic, kind: "dialogue", n, item })),
]);
const linesOf = (x) => (x.kind === "passage" ? x.item.en : x.item.lines.map((l) => l[1]));
const TOPIC_LIST = [...TOPICS, OTHER].filter((t) => TOPIC_LIB[t.key]);

const go = (q) => {
  location.hash = "#/reading" + (q ? "?" + q : "");
};

function Marked({ text, idx, own, hide, revealed, reveal, pick }) {
  return segment(text, idx).map((p, i) => {
    if (typeof p === "string") return <React.Fragment key={i}>{p}</React.Fragment>;
    const mine = own.has(p.word.id);
    const hidden = hide && mine && !revealed.has(p.word.id);
    return (
      <button
        key={i}
        type="button"
        data-silent
        className={`rd-hit ${mine ? "mine" : "other"} ${hidden ? "hidden" : ""}`}
        onClick={() => (play("tap"), hidden ? reveal(p.word.id) : pick(p.word))}
      >
        {hidden ? "•".repeat(Math.max(3, Math.min(9, p.text.length))) : p.text}
      </button>
    );
  });
}

function Reader({ entry, words, start, done, markDone }) {
  const topic = topicMeta(entry.topic) || OTHER;
  const { item, kind } = entry;
  const [vi, V] = useState(false),
    [hide, H] = useState(false),
    [revealed, R] = useState(() => new Set()),
    [picked, K] = useState(null),
    [speaking, S] = useState(false);
  const idx = useMemo(() => buildIndex(words), [words]);
  const own = useMemo(() => new Set((groupByTopic(words).get(entry.topic) || []).map((w) => w.id)), [words, entry.topic]);
  const found = useMemo(() => {
    const m = new Map();
    linesOf(entry).forEach((t) => segment(t, idx).forEach((p) => p.word && own.has(p.word.id) && m.set(p.word.id, p.word)));
    return [...m.values()];
  }, [entry, idx, own]);
  const reveal = (id) => R((s) => new Set(s).add(id));
  const props = { idx, own, hide, revealed, reveal, pick: K };
  const pos = ALL.indexOf(entry);
  const sib = (d) => ALL[(pos + d + ALL.length) % ALL.length];
  // ---- sân khấu: diễn từng câu / từng đoạn, mỗi nhân vật một giọng ----
  const canStage = true;
  const [stage, setStageRaw] = useState(() => localStorage.getItem(STAGE_KEY) !== "off"),
    [act, setAct] = useState(-1),
    [talking, setTalking] = useState(false),
    [playing, setPlaying] = useState(false),
    [pend, setPend] = useState(-1),
    [part, setPart] = useState({ i: 0, since: 0 }),
    [timing, setTiming] = useState({ since: 0, dur: 1 });
  const run = useRef(0);
  // phát lặp: diễn hết bài thì quay lại câu đầu (nhớ lựa chọn); đọc qua ref vì chuỗi phát giữ closure cũ
  const [loop, setLoopRaw] = useState(() => localStorage.getItem(LOOP_KEY) === "on");
  const loopRef = useRef(loop);
  loopRef.current = loop;
  const setLoop = (v) => (localStorage.setItem(LOOP_KEY, v ? "on" : "off"), setLoopRaw(v));
  const setStage = (v) => (localStorage.setItem(STAGE_KEY, v ? "on" : "off"), setStageRaw(v));
  const texts = useMemo(() => linesOf(entry), [entry]);
  const keysOf = useMemo(
    () => texts.map((t) => [...new Set(segment(t, idx).filter((p) => p.word && own.has(p.word.id)).map((p) => p.text.toLowerCase()))]),
    [texts, idx, own],
  );
  // từng câu của mỗi câu thoại / đoạn: giọng đọc lần lượt từng câu, sân khấu đoạn văn diễn theo từng câu
  const sentencesOf = useMemo(() => texts.map(chunksOf), [texts]);
  const castVoice = (spk) => {
    const pool = randomPool();
    if (!pool.length) return null;
    const off = [...entry.id].reduce((a, c) => a + c.charCodeAt(0), 0);
    return pool[(off + spk * Math.max(1, Math.floor(pool.length / 2))) % pool.length];
  };
  // started(j): gọi đúng lúc giọng thật sự bắt đầu đọc câu thứ j (giọng online phải tải trước vài trăm ms)
  const speakChunks = (text, voice, done, my, started) => {
    const chunks = chunksOf(text);
    let k = 0;
    const next = () => {
      if (run.current !== my) return;
      if (k >= chunks.length) return done();
      const j = k,
        c = chunks[k++];
      if (!hasVoices()) return void (started(j), setTimeout(next, estMs(c)));
      // Giọng lỗi thường kết thúc ngay lập tức: khi đó chờ theo thời lượng ước tính để không "chạy vụt".
      const t0 = performance.now();
      speakTTS(c, {
        voice,
        onstart: () => started(j),
        onend: () => {
          const left = c.split(/\s+/).length > 2 ? estMs(c) * 0.6 - (performance.now() - t0) : 0;
          left > 0 && performance.now() - t0 < 250 ? setTimeout(next, left) : next();
        },
      });
    };
    next();
  };
  const playLine = (i, chain) => {
    const my = ++run.current;
    // Hình chỉ chuyển sang câu mới khi tiếng thật sự cất lên → hình và tiếng khớp nhau.
    // Trong lúc chờ giọng tải, câu được đánh dấu "đang chờ"; quá 1,6 s mà chưa có tiếng thì vẫn chạy hình.
    let go = false;
    const start = (j) => {
      if (run.current !== my) return;
      const now = performance.now();
      if (j != null || !go) setPart({ i: j ?? 0, since: now });
      if (go) return;
      go = true;
      setPend(-1);
      setAct(i);
      setTalking(true);
      setTiming({ since: now, dur: estMs(texts[i]) });
    };
    setPend(i);
    setTimeout(start, 1600);
    document.querySelector(`[data-line="${i}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    const spk = kind === "dialogue" ? speakers.indexOf(item.lines[i][0]) : 0;
    speakChunks(
      texts[i],
      castVoice(spk),
      () => {
        if (run.current !== my) return;
        start();
        setTalking(false);
        if (chain && i + 1 < texts.length) setTimeout(() => run.current === my && playLine(i + 1, true), 450);
        else if (chain && loopRef.current) setTimeout(() => run.current === my && playLine(0, true), 1400);
        else setPlaying(false);
      },
      my,
      start,
    );
  };
  const stopAll = () => {
    run.current++;
    window.speechSynthesis?.cancel();
    setPend(-1);
    setTalking(false);
    setPlaying(false);
  };
  const togglePlay = () => {
    if (playing) return stopAll();
    setPlaying(true);
    playLine(act >= 0 && act < texts.length - 1 ? act : 0, true);
  };
  const playOne = (i) => (setPlaying(false), playLine(i, false));
  // phím tắt khi bật sân khấu: Space phát/dừng · ←/→ câu trước/sau · L lặp lại
  // (Space trên nút/link đang focus để trình duyệt tự bấm nút đó)
  useKeys((e) => {
    if (e.key === " " && !e.target.closest?.("button,a")) return togglePlay(), true;
    const cur = pend >= 0 ? pend : act;
    if (e.key === "ArrowRight" && cur < texts.length - 1) return playOne(cur + 1), true;
    if (e.key === "ArrowLeft" && cur > 0) return playOne(cur - 1), true;
    if (e.key.toLowerCase() === "l") return setLoop(!loop), true;
  }, stage);
  useEffect(
    () => () => {
      run.current++;
      window.speechSynthesis?.cancel();
    },
    [],
  );
  const speak = () => {
    if (speaking) return window.speechSynthesis?.cancel(), S(false);
    if (!window.speechSynthesis) return;
    S(true);
    speakTTS(linesOf(entry).join(" "), { onend: () => S(false) });
  };
  const speakers = kind === "dialogue" ? [...new Set(item.lines.map((l) => l[0]))] : [];
  const Icon = ICONS[topic.icon] || Shapes;
  return (
    <article className="rd-read" style={{ "--h": topic.hue }}>
      <div className="rd-bar realm-card is-plain">
        <button className="rd-ic realm-sub" onClick={() => go(`t=${entry.topic}`)} aria-label="Quay lại" title="Quay lại">
          <ChevronLeft size={18} />
        </button>
        <span className="rd-crumb">
          <Icon size={14} /> {topic.name}
        </span>
        <span className="rd-sp" />
        {canStage && (
          <button
            className={`rd-ic realm-sub ${stage ? "on" : ""}`}
            onClick={() => (stopAll(), setStage(!stage))}
            aria-pressed={stage}
            title="Mô phỏng (thử nghiệm)"
            data-sound="toggle"
          >
            <Clapperboard size={17} />
          </button>
        )}
        <button className={`rd-ic realm-sub ${speaking ? "on" : ""}`} onClick={speak} aria-pressed={speaking} title="Nghe cả bài">
          {speaking ? <Square size={15} /> : <Volume2 size={17} />}
        </button>
        <button className={`rd-ic realm-sub ${vi ? "on" : ""}`} onClick={() => V(!vi)} aria-pressed={vi} title="Dịch tiếng Việt" data-sound="toggle">
          <Languages size={17} />
        </button>
        <button
          className={`rd-ic realm-sub ${hide ? "on" : ""}`}
          onClick={() => (H(!hide), R(new Set()))}
          aria-pressed={hide}
          title="Tự kiểm tra: che từ của chủ đề"
          data-sound="toggle"
        >
          {hide ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      <div className="rd-cols">
      <aside className="rd-side">
      <section className="realm-card rd-media">
      <header className="rd-head">
        <span className="rd-tag">
          {kind === "passage" ? <BookOpenText size={13} /> : <MessageSquareText size={13} />}
          {kind === "passage" ? item.kind : "Hội thoại"}


        </span>
        <h2 lang="en">{item.title}</h2>
      </header>
      {stage ? (
        <div className="rd-cover rd-stagewrap realm-sub">
          <Suspense fallback={<Illust title={item.title} topic={entry.topic} hue={topic.hue} kind={kind} />}>
            <TwoStage
              kind={kind}
              title={item.title}
              onSeek={playOne}
              hue={topic.hue}
              label={kind === "passage" ? item.kind : ""}
              count={texts.length}
              state={
                kind === "dialogue"
                  ? {
                      speaker: act >= 0 ? speakers.indexOf(item.lines[act][0]) % 2 : -1,
                      talking,
                      line: act,
                      since: timing.since,
                      dur: timing.dur,
                      part: part.i,
                      partSince: part.since,
                      sentence: (sentencesOf[act] || [])[part.i] || "",
                      text: texts[act] || "",
                      word: (keysOf[act] || []).slice(0, 2).join(" · ").slice(0, 28),
                    }
                  : {
                      line: act,
                      talking,
                      since: timing.since,
                      dur: timing.dur,
                      part: part.i,
                      partSince: part.since,
                      sentence: (sentencesOf[act] || [])[part.i] || "",
                      word: (keysOf[act] || []).slice(0, 2).join(" · ").slice(0, 28),
                    }
              }
            />
          </Suspense>
          {/* thanh tiến trình vẽ trong sân khấu, chỉ còn nút phát nằm đè góc trái dưới */}
          <div className="rd-play">
            <button className="rd-playbtn" onClick={togglePlay} aria-label={playing ? "Dừng" : "Diễn cả bài"} title={playing ? "Dừng (Space)" : "Diễn cả bài (Space) · ←/→ câu trước/sau"}>
              {playing ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
            </button>
            <button
              className={`rd-loopbtn ${loop ? "on" : ""}`}
              onClick={() => setLoop(!loop)}
              aria-pressed={loop}
              aria-label="Phát lặp lại cả bài"
              title={loop ? "Đang lặp lại cả bài (L)" : "Lặp lại cả bài (L)"}
            >
              <Repeat size={15} />
            </button>
          </div>
        </div>
      ) : (
        <div className="rd-cover realm-sub">
          <Illust title={item.title} topic={entry.topic} hue={topic.hue} kind={kind} />
        </div>
      )}
      </section>
      {found.length > 0 && (
        <section className="rd-words realm-card">
          <header>
            <b>{found.length}</b> từ chủ đề
            <button className="realm-sub" onClick={() => start("flash", found)}>
              <Layers size={14} /> Học
            </button>
          </header>
          <div>
            {found.map((w) => (
              <button key={w.id} className="realm-sub" onClick={() => K(w)}>
                {w.w}
              </button>
            ))}
          </div>
        </section>
      )}
      </aside>
      <div className="rd-main realm-card">
      {kind === "passage" ? (
        <div className="rd-text">
          {item.en.map((p, i) => (
            <div key={i} className={"rd-para" + (stage && act === i ? " realm-sub on" : "") + (stage && pend === i ? " wait" : "")} data-line={i}>
              {stage && (
                <button className="rd-pplay" onClick={() => playOne(i)} aria-label={`Diễn đoạn ${i + 1}`} title="Diễn đoạn này">
                  {act === i && talking ? <Volume2 size={13} /> : <Play size={12} fill="currentColor" />}
                </button>
              )}
              <p lang="en">
                <Marked text={p} {...props} />
              </p>
              {vi && <p className="rd-vi">{item.vi[i]}</p>}
            </div>
          ))}
        </div>
      ) : (
        <ul className="rd-chat">
          {item.lines.map(([who, en, viText], i) => {
            const side = speakers.indexOf(who) % 2;
            return (
              <li key={i} className={(side ? "r" : "") + (stage && act === i && talking ? " talk" : "") + (stage && pend === i ? " wait" : "")} data-line={i}>
                <button
                  type="button"
                  className="rd-av"
                  data-s={speakers.indexOf(who) % 3}
                  title={`${who} · nghe câu này`}
                  onClick={() => (stage ? playOne(i) : say(en))}
                >
                  {who[0]}
                </button>
                <div className={"realm-sub" + (stage && act === i ? " on" : "")}>
                  <small>{who}</small>
                  <p lang="en">
                    <Marked text={en} {...props} />
                  </p>
                  {vi && <p className="rd-vi">{viText}</p>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      </div>
      </div>
      <footer className="rd-foot realm-card is-plain">
        <button className="btn ghost rd-nav" onClick={() => go(`id=${sib(-1).id}`)} aria-label="Bài trước">
          <ChevronLeft size={16} />
          <span>{sib(-1).item.title}</span>
        </button>
        <button className={`btn rd-done ${done ? "ghost" : ""}`} onClick={markDone} data-sound={done ? "tap" : "success"}>
          <Check size={16} /> {done ? "Đã đọc" : "Xong"}
        </button>
        <button className="btn ghost rd-nav nx" onClick={() => go(`id=${sib(1).id}`)} aria-label="Bài sau">
          <span>{sib(1).item.title}</span>
          <ChevronRight size={16} />
        </button>
      </footer>
      {picked && createPortal(
        <div className="rd-peek realm-pop" style={{ "--h": topic.hue }} role="dialog" aria-label={picked.w}>
          <div>
            <b>{picked.w}</b>
            {picked.pos && <em>{picked.pos}</em>}
            <button className="rd-ic realm-sub" onClick={() => say(picked.w)} aria-label="Phát âm">
              <Volume2 size={16} />
            </button>
          </div>
          <p>{picked.vi}</p>
          {picked.ex && <small lang="en">{picked.ex}</small>}
          <button className="rd-x rd-ic realm-sub" onClick={() => K(null)} aria-label="Đóng">
            <X size={15} />
          </button>
        </div>
        ,document.body)}
    </article>
  );
}

export default function Reading({ words, query, start }) {
  const q = new URLSearchParams(query || "");
  const id = q.get("id");
  const t = q.get("t") || "";
  const [kind, setKind] = useState("all");
  const [text, setText] = useState("");
  const [done, setDone] = useState(readSet);
  const entry = id && ALL.find((x) => x.id === id);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [id]);
  useEffect(() => {
    document.querySelector(".rd-topics button.on")?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [t, id]);
  const toggleDone = (eid) => {
    const s = new Set(done);
    s.has(eid) ? s.delete(eid) : s.add(eid);
    localStorage.setItem(RKEY, JSON.stringify([...s]));
    setDone(s);
  };
  if (entry)
    return <Reader key={entry.id} entry={entry} words={words} start={start} done={done.has(entry.id)} markDone={() => toggleDone(entry.id)} />;
  const needle = text.trim().toLowerCase();
  const list = ALL.filter(
    (x) => (!t || x.topic === t) && (kind === "all" || x.kind === kind) && (!needle || x.item.title.toLowerCase().includes(needle)),
  );
  const readCount = ALL.filter((x) => done.has(x.id)).length;
  return (
    <div className="rd rp">
      <div className="rd-top">
        <Title title="Bài đọc" />
        <span className="rd-count rp-facts" title="Đã đọc">
          <span>
            <Check size={14} /> {readCount}/{ALL.length}
          </span>
        </span>
      </div>
      <section className="realm-card rd-lib">
      <div className="rd-tools">
        <RealmTabs
          label="Loại bài"
          items={[
            ["all", "Tất cả", LayoutGrid],
            ["passage", "Đoạn văn", BookOpenText],
            ["dialogue", "Hội thoại", MessageSquareText],
          ].map(([key, label, icon]) => ({ key, label, icon, on: kind === key, onClick: () => setKind(key) }))}
        />
        <label className="rd-search">
          <Search size={15} />
          <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Tìm bài" aria-label="Tìm bài" />
        </label>
      </div>
      <div className="rd-topics" role="tablist" aria-label="Chủ đề">
        <button className={"realm-sub" + (!t ? " on" : "")} onClick={() => go("")}>
          Tất cả
        </button>
        {TOPIC_LIST.map((tp) => {
          const I = ICONS[tp.icon] || Shapes;
          return (
            <button key={tp.key} className={"realm-sub" + (t === tp.key ? " on" : "")} style={{ "--h": tp.hue }} onClick={() => go(`t=${tp.key}`)} title={tp.name}>
              <I size={14} /> {tp.en}
            </button>
          );
        })}
      </div>
      {list.length ? (
        <div className="rd-grid">
          {list.map((x) => {
            const tp = topicMeta(x.topic) || OTHER;
            return (
              <a key={x.id} className={`rd-card realm-sub ${done.has(x.id) ? "done" : ""}`} href={`#/reading?id=${x.id}`} style={{ "--h": tp.hue }}>
                <Illust title={x.item.title} topic={x.topic} hue={tp.hue} kind={x.kind} />
                <div className="rd-card-b">
                  <span className="rd-tag">
                    {x.kind === "passage" ? <BookOpenText size={12} /> : <MessageSquareText size={12} />}
                    {x.kind === "passage" ? x.item.kind : "Hội thoại"}


                  </span>
                  <b lang="en">{x.item.title}</b>
                </div>
                {done.has(x.id) && (
                  <span className="rd-check" aria-label="Đã đọc">
                    <Check size={13} />
                  </span>
                )}
              </a>
            );
          })}
        </div>
      ) : (
        <p className="rd-empty">—</p>
      )}
      </section>
    </div>
  );
}
