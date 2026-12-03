#!/usr/bin/env python3
"""Compose the 1200x630 social preview using the game's own font and title art."""
import math, random, re
from PIL import Image, ImageDraw, ImageFilter

W, H = 1200, 630
FONT_HDR = "/tmp/font8x8_basic.h"
blocks = re.findall(r"\{\s*((?:0x[0-9a-fA-F]{2}\s*,?\s*){8})\}",
                    open(FONT_HDR).read())
GLYPHS = [[int(v, 16) for v in re.findall(r"0x([0-9a-fA-F]{2})", b)] for b in blocks[32:127]]


def text(d, s, x, y, scale, color):
    for i, ch in enumerate(s):
        g = GLYPHS[ord(ch) - 32] if 32 <= ord(ch) < 127 else GLYPHS[31]
        for row in range(8):
            for col in range(8):
                if g[row] & (1 << col):
                    d.rectangle([x + (i * 8 + col) * scale, y + row * scale,
                                 x + (i * 8 + col + 1) * scale - 1, y + (row + 1) * scale - 1], fill=color)


def twidth(s, scale): return len(s) * 8 * scale

# background
img = Image.new("RGB", (W, H), "#0c0811")
base = ImageDraw.Draw(img)
for y in range(H):
    t = y / H
    base.line([(0, y), (W, y)], fill=(int(14 + 10 * t), int(9 + 6 * t), int(18 + 14 * t)))

glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gd = ImageDraw.Draw(glow)
gd.ellipse([-160, -220, 560, 300], fill=(255, 170, 90, 34))
gd.ellipse([760, 340, 1320, 760], fill=(120, 90, 220, 38))
img = Image.alpha_composite(img.convert("RGBA"), glow.filter(ImageFilter.GaussianBlur(90))).convert("RGB")

# scanline haze
d = ImageDraw.Draw(img, "RGBA")
for y in range(0, H, 4):
    d.line([(0, y), (W, y)], fill=(0, 0, 0, 26))

# screenshot panel (title canvas, 2x)
shot = Image.open("/home/ubuntu/maria-quest/shots/live_title_fixed.png").convert("RGB")
shot = shot.resize((512, 448), Image.NEAREST)
px, py = 68, 92
# bezel
d.rounded_rectangle([px - 22, py - 22, px + 534, py + 470], 16, fill=(34, 29, 23))
d.rounded_rectangle([px - 14, py - 14, px + 526, py + 462], 8, fill=(10, 9, 14))
img.paste(shot, (px, py))
# glass reflection
glass = Image.new("RGBA", (W, H), (0, 0, 0, 0))
gg = ImageDraw.Draw(glass)
gg.polygon([(px, py), (px + 300, py), (px + 120, py + 448), (px, py + 448)], fill=(255, 255, 255, 12))
img = Image.alpha_composite(img.convert("RGBA"), glass).convert("RGB")

# right column copy
d = ImageDraw.Draw(img, "RGBA")
tx = 706
text(d, "MARIA", tx, 150, 5, (255, 212, 121))
text(d, "QUEST", tx, 198, 5, (255, 248, 232))
d.rectangle([tx + 2, 262, tx + 78, 266], fill=(255, 212, 121, 210))
text(d, "A 16-BIT BIRTHDAY", tx, 286, 2, (255, 179, 200))
text(d, "THE CAKE HAS ESCAPED.", tx, 344, 2, (176, 164, 200))
text(d, "FIND IT. EAT IT.", tx, 368, 2, (176, 164, 200))
text(d, "PRESS START", tx, 432, 2, (126, 224, 200))
text(d, "K-01 SYSTEM  ·  2026", tx, 512, 1, (120, 110, 148))

img.save("/home/ubuntu/maria-quest/og.jpg", quality=92)
print("wrote og.jpg", img.size)