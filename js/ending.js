'use strict';
// ---- endings, simple version: one still picture each, painted once (animation can come later) ----
// 孤焰新王 cuts to a second picture for its last line (a thousand years later), and every ending closes on the altar.
const ecv = document.getElementById('ending-cv'), ectx = ecv.getContext('2d');
const EW = 480, EH = 200, STREET = 170;
const CODA_SHOT = { lone_king: 'thousand_years' };
const E = (x, y, w, h, c) => { ectx.fillStyle = c; ectx.fillRect(Math.round(x), Math.round(y), w, h); };
const runFlame = fallback => (G.run ? flameColor(G.run) : fallback);
function eGlow(x, y, r, col, a) {
  const [cr, cg, cb] = hexRGB(col), g = ectx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${cr},${cg},${cb},${a})`); g.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
  ectx.fillStyle = g; ectx.fillRect(x - r, y - r, r * 2, r * 2);
}
function eShape(col, pts) { ectx.fillStyle = col; ectx.beginPath(); ectx.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) ectx.lineTo(pts[i], pts[i + 1]); ectx.closePath(); ectx.fill(); }
// a flame as three nested teardrops (outer, middle, core)
function eFlame(x, base, h, w, F) {
  for (const [k, c] of [[1, F[0]], [0.68, F[1]], [0.36, F[2]]]) {
    const hh = h * k, ww = w * k;
    ectx.fillStyle = c; ectx.beginPath(); ectx.moveTo(x, base - hh);
    ectx.quadraticCurveTo(x + ww, base - hh * 0.35, x, base); ectx.quadraticCurveTo(x - ww, base - hh * 0.35, x, base - hh); ectx.fill();
  }
}
function eDisc(x, y, r, col) { ectx.fillStyle = col; ectx.beginPath(); ectx.arc(x, y, r, 0, Math.PI * 2); ectx.fill(); }
// a sky from top to bottom through the given stops; stars thin out toward the horizon
function eSky(stops, stars = 0, starA = 1) {
  const g = ectx.createLinearGradient(0, 0, 0, EH); for (const [k, c] of stops) g.addColorStop(k, c);
  ectx.fillStyle = g; ectx.fillRect(0, 0, EW, EH);
  for (let i = 0; i < stars; i++) { ectx.globalAlpha = (0.3 + hash(i, 4) * 0.6) * (1 - hash(i, 2) * 0.6) * starA; E(hash(i, 1) * EW, hash(i, 2) * 110, hash(i, 3) < 0.15 ? 2 : 1, 1, '#f3e6c8'); }
  ectx.globalAlpha = 1;
}
// far hills with a fringe of trees: 雨之森 beyond the town
function eHills(base, amp, col, seed = 0) {
  for (let x = 0; x < EW; x += 2) {
    const top = base - amp * (0.55 + 0.3 * Math.sin(x * 0.012 + seed) + 0.15 * Math.sin(x * 0.037 + seed * 2)) - (x % 10 < 6 ? 2 : 0);
    E(x, top, 2, EH - top, col);
  }
}
// a row of little houses standing on the street; win(i, k) is the colour of house i's window k, or nothing for a dark one
function eTown(wall, roof, win, seed = 0) {
  const out = []; out.wins = [];
  for (let x = -8, i = 0; x < EW; i++) {
    const w = 28 + Math.round(hash(i, 41 + seed) * 14), h = 24 + Math.round(hash(i, 42 + seed) * 22), top = STREET - h, peak = top - 9 - Math.round(hash(i, 43 + seed) * 5);
    if (hash(i, 44 + seed) < 0.45) E(x + w - 10, peak - 1, 4, top - peak + 1, roof); // a chimney, behind the roof
    E(x, top, w, h, wall);
    eShape(roof, [x - 3, top + 1, x + w / 2, peak, x + w + 3, top + 1]);
    const cols = w > 34 ? 3 : 2, rows = h > 36 ? 2 : 1;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const col = win(i, r * cols + c), wx = x + Math.round((c + 0.5) * w / cols) - 2, wy = top + 6 + r * 13;
      if (col) { E(wx, wy, 5, 6, col); out.wins.push({ x: wx, y: wy, col }); }
    }
    out.push({ x, w, top, peak, cx: x + w / 2 });
    x += w + 3 + Math.round(hash(i, 45 + seed) * 9);
  }
  return out;
}
function eStreet(c, edge) { E(0, STREET, EW, EH - STREET, c); E(0, STREET, EW, 2, edge || mixHex(c, '#ffffff', 0.12)); }
// 风之钟楼: a tall tower with the bell hanging in its open top; `ring` draws the sound going out
function eTower(x, col, opening, ring = 0) {
  const b = STREET;
  E(x, b - 118, 26, 118, col); E(x - 6, b - 122, 38, 4, col);
  E(x + 1, b - 146, 24, 24, col); E(x + 4, b - 142, 7, 15, opening); E(x + 15, b - 142, 7, 15, opening);
  E(x + 9, b - 139, 8, 7, '#7a6440'); E(x + 8, b - 133, 10, 2, '#7a6440'); // the bell between the arches
  eShape(col, [x - 3, b - 145, x + 13, b - 168, x + 29, b - 145]);
  E(x + 8, b - 104, 10, 10, opening); E(x + 12, b - 102, 2, 6, col); // the water clock's little window
  if (ring) {
    ectx.strokeStyle = `rgba(255,244,214,${ring})`; ectx.lineWidth = 1;
    for (const r of [22, 34, 48]) for (const s of [-1, 1]) { ectx.beginPath(); ectx.arc(x + 13, b - 136, r, s < 0 ? Math.PI * 0.8 : -Math.PI * 0.2, s < 0 ? Math.PI * 1.2 : Math.PI * 0.2); ectx.stroke(); }
  }
}
// the wick, as it is in the game (sprites.js). `flame` 0 is put out (a thread of smoke instead)
function eWick(x, y, col, flame = 1, o = {}) {
  const cx = x + 5, F = flamePalette(col), P = Object.assign({ dy: 0, lean: 0, sx: 1, sy: 1, footB: [-3, 0], footF: [3, 0], handB: [-6, -5], handF: [6, -5], eyes: 'open', look: 0, turn: 1 }, o.pose);
  if (flame > 0) eGlow(cx, y - 18, 46 * flame, col, 0.4);
  if (!o.noTail) { const c = scarfOf(G.run); for (const [i, [dx, dy]] of [[-5, -7], [-8, -7], [-11, -6], [-14, -7], [-17, -6]].entries()) { E(cx + dx * (o.face || 1) - 1, y + dy - 1, 4, 4, INK.o); } for (const [i, [dx, dy]] of [[-5, -7], [-8, -7], [-11, -6], [-14, -7], [-17, -6]].entries()) E(cx + dx * (o.face || 1), y + dy, 3, 2, i > 2 ? c[2] : c[1]); }
  drawWick(ectx, cx, y, P, { face: o.face || 1, F, flame: flame > 0 ? { h: 4 + 9 * flame, w: 4 + 4 * flame, lean: o.lean || 0 } : null, still: true, seed: 1 });
  if (!(flame > 0)) for (let i = 0; i < 11; i++) { ectx.globalAlpha = 0.6 - i * 0.05; E(cx + Math.round(Math.sin(i * 0.9) * 1.8), y - 23 - i * 2, 1, 2, '#f2eef2'); }
  ectx.globalAlpha = 1;
}
// the ash heap on the altar, one layer per run in that run's fire; `blown` scatters it in the morning wind
function eAltar(stone, edge, foot) { E(196, 150, 88, 16, stone); E(196, 150, 88, 1, edge); E(204, 166, 72, 34, foot); }
function eHeap(blown) {
  const M = Meta.data, cols = [...M.ash_colors, flameColor(G.run)].slice(-10), n = Math.min(M.run_count + 1, 10), base = blown ? '#8e8894' : '#5e5a64';
  E(214, 148, 52, 2, base);
  const left = blown ? Math.min(n, 2) : n; // in the wind only the bottom of the heap is left
  for (let i = 0; i < left; i++) { const w = 48 - i * 4, col = cols[cols.length - n + i] || '#8e8894'; E(240 - w / 2 + (blown ? i * 3 : 0), 146 - i * 2, w, 2, mixHex(col, base, 0.6)); }
  return 144 - (left - 1) * 2;
}

const PAINT_END = {
  // 分火: the night is still there, but every window has a lamp; golden sparks still drift down over the town
  starfire() {
    eSky([[0, '#06050e'], [0.6, '#131a2c'], [1, '#222538']], 70);
    eHills(128, 22, '#0d1420', 1);
    const town = eTown('#1d1a26', '#15121c', (i, k) => (hash(i, k + 50) < 0.92 ? '#FFD166' : null));
    for (const w of town.wins) eGlow(w.x + 2, w.y + 3, 13, '#FFD166', 0.3);
    // the child's house, and the child at the window with a lamp held in both hands
    const hx = 210, top = 98, wall = '#2a2433';
    E(hx, top, 60, STREET - top, wall); E(hx + 50, top, 10, STREET - top, '#1f1a28'); for (let r = 0; r < 20; r++) { const w = 70 - r * 3.4; E(hx + 30 - w / 2, top - r, w, 1, r % 4 === 0 ? '#100d16' : '#1c1724'); } E(hx + 43, top - 22, 6, 12, '#1c1724');
    eGlow(240, top + 26, 60, '#FFD166', 0.42);
    E(hx + 14, top + 7, 32, 32, '#4a3626'); E(hx + 16, top + 9, 28, 28, '#d99a52'); E(hx + 16, top + 9, 28, 9, '#e8b064'); E(hx + 40, top + 9, 4, 28, '#b87a42');
    ectx.save(); ectx.beginPath(); ectx.rect(hx + 16, top + 9, 28, 28); ectx.clip(); eGlow(hx + 38, top + 28, 22, '#fff2b0', 0.8); SPR.draw(ectx, 'p-girl', hx + 27, top + 45, { skin: FOLK.girl.skins[0] }); SPR.draw(ectx, 'f-happy', hx + 28, top + 31, {}); ectx.restore();
    SPR.draw(ectx, 'k-lantern', hx + 39, top + 25, {}); eGlow(hx + 39, top + 32, 12, '#fff2b0', 0.55); // the lamp in her hands
    E(hx + 12, top + 37, 36, 3, '#6a4a30'); E(hx + 12, top + 37, 36, 1, '#a87a48'); for (const x of [hx + 6, hx + 44]) { E(x - 1, top + 45, 12, 13, '#4a3626'); E(x, top + 46, 10, 11, '#ffd98a'); E(x + 4, top + 46, 1, 11, '#4a3626'); E(x, top + 51, 10, 1, '#4a3626'); }
    E(hx + 24, STREET - 18, 12, 18, '#120f18'); E(hx + 33, STREET - 10, 1, 2, '#ffd98a');
    for (const [x, who, v, f] of [[42, 'elder', 0, 1], [70, 'boy', 1, -1], [132, 'woman', 0, 1], [150, 'girl', 2, -1], [320, 'man', 1, 1], [344, 'lady', 0, -1], [424, 'granny', 1, 1], [446, 'youth', 1, -1]]) { eGlow(x, STREET - 12, 26, '#FFD166', 0.35); drawFolk(ectx, x, STREET + 5, who, v, f > 0 ? 'cheer' : 'stand', f, x); }
    eStreet('#141019', '#2a2534');
    for (let i = 0; i < 110; i++) { // the sparks
      const x = hash(i, 61) * EW, y = hash(i, 62) * 158, big = hash(i, 64) < 0.15;
      ectx.globalAlpha = 0.35 + hash(i, 63) * 0.65;
      E(x, y - 3, 1, 3, '#a8742a'); E(x, y, big ? 2 : 1, big ? 2 : 1, big ? '#fff2b0' : '#FFD166');
      if (big) eGlow(x + 1, y + 1, 7, '#FFD166', 0.5);
    }
    ectx.globalAlpha = 1;
  },
  // 吞火: a glare as white as day from the new great candle, nailed high in the sky (with your face on it); everyone kneels
  lone_king() {
    const col = runFlame('#EF476F'), F = flamePalette(col), cx = 240;
    eSky([[0, '#2a1c2c'], [0.3, '#e8cdb6'], [1, '#fff4e2']]);
    eGlow(cx, 40, 320, '#fff6e6', 0.85);
    ectx.fillStyle = 'rgba(255,240,220,0.16)';
    for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2 + 0.1; ectx.beginPath(); ectx.moveTo(cx, 18); ectx.lineTo(cx + Math.cos(a - 0.04) * 520, 18 + Math.sin(a - 0.04) * 520); ectx.lineTo(cx + Math.cos(a + 0.04) * 520, 18 + Math.sin(a + 0.04) * 520); ectx.fill(); }
    // the candle, on an iron spike in the middle of the sky, with the wick's own face
    eShape('#4a3a36', [cx - 4, 102, cx + 4, 102, cx, 124]); E(cx - 13, 98, 26, 4, '#4a3a36'); E(cx - 13, 98, 26, 1, '#8a6a5a');
    eGlow(cx, 26, 90, col, 0.75); drawFlame(ectx, cx, 37, 36, 22, 2, F, 1); E(cx - 1, 34, 2, 6, '#2a1f3d');
    ectx.drawImage(bustOf('king'), cx - 32, 34);
    for (const s of [-1, 1]) { const x = cx + s * 9; E(x - 3, 66, 6, 9, '#3a2630'); E(x - 2, 65, 4, 11, '#3a2630'); E(x + (s < 0 ? 0 : -1), 67, 2, 3, mixHex(col, '#ffffff', 0.6)); E(x - 1, 77, 2, 9 + s * 3, '#fffaf0'); E(x - 1, 86 + s * 3, 2, 1, '#d3b594'); } E(cx - 3, 83, 6, 1, '#8a6a5a'); // eyes that see everything and are looking at nothing; wax runs from them
    // the town bleached by the light, everyone out in the street
    eTown('#eadcc4', '#cdb498', () => '#7a6a5c', 3);
    eStreet('#d6c3a4', '#efe2ca');
    const who = ['man', 'woman', 'elder', 'lady', 'youth', 'girl', 'boy']; // everyone on their knees, with a long shadow behind them
    for (let i = 0; i < 12; i++) { const x = 16 + i * 40 + hash(i, 71) * 10, f = x < cx ? 1 : -1, bow = hash(i, 72) > 0.62, y = STREET + 4 + (i % 2) * 5; E(x - (f > 0 ? 24 : -2), y, 22, 1, '#a58f70'); drawFolk(ectx, x, y, who[i % 7], i % 3, bow ? 'bow' : 'kneel', f, i); }
  },
  // a thousand years later: the new great candle has burnt down to a stub, and a small match pulls a new wick out of its heart
  thousand_years() {
    const cx = 240, top = STREET - 40;
    eSky([[0, '#040309'], [0.65, '#120b14'], [1, '#2b1517']], 40, 0.5);
    eHills(136, 18, '#0d0b10', 2);
    eTown('#17141c', '#110f15', () => null, 9);
    eStreet('#100d12', '#1e1a22');
    for (let i = 0; i < 9; i++) { const x = 20 + i * 52 + hash(i, 74) * 20; if (Math.abs(x - cx) > 76) { ectx.globalAlpha = 0.72; drawFolk(ectx, x, STREET + 3, ['man', 'woman', 'elder', 'girl', 'lady', 'boy', 'youth', 'granny', 'man'][i], 0, 'wax', i % 2 ? 1 : -1); ectx.globalAlpha = 1; } }
    eGlow(cx + 21, top - 10, 110, '#ff7a3d', 0.32);
    ectx.fillStyle = '#b9ab8c'; ectx.beginPath(); ectx.ellipse(cx, STREET - 1, 80, 6, 0, 0, Math.PI * 2); ectx.fill(); // the pool of wax
    pixelOval(ectx, cx - 6, STREET - 2, 66, 4, '#d6c9aa'); drawWaxColumn(ectx, cx - 48, top, 96, 40, ['#4a3b36', '#6e5a4c', '#957e68', '#b7a184', '#d3bf9c'], { seed: 75, runs: 12, len: 30, rim: 0 });
    // the new wick, eyes still shut, half pulled up out of the heart of the wax
    pixelOval(ectx, cx, top, 49, 4, '#d8c6a2'); pixelOval(ectx, cx, top, 42, 3, '#6a5848');
    SPR.draw(ectx, 'wick', cx - 22, top + 4, { skin: null }); SPR.draw(ectx, 'eyes-shut', cx - 21, top - 5, {}); E(cx - 23, top - 17, 2, 4, '#3a2630');
    ectx.save(); ectx.beginPath(); ectx.rect(cx - 50, top + 1, 100, 8); ectx.clip(); pixelOval(ectx, cx, top, 49, 5, '#cdb998'); ectx.restore(); E(cx - 40, top + 2, 64, 1, '#e6d6b4'); // the rim, in front of it
    drawFlame(ectx, cx + 26, top - 1, 9, 6, 2, ['#c0402f', '#ffb347', '#fff2b0'], 3); eGlow(cx + 26, top - 4, 18, '#ffb347', 0.5); // the last of its flame
    // the match on the rim, just like the one in the prologue (and not yet burnt), both hands on the new wick's string
    const mx = cx + 4, my = top + 1, young = { key: 'match-young', of: (ch, c) => ({ 5: '#5a3440', 6: '#84505a', 7: '#b07a7c', 9: '#8a5a34', 0: '#c98a4c' }[ch] || c) };
    SPR.draw(ectx, 'match', mx, my, { flip: true, skin: young }); SPR.draw(ectx, 'match-eyes', mx - 2, my - 18, { flip: true, skin: '#2a1a1e' });
    for (const dy of [-13, -10]) { drawLimb(ectx, mx - 4, my + dy, cx - 19, my + dy - 4, 2, '#b98a52', '#e0b478'); SPR.draw(ectx, 'match-hand', cx - 20, my + dy - 4, {}); }
  },
  // 守火: the sky going pale over the bell tower; the street lamps go out one by one, and you walk on into the day
  daybreak() {
    const col = runFlame('#4CC9F0');
    eSky([[0, '#1c2747'], [0.45, '#56688f'], [0.8, '#d8ccbe'], [1, '#f4dab2']], 40, 0.35);
    eGlow(380, STREET - 10, 210, '#ffe7b8', 0.6);
    eHills(STREET - 14, 18, '#3c4762', 3);
    eTower(56, '#262c44', '#8c94ae');
    eStreet('#2a2e44', '#6b7290');
    for (let i = 0; i < 5; i++) { // fainter toward the light; the last one is already out
      const x = 128 + i * 72, k = 1 - i * 0.26;
      E(x, STREET - 34, 2, 34, '#1d2132'); E(x - 3, STREET - 41, 8, 7, '#1d2132');
      E(x - 2, STREET - 40, 6, 5, k > 0 ? mixHex('#3a3f55', '#ffd27a', k) : '#3a3f55');
      if (k > 0) eGlow(x + 1, STREET - 38, 30 * k, '#ffd27a', 0.35 * k);
      else for (let j = 0; j < 5; j++) { ectx.globalAlpha = 0.5 - j * 0.09; E(x + 1 + (j % 2), STREET - 44 - j * 2, 1, 2, '#9aa0b4'); }
      ectx.globalAlpha = 1;
    }
    eWick(300, STREET + 1, col, 0.5, { pose: { footB: [-5, -2], footF: [4, 0], handB: [-6, -7], handF: [7, -6], eyes: 'happy' }, lean: -2 });
    for (let i = 0; i < 5; i++) E(278 - i * 13, STREET + 3 + (i % 2), 3, 1, '#3f4664'); // its footprints
  },
  // 第零次黎明: the sun comes up over the town; the bell rings, people wake, the child flies the paper kite from a roof,
  // and on the bell tower the wick sits with its flame put out
  dawn_zero() {
    eSky([[0, '#5d8fd0'], [0.45, '#a9bfe2'], [0.78, '#ffd9a8'], [1, '#ffbf80']]);
    eGlow(330, STREET - 52, 190, '#fff0c8', 0.75);
    eDisc(330, STREET - 52, 22, '#fff6dc');
    for (const [y, x, w] of [[46, 150, 90], [62, 330, 120], [92, 40, 70], [80, 400, 60]]) { ectx.globalAlpha = 0.6; E(x, y, w, 3, '#ffe9d6'); E(x + 12, y - 2, w - 30, 2, '#fff4e8'); }
    ectx.globalAlpha = 1;
    eHills(STREET - 26, 16, '#9aa6bc', 5);
    const town = eTown('#9a7458', '#b0503f', (i, k) => (hash(i, k + 80) < 0.35 ? '#ffe6b0' : '#4a3a34'), 7);
    for (const w of town.wins) if (w.col !== '#4a3a34') eGlow(w.x + 2, w.y + 3, 8, '#fff0c8', 0.35); // windows catching the sun
    const hx = 176, top = 118; // the child's house, with a flat roof to run up onto
    E(hx, top, 44, STREET - top, '#a8805e'); E(hx - 2, top - 3, 48, 3, '#7a5a46'); E(hx + 8, top + 10, 6, 8, '#ffe6b0'); E(hx + 30, top + 10, 6, 8, '#ffe6b0'); E(hx + 17, STREET - 16, 9, 16, '#5a4032');
    eTower(30, '#5a5470', '#ffe2b8', 0.6);
    eWick(53, STREET - 121, '#4CC9F0', 0, { pose: { footB: [2, 1], footF: [7, 1], eyes: 'happy' } }); // on the ledge, facing the sun
    eStreet('#7a6450', '#a88a6a');
    for (const [x, who, v, pose, f] of [[22, 'granny', 0, 'stand', 1], [98, 'man', 1, 'cheer', 1], [126, 'girl', 0, 'cheer', -1], [246, 'woman', 0, 'cheer', 1], [272, 'elder', 0, 'stand', -1], [330, 'lady', 0, 'cheer', 1], [392, 'youth', 0, 'cheer', -1], [420, 'boy', 1, 'cheer', -1], [452, 'woman', 2, 'stand', -1]]) { E(x - 9, STREET + 6, 18, 1, '#5e4c3c'); drawFolk(ectx, x, STREET + 6, who, v, pose, f, x); }
    // the child on the roof, the kite's string running up into the morning
    const kx = hx + 32, ky = top - 3;
    drawFolk(ectx, kx, ky + 1, 'boy', 1, 'cheer', -1, 2);
    const tx = 120, ty = 30;
    ectx.strokeStyle = 'rgba(90,70,60,0.6)'; ectx.lineWidth = 1; ectx.beginPath(); ectx.moveTo(kx - 5, ky - 17); ectx.quadraticCurveTo(kx - 30, ty + 40, tx, ty + 8); ectx.stroke();
    eShape('#efe2c4', [tx, ty - 9, tx + 8, ty, tx, ty + 9, tx - 8, ty]); E(tx - 7, ty, 14, 1, '#c9a36a'); E(tx, ty - 8, 1, 16, '#c9a36a');
    for (let i = 0; i < 5; i++) E(tx - 1 + Math.round(Math.sin(i * 1.3) * 2) - i * 2, ty + 10 + i * 4, 2, 2, '#e0503a');
  },
  // the closing shot of every normal ending: the ash heap on the altar, and one spark alight
  altar() {
    E(0, 0, EW, EH, '#000');
    for (let i = 0; i < 30; i++) { ectx.globalAlpha = 0.15 + hash(i, 8) * 0.3; E(hash(i, 6) * EW, hash(i, 7) * 90, 1, 1, '#f3e6c8'); }
    ectx.globalAlpha = 1;
    eAltar('#2e2b34', '#4a4552', '#24212a');
    const top = eHeap(false);
    eGlow(240, top - 2, 26, '#ffb347', 0.55); E(239, top - 3, 2, 2, '#fff2b0'); E(238, top - 2, 4, 1, '#ffb347');
  },
  // 第零次黎明's closing shot: morning on the altar, and the ash blown away; no spark this time
  altar_dawn() {
    eSky([[0, '#6f97cf'], [0.5, '#c4cfe0'], [0.85, '#ffdcb0'], [1, '#ffc890']]);
    eGlow(40, 120, 220, '#fff0c8', 0.7);
    eAltar('#8a8494', '#b4aec0', '#77707f');
    const top = eHeap(true);
    for (let i = 0; i < 140; i++) { // the ash going off on the wind
      const d = hash(i, 81), x = 236 + d * 250, y = top + 2 - d * 70 + Math.sin(d * 9 + hash(i, 82) * 6) * (4 + d * 14);
      const tint = (Meta.data.ash_colors || [])[i % 10]; // a little of every run's fire is in it
      ectx.globalAlpha = 0.75 * (1 - d) + 0.1; E(x, y, hash(i, 83) < 0.2 ? 2 : 1, 1, tint && hash(i, 84) < 0.3 ? mixHex(tint, '#8e8894', 0.5) : hash(i, 84) < 0.65 ? '#8e8894' : '#b4aec0');
    }
    ectx.globalAlpha = 1;
  }
};
function paintEnding(id) { ectx.clearRect(0, 0, EW, EH); (PAINT_END[id] || PAINT_END.altar)(); }
