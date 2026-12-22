"""Manual fixes for OCR errors in the listening transcripts / question book (checked against the scans).

Used two ways:
  * build.py applies FIXES to the items it builds, before vocabulary examples are extracted;
  * `python3 tools/listening/ocr_fixes.py` patches the committed src/listen/data.json (+ vocab.json examples)
    in place, for when the OCR work folder is not available.  Re-running it is harmless.

Each fix: (item id, where, old, new) — `old` must occur exactly once in that field.
  where: "question" / "optB" (Part 1-2), "turn3" (Part 3-4 turn text), "Q63" / "Q63B" (Part 3-4 question / option).
Split: (item id, "split", "turn1", marker, speaker) — the turn is cut at `marker` (removed); the rest becomes a
  new turn spoken by `speaker`, inserted right after it.
"""
import json, os, sys

FIXES = [
    # ---- Test 1
    ("T01-59-61", "turn2", "High- quality", "High-quality"),
    ("T01-59-61", "Q61", "High- quality", "High-quality"),
    ("T01-86-88", "turn0", "about 86,87 the work", "about the work"),
    ("T01-92-94", "turn0", "As regional sales manager, explore", "As regional sales manager, I want to explore"),
    ("T01-95-97", "Q96C", "Floors 11—14", "Floors 11-14"),
    # ---- Test 2
    ("T02-56-58", "turn1", "1 admire", "I admire"),
    ("T02-56-58", "turn6", "58 I have", "I have"),
    ("T02-62-64", "Q63B", "$3.25 (c) $3.75", "$3.25"),
    # ---- Test 3
    ("T03-32-34", "turn0", "this weeks sales", "this week's sales"),
    ("T03-35-37", "turn6", "1 did!", "I did!"),
    ("T03-56-58", "split", "turn1", "W257 ", "W2"),
    ("T03-59-61", "turn1", "my account number's I'd like", "my account number's PK62H5. I'd like"),
    ("T03-62-64", "Q62B", "$4.55 (c) $7.86", "$4.55"),
    ("T03-80-82", "turn0", "twenty- first", "twenty-first"),
    ("T03-80-82", "turn0", "over I,OOO small", "over 1,000 small"),
    ("T03-83-85", "turn0", "but we' need", "but we'll need"),
    # ---- Test 4
    ("T04-19", "optC", "I' just", "I'll just"),
    ("T04-56-58", "turn2", "1 heard", "I heard"),
    ("T04-62-64", "Q63B", "$350.00 (c) $75.50", "$350.00"),
    ("T04-95-97", "turn0", "heads-up, 7 a shuttle", "heads-up, a shuttle"),
    ("T04-95-97", "Q96A", "On Monday 1", "On Monday"),
    # ---- Test 5
    ("T05-41-43", "turn2", "1 agree", "I agree"),
    ("T05-47-49", "turn3", "develop and; launch", "develop and launch"),
    ("T05-68-70", "Q69B", "step 2", "Step 2"),
    ("T05-68-70", "Q69C", "step 3", "Step 3"),
    ("T05-68-70", "Q69D", "step 4", "Step 4"),
    ("T05-86-88", "turn0", "' I almost certain", "I'm almost certain"),
    ("T05-86-88", "turn0", "animal- themed", "animal-themed"),
    ("T05-89-91", "turn0", "state- of-the-art", "state-of-the-art"),
    ("T05-98-100", "Q99B", "stage 2", "Stage 2"),
    ("T05-98-100", "Q99D", "stage 4", "Stage 4"),
    # ---- Test 6
    ("T06-32-34", "turn1", "busy season —33 people", "busy season—people"),
    ("T06-68-70", "Q70B", "$30 (c) $38", "$30"),
    ("T06-89-91", "turn0", "assembly- line", "assembly-line"),
    # ---- Test 7
    ("T07-53-55", "turn3", "'551'm just", "I'm just"),
    ("T07-74-76", "Q76A", "payroll", "Payroll"),
    ("T07-83-85", "Q84D", "mobile phones SHOP", "mobile phones"),
    # ---- Test 8
    ("T08-16", "question", "software oo engineer", "software engineer"),
    ("T08-41-43", "Q41D", "Newspaper journalists 00", "Newspaper journalists"),
    ("T08-47-49", "turn1", "I go grab", "I'll go grab"),
    ("T08-47-49", "turn2", "back, 49 we can", "back, we can"),
    ("T08-62-64", "Q63D", "sport Plus", "Sport Plus"),
    ("T08-65-67", "Q66B", "$25 (c) $30", "$25"),
    ("T08-68-70", "Q70B", "step 2", "Step 2"),
    ("T08-68-70", "Q70C", "step 3", "Step 3"),
    ("T08-80-82", "Q80D", "jewelry store oo", "jewelry store"),
    ("T08-95-97", "Q96", "top- selling", "top-selling"),
    # ---- Test 9
    ("T09-41-43", "turn1", "1 agree", "I agree"),
    ("T09-44-46", "turn4", "liketo", "like to"),
    ("T09-56-58", "Q57C", "History 6", "History"),
    ("T09-65-67", "Q66B", "$18 (c) $25", "$18"),
    ("T09-80-82", "turn0", "photo- sharing app that Our social", "photo-sharing app that our social"),
    ("T09-89-91", "turn0", "job- training", "job-training"),
    ("T09-95-97", "Q96B", "$24 (c) $10", "$24"),
    # ---- Test 10
    ("T10-44-46", "turn0", "the tinal design", "the final design"),
    ("T10-50-52", "turn1", "I know. 50,51 We've", "I know. We've"),
    ("T10-53-55", "turn6", "but One of", "but one of"),
    ("T10-59-61", "turn8", " of us. -say", " of us."),
    ("T10-80-82", "turn0", "J in-Ah's", "Jin-Ah's"),
    ("T10-92-94", "turn0", "93,941've noticed", "I've noticed"),
]


