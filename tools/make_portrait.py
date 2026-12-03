#!/usr/bin/env python3
"""Clean 48x48 pixel portrait from the supplied photo.

Smooth-downscale first (LANCZOS) so the quantiser sees averaged colours
instead of photo noise, then median-filter and quantise to a small palette.
"""
import os
from PIL import Image, ImageFilter

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "..", "assets_src", "maria_tight.jpg")
OUT = os.path.join(ROOT, "..", "assets", "dl_portrait.png")
SIZE = 48

PALETTE = [
    (30, 22, 40), (58, 42, 66), (96, 70, 96),          # shadow / background
    (140, 92, 58), (188, 132, 82), (224, 176, 128),    # hair ramp
    (246, 214, 184), (232, 186, 156), (206, 152, 122),  # skin ramp
    (168, 108, 92), (196, 96, 104), (232, 130, 140),    # lips / blush
    (24, 24, 34), (48, 48, 62), (240, 232, 220),        # black top, eyes, teeth
    (214, 170, 96),                                     # gold jewellery
]


def nearest(px):
    best = None
    bd = 10 ** 9
    for c in PALETTE:
        d = (px[0] - c[0]) ** 2 + (px[1] - c[1]) ** 2 + (px[2] - c[2]) ** 2
        if d < bd:
            bd, best = d, c
    return best


def main():
    im = Image.open(SRC).convert("RGB")
    im = im.resize((SIZE, SIZE), Image.LANCZOS)
    im = im.filter(ImageFilter.MedianFilter(3))
    px = im.load()
    out = Image.new("RGBA", (SIZE, SIZE))
    op = out.load()
    for y in range(SIZE):
        for x in range(SIZE):
            op[x, y] = nearest(px[x, y]) + (255,)
    out.save(OUT)
    # preview at 6x for inspection
    out.resize((SIZE * 6, SIZE * 6), Image.NEAREST).save(
        os.path.join(ROOT, "..", "assets", "_portrait_preview.png"))
    print("wrote", OUT)


if __name__ == "__main__":
    main()