/* MARIA QUEST — a tiny 16-bit birthday game.
   Canvas 256x224, hand-made sprites, 8x8 bitmap font, Web Audio chip sound. */
(() => {
  'use strict';

  const W = 256, H = 224, TS = 16;
  const cv = document.getElementById('game');
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  /* ------------------------------------------------------------------ assets */
  const IMG = {};
  let loaded = 0, total = 0, ready = false;
  Object.keys(ASSET_SRC).forEach((k) => {
    total++;
    const im = new Image();
    im.onload = () => { loaded++; if (loaded === total) ready = true; };
    im.onerror = () => { loaded++; if (loaded === total) ready = true; };
    im.src = ASSET_SRC[k];
    IMG[k] = im;
  });

  /* ------------------------------------------------------------------- font */
  const FONT = [];
  for (let i = 0; i < FONT_DATA.length; i += 2) FONT.push(parseInt(FONT_DATA.slice(i, i + 2), 16));
  const atlases = {};
  function atlas(color) {
    if (atlases[color]) return atlases[color];
    const c = document.createElement('canvas');
    c.width = 95 * 8; c.height = 8;
    const g = c.getContext('2d');
    g.fillStyle = color;
    for (let ch = 0; ch < 95; ch++) {
      for (let row = 0; row < 8; row++) {
        const bits = FONT[ch * 8 + row] || 0;
        for (let col = 0; col < 8; col++) {
          if (bits & (128 >> col)) g.fillRect(ch * 8 + col, row, 1, 1);
        }
      }
    }
    atlases[color] = c;
    return c;
  }
  function text(str, x, y, color = '#fff8e8', scale = 1, shadow = null) {
    str = String(str).toUpperCase();
    if (shadow) textBasic(str, x + scale, y + scale, shadow, scale);
    textBasic(str, x, y, color, scale);
  }
  function textBasic(str, x, y, color, scale) {
    const a = atlas(color);
    for (let i = 0; i < str.length; i++) {
      let code = str.charCodeAt(i) - 32;
      if (code < 0 || code > 94) code = 31;
      ctx.drawImage(a, code * 8, 0, 8, 8, x + i * 8 * scale, y, 8 * scale, 8 * scale);
    }
  }
  const tw = (s, scale = 1) => String(s).length * 8 * scale;
  function ctext(str, y, color, scale = 1, shadow = null) {
    text(str, Math.round((W - tw(str, scale)) / 2), y, color, scale, shadow);
  }
  function tri(x, y, color, dir = 'down') {
    ctx.fillStyle = color;
    if (dir === 'down') { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 6, y); ctx.lineTo(x + 3, y + 4); ctx.fill(); }
    else { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 4, y + 3); ctx.lineTo(x, y + 6); ctx.fill(); }
  }
  function wrap(str, cols) {
    const out = [];
    let line = '';
    str.split(' ').forEach((word) => {
      if (!line.length) line = word;
      else if ((line + ' ' + word).length <= cols) line += ' ' + word;
      else { out.push(line); line = word; }
    });
    if (line.length) out.push(line);
    return out;
  }

  /* ------------------------------------------------------------------ audio */
  const Snd = {
    ctx: null, master: null, on: true, musicTimer: null, musicOn: false, bar: 0,
    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.6;
      const comp = this.ctx.createDynamicsCompressor();
      this.master.connect(comp); comp.connect(this.ctx.destination);
    },
    resume() { this.init(); if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },
    tone(freq, dur = .1, type = 'square', vol = .07, when = 0, slide = 0) {
      if (!this.ctx || !this.on) return;
      const t = this.ctx.currentTime + when;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type; o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + .008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + dur + .02);
    },
    noise(dur = .18, vol = .12, when = 0) {
      if (!this.ctx || !this.on) return;
      const t = this.ctx.currentTime + when;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2200;
      const g = this.ctx.createGain(); g.gain.value = vol;
      src.connect(f); f.connect(g); g.connect(this.master); src.start(t);
    },
    blip() { this.tone(760, .045, 'square', .035); },
    confirm() { this.tone(520, .06, 'square', .05); this.tone(780, .08, 'square', .05, .06); },
    item() { [660, 880, 1320].forEach((f, i) => this.tone(f, .1, 'square', .055, i * .07)); },
    bad() { this.tone(160, .16, 'sawtooth', .05, 0, 90); },
    boom() { this.noise(.4, .16); this.tone(90, .35, 'sawtooth', .09, 0, 40); },
    fanfare() {
      const n = [523, 659, 784, 1046, 784, 1046, 1318];
      n.forEach((f, i) => this.tone(f, .16, 'square', .06, i * .12));
      this.tone(261, .9, 'triangle', .06, 0);
      this.tone(392, .9, 'triangle', .05, 0);
    },
    /* 8-bit loop: lead + bass, scheduled bar by bar */
    startMusic() {
      this.resume();
      if (!this.ctx || this.musicOn || !this.on) return;
      this.musicOn = true; this.bar = 0;
      const BPM = 138, beat = 60 / BPM;
      const lead = [
        [659, 1], [784, 1], [880, 1], [784, 1], [659, 1], [587, 1], [523, 1], [0, 1],
        [587, 1], [659, 1], [784, 1], [659, 1], [587, 1], [523, 1], [0, 2],
        [523, 1], [659, 1], [784, 1], [880, 1], [784, 1], [659, 1], [587, 1], [0, 1],
        [523, 1], [587, 1], [659, 1], [784, 1], [1047, 2], [0, 2]
      ];
      const bass = [131, 131, 165, 165, 175, 175, 196, 196, 131, 131, 165, 165, 175, 196, 131, 131];
      const play = () => {
        if (!this.musicOn || !this.ctx || !this.on) return;
        const t0 = this.ctx.currentTime + .06;
        let step = 0;
        for (const [f, len] of lead) {
          if (f) this.tone(f, len * beat * .85, 'square', .028, step * beat);
          step += len;
        }
        bass.forEach((f, i) => this.tone(f, beat * 1.7, 'triangle', .035, i * beat * 2));
        this.tone(880, .05, 'square', .012, beat * 4);
        this.tone(880, .05, 'square', .012, beat * 12);
        this.musicTimer = setTimeout(play, step * beat * 1000 - 120);
      };
      play();
    },
    stopMusic() { this.musicOn = false; clearTimeout(this.musicTimer); },
    toggle() {
      this.on = !this.on;
      if (this.master) this.master.gain.setTargetAtTime(this.on ? .6 : 0, this.ctx.currentTime, .04);
      if (this.on) this.startMusic();
      return this.on;
    }
  };

  /* ------------------------------------------------------------------ input */
  const held = { up: false, down: false, left: false, right: false };
  let queue = [];
  function btnDown(b) {
    if (b in held) { if (!held[b]) { held[b] = true; } return; }
    queue.push(b);
  }
  function btnUp(b) { if (b in held) held[b] = false; }
  function take(b) { const i = queue.indexOf(b); if (i >= 0) { queue.splice(i, 1); return true; } return false; }

  const KEYMAP = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    w: 'up', s: 'down', a: 'left', d: 'right',
    z: 'a', x: 'b', Enter: 'start', ' ': 'a', Shift: 'b'
  };
  addEventListener('keydown', (e) => {
    const b = KEYMAP[e.key] || KEYMAP[e.key.toLowerCase()];
    if (b) { e.preventDefault(); btnDown(b); konami(e.key); Snd.resume(); }
  });
  addEventListener('keyup', (e) => {
    const b = KEYMAP[e.key] || KEYMAP[e.key.toLowerCase()];
    if (b) { e.preventDefault(); btnUp(b); }
  });

  document.querySelectorAll('[data-btn]').forEach((el) => {
    const b = el.dataset.btn;
    const dn = (e) => { e.preventDefault(); Snd.resume(); btnDown(b); el.classList.add('on'); };
    const up = (e) => { e.preventDefault(); btnUp(b); el.classList.remove('on'); };
    el.addEventListener('pointerdown', dn);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointerleave', up);
    el.addEventListener('pointercancel', up);
  });

  /* touch: swipe on the TV, tap = A */
  let touchStart = null;
  cv.addEventListener('pointerdown', (e) => {
    Snd.resume();
    touchStart = { x: e.clientX, y: e.clientY, moved: false };
    if (e.pointerType === 'mouse') return;
  });
  cv.addEventListener('pointermove', (e) => {
    if (!touchStart || e.pointerType === 'mouse') return;
    const dx = e.clientX - touchStart.x, dy = e.clientY - touchStart.y;
    if (Math.hypot(dx, dy) > 14) {
      touchStart.moved = true;
      held.left = dx < -14 && Math.abs(dx) > Math.abs(dy);
      held.right = dx > 14 && Math.abs(dx) > Math.abs(dy);
      held.up = dy < -14 && Math.abs(dy) >= Math.abs(dx);
      held.down = dy > 14 && Math.abs(dy) >= Math.abs(dx);
    }
  });
  const touchEnd = (e) => {
    if (touchStart && !touchStart.moved && Math.hypot(e.clientX - touchStart.x, e.clientY - touchStart.y) < 14) {
      btnDown('a');
    }
    held.left = held.right = held.up = held.down = false;
    touchStart = null;
  };
  cv.addEventListener('pointerup', touchEnd);
  cv.addEventListener('pointercancel', () => { held.left = held.right = held.up = held.down = false; touchStart = null; });

  /* konami */
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'x', 'z'];
  let kbuf = [], secret = false;
  function konami(key) {
    const k = key.length === 1 ? key.toLowerCase() : key;
    kbuf.push(k);
    if (kbuf.length > 10) kbuf.shift();
    if (kbuf.join(',') === KONAMI.join(',')) {
      secret = true;
      document.body.classList.add('dmg');
      if (state === 'title') { Snd.confirm(); }
      kbuf = [];
    }
  }

  /* ------------------------------------------------------------------- map */
  const MAP = [
    'TTTTTTTTTTTTTTTT',
    'TGGGGGGGGGGGGGGT',
    'TGlmmmrGGGGGGGGT',
    'TGHHDHHGGGGGGGGT',
    'TGGGGGGGGGGGGGGT',
    'TGGGGGfGGGGGGGGT',
    'TGGfGGGGGGGGGGGT',
    'TGGGGGGGGGGGGGGT',
    'TGGGGGPPPGGGGGGT',
    'TGGGGGPGGGGGGGGT',
    'TGGGGGPGGGGGGGGT',
    'TGGfGGPGGGWWWGGT',
    'TGGGGGPPPPWWWGGT',
    'TTTTTTTTTTTTTTTT'
  ];
  const SOLID = new Set(['T', 'B', 'W', 'H', 'D', 'l', 'm', 'r', 'F', 'S']);
  const TILEIMG = {
    T: 'tile_tree', B: 'tile_bush', W: 'tile_water', H: 'tile_wall', D: 'tile_door',
    l: 'tile_roof_left', m: 'tile_roof_mid', r: 'tile_roof_right',
    F: 'tile_fence', S: 'tile_sign', f: 'tile_flowers',
    P: 'tile_path', G: null
  };
  const at = (c, r) => (r < 0 || r >= 14 || c < 0 || c >= 16) ? 'T' : MAP[r][c];
  function blocked(px, py) {
    const c = Math.floor(px / TS), r = Math.floor(py / TS);
    return SOLID.has(at(c, r));
  }
  function blockedBox(x, y) {
    return blocked(x, y) || blocked(x + 9, y) || blocked(x, y + 7) || blocked(x + 9, y + 7);
  }

  /* ----------------------------------------------------------------- world */
  const START = { x: 4 * TS, y: 4 * TS - 8 };
  const player = { x: START.x, y: START.y, dir: 'down', frame: 0, anim: 0, moving: false };
  const npc = { x: 10 * TS, y: 7 * TS - 8 };
  const ITEMS = [
    { id: 'candle', x: 14 * TS + 8, y: 2 * TS + 8, img: 'item_candle', name: 'CANDLE' },
    { id: 'cake', x: 2 * TS + 8, y: 11 * TS + 8, img: 'item_cake', name: 'CAKE SLICE' },
    { id: 'gift', x: 13 * TS + 8, y: 11 * TS + 8, img: 'item_gift', name: 'GIFT' },
    { id: 'pants', x: 14 * TS + 8, y: 12 * TS + 8, img: 'item_pants', name: 'BLACK BAGGY PANTS', joke: true }
  ];
  let got = { candle: false, cake: false, gift: false, pants: false };
  let state = 'title', fade = 0, flash = 0, tick = 0, shake = 0;

  /* ---------------------------------------------------------------- dialog */
  const dlg = { active: false, lines: [], i: 0, chars: 0, onDone: null, speaker: '' };
  function say(speaker, lines, onDone) {
    dlg.active = true; dlg.speaker = speaker; dlg.lines = lines; dlg.i = 0; dlg.chars = 0; dlg.onDone = onDone;
  }
  function updateDialog() {
    if (!dlg.active) return;
    const line = dlg.lines[dlg.i] || '';
    if (dlg.chars < line.length) {
      dlg.chars = Math.min(line.length, dlg.chars + 0.7);
      if (tick % 3 === 0 && dlg.chars < line.length) Snd.blip();
    }
    if (take('a') || take('b') || take('start')) {
      if (dlg.chars < line.length) { dlg.chars = line.length; Snd.blip(); }
      else if (dlg.i < dlg.lines.length - 1) { dlg.i++; dlg.chars = 0; Snd.blip(); }
      else {
        dlg.active = false; Snd.confirm();
        const cb = dlg.onDone; dlg.onDone = null;
        if (cb) cb();
      }
    }
  }
  function drawDialog() {
    if (!dlg.active) return;
    const x = 6, y = 152, w = W - 12, h = 64;
    panel(x, y, w, h);
    if (dlg.speaker) {
      const sw = tw(dlg.speaker) + 12;
      panel(x + 4, y - 14, sw, 16, '#3a2a5a');
      text(dlg.speaker, x + 10, y - 10, '#ffd479');
    }
    const line = (dlg.lines[dlg.i] || '').slice(0, Math.floor(dlg.chars));
    wrap(line, 28).slice(0, 3).forEach((l, i) => text(l, x + 10, y + 12 + i * 12, '#fff8e8'));
    if (dlg.chars >= (dlg.lines[dlg.i] || '').length && Math.floor(tick / 20) % 2 === 0) {
      tri(x + w - 18, y + h - 14, '#ffd479');
    }
  }
  function panel(x, y, w, h, inner = '#241a3a') {
    ctx.fillStyle = '#0c0716'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#fff8e8'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = inner; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(x + 4, y + 4, w - 8, 1);
  }

  /* ---------------------------------------------------------------- title */
  const menu = ['NEW GAME', 'CONTINUE', 'OPTIONS'];
  let menuIdx = 0, titleT = 0, konamiMsg = 0;
  function updateTitle() {
    titleT++;
    if (take('up')) { menuIdx = (menuIdx + 2) % 3; Snd.blip(); }
    if (take('down')) { menuIdx = (menuIdx + 1) % 3; Snd.blip(); }
    if (take('a') || take('start')) {
      Snd.confirm();
      if (menuIdx === 1) { say('SYSTEM', ['NO SAVE FILE FOUND.', 'IT IS YOUR BIRTHDAY. START OVER.'], () => {}); return; }
      if (menuIdx === 2) { say('OPTIONS', ['THERE ARE NO OPTIONS.', 'YOU ARE ALREADY PERFECT.'], () => {}); return; }
      startGame();
    }
  }
  function drawTitle() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, secret ? '#2b1b3a' : '#1b2a6b');
    g.addColorStop(.55, secret ? '#5c2a5a' : '#5c3a8a');
    g.addColorStop(1, secret ? '#2a1430' : '#b04a6a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 46; i++) {
      const x = (i * 73 + 19) % W, y = (i * 37 + 11) % 120;
      if ((Math.floor(titleT / 30) + i) % 7 !== 0) { ctx.fillStyle = '#fff8e8'; ctx.fillRect(x, y, 1, 1); }
    }
    ctx.fillStyle = '#ffd479';
    ctx.beginPath(); ctx.arc(205, 44, 17, 0, 6.3); ctx.fill();
    ctx.fillStyle = secret ? '#5c2a5a' : '#5c3a8a';
    ctx.beginPath(); ctx.arc(198, 38, 15, 0, 6.3); ctx.fill();

    ctx.fillStyle = '#241a3a';
    ctx.beginPath(); ctx.moveTo(0, 150); ctx.lineTo(48, 96); ctx.lineTo(96, 150); ctx.fill();
    ctx.beginPath(); ctx.moveTo(70, 150); ctx.lineTo(130, 88); ctx.lineTo(190, 150); ctx.fill();
    ctx.beginPath(); ctx.moveTo(160, 150); ctx.lineTo(220, 104); ctx.lineTo(280, 150); ctx.fill();
    ctx.fillStyle = '#3a2a5a'; ctx.fillRect(0, 150, W, H - 150);
    ctx.fillStyle = '#4a3668'; ctx.fillRect(0, 160, W, 2);

    const bob = Math.sin(titleT / 26) * 2;
    text('MARIA', Math.round((W - tw('MARIA', 3)) / 2), 44 + bob, '#ffd479', 3, '#7a2a4a');
    text('QUEST', Math.round((W - tw('QUEST', 3)) / 2), 76 + bob, '#fff8e8', 3, '#7a2a4a');
    ctext('THE CAKE OF DESTINY', 108, '#ffb3c8');

    menu.forEach((m, i) => {
      const y = 158 + i * 16;
      const hot = i === menuIdx;
      text(m, 72, y, hot ? '#ffd479' : '#8a80a8');
      if (i === 1) text('(EMPTY)', 72 + tw(m) + 8, y, '#5c5478');
      if (hot) tri(56, y + 1, '#ffd479', 'right');
    });

    if (Math.floor(titleT / 24) % 2 === 0) ctext('PRESS START', 208, '#fff8e8');
    if (secret) ctext('1989 MODE', 8, '#7ee0c8');

    // hero standing on the hill
    ctx.drawImage(IMG.hero_down_1, 24, 120 - bob, 16, 24);
    ctx.drawImage(IMG.slime, 210, 128, 16, 16);
  }

  /* ----------------------------------------------------------------- world */
  let promptTarget = null;
  function startGame() {
    state = 'dialog';
    fade = 1;
    say('???', ['HEY. YOU MADE IT.', 'BEFORE WE CELEBRATE...', 'THE BIRTHDAY CAKE HAS ESCAPED.'], () => {
      say('K', ['IT TOOK THE CANDLE, THE SLICE AND THE GIFT.', 'FIND THEM. THEN TALK TO ME.', 'GOOD LUCK. TRY NOT TO DIE.'], () => {
        state = 'world';
      });
    });
  }

  function updateWorld() {
    if (dlg.active) { updateDialog(); return; }
    let dx = 0, dy = 0;
    if (held.left) dx -= 1;
    if (held.right) dx += 1;
    if (held.up) dy -= 1;
    if (held.down) dy += 1;
    if (dx && dy) { dx *= 0.707; dy *= 0.707; }
    player.moving = !!(dx || dy);
    if (player.moving) {
      if (Math.abs(dx) > Math.abs(dy)) player.dir = dx < 0 ? 'left' : 'right';
      else player.dir = dy < 0 ? 'up' : 'down';
      const sp = 1.4;
      if (!blockedBox(player.x + dx * sp, player.y + 16)) player.x += dx * sp;
      if (!blockedBox(player.x, player.y + 16 + dy * sp)) player.y += dy * sp;
      player.anim += 0.18;
    } else player.anim = 0;

    promptTarget = null;
    let best = 26;
    ITEMS.forEach((it) => {
      if (got[it.id]) return;
      const d = Math.hypot(player.x + 8 - it.x, player.y + 16 - it.y);
      if (d < best) { best = d; promptTarget = it; }
    });
    const nd = Math.hypot(player.x + 8 - npc.x, player.y + 16 - npc.y);
    if (nd < 26) promptTarget = { npc: true };

    if (take('a') && promptTarget) {
      if (promptTarget.npc) talkNpc();
      else collect(promptTarget);
    }
  }

  function collect(it) {
    got[it.id] = true;
    Snd.item();
    flash = 1;
    const count = questCount();
    if (it.joke) {
      say('ITEM', ['BLACK BAGGY PANTS.', '+10 TO ERRANDS.', 'DO NOT ASK.'], () => {});
    } else if (count === 3) {
      say('ITEM', ['GOT THE ' + it.name + '.', 'THAT IS EVERYTHING.', 'K IS WAITING.'], () => {});
    } else {
      say('ITEM', ['GOT THE ' + it.name + '!', 'QUEST ITEMS: ' + count + '/3'], () => {});
    }
  }
  const questCount = () => (got.candle ? 1 : 0) + (got.cake ? 1 : 0) + (got.gift ? 1 : 0);

  function talkNpc() {
    if (questCount() < 3) {
      const hints = {
        0: 'THE CANDLE IS BY THE FAR TREES.',
        1: 'THE SLICE IS BY THE POND. OBVIOUSLY.',
        2: 'ONE LEFT. CHECK THE CORNERS.'
      };
      say('K', ['STILL ' + (3 - questCount()) + ' THING(S) MISSING.', hints[questCount()], 'MOVE.'], () => {});
    } else {
      say('K', ['YOU GOT ALL THREE.', 'SO... THE CAKE IS IN THE BACK.', 'AND IT IS ALIVE.'], () => {
        state = 'battle';
        beginBattle();
      });
    }
  }

  function drawWorld() {
    for (let r = 0; r < 14; r++) {
      for (let c = 0; c < 16; c++) {
        const ch = MAP[r][c];
        const x = c * TS, y = r * TS;
        if (ch === 'G' || ch === 'f' || ch === 'P') {
          ctx.drawImage(IMG[(c + r) % 2 ? 'tile_grass' : 'tile_grass2'], x, y, TS, TS);
        }
        const img = TILEIMG[ch];
        if (img && IMG[img]) ctx.drawImage(IMG[img], x, y, TS, TS);
        if (ch === 'W') {
          const wob = Math.sin((tick + c * 9 + r * 5) / 30) * 1;
          ctx.globalAlpha = .35; ctx.fillStyle = '#9ecbff';
          ctx.fillRect(x + 3, y + 5 + wob, 5, 1); ctx.fillRect(x + 9, y + 11 - wob, 5, 1);
          ctx.globalAlpha = 1;
        }
      }
    }
    // items
    ITEMS.forEach((it) => {
      if (got[it.id]) return;
      const bob = Math.sin((tick + it.x) / 18) * 2;
      ctx.fillStyle = 'rgba(0,0,0,.22)';
      ctx.beginPath(); ctx.ellipse(it.x, it.y + 9, 7, 3, 0, 0, 6.3); ctx.fill();
      const glint = (Math.sin((tick + it.x * 2) / 26) + 1) / 2;
      ctx.globalAlpha = .35 + glint * .65;
      ctx.drawImage(IMG.star, it.x - 2, it.y - 20 + bob * .6, 10, 10);
      ctx.globalAlpha = 1;
      ctx.drawImage(IMG[it.img], it.x - 8, it.y - 8 + bob, 16, 16);
    });
    // npc + player sorted
    const sorted = [
      { y: npc.y + 24, draw: () => ctx.drawImage(IMG.npc, npc.x - 8, npc.y, 16, 24) },
      { y: player.y + 24, draw: () => {
        const d = player.dir;
        const f = player.moving ? (Math.floor(player.anim) % 2) + 1 : 1;
        const img = IMG['hero_' + d + '_' + f] || IMG.hero_down_1;
        ctx.drawImage(img, Math.round(player.x), Math.round(player.y), 16, 24);
      } }
    ].sort((a, b) => a.y - b.y);
    sorted.forEach((s) => s.draw());

    // prompt bubble
    if (promptTarget && !dlg.active) {
      const px = promptTarget.npc ? npc.x : promptTarget.x;
      const py = (promptTarget.npc ? npc.y : promptTarget.y) - 24;
      const bob = Math.sin(tick / 12) * 1;
      ctx.fillStyle = '#fff8e8'; ctx.fillRect(px - 9, py + bob, 18, 14);
      ctx.fillStyle = '#241a3a'; ctx.fillRect(px - 7, py + 2 + bob, 14, 10);
      text('A', px - 3, py + 3 + bob, '#ffd479');
    }

    // HUD
    panel(6, 6, 92, 16);
    text('QUEST ' + questCount() + '/3', 12, 10, '#fff8e8');
    if (got.pants) { ctx.drawImage(IMG.star, 100, 5, 16, 16); }
  }

  /* ---------------------------------------------------------------- battle */
  const battle = {
    candles: 5, menu: 0, msg: '', msgLines: [], phase: 'intro', timer: 0, mic: false,
    micLevel: 0, stream: null, analyser: null, buf: null, winT: 0
  };
  const options = ['BLOW', 'MIC', 'RUN'];
  function beginBattle() {
    battle.candles = 5; battle.menu = 0; battle.phase = 'intro'; battle.timer = 0;
    battle.msgLines = ['WILD BIRTHDAY CAKE APPEARS!', 'IT HAS FIVE CANDLES.'];
    Snd.boom();
    setTimeout(() => { if (state === 'battle') { battle.phase = 'menu'; battle.msgLines = ['WHAT WILL YOU DO?']; } }, 1600);
  }
  function battleMsg(a, b) { battle.msgLines = [a].concat(b ? [b] : []); }

  async function startMic() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      Snd.resume();
      const ac = Snd.ctx;
      const src = ac.createMediaStreamSource(stream);
      const an = ac.createAnalyser();
      an.fftSize = 1024; an.smoothingTimeConstant = .5;
      src.connect(an);
      battle.stream = stream; battle.analyser = an; battle.buf = new Float32Array(an.fftSize);
      battle.mic = true;
      battleMsg('BLOW INTO THE MIC!', 'OR PRESS B TO GIVE UP.');
    } catch (e) {
      battleMsg('MIC DENIED.', 'USE THE BLOW COMMAND INSTEAD.');
      Snd.bad();
    }
  }
  function stopMic() {
    battle.mic = false;
    if (battle.stream) { battle.stream.getTracks().forEach((t) => t.stop()); battle.stream = null; }
  }
  function blowOne() {
    if (battle.candles <= 0) return;
    battle.candles--;
    shake = 5; flash = .6; Snd.boom();
    const idx = battle.candles;
    burst(160 + (idx - 2) * 16, 96, 16, '#ffd479', 1.2);
    battleMsg('PFFFT!', battle.candles > 0 ? (battle.candles + ' CANDLE(S) LEFT.') : 'ALL CANDLES OUT.');
    if (battle.candles === 0) {
      battle.phase = 'win'; battle.winT = 0;
      stopMic();
      Snd.fanfare();
      setTimeout(() => { if (state === 'battle') { state = 'finale'; finale.t = 0; } }, 1800);
    }
  }
  function updateBattle() {
    if (dlg.active) { updateDialog(); return; }
    battle.timer++;
    if (battle.phase === 'win') return;

    if (battle.mic && battle.analyser) {
      battle.analyser.getFloatTimeDomainData(battle.buf);
      let s = 0;
      for (let i = 0; i < battle.buf.length; i++) s += battle.buf[i] * battle.buf[i];
      const rms = Math.sqrt(s / battle.buf.length);
      battle.micLevel = Math.min(1, rms / .2);
      if (rms > .05 && battle.timer % 20 === 0) blowOne();
      if (take('b')) { stopMic(); battleMsg('OK, LUNGS REST.', 'CHOOSE AN ACTION.'); }
      return;
    }

    if (take('up')) { battle.menu = (battle.menu + 2) % 3; Snd.blip(); }
    if (take('down')) { battle.menu = (battle.menu + 1) % 3; Snd.blip(); }
    if (take('a')) {
      if (battle.menu === 0) { blowOne(); }
      else if (battle.menu === 1) { startMic(); }
      else { battleMsg('YOU CANNOT RUN', 'FROM YOUR BIRTHDAY.'); Snd.bad(); }
    }
    if (take('b') && battle.mic) { stopMic(); battleMsg('OK, LUNGS REST.', 'CHOOSE AN ACTION.'); }
  }
  function drawBattle() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#241436'); g.addColorStop(.6, '#4a1f3e'); g.addColorStop(1, '#7a2a3a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    // spotlights
    ctx.globalAlpha = .18; ctx.fillStyle = '#ffd479';
    ctx.beginPath(); ctx.moveTo(70, 0); ctx.lineTo(120, 150); ctx.lineTo(20, 150); ctx.fill();
    ctx.beginPath(); ctx.moveTo(190, 0); ctx.lineTo(240, 150); ctx.lineTo(140, 150); ctx.fill();
    ctx.globalAlpha = 1;
    // floor
    ctx.fillStyle = '#1b1030'; ctx.fillRect(0, 176, W, H - 176);
    ctx.fillStyle = '#2a1a44'; ctx.fillRect(0, 176, W, 3);

    // cake + candles
    const cx = 80, cy = 104, s = 3;
    ctx.drawImage(IMG.cake, cx, cy, 32 * s, 24 * s);
    for (let i = 0; i < 5; i++) {
      const x = cx + 26 + i * 16;
      const lit = i < battle.candles;
      const top = cy + 4;
      ctx.fillStyle = '#f7e7c6'; ctx.fillRect(x, top, 3, 12);
      ctx.fillStyle = '#ff8fb6'; ctx.fillRect(x, top + 3, 3, 2); ctx.fillRect(x, top + 7, 3, 2);
      ctx.fillStyle = '#3a2a1a'; ctx.fillRect(x + 1, top - 3, 1, 3);
      if (lit) {
        const f = IMG[(Math.floor(tick / 8) % 2) ? 'flame_1' : 'flame_2'];
        const wob = Math.sin((tick + i * 7) / 6) * 1.5;
        ctx.drawImage(f, x - 6 + wob, top - 22, 16, 16);
        ctx.globalAlpha = .18; ctx.fillStyle = '#ffd479';
        ctx.beginPath(); ctx.arc(x + 2, top - 14, 12, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1;
      }
    }

    // enemy plate
    panel(6, 6, 118, 30);
    text('BIRTHDAY CAKE', 12, 10, '#ff8fb6');
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i < battle.candles ? '#ffd479' : '#3a2a5a';
      ctx.fillRect(12 + i * 14, 24, 12, 6);
    }

    // message window
    if (battle.msgLines.length) {
      panel(6, 40, W - 12, 38);
      battle.msgLines.forEach((l, i) => text(l, 14, 48 + i * 14, '#fff8e8'));
    }

    // commands
    if (battle.phase === 'menu' || battle.phase === 'win') {
      panel(6, 186, W - 12, 32);
      options.forEach((o, i) => {
        const x = 18 + i * 78;
        const hot = i === battle.menu && battle.phase === 'menu';
        text(o, x, 196, hot ? '#ffd479' : '#8a80a8');
        if (hot) tri(x - 11, 197, '#ffd479', 'right');
      });
    }
    if (battle.mic) {
      ctx.fillStyle = '#241a3a'; ctx.fillRect(6, 214, W - 12, 6);
      ctx.fillStyle = '#7ee0c8'; ctx.fillRect(6, 214, (W - 12) * battle.micLevel, 6);
      text('MIC', 10, 204, '#7ee0c8');
    }
  }

  /* --------------------------------------------------------------- finale */
  const finale = { t: 0 };
  const ACH = [
    'ACHIEVEMENT: STILL ALIVE',
    'ACHIEVEMENT: CAKE DESTROYER',
    'ACHIEVEMENT: +10 TO ERRANDS'
  ];
  function updateFinale() {
    finale.t++;
    if (finale.t % 42 === 0) launchFirework();
    if (finale.t > 260 && take('start')) { resetAll(); return; }
    if (finale.t > 60 && take('a')) burst(128, 110, 24, '#ffd479', 1.3);
  }
  function drawFinale() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#12123a'); g.addColorStop(.6, '#3a1a4a'); g.addColorStop(1, '#6b2340');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 60; i++) {
      const x = (i * 71 + 13) % W, y = (i * 43 + 7) % 130;
      if ((Math.floor(finale.t / 20) + i) % 9 !== 0) { ctx.fillStyle = 'rgba(255,248,232,.75)'; ctx.fillRect(x, y, 1, 1); }
    }
    ctx.fillStyle = '#1b1030'; ctx.fillRect(0, 190, W, H - 190);

    // fireworks
    for (const f of fireworks) {
      ctx.globalAlpha = Math.max(0, f.life);
      ctx.fillStyle = f.c;
      for (const p of f.parts) {
        ctx.fillRect(Math.round(f.x + p.x), Math.round(f.y + p.y), 2, 2);
      }
      ctx.globalAlpha = 1;
    }
    // confetti
    for (const p of parts) { ctx.globalAlpha = Math.max(0, Math.min(1, p.life)); ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x), Math.round(p.y), p.w, p.h); }
    ctx.globalAlpha = 1;

    const bob = Math.sin(finale.t / 30) * 2;
    ctext('HAPPY BIRTHDAY', 42 + bob, '#fff8e8', 1, '#7a2a4a');
    ctext('MARIA', 58 + bob, '#ffd479', 4, '#7a2a4a');

    ctext('YOU MADE IT TO THE END.', 118, '#ffb3c8');
    ctext('NO FINAL BOSS. ONLY CAKE.', 132, '#8a80a8');

    if (finale.t > 90) {
      ACH.forEach((a, i) => {
        if (finale.t > 100 + i * 50) {
          const y = 152 + i * 14;
          ctx.globalAlpha = Math.min(1, (finale.t - 100 - i * 50) / 20);
          text(a, 10, y, '#7ee0c8');
          ctx.globalAlpha = 1;
        }
      });
    }
    if (finale.t > 260 && Math.floor(finale.t / 26) % 2 === 0) ctext('PRESS START TO REPLAY', 200, '#fff8e8');
  }

  /* --------------------------------------------------------------- effects */
  const parts = [], fireworks = [];
  function burst(x, y, n, color, power = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = (1 + Math.random() * 3) * power;
      parts.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.4,
        w: 1 + (Math.random() * 2 | 0), h: 2 + (Math.random() * 2 | 0),
        life: 1, decay: .012 + Math.random() * .012,
        c: Math.random() < .35 ? '#fff8e8' : (color || ['#ffd479', '#ff8fb6', '#7ee0c8', '#9d8bff'][(Math.random() * 4) | 0])
      });
    }
    if (parts.length > 400) parts.splice(0, parts.length - 400);
  }
  function launchFirework() {
    if (fireworks.length > 6) return;
    const x = 40 + Math.random() * 176, y = 30 + Math.random() * 60;
    const c = ['#ffd479', '#ff8fb6', '#7ee0c8', '#9d8bff'][(Math.random() * 4) | 0];
    const ps = [];
    for (let i = 0; i < 22; i++) {
      const a = Math.random() * 6.283, v = 1 + Math.random() * 2.2;
      ps.push({ x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v });
    }
    fireworks.push({ x, y, c, parts: ps, life: 1 });
    Snd.tone(880 + Math.random() * 300, .18, 'sine', .03);
    Snd.noise(.22, .05);
  }
  function stepEffects() {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.vy += .08; p.x += p.vx; p.y += p.vy; p.life -= p.decay;
      if (p.life <= 0) parts.splice(i, 1);
    }
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const f = fireworks[i];
      f.life -= .012;
      f.parts.forEach((p) => { p.vy += .04; p.x += p.vx; p.y += p.vy; p.vx *= .98; p.vy *= .98; });
      if (f.life <= 0) fireworks.splice(i, 1);
    }
  }

  /* ---------------------------------------------------------------- states */
  function update() {
    tick++;
    if (flash > 0) flash -= .06;
    if (shake > 0) shake -= .6;
    stepEffects();

    if (state === 'title') {
      if (dlg.active) { updateDialog(); return; }
      updateTitle();
    } else if (state === 'world') updateWorld();
    else if (state === 'dialog') { updateDialog(); if (!dlg.active) state = 'world'; }
    else if (state === 'battle') updateBattle();
    else if (state === 'finale') updateFinale();

  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#0b0a10'; ctx.fillRect(0, 0, W, H);
    if (shake > 0) ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);

    if (!ready) {
      ctx.fillStyle = '#0b0a10'; ctx.fillRect(0, 0, W, H);
      ctext('LOADING', 104, '#7ee0c8');
      return;
    }
    if (state === 'title') drawTitle();
    else if (state === 'world' || state === 'dialog') drawWorld();
    else if (state === 'battle') drawBattle();
    else if (state === 'finale') drawFinale();

    if (flash > 0) { ctx.globalAlpha = Math.min(.6, flash); ctx.fillStyle = '#fff8e8'; ctx.fillRect(-8, -8, W + 16, H + 16); ctx.globalAlpha = 1; }
    if (dlg.active) drawDialog();
  }

  function resetAll() {
    got = { candle: false, cake: false, gift: false, pants: false };
    player.x = START.x; player.y = START.y; player.dir = 'down';
    battle.candles = 5; stopMic();
    parts.length = 0; fireworks.length = 0;
    state = 'title'; menuIdx = 0; titleT = 0;
    Snd.startMusic();
  }

  /* ------------------------------------------------------------------ loop */
  let last = performance.now(), acc = 0;
  function frame(t) {
    acc += Math.min(64, t - last); last = t;
    while (acc >= 16.6) { update(); acc -= 16.6;  }
    draw();
    queue.length = 0;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* sound toggle */
  const sBtn = document.getElementById('soundBtn');
  sBtn.addEventListener('click', () => {
    Snd.resume();
    const on = Snd.toggle();
    sBtn.textContent = 'SOUND: ' + (on ? 'ON' : 'OFF');
    sBtn.setAttribute('aria-pressed', String(on));
  });

  // dev hook (only with #dev in the URL) — used for automated QA
  if (location.hash === '#dev') {
    window.__mq = {
      player, npc, battle, finale, ITEMS, dlg,
      get state() { return state; },
      set state(v) { state = v; },
      get got() { return got; },
      collect, talkNpc, beginBattle, startGame, resetAll, say
    };
  }

  // first gesture starts the music
  const kick = () => { Snd.resume(); Snd.startMusic(); window.removeEventListener('pointerdown', kick); window.removeEventListener('keydown', kick); };
  window.addEventListener('pointerdown', kick, { once: true });
  window.addEventListener('keydown', kick, { once: true });
})();