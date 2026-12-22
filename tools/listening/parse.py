"""Parse Windows-OCR output of the ETS 2026 LC transcript book into structured JSON."""
import json, os, re, sys, statistics
import numpy as np
import fitz

ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
S = os.environ.get("LISTENING_WORK") or os.path.join(ROOT, "tools", "listening", ".work")
OCR, COLS = os.path.join(S, "ocr"), os.path.join(S, "cols")

# ---------- English dictionary from the app's own corpora ----------
DICT = set()
for f in ("ets-2026-data.js", "collections-data.js", "grammar.js"):
    DICT.update(w.lower() for w in re.findall(r"[A-Za-z]{2,}", open(os.path.join(ROOT, f), encoding="utf-8").read()))
DICT.update("a i ok mr ms mrs dr e-mail".split())

def englishness(text):
    toks = re.findall(r"[A-Za-z][A-Za-z'’-]*", text)
    toks = [t.strip("'’-").lower() for t in toks]
    toks = [t for t in toks if t]
    if not toks:
        return 0.0
    ok = 0
    for t in toks:
        base = re.sub(r"'(s|ll|re|ve|d|m|t)$", "", t)
        if t in DICT or base in DICT or base.rstrip("s") in DICT or (base.endswith("n") and base[:-1] + "t" in DICT):
            ok += 1
    # non-ascii garbage counts against
    bad = len(re.findall(r"[^\x00-\x7f’“”—–é]", text))
    return ok / (len(toks) + bad * 0.5)

# ---------- load columns -> rows ----------
def load(name):
    raw = open(os.path.join(OCR, name + ".json"), encoding="utf-8-sig").read()
    j = json.loads(raw) if raw.strip() else []
    if isinstance(j, dict):
        j = [j]
    lines = []
    for l in j:
        ws = l.get("w") or []
        if ws and not isinstance(ws[0], list):
            ws = [ws]
        lines.append({"t": l["t"], "b": l["b"], "w": ws})
    lines.sort(key=lambda l: (l["b"][1] + l["b"][3]) / 2)
    rows = []
    for l in lines:
        cy = (l["b"][1] + l["b"][3]) / 2
        h = l["b"][3] - l["b"][1]
        if rows and abs(rows[-1]["cy"] - cy) < max(9, 0.45 * h):
            r = rows[-1]
            r["parts"].append(l)
        else:
            rows.append({"cy": cy, "parts": [l]})
    out = []
    for r in rows:
        parts = sorted(r["parts"], key=lambda l: l["b"][0])
        words = [w for p in parts for w in p["w"]]
        b = [min(p["b"][0] for p in parts), min(p["b"][1] for p in parts), max(p["b"][2] for p in parts), max(p["b"][3] for p in parts)]
        out.append({"col": name, "t": " ".join(p["t"] for p in parts), "b": b, "w": words})
    return [r for r in out if r["b"][1] < 2050]  # drop footers

names = sorted(f[:-5] for f in os.listdir(OCR) if f.endswith(".json"))

_img = {}
def pink_ratio(row, box=None):
    col = row["col"]
    if col not in _img:
        pm = fitz.Pixmap(os.path.join(COLS, col + ".png"))
        a = np.frombuffer(pm.samples, dtype=np.uint8).reshape(pm.height, pm.width, pm.n)[:, :, :3].astype(int)
        _img.clear(); _img[col] = a
    a = _img[col]
    x0, y0, x1, y1 = box or row["b"]
    reg = a[max(0, y0):y1, max(0, x0):x1]
    if reg.size == 0:
        return 0
    r, g, b = reg[..., 0], reg[..., 1], reg[..., 2]
    ink = (r + g + b) < 600
    pink = (r > 170) & (r - g > 70) & (b > 70) & (r - b > 20)
    return pink.sum() / max(1, (ink | pink).sum())

# ---------- tests ----------
tests = []  # list of (testno, [rows])
cur = None
for n in names:
    page = int(n[1:4])
    if page < 5:
        continue
    rows = load(n)
    for r in rows:
        m = re.search(r"TEST\s*(\d{1,2})\b", r["t"])
        if n.endswith("L") and m and r["b"][1] < 260 and r["b"][3] - r["b"][1] >= 28:
            cur = {"test": int(m.group(1)), "rows": [], "start": n}
            tests.append(cur)
            break
    if cur:
        cur["rows"].extend(rows)

