"""Merge transcript parse + question-book parse into src/listen/data.json (+ vocab.json: 어휘 boxes with Vietnamese meanings)."""
import json, os, re, sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
S = os.environ.get("LISTENING_WORK") or os.path.join(ROOT, "tools", "listening", ".work")
OUT = os.path.join(ROOT, "src", "listen", "data.json")
os.makedirs(os.path.dirname(OUT), exist_ok=True)
tr = json.load(open(os.path.join(S, "parsed.json"), encoding="utf-8"))
qb = json.load(open(os.path.join(S, "qparsed.json"), encoding="utf-8"))

# Manual fixes for lines the OCR could not read (checked against the scans).
PATCH_Q = {
    (1, 18): {"question": "Which meeting room did you tell the interns to go to?"},
    (5, 11): {"question": "We're taking the clients to the theater this evening."},
    (3, 97): {"options": {"A": "2005", "B": "25", "C": "2", "D": "6"}},
    (6, 97): {"options": {"A": "Area 1", "B": "Area 2", "C": "Area 3", "D": "Area 4"}},
}

def audio_name(t, q, group=None):
    if group:
        a, b = group.split("-")
        return f"E26-T{t:02d}-{int(a):02d}-{int(b)}.mp3"
    return f"E26-T{t:02d}-{q:02d}.mp3"

DICT = set()
for f in ("ets-2026-data.js", "collections-data.js", "grammar.js"):
    DICT.update(w.lower() for w in re.findall(r"[A-Za-z]{2,}", open(os.path.join(ROOT, f), encoding="utf-8").read()))
def ratio(s):
    ws = [w.lower() for w in re.findall(r"[A-Za-z]{2,}", s)]
    return sum(w in DICT or w.rstrip("s") in DICT for w in ws) / max(1, len(ws))
def pick(a, b):
    """a = transcript option, b = question-book option; return the better one."""
    na, nb = a.replace("—", "-"), b.replace("—", "-")
    if na == nb or "answer sheet" in b:
        return a
    if na.startswith(nb):
        extra = a[len(b):]
        return a if re.fullmatch(r"\s*[A-Za-z][A-Za-z ,'-]*\.?", extra) and ratio(extra) == 1 and len(extra.split()) <= 3 else b
    if nb.startswith(na):
        return b
    if re.search(r"\bAt?a\b|\bofa\b|\bAcar\b|\bAlist\b", b):
        return a
    return b if ratio(b) > ratio(a) else a
audio_dir = os.path.join(ROOT, "src", "LISTENING", "Audio", "Audio")
have = set(os.listdir(audio_dir))
out = []
stats = {"fromBook": 0, "missingAudio": []}
for T in tr:
    t = T["test"]
    items = []
    for it in sorted(T["items"], key=lambda x: x["q"]):
        if it["part"] in (1, 2):
            q = it["q"]
            x = {
                "id": f"T{t:02d}-{q:02d}",
                "part": it["part"],
                "q": q,
                "audio": audio_name(t, q),
                "speakers": it["speakers"],
                "options": it["options"],
                "answer": it["answer"],
            }
            if it["part"] == 2:
                x["question"] = it["question"]
            if it["part"] == 1:
                x["image"] = qb["photos"].get(f"{t}:{q}")
            x.update(PATCH_Q.get((t, q), {}))
        else:
            g = it["group"]
            qs = []
            for qq in it["questions"]:
                b = qb["qs"].get(f"{t}:{qq['q']}", {})
                question, options = qq["question"], dict(qq["options"])
                if not question.endswith("?") and b.get("question", "").endswith("?"):
                    question = b["question"]; stats["fromBook"] += 1
                if len(options) < 4 and len(b.get("options", {})) == 4:
                    options = b["options"]; stats["fromBook"] += 1
                else:
                    for k, v in list(options.items()):
                        w = b.get("options", {}).get(k)
                        if w and w != v and pick(v, w) == w:
                            options[k] = w; stats["fromBook"] += 1
                y = {"q": qq["q"], "question": question, "options": options, "answer": qq["answer"]}
                y.update(PATCH_Q.get((t, qq["q"]), {}))
                qs.append(y)
            x = {
                "id": f"T{t:02d}-{g}",
                "part": it["part"],
                "q": it["q"],
                "group": g,
                "audio": audio_name(t, it["q"], g),
                "speakers": it["speakers"],
                "turns": it["turns"],
                "questions": qs,
            }
            gimg = qb["graphics"].get(f"{t}:{it['q']}")
            if gimg:
                x["graphic"] = gimg
        if x["audio"] not in have:
            stats["missingAudio"].append(x["audio"])
        items.append(x)
    out.append({"test": t, "items": items})

# OCR errors checked against the scans (shared with `python3 tools/listening/ocr_fixes.py`)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import ocr_fixes
_applied, _, _problems = ocr_fixes.apply(out)
stats["ocrFixes"] = len(_applied)

# sanity
bad = []
for T in out:
    n = 0
    for x in T["items"]:
        for q in ([x] if "options" in x else x["questions"]):
            n += 1
            need = 3 if x["part"] == 2 else 4
            if len(q["options"]) != need or q["answer"] not in q["options"]:
                bad.append((T["test"], q["q"], len(q["options"]), q["answer"]))
    assert n == 100, (T["test"], n)

# ---------- vocabulary (어휘 boxes, see vocab.py) + topics ----------
HERE = os.path.dirname(os.path.abspath(__file__))
def load_js(f, var):
    src = open(os.path.join(ROOT, f), encoding="utf-8").read()
    return json.JSONDecoder().raw_decode(src[src.index(var + "=") + len(var) + 1:])[0]
