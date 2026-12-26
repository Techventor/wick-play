'use strict';
// ---- pixel sprites ----
// A sprite is rows of letters: every letter is a colour of its palette, '.' is nothing. It is painted once onto a small canvas
// for every palette and direction it is needed in, and after that only copied. All of them face right.
//   SPR.draw(ctx, name, x, y, { pal, flip, alpha, sx, sy, lean })   x, y: where its anchor goes (between the feet, unless it says otherwise)
// The letters mean the same material in every sprite (INK); a sprite can bring colours of its own, and a palette ("skin") can
// repaint all of them: wax statues are the townspeople in WAX, a blow turns anyone white.
const INK = {
  o: '#22131f', O: '#4d2c33',                                        // the line round a figure: dark, and softer where light falls on it
  W: '#fff8e2', w: '#f4dfb8', x: '#dcb588', X: '#ad7d62',            // wax: light, middle, shade, deep
  S: '#ffe0bd', s: '#f2bf94', z: '#cc8f70', Z: '#94595a',            // skin
  e: '#271a38', E: '#6a4b8c', g: '#ffffff', b: '#ff9f86',            // eyes, their lower light, the glint, a blush
  k: '#2c2233', K: '#4a3a52', l: '#6d5a72',                          // dark leather and cloth: dark, middle, light
  n: '#4a2f2a', N: '#7a4f38', M: '#ab7a4c', m: '#d7a869',            // wood, leather, straw: dark to light
  i: '#39404f', I: '#69748a', j: '#a3b0c2', J: '#e6eef5',            // iron and glass: dark to light
  y: '#b06a1f', Y: '#f2a93b', u: '#ffd873', U: '#fff5c4'             // brass, gold, lamplight
};
const SPR = {
  defs: {}, cache: new Map(),
  // rows: the picture; ax, ay: the anchor (default: the middle of the bottom edge); ink: colours of its own;
  // line: a letter to draw round it (the picture is then given without its outline, and grows by a pixel on every side)
  add(name, rows, o = {}) {
    if (o.line) {
      const W = Math.max(...rows.map(r => r.length)), at = (x, y) => { const c = rows[y] && rows[y][x]; return c && c !== '.' && c !== ' ' ? c : null; }, out = [];
      for (let y = -1; y <= rows.length; y++) { let r = ''; for (let x = -1; x <= W; x++) r += at(x, y) || (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? o.line : '.'); out.push(r); }
      rows = out; o = Object.assign({}, o, { ax: o.ax != null ? o.ax + 1 : undefined, ay: o.ay != null ? o.ay + 1 : undefined });
    }
    const w = Math.max(...rows.map(r => r.length)), h = rows.length;
    this.defs[name] = { rows, w, h, ax: o.ax != null ? o.ax : w / 2, ay: o.ay != null ? o.ay : h, ink: o.ink || null };
  },
  // skin: null (its own colours), a colour (all of it that colour), or { key, of(letter, colour) } to repaint it letter by letter
  image(name, skin, flip) {
    const key = name + '|' + (skin ? skin.key || skin : '') + (flip ? '|f' : '');
    let c = this.cache.get(key); if (c) return c;
    const D = this.defs[name]; c = document.createElement('canvas'); c.width = D.w; c.height = D.h;
    const q = c.getContext('2d');
    for (let y = 0; y < D.h; y++) for (let x = 0; x < D.rows[y].length; x++) {
      const ch = D.rows[y][x]; if (ch === '.' || ch === ' ') continue;
      const own = (D.ink && D.ink[ch]) || INK[ch], col = !skin ? own : typeof skin === 'string' ? skin : skin.of(ch, own, D);
      if (!col) continue;
      q.fillStyle = col; q.fillRect(flip ? D.w - 1 - x : x, y, 1, 1);
    }
    if (this.cache.size > 900) this.cache.clear(); // (palettes that change every frame must not pile up)
    this.cache.set(key, c); return c;
  },
  // the same picture turned about its anchor (a: radians, clockwise, for one that faces right), in steps of 15 degrees and
  // without a single blurred pixel. The canvas is square, with the anchor in its middle.
  turned(name, skin, flip, a) {
    const n = ((Math.round(a / (Math.PI / 12)) % 24) + 24) % 24, key = name + '@' + n + '|' + (skin ? skin.key || skin : '') + (flip ? '|f' : '');
    let c = this.cache.get(key); if (c) return c;
    const D = this.defs[name], m = Math.ceil(Math.max(Math.hypot(D.ax, D.ay), Math.hypot(D.w - D.ax, D.ay), Math.hypot(D.ax, D.h - D.ay), Math.hypot(D.w - D.ax, D.h - D.ay))) + 1;
    c = document.createElement('canvas'); c.width = c.height = m * 2; const q = c.getContext('2d'), co = Math.cos(n * Math.PI / 12), si = Math.sin(n * Math.PI / 12);
    for (let y = 0; y < m * 2; y++) for (let x = 0; x < m * 2; x++) {
      const dx = x + 0.5 - m, dy = y + 0.5 - m, u = Math.floor(D.ax + dx * co + dy * si), v = Math.floor(D.ay - dx * si + dy * co);
      const ch = v >= 0 && v < D.h ? D.rows[v][u] : null; if (!ch || ch === '.' || ch === ' ') continue;
      const own = (D.ink && D.ink[ch]) || INK[ch], col = !skin ? own : typeof skin === 'string' ? skin : skin.of(ch, own, D); if (!col) continue;
      q.fillStyle = col; q.fillRect(flip ? m * 2 - 1 - x : x, y, 1, 1);
    }
    this.cache.set(key, c); return c;
  },
  turn(q, name, x, y, a, o = {}) { const c = this.turned(name, o.skin || null, !!o.flip, a); q.drawImage(c, Math.round(x) - c.width / 2, Math.round(y) - c.height / 2); },
  // sx, sy: squash and stretch about the anchor. lean: how many pixels the top edge is pushed forward (it is cut into slices)
  draw(q, name, x, y, o = {}) {
    const D = this.defs[name]; if (!D) return;
    const img = this.image(name, o.skin || null, !!o.flip), a0 = q.globalAlpha;
    const w = Math.max(1, Math.round(D.w * (o.sx || 1))), h = Math.max(1, Math.round(D.h * (o.sy || 1)));
    const ax = (o.flip ? D.w - D.ax : D.ax) * w / D.w, left = Math.round(x - ax), top = Math.round(y - D.ay * h / D.h);
    if (o.alpha != null) q.globalAlpha = a0 * o.alpha;
    q.imageSmoothingEnabled = false;
    const lean = Math.round((o.lean || 0) * (o.flip ? -1 : 1)), n = Math.abs(lean);
    if (!n) q.drawImage(img, left, top, w, h);
    else for (let i = 0; i <= n; i++) { // slices, the top one pushed the furthest
      const y0 = Math.round(D.h * i / (n + 1)), y1 = Math.round(D.h * (i + 1) / (n + 1)), dy0 = Math.round(y0 * h / D.h), dy1 = Math.round(y1 * h / D.h);
      q.drawImage(img, 0, y0, D.w, y1 - y0, left + Math.sign(lean) * (n - i), top + dy0, w, dy1 - dy0);
    }
    q.globalAlpha = a0;
  }
};
// how light a letter is, 0 (the outline) … 4: what a repainted figure goes by
const LETTER_LIGHT = { 1: 1, 2: 1, 3: 2, 4: 3, 5: 1, 6: 2, 7: 3, 8: 1, 9: 2, 0: 3, o: 0, O: 1, W: 4, w: 3, x: 2, X: 1, S: 4, s: 3, z: 2, Z: 1, e: 0, E: 1, g: 3, b: 2, k: 1, K: 2, l: 3, n: 1, N: 2, M: 3, m: 4, i: 1, I: 2, j: 3, J: 4, y: 1, Y: 2, u: 3, U: 4 };
const letterLight = (ch, col) => (LETTER_LIGHT[ch] != null ? LETTER_LIGHT[ch] : clamp(Math.round(lumOf(col) * 5), 1, 4));
const lumOf = c => { const [r, g, b] = hexRGB(c); return (0.3 * r + 0.59 * g + 0.11 * b) / 255; };
const rampSkin = (key, ramp) => ({ key, of: (ch, col) => ramp[letterLight(ch, col)] });
const FLASH_SKIN = { key: 'flash', of: ch => (ch === 'o' ? '#fff1d0' : '#ffffff') };
const WAX_SKIN = rampSkin('wax', ['#5d5046', '#94836d', '#bcab90', '#dccfb2', '#f4ead2']);          // a townsperson asleep in the wax
const tintSkin = (key, to, k) => ({ key, of: (ch, col) => mixHex(col, to, k) });
const greySkin = k => { const q = Math.round(k * 8); return q ? tintSkin('grey' + q, '#5b5763', q / 8 * 0.85) : null; };

