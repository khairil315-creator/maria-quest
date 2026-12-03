#!/usr/bin/env python3
"""Generate the MARIA QUEST sprite/tile atlas.

Everything is authored here as pixel maps or deterministic 16x16 tile
procedures, then written as PNGs plus a manifest. No external art.
"""
import json, os, random
from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(__file__), "..", "assets")
os.makedirs(OUT, exist_ok=True)

PAL = {
    "K": (27, 16, 53),      # outline
    "k": (27, 16, 53),      # eyes / near-black
    "s": (244, 196, 154),   # skin
    "S": (213, 154, 112),   # skin shade
    "h": (58, 36, 24),      # hair
    "H": (95, 58, 34),      # hair light
    "r": (232, 80, 79),     # shirt
    "R": (176, 51, 60),     # shirt shade
    "p": (35, 35, 61),      # black baggy pants
    "P": (58, 58, 92),      # pants highlight
    "w": (255, 248, 232),   # white
    "g": (255, 215, 94),    # gold
    "G": (217, 160, 47),    # gold shade
    "b": (138, 90, 51),     # brown
    "B": (92, 58, 30),      # dark brown
    "v": (76, 176, 80),     # green
    "V": (46, 125, 70),     # dark green
    "c": (121, 230, 242),   # cyan
    "m": (255, 122, 184),   # magenta
    "o": (255, 159, 67),    # orange
    "u": (74, 125, 255),    # blue
    "d": (36, 59, 138),     # dark blue
    "l": (201, 201, 221),   # light grey
    "e": (122, 122, 150),   # grey
    "n": (27, 16, 53),      # alias outline
    "y": (255, 241, 168),   # pale yellow
    "t": (231, 211, 176),   # wall
    "T": (201, 169, 122),   # wall shade
    "q": (176, 51, 60),     # roof
    "Q": (138, 38, 48),     # roof shade
    "x": (217, 179, 130),   # path
    "X": (196, 154, 108),   # path speckle
    "z": (88, 200, 94),     # grass light
    "Z": (63, 158, 74),     # grass dark
    "1": (255, 107, 107),   # red flower
    "2": (255, 215, 94),    # yellow flower
}


def sprite(rows, pal=PAL):
    h = len(rows)
    w = max(len(r) for r in rows)
    for i, r in enumerate(rows):
        assert len(r) == w, f"row {i} is {len(r)} not {w}: {r!r}"
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    px = im.load()
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != ".":
                px[x, y] = pal[ch] + (255,)
    return im


def save(im, name):
    im.save(os.path.join(OUT, name + ".png"))
    return {"name": name, "w": im.width, "h": im.height}


# ---------------------------------------------------------------- hero 16x24
HERO_DOWN_1 = [
    "................",
    ".....hhhhhh.....",
    "....hhhhhhhh....",
    "...hhHHHHHHhh...",
    "...hHssssssHh...",
    "...hssksskssh...",
    "...hssssssssh...",
    "...hsSssssSsh...",
    "....ssssssss.h..",
    ".....ssssss.hh..",
    "....rrrrrrrr.h..",
    "...rrRrrrrRrr...",
    "..ssrrrrrrrrss..",
    "..ssrrrrrrrrss..",
    "..ssrrrrrrrrss..",
    "....pppppppp....",
    "....pppppppp....",
    "....pppppppp....",
    "....ppp..ppp....",
    "....ppp..ppp....",
    "....ppp..ppp....",
    "...bbbb..bbbb...",
    "...bbb....bbb...",
    "................",
]
HERO_DOWN_2 = HERO_DOWN_1[:15] + [
    "....pppppppp....",
    "...pppp..pppp...",
    "...ppp....ppp...",
    "...ppp....ppp...",
    "...bbbb..bbbb...",
    "..bbb......bbb..",
    "................",
    "................",
    "................",
]

HERO_UP_1 = [
    "................",
    ".....hhhhhh.....",
    "....hhhhhhhh....",
    "...hhHHHHHHhh...",
    "...hHHHHHHHHh...",
    "...hhHHHHHHhh...",
    "...hhhhhhhhhh...",
    "...hhhhhhhhhh...",
    "...hhhhhhhhhh.h.",
    "....hhhhhhhh.hh.",
    "....rrrrrrrr.h..",
    "...rrRrrrrRrr...",
    "..ssrrrrrrrrss..",
    "..ssrrrrrrrrss..",
    "..ssrrrrrrrrss..",
    "....pppppppp....",
    "....pppppppp....",
    "....pppppppp....",
    "....ppp..ppp....",
    "....ppp..ppp....",
    "....ppp..ppp....",
    "...bbbb..bbbb...",
    "...bbb....bbb...",
    "................",
]
HERO_UP_2 = HERO_UP_1[:17] + HERO_DOWN_2[17:]