LETTER = re.compile(r"^\(?\s*([ABCD])\s*[\)\]}]\s*")
SPK = re.compile(r"\b([MW])\s*-\s*(Am|Br|Cn|Au)\b")

def first_tok(t):
    return t.split()[0] if t.split() else ""

def numtok(tok):
    tok = tok.translate(str.maketrans({"l": "1", "I": "1", "|": "1", "O": "0", "o": "0"}))
    return int(tok) if re.fullmatch(r"\d{1,3}", tok) else None

def clean(text):
    t = text
    t = re.sub(r"\s+", " ", t).strip()
    t = t.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    t = re.sub(r"\b0K\b", "OK", t)
    t = re.sub(r"(?<=[a-z])II\b", "ll", t)
    t = re.sub(r"(?<=[a-z])II(?=[a-z])", "ll", t)
    t = re.sub(r"'11\b", "'ll", t)
    t = re.sub(r"(?<![\w$.,])[1l|](?='(m|ll|d|ve)\b)", "I", t)
    t = re.sub(r"(?<![\w$.,])1(?=s\b)", "I", t)
    t = re.sub(r"(?<![\w$.,])[l|](?= [a-z])", "I", t)
    t = re.sub(r"\s+([,.?!])", r"\1", t)
    t = re.sub(r"\bI([a-z]{2,})\b", lambda m: ("l" + m.group(1)) if ("i" + m.group(1)) not in DICT and ("l" + m.group(1)) in DICT else m.group(0), t)
    # drop trailing OCR garbage (Korean read as latin)
    toks = t.split(" ")
    while toks and (re.search(r"[^\x00-\x7f—–é]|[*{}<>=+]", toks[-1]) or (re.search(r"[a-z][A-Z]|^[A-Z]{2,}[a-z]", toks[-1]) and englishness(toks[-1]) == 0) or (len(toks) > 1 and re.fullmatch(r"[A-Z]{1,3}[.?!]?", toks[-1]) and re.search(r"[.?!]$", toks[-2]) and toks[-1].strip(".?!") not in ("I", "OK", "TV", "AM", "PM"))):
        toks.pop()
    t = " ".join(toks)
    t = t.replace(" - ", "-") if re.search(r"\w - \w", t) and False else t
    return t.strip()

def fix_tokens(t, nums=()):
    t = re.sub(r"(?<=[A-Za-z])I(?=[a-z])", "l", t)
    t = re.sub(r"(?<=[a-z])I\b", "l", t)
    t = re.sub(r"\bAII\b", "All", t)
    t = re.sub(r"\bII\b", "", t)
    if nums:
        alt = "|".join(str(n) for n in nums)
        t = re.sub(rf"(?<=[—\-\"(])({alt})(?=[A-Za-z'])", "", t)
        t = re.sub(rf"(?<![\w$.,])({alt})([A-Z'])", r"\2", t)
        t = re.sub(rf"(?<![\w$.,])({alt})(?=[a-z]{{2,}})(?!th\b|st\b|nd\b|rd\b|s\b)", "", t)
        t = re.sub(r"(?<![\w$.,])1(?=[a-z]{2,})", "l", t)
    out = []
    ORD = ("th", "st", "nd", "rd", "s")
    for tok in t.replace("—", "— ").split(" "):
        if re.search(r"[^\x00-\x7f—–éñ’]|[*{}<>=+±\\]", tok):
            continue
        m = re.match(r"^([—\-\"(]*)(.*)$", tok)
        pre, core = m.group(1), m.group(2)
        for n_ in nums:
            sn = str(n_)
            if core.startswith(sn) and len(core) > len(sn):
                rest = core[len(sn):]
                if rest not in ORD and re.match(r"[A-Za-z'|01]", rest) and not re.match(r"[01],", rest):
                    core = rest
                break
        if len(core) > 1 and core[0] in "1|l" and re.match(r"['A-Za-z]", core[1]) and core[1:2] != "l":
            rest = core[1:]
            if core[0] == "l" and (core.lower().strip(".,?!") in DICT):
                pass
            elif rest.startswith("'") or ("i" + rest).lower().strip(".,?!") in DICT:
                core = "I" + rest
            else:
                core = "l" + rest
        if len(core) > 1 and core[0] == "0" and core[1:].isalpha():
            core = "O" + core[1:]
        w_ = core.strip(".,?!:;\")")
        if len(w_) > 1 and w_[0] == "I" and w_[1:].islower() and w_.lower() not in DICT and ("l" + w_[1:]) in DICT:
            core = core.replace(w_, "l" + w_[1:], 1)
        if re.fullmatch(r"\$?[\dIlO]{1,3}(,[\dIlO]{3})+[.,]?", core):
            core = core.translate(str.maketrans("IlO", "110"))
        if re.fullmatch(r"\d[a-z]{2,}('[a-z]+)?[.,?!]?", core) and not re.fullmatch(r"\d(th|st|nd|rd)[.,]?", core):
            core = core[1:]
        tok = pre + core
        if re.search(r"\d[A-Za-z]{1,3}\d|[A-Za-z]\d[A-Za-z]", tok) and not re.match(r"^[A-Z]{1,3}\d+$", tok):
            continue
        out.append(tok)
    return re.sub(r"\s+", " ", " ".join(out)).replace("— ", "—").strip()