// ---- fire ----
// A flame drawn row by row: narrow at the foot, widest a quarter of the way up, drawn out to a tip that sways. x, y: the
// middle of its foot. h: height, w: width at its widest, lean: how far the tip is blown sideways, F: [rim, body, heart]
function drawFlame(q, x, y, h, w, lean, F, seed = 0) {
  if (h < 1) return; const t = G.frame * 0.22 + seed;
  flameRows(q, x, y, h, w, lean, F, t); if (h > 5) flameSpark(q, x + lean * 1.2, y, h, F, t, seed);
}
function flameRows(q, x, y, h, w, lean, F, t) {
  const n = Math.round(h);
  for (let r = 0; r < n; r++) {
    const k = (r + 0.5) / n, body = k < 0.26 ? 0.6 + 0.4 * Math.sin(k / 0.26 * Math.PI / 2) : Math.pow(1 - (k - 0.26) / 0.74, 1.15);
    const sway = lean * Math.pow(k, 1.6) + Math.sin(t + k * 4.2) * k * k * Math.min(2, h * 0.16), wide = Math.max(1, Math.round(w * body));
    const left = Math.round(x + sway - wide / 2), yy = Math.round(y) - r - 1;
    q.fillStyle = F[0]; q.fillRect(left, yy, wide, 1);
    const mid = Math.round(wide * 0.62); if (mid > 0 && k < 0.8) { q.fillStyle = F[1]; q.fillRect(Math.round(x + sway * 0.9 - mid / 2), yy, mid, 1); }
    const hot = Math.round(wide * 0.36); if (hot > 0 && k < 0.5) { q.fillStyle = F[2]; q.fillRect(Math.round(x + sway * 0.8 - hot / 2), yy, hot, 1); }
  }
}
function flameSpark(q, x, y, h, F, t, seed) { // a spark leaving the tip
  const k = (G.frame + Math.round(seed * 7)) % 23; if (k < 6) { q.fillStyle = F[1]; q.fillRect(Math.round(x + Math.sin(t) * 1.5), Math.round(y) - Math.round(h) - 2 - (k >> 1), 1, 1); }
}
// The same flame, upright, out of a strip that is painted once: for fires that stand on the ground by the dozen, which
// cost more than all the rest of the picture when they are drawn row by row
const flameStrips = new Map(), FLAME_STEPS = 24;
function drawSmallFlame(q, x, y, h, w, F, seed = 0) {
  const n = Math.round(h); if (n < 1) return;
  const wide = Math.ceil(w) + 6, key = n + '|' + w + '|' + F.join(), t = G.frame * 0.22 + seed; let c = flameStrips.get(key);
  if (!c) {
    c = document.createElement('canvas'); c.width = wide * FLAME_STEPS; c.height = n; const cq = c.getContext('2d');
    for (let i = 0; i < FLAME_STEPS; i++) flameRows(cq, (i + 0.5) * wide, n, n, w, 0, F, i / FLAME_STEPS * Math.PI * 2);
    if (flameStrips.size > 240) flameStrips.clear(); flameStrips.set(key, c); // (fires that change their colour must not pile up)
  }
  const i = ((Math.floor(t / (Math.PI * 2) * FLAME_STEPS) % FLAME_STEPS) + FLAME_STEPS) % FLAME_STEPS;
  q.drawImage(c, i * wide, 0, wide, n, Math.round(x - wide / 2), Math.round(y) - n, wide, n); if (h > 5) flameSpark(q, x, y, h, F, t, seed);
}

