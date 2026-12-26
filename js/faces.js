'use strict';
// ---- portraits beside the dialogue box ----
// 64 × 64 busts. Each is painted once from soft shapes, lit by the wick (warm, from the right) with a cool line of night down the other side,
// and kept; eyes, brows, mouth and flames are drawn over it every frame, so that whoever speaks blinks and moves their lips.
const FACE = 64, FACE_L = (() => { const v = [0.52, -0.5, 0.69], n = Math.hypot(...v); return v.map(q => q / n); })();

// a closed curve through the points; a point written [x, y, 1] is a sharp corner
function curveOf(pts) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const p1 = pts[i], p2 = pts[(i + 1) % n], p0 = p1[2] ? p1 : pts[(i + n - 1) % n], p3 = p2[2] ? p2 : pts[(i + 2) % n];
    for (let k = 0; k < 7; k++) { const t = k / 7, a = t * t, b = a * t; out.push([0, 1].map(d => 0.5 * (2 * p1[d] + (p2[d] - p0[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * a + (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * b))); }
  }
  return out;
}
const ovalOf = (x, y, rx, ry, turn = 0) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * 6.2832, c = Math.cos(a) * rx, s = Math.sin(a) * ry; return [x + c * Math.cos(turn) - s * Math.sin(turn), y + c * Math.sin(turn) + s * Math.cos(turn)]; });
const inCurve = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > y) !== (P[j][1] > y) && x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
function nearCurve(P, x, y) { // the nearest point of the edge: how far, and which way out
  let best = 1e9, bx = 0, by = 0;
  for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const dx = P[i][0] - P[j][0], dy = P[i][1] - P[j][1], q = clamp(((x - P[j][0]) * dx + (y - P[j][1]) * dy) / (dx * dx + dy * dy || 1), 0, 1), ex = P[j][0] + dx * q - x, ey = P[j][1] + dy * q - y, d = ex * ex + ey * ey; if (d < best) { best = d; bx = ex; by = ey; } }
  const d = Math.sqrt(best) || 0.001; return [d, bx / d, by / d];
}
class Bust {
  constructor() { this.ramp = new Array(FACE * FACE).fill(null); this.lv = new Float32Array(FACE * FACE); this.top = 0; }
  // one soft shape. ramp: its colours, dark → light. round: how wide its edge curves away. base: how bright its middle is (0–1). grad: [across, down]. line: draw its far edge dark
  add(P, ramp, { round = 6, base = 0.5, gain = 0.62, grad = [0, 0], line = true, only = null } = {}) {
    P = P.curve ? P.curve : curveOf(P); const n = ramp.length - 1; let x0 = FACE, x1 = 0, y0 = FACE, y1 = 0; for (const [x, y] of P) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(FACE, y1 + 1); y++) for (let x = Math.max(0, Math.floor(x0)); x < Math.min(FACE, x1 + 1); x++) {
      const i = y * FACE + x; if ((only && this.ramp[i] !== only) || !inCurve(P, x + 0.5, y + 0.5)) continue;
      const [d, ox, oy] = nearCurve(P, x + 0.5, y + 0.5), k = 1 - Math.min(1, d / round), nz = Math.sqrt(1 - k * k), lit = ox * k * FACE_L[0] + oy * k * FACE_L[1] + nz * FACE_L[2];
      let v = base + (lit - FACE_L[2]) * gain + grad[0] * (x - (x0 + x1) / 2) / (x1 - x0 || 1) + grad[1] * (y - (y0 + y1) / 2) / (y1 - y0 || 1);
      if (line && d < 1 && ox * FACE_L[0] + oy * FACE_L[1] < 0.15) v = -0.2;
      this.ramp[i] = ramp; this.lv[i] = clamp(v * n + 0.5, 0, n + 0.99);
    }
    return this;
  }
  oval(x, y, rx, ry, ramp, o = {}) { return this.add({ curve: ovalOf(x, y, rx, ry, o.turn) }, ramp, o); }
  // lighter or darker inside a shape (a hat's shadow, a cheekbone), or along a line (hair, folds)
  tone(P, by, only = null) { P = P.curve ? P.curve : curveOf(P); for (let y = 0; y < FACE; y++) for (let x = 0; x < FACE; x++) { const i = y * FACE + x; if (this.ramp[i] && (!only || this.ramp[i] === only) && inCurve(P, x + 0.5, y + 0.5)) this.shift(i, by); } return this; }
  shift(i, by) { this.lv[i] = clamp(this.lv[i] + by, 0, this.ramp[i].length - 0.01); }
  strand(pts, by, only = null) { // through the points, one pixel wide
    const seen = new Set(), at = curveOf([[...pts[0], 1], ...pts.slice(1, -1), [...pts[pts.length - 1], 1]]).slice(0, (pts.length - 1) * 7 + 1); for (let k = 1; k < at.length; k++) for (let q = 0; q <= 6; q++) { const x = Math.floor(at[k - 1][0] + (at[k][0] - at[k - 1][0]) * q / 6), y = Math.floor(at[k - 1][1] + (at[k][1] - at[k - 1][1]) * q / 6), i = y * FACE + x; if (x < 0 || y < 0 || x >= FACE || y >= FACE || seen.has(i) || !this.ramp[i] || (only && this.ramp[i] !== only)) continue; seen.add(i); this.shift(i, by); }
    return this;
  }
  dot(x, y, w, h, colour) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (y + j) * FACE + x + i; this.ramp[k] = [colour]; this.lv[k] = 0; } return this; }
  // everything as one picture: the cool line down its dark side, and the dark line round it
  done({ rim = '#8a7fd0', rimK = 0.55, line = '#0b0814', paint = null } = {}) {
    const c = document.createElement('canvas'); c.width = c.height = FACE; const q = c.getContext('2d'), has = (x, y) => x >= 0 && y >= 0 && x < FACE && y < FACE && !!this.ramp[y * FACE + x];
    for (let y = 0; y < FACE; y++) for (let x = 0; x < FACE; x++) {
      const i = y * FACE + x, r = this.ramp[i];
      if (!r) { if (has(x - 1, y) || has(x + 1, y) || has(x, y - 1) || has(x, y + 1)) { q.fillStyle = line; q.fillRect(x, y, 1, 1); } continue; }
      let col = r[Math.min(r.length - 1, Math.floor(this.lv[i]))]; if (paint) col = paint(col, x, y);
      if (rimK && (x === 0 || !has(x - 1, y) || (!has(x, y - 1) && x < 30))) col = mixHex(col, rim, rimK); q.fillStyle = col; q.fillRect(x, y, 1, 1);
    }
    return c;
  }
}

