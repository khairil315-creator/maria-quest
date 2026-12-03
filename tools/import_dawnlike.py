#!/usr/bin/env python3
"""Import chosen DawnLike tiles/sprites (CC-BY 4.0) into assets/ as dl_*.png.

Source: DawnLike 16x16 Universal Rogue-like tileset v1.81
        by DragonDePlatino & DawnBringer — CC-BY 4.0
        https://opengameart.org/content/dawnlike-16x16-universal-rogue-like-tileset-v181
"""
import os
from PIL import Image

ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, "..", "assets_src", "dawnlike")
OUT = os.path.join(ROOT, "..", "assets")
os.makedirs(OUT, exist_ok=True)

SHEETS = {}


def sheet(rel):
    if rel not in SHEETS:
        SHEETS[rel] = Image.open(os.path.join(SRC, rel)).convert("RGBA")
    return SHEETS[rel]


def crop(rel, c, r, w=16, h=16):
    im = sheet(rel)
    return im.crop((c * 16, r * 16, c * 16 + w, r * 16 + h))


def save(im, name):
    im.save(os.path.join(OUT, name + ".png"))


CROPS = {
    # terrain
    "dl_tuft": ("Objects/Ground0.png", 4, 4),
    "dl_flower": ("Objects/Ground0.png", 5, 4),

    # house (roof row + wall row)
    "dl_roof_l": ("Objects/Map0.png", 8, 11),
    "dl_roof_m": ("Objects/Map0.png", 10, 11),
    "dl_roof_r": ("Objects/Map0.png", 6, 11),
    "dl_wall": ("Objects/Map0.png", 6, 13),
    "dl_door": ("Objects/Map0.png", 7, 13),
    "dl_window": ("Objects/Map0.png", 8, 13),
    # items
    "dl_candle": ("Items/Light.png", 1, 0),
    "dl_cake_slice": ("Items/Food.png", 2, 5),
    "dl_cake_whole": ("Items/Food.png", 4, 5),
    "dl_gift": ("Items/Food.png", 4, 4),
    "dl_pants": ("Items/Armor.png", 7, 0),
    "dl_coin": ("Items/Money.png", 0, 0),
    # creatures
    "dl_slime_a": ("Characters/Slime0.png", 0, 0),
    "dl_slime_b": ("Characters/Slime1.png", 0, 0),
    # effects
    "dl_flame1": ("Objects/Effect0.png", 0, 0),
    "dl_flame2": ("Objects/Effect0.png", 1, 0),
    "dl_flame3": ("Objects/Effect0.png", 2, 0),
    "dl_smoke1": ("Objects/Effect0.png", 3, 0),
    "dl_smoke2": ("Objects/Effect0.png", 4, 0),
    "dl_smoke3": ("Objects/Effect0.png", 5, 0),
    "dl_boom1": ("Objects/Effect0.png", 0, 1),
    "dl_boom2": ("Objects/Effect0.png", 1, 1),
    "dl_boom3": ("Objects/Effect0.png", 2, 1),
    "dl_boom4": ("Objects/Effect0.png", 3, 1),
    "dl_boom5": ("Objects/Effect0.png", 4, 1),
    "dl_boom6": ("Objects/Effect0.png", 5, 1),
    "dl_spark1": ("Objects/Effect0.png", 0, 2),
    "dl_spark2": ("Objects/Effect0.png", 1, 2),
    "dl_spark3": ("Objects/Effect0.png", 2, 2),
    "dl_spark4": ("Objects/Effect0.png", 3, 2),
    "dl_spark5": ("Objects/Effect0.png", 4, 2),
    "dl_spark6": ("Objects/Effect0.png", 5, 2),
}

for name, (rel, c, r) in CROPS.items():
    save(crop(rel, c, r), name)

# 3x3 trees (canopy + trunk) from Tree0
save(crop("Objects/Tree0.png", 0, 3, 48, 48), "dl_tree1")
save(crop("Objects/Tree0.png", 3, 3, 48, 48), "dl_tree2")


# ---------------------------------------------------------------- characters
HAIR = [(224, 176, 112), (192, 136, 72), (138, 90, 42)]      # caramel ramp
CLOTH = [(74, 74, 98), (46, 46, 66), (26, 26, 42)]           # black top ramp


def is_warm(px):
    r, g, b, a = px
    return a > 200 and r > g >= b and r - b > 30


def ramp(px, palette):
    lum = 0.299 * px[0] + 0.587 * px[1] + 0.114 * px[2]
    idx = 0 if lum > 170 else (1 if lum > 110 else 2)
    return palette[idx] + (255,)


def recolor_hero(im):
    """Caramel hair above the neck, black top below."""
    out = im.copy()
    px = out.load()
    for y in range(out.height):
        for x in range(out.width):
            p = px[x, y]
            if is_warm(p):
                px[x, y] = ramp(p, HAIR if y < 9 else CLOTH)
    return out


def back_view(im):
    """Turn a front-facing frame into a back view: hair covers the face."""
    out = im.copy()
    px = out.load()
    for y in range(0, 10):
        for x in range(out.width):
            p = px[x, y]
            if p[3] > 200:
                r, g, b, _ = p
                # skin or eyes -> hair; keep outline dark
                if r + g + b > 150 and not (r < 70 and g < 70 and b < 90):
                    px[x, y] = ramp((r, g, b), HAIR) if (r > g >= b) else HAIR[1] + (255,)
    return out


def side_view(im, direction):
    """Cheap 3/4 turn: shift facial features toward the facing side."""
    out = Image.new("RGBA", im.size, (0, 0, 0, 0))
    base = im.copy()
    px = base.load()
    q = out.load()
    shift = 1 if direction == "right" else -1
    for y in range(im.height):
        for x in range(im.width):
            q[x, y] = px[x, y]
    # move eye/mouth pixels (dark or red on skin) one pixel toward the facing side
    for y in range(3, 9):
        for x in range(1, im.width - 1):
            p = px[x, y]
            if p[3] > 200 and (p[0] + p[1] + p[2]) < 330:
                nx = x + shift
                if 0 <= nx < im.width:
                    q[nx, y] = p
                    q[x, y] = px[x - shift, y] if 0 <= x - shift < im.width else p
    if direction == "left":
        out = out.transpose(Image.FLIP_LEFT_RIGHT)
    return out


hero_frames = []
for i in (0, 1):
    src = crop("Characters/Player%d.png" % i, 1, 5)
    hero_frames.append(recolor_hero(src))

for i, f in enumerate(hero_frames, start=1):
    save(f, f"dl_hero_down_{i}")
    save(back_view(f), f"dl_hero_up_{i}")
    save(side_view(f, "left"), f"dl_hero_left_{i}")
    save(side_view(f, "right"), f"dl_hero_right_{i}")

for i in (0, 1):
    save(crop("Characters/Player%d.png" % i, 0, 5), f"dl_npc_{i + 1}")

print("imported", len(CROPS), "tiles/sprites + 8 hero frames + 2 npc frames")