// ---- the wick ----
// A little candle: a round head of wax with drops running down from under the flame, a scarf, mittens and boots. The face is
// drawn over the body, so that it can blink, frown and wince. The scarf's letters (q r R) take the colour of the fire.
const SCARF = {
  neutral: ['#7d2338', '#c9414a', '#f2705a'], share: ['#96541a', '#e08f2a', '#ffc95c'],
  devour: ['#3d1230', '#8a1f3f', '#d43a55'], keep: ['#1d4a72', '#2f8fb0', '#7fdcf0']
};
const scarfOf = R0 => SCARF[(R0 && R0.route) || 'neutral'] || SCARF.neutral;
const wickSkin = R0 => { const c = scarfOf(R0); return { key: 'wick' + c[1], of: (ch, col) => (ch === 'q' ? c[0] : ch === 'r' ? c[1] : ch === 'R' ? c[2] : col) }; };
Object.assign(INK, { q: SCARF.neutral[0], r: SCARF.neutral[1], R: SCARF.neutral[2] });
SPR.add('wick', [
  '.....oooo.....',
  '...ooWWWWoo...',
  '..oWWWWWWWWo..',
  '.oWWWWWWWWWwo.',
  '.oWWxWWWxWWxo.',
  'oWWxwxWxwxWxxo',
  'oWxwwwxwwwxwxo',
  'oWwwwwwwwwwwxo',
  'oWwwwwwwwwwwxo',
  'oWwwwwwwwwwwxo',
  'oxwwwwwwwwwxXo',
  '.oxwwwwwwwxXo.',
  '..qRRrrrrrrq..',
  '.oqrrrrrrrqqo.',
  '..oWwwwwwxxo..',
  '..owwwwwxxXo..',
  '...oooooooo...'
]);
SPR.add('wick-hand', ['.oo.', 'oWwo', 'owxo', '.oo.'], { ax: 2, ay: 2 });
SPR.add('wick-foot', ['.oo..', 'oNMo.', 'onNNo', 'ooooo'], { ax: 2, ay: 4 });
// 缩芯: the same candle, burnt down to half
SPR.add('wick-small', [
  '....oooo....',
  '..ooWWWWoo..',
  '.oWWWWWWWwo.',
  'oWWxWWxWWxxo',
  'oWxwwwxwwxxo',
  'oWwwwwwwwwxo',
  'oWwwwwwwwwxo',
  'oxwwwwwwwxXo',
  '.oxwwwwwxXo.',
  '.qRRrrrrrqq.',
  '..oWwwwxXo..',
  '...oooooo...'
]);
// the face: two eyes and a blush; anchored between the eyes
SPR.add('eyes-open', ['ge..ge', 'ee..ee', 'eE..eE', 'b....b'], { ax: 3, ay: 2 });
SPR.add('eyes-shut', ['......', '......', 'ee..ee', 'b....b'], { ax: 3, ay: 2 });
SPR.add('eyes-fierce', ['oo..oo', 'geo.ge', 'eE..eE', '......'], { ax: 3, ay: 2 });
SPR.add('eyes-hurt', ['e....e', '.e..e.', 'e....e', 'b....b'], { ax: 3, ay: 2 });
SPR.add('eyes-happy', ['......', '.e..e.', 'e.ee.e', 'b....b'], { ax: 3, ay: 2 });
SPR.add('eyes-wide', ['gee.gee', 'eee.eee', 'eEe.eEe', 'b.....b'], { ax: 3, ay: 2 });