def strip_sup(row, nums):
    """Remove superscript question numbers inside conversation rows."""
    ws = row["w"]
    hs = [w[4] for w in ws if re.search(r"[a-z]", w[0])]
    med = statistics.median(hs) if hs else 20
    out = []
    ns = [str(n) for n in nums]
    for w in ws:
        tok = w[0]
        if tok in ns and w[4] < 0.85 * med:
            continue
        for s in ns:
            if tok.startswith(s) and len(tok) > len(s):
                rest = tok[len(s):]
                if (re.match(r"[A-Za-z'\"]", rest) and rest not in ("th", "st", "nd", "rd", "s", "am", "pm")) or re.match(r"[01l|]['a-z]", rest) or re.match(r"[1l]$", rest):
                    tok = rest
                    if re.match(r"[1l|]", tok):
                        tok = "I" + tok[1:]
                    elif tok.startswith("0"):
                        tok = "O" + tok[1:]
                break
        if re.fullmatch(r"[b-hj-z]", tok) and not (out == [] and tok in "mw"):
            continue
        out.append(tok)
    return " ".join(out)

def take_options(rows, i, letters, end):
    """From rows[i:], find first option block (A).. return (opts, answer_letter_by_color, next_i)."""
    opts, colors = {}, {}
    while i < end and not LETTER.match(rows[i]["t"]):
        i += 1
    expect = 0
    last = None
    optx = 0
    while i < end:
        t = rows[i]["t"]
        m = LETTER.match(t)
        if m and expect < len(letters) and m.group(1) == letters[expect]:
            last = letters[expect]
            opts[last] = t[m.end():]
            optx = rows[i]["b"][0]
            colors[last] = pink_ratio(rows[i])
            expect += 1
        elif m:
            break
        elif last and not re.search(r"[.?!\"]$", opts[last].strip()) and rows[i]["col"] == rows[i-1]["col"] and rows[i]["b"][1] - rows[i-1]["b"][3] < 22 and (englishness(t) >= 0.5 or (re.fullmatch(r"[a-z][A-Za-z ,.'-]*[.?!]?", t) and rows[i]["b"][1] - rows[i-1]["b"][3] < 18)) and not SPK.search(t) and numtok(first_tok(t)) is None and rows[i]["b"][0] > optx + 15:
            opts[last] += " " + t
        else:
            if expect == len(letters):
                break
            if last:  # unexpected garbage in the middle: stop
                break
        i += 1
        if expect == len(letters) and i < end and not ((englishness(rows[i]["t"]) >= 0.6 or (re.fullmatch(r"[a-z][A-Za-z ,.'-]*[.?!]?", rows[i]["t"]) and rows[i]["b"][1] - rows[i-1]["b"][3] < 18)) and not LETTER.match(rows[i]["t"]) and rows[i]["b"][0] > rows[i - 1]["b"][0] + 10):
            break
    opts = {k: clean(fix_tokens(v)) for k, v in opts.items()}
    color = max(colors, key=colors.get) if colors and max(colors.values()) > 0.25 else None
    return opts, color, i