HERO_LEFT_1 = [
    "................",
    ".....hhhhhh.....",
    "....hhhhhhhh....",
    "...hhHHHHHHhh...",
    "...hHHsssssss...",
    "...hHssskssss...",
    "...hHsssssSss...",
    "...hhSssssss....",
    "..h.ssssssss....",
    ".hh..ssssss.....",
    "..h.rrrrrrrr....",
    "...rrRrrrrRrr...",
    "...srrrrrrrrss..",
    "...srrrrrrrrss..",
    "....rrrrrrrrss..",
    "....pppppppp....",
    "....pppppppp....",
    "....pppppppp....",
    "....pppppp......",
    "....pppppp......",
    "....pppppp......",
    "...bbbbbbb......",
    "...bbbbbb.......",
    "................",
]
HERO_LEFT_2 = HERO_LEFT_1[:17] + [
    "....pppppppp....",
    "...ppppppppp....",
    "...pppppppp.....",
    "..pppppppp......",
    "..ppppppp.......",
    "..bbbbbbb.......",
    "...bbbbbb.......",
    "................",
]

# ------------------------------------------------------------------- npc 16x24
NPC = [
    "................",
    "....KKKKKKKK....",
    "...KqqqqqqqqK...",
    "...KqQQQQQQqK...",
    "...KKKKKKKKKK...",
    "...KhhhhhhhhK...",
    "...Khsssssssh...",
    "...Khsskssksh...",
    "...Khsssssssh...",
    "....ssSSSSss....",
    "....KKKKKKKK....",
    "...KeeeeeeeeK...",
    "..sKeeeeeeeeKs..",
    "..sKeeeeeeeeKs..",
    "...KeeeeeeeeK...",
    "...KeeeeeeeeK...",
    "....eeeeeeee....",
    "....dddddddd....",
    "....dddddddd....",
    "....ddd..ddd....",
    "....ddd..ddd....",
    "...bbbb..bbbb...",
    "...bbb....bbb...",
    "................",
]

# ---------------------------------------------------------------- cake 32x24
CAKE = [
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "................................",
    "........wwwwwwwwwwwwwwww........",
    ".......wyyyyyyyyyyyyyyyyw.......",
    "......wyyyymmmmyyyymmmmyyw......",
    "......wyyymmmmmmyymmmmmmyw......",
    "......wyyymmmmmmyymmmmmmyw......",
    "......wyyyyyyyyyyyyyyyyyyw......",
    ".....wwwwwwwwwwwwwwwwwwwwww.....",
    ".....wttttttttttttttttttttw.....",
    ".....wttttttttttttttttttttw.....",
    ".....wttttttttttttttttttttw.....",
    "....wwwwwwwwwwwwwwwwwwwwwwww....",
    "....wTTTTTTTTTTTTTTTTTTTTTTw....",
    "....wTTTTTTTTTTTTTTTTTTTTTTw....",
    "....wTTTTTTTTTTTTTTTTTTTTTTw....",
    "...wwwwwwwwwwwwwwwwwwwwwwwwww...",
    "...wxxxxxxxxxxxxxxxxxxxxxxxxw...",
    "...wwwwwwwwwwwwwwwwwwwwwwwwww...",
    "................................",
]

FLAME_1 = [
    "...o....",
    "..ooo...",
    "..ogo...",
    ".oogoo..",
    ".oggggo.",
    ".ogGGgo.",
    "..oGGo..",
    "...oo...",
]
FLAME_2 = [
    "....o...",
    "...oo...",
    "..ogo...",
    "..oggo..",
    ".oggggo.",
    ".oGGGgo.",
    "..oGGo..",
    "...oo...",
]

# --------------------------------------------------------------- items 16x16
ITEM_CANDLE = [
    "................",
    "................",
    ".......o........",
    "......oyo.......",
    "......ygy.......",
    ".......o........",
    ".......K........",
    "......KmK.......",
    "......KwK.......",
    "......KmK.......",
    "......KwK.......",
    "......KmK.......",
    "......KwK.......",
    ".....KKKKK......",
    "................",
    "................",
]