// ---- what the wick can carry (weapons.js) ----
// Each one points to the right and is held at its anchor. The metal of a tempered one takes on the colour of the fire.
SPR.add('w-hook', [
  '..................oooo..',
  '.................ouUUyo.',
  'ooooooooooooooooooYooYyo',
  'oNMmMMMMmMMMMmMMMyYo.oYo',
  'onNNNNNNNNNNNNNNNyyo.oyo',
  'ooooooooooooooooooo...o.'
], { ax: 6, ay: 3.5 });
SPR.add('w-lantern', [
  '...ooo...',
  '..oYoYo..',
  '.ooyYyoo.',
  'oyYuYYyyo',
  '.oUuuuYo.',
  '.oUUuuYo.',
  '.oUUUuYo.',
  '.oUUuuYo.',
  'oyYYYYyyo',
  '.ooooooo.'
], { ax: 4.5, ay: 1 });
SPR.add('w-lens', [
  '...ooooo...',
  '.ooyYYuyoo.',
  '.oyJJJjjyo.',
  'oyJgJJjjjyo',
  'oYJJJjjjIuo',
  'oYJJjjjIIYo',
  'oYJjjjIIjYo',
  'oyjjjIIjjyo',
  '.oyjIIjjyo.',
  '.ooyYYYyoo.',
  '...ooooo...'
], { ax: 5.5, ay: 5.5 });
SPR.add('w-chime', [
  '....oo....',
  '...oYYo...',
  '.oooyyooo.',
  'oNMmmmMMNo',
  '.oooooooo.',
  '.oJoJojoJo',
  '.oJoJojoJo',
  '.ojoJojojo',
  '.oIojoIoIo',
  '..oojoIoo.',
  '...oIoo...',
  '....o.....'
], { ax: 5, ay: 1 });
SPR.add('w-shears', [
  '.ooo................',
  'oyYyo.ooooooooooo...',
  'oYoYyojJJJJJJJJJJoo.',
  '.oooyuUjjjjjjjjjjjJo',
  'oYoYyoiIIIIIIIIIIoo.',
  'oyYyo.ooooooooooo...',
  '.ooo................'
], { ax: 5, ay: 3.5 });
SPR.add('w-shears-open', [
  '...............ooo.',
  '.............oojJo.',
  '.ooo.......oojJJo..',
  'oyYyo....oojJJjo...',
  'oYoYyooooJJJjoo....',
  '.oooyyoojjjoo......',
  '.....ouUuo.........',
  '.oooyyooiiioo......',
  'oYoYyooooIIIioo....',
  'oyYyo....ooiIIio...',
  '.ooo.......ooiIIo..',
  '.............ooiIo.',
  '...............ooo.'
], { ax: 5, ay: 6.5 });