def find_anchor(rows, i, n, margin, group=False):
    for j in range(i, len(rows)):
        t = rows[j]["t"]
        if group:
            m = re.match(r"^\s*(\d{2,3})\s*[-~—–_]\s*(\d{2,3})", t)
            if m and int(m.group(1)) == n:
                return j
        else:
            atm = rows[j]["b"][0] < margin[rows[j]["col"]] + 70
            v = numtok(first_tok(t))
            if v == n and atm:
                return j
            if atm and v is not None and n < v <= n + 3 and 7 <= n <= 31:
                return None
            if 7 <= n <= 31 and atm and v is None and len(SPK.findall(t)) >= 2 and j > i:
                return j
            if n <= 6 and v is not None and n < v <= n + 2 and atm:
                return None
            if n <= 6 and len(SPK.findall(t)) == 1 and len(t) < 9 and j > i + 2:
                return j - 1
    return None

KEY = re.compile(r"\b(\d{1,3})\s*\(([ABCDabcd])\)")

GRID = {"p002L": (1, 3), "p002R": (2, 4), "p003L": (5, 7), "p003R": (6, 8), "p004L": (9, None), "p004R": (10, None)}
gkey = {}
for c, (top, bot) in GRID.items():
    for r in load(c):
        tno = top if r["b"][1] < 1100 else bot
        if tno:
            for a_, b_ in KEY.findall(r["t"]):
                gkey.setdefault(tno, {}).setdefault(int(a_), b_.upper())