ITEM_CAKE = [
    "................",
    "................",
    "................",
    "................",
    "....wwwwwwww....",
    "...wyyyyyyyyw...",
    "..wymmyymmyyyw..",
    "..wyyyyyyyyyyw..",
    "..wwwwwwwwwwww..",
    "..wttttttttttw..",
    "..wTTTTTTTTTTw..",
    "..wwwwwwwwwwww..",
    "...wwwwwwwwww...",
    "................",
    "................",
    "................",
]

ITEM_GIFT = [
    "................",
    "................",
    "......gggg......",
    "....gggggggg....",
    "......gggg......",
    "...qqqqggqqqq...",
    "...qqqqggqqqq...",
    "...qqqqggqqqq...",
    "...qqqqggqqqq...",
    "...qqqqggqqqq...",
    "...qqqqggqqqq...",
    "...QQQQQQQQQQ...",
    "................",
    "................",
    "................",
    "................",
]

ITEM_PANTS = [
    "................",
    "................",
    "................",
    "..KKKKKKKKKKKK..",
    "..KppppppppppK..",
    "..KppppppppppK..",
    "..KppppPPppppK..",
    "..KpppppppppppK.",
    "..KppppKKpppppK.",
    "..KppppK.KppppK.",
    "..KppppK.KppppK.",
    "..KppppK.KppppK.",
    "..KPPPPK.KPPPPK.",
    "..KKKKKK.KKKKKK.",
    "................",
    "................",
]

ITEM_HEART = [
    "................",
    "................",
    "...11....11.....",
    "..1111..1111....",
    ".111111111111...",
    ".111111111111...",
    ".111111111111...",
    "..1111111111....",
    "...11111111.....",
    "....111111......",
    ".....1111.......",
    "......11........",
    "................",
    "................",
    "................",
    "................",
]

ITEM_COIN = [
    "................",
    "................",
    ".....GGGGGG.....",
    "....GggggggG....",
    "...GggyyyyggG...",
    "...GgyyyyyygG...",
    "...GgyyyyyygG...",
    "...GgyyyyyygG...",
    "...GgyyyyyygG...",
    "...GggyyyyggG...",
    "....GggggggG....",
    ".....GGGGGG.....",
    "................",
    "................",
    "................",
    "................",
]

SLIME = [
    "................",
    "................",
    "................",
    "......vvvv......",
    "....vvzzzzvv....",
    "...vzzzzzzzzv...",
    "..vzzzzzzzzzzv..",
    "..vzzKzzzzKzzv..",
    "..vzzKzzzzKzzv..",
    "..vzzzzzzzzzzv..",
    "..vzzzzKKzzzzv..",
    "..VzzzzzzzzzzV..",
    "...VVzzzzzzVV...",
    "....VVVVVVVV....",
    "................",
    "................",
]
SLIME_2 = [
    "................",
    "................",
    "................",
    "................",
    "......vvvv......",
    "....vvzzzzvv....",
    "...vzzzzzzzzv...",
    "..vzzKzzzzKzzv..",
    "..vzzKzzzzKzzv..",
    "..vzzzzzzzzzzv..",
    ".vzzzzzKKzzzzzv.",
    ".VzzzzzzzzzzzzV.",
    "..VVzzzzzzzzVV..",
    "...VVVVVVVVVV...",
    "................",
    "................",
]

CURSOR = [
    "................",
    "..gg............",
    "..gggg..........",
    "..gggggg........",
    "..gggggggg......",
    "..gggggggggg....",
    "..gggggggggggg..",
    "..ggggggggggg...",
    "..gggggggg......",
    "..gggggggg......",
    "..gg...gggg.....",
    "..g.....gggg....",
    "........gggg....",
    ".........ggg....",
    "................",
    "................",
]

STAR = [
    "................",
    ".......ww.......",
    "......wwww......",
    "......wwww......",
    "..wwwwwwwwwwww..",
    "...wwwwwwwwww...",
    "....wwwwwwww....",
    "...wwwwwwwwww...",
    "..wwww.ww.wwww..",
    "..www......www..",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
]


