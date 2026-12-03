#!/usr/bin/env python3
"""Print a compact hue/ink map of a DawnLike sheet so tiles can be picked
without relying on visual guesswork."""
import sys
from PIL import Image

SRC = "/home/ubuntu/maria-quest/assets_src/dawnlike/"


def classify(px, ink):
    if ink < 40:
        return "."
    r, g, b = px
    m = max(r, g, b)
    if m < 60:
        return "k"          # near-black / outline-heavy
    if g > r and g > b:
        return "G" if g - max(r, b) > 25 else "g"
    if b > r and b > g:
        return "B" if b - max(r, g) > 25 else "b"
    if r > g and r > b:
        if g > 150 and b < 120:
            return "Y"      # yellow / gold
        return "R"          # red / orange / brown
    if r > 180 and g > 180 and b > 180:
        return "W"          # near-white
    return "S"              # grey / mixed


def main(path, rows=None, cols=None):
    im = Image.open(SRC + path).convert("RGBA")
    C, R = im.width // 16, im.height // 16
    cols = cols or range(C)
    rows = rows or range(R)
    print(f"{path}  {C}x{R} tiles")
    hdr = "    " + "".join(str(c % 10) for c in cols)
    print(hdr)
    for r in rows:
        line = ""
        for c in cols:
            t = im.crop((c * 16, r * 16, c * 16 + 16, r * 16 + 16))
            data = list(t.getdata())
            opaque = [p for p in data if p[3] > 200]
            ink = len(opaque)
            if ink:
                avg = tuple(sum(p[i] for p in opaque) // ink for i in range(3))
            else:
                avg = (0, 0, 0)
            line += classify(avg, ink)
        print(f"{r:3} " + line)


if __name__ == "__main__":
    path = sys.argv[1]
    rows = [int(x) for x in sys.argv[2].split(",")] if len(sys.argv) > 2 else None
    main(path, rows)