const SKIN_R = ['#6e4032', '#a06a4c', '#cf9a72', '#eec79a', '#fde6c0'], PALE_R = ['#4f6d80', '#86a6b4', '#bcd2d6', '#e6f1ee', '#ffffff'], WOOD_R = ['#5a3c28', '#8a6038', '#b98a52', '#dcb57a', '#f6dca6'], WHITE_R = ['#6f6a80', '#a29cae', '#cdc8d2', '#efebe8', '#ffffff'], WAX_R = ['#7a5e52', '#a98a72', '#d3b594', '#efdbb6', '#fff6dc'];
const rampOf = (who, ...ks) => ks.map(k => (k[0] === '#' ? k : KEEPER_INK[who][k]));
const BUSTS = {
  // 赫尔: hollow cheeks, a walrus moustache, a hat that has kept off a thousand years of soot
  hel() {
    const b = new Bust(), coat = rampOf('hel', '#15111f', '1', '2', '3', '4'), scarf = rampOf('hel', '#3a1520', '5', '6', '7', '#f0a070'), hat = ['#120e1b', '#1f1a30', '#352d4e', '#524675', '#7f6fa6'], brass = ['#5a3a14', '#9a6a22', '#d8a23c', '#ffdc80'];
    b.add([[-4, 66, 1], [0, 56], [8, 50], [20, 46], [32, 44], [44, 46], [56, 50], [64, 57], [68, 66, 1]], coat, { round: 12, base: 0.5, grad: [0.15, -0.25] });
    b.add([[13, 26], [11, 34], [14, 44], [20, 48], [26, 40], [24, 22]], WHITE_R, { round: 5, base: 0.42 }).add([[41, 24], [44, 40], [46, 44], [49, 38], [49, 28], [46, 22]], WHITE_R, { round: 4, base: 0.5 });
    b.add([[12, 47, 1], [15, 42], [24, 44], [33, 47], [44, 43], [50, 42], [53, 48, 1], [46, 54], [32, 57], [19, 54]], scarf, { round: 5, base: 0.5 }).strand([[16, 48], [28, 52], [40, 51], [50, 47]], -1.2, scarf);
    b.add([[0, 58, 1], [7, 48], [15, 45, 1], [24, 58], [25, 66, 1], [2, 66, 1]], coat, { round: 5, base: 0.46 }).add([[66, 60, 1], [59, 49], [50, 45, 1], [40, 58], [38, 66, 1], [66, 66, 1]], coat, { round: 5, base: 0.6 });
    b.add([[19, 20], [18, 29], [19, 36], [22, 43], [29, 48], [36, 48], [41, 43], [44, 36], [45, 28], [44, 20]], SKIN_R, { round: 9, base: 0.62, grad: [0.18, 0] });
    b.tone([[21, 34], [25, 36], [28, 43], [24, 44], [20, 38]], -1.1, SKIN_R).tone([[40, 36], [43, 34], [43, 41], [39, 44]], -0.8, SKIN_R); // hollow cheeks
    b.tone([[17, 18, 1], [46, 18, 1], [46, 25], [32, 27], [17, 26]], -1.6, SKIN_R); // the shadow of the brim
    b.add([[34, 25], [37, 25], [41, 33], [41, 36], [37, 37], [33, 36], [34, 31]], SKIN_R, { round: 4, base: 0.72, gain: 0.8 });
    b.add([[36, 35], [43, 37], [47, 42], [45, 45], [38, 42], [35, 41], [28, 44], [20, 47], [17, 45], [22, 40], [29, 36]], WHITE_R, { round: 4, base: 0.68 });
    for (const [a, c, d] of [[[35, 37], [29, 39], [21, 45]], [[36, 39], [31, 41], [25, 45]], [[38, 38], [42, 40], [45, 43]]]) b.strand([a, c, d], -1.1, WHITE_R);
    b.add([[17, 18, 1], [16, 5, 1], [30, 2], [46, 3, 1], [46, 17, 1], [32, 20]], hat, { round: 7, base: 0.5, grad: [0.2, 0] }).add([[16, 13, 1], [31, 15], [46, 12, 1], [46, 17, 1], [31, 20], [17, 18, 1]], brass, { round: 3, base: 0.5, grad: [0.3, 0] }).dot(28, 14, 5, 5, '#fff0b0').dot(29, 15, 3, 3, '#6a4418');
    b.add([[4, 20], [14, 17], [31, 19], [49, 16], [60, 17], [54, 22], [32, 25], [12, 24]], hat, { round: 3, base: 0.55, gain: 0.9 }); return b;
  },
  // 缪拉: hair like deep water with dew caught in it, and lashes that are always wet
  myra() {
    const b = new Bust(), hair = ['#0d1424', '#16243a', '#264562', '#41729a', '#84bcd8'], dress = rampOf('myra', '#0f2c40', '1', '2', '3', '4'), veil = ['#2f6a86', '#5a9cb6', '#9ccfdf', '#def4fa'];
    b.add([[30, 5], [18, 9], [11, 20], [10, 34], [5, 46], [2, 58], [3, 68, 1], [60, 68, 1], [60, 54], [54, 42], [53, 26], [48, 13], [40, 6]], hair, { round: 12, base: 0.42 });
    b.add([[10, 68, 1], [13, 58], [22, 53], [32, 52], [42, 53], [51, 58], [54, 68, 1]], dress, { round: 8, base: 0.55, grad: [0.15, 0] });
    b.add([[27, 42, 1], [37, 42, 1], [38, 52], [32, 57], [26, 52]], PALE_R, { round: 4, base: 0.42, line: false });
    b.add([[14, 60], [22, 52], [31, 56], [32, 59, 1], [23, 60]], veil, { round: 3, base: 0.55 }).add([[50, 60], [42, 52], [33, 56], [32, 59, 1], [41, 60]], veil, { round: 3, base: 0.7 }).dot(31, 57, 3, 3, '#ffffff').dot(32, 58, 1, 1, '#7fc4e0');
    b.add([[31, 14], [23, 19], [21, 28], [22, 35], [26, 42], [33, 47], [39, 42], [43, 35], [44, 27], [41, 18]], PALE_R, { round: 9, base: 0.68, grad: [0.12, 0] });
    b.add([[36, 28], [38, 34], [37, 36], [34, 36], [35, 32]], PALE_R, { round: 3, base: 0.72, line: false }).dot(35, 36, 3, 1, '#86a6b4');
    b.add([[34, 7], [24, 9], [16, 18], [14, 32], [16, 46], [21, 53, 1], [22, 42], [21, 32], [25, 23], [35, 14]], hair, { round: 6, base: 0.52 }).add([[34, 7], [42, 10], [49, 20], [51, 33], [49, 46], [45, 52, 1], [45, 40], [45, 30], [42, 21], [35, 14]], hair, { round: 6, base: 0.62 });
    for (const [s, k] of [[[[32, 9], [22, 17], [18, 32], [19, 46]], 1.1], [[[30, 8], [19, 17], [15, 33], [17, 44]], -0.9], [[[34, 11], [26, 19], [21, 30], [21, 42]], -0.9], [[[36, 9], [45, 19], [48, 32], [47, 44]], 1.2], [[[37, 12], [43, 22], [46, 33], [46, 44]], -0.9], [[[12, 34], [8, 48], [6, 62]], 1], [[[55, 40], [57, 52], [56, 64]], 1.1]]) b.strand(s, k, hair);
    for (const [x, y] of [[33, 13], [28, 17], [24, 23], [22, 30], [39, 17], [43, 24], [45, 31]]) b.dot(x, y, 2, 2, '#e8fbff').dot(x + 1, y + 1, 1, 1, '#7fc4e0'); // dew on a thread, along the parting
    return b;
  },
  // 维恩: combed back, buttoned up, two round lenses to look at the world through
  wynn() {
    const b = new Bust(), hair = ['#3f4860', '#6a7892', '#a3b2c6', '#dbe6f0', '#ffffff'], coat = rampOf('wynn', '#141a2c', '1', '2', '3', '4'), vest = rampOf('wynn', '5', '6', '7', '#dcb27c');
    b.add([[19, 22], [10, 29], [5, 41], [7, 52], [2, 62], [12, 57], [16, 46], [22, 37]], hair, { round: 5, base: 0.4 }).dot(8, 41, 7, 2, '#b58654').dot(8, 43, 7, 1, '#6a4428'); // the tail, tied
    b.add([[0, 68, 1], [5, 56], [16, 50], [32, 47], [48, 50], [58, 56], [63, 68, 1]], coat, { round: 10, base: 0.5, grad: [0.2, -0.2] });
    b.add([[22, 50, 1], [43, 50, 1], [39, 68, 1], [27, 68, 1]], vest, { round: 5, base: 0.5 });
    b.add([[26, 40, 1], [38, 40, 1], [39, 51], [32, 55], [25, 51]], SKIN_R, { round: 4, base: 0.34, line: false });
    b.add([[20, 46, 1], [31, 51], [33, 57], [28, 63], [22, 57]], WHITE_R, { round: 3, base: 0.6 }).add([[45, 46, 1], [34, 51], [32, 57], [37, 63], [42, 57]], WHITE_R, { round: 3, base: 0.76 }); // a tied cravat
    b.strand([[31, 52], [28, 57], [27, 62]], -1.2, WHITE_R).strand([[34, 52], [37, 57], [38, 62]], -1.2, WHITE_R).add([[32.5, 50, 1], [36.5, 54, 1], [32.5, 59, 1], [28.5, 54, 1]], ['#2d6a80', '#5fb0c4', '#bff0f8', '#ffffff'], { round: 3, base: 0.6 }); // a pin of mirror glass
    b.add([[8, 60, 1], [12, 50], [20, 43, 1], [25, 53], [26, 68, 1], [9, 68, 1]], coat, { round: 4, base: 0.48 }).add([[57, 60, 1], [53, 50], [45, 43, 1], [40, 53], [39, 68, 1], [56, 68, 1]], coat, { round: 4, base: 0.66 });
    b.add([[31, 12], [22, 16], [20, 27], [21, 36], [26, 43], [33, 49], [39, 43], [43, 35], [44, 26], [42, 16]], SKIN_R, { round: 9, base: 0.64, grad: [0.14, 0] });
    b.tone([[21, 33], [25, 36], [30, 45], [25, 43]], -1, SKIN_R).tone([[41, 36], [43, 34], [40, 43], [37, 46]], -0.7, SKIN_R).add([[36, 26], [40, 34], [38, 36], [34, 35], [35, 31]], SKIN_R, { round: 3, base: 0.74 });
    b.add([[19, 33, 1], [16, 24], [17, 13], [25, 5], [36, 3], [46, 8], [48, 17], [46, 25, 1], [44, 19], [40, 16], [35, 19, 1], [32, 17], [27, 20], [24, 24], [22, 30]], hair, { round: 7, base: 0.58 });
    b.add([[35, 6], [42, 9], [44, 16], [40, 22, 1], [39, 16], [34, 12]], hair, { round: 3, base: 0.82 }); // one lock that will not stay back
    for (const [m, k] of [[[[41, 6], [29, 7], [20, 15], [18, 26]], -1], [[[36, 10], [28, 12], [22, 20], [20, 28]], -1], [[[33, 5], [24, 8], [18, 17]], 1], [[[45, 11], [46, 17], [46, 22]], 1], [[[12, 33], [8, 44], [8, 54]], 1], [[[30, 14], [25, 19], [22, 26]], 1]]) b.strand(m, k, hair); return b;
  },
  // 阿诺: broad and warm, a beard for the wind to lean on, the bell he rang on his cloak
  arno() {
    const b = new Bust(), cloak = rampOf('arno', '#1d1628', '1', '2', '3', '4'), scarf = rampOf('arno', '#43290f', '5', '6', '7', '#ffe09a'), hair = WHITE_R;
    b.add([[-4, 68, 1], [0, 54], [10, 48], [22, 45], [32, 44], [44, 45], [56, 48], [64, 55], [68, 68, 1]], cloak, { round: 12, base: 0.52, grad: [0.15, -0.25] });
    b.add([[31, 5], [19, 8], [13, 18], [13, 32], [17, 42], [46, 42], [50, 31], [49, 17], [43, 8]], hair, { round: 8, base: 0.46 });
    b.add([[30, 12], [21, 16], [19, 26], [20, 36], [26, 44], [34, 46], [41, 43], [45, 35], [45, 25], [42, 16]], ['#5f3526', '#8f5a3e', '#bd8158', '#dfa878', '#f6cfa0'], { round: 9, base: 0.62, grad: [0.16, 0] });
    b.add([[12, 49, 1], [20, 45], [32, 48], [45, 45], [52, 48, 1], [47, 55], [33, 58], [18, 55]], scarf, { round: 5, base: 0.55 }).strand([[16, 50], [28, 53], [42, 52], [50, 49]], -1, scarf);
    b.add([[19, 30], [17, 38], [20, 48], [27, 55], [34, 58], [41, 54], [47, 46], [48, 36], [46, 30], [43, 36], [38, 39], [31, 39], [24, 37]], hair, { round: 7, base: 0.62 });
    b.add([[36, 25], [40, 33], [38, 36], [33, 36], [33, 32]], ['#5f3526', '#8f5a3e', '#bd8158', '#dfa878', '#f6cfa0'], { round: 4, base: 0.74 });
    b.add([[36, 36], [43, 38], [46, 42], [40, 42], [35, 41], [29, 43], [22, 43], [26, 38]], hair, { round: 3, base: 0.8 });
    b.add([[20, 26, 1], [17, 18], [21, 10], [31, 7], [42, 9], [47, 17], [45, 24, 1], [41, 16], [32, 14], [24, 18]], hair, { round: 5, base: 0.64 });
    for (const [s, k] of [[[[24, 40], [24, 48], [30, 55]], -1], [[[33, 45], [33, 51], [35, 56]], -1], [[[42, 42], [42, 48], [39, 54]], -1], [[[38, 10], [28, 9], [20, 16]], -1], [[[42, 13], [32, 11], [24, 15]], 1], [[[17, 22], [15, 30], [18, 39]], 1]]) b.strand(s, k, hair);
    b.add([[45, 55, 1], [50, 53], [53, 58], [56, 63, 1], [44, 63, 1], [46, 58]], scarf, { round: 3, base: 0.7 }).dot(49, 64 - 1, 2, 1, '#6a4420'); return b; // the bell
  },
  // 老火柴: a burnt-down match in a patched cloak; there is still a little red in him
  match() {
    const b = new Bust(), red = ['#3a1216', '#6a1e20', '#a83a2c', '#dc6440', '#ffb07a'], cloak = ['#1b1e2c', '#33384c', '#4f5872', '#76829c', '#a6b2c8'];
    b.add([[4, 68, 1], [8, 56], [18, 49], [32, 46], [46, 49], [56, 56], [60, 68, 1]], cloak, { round: 10, base: 0.5, grad: [0.18, -0.2] });
    b.add([[21, 24, 1], [44, 24, 1], [45, 40], [40, 47], [26, 47], [21, 40]], WOOD_R, { round: 8, base: 0.62, grad: [0.16, 0] });
    b.strand([[25, 26], [24, 34], [26, 42]], -0.9, WOOD_R).strand([[42, 26], [43, 33], [42, 40]], -0.7, WOOD_R).strand([[30, 25], [33, 26], [38, 25]], -0.8, WOOD_R); // the grain
    b.add([[32, 13], [24, 14], [18, 19], [17, 25], [20, 29, 1], [27, 28], [33, 30], [40, 28], [45, 29, 1], [48, 25], [47, 19], [41, 14]], red, { round: 9, base: 0.5, grad: [0.12, 0.16] });
    b.add([[31, 13], [24, 14], [18, 19], [17, 26], [21, 25, 1], [23, 21], [26, 23, 1], [28, 18], [33, 20, 1], [36, 16], [41, 18, 1], [42, 15], [37, 13]], ['#0f0a10', '#1e1318', '#33201f', '#54302a'], { round: 5, base: 0.4 }); // burnt black at the top
    for (const [x, y, c] of [[22, 22, '#ff8a3a'], [29, 20, '#ffb347'], [36, 18, '#ff8a3a'], [25, 17, '#a83a2c'], [40, 17, '#ffd08a'], [33, 16, '#a83a2c']]) b.dot(x, y, 1, 1, c); // still glowing here and there
    b.add([[36, 29], [40, 36], [38, 39], [33, 38], [34, 33]], WOOD_R, { round: 4, base: 0.76 });
    b.add([[35, 38], [43, 39], [50, 43], [47, 47], [47, 54], [41, 61], [34, 64], [27, 61], [20, 54], [19, 47], [16, 43], [25, 39]], WHITE_R, { round: 7, base: 0.66 });
    for (const [s, k] of [[[[33, 40], [25, 42], [18, 44]], -1.1], [[[37, 40], [43, 42], [48, 44]], -1.1], [[[24, 46], [25, 53], [31, 61]], -1], [[[33, 48], [33, 55], [35, 62]], -1], [[[42, 46], [42, 53], [38, 60]], -1]]) b.strand(s, k, WHITE_R);
    b.add([[45, 58, 1], [52, 57, 1], [54, 63, 1], [46, 64, 1]], ['#5a3a14', '#9a6a22', '#d8a23c', '#ffdc80'], { round: 2, base: 0.6 }); for (const [x, y] of [[44, 57], [52, 56], [54, 62]]) b.dot(x, Math.min(63, y), 1, 1, '#e8dcc0'); // a patch, and its stitches
    return b;
  },
  // the wick itself (and the night, once it is beaten: the same shape in the dark)
  wick() {
    const b = new Bust(), red = ['#5e1424', '#a02a34', '#dc4a40', '#ff8a5a'];
    b.add([[12, 68, 1], [14, 58], [22, 53], [32, 52], [43, 53], [50, 58], [52, 68, 1]], WAX_R, { round: 8, base: 0.55 });
    b.add([[32, 15], [20, 17], [12, 26], [11, 38], [16, 48], [26, 53], [38, 53], [48, 48], [53, 38], [52, 26], [44, 17]], WAX_R, { round: 11, base: 0.66, grad: [0.1, -0.06] });
    b.add([[32, 14], [21, 16], [12, 24], [10, 33], [13, 38], [16, 33], [19, 29], [23, 33], [26, 29], [31, 27], [35, 31], [39, 27], [43, 29], [46, 34], [49, 30], [53, 35], [54, 27], [45, 17]], WAX_R, { round: 5, base: 0.86 }); // wax run down like a fringe
    b.add([[9, 53, 1], [18, 50], [32, 54], [47, 50], [54, 53, 1], [49, 59], [32, 62], [14, 59]], red, { round: 4, base: 0.55 }).strand([[14, 55], [30, 58], [50, 54]], -0.9, red); return b;
  },
  // 孤焰新王: the wick grown into the new great candle
  king() {
    const b = new Bust(); b.add([[12, 12, 1], [11, 40], [12, 68, 1], [52, 68, 1], [53, 40], [52, 12, 1], [32, 8]], WAX_R, { round: 13, base: 0.72, grad: [0.05, -0.05] });
    b.add([[32, 5], [18, 7], [10, 14], [8, 24], [11, 30], [14, 25], [17, 20], [21, 26], [24, 22], [29, 18], [33, 24], [37, 19], [41, 21], [44, 28], [48, 22], [51, 32], [54, 27], [55, 16], [46, 7]], WAX_R, { round: 5, base: 0.9 });
    for (const [x, y, r] of [[15, 34, 2], [50, 44, 2.4], [44, 34, 1.8]]) b.oval(x, y, r, r * 2.6, WAX_R, { round: 2, base: 0.95 }); return b;
  },
  // 无星之夜: a hood with nothing in it
  starless() { return hoodOf(['#040309', '#0d0a1a', '#1c1636', '#3a3068', '#6656a8'], '#050309'); },
  // 凝时之夜: the same hood in still, pale air
  still() { return hoodOf(['#3d475a', '#6d7a92', '#a3b0c4', '#d8e1ec', '#ffffff'], '#2a3342'); },
  black_sun() { return new Bust().oval(32, 34, 21, 21, ['#050204', '#0d0508', '#1c0a12', '#3a0f1c', '#7a1c34'], { round: 7, base: 0.12, gain: 0.9 }); }
};
function hoodOf(R0, dark) {
  const b = new Bust();
  b.add([[2, 68, 1], [6, 54], [13, 44], [15, 28], [20, 13], [31, 5], [43, 11], [49, 26], [51, 43], [58, 54], [62, 68, 1]], R0, { round: 10, base: 0.46, grad: [0.2, -0.15] });
  b.add([[32, 14], [23, 20], [20, 32], [24, 43], [33, 49], [42, 43], [46, 32], [42, 20]], [dark, dark, mixHex(dark, R0[1], 0.5)], { round: 6, base: 0.2, line: false });
  for (const [s, k] of [[[[22, 12], [17, 26], [16, 42], [10, 60]], 1], [[[44, 15], [49, 30], [50, 44], [55, 60]], 1.2], [[[24, 48], [22, 56], [22, 64]], -1], [[[34, 52], [34, 58], [35, 64]], -1], [[[43, 48], [45, 56], [46, 64]], -1]]) b.strand(s, k, R0); return b;
}