# ------------------------------------------------------------------- tiles 16
def tile_grass(seed):
    rnd = random.Random(seed)
    im = Image.new("RGBA", (16, 16), PAL["z"] + (255,))
    d = ImageDraw.Draw(im)
    for _ in range(14):
        x, y = rnd.randrange(15), rnd.randrange(15)
        d.point((x, y), fill=PAL["Z"] + (255,))
        if rnd.random() < .6:
            d.point((x, min(y + 1, 15)), fill=PAL["Z"] + (255,))
    return im


def tile_path(seed):
    rnd = random.Random(seed)
    im = Image.new("RGBA", (16, 16), PAL["x"] + (255,))
    d = ImageDraw.Draw(im)
    for _ in range(16):
        x, y = rnd.randrange(16), rnd.randrange(16)
        d.point((x, y), fill=PAL["X"] + (255,))
        if rnd.random() < .35:
            d.point((min(x + 1, 15), y), fill=PAL["X"] + (255,))
    return im


def tile_water(seed):
    im = Image.new("RGBA", (16, 16), PAL["u"] + (255,))
    d = ImageDraw.Draw(im)
    for y in range(16):
        for x in range(16):
            if (x + y * 3 + seed) % 11 == 0 or (x - y + seed) % 13 == 0:
                d.point((x, y), fill=(110, 170, 255, 255))
    d.line([(2, 5), (7, 5)], fill=(190, 225, 255, 255))
    d.line([(9, 11), (14, 11)], fill=(190, 225, 255, 255))
    return im


def tile_tree():
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([7, 9, 9, 15], fill=PAL["b"] + (255,))
    d.rectangle([7, 9, 8, 15], fill=PAL["B"] + (255,))
    d.ellipse([1, 1, 15, 12], fill=PAL["V"] + (255,))
    d.ellipse([2, 0, 11, 9], fill=PAL["v"] + (255,))
    d.ellipse([6, 2, 13, 7], fill=(110, 210, 110, 255))
    return im


def tile_bush():
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse([1, 6, 15, 16], fill=PAL["V"] + (255,))
    d.ellipse([2, 5, 10, 13], fill=PAL["v"] + (255,))
    d.ellipse([7, 7, 14, 13], fill=PAL["v"] + (255,))
    d.ellipse([4, 6, 8, 10], fill=(120, 215, 120, 255))
    return im


def tile_roof_left():
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.polygon([(16, 16), (16, 4), (8, 0), (0, 16)], fill=PAL["q"] + (255,))
    for i in range(3):
        d.line([(2 + i * 5, 16 - i * 2), (16, 6 + i * 2)], fill=PAL["Q"] + (255,))
    return im


def tile_roof_right():
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.polygon([(0, 16), (0, 4), (8, 0), (16, 16)], fill=PAL["q"] + (255,))
    for i in range(3):
        d.line([(0, 6 + i * 2), (14 - i * 5, 16 - i * 2)], fill=PAL["Q"] + (255,))
    return im


def tile_roof_top():
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.polygon([(0, 16), (8, 4), (16, 16)], fill=PAL["q"] + (255,))
    d.polygon([(8, 4), (16, 16), (8, 16)], fill=PAL["Q"] + (255,))
    d.line([(0, 15), (8, 4)], fill=PAL["K"] + (255,))
    return im


