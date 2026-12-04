/* MARIA QUEST — a tiny 16-bit birthday game.
   Canvas 256x224. Terrain + house tiles hand-drawn in the DawnBringer-16
   palette; trees, props, characters, items and effects from DawnLike
   (DragonDePlatino & DawnBringer, CC-BY 4.0). */
(() => {
  'use strict';

  const W = 256, H = 224, TS = 16;
  const cv = document.getElementById('game');
  const ctx = cv.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  /* --------------------------------------------------------------- language */
  // BM is the default; the choice persists in localStorage.
  let lang = 'bm';
  try {
    const saved = localStorage.getItem('mq-lang');
    if (saved === 'en' || saved === 'bm') lang = saved;
  } catch (e) {}
  const L = (en, bm) => (lang === 'bm' ? bm : en);

  /* ---------------------------------------------------------------- assets */
  const IMG = {};
  let loaded = 0, total = 0, ready = false;
  Object.keys(ASSET_SRC).forEach((k) => {
    total++;
    const im = new Image();
    im.onload = im.onerror = () => { if (++loaded === total) ready = true; };
    im.src = ASSET_SRC[k];
    IMG[k] = im;
  });

  /* ------------------------------------------------------------------ font */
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
          // font8x8 rows are LSB-first: bit 0 is the leftmost pixel
          if (bits & (1 << col)) g.fillRect(ch * 8 + col, row, 1, 1);
        }
      }
    }
    atlases[color] = c;
    return c;
  }
  function textBasic(str, x, y, color, scale) {
    const a = atlas(color);
    for (let i = 0; i < str.length; i++) {
      let code = str.charCodeAt(i) - 32;
      if (code < 0 || code > 94) code = 31;
      ctx.drawImage(a, code * 8, 0, 8, 8, x + i * 8 * scale, y, 8 * scale, 8 * scale);
    }
  }
  function text(str, x, y, color = '#deeed6', scale = 1, shadow = null) {
    str = String(str).toUpperCase();
    if (shadow) textBasic(str, x + scale, y + scale, shadow, scale);
    textBasic(str, x, y, color, scale);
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
  // Round face button matching the on-screen pad (A = red, B = amber, X = blue, Y = green)
  const BTN_COL = {
    a: ['#ff8f8f', '#c23a3a'], b: ['#ffe08a', '#d9a02f'],
    x: ['#7ea6ff', '#3d68d8'], y: ['#8fe08a', '#3f9e4a']
  };
  function btnIcon(cx, cy, letter = 'A') {
    const c = BTN_COL[letter.toLowerCase()] || BTN_COL.a;
    ctx.fillStyle = '#140c1c';
    ctx.beginPath(); ctx.arc(cx, cy, 7.5, 0, 6.3); ctx.fill();
    ctx.fillStyle = c[1];
    ctx.beginPath(); ctx.arc(cx, cy, 6.2, 0, 6.3); ctx.fill();
    ctx.fillStyle = c[0];
    ctx.beginPath(); ctx.arc(cx, cy - .8, 4.6, 0, 6.3); ctx.fill();
    text(letter, Math.round(cx - 4), Math.round(cy - 4), letter.toLowerCase() === 'b' ? '#4a3408' : '#fff8ee');
  }
  // "PRESS Ⓐ" tag: dark dialog-style box with the physical button drawn in its pad colour
  function promptTag(x, y, label = 'PRESS', letter = 'A') {
    const w = tw(label) + 29, h = 18;
    x = Math.max(2, Math.min(W - w - 2, Math.round(x)));
    y = Math.max(2, Math.min(H - h - 2, Math.round(y)));
    panel(x, y, w, h);
    text(label, x + 6, y + 5, '#deeed6');
    btnIcon(x + 6 + tw(label) + 10, y + 9, letter);
    return { x, y, w, h };
  }
  function wrap(str, cols) {
    const out = []; let line = '';
    str.split(' ').forEach((w) => {
      if (!line.length) line = w;
      else if ((line + ' ' + w).length <= cols) line += ' ' + w;
      else { out.push(line); line = w; }
    });
    if (line.length) out.push(line);
    return out;
  }
  function panel(x, y, w, h, inner = '#30346d') {
    ctx.fillStyle = '#140c1c'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#deeed6'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = inner; ctx.fillRect(x + 2, y + 2, w - 4, h - 4);
    ctx.fillStyle = 'rgba(222,238,214,.10)'; ctx.fillRect(x + 4, y + 4, w - 8, 1);
  }
  function portrait(x, y) {
    const p = IMG.dl_portrait; if (!p) return;
    ctx.fillStyle = '#140c1c'; ctx.fillRect(x - 3, y - 3, 54, 54);
    ctx.fillStyle = '#d2aa99'; ctx.fillRect(x - 2, y - 2, 52, 52);
    ctx.fillStyle = '#442434'; ctx.fillRect(x, y, 48, 48);
    ctx.drawImage(p, x, y, 48, 48);
  }

  /* ----------------------------------------------------------------- audio */
  const Snd = {
    ctx: null, master: null, on: true, musicTimer: null, musicOn: false,
    init() {
      if (this.ctx) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain(); this.master.gain.value = .6;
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
      g.gain.setValueAtTime(.0001, t);
      g.gain.linearRampToValueAtTime(vol, t + .008);
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + .02);
    },
    noise(dur = .18, vol = .12, when = 0) {
      if (!this.ctx || !this.on) return;
      const t = this.ctx.currentTime + when;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource(); src.buffer = buf;
      const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400;
      const g = this.ctx.createGain(); g.gain.value = vol;
      src.connect(f); f.connect(g); g.connect(this.master); src.start(t);
    },
    blip() { this.tone(760, .045, 'square', .03); },
    confirm() { this.tone(523, .06, 'square', .05); this.tone(784, .09, 'square', .05, .06); },
    item() { [659, 880, 1318].forEach((f, i) => this.tone(f, .1, 'square', .055, i * .07)); },
    bad() { this.tone(160, .16, 'sawtooth', .05, 0, 90); },
    boom() { this.noise(.4, .16); this.tone(90, .35, 'sawtooth', .09, 0, 40); },
    fanfare() {
      [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => this.tone(f, .16, 'square', .06, i * .12));
      this.tone(261, .9, 'triangle', .06); this.tone(392, .9, 'triangle', .05);
    },
    startMusic() {
      this.resume();
      if (!this.ctx || this.musicOn || !this.on) return;
      this.musicOn = true;
      const beat = 60 / 140;
      const lead = [
        [659, 1], [784, 1], [880, 1], [784, 1], [659, 1], [587, 1], [523, 1], [0, 1],
        [587, 1], [659, 1], [784, 1], [659, 1], [587, 1], [523, 1], [0, 2],
        [523, 1], [659, 1], [784, 1], [880, 1], [784, 1], [659, 1], [587, 1], [0, 1],
        [523, 1], [587, 1], [659, 1], [784, 1], [1047, 2], [0, 2]
      ];
      const bass = [131, 131, 165, 165, 175, 175, 196, 196, 131, 131, 165, 165, 175, 196, 131, 131];
      const play = () => {
        if (!this.musicOn || !this.ctx || !this.on) return;
        let step = 0;
        for (const [f, len] of lead) { if (f) this.tone(f, len * beat * .85, 'square', .026, step * beat); step += len; }
        bass.forEach((f, i) => this.tone(f, beat * 1.7, 'triangle', .032, i * beat * 2));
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

  /* ----------------------------------------------------------------- input */
  const held = { up: false, down: false, left: false, right: false };
  let queue = [];
  function btnDown(b) { if (b in held) { held[b] = true; return; } queue.push(b); }
  function btnUp(b) { if (b in held) held[b] = false; }
  function take(b) { const i = queue.indexOf(b); if (i >= 0) { queue.splice(i, 1); return true; } return false; }

  const KEYMAP = {
    ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
    w: 'up', s: 'down', a: 'left', d: 'right',
    z: 'a', x: 'b', Enter: 'start', ' ': 'a', Shift: 'b'
  };
  addEventListener('keydown', (e) => {
    if (e.key === 'l' || e.key === 'L') { toggleLang(); return; }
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
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => el.addEventListener(ev, up));
  });
  let touchStart = null;
  cv.addEventListener('pointerdown', (e) => {
    Snd.resume();
    if (e.pointerType !== 'mouse') touchStart = { x: e.clientX, y: e.clientY, moved: false };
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
  cv.addEventListener('pointerup', (e) => {
    if (touchStart && !touchStart.moved) btnDown('a');
    held.left = held.right = held.up = held.down = false; touchStart = null;
  });
  cv.addEventListener('pointercancel', () => { held.left = held.right = held.up = held.down = false; touchStart = null; });

  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'x', 'z'];
  let kbuf = [], secret = false;
  function konami(key) {
    kbuf.push(key.length === 1 ? key.toLowerCase() : key);
    if (kbuf.length > 10) kbuf.shift();
    if (kbuf.join(',') === KONAMI.join(',')) {
      secret = true; kbuf = [];
      document.body.classList.add('dmg');
      Snd.fanfare();
    }
  }

  /* ------------------------------------------------------------------- map */
  const MAP = [
    '................',
    '................',
    '..123...........',
    '..456...........',
    '..p........,....',
    '..p.....,.......',
    '..p...f.........',
    '..ppppppp.......',
    '........pWWWW,f.',
    '....,...pWWWW...',
    '......f..WWWW,..',
    '.....f..........',
    '.........,......',
    '................'
  ];
  const TREES = [[1, 1], [5, 1], [9, 1], [13, 1], [0, 5], [15, 5], [0, 10], [3, 13], [7, 13], [11, 13], [14, 13]];
  const SOLID_CHARS = new Set(['1', '2', '3', '4', '5', '6', 'W', 'F', 'S']);
  const GROUND = { p: null, '1': 'h_roof_l', '2': 'h_roof_m', '3': 'h_roof_r', '4': 'h_wall', '5': 'h_door', '6': 'h_window', F: 't_fence', S: 't_sign' };
  const at = (c, r) => (r < 0 || r >= 14 || c < 0 || c >= 16) ? '.' : MAP[r][c];
  const treeSolid = new Set();
  TREES.forEach(([c, r]) => { treeSolid.add((c - 1) + ',' + r); treeSolid.add(c + ',' + r); treeSolid.add((c + 1) + ',' + r); });
  function solid(c, r) {
    if (c < 0 || c >= 16 || r < 0 || r >= 14) return true;
    if (treeSolid.has(c + ',' + r)) return true;
    return SOLID_CHARS.has(MAP[r][c]);
  }
  function blockedBox(x, y) {
    return solid(Math.floor(x / TS), Math.floor(y / TS)) ||
      solid(Math.floor((x + 9) / TS), Math.floor(y / TS)) ||
      solid(Math.floor(x / TS), Math.floor((y + 5) / TS)) ||
      solid(Math.floor((x + 9) / TS), Math.floor((y + 5) / TS));
  }

  /* ----------------------------------------------------------------- world */
  const START = { x: 3 * TS, y: 4 * TS };
  const player = { x: START.x, y: START.y, dir: 'down', frame: 1, anim: 0, moving: false };
  const npc = { x: 6 * TS, y: 9 * TS };
  const slime = { x: 12 * TS, y: 6 * TS };
  const ITEMS = [
    { id: 'candle', x: 13 * TS + 8, y: 3 * TS + 8, img: 'dl_candle', name: { en: 'CANDLE', bm: 'LILIN' } },
    { id: 'cake', x: 2 * TS + 8, y: 10 * TS + 8, img: 'dl_cake_slice', name: { en: 'CAKE SLICE', bm: 'SEPOTONG KEK' } },
    { id: 'gift', x: 9 * TS + 8, y: 11 * TS + 8, img: 'dl_gift', name: { en: 'GIFT', bm: 'HADIAH' } },
    { id: 'pants', x: 14 * TS + 8, y: 12 * TS + 8, img: 'dl_pants', name: { en: 'SELUAR KUNIN', bm: 'SELUAR KUNING' }, joke: true }
  ];
  let got = { candle: false, cake: false, gift: false, pants: false };
  let state = 'title', tick = 0, flash = 0, shake = 0;
  const questCount = () => (got.candle ? 1 : 0) + (got.cake ? 1 : 0) + (got.gift ? 1 : 0);

  /* ---------------------------------------------------------------- dialog */
  const dlg = { active: false, lines: [], i: 0, chars: 0, onDone: null, speaker: '' };
  function say(speaker, lines, onDone) {
    dlg.active = true; dlg.speaker = speaker; dlg.lines = lines; dlg.i = 0; dlg.chars = 0; dlg.onDone = onDone;
  }
  function updateDialog() {
    if (!dlg.active) return;
    const line = dlg.lines[dlg.i] || '';
    if (dlg.chars < line.length) {
      dlg.chars = Math.min(line.length, dlg.chars + .8);
      if (tick % 3 === 0) Snd.blip();
    }
    if (take('a') || take('b') || take('start')) {
      if (dlg.chars < line.length) { dlg.chars = line.length; Snd.blip(); }
      else if (dlg.i < dlg.lines.length - 1) { dlg.i++; dlg.chars = 0; Snd.blip(); }
      else {
        dlg.active = false; Snd.confirm();
        const cb = dlg.onDone; dlg.onDone = null; if (cb) cb();
      }
    }
  }
  function drawDialog() {
    if (!dlg.active) return;
    const x = 6, y = 152, w = W - 12, h = 64;
    panel(x, y, w, h);
    if (dlg.speaker) {
      const sw = tw(dlg.speaker) + 14;
      panel(x + 4, y - 15, sw, 16, '#442434');
      text(dlg.speaker, x + 11, y - 11, '#d2aa99');
    }
    const shown = (dlg.lines[dlg.i] || '').slice(0, Math.floor(dlg.chars));
    wrap(shown, 28).slice(0, 3).forEach((l, i) => text(l, x + 10, y + 12 + i * 12));
    if (dlg.chars >= (dlg.lines[dlg.i] || '').length && Math.floor(tick / 20) % 2 === 0) {
      promptTag(x + w - (tw(L('PRESS', 'TEKAN')) + 29) - 6, y - 22, L('PRESS', 'TEKAN'));
    }
  }

  /* ----------------------------------------------------------------- title */
  const MENU = {
    en: ['NEW GAME', 'CONTINUE', 'OPTIONS', 'CREDITS'],
    bm: ['MULA PERMAINAN', 'SAMBUNG', 'PILIHAN', 'KREDIT']
  };
  let menuIdx = 0, titleT = 0;
  function updateTitle() {
    titleT++;
    const items = MENU[lang];
    if (take('up')) { menuIdx = (menuIdx + items.length - 1) % items.length; Snd.blip(); }
    if (take('down')) { menuIdx = (menuIdx + 1) % items.length; Snd.blip(); }
    if (take('a') || take('start')) {
      Snd.confirm();
      if (menuIdx === 1) return say(L('SYSTEM', 'SISTEM'), [L('NO SAVE FILE FOUND.', 'TIADA FAIL SIMPANAN.'), L('IT IS YOUR BIRTHDAY.', 'INI HARI JADI AWAK.'), L('START A NEW GAME.', 'MULA PERMAINAN BARU.')]);
      if (menuIdx === 2) return say(L('OPTIONS', 'PILIHAN'), [L('THERE ARE NO OPTIONS.', 'TIADA PILIHAN.'), L('YOU ARE ALREADY PERFECT.', 'AWAK SUDAH SEMPURNA.')]);
      if (menuIdx === 3) {
        return say(L('CREDITS', 'KREDIT'), [L('ART: DAWNLIKE 16X16 BY', 'SENI: DAWNLIKE 16X16 OLEH'), 'DRAGONDEPLATINO & DAWNBRINGER', '(CC-BY 4.0)'], () => {
          say(L('CREDITS', 'KREDIT'), [L('TERRAIN + HOUSE TILES', 'JUBIN TANAH + RUMAH'), L('DRAWN FOR THIS GAME.', 'DILUKIS UNTUK PERMAINAN INI.'), L('CODE, SOUND, CAKE: K.', 'KOD, BUNYI, KEK: K.')]);
        });
      }
      startGame();
    }
  }
  function drawTitle() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    if (secret) { g.addColorStop(0, '#140c1c'); g.addColorStop(.6, '#30346d'); g.addColorStop(1, '#442434'); }
    else { g.addColorStop(0, '#30346d'); g.addColorStop(.55, '#5d3a5e'); g.addColorStop(1, '#a04a7c'); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    for (let i = 0; i < 44; i++) {
      const x = (i * 73 + 19) % W, y = (i * 37 + 11) % 110;
      if ((Math.floor(titleT / 30) + i) % 7 !== 0) { ctx.fillStyle = '#deeed6'; ctx.fillRect(x, y, 1, 1); }
    }
    ctx.fillStyle = '#dad45e';
    ctx.beginPath(); ctx.arc(214, 34, 14, 0, 6.3); ctx.fill();
    ctx.fillStyle = secret ? '#30346d' : '#5d3a5e';
    ctx.beginPath(); ctx.arc(208, 29, 13, 0, 6.3); ctx.fill();

    ctx.fillStyle = '#265c42';
    ctx.beginPath(); ctx.moveTo(-10, 150); ctx.lineTo(46, 104); ctx.lineTo(102, 150); ctx.fill();
    ctx.beginPath(); ctx.moveTo(60, 150); ctx.lineTo(128, 92); ctx.lineTo(196, 150); ctx.fill();
    ctx.beginPath(); ctx.moveTo(150, 150); ctx.lineTo(214, 108); ctx.lineTo(280, 150); ctx.fill();
    ctx.fillStyle = '#3e8948'; ctx.fillRect(0, 148, W, H - 148);
    ctx.fillStyle = '#63c74d'; ctx.fillRect(0, 148, W, 2);

    portrait(104, 12);
    const bob = Math.sin(titleT / 26) * 1.5;
    ctext('MARIA', 68 + bob, '#dad45e', 3, '#442434');
    ctext('QUEST', 94 + bob, '#deeed6', 3, '#442434');
    ctext(L('THE CAKE OF DESTINY', 'KEK TAKDIR'), 122, '#d2aa99');

    MENU[lang].forEach((m, i) => {
      const y = 140 + i * 14;
      const hot = i === menuIdx;
      text(m, 88, y, hot ? '#dad45e' : '#94b3c9');
      if (i === 1) text(L('(EMPTY)', '(KOSONG)'), 88 + tw(m) + 8, y, '#566c86');
      if (hot) btnIcon(79, y + 4, 'A');
    });
    if (Math.floor(titleT / 24) % 2 === 0) ctext(L('PRESS START', 'TEKAN START'), 202, '#deeed6');
    if (secret) text(L('1989 MODE', 'MOD 1989'), 4, 4, '#63c74d');

    const hf = IMG['dl_hero_down_' + (Math.floor(titleT / 24) % 2 + 1)];
    if (hf) ctx.drawImage(hf, 30, 132);
    if (IMG.dl_slime_a) ctx.drawImage(Math.floor(titleT / 20) % 2 ? IMG.dl_slime_b : IMG.dl_slime_a, 206, 134);
  }

  function startGame() {
    state = 'dialog';
    say('???', [L('GOOD. YOU MADE IT.', 'SYUKUR. AWAK SAMPAI.'), L('BEFORE WE SING...', 'SEBELUM KITA MENYANYI...'), L('THE BIRTHDAY CAKE HAS ABSCONDED.', 'KEK HARI JADI TELAH MELARIKAN DIRI.')], () => {
      say('K', [L('IT TOOK THE CANDLE, THE SLICE', 'IA BAWA LILIN, SEPOTONG KEK'), L('AND THE GIFT. POSSIBLY YOUR DIGNITY.', 'DAN HADIAH. MUNGKIN JUGA MARUAH.'), L('FIND THEM, THEN TALK TO ME.', 'CARIKAN SEMUA, LEPAS ITU JUMPA SAYA.')], () => { state = 'world'; });
    });
  }

  /* ----------------------------------------------------------------- world */
  let promptTarget = null;
  function updateWorld() {
    if (dlg.active) return updateDialog();
    let dx = 0, dy = 0;
    if (held.left) dx -= 1;
    if (held.right) dx += 1;
    if (held.up) dy -= 1;
    if (held.down) dy += 1;
    if (dx && dy) { dx *= .707; dy *= .707; }
    player.moving = !!(dx || dy);
    if (player.moving) {
      if (Math.abs(dx) > Math.abs(dy)) player.dir = dx < 0 ? 'left' : 'right';
      else player.dir = dy < 0 ? 'up' : 'down';
      const sp = 1.45;
      if (!blockedBox(player.x + dx * sp + 3, player.y + 10)) player.x += dx * sp;
      if (!blockedBox(player.x + 3, player.y + 10 + dy * sp)) player.y += dy * sp;
      player.anim += .2;
      player.frame = Math.floor(player.anim) % 2 + 1;
    } else { player.frame = 1; player.anim = 0; }

    promptTarget = null;
    let best = 24;
    // house contact shadow (drawn after the ground so it is not overpainted)
    ctx.globalAlpha = .22; ctx.fillStyle = '#140c1c';
    for (let c = 0; c < 16; c++) {
      if ('456'.includes(MAP[3][c])) ctx.fillRect(c * TS, 4 * TS, TS, 3);
    }
    ctx.globalAlpha = 1;

    ITEMS.forEach((it) => {
      if (got[it.id]) return;
      const d = Math.hypot(player.x + 8 - it.x, player.y + 12 - it.y);
      if (d < best) { best = d; promptTarget = it; }
    });
    if (Math.hypot(player.x + 8 - (npc.x + 8), player.y + 12 - (npc.y + 8)) < 24) promptTarget = { npc: true };

    if (take('a') && promptTarget) {
      if (promptTarget.npc) talkNpc(); else collect(promptTarget);
    }
  }
  function collect(it) {
    got[it.id] = true; Snd.item(); flash = .8;
    burst(it.x, it.y, 18);
    const n = questCount();
    const nm = it.name[lang];
    const QUIP = {
      candle: L('IT IS STILL WARM.', 'IA MASIH HANGAT.'),
      cake: L('PLEASE DO NOT EAT IT YET.', 'SILA JANGAN MAKAN DULU.'),
      gift: L('DO NOT SHAKE THE BOX.', 'JANGAN GONCANG KOTAK ITU.')
    };
    if (it.joke) say(L('ITEM', 'BARANG'), [L('SELUAR KUNIN.', 'SELUAR KUNING.'), L('+10 TO ERRANDS.', '+10 UNTUK URUSAN.'), L('YOU KNOW EXACTLY WHAT THIS IS.', 'AWAK TAHU INI APA.')]);
    else if (n === 3) say(L('ITEM', 'BARANG'), [L('GOT THE ' + nm + '.', 'DAPAT ' + nm + '.'), L('THAT IS ALL THREE.', 'ITULAH KETIGA-TIGANYA.'), L('K IS WAITING. HE HAS BEEN WAITING.', 'K SEDANG MENUNGGU. LAMA SUDAH.')]);
    else say(L('ITEM', 'BARANG'), [L('GOT THE ' + nm + '!', 'DAPAT ' + nm + '!'), L('QUEST ITEMS: ' + n + '/3', 'BARANG MISI: ' + n + '/3'), QUIP[it.id]]);
  }
  function talkNpc() {
    if (questCount() < 3) {
      const HINTS = {
        candle: L('THE CANDLE IS NORTH-EAST.', 'LILIN DI TIMUR LAUT.'),
        cake: L('THE SLICE IS WEST, BY THE POND.', 'KEK DI BARAT, DEKAT KOLAM.'),
        gift: L('THE GIFT IS SOUTH OF THE POND.', 'HADIAH DI SELATAN KOLAM.')
      };
      const missing = ITEMS.find((it) => !it.joke && !got[it.id]);
      say('K', [L((3 - questCount()) + ' THING(S) STILL MISSING.', 'MASIH KURANG ' + (3 - questCount()) + ' BARANG.'), HINTS[missing.id], L('MOVE.', 'GERAK.')]);
    } else {
      say('K', [L('YOU GOT ALL THREE.', 'AWAK DAPAT SEMUA.'), L('THE CAKE IS IN THE BACK.', 'KEK ITU DI BELAKANG.'), L('AND IT IS ALIVE.', 'DAN IA MASIH HIDUP.')], () => { state = 'battle'; beginBattle(); });
    }
  }

  function pondTile(c, r) {
    const n = at(c, r - 1) === 'W', s = at(c, r + 1) === 'W', w = at(c - 1, r) === 'W', e = at(c + 1, r) === 'W';
    if (!n && !w) return 't_pond_nw';
    if (!n && !e) return 't_pond_ne';
    if (!s && !w) return 't_pond_sw';
    if (!s && !e) return 't_pond_se';
    if (!n) return 't_pond_n';
    if (!s) return 't_pond_s';
    if (!w) return 't_pond_w';
    if (!e) return 't_pond_e';
    return 't_pond_c';
  }
  function drawWorld() {
    for (let r = 0; r < 14; r++) {
      for (let c = 0; c < 16; c++) {
        const ch = MAP[r][c], x = c * TS, y = r * TS;
        ctx.drawImage(IMG[((c * 7 + r * 13) % 3 === 0) ? 't_grass2' : 't_grass'], x, y);
        if (ch === 'W') {
          ctx.drawImage(IMG[pondTile(c, r)], x, y);
          if ((c * 5 + r * 3) % 7 === 0 && IMG.dl_tuft) ctx.drawImage(IMG.dl_tuft, x, y);
          continue;
        }
        const g = GROUND[ch];
        if (ch === 'p') ctx.drawImage(IMG[((c * 3 + r * 5) % 4 === 0) ? 't_path2' : 't_path'], x, y);
        else if (g && IMG[g]) ctx.drawImage(IMG[g], x, y);
        if (ch === ',' && IMG.dl_tuft) ctx.drawImage(IMG.dl_tuft, x, y);
        if (ch === 'f' && IMG.dl_flower) ctx.drawImage(IMG.dl_flower, x, y);
      }
    }

    // house contact shadow (drawn after the ground so it is not overpainted)
    ctx.globalAlpha = .22; ctx.fillStyle = '#140c1c';
    for (let c = 0; c < 16; c++) {
      if ('456'.includes(MAP[3][c])) ctx.fillRect(c * TS, 4 * TS, TS, 3);
    }
    ctx.globalAlpha = 1;

    ITEMS.forEach((it) => {
      if (got[it.id]) return;
      const bob = Math.sin((tick + it.x) / 18) * 1.5;
      ctx.globalAlpha = .32; ctx.fillStyle = '#140c1c';
      ctx.beginPath(); ctx.ellipse(it.x, it.y + 7, 7, 3, 0, 0, 6.3); ctx.fill();
      ctx.globalAlpha = 1;
      // pulsing gold ring so quest items read as pickups, not decoration
      const pulse = (Math.sin((tick + it.x) / 16) + 1) / 2;
      ctx.globalAlpha = .35 + pulse * .45;
      ctx.strokeStyle = it.joke ? '#6dc2ca' : '#dad45e';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.ellipse(it.x + .5, it.y + 7.5, 8 + pulse, 3.5 + pulse * .5, 0, 0, 6.3); ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.drawImage(IMG[it.img], Math.round(it.x - 8), Math.round(it.y - 8 + bob));
      // bobbing chevron above the item
      const cy2 = Math.round(it.y - 15 + Math.sin(tick / 12) * 2);
      ctx.fillStyle = it.joke ? '#6dc2ca' : '#dad45e';
      ctx.fillRect(Math.round(it.x) - 2, cy2, 5, 1);
      ctx.fillRect(Math.round(it.x) - 1, cy2 + 1, 3, 1);
      ctx.fillRect(Math.round(it.x), cy2 + 2, 1, 1);

    });

    const actors = [];
    TREES.forEach(([c, r], i) => actors.push({
      y: r * TS + 16,
      draw: () => {
        ctx.globalAlpha = .3; ctx.fillStyle = '#140c1c';
        ctx.beginPath(); ctx.ellipse(c * TS + 8, r * TS + 13, 14, 5, 0, 0, 6.3); ctx.fill();
        ctx.globalAlpha = 1;
        ctx.drawImage(IMG[(i * 5) % 2 ? 'dl_tree2' : 'dl_tree1'], (c - 1) * TS, (r - 2) * TS);
      }
    }));
    actors.push({ y: npc.y + 16, draw: () => ctx.drawImage(IMG['dl_npc_' + (Math.floor(tick / 26) % 2 + 1)], npc.x, npc.y) });
    actors.push({ y: slime.y + 16, draw: () => ctx.drawImage(Math.floor(tick / 18) % 2 ? IMG.dl_slime_b : IMG.dl_slime_a, slime.x, slime.y) });
    actors.push({
      y: player.y + 16,
      draw: () => ctx.drawImage(IMG['dl_hero_' + player.dir + '_' + player.frame] || IMG.dl_hero_down_1, Math.round(player.x), Math.round(player.y))
    });
    actors.sort((a, b) => a.y - b.y).forEach((a) => a.draw());

    if (promptTarget && !dlg.active) {
      const px = promptTarget.npc ? npc.x + 8 : promptTarget.x;
      const py = (promptTarget.npc ? npc.y : promptTarget.y) - 22 + Math.sin(tick / 12);
      promptTag(px - (tw(L('PRESS', 'TEKAN')) + 29) / 2, py - 18, L('PRESS', 'TEKAN'));
    }

    panel(6, 6, 96, 16);
    text(L('QUEST ', 'MISI ') + questCount() + '/3', 12, 10);
    if (got.pants && IMG.dl_pants) ctx.drawImage(IMG.dl_pants, 106, 6);
  }

  /* ---------------------------------------------------------------- battle */
  const battle = { candles: 5, menu: 0, phase: 'intro', timer: 0, msgLines: [], mic: false, micLevel: 0, stream: null, analyser: null, buf: null, smoke: [], boom: 0 };
  const OPTIONS = { en: ['BLOW', 'MIC', 'RUN'], bm: ['TIUP', 'MIK', 'LARI'] };
  function beginBattle() {
    battle.candles = 5; battle.menu = 0; battle.phase = 'intro'; battle.timer = 0;
    battle.smoke = []; battle.boom = 0;
    battle.msgLines = [L('WILD BIRTHDAY CAKE APPEARS!', 'KEK HARI JADI LIAR MUNCUL!'), L('FIVE CANDLES. ONE GRUDGE.', 'LIMA LILIN. DAN SATU DENDAM.')];
    Snd.boom();
    setTimeout(() => {
      if (state === 'battle' && battle.phase === 'intro') { battle.phase = 'menu'; battle.msgLines = [L('WHAT WILL YOU DO?', 'APA TINDAKAN AWAK?')]; }
    }, 1700);
  }
  function blowOne() {
    if (battle.candles <= 0) return;
    const idx = battle.candles - 1;
    battle.candles--;
    shake = 5; flash = .5; Snd.boom();
    battle.smoke.push({ x: 106 + idx * 10, y: 100, t: 0 });
    burst(110 + idx * 10, 104, 14);
    battle.msgLines = [L('PFFFT!', 'PFFFT!'), battle.candles > 0 ? L(battle.candles + ' CANDLE(S) LEFT.', 'TINGGAL ' + battle.candles + ' LILIN.') : L('ALL CANDLES OUT.', 'SEMUA LILIN PADAM.')];
    if (battle.candles === 0) {
      battle.phase = 'win'; battle.boom = 1;
      stopMic(); Snd.fanfare();
      setTimeout(() => { if (state === 'battle') { state = 'finale'; finale.t = 0; } }, 2000);
    }
  }
  async function startMic() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      Snd.resume();
      const src = Snd.ctx.createMediaStreamSource(stream);
      const an = Snd.ctx.createAnalyser();
      an.fftSize = 1024; an.smoothingTimeConstant = .5;
      src.connect(an);
      battle.stream = stream; battle.analyser = an; battle.buf = new Float32Array(an.fftSize);
      battle.mic = true;
      battle.msgLines = [L('BLOW INTO THE MIC!', 'TIUP KE DALAM MIK!'), L('PRESS B TO STOP.', 'TEKAN B UNTUK HENTI.')];
    } catch (e) {
      battle.msgLines = [L('MIC DENIED.', 'MIK DITOLAK.'), L('USE THE BLOW COMMAND.', 'GUNAKAN ARAHAN TIUP.')];
      Snd.bad();
    }
  }
  function stopMic() {
    battle.mic = false;
    if (battle.stream) { battle.stream.getTracks().forEach((t) => t.stop()); battle.stream = null; }
  }
  function updateBattle() {
    battle.timer++;
    battle.smoke.forEach((s) => s.t++);
    battle.smoke = battle.smoke.filter((s) => s.t < 40);
    if (battle.boom) battle.boom++;
    if (battle.phase === 'win') return;

    if (battle.mic && battle.analyser) {
      battle.analyser.getFloatTimeDomainData(battle.buf);
      let s = 0;
      for (let i = 0; i < battle.buf.length; i++) s += battle.buf[i] * battle.buf[i];
      const rms = Math.sqrt(s / battle.buf.length);
      battle.micLevel = Math.min(1, rms / .2);
      if (rms > .05 && battle.timer % 18 === 0) blowOne();
      if (take('b')) { stopMic(); battle.msgLines = [L('LUNGS RESTED.', 'PARU-PARU REHAT.'), L('CHOOSE AN ACTION.', 'PILIH TINDAKAN.')]; }
      return;
    }
    if (take('up')) { battle.menu = (battle.menu + 2) % 3; Snd.blip(); }
    if (take('down')) { battle.menu = (battle.menu + 1) % 3; Snd.blip(); }
    if (take('a')) {
      if (battle.menu === 0) blowOne();
      else if (battle.menu === 1) startMic();
      else { battle.msgLines = [L('YOU CANNOT RUN FROM', 'AWAK TIDAK BOLEH LARI'), L('YOUR BIRTHDAY.', 'DARIPADA HARI JADI.')]; Snd.bad(); }
    }
  }
  function drawBattle() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#140c1c'); g.addColorStop(.55, '#442434'); g.addColorStop(1, '#a04a7c');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = .14; ctx.fillStyle = '#dad45e';
    ctx.beginPath(); ctx.moveTo(70, 0); ctx.lineTo(124, 176); ctx.lineTo(16, 176); ctx.fill();
    ctx.beginPath(); ctx.moveTo(190, 0); ctx.lineTo(244, 176); ctx.lineTo(136, 176); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#30346d'; ctx.fillRect(0, 176, W, H - 176);
    ctx.fillStyle = '#566c86'; ctx.fillRect(0, 176, W, 2);

    const cx = 104, cy = 108;
    ctx.globalAlpha = .3; ctx.fillStyle = '#140c1c';
    ctx.beginPath(); ctx.ellipse(cx + 24, cy + 50, 40, 8, 0, 0, 6.3); ctx.fill();
    ctx.globalAlpha = 1;
    if (IMG.dl_cake_whole) ctx.drawImage(IMG.dl_cake_whole, cx, cy, 48, 48);

    for (let i = 0; i < 5; i++) {
      const x = cx + 5 + i * 9, top = cy + 2;
      if (i >= battle.candles) {
        ctx.fillStyle = '#566c86'; ctx.fillRect(x + 1, top, 2, 6);
        ctx.fillStyle = '#140c1c'; ctx.fillRect(x, top + 6, 4, 1);
        continue;
      }
      // candle seated into the cake top
      ctx.fillStyle = '#deeed6'; ctx.fillRect(x, top, 4, 10);
      ctx.fillStyle = '#d04648'; ctx.fillRect(x, top + 2, 4, 2); ctx.fillRect(x, top + 6, 4, 2);
      ctx.fillStyle = '#140c1c'; ctx.fillRect(x + 1, top - 2, 1, 2);
      ctx.globalAlpha = .35; ctx.fillStyle = '#140c1c'; ctx.fillRect(x - 1, top + 9, 6, 2); ctx.globalAlpha = 1;
      const f = IMG[(Math.floor(tick / 7 + i) % 2) ? 'flame_b' : 'flame_a'];
      const wob = Math.sin((tick + i * 9) / 7);
      if (f) ctx.drawImage(f, Math.round(x - 2 + wob), top - 10);
    }
    battle.smoke.forEach((s) => {
      const f = IMG['dl_smoke' + Math.min(3, Math.floor(s.t / 13) + 1)];
      if (f) { ctx.globalAlpha = Math.max(0, 1 - s.t / 40); ctx.drawImage(f, s.x - 8, s.y - s.t * .6, 16, 16); ctx.globalAlpha = 1; }
    });
    if (battle.boom) {
      const f = IMG['dl_boom' + Math.min(6, Math.floor(battle.boom / 5) + 1)];
      if (f) { ctx.globalAlpha = Math.max(0, 1 - battle.boom / 44); ctx.drawImage(f, cx - 8, cy - 14, 64, 64); ctx.globalAlpha = 1; }
    }

    panel(6, 6, 126, 30);
    text(L('BIRTHDAY CAKE', 'KEK HARI JADI'), 12, 10, '#d2aa99');
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i < battle.candles ? '#dad45e' : '#140c1c';
      ctx.fillRect(12 + i * 15, 24, 13, 6);
    }
    if (battle.msgLines.length) {
      panel(6, 40, W - 12, 38);
      battle.msgLines.forEach((l, i) => text(l, 14, 48 + i * 14));
    }
    panel(6, 186, W - 12, 32);
    OPTIONS[lang].forEach((o, i) => {
      const x = 20 + i * 76;
      const hot = i === battle.menu && battle.phase === 'menu';
      text(o, x, 196, hot ? '#dad45e' : '#94b3c9');
      if (hot) btnIcon(x - 9, 200, 'A');
    });
    if (battle.mic) {
      ctx.fillStyle = '#140c1c'; ctx.fillRect(6, 214, W - 12, 6);
      ctx.fillStyle = '#6dc2ca'; ctx.fillRect(6, 214, (W - 12) * battle.micLevel, 6);
      text(L('MIC', 'MIK'), 10, 204, '#6dc2ca');
    }
  }

  /* ---------------------------------------------------------------- finale */
  const finale = { t: 0 };
  const ACH = {
    en: ['ACHIEVEMENT: STILL ALIVE', 'ACHIEVEMENT: CAKE DESTROYER', 'ACHIEVEMENT: SELUAR KUNIN'],
    bm: ['PENCAPAIAN: MASIH HIDUP', 'PENCAPAIAN: PEMUSNAH KEK', 'PENCAPAIAN: SELUAR KUNING']
  };
  function updateFinale() {
    finale.t++;
    if (finale.t % 40 === 0) launchFirework();
    if (finale.t > 240 && take('start')) { resetAll(); return; }
    if (finale.t > 60 && take('a')) burst(128, 100, 26);
  }
  function drawFinale() {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#140c1c'); g.addColorStop(.6, '#30346d'); g.addColorStop(1, '#442434');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 56; i++) {
      const x = (i * 71 + 13) % W, y = (i * 43 + 7) % 150;
      if ((Math.floor(finale.t / 20) + i) % 9 !== 0) { ctx.fillStyle = '#deeed6'; ctx.fillRect(x, y, 1, 1); }
    }
    for (const f of fireworks) {
      ctx.globalAlpha = Math.max(0, f.life); ctx.fillStyle = f.c;
      for (const p of f.parts) ctx.fillRect(Math.round(f.x + p.x), Math.round(f.y + p.y), 2, 2);
      ctx.globalAlpha = 1;
    }
    for (const p of parts) {
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life)); ctx.fillStyle = p.c;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.w, p.h);
    }
    ctx.globalAlpha = 1;

    portrait(104, 8);
    const bob = Math.sin(finale.t / 30) * 1.5;
    ctext(L('HAPPY BIRTHDAY', 'SELAMAT HARI JADI'), 66 + bob, '#deeed6', 1, '#442434');
    ctext('MARIA', 80 + bob, '#dad45e', 3, '#442434');
    ctext(L('YOU MADE IT TO THE END.', 'AWAK BERJAYA SAMPAI KE AKHIR.'), 116, '#d2aa99');
    ctext(L('NO FINAL BOSS. ONLY CAKE.', 'TIADA BOS AKHIR. HANYA KEK.'), 128, '#94b3c9');
    ACH[lang].forEach((a, i) => {
      if (finale.t > 90 + i * 45) {
        ctx.globalAlpha = Math.min(1, (finale.t - 90 - i * 45) / 20);
        text(a, 12, 150 + i * 13, '#6dc2ca');
        ctx.globalAlpha = 1;
      }
    });
    if (finale.t > 240 && Math.floor(finale.t / 26) % 2 === 0) ctext(L('PRESS START TO REPLAY', 'TEKAN START UNTUK ULANG'), 198, '#deeed6');
    text('K-01', 226, 214, '#566c86');
  }

  /* --------------------------------------------------------------- effects */
  const parts = [], fireworks = [];
  const COLORS = ['#dad45e', '#d04648', '#6dc2ca', '#597dce', '#d27d2c', '#deeed6'];
  function burst(x, y, n = 24, power = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = (.8 + Math.random() * 2.4) * power;
      parts.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.2,
        w: 1 + (Math.random() * 2 | 0), h: 1 + (Math.random() * 2 | 0),
        life: 1, decay: .014 + Math.random() * .014,
        c: COLORS[(Math.random() * COLORS.length) | 0]
      });
    }
    if (parts.length > 320) parts.splice(0, parts.length - 320);
  }
  function launchFirework() {
    if (fireworks.length > 6) return;
    const x = 36 + Math.random() * 184, y = 26 + Math.random() * 60;
    const ps = [];
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * 6.283, v = .8 + Math.random() * 1.9;
      ps.push({ x: 0, y: 0, vx: Math.cos(a) * v, vy: Math.sin(a) * v });
    }
    fireworks.push({ x, y, c: COLORS[(Math.random() * COLORS.length) | 0], parts: ps, life: 1 });
    Snd.tone(760 + Math.random() * 320, .18, 'sine', .03);
    Snd.noise(.2, .04);
  }
  function stepEffects() {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.vy += .07; p.x += p.vx; p.y += p.vy; p.life -= p.decay;
      if (p.life <= 0) parts.splice(i, 1);
    }
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const f = fireworks[i];
      f.life -= .013;
      f.parts.forEach((p) => { p.vy += .035; p.x += p.vx; p.y += p.vy; p.vx *= .985; p.vy *= .985; });
      if (f.life <= 0) fireworks.splice(i, 1);
    }
  }

  /* ---------------------------------------------------------------- states */
  function update() {
    tick++;
    if (flash > 0) flash -= .06;
    if (shake > 0) shake -= .6;
    stepEffects();
    if (state === 'title') { if (dlg.active) updateDialog(); else updateTitle(); }
    else if (state === 'world') updateWorld();
    else if (state === 'dialog') { updateDialog(); if (!dlg.active) state = 'world'; }
    else if (state === 'battle') updateBattle();
    else if (state === 'finale') updateFinale();
  }
  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#140c1c'; ctx.fillRect(0, 0, W, H);
    if (shake > 0) ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
    if (!ready) { ctext(L('LOADING', 'MEMUATKAN'), 104, '#6dc2ca'); return; }
    if (state === 'title') drawTitle();
    else if (state === 'world' || state === 'dialog') { drawWorld(); if (dlg.active) drawDialog(); }
    else if (state === 'battle') drawBattle();
    else if (state === 'finale') drawFinale();
    if (flash > 0) {
      ctx.globalAlpha = Math.min(.55, flash); ctx.fillStyle = '#deeed6';
      ctx.fillRect(-8, -8, W + 16, H + 16); ctx.globalAlpha = 1;
    }
  }
  function resetAll() {
    got = { candle: false, cake: false, gift: false, pants: false };
    player.x = START.x; player.y = START.y; player.dir = 'down'; player.frame = 1;
    stopMic(); parts.length = 0; fireworks.length = 0;
    state = 'title'; menuIdx = 0; titleT = 0; finale.t = 0;
    Snd.startMusic();
  }

  let last = performance.now(), acc = 0;
  function frame(t) {
    acc += Math.min(64, t - last); last = t;
    while (acc >= 16.6) { update(); acc -= 16.6; }
    draw();
    queue.length = 0;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  const sBtn = document.getElementById('soundBtn');
  const langBtn = document.getElementById('langBtn');
  const hintEl = document.getElementById('controlsHint');
  const captionEl = document.getElementById('captionText');
  const soundLabel = (on) => L(on ? 'SOUND: ON' : 'SOUND: OFF', on ? 'BUNYI: HIDUP' : 'BUNYI: MATI');
  function applyLangDom() {
    document.documentElement.lang = lang === 'bm' ? 'ms' : 'en';
    if (langBtn) langBtn.textContent = lang === 'bm' ? 'BAHASA: BM' : 'LANGUAGE: EN';
    if (sBtn) sBtn.textContent = soundLabel(Snd.on);
    if (hintEl) hintEl.textContent = L('ARROWS MOVE · Z TALK · X BACK · ENTER START', 'ANAK PANAH GERAK · Z CAKAP · X KEMBALI · ENTER MULA');
    if (captionEl) captionEl.textContent = L('CARTRIDGE LOADED · PRESS START', 'KARTRIJ DIMUATKAN · TEKAN START');
  }
  function toggleLang() {
    lang = lang === 'bm' ? 'en' : 'bm';
    try { localStorage.setItem('mq-lang', lang); } catch (e) {}
    applyLangDom();
  }
  sBtn.addEventListener('click', () => {
    Snd.resume();
    const on = Snd.toggle();
    sBtn.textContent = soundLabel(on);
    sBtn.setAttribute('aria-pressed', String(on));
  });
  if (langBtn) langBtn.addEventListener('click', () => { toggleLang(); Snd.resume(); });
  applyLangDom();
  const kick = () => { Snd.resume(); Snd.startMusic(); };
  window.addEventListener('pointerdown', kick, { once: true });
  window.addEventListener('keydown', kick, { once: true });

  if (location.hash === '#dev') {
    window.__mq = {
      player, npc, battle, finale, ITEMS, dlg, MAP, TREES,
      get state() { return state; }, set state(v) { state = v; },
      get got() { return got; },
      collect, talkNpc, beginBattle, startGame, resetAll, say
    };
  }
})();