SPR.add('w-hook-head', ['.oooo..', 'ouUUyo.', 'oYooYyo', 'oyYo.oY', '.oyo.oy', '..o...o'], { ax: 1, ay: 3.5 });
SPR.defs['w-lantern-mid'] = Object.assign({}, SPR.defs['w-lantern'], { ay: 5.5 }); // turning about its own middle as it flies
// a line of whole pixels (chains, strings, threads)
function pixelLine(q, x0, y0, x1, y1, c, w = 1) {
  const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); q.fillStyle = c;
  for (let i = 0; i <= n; i++) q.fillRect(Math.round(x0 + (x1 - x0) * i / n), Math.round(y0 + (y1 - y0) * i / n), w, w);
}
// The mark a blow leaves in the air: a crescent from angle a0 to a1 (radians, 0 is forward, clockwise), its outer edge at r,
// th thick where it is widest. k: 0 just struck … 1 gone; it goes out from the tail, pixel by pixel.
function drawSlash(q, x, y, face, a0, a1, r, th, k, F, gd = 1, floor = 1e9) { // floor: nothing is drawn below it (in y, on the screen)
  const lo = Math.min(a0, a1), hi = Math.max(a0, a1), span = a1 - a0, R1 = Math.ceil(r), cut = k * 1.15 - 0.1;
  for (let j = -R1; j <= R1; j++) {
    const py = Math.round(y) + j * gd; if (py >= floor) continue;
    const dy = j / 0.94;
    for (let i = -R1; i <= R1; i++) {
      const d = Math.hypot(i, dy); if (d > r || d < r - th) continue;
      let a = Math.atan2(dy, i); while (a < lo) a += 6.2832; while (a > hi) a -= 6.2832; if (a < lo) continue;
      const u = (a - a0) / span; if (u < cut) continue;
      const w = th * Math.sin(Math.PI * Math.pow(clamp(u, 0, 1), 1.7)) * (1 - k * 0.6) + 0.8, rim = (r - d) / w; if (rim > 1) continue;
      if (k > 0.35 && ((i + j) & 1) && rim > 0.2) continue; // it breaks up into a chequer before it is gone
      q.fillStyle = rim < 0.28 ? (k < 0.5 ? '#ffffff' : F[2]) : rim < 0.62 ? F[2] : F[1]; q.fillRect(Math.round(x) + i * face, py, 1, 1);
    }
  }
}
// where a blow lands: a star of light that jumps out and shrinks. big: a telling blow
function drawStar(q, x, y, k, F, big, tilt = 0) {
  const L = (big ? 15 : 8) * (k < 0.25 ? 0.5 + 2 * k : 1 - (k - 0.25) / 0.75), W = (big ? 4 : 2.6) * (1 - k);
  x = Math.round(x); y = Math.round(y);
  for (let i = 0; i < 4; i++) for (let d = 0; d < L; d++) {
    const a = tilt + i * Math.PI / 2, w = Math.max(1, Math.round(W * (1 - d / L))), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
    q.fillStyle = d < L * 0.45 ? '#ffffff' : F[2]; q.fillRect(Math.round(px - w / 2), Math.round(py - w / 2), w, w);
  }
  const s = L * 0.5; for (let i = 0; i < 4; i++) { const a = tilt + Math.PI / 4 + i * Math.PI / 2; for (let d = 2; d < s; d++) { q.fillStyle = F[1]; q.fillRect(Math.round(x + Math.cos(a) * d), Math.round(y + Math.sin(a) * d), 1, 1); } }
}
// a ring of whole pixels, th wide
function drawHoop(q, x, y, r, th, c, gap = 0) {
  q.fillStyle = c;
  if (!gap) { // whole: row by row, a piece on the left and a piece on the right
    const R1 = Math.round(r); x = Math.round(x); y = Math.round(y);
    for (let j = -R1; j <= R1; j++) {
      const o = Math.round(Math.sqrt(Math.max(0, (r + 0.3) ** 2 - j * j))), k = (r - th + 0.3) ** 2 - j * j, w = k > 0 && r > th ? Math.round(Math.sqrt(k)) : -1;
      if (w < 0) q.fillRect(x - o, y + j, o * 2 + 1, 1); else { const s = Math.max(1, o - w); q.fillRect(x - o, y + j, s, 1); q.fillRect(x + o - s + 1, y + j, s, 1); }
    }
    return;
  }
  const n = Math.max(12, Math.round(r * 6.3));
  for (let i = 0; i < n; i++) { if (i % gap === 0) continue; const a = i / n * 6.2832; for (let d = 0; d < th; d++) q.fillRect(Math.round(x + Math.cos(a) * (r - d)), Math.round(y + Math.sin(a) * (r - d)), 1, 1); }
}

