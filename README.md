# MARIA QUEST

A tiny 16-bit birthday game. One self-contained `index.html` — no CDN, no
external requests, no build tooling required to run.

## Play

Open `index.html`, or the hosted copy.

- Arrows / WASD: move
- Z / Space: confirm (A)
- X: back (B)
- Enter: start
- L: switch language (Malay default / English); the choice is remembered
- Touch: swipe the screen to move, tap to confirm; or use the on-screen pad
- Secret: the Konami code on the title screen

## Structure

- `src/shell.html` — page shell: CRT, console, cartridge, controller
- `src/style.css` — hardware styling and responsive layout
- `src/game.js` — 256×224 canvas engine, scenes, dialog, battle, audio
- `tools/make_tiles.py` — hand-drawn ground, pond and house tiles → `assets/*.png`
- `tools/import_dawnlike.py` — crops the DawnLike tiles/sprites this game uses
- `tools/make_portrait.py` — photo → cleaned 48×48 pixel portrait
- `tools/make_og.py` — social preview card
- `tools/sheetmap.py` — prints a hue/ink map of a sprite sheet (tile picking)
- `build.py` — inlines CSS, JS, sprites and an 8×8 public-domain font into `index.html`

## Build

```bash
python3 tools/make_tiles.py
python3 tools/import_dawnlike.py
python3 tools/make_portrait.py
python3 tools/make_og.py
python3 build.py
```

## Credits / licences

- Sprites and tiles: [DawnLike 16×16 Universal Rogue-like tileset v1.81](https://opengameart.org/content/dawnlike-16x16-universal-rogue-like-tileset-v181)
  by DragonDePlatino & DawnBringer — **CC-BY 4.0** (trees, props, characters, items, effects).
- Font: [font8x8_basic](https://github.com/dhepper/font8x8) by Daniel Hepper — public domain.
  Note: its rows are **LSB-first** (bit 0 = leftmost pixel).
- Ground, pond and house tiles drawn for this game (`tools/make_tiles.py`) in the DawnBringer-16 palette.
- No Nintendo trademarks or logos are used; the console, TV and pad are original lookalike CSS.