def _field(x, where):
    """-> (container, key) holding the text."""
    if where == "question":
        return x, "question"
    if where.startswith("opt"):
        return x["options"], where[3:]
    if where.startswith("turn"):
        return x["turns"][int(where[4:])], "t"
    if where.startswith("Q"):
        n, k = (where[1:-1], where[-1]) if where[-1] in "ABCD" else (where[1:], None)
        q = next(q for q in x["questions"] if q["q"] == int(n))
        return (q["options"], k) if k else (q, "question")
    raise ValueError(where)


def apply(tests, log=print):
    """Apply FIXES to [{test, items}] in place. Returns (applied, already, problems)."""
    items = {x["id"]: x for T in tests for x in T["items"]}
    applied, already, problems = [], [], []
    for f in FIXES:
        x = items.get(f[0])
        if x is None:
            problems.append(f"{f[0]}: no such item"); continue
        if f[1] == "split":
            _, _, where, marker, spk = f
            i = int(where[4:])
            t = x["turns"][i]["t"]
            if t.count(marker) == 1:
                head, tail = t.split(marker)
                x["turns"][i]["t"] = head.rstrip()
                x["turns"].insert(i + 1, {"s": spk, "t": tail.strip()})
                applied.append(f)
            elif marker.strip() not in t:
                already.append(f)
            else:
                problems.append(f"{f[0]} {where}: split marker {marker!r} ambiguous")
            continue
        iid, where, old, new = f
        try:
            box, key = _field(x, where)
        except (StopIteration, IndexError, KeyError, ValueError):
            problems.append(f"{iid} {where}: no such field"); continue
        s = box[key]
        n = s.count(old)
        if n == 1:
            box[key] = s.replace(old, new); applied.append(f)
        elif n == 0 and new in s:
            already.append(f)
        else:
            problems.append(f"{iid} {where}: {old!r} found {n}×")
    for p in problems:
        log("  OCR fix problem: " + p)
    return applied, already, problems


if __name__ == "__main__":
    ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", ".."))
    DATA = os.path.join(ROOT, "src", "listen", "data.json")
    VOCAB = os.path.join(ROOT, "src", "listen", "vocab.json")
    tests = json.load(open(DATA, encoding="utf-8"))
    applied, already, problems = apply(tests)
    json.dump(tests, open(DATA, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    # vocabulary examples are sentences cut from the item text: carry the same text fixes over
    vocab = json.load(open(VOCAB, encoding="utf-8"))
    nv = 0
    for f in applied:
        old, new = (f[3], "") if f[1] == "split" else (f[2], f[3])
        for v in vocab.get(f[0], []):
            if old in v.get("ex", ""):
                v["ex"] = v["ex"].replace(old, new).strip(); nv += 1
    json.dump(vocab, open(VOCAB, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(f"applied {len(applied)}, already applied {len(already)}, problems {len(problems)}; vocab examples fixed {nv}")
    sys.exit(1 if problems else 0)
