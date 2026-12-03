#!/usr/bin/env python3
"""Hand-drawn terrain, pond and house tiles in the DawnBringer-16 palette.

DawnLike supplies sprites (trees, props, characters, items, effects) but its
terrain is rounded blobs, not tileable ground, so the floor, pond and house
are drawn here to sit next to that art: dark outlines, 3-tone shading.
"""
import os, random
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), "..", "assets")
os.makedirs(OUT, exist_ok=True)

# DawnBringer 16
OUTLINE = (20, 12, 28)
GRASS_D = (42, 82, 32)
GRASS   = (52, 101, 36)
GRASS_L = (90, 148, 52)
DIRT_D  = (98, 58, 36)
DIRT    = (133, 76, 48)
DIRT_L  = (178, 112, 68)
SAND    = (210, 170, 153)
WATER_D = (41, 54, 111)
WATER   = (59, 93, 201)
WATER_L = (115, 239, 247)
ROOF    = (208, 70, 72)
ROOF_D  = (150, 42, 50)
ROOF_L  = (240, 122, 92)
WALL    = (210, 170, 153)
WALL_D  = (168, 130, 114)
DOOR    = (68, 36, 52)
WIN     = (89, 125, 206)
WIN_L   = (115, 239, 247)


def new():
    return Image.new("RGBA", (16, 16), (0, 0, 0, 0))


def save(im, name):
    im.save(os.path.join(OUT, name + ".png"))


def speckle(im, colors, n, seed):
    rnd = random.Random(seed)
    px = im.load()
    for _ in range(n):
        x, y = rnd.randrange(16), rnd.randrange(16)
        px[x, y] = rnd.choice(colors) + (255,)
    return im


# ------------------------------------------------------------------- ground
def grass(seed):
    im = Image.new("RGBA", (16, 16), GRASS + (255,))
    speckle(im, [GRASS_D, GRASS_D, GRASS_L], 12, seed)
    d = ImageDraw.Draw(im)
    rnd = random.Random(seed + 7)
    for _ in range(2):
        x, y = rnd.randrange(2, 14), rnd.randrange(3, 15)
        d.line([(x, y), (x, y - 2)], fill=GRASS_L + (255,))
        d.point((x + 1, y - 1), fill=GRASS_L + (255,))
    return im


def path():
    im = Image.new("RGBA", (16, 16), DIRT + (255,))
    speckle(im, [DIRT_D, DIRT_L, DIRT], 14, 11)
    d = ImageDraw.Draw(im)
    d.point((3, 4), fill=DIRT_L + (255,))
    d.point((11, 9), fill=DIRT_L + (255,))
    d.point((7, 13), fill=DIRT_D + (255,))
    return im


# --------------------------------------------------------------------- pond
def path2():
    im = path()
    d = ImageDraw.Draw(im)
    # a few pebbles
    for (x, y) in [(4, 5), (10, 3), (7, 11), (12, 12)]:
        d.rectangle([x, y, x + 1, y], fill=(150, 140, 130, 255))
        d.point((x, y + 1), fill=(110, 100, 96, 255))
    return im


def pond(pos):
    """pos in {nw,n,ne,w,c,e,sw,s,se}: water with a sand shore on outer sides."""
    im = Image.new("RGBA", (16, 16), WATER + (255,))
    d = ImageDraw.Draw(im)
    # ripples
    rnd = random.Random(hash(pos) % 9999)
    for _ in range(5):
        x, y = rnd.randrange(2, 13), rnd.randrange(2, 13)
        d.line([(x, y), (x + 2, y)], fill=WATER_L + (255,))
    for _ in range(6):
        x, y = rnd.randrange(16), rnd.randrange(16)
        d.point((x, y), fill=WATER_D + (255,))

    shore_n = pos in ("nw", "n", "ne")
    shore_s = pos in ("sw", "s", "se")
    shore_w = pos in ("nw", "w", "sw")
    shore_e = pos in ("ne", "e", "se")

    if shore_n:
        d.rectangle([0, 0, 15, 3], fill=SAND + (255,))
        d.line([(0, 4), (15, 4)], fill=OUTLINE + (255,))
        d.line([(0, 3), (15, 3)], fill=(178, 138, 120, 255))
    if shore_s:
        d.rectangle([0, 12, 15, 15], fill=SAND + (255,))
        d.line([(0, 11), (15, 11)], fill=OUTLINE + (255,))
    if shore_w:
        d.rectangle([0, 0, 3, 15], fill=SAND + (255,))
        d.line([(4, 0), (4, 15)], fill=OUTLINE + (255,))
        d.line([(3, 0), (3, 15)], fill=(178, 138, 120, 255))
    if shore_e:
        d.rectangle([12, 0, 15, 15], fill=SAND + (255,))
        d.line([(11, 0), (11, 15)], fill=OUTLINE + (255,))
    # rounded outer corner
    if shore_n and shore_w:
        d.rectangle([0, 0, 2, 2], fill=SAND + (255,))
    if shore_n and shore_e:
        d.rectangle([13, 0, 15, 2], fill=SAND + (255,))
    if shore_s and shore_w:
        d.rectangle([0, 13, 2, 15], fill=SAND + (255,))
    if shore_s and shore_e:
        d.rectangle([13, 13, 15, 15], fill=SAND + (255,))
    # speckle the sand a little
    rnd2 = random.Random(abs(hash(pos)) % 777)
    px = im.load()
    for _ in range(10):
        x, y = rnd2.randrange(16), rnd2.randrange(16)
        if px[x, y][:3] == SAND:
            px[x, y] = (178, 138, 120, 255)
    return im


