'use strict';
// ---- the title picture: the wick on a roof above the town ----
// By night it is a small fire over a town of wax; once 第零次黎明 has been seen it is morning, the town is awake and the wick rests, put out.
// Its eyes follow the pointer, its flame jumps when 点燃灯芯 is pointed at, and it hops when it is touched. 顽影 hides behind the chimney.
const Title = { t: 0, at: null, hop: 0, flare: 0, kid: 0, duck: 0, back: null, key: '', hero: {} };
const SEAT = { x: 392, y: 197 }; // where it sits: the ridge of the roof
const titleShown = () => !G.run && (G.state === 'title' || G.state === 'book' || G.state === 'save' || G.state === 'mode');

// the wick, whole, 64 × 64, sitting (drawn with the portrait painter of faces.js). The flame, eyes, scarf ends and hands are drawn live
function heroArt(morning) {
  const key = morning ? 'day' : 'night'; if (Title.hero[key]) return Title.hero[key];
  const b = new Bust(), red = ['#5e1424', '#a02a34', '#dc4a40', '#ff8a5a'], boot = ['#1c1016', '#3b2226', '#6a3d34', '#9a6248'], iron = ['#2a1c24', '#4a3038'];
  b.add([[17, 52], [25, 51], [28, 56], [27, 63], [13, 64, 1], [12, 59]], boot, { round: 4, base: 0.55 }).add([[36, 52], [44, 52], [48, 57], [48, 64, 1], [35, 63], [34, 57]], boot, { round: 4, base: 0.62 }); // boots, hanging over the edge
  b.add([[20, 40, 1], [18, 50], [21, 56], [31, 58], [42, 56], [46, 50], [44, 40, 1]], WAX_R, { round: 7, base: 0.5 });
  b.add([[32, 5], [19, 7], [11, 15], [9, 27], [14, 37], [25, 42], [39, 42], [49, 37], [54, 27], [52, 15], [44, 7]], WAX_R, { round: 11, base: 0.66, grad: [0.1, -0.06] });
  b.tone([[13, 30], [20, 38], [34, 41], [46, 37], [52, 30], [50, 40], [32, 44], [14, 40]], -0.5, WAX_R);
  b.add([[32, 4], [20, 6], [11, 14], [8, 24], [11, 30], [14, 25], [17, 20], [21, 25], [24, 20], [30, 18], [34, 22], [38, 18], [42, 20], [45, 27], [48, 21], [52, 28], [55, 18], [45, 7]], WAX_R, { round: 5, base: 0.88 }); // wax run down like a fringe
  b.oval(18, 33, 1.7, 3, WAX_R, { round: 2, base: 0.95 }).oval(48, 36, 1.6, 2.6, WAX_R, { round: 2, base: 0.95 });
  b.add([[13, 41, 1], [20, 38], [32, 42], [45, 38], [51, 41, 1], [47, 47], [32, 50], [17, 47]], red, { round: 4, base: 0.55 }).strand([[16, 43], [31, 47], [48, 42]], -0.9, red);
  b.dot(31, 3, 2, 3, iron[0]);
  const c = b.done({ rim: morning ? '#ffd9a8' : '#8a7fd0', rimK: morning ? 0.35 : 0.5, line: morning ? '#3a2030' : '#0b0814' });
  return (Title.hero[key] = c);
}
// a row of gabled houses. o: { y: their feet, wall, roof, dim, lit, chance: how many windows are lit, h: [low, high], seed }
function titleTown(q, o) {
  const P = (x, y, w, h, c) => { q.fillStyle = c; q.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  for (let i = 0, x = -14; x < VW + 10; i++) {
    const w = 22 + Math.floor(hash(i, o.seed) * 20), h = o.h[0] + Math.floor(hash(i, o.seed + 1) * (o.h[1] - o.h[0])), top = o.y - h, rh = 9 + Math.floor(hash(i, o.seed + 2) * 9);
    P(x, top, w, h, o.wall); P(x + w - 5, top, 5, h, mixHex(o.wall, '#000000', 0.22));
    for (let r = 0; r <= rh; r++) { const ww = (w + 6) * (1 - r / (rh + 2)); P(x + w / 2 - ww / 2, top - r, ww, 1, r % 4 === 3 ? mixHex(o.roof, '#000000', 0.25) : o.roof); P(x + w / 2 - ww / 2, top - r, 1, 1, mixHex(o.roof, o.edge, 0.55)); }
    if (hash(i, o.seed + 3) > 0.5) { P(x + w * 0.68, top - rh, 4, rh * 0.8, mixHex(o.roof, '#000000', 0.15)); P(x + w * 0.68 - 1, top - rh - 1, 6, 2, o.roof); }
    for (let wy = top + 6; wy < o.y - 9; wy += 11) for (let wx = x + 5; wx < x + w - 8; wx += 9) {
      const lit = hash(Math.round(wx * 3), Math.round(wy) + o.seed) < o.chance; P(wx - 1, wy - 1, 6, 7, mixHex(o.wall, '#000000', 0.35)); P(wx, wy, 4, 5, lit ? o.lit : o.dim); if (lit) { P(wx, wy, 4, 2, mixHex(o.lit, '#ffffff', 0.4)); if (o.glow) o.glow.push([wx + 2, wy + 2]); } P(wx + 2, wy, 1, 5, mixHex(o.wall, '#000000', 0.2));
    }
    x += w + (hash(i, o.seed + 4) > 0.8 ? 7 : 1);
  }
}
// everything that never moves, painted once: sky, moon or sun, the dead great candle, the tower, the town, the roof
function titleBack(morning, lit) {
  const key = `${morning}/${lit}`; if (Title.key === key) return Title.back;
  const c = document.createElement('canvas'); c.width = VW; c.height = VH; const q = c.getContext('2d'), P = (x, y, w, h, col) => { q.fillStyle = col; q.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const sky = morning ? ['#3f78bf', '#6b9fd6', '#a5c6e6', '#e2dccb', '#ffdca4', '#ffc489'] : ['#070818', '#0d1029', '#161a3f', '#262453', '#3d3064', '#5a3d6c'], N = 26;
  const skyAt = n => { const v = clamp(n / (N - 1), 0, 1) * (sky.length - 1), i = Math.min(sky.length - 2, Math.floor(v)); return mixHex(sky[i], sky[i + 1], v - i); };
  for (let y = 0; y < 236; y++) { const v = y / 236 * (N - 1), n = Math.floor(v), f = v - n; P(0, y, VW, 1, skyAt(n)); const step = f > 0.75 ? 2 : f > 0.5 ? 4 : 0; if (step) { q.fillStyle = skyAt(n + 1); for (let x = (y % 2) * (step / 2); x < VW; x += step) q.fillRect(x, y, 1, 1); } } // bands of colour, run into each other
  const glow = (x, y, r, col, a) => { const g = q.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); q.save(); q.globalCompositeOperation = 'lighter'; q.globalAlpha = a; q.fillStyle = g; q.fillRect(x - r, y - r, r * 2, r * 2); q.restore(); };
  if (morning) { glow(342, 170, 190, '#ff9e5a', 0.4); pixelOval(q, 342, 164, 25, 25, '#ffcf7a'); pixelOval(q, 342, 164, 22, 22, '#ffe6a4'); pixelOval(q, 340, 161, 17, 17, '#fff4cc'); for (const [x, y, w] of [[30, 40, 74], [58, 34, 40], [196, 26, 62], [214, 21, 30], [372, 66, 84], [398, 60, 40], [120, 78, 50]]) { P(x, y, w, 3, '#fff4e2'); P(x + 6, y + 3, w - 16, 2, '#f3dcc8'); } }
  else {
    for (let i = 0; i < 120; i++) { const x = hash(i, 81) * VW, y = hash(i, 82) ** 1.4 * 190; P(x, y, 1, 1, mixHex(skyAt(y / 236 * N), '#dfe4ff', 0.25 + hash(i, 83) * 0.5)); }
    glow(424, 42, 74, '#8f9bd8', 0.34); for (let r = -17; r <= 17; r++) for (let x = -17; x <= 17; x++) if (x * x + r * r <= 292 && (x + 8) ** 2 + (r + 5) ** 2 > 236) P(424 + x, 42 + r, 1, 1, x + r > 12 ? '#fff9e6' : x + r > 4 ? '#f0e6cc' : '#cbbfae');
  }
  const far = morning ? '#9fb4cf' : '#1d1f45', mid = morning ? '#8396b8' : '#171736';
  for (let x = 0; x < VW; x += 2) { P(x, 176 - Math.sin(x * 0.011 + 1) * 13 - Math.sin(x * 0.037) * 4, 2, 90, morning ? '#b9c8d8' : '#232450'); P(x, 192 - Math.sin(x * 0.017 + 3) * 9 - Math.sin(x * 0.05) * 2, 2, 90, far); }
  // the great candle that went out, far off and very tall
  drawWaxColumn(q, 36, 62, 50, 160, morning ? ['#7d90b0', '#93a5c0', '#aebccf', '#c9d2dc', '#e6e2da'] : ['#12132e', '#191a3b', '#22244c', '#2d2f5e', '#3d4076'], { seed: 7, runs: 9, len: 74, rim: 4 }); P(60, 50, 2, 11, morning ? '#5b6a88' : '#0c0c20'); P(61, 48, 3, 4, morning ? '#5b6a88' : '#0c0c20');
  const G1 = []; titleTown(q, { y: 226, seed: 31, h: [26, 48], wall: morning ? '#a88f8c' : '#20204a', roof: morning ? '#b36a5a' : '#191a3c', edge: morning ? '#ffd9a8' : '#4a4a8c', dim: morning ? '#7a6a78' : '#14142f', lit: '#ffc766', chance: morning ? 0.5 : lit * 0.5, glow: G1 });
  // the bell tower, its hands on nothing
  const tx = 292, tw = morning ? '#77698c' : '#171738', td = morning ? '#5e5276' : '#101029', te = morning ? '#cdb6b4' : '#3b3b74'; P(tx, 84, 26, 150, tw); P(tx + 19, 84, 7, 150, td); P(tx, 84, 1, 150, te); P(tx - 4, 80, 34, 5, tw); P(tx - 4, 80, 34, 1, te); P(tx - 3, 122, 32, 3, tw); P(tx - 3, 122, 32, 1, te);
  for (let r = 0; r < 30; r++) { const w = 32 * (1 - r / 31); P(tx + 13 - w / 2, 79 - r, w, 1, r % 5 === 4 ? td : tw); P(tx + 13 - w / 2, 79 - r, 1, 1, te); } P(tx + 12, 42, 2, 8, tw);
  P(tx + 6, 90, 14, 24, morning ? '#d9c0ac' : '#0a0a1c'); P(tx + 6, 90, 14, 2, td); for (const [y, w] of [[96, 4], [97, 6], [98, 6], [99, 6], [100, 8], [101, 8], [102, 10]]) P(tx + 13 - w / 2, y, w, 1, morning ? '#8a6a34' : '#4a3d2e'); P(tx + 12, 103, 2, 2, '#2a2020');
  pixelOval(q, tx + 13, 138, 9, 9, te); pixelOval(q, tx + 13, 138, 7, 7, morning ? '#fff4dc' : '#b9b4c8'); for (let i = 0; i < 12; i++) P(tx + 13 + Math.sin(i * 0.5236) * 6 - 0.5, 138 - Math.cos(i * 0.5236) * 6 - 0.5, 1, 1, '#2a2438'); if (morning) { P(tx + 13, 133, 1, 6, '#2a2438'); P(tx + 9, 138, 5, 1, '#2a2438'); }
  const G2 = []; titleTown(q, { y: 246, seed: 57, h: [24, 40], wall: morning ? '#9a6f58' : '#17173a', roof: morning ? '#a84c3c' : '#10112c', edge: morning ? '#ffcf9a' : '#3b3b74', dim: morning ? '#54404a' : '#0c0c22', lit: '#ffb95a', chance: morning ? 0.62 : lit, glow: G2 });
  P(0, 246, VW, 24, morning ? '#8a6a54' : '#0e0f26'); P(0, 246, VW, 1, morning ? '#d9b48c' : '#2c2d5a'); for (let i = 0; i < 60; i++) P(hash(i, 91) * VW, 249 + hash(i, 92) * 18, 4 + hash(i, 93) * 5, 1, morning ? '#7a5b48' : '#17183a');
  for (const [x, y] of G1) glow(x, y, 9, '#ffb95a', morning ? 0.12 : 0.34); for (const [x, y] of G2) glow(x, y, 11, '#ffb95a', morning ? 0.14 : 0.42);
  // the roof in front, its tiles warm where the flame shines
  for (let r = 0; r < 10; r++) for (let i = -1; i < 20; i++) {
    const y = SEAT.y + 1 + r * 8, left = SEAT.x - 88 - r * 5, x = left + 4 + i * 12 + (r % 2) * 6; if (x + 11 < left || x > VW) continue;
    const d = Math.hypot((x + 6 - SEAT.x) * 0.82, (y - SEAT.y) * 1.3), k = morning ? 0.35 + 0.25 * clamp(1 - (x - left) / 160, 0, 1) : clamp(1 - d / 96, 0, 1) ** 1.25, n = hash(i, r + 101) * 0.12, base = mixHex(morning ? '#8a3c34' : '#17152f', morning ? '#f0a070' : '#d9824a', clamp(k * 0.8 + n * (k + 0.25), 0, 1)), x0 = Math.max(left, x);
    if (x < left - 3) continue; P(x0, y, x + 11 - x0, 8, base); P(x0, y, x + 11 - x0, 1, mixHex(base, '#000000', 0.42)); P(x0, y + 6, x + 11 - x0, 1, mixHex(base, '#ffe0b0', 0.1 + k * 0.28)); P(x + 11, y, 1, 8, mixHex(base, '#000000', 0.5)); P(x + 1, y + 7, 9, 1, mixHex(base, '#000000', 0.12)); P(x, y + 7, 1, 1, mixHex(base, '#000000', 0.5)); P(x + 10, y + 7, 1, 1, mixHex(base, '#000000', 0.5));
  }
  for (let r = 0; r < 74; r++) P(SEAT.x - 90 - Math.floor(r * 0.63), SEAT.y + r, 4, 1, r % 9 === 8 ? (morning ? '#5e2a28' : '#0a0a1c') : morning ? '#d98a62' : mixHex('#23214a', '#8a5a4a', clamp(1 - r / 40, 0, 1) * 0.3)); // the gable's edge
  for (let x = SEAT.x - 92; x < VW; x += 13) { const k = morning ? 0.55 : clamp(1 - Math.abs(x + 6 - SEAT.x) / 84, 0, 1) ** 1.2, b = mixHex(morning ? '#9a463a' : '#1d1a3a', morning ? '#ffb98a' : '#f0a060', k * 0.85); P(x, SEAT.y - 4, 13, 7, INK.o); P(x + 1, SEAT.y - 3, 11, 5, b); P(x + 1, SEAT.y - 3, 11, 1, mixHex(b, '#fff0cc', 0.2 + k * 0.4)); P(x + 1, SEAT.y + 1, 11, 1, mixHex(b, '#000000', 0.3)); } // the ridge
  Title.key = key; return (Title.back = c);
}
function titleChimney(morning) { // in front of 顽影
  const x = 446, y = 158, h = 40; R(x - 1, y - 1, 24, h + 2, INK.o);
  for (let r = 0; r < 8; r++) for (let i = -1; i < 3; i++) { const bx = x + i * 9 + (r % 2) * 4, x0 = Math.max(x, bx), x1 = Math.min(x + 22, bx + 8); if (x1 <= x0) continue; const k = morning ? 0.6 : clamp(1 - (x0 - x) / 30, 0, 1) * 0.62; R(x0, y + r * 5, x1 - x0, 4, mixHex(morning ? '#8a5144' : '#1f1c3c', morning ? '#d99a78' : '#a8604a', k + hash(i, r) * 0.12)); }
  R(x - 3, y - 6, 28, 7, INK.o); R(x - 2, y - 5, 26, 5, morning ? '#b07a62' : '#3a2f4c'); R(x - 2, y - 5, 26, 1, morning ? '#ffdcb8' : '#a8705a'); R(x + 2, y - 6, 18, 1, '#0b0814');
}
// 影冠: once an ending has been finished in 困难, a little dark crown with a crimson edge sits on the ridge left of the wick,
// and one of its four gems is lit for each such ending (t the lit tips, e the edge, d the dark metal)
const TITLE_CROWN = ['.......t.......',
  't.....ede.....t',
  'ee....ede....ee',
  'ede..eddde..ede',
  'eddeedddddeedde',
  'eddddddddddddde',
  'eeeeeeeeeeeeeee',
  'eddddddddddddde',
  'eddddddddddddde',
  'eeeeeeeeeeeeeee'];
const TITLE_CROWN_AT = { x: SEAT.x - 56, y: SEAT.y - 14 }; // its top left: it stands on the ridge
function titleCrown(x, y, gems, morning) {
  const C = { t: morning ? '#e2647c' : '#f0687f', e: morning ? '#a21d38' : '#b82843', d: morning ? '#2c1330' : '#25112f' };
  const each = f => TITLE_CROWN.forEach((row, dy) => [...row].forEach((c, dx) => { if (c !== '.') f(x + dx, y + dy, c); }));
  each((px, py) => R(px - 1, py - 1, 3, 3, INK.o)); each((px, py, c) => R(px, py, 1, 1, C[c])); // a line round it, then itself
  for (let i = 0; i < 4; i++) { // the gems: dull until an ending lights them
    const gx = x + 2 + i * 3, lit = i < gems;
    R(gx, y + 7, 2, 2, lit ? '#ff7a2a' : morning ? '#5e2c46' : '#512747'); if (lit) { R(gx, y + 7, 2, 1, '#ffc25a'); R(gx, y + 7, 1, 1, '#fff6d8'); }
  }
}
// one end of the scarf, streaming in the wind
function titleScarf(x, y, len, w, ph, morning) {
  const t = Title.t, at = i => y + Math.sin(t * 0.055 - i * 0.16 + ph) * i * 0.14 - i * (morning ? 0.04 : 0.16), col = ['#5e1424', '#a02a34', '#dc4a40'];
  for (let i = 0; i < len; i++) { const ww = w * (1 - i / len * 0.35); R(x + i, at(i) - 1, 2, ww + 2, INK.o); }
  for (let i = 0; i < len - 1; i++) { const ww = w * (1 - i / len * 0.35), f = Math.cos(t * 0.055 - i * 0.16 + ph); R(x + i, at(i), 1, ww, f > 0.35 ? col[2] : f > -0.45 ? col[1] : col[0]); if (f > 0.7) R(x + i, at(i), 1, 1, '#ff8a5a'); if (i > len - 7 && i % 2) R(x + i, at(i) + ww - 1, 1, 2, col[0]); }
}
function drawTitle() {
  const M = Meta.data, morning = G.morning, T0 = Title, t = T0.t, lit = clamp(0.05 + M.lit_lamp_ids.length * 0.012 + M.unlocked_endings.length * 0.07, 0, 0.45), F = flamePalette('#FFB347');
  const glow = (x, y, r, col, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore(); };
  ctx.globalAlpha = 1; ctx.drawImage(titleBack(morning, Math.round(lit * 20) / 20), 0, 0);
  if (!morning) { // stars that breathe, and now and then one that falls
    for (let i = 0; i < 22; i++) { const x = Math.round(hash(i, 84) * VW), y = Math.round(hash(i, 85) * 130), k = Math.sin(t * 0.03 + i * 2.1); if (k > 0.2) { ctx.globalAlpha = (k - 0.2) * 0.9; R(x, y, 1, 1, '#ffffff'); if (k > 0.86) { R(x - 1, y, 3, 1, '#cfd6ff'); R(x, y - 1, 1, 3, '#cfd6ff'); } } }
    const s = t % 900; if (s < 34) { const n = Math.floor(t / 900), x = 150 + hash(n, 86) * 200 + s * 4, y = 16 + hash(n, 87) * 40 + s * 1.3; for (let i = 0; i < 12; i++) { ctx.globalAlpha = (1 - i / 12) * Math.sin(s / 34 * Math.PI); R(x - i * 3, y - i, 3, 1, '#fff6dc'); } } ctx.globalAlpha = 1;
  }
  for (let i = 0; i < 26; i++) { const k = ((t * 0.0016 + i / 26) % 1), y = 47 - k * 46; ctx.globalAlpha = (1 - k) * (morning ? 0.4 : 0.3); R(62 + Math.sin(k * 9 - t * 0.012) * (2 + k * 9) + k * 16, y, 2 + k * 4, 2, morning ? '#f4eee6' : '#8f8bb8'); } ctx.globalAlpha = 1; // the great candle still smokes a little
  // down in the street: people of wax, and something that watches them; by morning they are awake
  const FOLKS = [[22, 'man', 1], [118, 'woman', 2], [138, 'girl', 0], [204, 'elder', 1], [252, 'boy', 1]];
  for (const [i, [x, who, v]] of FOLKS.entries()) { if (!morning) ctx.globalAlpha = 0.62; drawFolk(ctx, x, 260 - (i % 2) * 5, who, v, morning ? (i % 2 ? 'cheer' : 'stand') : 'wax', i % 2 ? -1 : 1, morning ? t * 0.09 + i : i); ctx.globalAlpha = 1; }
  if (!morning) for (let i = 0; i < 4; i++) { const s = (t + i * 170) % 620, x = [76, 168, 226, 6][i], y = [240, 236, 243, 236][i]; if (s < 300 && s % 130 > 7) { ctx.globalAlpha = Math.min(1, s / 40, (300 - s) / 40) * 0.8; R(x, y, 2, 3, '#b39af0'); R(x + 6, y, 2, 3, '#b39af0'); } } ctx.globalAlpha = 1;
  // 顽影 comes up from behind the chimney, laughs, and is gone
  const up = Math.max(0, T0.kid); if (up > 0) { const h = Math.round(14 * Math.min(1, up / 20, (170 - up) / 14)); ctx.save(); ctx.beginPath(); ctx.rect(430, 100, 50, 53); ctx.clip(); if (h > 0) drawKid({ kind: 'chime', x: 457, y: 166 - h, hop: 0, face: -1, pose: up > 60 && up < 130 ? 'giggle' : 'idle', state: 'play', t: 0, blocks: [] }, 0); ctx.restore(); }
  titleChimney(morning);
  const gems = Math.min(4, M.hard_endings.length); if (gems) titleCrown(TITLE_CROWN_AT.x, TITLE_CROWN_AT.y, gems, morning);
  // the wick
  const hop = Math.round(Math.abs(Math.sin(Math.min(1, T0.hop / 24) * Math.PI)) * 9), breath = Math.sin(t * 0.045) * 0.6, x = SEAT.x, y = SEAT.y - 57 - hop, cx = x - 32, flick = Math.sin(t * 0.31) * 1.4 + Math.sin(t * 0.47) * 0.8;
  if (!morning) glow(x, y + 12, 128 + flick * 2 + T0.flare * 26, '#ff9a3d', 0.34 + T0.flare * 0.12);
  titleScarf(x + 12, y + 41, 56, 6, 0, morning); titleScarf(x + 11, y + 44, 40, 5, 1.7, morning);
  ctx.drawImage(heroArt(morning), cx, y);
  const near = T0.at || [230, 150], a = Math.atan2(near[1] - (y + 30), near[0] - x), dx = Math.round(Math.cos(a) * 2 - 1), dy = Math.round(Math.sin(a) * 1.4), blink = t % 230 < 7 || (t % 1100 > 40 && t % 1100 < 47), happy = T0.hop > 0 || morning;
  for (const s of [22, 37]) { const ex = cx + s + dx, ey = y + 27 + dy;
    if (happy || blink) { if (happy) { R(ex, ey + 3, 1, 2, '#3a1a22'); R(ex + 1, ey + 2, 3, 1, '#3a1a22'); R(ex + 4, ey + 3, 1, 2, '#3a1a22'); } else R(ex, ey + 4, 5, 1, '#3a1a22'); }
    else { R(ex, ey, 5, 8, '#3a1a22'); R(ex + 1, ey - 1, 3, 10, '#3a1a22'); R(ex + 1, ey + 4, 3, 3, '#8a4a2c'); R(ex + 1, ey + 1, 2, 2, '#ffffff'); R(ex + 3, ey + 5, 1, 1, '#ffd9a0'); } }
  R(cx + 18 + dx, y + 36, 4, 2, '#f0a890'); R(cx + 42 + dx, y + 36, 4, 2, '#f0a890'); if (happy) { R(cx + 29 + dx, y + 36, 6, 1, '#7a3a34'); R(cx + 30 + dx, y + 37, 4, 1, '#c8604e'); } else R(cx + 30 + dx, y + 37, 4, 1, '#8a4a40');
  // its hands: on the ridge, or in the air
  const wave = T0.hop > 0, lh = wave ? [x - 25, y + 30 + Math.sin(t * 0.5) * 3] : [x - 19, y + 53 + breath * 0.4], rh = wave ? [x + 25, y + 30 - Math.sin(t * 0.5) * 3] : [x + 20, y + 53 + breath * 0.4];
  for (const [sx, [hx, hy]] of [[x - 12, lh], [x + 13, rh]]) { drawLimb(ctx, sx, y + 47, hx, hy, 3, '#d3b594', '#efdbb6'); pixelOval(ctx, hx, hy, 3.6, 3, INK.o); pixelOval(ctx, hx, hy, 2.6, 2, '#efdbb6'); R(hx - 1, hy - 1, 2, 1, '#fffaf0'); }
  if (morning) { for (let i = 0; i < 20; i++) { const k = (t * 0.003 + i / 20) % 1; ctx.globalAlpha = (1 - k) * 0.75; R(x + Math.sin(k * 8 - t * 0.02) * (1 + k * 5) + k * 6, y + 1 - k * 40, 1 + k * 2, 2, '#ffffff'); } ctx.globalAlpha = 1; } // put out, a thread of smoke
  else {
    const h = 25 + flick * 1.6 + T0.flare * 12; drawFlame(ctx, x + 0.5, y + 5, h, 14 + T0.flare * 3, 3 + Math.sin(t * 0.04) * 2, F, 1.3);
    for (let i = 0; i < 9; i++) { const k = (t * 0.006 + i / 9) % 1; ctx.globalAlpha = (1 - k) * 0.95; R(x + Math.sin(i * 2.7 + k * 6) * 7 + k * 34, y - 12 - k * 62, k < 0.4 ? 2 : 1, k < 0.4 ? 2 : 1, k < 0.3 ? F[2] : F[1]); } ctx.globalAlpha = 1;
    glow(x, y + 1, 40 + T0.flare * 10, '#ffcf80', 0.42);
  }
}
function tickTitle() {
  const T0 = Title; T0.t++; T0.flare += ((T0.hot ? 1 : 0) - T0.flare) * 0.14; if (T0.hop > 0) T0.hop--; if (T0.kid > 0) T0.kid--; else if (T0.t % 760 === 420) T0.kid = 170;
}
// the pointer, in the picture's own pixels; a touch on the wick or on 顽影
function titlePoint(e) { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * VW, (e.clientY - r.top) / r.height * VH]; }
(() => {
  const ov = byId('ov-title'), start = byId('btn-start');
  ov.addEventListener('pointermove', e => { Title.at = titlePoint(e); }); ov.addEventListener('pointerleave', () => { Title.at = null; });
  ov.addEventListener('pointerdown', e => {
    if (e.target.closest('button, details')) return; const [x, y] = titlePoint(e);
    if (Math.abs(x - SEAT.x) < 30 && y > SEAT.y - 88 && y < SEAT.y + 12) { Title.hop = 24; Sfx.play('boing'); } else if (Title.kid > 14 && Math.abs(x - 457) < 14 && y > 132 && y < 158) { Title.kid = 14; Sfx.play('clink'); }
  });
  start.addEventListener('pointerenter', () => { Title.hot = true; }); start.addEventListener('pointerleave', () => { Title.hot = false; });
})();