LEX = {}
for T in load_js("ets-2026-data.js", "window.DATA")["tests"]:
    for v in T["vocab"]:
        LEX.setdefault(v["w"].lower(), {"pos": v.get("pos") or "", "vi": v["vi"]})
    for v in T.get("phrases", []):
        LEX.setdefault(re.sub(r"\s*\+.*$", "", v["en"]).strip().lower(), {"pos": "phr", "vi": v["vi"]})
for c in load_js("collections-data.js", "window.ETS_COLLECTIONS").values():
    for T in c["data"]["tests"]:
        for v in T.get("vocab", []):
            LEX.setdefault(v["w"].lower(), {"pos": v.get("pos") or "", "vi": v["vi"], **({"ipa": v["ipa"]} if v.get("ipa") else {})})
VI = {k: v for k, v in json.load(open(os.path.join(HERE, "vocab_vi.json"), encoding="utf-8")).items() if not k.startswith("_")}
RAW = json.load(open(os.path.join(S, "vocab_raw.json"), encoding="utf-8"))
TOP = {k: v.split() for k, v in json.load(open(os.path.join(HERE, "topics_p34.json"), encoding="utf-8")).items() if not k.startswith("_")}
TOP12 = {k: v.split() for k, v in json.load(open(os.path.join(HERE, "topics_p12.json"), encoding="utf-8")).items() if not k.startswith("_")}

def item_text(x):
    t = [x.get("question", "")] + list(x.get("options", {}).values()) + [u["t"] for u in x.get("turns", [])]
    for q in x.get("questions", []):
        t += [q["question"]] + list(q["options"].values())
    return " ".join(t).lower()
stemw = lambda w: re.sub(r"(e|y|ie)$", "", re.sub(r"(ies|es|s|ed|ing|d)$", "", w)) if len(w) > 3 else w
def in_text(term, words):
    toks = [stemw(w) for w in re.findall(r"[a-z]+", term.lower()) if w not in ("one", "s", "be", "a", "an", "the")]
    return bool(toks) and all(t in words for t in toks)
def known(term):
    return all(w in DICT or w.rstrip("s") in DICT for w in re.findall(r"[a-z]{2,}", term.lower()))

def item_sentences(x):
    parts = [x.get("question", "")] + list(x.get("options", {}).values()) + [u["t"] for u in x.get("turns", [])]
    for q in x.get("questions", []):
        parts += [q["question"]] + list(q["options"].values())
    out = []
    for t in parts:
        out += [z.strip() for z in re.split(r"(?<=[.?!])\s+(?=[A-Z\"'])", t) if len(z.split()) >= 3]
    return out

VOCAB_OUT = {}
vstats = {"terms": 0, "moved": 0, "dropped": [], "noMeaning": []}
for T in out:
    t, items = T["test"], T["items"]
    words = [set(stemw(w) for w in re.findall(r"[a-z]+", item_text(x))) for x in items]
    idx = {x["q"]: k for k, x in enumerate(items)}
    lists = [[] for _ in items]
    for q, terms in RAW.get(str(t), {}).items():
        k = idx.get(int(q))
        if k is None:
            vstats["dropped"] += [f"T{t}/{q}: {x}" for x in terms]; continue
        for term in terms:
            fix = VI.get(term.lower(), "")
            if fix is None:
                vstats["dropped"].append(f"T{t}/{q}: {term}"); continue
            if isinstance(fix, str) and fix:
                term = fix
            home = k
            if not in_text(term, words[k]):
                nb = [j for j in (k - 1, k + 1) if 0 <= j < len(items) and in_text(term, words[j])]
                if len(nb) == 1:
                    home = nb[0]; vstats["moved"] += 1
                elif not known(term) and not isinstance(VI.get(term.lower()), list) and term.lower() not in LEX:
                    vstats["dropped"].append(f"T{t}/{q}: {term}"); continue
            key = term.lower()
            m = VI.get(key) if isinstance(VI.get(key), list) else None
            e = {"pos": m[0], "vi": m[1]} if m else LEX.get(key)
            if not e:
                vstats["noMeaning"].append(term); continue
            if key not in (v["w"].lower() for v in lists[home]):
                lists[home].append({"w": term, **e})
    for x, l in zip(items, lists):
        if l:
            sents = item_sentences(x)
            for v in l:
                ex = next((z for z in sents if in_text(v["w"], set(stemw(w) for w in re.findall(r"[a-z]+", z.lower())))), "")
                if ex:
                    v["ex"] = ex
            VOCAB_OUT[x["id"]] = l
            vstats["terms"] += len(l)
    top = TOP.get(str(t), [])
    top12 = TOP12.get(str(t), [])
    for x in items:
        if x["part"] >= 3:
            g = (x["q"] - 32) // 3
            if g < len(top):
                x["topic"] = top[g]
        elif x["q"] <= len(top12):
            x["topic"] = top12[x["q"] - 1]
print("vocab", {k: (v if isinstance(v, int) else len(v)) for k, v in vstats.items()})
if vstats["dropped"]: print(" dropped:", vstats["dropped"])
if vstats["noMeaning"]: print(" no meaning:", vstats["noMeaning"])

json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
VOUT = os.path.join(os.path.dirname(OUT), "vocab.json")
json.dump(VOCAB_OUT, open(VOUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print("ok", os.path.getsize(OUT), os.path.getsize(VOUT), stats, "bad", bad)