// an oval of whole pixels
function pixelOval(q, x, y, rx, ry, c) { q.fillStyle = c; for (let r = -Math.floor(ry); r <= Math.floor(ry); r++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (r / (ry + 0.35)) ** 2))); if (w > 0) q.fillRect(Math.round(x) - w, Math.round(y) + r, w * 2, 1); } }
// a great candle, or what is left of one: a column rounded by its shading and lit from the left, with wax run down its sides.
// ramp: dark → light
const waxBand = (u, n) => clamp(Math.floor(clamp((0.8 * Math.sqrt(Math.max(0, 1 - u * u)) - 0.6 * u + 0.35) / 1.36, 0, 1) ** 2.3 * (n + 0.35)), 0, n - 1);
function drawWaxColumn(q, x, y, w, h, ramp, { seed = 1, runs = 7, len = 40, rim = 4 } = {}) {
  const n = ramp.length, px = (i, j, ww, hh, b) => { q.fillStyle = ramp[clamp(b, 0, n - 1)]; q.fillRect(Math.round(x) + i, Math.round(y) + j, ww, hh); }, band = i => waxBand((i + 0.5) / w * 2 - 1, n);
  for (let i = 0, last = -1; i < w; i++) { const b = i === w - 1 ? band(i) + 1 : band(i); if (b !== last) px(i, 0, w - i, h, b); last = b; } // the last column catches a little light back
  for (let r = 0; r < runs; r++) { // a run of wax: a small round of its own, with a drop at its end
    const rw = 3 + Math.round(hash(r, seed + 1) * w * 0.06), i0 = clamp(Math.round((r + 0.5) / runs * w + (hash(r, seed) - 0.5) * w / runs - rw / 2), 0, w - rw), L = Math.min(h - 6, 7 + Math.round(hash(r, seed + 2) ** 1.6 * len));
    for (let i = 0; i < rw; i++) { const e = i === 0 || i === rw - 1 ? 2 : 0; px(i0 + i, 0, 1, L - e, band(i0 + i) + (i === 0 ? 1 : i === rw - 1 ? -1 : 1)); }
    px(i0 + 1, L - 2, rw - 1, 3, band(i0) + 1); px(i0 + 1, L + 1, Math.max(1, rw - 2), 1, band(i0) - 1); px(i0 + 1, L - 1, 1, 1, n - 1); // the drop, and the light in it
  }
  if (rim) { for (let i = 0; i < w; i++) { const u = (i + 0.5) / w * 2 - 1, up = Math.round(Math.sqrt(1 - u * u) * rim), wob = Math.round(hash(i >> 2, seed + 5)); px(i, -up - wob, 1, up * 2 + wob, n - 1 - (u > 0.5 ? 1 : 0)); } pixelOval(q, x + w / 2, y - 0.5, w * 0.36, rim * 0.5, ramp[Math.max(1, n - 3)]); } // the melted rim, and the pool in it
}

