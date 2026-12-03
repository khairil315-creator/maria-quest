#!/usr/bin/env python3
"""Inline CSS, JS, sprites and the 8x8 font into a single index.html."""
import base64, json, os, re, sys

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "src")
ASSETS = os.path.join(ROOT, "assets")
OUT = os.path.join(ROOT, "index.html")

def read(p):
    with open(p, encoding="utf-8") as f:
        return f.read()

# ---- font: public-domain font8x8_basic (dhepper/font8x8)
header = read("/tmp/font8x8_basic.h")
blocks = re.findall(r"\{\s*((?:0x[0-9a-fA-F]{2}\s*,?\s*){8})\}", header)
if len(blocks) < 95:
    sys.exit("could not parse font8x8 header: %d blocks" % len(blocks))
hexstr = ""
for b in blocks[32:127]:
    vals = re.findall(r"0x([0-9a-fA-F]{2})", b)
    hexstr += "".join(v.lower() for v in vals)
assert len(hexstr) == 95 * 8 * 2, len(hexstr)

# ---- assets
assets = {}
for fn in sorted(os.listdir(ASSETS)):
    if not fn.endswith(".png") or fn.startswith("_"):
        continue
    with open(os.path.join(ASSETS, fn), "rb") as f:
        assets[fn[:-4]] = "data:image/png;base64," + base64.b64encode(f.read()).decode()

css = read(os.path.join(SRC, "style.css"))
js = read(os.path.join(SRC, "game.js"))
shell = read(os.path.join(SRC, "shell.html"))

html = shell.replace("__CSS__", css).replace("__JS__", js)
html = html.replace("__ASSETS__", json.dumps(assets))
html = html.replace("__FONT__", hexstr)

for token in ("__CSS__", "__JS__", "__ASSETS__", "__FONT__"):
    if token in html:
        sys.exit("unreplaced token " + token)

with open(OUT, "w", encoding="utf-8") as f:
    f.write(html)
print("built index.html: %.1f KB, %d assets, font %d bytes" % (len(html) / 1024, len(assets), len(hexstr) // 2))