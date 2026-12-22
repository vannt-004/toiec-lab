import sys, fitz, os
src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
d = fitz.open(src)
for i in range(d.page_count):
    p = d[i]; r = p.rect
    for side, clip in (("L", fitz.Rect(0,0,r.width/2+4,r.height)), ("R", fitz.Rect(r.width/2-4,0,r.width,r.height))):
        f = f"{out}/p{i+1:03d}{side}.png"
        if os.path.exists(f): continue
        p.get_pixmap(dpi=200, clip=clip).save(f)
    if i % 20 == 0: print(i, flush=True)
print("done")