def tile_roof_mid():
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([0, 3, 15, 15], fill=PAL["q"] + (255,))
    d.rectangle([0, 3, 15, 4], fill=PAL["Q"] + (255,))
    for y in range(6, 16, 4):
        d.line([(0, y), (15, y)], fill=PAL["Q"] + (255,))
        for x in range((y // 4) % 2 * 4, 16, 8):
            d.line([(x, y), (x, y + 3)], fill=PAL["Q"] + (255,))
    return im


def tile_wall():
    im = Image.new("RGBA", (16, 16), PAL["t"] + (255,))
    d = ImageDraw.Draw(im)
    d.line([(0, 0), (15, 0)], fill=PAL["T"] + (255,))
    d.line([(0, 8), (15, 8)], fill=PAL["T"] + (255,))
    d.line([(5, 1), (5, 7)], fill=PAL["T"] + (255,))
    d.line([(11, 9), (11, 15)], fill=PAL["T"] + (255,))
    return im


def tile_door():
    im = tile_wall()
    d = ImageDraw.Draw(im)
    d.rectangle([3, 2, 12, 15], fill=PAL["b"] + (255,))
    d.rectangle([4, 3, 11, 15], fill=(160, 108, 64, 255))
    d.rectangle([5, 4, 10, 8], fill=(120, 78, 46, 255))
    d.ellipse([9, 9, 10, 10], fill=PAL["g"] + (255,))
    return im


def tile_window():
    im = tile_wall()
    d = ImageDraw.Draw(im)
    d.rectangle([3, 3, 12, 11], fill=(90, 150, 220, 255))
    d.rectangle([3, 3, 12, 11], outline=PAL["B"] + (255,))
    d.line([(8, 3), (8, 11)], fill=PAL["B"] + (255,))
    d.line([(3, 7), (12, 7)], fill=PAL["B"] + (255,))
    d.point((5, 5), fill=(220, 240, 255, 255))
    return im


def tile_fence():
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([1, 4, 14, 6], fill=PAL["b"] + (255,))
    d.rectangle([1, 9, 14, 11], fill=PAL["b"] + (255,))
    for x in (2, 8, 13):
        d.rectangle([x, 2, x + 2, 14], fill=PAL["B"] + (255,))
        d.point((x, 1), fill=PAL["B"] + (255,))
    return im


def tile_sign():
    im = Image.new("RGBA", (16, 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle([7, 10, 9, 15], fill=PAL["b"] + (255,))
    d.rectangle([1, 2, 14, 10], fill=PAL["b"] + (255,))
    d.rectangle([2, 3, 13, 9], fill=(196, 148, 96, 255))
    d.line([(4, 5), (11, 5)], fill=PAL["B"] + (255,))
    d.line([(4, 7), (9, 7)], fill=PAL["B"] + (255,))
    return im


def tile_flowers():
    im = tile_grass(7)
    d = ImageDraw.Draw(im)
    for (x, y, c) in [(3, 4, "1"), (11, 3, "2"), (6, 11, "2"), (12, 12, "1")]:
        d.rectangle([x - 1, y - 1, x + 1, y + 1], fill=PAL[c] + (255,))
        d.point((x, y), fill=PAL["y"] + (255,))
        d.point((x, y + 2), fill=PAL["V"] + (255,))
    return im


def main():
    manifest = {"sprites": {}, "tiles": {}}
    sprites = {
        "hero_down_1": HERO_DOWN_1, "hero_down_2": HERO_DOWN_2,
        "hero_up_1": HERO_UP_1, "hero_up_2": HERO_UP_2,
        "hero_left_1": HERO_LEFT_1, "hero_left_2": HERO_LEFT_2,
        "npc": NPC, "cake": CAKE,
        "flame_1": FLAME_1, "flame_2": FLAME_2,
        "item_candle": ITEM_CANDLE, "item_cake": ITEM_CAKE, "item_gift": ITEM_GIFT,
        "item_pants": ITEM_PANTS, "item_heart": ITEM_HEART, "item_coin": ITEM_COIN,
        "slime": SLIME, "slime_2": SLIME_2, "cursor": CURSOR, "star": STAR,
    }
    for name, rows in sprites.items():
        im = sprite(rows)
        if name.startswith("hero_right"):
            pass
        save(im, name)
        manifest["sprites"][name] = {"w": im.width, "h": im.height}
    # right-facing hero = mirrored left
    for frame in (1, 2):
        im = sprite(HERO_LEFT_1 if frame == 1 else HERO_LEFT_2).transpose(Image.FLIP_LEFT_RIGHT)
        name = f"hero_right_{frame}"
        save(im, name)
        manifest["sprites"][name] = {"w": im.width, "h": im.height}

    tiles = {
        "grass": tile_grass(1), "grass2": tile_grass(2), "path": tile_path(3),
        "water": tile_water(4), "tree": tile_tree(), "bush": tile_bush(),
        "roof_left": tile_roof_left(), "roof_right": tile_roof_right(), "roof_top": tile_roof_top(), "roof_mid": tile_roof_mid(),
        "wall": tile_wall(), "door": tile_door(), "window": tile_window(),
        "fence": tile_fence(), "sign": tile_sign(), "flowers": tile_flowers(),
    }
    for name, im in tiles.items():
        save(im, "tile_" + name)
        manifest["tiles"][name] = {"w": im.width, "h": im.height}

    with open(os.path.join(OUT, "manifest.json"), "w") as f:
        json.dump(manifest, f, indent=1)
    print("wrote", len(manifest["sprites"]), "sprites and", len(manifest["tiles"]), "tiles")


if __name__ == "__main__":
    main()