// ---- what moves: eyes, brows, lips ----
const FACE_LAYOUT = { // near eye, far eye [x, y, width]; brows [y, colours]; mouth [x, y, width]
  hel: { eyes: [[22, 29, 7], [38, 29, 6]], brow: [25, '#efebe8', '#cdc8d2', 3], mouth: [30, 45, 9], iris: '#b8742a', lid: '#4a2a24', skin: '#cf9a72', bag: true },
  myra: { eyes: [[24, 29, 8], [38, 29, 6]], brow: [24, '#264562', null, 1], mouth: [32, 41, 5], iris: '#2f86b8', lid: '#16243a', skin: '#bcd2d6', lash: true, lip: '#b0788c' },
  wynn: { eyes: [[23, 28, 7], [38, 28, 6]], brow: [22, '#6a7892', null, 1], mouth: [31, 42, 6], iris: '#4c7fb0', lid: '#3a2a2e', skin: '#cf9a72', glasses: true },
  arno: { eyes: [[22, 28, 7], [38, 28, 6]], brow: [23, '#efebe8', '#cdc8d2', 2], mouth: [32, 44, 8], iris: '#6a4a8a', lid: '#4a2a1e', skin: '#bd8158' },
  match: { eyes: [[23, 33, 7], [39, 33, 5]], brow: [29, '#efebe8', '#cdc8d2', 2], mouth: [32, 45, 7], iris: '#8a4a2a', lid: '#4a2c1c', skin: '#b98a52', bag: true }
};
const MOODS = { // how open the eyes are, how the brows lie (inner end up is sorrow, down is anger), how the lips curve
  calm: { open: 0.8, brow: 0, up: 0, smile: 0 }, sad: { open: 0.5, brow: 1, up: 0, smile: -1 }, stern: { open: 0.75, brow: -1, up: -1, smile: -1 }, soft: { open: 0.7, brow: 0.6, up: 1, smile: 1 }, shut: { open: 0, brow: 0.4, up: 0, smile: 0 }, wide: { open: 1, brow: 0.6, up: 2, smile: 0 }
};
function faceEye(q, [x, y, w], F, open, look, near) {
  const P = (px, py, pw, ph, c) => { q.fillStyle = c; q.fillRect(px, py, pw, ph); }, h = Math.round(open * 4);
  if (h <= 0) { P(x, y + 2, w, 1, F.lid); P(x - (near ? 1 : 0), y + 1, 1, 1, F.lid); if (!near) P(x + w, y + 1, 1, 1, F.lid); if (F.lash) { P(x + 1, y + 3, 1, 1, F.lid); P(x + w - 2, y + 3, 1, 1, F.lid); } return; }
  const top = y + 3 - h; P(x, top, w, h, '#fffaf0'); P(x, top, w, 1, '#c9c3cf'); // the white, in the lid's shadow
  const iw = near ? 4 : 3, ix = clamp(x + Math.round((w - iw) / 2) + look, x, x + w - iw); P(ix, top, iw, h, F.iris); P(ix + 1, top, Math.max(1, iw - 2), Math.max(1, h - 1), '#160e18'); P(ix + iw - 2, top + (h > 2 ? 1 : 0), 1, 1, '#ffffff'); if (h > 2) P(ix + 1, top + h - 1, iw - 2, 1, mixHex(F.iris, '#ffffff', 0.35));
  P(x - 1, top, 1, 1, F.lid); P(x, top - 1, w, 1, F.lid); P(x + w, top, 1, 1, F.lid); if (h < 4) P(x, top - 2, w, 1, F.skin); // the lid
  P(x, y + 3, 1, 1, F.skin); P(x + w - 1, y + 3, 1, 1, F.skin); if (F.lash) { P(x - 2, top - 1, 1, 1, F.lid); if (!near) P(x + w + 1, top - 1, 1, 1, F.lid); P(x - 1, top - 2, 1, 1, F.lid); } if (F.bag) P(x + 1, y + 4, w - 3, 1, mixHex(F.skin, '#4a2a24', 0.35));
}
function faceBrow(q, [x, , w], F, mood, near) {
  const [y0, c, c2, th] = F.brow, n = w + 2, slope = mood.brow * (near ? -1 : 1) * 2.4; for (let i = 0; i < n; i++) { const k = i / (n - 1) - 0.5, y = Math.round(y0 - mood.up + slope * k + Math.abs(k) * (mood.brow >= 0 ? 1.4 : 0.6)), t = th > 1 ? th - (i === 0 || i === n - 1 ? 1 : 0) : 1; q.fillStyle = c; q.fillRect(x - 1 + i, y, 1, t); if (c2) { q.fillStyle = c2; q.fillRect(x - 1 + i, y + t - 1, 1, 1); } }
}
function faceMouth(q, [x, y, w], F, open, smile) {
  const lip = F.lip || '#6e3a34'; q.fillStyle = open ? '#2a1016' : lip;
  if (!open) { for (let i = 0; i < w; i++) { const k = Math.abs(i / (w - 1) - 0.5) * 2; q.fillRect(x + i, y - Math.round(k * k * smile), 1, 1); } if (F.lip) { q.fillStyle = mixHex(lip, '#ffffff', 0.3); q.fillRect(x + 1, y + 1, w - 2, 1); } return; }
  const h = open + 1, o = open > 1 ? 1 : 0; q.fillRect(x + o, y - 1, w - o * 2, h); q.fillRect(x + 1 + o, y - 1 + h, w - 2 - o * 2, 1); q.fillStyle = '#b8505a'; if (h > 2) q.fillRect(x + 2, y + h - 2, w - 4, 1); if (F.lip) { q.fillStyle = lip; q.fillRect(x + 1, y + h, w - 2, 1); }
}
const FACE_CACHE = {};
const NIGHT_FACE = (() => { const M = {}; return col => (M[col] = M[col] || (() => { const l = parseInt(col.slice(1, 3), 16) * 0.3 + parseInt(col.slice(3, 5), 16) * 0.59 + parseInt(col.slice(5, 7), 16) * 0.11; return ['#0a0712', '#120d20', '#1d1636', '#2d2352', '#463a78'][Math.min(4, Math.floor(l / 52))]; })()); })();
const WAX_FACE = (() => { const M = {}; return col => (M[col] = M[col] || (() => { const l = parseInt(col.slice(1, 3), 16) * 0.3 + parseInt(col.slice(3, 5), 16) * 0.59 + parseInt(col.slice(5, 7), 16) * 0.11; return WAX_R[clamp(Math.floor(0.6 + l / 58), 0, 4)]; })()); })();
// printed in an old book: brown ink on its paper
const INK_FACE = (() => { const M = {}; return col => (M[col] = M[col] || (() => { const l = parseInt(col.slice(1, 3), 16) * 0.3 + parseInt(col.slice(3, 5), 16) * 0.59 + parseInt(col.slice(5, 7), 16) * 0.11; return mixHex('#3d291b', '#e3cf9f', Math.round(Math.pow(clamp(l / 235, 0, 1), 0.8) * 5) / 5); })()); })();
function drawEngraving(q, who) { // the whole portrait, still, with its eyes and lips, turned to ink
  const c = document.createElement('canvas'); c.width = c.height = FACE; const k = c.getContext('2d', { willReadFrequently: true }); drawFace(k, who, 30, { mood: who === 'arno' ? 'soft' : 'calm' });
  const im = k.getImageData(0, 0, FACE, FACE), d = im.data, hex = v => v.toString(16).padStart(2, '0');
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 40) { d[i + 3] = 0; continue; } const [r, g, b] = hexRGB(INK_FACE('#' + hex(d[i]) + hex(d[i + 1]) + hex(d[i + 2]))); d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; }
  q.clearRect(0, 0, FACE, FACE); k.putImageData(im, 0, 0); q.drawImage(c, 0, 0);
}
function bustOf(id) {
  if (FACE_CACHE[id]) return FACE_CACHE[id];
  const o = { arno_statue: { of: 'arno', paint: WAX_FACE, rim: '#8a7fd0' }, night_wick: { of: 'wick', paint: NIGHT_FACE, rim: '#8676cf', rimK: 0.8 }, starless: { rim: '#8676cf', rimK: 0.8 }, black_sun: { rim: '#ef476f', rimK: 0.7 }, still: { rim: '#ffffff', rimK: 0.4 } }[id] || {};
  return (FACE_CACHE[id] = BUSTS[o.of || id]().done(o));
}
// who: a speaker's id; t: frames; talk: their lips are moving; mood: one of MOODS
function drawFace(q, who, t, { talk = false, mood = 'calm', form = null } = {}) {
  q.clearRect(0, 0, FACE, FACE); q.imageSmoothingEnabled = false; const P = (x, y, w, h, c) => { q.fillStyle = c; q.fillRect(Math.round(x), Math.round(y), w, h); };
  if (who === 'echo') { // a voice in the rain: only rings on water, and a drop
    for (let i = 0; i < 4; i++) { const k = (t * 0.008 + i / 4) % 1, rx = 4 + k * 27; q.globalAlpha = (1 - k) * 0.9; for (let a = 0; a < 6.283; a += 0.05) P(32 + Math.cos(a) * rx, 42 + Math.sin(a) * rx * 0.34, 1, 1, k < 0.4 ? '#def4fa' : '#5a9cb6'); }
    const d = (t * 0.02) % 1; q.globalAlpha = 1; P(32, 4 + d * 36, 1, 3, '#def4fa'); if (talk) for (let i = 0; i < 5; i++) P(22 + i * 5, 24 - Math.abs(Math.sin(t * 0.2 + i)) * 5, 1, 2 + Math.abs(Math.sin(t * 0.2 + i)) * 8, '#9ccfdf'); return;
  }
  const M = MOODS[mood] || MOODS.calm, breath = Math.round(Math.sin(t * 0.04) * 0.6 + 0.4), blink = t % 190 < 7 || (t % 570 > 200 && t % 570 < 206);
  if (who === 'night') { drawNightFace(q, t, talk, form, P); return; }
  const id = who, F = FACE_LAYOUT[who === 'arno_statue' ? 'arno' : who]; if (!F) return;
  q.save(); q.translate(0, breath);
  if (who === 'match') drawFlame(q, 32, 15, 15 + Math.sin(t * 0.3) * 1.5, 10, Math.sin(t * 0.09) * 2, EMBER, 1.4);
  q.drawImage(bustOf(id), 0, 0); P(0, FACE - 1 - breath, FACE, 1, 'rgba(0,0,0,0)');
  const wax = who === 'arno_statue', open = wax ? 0 : blink ? 0 : M.open, look = mood === 'sad' ? 0 : [0, 0, 1, 1][(t >> 7) % 4], G0 = wax ? Object.assign({}, F, { lid: '#7a5e52', skin: '#d3b594', lip: '#a98a72', brow: [F.brow[0], '#fff6dc', '#d3b594', F.brow[3]] }) : F;
  F.eyes.forEach((e, i) => faceEye(q, e, G0, open, look, i === 0)); if (!F.glasses) F.eyes.forEach((e, i) => faceBrow(q, e, G0, wax ? MOODS.shut : M, i === 0));
  if (F.glasses) { F.eyes.forEach((e, i) => faceBrow(q, e, F, M, i === 0)); for (const [i, e] of F.eyes.entries()) { const cx = e[0] + e[2] / 2, r = i ? 5 : 6; for (let a = 0; a < 6.283; a += 0.08) P(cx - 0.5 + Math.cos(a) * r, 30 - 0.5 + Math.sin(a) * 5.5, 1, 1, a > 3.6 && a < 5.4 ? '#f2e6c0' : '#8a6a3a'); const g = (t % 260) / 260; if (g < 0.12) for (let k = 0; k < 5; k++) P(cx - 5 + g * 90 - k, 27 + k, 2, 1, '#ffffff'); else { P(cx + r - 4, 26, 2, 1, '#eafcff'); P(cx + r - 3, 27, 1, 1, '#eafcff'); } } P(31, 29, 6, 1, '#8a6a3a'); }
  const m = talk && !wax ? [0, 1, 2, 1, 0, 2][(t >> 2) % 6] : 0; faceMouth(q, F.mouth, G0, m, M.smile);
  if (who === 'match') { P(16, 60, 1, 1, '#ffb347'); if (t % 40 < 20) P(47, 9 - (t % 40) / 5, 1, 1, '#ffd08a'); }
  if (who === 'myra' && mood === 'sad') { const d = (t % 120) / 120; P(26, 33 + d * 10, 1, 2, '#c8f0ff'); }
  if (wax) for (const [x, y, h] of [[20, 44, 6], [47, 40, 8], [30, 8, 4]]) { P(x, y, 2, h, '#efdbb6'); P(x, y + h, 2, 1, '#d3b594'); }
  q.restore();
}
function drawNightFace(q, t, talk, form, P) {
  const id = form === 'black_sun' || form === 'still' || form === 'starless' ? form : 'night_wick', bob = Math.round(Math.sin(t * 0.045));
  if (id === 'black_sun') { for (const [c, w, L] of [['#5a1430', 4, 13], ['#ef476f', 3, 9], ['#ffc2d0', 1, 5]]) for (let i = 0; i < 22; i++) { const a = t * 0.012 + i / 22 * 6.2832, len = L * (0.65 + 0.35 * Math.sin(t * 0.13 + i * 1.9)); for (let d = 0; d < len; d++) { const b = a + d * 0.03, s = Math.max(1, Math.round(w * (1 - d / len))); P(32 + Math.cos(b) * (20 + d) - s / 2, 34 + Math.sin(b) * (20 + d) - s / 2, s, s, c); } } }
  if (id === 'still') for (let a = 0; a < 6.283; a += 0.03) { P(32 + Math.cos(a) * 30, 32 + Math.sin(a) * 30, 1, 1, '#8f9ab0'); if (Math.round(a / 0.5236 * 20) % 20 === 0) P(32 + Math.cos(a) * 27 - 1, 32 + Math.sin(a) * 27 - 1, 2, 2, '#ffffff'); }
  if (id === 'night_wick') drawFlame(q, 32, 16 + bob, 14, 9, Math.sin(t * 0.07) * 2, ['#6a58b0', '#2d2352', '#120d20'], 2);
  q.drawImage(bustOf(id), 0, bob); const m = talk ? [0, 1, 2, 1][(t >> 2) % 4] : 0, blink = t % 210 < 7;
  if (id === 'starless') { for (let i = 0; i < 12; i++) { const k = (t * 0.008 + i * 0.137) % 1; q.globalAlpha = Math.max(0, Math.sin(k * 3.1416)); const x = 8 + ((i * 17) % 48), y = 50 + ((i * 7) % 13); P(x, y, 1, 1, '#ffffff'); if (i % 3 === 0) { P(x - 1, y, 3, 1, '#a99ae0'); P(x, y - 1, 1, 3, '#a99ae0'); } } q.globalAlpha = 1; for (const x of [26, 37]) { P(x, 29 + bob + (blink ? 2 : 0), 4, blink ? 1 : 4, '#f3ecff'); if (!blink) P(x + (x < 32 ? 0 : 3), 29 + bob, 1, 1, '#050309'); } if (m) for (let i = 0; i < 6; i++) P(30 + i, 40 + bob - (i & 1), 1, m, '#a99ae0'); }
  if (id === 'still') { for (const x of [25, 38]) P(x, 29 + bob, 4, blink ? 1 : 5, '#11161f'); for (const x of [26, 39]) if (!blink) P(x, 30 + bob, 1, 1, '#8fdcff'); if (m) P(30, 41 + bob, 6, 1, '#8fdcff'); }
  if (id === 'black_sun') { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) P(33 + s * (4 + i), 28 + bob - (i >> 1), 1, blink ? 1 : i < 5 ? 4 : 2, '#ffb0c0'); for (let i = -8; i <= 8; i++) P(33 + i, 43 + bob - Math.round(i * i * 0.06) + (i & 1), 1, 1 + m, '#ff6a8a'); }
  if (id === 'night_wick') { for (const x of [24, 38]) { P(x, 38 + bob + (blink ? 3 : 0), 4, blink ? 1 : 6, '#e8dcff'); if (!blink) P(x + 2, 39 + bob, 1, 2, '#120d20'); } if (m) P(31, 47 + bob, 4, m, '#e8dcff'); }
}