// ---- how the wick holds itself ----
// Everything is worked out for a wick facing right, in pixels from the middle of its feet (y down). hand: where the front
// hand is; ang: how what it holds is turned (0 straight ahead, clockwise); behind: carried on the back.
const CARRY = { // at rest, for each weapon
  hook: { hand: [8, -6], ang: -1.42 }, lantern: { hand: [8, -9], hang: true }, lens: { hand: [7, -6], ang: 0 },
  chime: { hand: [8, -11], hang: true }, shears: { hand: [7, -6], ang: 2.86, behind: true }, flame: { hand: [8, -7] }
};
function wickPose(p) {
  const t = G.frame, gd = p.gdir || 1, vy = p.vy * gd, run = p.onGround && Math.abs(p.vx) > 0.3, wall = p.wall && !p.onGround && vy > 0.3 && !p.atk;
  const P = { dy: 0, lean: 0, sx: 1, sy: 1, footB: [-3, 0], footF: [3, 0], handB: [-6, -5], handF: null, eyes: 'open', look: 0, turn: 1 };
  const blink = (t + Math.floor(p.x / 97) * 31) % 170;
  if (p.dashT > 0) Object.assign(P, { lean: 3, sx: 1.14, sy: 0.9, footB: [-8, -3], footF: [-4, -1], handB: [-8, -7], eyes: 'fierce' });
  else if (p.pounding) Object.assign(P, { sy: 1.08, sx: 0.94, footB: [-2, 1], footF: [2, 1], handB: [-6, -13], handF: [6, -13], eyes: 'fierce' });
  else if (wall) Object.assign(P, { footB: [-2, -1], footF: [4, -4], handB: [-5, -6], handF: [7, -9], eyes: 'open' });
  else if (p.gliding) Object.assign(P, { footB: [-3, -1 + Math.sin(t * 0.13)], footF: [3, -2 - Math.sin(t * 0.13)], handB: [-7, -13], eyes: 'happy' });
  else if (!p.onGround) {
    if (vy < -0.8) Object.assign(P, { sy: 1.07, sx: 0.95, footB: [-4, 1], footF: [3, -3], handB: [-7, -9], eyes: 'open' });
    else Object.assign(P, { sy: vy > 3 ? 1.05 : 1, footB: [-4, -1], footF: [4, 1], handB: [-7, -11], eyes: vy > 4.5 ? 'wide' : 'open' });
  } else if (run) {
    const f = p.walkT * 0.29 * (Math.abs(p.vx) > 2.2 ? 1.2 : 1), s = Math.sin(f), c = Math.cos(f);
    P.footB = [-1 + c * 4.4, -Math.max(0, s) * 3.4]; P.footF = [1 - c * 4.4, -Math.max(0, -s) * 3.4];
    P.dy = -Math.abs(s) * 1.6; P.lean = Math.abs(p.vx) > 1.2 ? 1 : 0; P.handB = [-5 - c * 2.6, -6 + Math.abs(c)]; P.swing = c;
  } else { // standing: it breathes, and after a while looks up at its own flame
    P.dy = (t % 84) < 42 ? 0 : 1; P.handB = [-6, -5 + ((t + 8) % 84 < 42 ? 0 : 1)];
    if (p.stillT > 420 && p.stillT % 420 < 90) { P.look = -1; P.eyes = 'happy'; }
  }
  if (p.squash > 0) { const k = p.squash / 6; P.sy *= 1 - 0.17 * k; P.sx *= 1 + 0.13 * k; }
  if (blink < 6 && P.eyes === 'open') P.eyes = 'shut';
  if (p.hurtT > 0) { P.eyes = 'hurt'; P.lean = -2; }
  return P;
}
// the loose end of the scarf: a few points on a thread that trail after the neck. They live in the wick's own frame (as it is
// drawn, feet at 0,0), so that they turn over with it in a reflection.
function trailScarf(p, nx, ny) {
  const gd = p.gdir || 1, S = p.scarf || (p.scarf = { x: p.x, y: p.y, f: -1, n: Array.from({ length: 6 }, (_, i) => ({ x: nx - i * 2, y: ny + i, vx: 0, vy: 0 })) });
  if (S.f === G.frame) return S.n;
  const dx = p.x - S.x, dy = (p.y - S.y) * gd, far = Math.abs(dx) + Math.abs(dy) > 40; S.x = p.x; S.y = p.y; S.f = G.frame;
  const wind = (G.wind ? G.wind.dir * G.wind.k * 0.5 : 0) + Math.sin(G.frame * 0.09) * 0.05;
  let ax = nx, ay = ny;
  for (const [i, n] of S.n.entries()) {
    if (far) { n.x = nx - i * 2 * p.face; n.y = ny + i; n.vx = n.vy = 0; } else { n.x -= dx; n.y -= dy; }
    n.vx = n.vx * 0.72 + wind + Math.sin(G.frame * 0.22 + i * 1.1) * 0.06 * i; n.vy = n.vy * 0.72 + 0.16; n.x += n.vx; n.y += n.vy; if (p.onGround && n.y > -1) { n.y = -1; n.vx *= 0.7; n.x -= p.face * 0.35; } // it lies on the ground
    const ex = n.x - ax, ey = n.y - ay, d = Math.hypot(ex, ey) || 1, L = i ? 2.2 : 1; // never further from the last one than the cloth is long
    if (d > L) { const X = ax + ex / d * L, Y = ay + ey / d * L; n.vx += (X - n.x) * 0.5; n.vy += (Y - n.y) * 0.5; n.x = X; n.y = Y; }
    ax = n.x; ay = n.y;
  }
  return S.n;
}
function drawScarfTail(q, nodes, x, y, c) {
  const pts = [...nodes]; for (let i = pts.length - 1; i > 0; i--) { const a = pts[i - 1], b = pts[i]; pixelLine(q, x + a.x - 1, y + a.y - 1, x + b.x - 1, y + b.y - 1, INK.o, 4); }
  for (let i = pts.length - 1; i > 0; i--) { const a = pts[i - 1], b = pts[i]; pixelLine(q, x + a.x, y + a.y, x + b.x, y + b.y, i > 3 ? c[2] : c[1], 2); }
}
// metal that has been tempered glows in the colour of the fire
const TEMPER = [null, null, null];
function weaponSkin(lv) {
  if (!(lv > 1)) return null;
  const c = flameNow(), k = lv > 2 ? 0.62 : 0.32, id = 'tmp' + lv + c;
  if (!TEMPER[lv - 1] || TEMPER[lv - 1].key !== id) TEMPER[lv - 1] = { key: id, of: (ch, col) => ('iIjJyYuU'.includes(ch) ? mixHex(col, mixHex(c, '#ffffff', letterLight(ch, col) / 6), k) : col) };
  return TEMPER[lv - 1];
}
// what it holds. x, y: the hand; a: how it is turned; o: { face, lv, open, sway }
function drawHeld(q, id, x, y, a, o) {
  const flip = o.face < 0, skin = o.skin || weaponSkin(o.lv), F = o.F;
  if (id === 'hook') SPR.turn(q, 'w-hook', x, y, a, { flip, skin });
  else if (id === 'shears') SPR.turn(q, o.open ? 'w-shears-open' : 'w-shears', x, y, a, { flip, skin });
  else if (id === 'lens') { SPR.turn(q, 'w-lens', x, y, a, { flip, skin }); }
  else if (id === 'lantern' || id === 'chime') { // it hangs from the hand by a thread, and swings after it
    const len = o.len == null ? 3 : o.len, ex = x + Math.cos(a) * len * o.face, ey = y + Math.sin(a) * len;
    if (len > 1) pixelLine(q, x, y, ex, ey, id === 'lantern' ? '#8a6a4a' : '#c9b48a');
    const glow = id === 'lantern' && !o.skin ? { key: 'lamp' + F[1] + (o.lv || 1), of: (ch, col) => (ch === 'U' ? F[2] : ch === 'u' ? mixHex(F[1], '#ffffff', 0.35) : ch === 'Y' && o.lv > 1 ? mixHex(col, F[1], 0.5) : col) } : skin;
    SPR.turn(q, 'w-' + id, ex, ey, a - Math.PI / 2, { flip, skin: glow });
  } else if (id === 'flame' && !o.skin) drawFlame(q, x, y + 1, 6 + (o.lv || 1), 4 + (o.lv > 1 ? 1 : 0), -o.face * (o.vx || 0) * 0.8, F, 2.4);
}
// The wick itself. x, y: the middle of its feet. o: { face, small, F (flame colours), flame: { h, w, lean } or null, weapon, lv, grey, skin, atk }
function drawWick(q, x, y, P, o) {
  const f = o.face, flip = f < 0, small = o.small, c = o.unlit ? ['#4a4650', '#6a6570', '#8a8490'] : scarfOf(G.run), body = o.skin || (o.unlit ? UNLIT_SKIN : wickSkin(G.run));
  const at = ([dx, dy]) => [x + dx * f, y + dy], topY = y - 3 + P.dy, H = small ? 12 : 17, k = small ? 0.8 : 1;
  const foot = pt => { const [fx, fy] = at([pt[0] * k, pt[1]]); SPR.draw(q, 'wick-foot', fx, fy, { flip, skin: o.skin || (o.unlit ? UNLIT_SKIN : null) }); };
  const hand = pt => { const [hx, hy] = at(pt); SPR.draw(q, 'wick-hand', hx, hy, { flip, skin: o.skin || (o.unlit ? UNLIT_SKIN : null) }); };
  const C = CARRY[o.weapon], held = o.weapon && !o.unlit, A = o.arm; // A: where the blow has the hand and the weapon right now
  let hf = A ? A.hand : P.handF || (C ? [C.hand[0] + (P.swing || 0) * 1.5, C.hand[1] + P.dy] : [6 + (P.swing || 0) * 2.6, -5]);
  const hang = o.sway || 0, ang = A ? A.ang : C && C.hang ? Math.PI / 2 + hang : C && C.ang != null ? C.ang + (P.swing || 0) * 0.06 : 0;
  const weapon = () => { if (!held || o.away) return; const [hx, hy] = at(hf); drawHeld(q, o.weapon, hx, hy, ang, { face: f, lv: o.lv, F: o.F, open: A && A.open, len: A ? A.len : null, vx: o.vx, skin: typeof o.skin === 'object' && o.skin ? o.skin : null }); };
  const back = C && C.behind && !A;
  if (!o.skin && !o.still) drawScarfTail(q, trailScarf(o.p, -4 * f, (small ? -5 : -7) + P.dy), x, y, c);
  if (back) weapon();
  hand([P.handB[0] * k, P.handB[1]]); foot(P.footB); foot(P.footF);
  if (o.flame) { // the string it burns on, and the fire
    const wx = x + P.lean * f, wy = topY - Math.round(H * P.sy);
    q.fillStyle = '#3a2630'; q.fillRect(Math.round(wx) - 1, wy - 1, 2, 3);
    drawFlame(q, wx, wy + 1, o.flame.h, o.flame.w, o.flame.lean, o.F, o.seed || 0);
  } else { q.fillStyle = o.unlit ? '#2a2430' : '#3a2630'; q.fillRect(Math.round(x + P.lean * f) - 1, topY - Math.round(H * P.sy) - 2, 2, 3); }
  SPR.draw(q, small ? 'wick-small' : 'wick', x, topY, { flip, skin: body, lean: P.lean, sx: P.sx, sy: P.sy });
  if (!o.skin) SPR.draw(q, 'eyes-' + (o.unlit ? 'shut' : P.eyes), x + f * (1 + Math.round(P.lean * 0.7)) * (P.turn || 1), topY - Math.round((small ? 6 : 8) * P.sy) + P.look, { flip, skin: o.unlit ? UNLIT_FACE : null });
  if (!back) weapon();
  hand(hf);
}
const UNLIT_SKIN = tintSkin('unlit', '#6f6a78', 0.55), UNLIT_FACE = { key: 'unlitface', of: (ch, col) => (ch === 'b' ? null : col) };