# -------------------------------------------------------------------- house
def roof(edge):
    im = new(); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 15, 15], fill=ROOF + (255,))
    for y in range(0, 16, 4):
        d.line([(0, y), (15, y)], fill=ROOF_D + (255,))
        for x in range(((y // 4) % 2) * 4, 16, 8):
            d.line([(x, y), (x, y + 3)], fill=ROOF_D + (255,))
    d.line([(0, 0), (15, 0)], fill=OUTLINE + (255,))
    d.line([(0, 1), (15, 1)], fill=ROOF_L + (255,))
    if edge == "l":
        d.rectangle([0, 0, 1, 15], fill=OUTLINE + (255,))
        d.polygon([(1, 15), (1, 9), (7, 15)], fill=ROOF_D + (255,))
    if edge == "r":
        d.rectangle([14, 0, 15, 15], fill=OUTLINE + (255,))
        d.polygon([(14, 15), (14, 9), (8, 15)], fill=ROOF_D + (255,))
    d.rectangle([0, 14, 15, 15], fill=OUTLINE + (255,))
    return im


def wall():
    im = new(); d = ImageDraw.Draw(im)
    d.rectangle([0, 0, 15, 15], fill=WALL + (255,))
    d.line([(0, 0), (15, 0)], fill=OUTLINE + (255,))
    for y in (5, 10):
        d.line([(0, y), (15, y)], fill=WALL_D + (255,))
    d.line([(4, 1), (4, 4)], fill=WALL_D + (255,))
    d.line([(11, 6), (11, 9)], fill=WALL_D + (255,))
    d.line([(0, 15), (15, 15)], fill=OUTLINE + (255,))
    return im


def door():
    im = wall(); d = ImageDraw.Draw(im)
    d.rectangle([3, 3, 12, 15], fill=OUTLINE + (255,))
    d.rectangle([4, 4, 11, 15], fill=DOOR + (255,))
    d.rectangle([5, 5, 10, 9], fill=(92, 52, 70, 255))
    d.point((10, 11), fill=(218, 212, 94, 255))
    return im


def window():
    im = wall(); d = ImageDraw.Draw(im)
    d.rectangle([3, 4, 12, 12], fill=OUTLINE + (255,))
    d.rectangle([4, 5, 11, 11], fill=WIN + (255,))
    d.line([(7, 5), (7, 11)], fill=OUTLINE + (255,))
    d.line([(4, 8), (11, 8)], fill=OUTLINE + (255,))
    d.point((5, 6), fill=WIN_L + (255,))
    d.point((9, 6), fill=WIN_L + (255,))
    return im


FLAME_PAL = {".": None, "o": (210, 125, 44), "y": (218, 212, 94), "w": (255, 253, 204)}
FLAME_A = [
    "...o...",
    "..oo...",
    "..oy...",
    ".oyyo..",
    ".oyyyo.",
    "oyywwyo",
    "oywwwwo",
    ".oyyyo.",
    "..ooo..",
]
FLAME_B = [
    "....o..",
    "...oo..",
    "...yo..",
    "..oyyo.",
    ".oyyyyo",
    "oyywwyo",
    "oywwwwo",
    ".oyyyo.",
    "..ooo..",
]


def flame(rows):
    im = Image.new("RGBA", (7, 9), (0, 0, 0, 0))
    px = im.load()
    for y, row in enumerate(rows):
        assert len(row) == 7, row
        for x, ch in enumerate(row):
            c = FLAME_PAL[ch]
            if c:
                px[x, y] = c + (255,)
    return im


def main():
    save(grass(1), "t_grass")
    save(grass(2), "t_grass2")
    save(path(), "t_path")
    save(path2(), "t_path2")
    for pos in ("nw", "n", "ne", "w", "c", "e", "sw", "s", "se"):
        save(pond(pos), "t_pond_" + pos)
    save(roof("l"), "h_roof_l")
    save(roof("m"), "h_roof_m")
    save(roof("r"), "h_roof_r")
    save(wall(), "h_wall")
    save(door(), "h_door")
    save(window(), "h_window")
    save(flame(FLAME_A), "flame_a")
    save(flame(FLAME_B), "flame_b")
    print("wrote ground + pond + house + flame tiles")


if __name__ == "__main__":
    main()