result = []
report = []
for T in tests:
    rows = T["rows"]
    margin = {}
    for r in rows:
        margin[r["col"]] = min(margin.get(r["col"], 9999), r["b"][0])
    # answer key from grid on first page
    key = {}
    for r in rows:
        if r["col"] == T["start"] and r["b"][1] < 1000:
            for a, b in KEY.findall(r["t"]):
                key.setdefault(int(a), b.upper())
    for q_, v_ in gkey.get(T["test"], {}).items():
        if q_ in key and key[q_] != v_:
            report.append(f"T{T['test']} Q{q_}: key conflict {key[q_]} vs grid {v_}")
        key.setdefault(q_, v_)
    items = []
    i = 0
    # skip grid area
    p1 = next((j for j, r in enumerate(rows) if re.search(r"PART\s*1", r["t"])), None)
    if p1 is None: p1 = next(j for j, r in enumerate(rows) if r["col"] == T["start"] and r["b"][1] > 1050)
    i = p1 + 1
    n = 1
    while n <= 31:
        j = find_anchor(rows, i, n, margin)
        if j is None:
            report.append(f"T{T['test']} Q{n}: anchor missing"); n += 1; continue
        k = find_anchor(rows, j + 1, n + 1, margin) if n < 31 else find_anchor(rows, j + 1, 32, margin, group=True)
        end = k if k is not None else min(len(rows), j + 60)
        seg = rows[j:end]
        spk = SPK.findall(" ".join(r["t"] for r in seg[:6]))
        speakers = ["%s-%s" % s for s in spk]
        if n <= 6:
            opts, col, _ = take_options(rows, j + 1, "ABCD", end)
            item = {"q": n, "part": 1, "speakers": speakers[:1], "options": opts, "answer": key.get(n) or col, "colorAnswer": col}
        else:
            # question rows: after anchor until first option row
            q = []
            t0 = rows[j]["t"]
            t0 = re.sub(r"^\S+\s*", "", t0)
            t0 = SPK.sub("", t0).replace("/", " ").strip()
            if englishness(t0) > 0.5:
                q.append(t0)
            x = j + 1
            while x < end and not LETTER.match(rows[x]["t"]):
                tt = SPK.sub("", rows[x]["t"]).strip(" /")
                if englishness(tt) >= 0.5 or (q and re.fullmatch(r"[A-Za-z][A-Za-z ,.'-]*[.?!]", tt) and rows[x]["b"][1] - rows[x-1]["b"][3] < 18):
                    q.append(tt)
                x += 1
            opts, col, _ = take_options(rows, x, "ABC", end)
            item = {"q": n, "part": 2, "speakers": speakers[:2], "question": clean(" ".join(q)), "options": opts, "answer": key.get(n) or col, "colorAnswer": col}
        items.append(item)
        i = j + 1
        n += 1
    # groups
    def find_q(i0, q, stop=None):
        for z in range(i0, stop or len(rows)):
            r = rows[z]
            if numtok(first_tok(r["t"])) == q and r["b"][0] < margin[r["col"]] + 70 and englishness(re.sub(r"^\S+", "", r["t"])) >= 0.3:
                hs = [w[4] for w in r["w"][1:] if re.search(r"[a-z]", w[0])]
                if r["w"] and hs and r["w"][0][4] < 0.9 * statistics.median(hs):
                    continue
                return z
        return None
    GH = re.compile(r"^\s*(\d{2,3})\s*[-~—–_]\s*(\d{2,3})?")
    lab = re.compile(r"^(M-Au|M-Cn|M-Am|M-Br|W-Am|W-Br|W-Cn|W-Au|M1|M2|W1|W2|MI|WI|Ml|Wl|M|W|w|m)\b(?=\s)")
    prev = i
    n = 32
    while n <= 98:
        part = 3 if n < 71 else 4
        nums = [n, n + 1, n + 2]
        qa = find_q(prev, n)
        if qa is None:
            report.append(f"T{T['test']} G{n}: first question missing"); n += 3; continue
        j = None
        for h in range(prev, qa):
            m = GH.match(rows[h]["t"])
            if m and int(m.group(1)) == n:
                j = h
        speakers = ["%s-%s" % s for s in SPK.findall(rows[j]["t"])] if j is not None else []
        if j is None:
            report.append(f"T{T['test']} G{n}: header missing (fallback)")
        x = (j + 1) if j is not None else prev
        while x < qa and not lab.match(rows[x]["t"]):
            x += 1
        turns = []
        while x < qa:
            r = rows[x]
            txt = strip_sup(r, nums)
            m = lab.match(txt)
            body = txt[m.end():].strip() if m else txt
            prev_r = rows[x - 1] if x > 0 else None
            gap = (r["b"][1] - prev_r["b"][3]) if prev_r and prev_r["col"] == r["col"] else 0
            if turns and gap > 34:
                break
            if turns and prev_r is not None and prev_r["col"] != r["col"] and englishness(body) < 0.7:
                break
            nonascii = len(re.findall(r"[^\x00-\x7f—–é’“”]", body))
            newcol = prev_r is not None and prev_r["col"] != r["col"]
            if turns and ((gap > 0 and not newcol) or englishness(body) >= (0.7 if newcol else 0.3)) and nonascii <= 1 and not (englishness(body) < 0.2 and len(body) < 4):
                pass
            elif englishness(body) < 0.45:
                if turns:
                    break
                x += 1; continue
            if m:
                who = m.group(1)
                if "-" in who:
                    if who not in speakers: speakers.append(who)
                    who = who[0]
                else:
                    who = who.upper().replace("I", "1").replace("L", "1")
                turns.append({"s": who, "t": body})
            elif turns:
                turns[-1]["t"] += " " + body
            else:
                turns.append({"s": "", "t": body})
            x += 1
        for t in turns:
            t["t"] = clean(fix_tokens(t["t"], nums))
        qs = []
        y = qa
        for q in nums:
            a = find_q(y, q)
            if a is None:
                report.append(f"T{T['test']} Q{q}: question anchor missing"); continue
            nq = find_q(a + 1, q + 1) if q < 100 else None
            end = nq if nq is not None else min(len(rows), a + 40)
            qt = [re.sub(r"^\S+\s*", "", rows[a]["t"])]
            z = a + 1
            while z < end and not LETTER.match(rows[z]["t"]):
                if englishness(rows[z]["t"]) >= 0.5:
                    qt.append(rows[z]["t"])
                else:
                    break
                z += 1
            opts, col, z2 = take_options(rows, z, "ABCD", end)
            qs.append({"q": q, "question": clean(" ".join(qt)), "options": opts, "answer": key.get(q) or col, "colorAnswer": col})
            y = a + 1
        prev = y
        items.append({"q": n, "group": f"{n}-{n+2}", "part": part, "speakers": speakers, "turns": turns, "questions": qs})
        n += 3
    result.append({"test": T["test"], "items": items, "keyCount": len(key)})

json.dump(result, open(os.path.join(S, "parsed.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("\n".join(report))
for R in result:
    flat = [x for it in R["items"] for x in ([it] if "options" in it else it["questions"])]
    mism = [x["q"] for x in flat if x["colorAnswer"] and x["answer"] != x["colorAnswer"]]
    noans = [x["q"] for x in flat if not x["answer"]]
    badopt = [x["q"] for x in flat if len(x["options"]) != (3 if x.get("q", 0) in range(7, 32) else 4)]
    print(f"T{R['test']}: {len(flat)} qs, key {R['keyCount']}, color≠key {mism}, noans {noans}, badopt {badopt}")
