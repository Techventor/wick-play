'use strict';
// ---- how each chapter looks (names and words live in story.json) ----
const CHAPTER_LOOK = {
  0: { key: 'altar', sky: ['#04050c', '#171428'], far: '#121020', near: '#1a1828', dirt: '#3a3640', dirt2: '#2c2932', top: '#8e8894', top2: '#66616c',
    brick: '#5a5560', brickHi: '#7a7480', dark: 0.5, grav: 1, slip: false },
  1: { key: 'ash_town', sky: ['#0a0912', '#2a2438'], far: '#1a1724', near: '#241f2e', dirt: '#3d363d', dirt2: '#2f2a31', top: '#9b939c', top2: '#716a74',
    brick: '#5e463f', brickHi: '#7e5f55', wall: '#4b3f45', wallHi: '#5d4f55', roof: '#8a3c33', roofHi: '#b0564a', door: '#6a4026', glass: '#e8b04a',
    dark: 0.42, grav: 1, slip: false },
  2: { key: 'rain_forest', sky: ['#05090e', '#132229'], far: '#0c171b', near: '#11201c', dirt: '#2b362c', dirt2: '#202a22', top: '#5d8758', top2: '#43683f',
    brick: '#3c4a3e', brickHi: '#56695a', leaf: '#3d8a55', leafHi: '#78c47e', leafDark: '#2a6340', stalk: '#2e5a3a', water: '#0f262d', waterHi: '#3b7a82',
    dark: 0.46, grav: 1, slip: false, rain: true },
  3: { key: 'mirror_lake', sky: ['#04050d', '#121a2c'], far: '#101828', near: '#16202f', dirt: '#3b4858', dirt2: '#2d3846', top: '#b9d6e8', top2: '#7d9cb3',
    brick: '#4b5b70', brickHi: '#7390aa', ice: '#9cc4da', iceHi: '#e8f7ff', ice2: '#6f9ab4', shard: '#cfe8f5', water: '#0a1424', waterHi: '#7fb0d0',
    dark: 0.45, grav: 1, slip: false, mirror: true },
  4: { key: 'bell_tower', sky: ['#04040b', '#151228'], far: '#100e1d', near: '#16132a', dirt: '#3c3848', dirt2: '#2c2936', top: '#8a84a0', top2: '#615c78',
    brick: '#4a4458', brickHi: '#6c6584', stone: '#33303f', stoneHi: '#4b4760', wood: '#5a4232', woodHi: '#8a684c', bronze: '#7a5a30', bronzeHi: '#c99a52',
    dark: 0.44, grav: 1, slip: false, tower: true, wind: true }
};
const lookFor = ch => CHAPTER_LOOK[ch] || CHAPTER_LOOK[1];

// ---- level grid ----
// 0 air, 1 ground, 2 brick, 3 seal box (封蜡匣), 4 opened box, 5 wax shards, 6 plank, 7 rotten plank, 8 bounce pad,
// 9 vent, 10 frozen wax block, 11 frozen spring, 12 frozen roof (slippery), 13 roof,
// 14 lotus leaf (stand on it from above; it keeps the rain off whatever is under it),
// 15 star bridge: a hidden platform that only the clear blue fire of 守火 shows, and only then can it be stood on,
// 16 青焰石 (the walls of a 青焰密室), 17 lake ice (slippery ground),
// 18 镜影台: a slab of ice that is only a reflection. It looks like a real one (6), but bears the wick for a moment,
//    then breaks; it casts no reflection in the lake, and clear blue fire shows it hollow.
const GY = 14;
const SOLID_T = [0, 1, 1, 1, 1, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 0, 1, 1]; // 20: the blocks of a 顽影's game (toys.js)
const FROZEN = { 10: { heat: 7, to: 0 }, 11: { heat: 5, to: 8 }, 12: { heat: 9, to: 13 } }; // embers melt these
const isOneWay = v => v === 6 || v === 7 || v === 14 || v === 18 || (v === 15 && !!G.run && G.run.seeHidden);
class Level {
  constructor(stride, rows = ROWS) { // rows: a tower is taller than one screen
    this.stride = stride; this.w = stride; this.h = rows; this.t = new Uint8Array(stride * rows);
    this.spawns = []; this.tears = []; this.platforms = []; this.maces = []; this.lamps = []; this.statues = []; this.posts = []; this.hints = [];
    this.paintings = []; // old pictures on walls: walking past one remembers it (a memory fragment with source 'scene')
    this.lanterns = []; // 雨幕织者's wind lanterns, high up
    this.murals = []; this.shrines = []; this.secret = null; // the layer only clear blue fire shows, and its 青焰密室
    this.flips = []; // 镜湖: stretches of reflected light where up and down change places (x0..x1 in px, ceiling = its row)
    this.marks = []; // places that say something the first time the wick comes near (key into STORY.mirror)
    this.bells = []; this.banners = []; this.vertical = false; this.start = null; this.summit = null; // 风之钟楼
    this.heals = []; // 分火: the lights the companions leave on the way (回火物, shareWorld)
    this.stars = []; // 守火: the hidden stretches of star bridge with tears and a seal box on them (starChunk, towerStars)
    this.stand = null; // a weapon on a stand (armory.js)
    this.toy = null; // a 顽影 and the game it wants to play (toys.js)
    this.candle = null; this.exit = null; this.boss = false; this.kind = 'normal'; this.ch = 1; this.floor = 1; this.relicBox = null;
    this.seed = Math.random() * 1000;
  }
  get(x, y) { if (x < 0 || x >= this.w) return 1; if (y < 0 || y >= this.h) return 0; return this.t[y * this.stride + x]; }
  set(x, y, v) { if (x >= 0 && x < this.stride && y >= 0 && y < this.h) this.t[y * this.stride + x] = v; }
  solid(x, y) { return SOLID_T[this.get(x, y)] === 1; }
}

function fillGround(L, x0, w, top = GY) { for (let x = x0; x < x0 + w; x++) for (let y = top; y < L.h; y++) L.set(x, y, 1); }
// how far down the wick can fall before it is lost: the bottom of the level, or in a tower the bottom of the lowest view
// the camera still allows (main.js)
const pitLine = L => (L.vertical ? G.camYMax + VH + 12 : L.h * T + 24);
const SKY_TOP = -40, SKY_LOST = -56; // the wick can fly a little way over the top of the view and no higher; in a reflection of the lake, where it falls up, it is lost there
function enemyAt(L, type, tx, ty, extra) { L.spawns.push(Object.assign({ type, tx, ty }, extra)); }
function tearRow(L, x0, n, ty) { for (let i = 0; i < n; i++) L.tears.push({ x: (x0 + i) * T + 8, y: ty * T + 8 }); }
function tearArc(L, x0, n, ty, h) {
  for (let i = 0; i < n; i++) { const k = i / Math.max(1, n - 1); L.tears.push({ x: (x0 + i) * T + 8, y: (ty - Math.sin(k * Math.PI) * h) * T + 8 }); }
}
function enemyPoolFor(ch, floor) {
  const p = ch === 2 ? ['blob', 'blob', 'hopper', 'hopper', 'moth'] : ch === 3 ? ['blob', 'hopper', 'hopper', 'moth', 'moth'] : ['blob', 'blob', 'blob', 'hopper'];
  if (floor >= 2) p.push('hopper', 'blob');
  if (ch === 3 && floor >= 2) p.push('caster'); // a shade that steps through the mirrors when it is hit
  if (floor >= 3) p.push('spiker');
  if (ch >= 2 && runFire(G.run) === 'devour') p.push(...DEVOUR_WORLD.pool); // 吞火: more kinds of shadow (state.js)
  return p;
}
const groundEnemy = C => pick(C.pool);

const CHUNKS = {
  flat(L, x, d, C) {
    const w = ri(9, 14); fillGround(L, x, w);
    const n = ri(0, 1 + Math.round(d * 2));
    for (let i = 0; i < n; i++) enemyAt(L, groundEnemy(C), x + ri(3, w - 2), GY - 1);
    if (Math.random() < 0.65) {
      const len = ri(3, 5), bx = x + ri(2, w - len - 1), by = GY - 4;
      for (let i = 0; i < len; i++) L.set(bx + i, by, 2);
      L.set(bx + ri(0, len - 1), by, 3);
      tearRow(L, bx, len, by - 1);
    } else tearArc(L, x + 2, w - 4, GY - 2, 2);
    if (Math.random() < 0.25 + d * 0.35) enemyAt(L, 'moth', x + ri(2, w - 2), GY - 6);
    return w;
  },
  gap(L, x, d) {
    const g = ri(2, Math.min(4, 2 + Math.round(d * 2) + (Math.random() < 0.3 ? 1 : 0)));
    fillGround(L, x, 3); fillGround(L, x + 3 + g, 3);
    tearArc(L, x + 2, g + 2, GY - 2, 2.5);
    if (Math.random() < d * 0.6) enemyAt(L, 'moth', x + 3, GY - 6);
    return 6 + g;
  },
  stairs(L, x, d) {
    const h = ri(2, 4), gap = (h >= 3 && Math.random() < 0.5) ? ri(2, 3) : 0; let c = x;
    fillGround(L, c, 2); c += 2;
    for (let k = 1; k <= h; k++) { fillGround(L, c, 1, GY - k); c++; }
    fillGround(L, c, 2, GY - h); tearRow(L, c, 2, GY - h - 2); c += 2;
    if (gap) { tearArc(L, c, gap, GY - h - 1, 1.5); c += gap; fillGround(L, c, 2, GY - h); c += 2; }
    if (Math.random() < 0.5) enemyAt(L, 'blob', c - 2, GY - h - 1);
    for (let k = h - 1; k >= 1; k--) { fillGround(L, c, 1, GY - k); c++; }
    fillGround(L, c, 2); c += 2;
    return c - x;
  },
  pillars(L, x, d) {
    let c = x, prev = 0; fillGround(L, c, 2); c += 2;
    const n = ri(2, 4);
    for (let i = 0; i < n; i++) {
      c += ri(1, 2 + (d > 0.5 ? 1 : 0));
      const hgt = clamp(prev + ri(-1, 2), 1, 4);
      fillGround(L, c, 2, GY - hgt);
      L.tears.push({ x: c * T + 16, y: (GY - hgt - 2) * T + 8 });
      if (Math.random() < 0.15 + d * 0.3) enemyAt(L, 'blob', c, GY - hgt - 1);
      prev = hgt; c += 2;
    }
    c += ri(1, 2); fillGround(L, c, 2); c += 2;
    return c - x;
  },
  floaters(L, x, d) {
    const pit = ri(7, 10); fillGround(L, x, 2); const c = x + 2;
    for (let px = c + 1; px + 3 <= c + pit - 1; px += ri(4, 5)) {
      const row = GY - ri(2, 3);
      for (let i = 0; i < 3; i++) L.set(px + i, row, 6);
      tearRow(L, px, 3, row - 1);
    }
    if (Math.random() < 0.35 + d * 0.45) enemyAt(L, 'moth', c + Math.floor(pit / 2), GY - 7);
    fillGround(L, c + pit, 3);
    return 2 + pit + 3;
  },
  spikes(L, x, d) {
    const w = ri(10, 13); fillGround(L, x, w);
    const sl = ri(2, Math.min(4, 2 + Math.round(d * 2))), sx = x + ri(3, w - sl - 2);
    for (let i = 0; i < sl; i++) L.set(sx + i, GY - 1, 5);
    if (sl >= 3 || Math.random() < 0.5) { for (let i = -1; i <= sl; i++) L.set(sx + i, GY - 3, 6); tearRow(L, sx, sl, GY - 4); }
    else tearArc(L, sx - 1, sl + 2, GY - 2, 2);
    return w;
  },
  tunnel(L, x, d, C) {
    const w = ri(10, 14); fillGround(L, x, w);
    for (let i = 2; i < w - 2; i++) L.set(x + i, GY - 4, 2);
    for (let i = 3; i < w - 3; i++) L.set(x + i, GY - 5, 2);
    L.set(x + ri(3, w - 4), GY - 4, 3);
    tearRow(L, x + 3, w - 6, GY - 2);
    enemyAt(L, groundEnemy(C), x + ri(4, w - 3), GY - 1);
    if (d > 0.3) enemyAt(L, groundEnemy(C), x + ri(4, w - 3), GY - 1);
    return w;
  },
  fort(L, x, d, C) {
    const w = ri(10, 13); fillGround(L, x, w);
    const bx = x + ri(4, w - 5); fillGround(L, bx, 3, GY - 2);
    enemyAt(L, 'turret', bx + 1, GY - 3);
    tearArc(L, bx - 1, 5, GY - 4, 1);
    if (Math.random() < 0.5) enemyAt(L, groundEnemy(C), x + w - 2, GY - 1);
    return w;
  },
  hill(L, x, d, C) {
    const w = ri(10, 14), h = ri(1, 3), hx = x + ri(2, 4), hw = ri(4, x + w - hx - 2);
    fillGround(L, x, w); fillGround(L, hx, hw, GY - h);
    if (Math.random() < 0.6) enemyAt(L, groundEnemy(C), hx + 1, GY - h - 1);
    tearRow(L, hx, hw, GY - h - 2);
    return w;
  },
  ferry(L, x, d) {
    const pit = ri(8, 11); fillGround(L, x, 3); const c = x + 3; fillGround(L, c + pit, 3);
    const span = pit * T - 48;
    L.platforms.push({ x0: c * T + span / 2, y0: (GY - 1) * T, w: 48, ax: span / 2 - 2, ay: 0, period: 300 - d * 60, phase: Math.random() * 6.28 });
    tearRow(L, c + 2, pit - 4, GY - 3);
    if (Math.random() < 0.3 + d * 0.4) enemyAt(L, 'moth', c + Math.floor(pit / 2), GY - 7);
    return pit + 6;
  },
  lift(L, x, d) {
    fillGround(L, x, 7); const h = ri(5, 6); fillGround(L, x + 7, 4, GY - h); fillGround(L, x + 11, 3);
    const top = (GY - h) * T, bot = (GY - 1) * T;
    L.platforms.push({ x0: (x + 4) * T, y0: (top + bot) / 2, w: 48, ax: 0, ay: (bot - top) / 2, period: 260, phase: Math.random() * 6.28 });
    tearRow(L, x + 7, 4, GY - h - 2); L.tears.push({ x: (x + 5) * T + 8, y: top - 24 });
    if (Math.random() < 0.5) enemyAt(L, 'blob', x + 9, GY - h - 1);
    return 14;
  },
  crumble(L, x, d) {
    const pit = ri(6, 9); fillGround(L, x, 3);
    for (let i = 0; i < pit; i++) L.set(x + 3 + i, GY, 7);
    fillGround(L, x + 3 + pit, 3); tearRow(L, x + 4, pit - 2, GY - 2);
    if (Math.random() < d) enemyAt(L, 'moth', x + 3 + (pit >> 1), GY - 6);
    return pit + 6;
  },
  bounce(L, x, d, C) {
    fillGround(L, x, 13); L.set(x + 3, GY - 1, 8);
    const h = ri(5, 6); fillGround(L, x + 6, 3, GY - h);
    L.set(x + 7, GY - h - 4, 3); tearArc(L, x + 3, 4, GY - 5, 3); tearRow(L, x + 6, 3, GY - h - 1);
    if (Math.random() < 0.5) enemyAt(L, groundEnemy(C), x + 11, GY - 1);
    return 13;
  },
  updraft(L, x) {
    const pit = ri(7, 9); fillGround(L, x, 3); const c = x + 3, vx = c + Math.floor(pit / 2) - 1;
    for (let i = 0; i < 3; i++) L.set(vx + i, ROWS - 1, 9);
    fillGround(L, c + pit, 3);
    for (let k = 0; k < 5; k++) L.tears.push({ x: (vx + 1) * T + 8, y: (GY - 2 - k * 1.5) * T + 8 });
    return pit + 6;
  },
  mace(L, x, d) {
    const w = ri(12, 14); fillGround(L, x, w);
    const n = d > 0.4 && Math.random() < 0.6 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const px = x + (n === 1 ? Math.floor(w / 2) : 4 + i * 6);
      L.set(px, GY - 4, 2);
      L.maces.push({ px: px * T + 8, py: (GY - 4) * T + 8, len: 44, speed: (i % 2 ? -1 : 1) * (0.028 + d * 0.012), ang: Math.random() * 6.28 });
    }
    tearRow(L, x + 2, w - 4, GY - 2);
    return w;
  },
  batcave(L, x) {
    const w = ri(12, 15); fillGround(L, x, w);
    for (let i = 1; i < w - 1; i++) L.set(x + i, GY - 5, 2);
    for (let i = 2; i < w - 2; i++) L.set(x + i, GY - 6, 2);
    const n = ri(2, 3);
    for (let i = 0; i < n; i++) enemyAt(L, 'bat', x + 3 + Math.floor(i * (w - 5) / n), GY - 4);
    L.set(x + ri(3, w - 4), GY - 5, 3); tearRow(L, x + 2, w - 4, GY - 2);
    return w;
  },
  jellypit(L, x) {
    const pit = ri(8, 10); fillGround(L, x, 3); const c = x + 3; fillGround(L, c + pit, 3);
    const n = pit >= 9 ? 3 : 2;
    for (let i = 0; i < n; i++) enemyAt(L, 'jelly', c + Math.round((i + 1) * pit / (n + 1)) - 1, GY, { phase: i * 40 });
    tearArc(L, c, pit, GY - 4, 2);
    return pit + 6;
  },
  eelfield(L, x) {
    const w = ri(12, 15); fillGround(L, x, w); const n = ri(2, 3);
    for (let i = 0; i < n; i++) enemyAt(L, 'eel', x + 3 + i * Math.floor((w - 5) / n), GY - 1, { phase: i * 55 });
    tearRow(L, x + 2, w - 4, GY - 3);
    return w;
  },
  // ---- 灰烬小镇 ----
  rooftops(L, x, d, C) {
    let c = x; fillGround(L, c, 3); c += 3;
    const n = ri(2, 3); let h = ri(2, 3);
    for (let i = 0; i < n; i++) {
      const w = ri(4, 6), frozen = Math.random() < 0.35 + d * 0.3;
      fillGround(L, c, w, GY - h);
      for (let k = 0; k < w; k++) L.set(c + k, GY - h, frozen ? 12 : 13);
      if (Math.random() < 0.5) enemyAt(L, groundEnemy(C), c + ri(1, w - 2), GY - h - 1);
      else tearRow(L, c + 1, w - 2, GY - h - 2);
      if (Math.random() < 0.35) L.set(c + ri(1, w - 2), GY - h - 4, 3);
      c += w;
      if (i < n - 1) c += ri(1, 2 + (d > 0.5 ? 1 : 0)); // alley between houses
      h = clamp(h + ri(-1, 1), 2, 4);
    }
    fillGround(L, c, 3); c += 3;
    return c - x;
  },
  frozenwall(L, x, d, C) {
    const w = ri(9, 12); fillGround(L, x, w);
    const wx = x + ri(4, w - 5), h = ri(2, 4), thick = Math.random() < 0.4 ? 2 : 1;
    for (let k = 1; k <= h; k++) for (let j = 0; j < thick; j++) L.set(wx + j, GY - k, 10);
    tearRow(L, wx + thick + 1, 3, GY - 2);
    if (Math.random() < 0.4) enemyAt(L, groundEnemy(C), x + w - 2, GY - 1);
    return w;
  },
  waxspring(L, x, d, C) {
    fillGround(L, x, 13); L.set(x + 3, GY - 1, 11);
    const h = ri(5, 6); fillGround(L, x + 6, 3, GY - h);
    L.set(x + 7, GY - h - 4, 3); tearArc(L, x + 3, 4, GY - 5, 3); tearRow(L, x + 6, 3, GY - h - 1);
    if (Math.random() < 0.5) enemyAt(L, groundEnemy(C), x + 11, GY - 1);
    return 13;
  },
  // ---- 雨之森 ----
  // a pond: lotus leaves float on the water, a few stand taller on their stalks
  pond(L, x, d) {
    const pit = ri(8, 11); fillGround(L, x, 3); const c = x + 3;
    let px = c + ri(0, 1), row = GY;
    while (px + 2 <= c + pit - 1) {
      const w = ri(2, 3);
      for (let i = 0; i < w; i++) L.set(px + i, row, 14);
      if (Math.random() < 0.6) tearRow(L, px, w, row - 1);
      px += w + ri(1, 2); row = clamp(row + ri(-2, 1), GY - 3, GY);
    }
    if (Math.random() < 0.3 + d * 0.4) enemyAt(L, 'moth', c + (pit >> 1), GY - 7);
    fillGround(L, c + pit, 3);
    return pit + 6;
  },
  // big leaves held high over the path: a roof against the rain, and a step up
  canopy(L, x, d, C) {
    const w = ri(11, 14); fillGround(L, x, w);
    const n = w >= 13 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      const lw = ri(3, 4), lx = x + 2 + k * 6 + ri(0, 1), row = GY - ri(3, 4);
      for (let i = 0; i < lw; i++) L.set(lx + i, row, 14);
      tearRow(L, lx, lw, row - 1);
    }
    if (Math.random() < 0.7) enemyAt(L, groundEnemy(C), x + ri(3, w - 2), GY - 1);
    return w;
  },
  // 发光水母弹跳链: a long pool crossed only by bouncing from one jellyfish to the next
  jellychain(L, x) {
    const n = ri(3, 4), pit = n * 3 + 2; fillGround(L, x, 3); const c = x + 3;
    for (let i = 0; i < n; i++) enemyAt(L, 'jelly', c + 1 + i * 3, GY - (i % 2), { phase: i * 30 });
    tearArc(L, c, pit, GY - 5, 2);
    fillGround(L, c + pit, 3);
    return pit + 6;
  },
  // ---- 镜湖 ----
  // stepping stones of ice across open water. Some are only reflections (18): look at the lake under them,
  // a real slab has its reflection there and a false one has none. There is always a way across on real ones.
  mirrorpond(L, x, d) {
    const pit = ri(9, 12); fillGround(L, x, 3); const c = x + 3;
    const first = !L.marks.some(m => m.key === 'pond'); // the first pond of a floor always shows one false slab
    L.marks.push({ x: c * T, key: 'pond' });
    let px = c + 1, fakes = 0;
    while (px + 2 <= c + pit - 1) {
      const row = GY - ri(1, 2);
      for (let i = 0; i < 2; i++) L.set(px + i, row, 6);
      if (Math.random() < 0.6) tearRow(L, px, 2, row - 1);
      const gap = ri(2, 3);
      // a false slab where the gap is: crossing on it looks like a short step and saves a jump
      if (px + 2 + gap <= c + pit - 1 && ((first && !fakes) || Math.random() < 0.45 + d * 0.35)) {
        for (let i = 0; i < gap; i++) L.set(px + 2 + i, row, 18);
        fakes++;
      }
      px += 2 + gap;
    }
    fillGround(L, c + pit, 3);
    return pit + 6;
  },
  // a stretch of the lake where the light is reflected: walk into it and you fall up onto the underside of the ice shelf,
  // cross upside down (the gaps in the shelf open onto the sky), and drop back down on the far shore
  flipbridge(L, x, d) {
    const pit = ri(10, 14), c = x + 3, row = GY - 9; fillGround(L, x, 3);
    for (let i = -1; i <= pit; i++) L.set(c + i, row, 1);
    // gaps two tiles wide, the first well past where the wick lands, and three tiles of shelf between two of them
    for (let k = 0, gx = c + 5, n = d > 0.35 ? ri(1, 2) : ri(0, 1); k < n && gx + 4 <= c + pit; k++, gx += 5) { L.set(gx, row, 0); L.set(gx + 1, row, 0); }
    L.flips.push({ x0: c * T, x1: (c + pit) * T, row });
    L.marks.push({ x: c * T, key: 'flip' });
    for (let i = 1; i < pit - 1; i += 2) if (L.get(c + i, row)) L.tears.push({ x: (c + i) * T + 8, y: (row + 1) * T + 10 });
    fillGround(L, c + pit, 3);
    return pit + 6;
  },
  // bare lake ice: slippery underfoot
  icefield(L, x, d, C) {
    const w = ri(10, 13); fillGround(L, x, w);
    for (let i = 2; i < w - 2; i++) L.set(x + i, GY, 17);
    if (Math.random() < 0.6) enemyAt(L, groundEnemy(C), x + ri(4, w - 3), GY - 1);
    if (Math.random() < 0.5) { const bx = x + ri(3, w - 5); L.set(bx, GY - 4, 3); L.set(bx + 1, GY - 4, 2); tearRow(L, bx, 2, GY - 5); }
    else tearArc(L, x + 2, w - 4, GY - 2, 1.5);
    return w;
  }
};
// name, first floor it can appear on, base weight, extra weight at full difficulty
const CHUNK_TABLE = {
  1: [['flat', 1, 3, 0], ['gap', 1, 1.6, 1.6], ['stairs', 1, 1.2, 0], ['pillars', 1, 0.9, 1.5], ['floaters', 1, 0.7, 1.2],
    ['spikes', 2, 0.6, 1.2], ['tunnel', 1, 0.9, 0], ['hill', 1, 1.1, 0], ['crumble', 2, 0.7, 1], ['rooftops', 1, 1.6, 0.8],
    ['frozenwall', 1, 1.1, 0.4], ['waxspring', 1, 0.9, 0.3], ['batcave', 2, 0.6, 0.8], ['ferry', 2, 0.5, 0.6], ['lift', 3, 0.5, 0.5]],
  2: [['flat', 1, 2.4, 0], ['gap', 1, 1.3, 1.3], ['stairs', 1, 0.9, 0], ['pillars', 1, 0.8, 1.2], ['floaters', 1, 0.6, 1], ['hill', 1, 1, 0],
    ['tunnel', 1, 0.7, 0], ['canopy', 1, 1.8, 0.4], ['pond', 1, 1.5, 0.8], ['jellypit', 1, 0.8, 0.6], ['jellychain', 2, 0.6, 1],
    ['eelfield', 2, 0.7, 0.8], ['crumble', 2, 0.6, 0.9], ['waxspring', 1, 0.6, 0.2], ['updraft', 2, 0.5, 0.4], ['ferry', 2, 0.5, 0.6],
    ['spikes', 2, 0.5, 1], ['lift', 3, 0.4, 0.4]],
  3: [['flat', 1, 2.2, 0], ['gap', 1, 1.1, 1.2], ['stairs', 1, 0.8, 0], ['pillars', 1, 0.8, 1.2], ['floaters', 1, 0.5, 0.8], ['hill', 1, 0.9, 0],
    ['tunnel', 1, 0.6, 0], ['mirrorpond', 1, 1.8, 0.8], ['flipbridge', 1, 1.3, 0.8], ['icefield', 1, 1, 0.3], ['spikes', 2, 0.6, 1],
    ['crumble', 2, 0.5, 0.8], ['ferry', 2, 0.5, 0.6], ['batcave', 2, 0.6, 0.8], ['lift', 3, 0.4, 0.4], ['mace', 3, 0.4, 0.6]]
};
// the first floor of a chapter teaches its own ground early: chunk number → name
const FIRST_CHUNKS = { 3: { 1: 'mirrorpond', 3: 'flipbridge' } };
function pickChunk(C, d) {
  const list = (CHUNK_TABLE[C.ch] || CHUNK_TABLE[1]).filter(c => C.floor >= c[1]);
  let x = Math.random() * list.reduce((a, c) => a + c[2] + c[3] * d, 0);
  for (const c of list) { x -= c[2] + c[3] * d; if (x <= 0) return c[0]; }
  return 'flat';
}

// ---- lamp posts: each one has a fixed id, so the ones you light stay lit in later runs ----
function placeLamps(L, prefix) {
  L.lamps = [];
  const third = (L.w - 30) / 3, lit = Meta.data ? Meta.data.lit_lamp_ids : [];
  for (let s = 0; s < 3; s++) {
    for (let tries = 0; tries < 40; tries++) {
      const tx = Math.floor(14 + s * third + Math.random() * third);
      if (L.get(tx, GY) === 1 && !L.get(tx, GY - 1) && !L.get(tx, GY - 2) && !L.get(tx, GY - 3) && L.get(tx - 1, GY - 1) !== 5 && L.get(tx + 1, GY - 1) !== 5) {
        const id = `${prefix}-${s}`;
        L.lamps.push({ id, x: tx * T + 4, y: GY * T - 30, lit: lit.includes(id), visited: false, flick: 0 }); break;
      }
    }
  }
}
// wax statues: townsfolk asleep in the wax. Decoration that sometimes murmurs.
function placeStatues(L, n) {
  L.statues = [];
  for (let tries = 0; tries < 60 && L.statues.length < n; tries++) {
    const tx = ri(10, L.w - 16);
    if (L.get(tx, GY) !== 1 || L.get(tx, GY - 1) || L.get(tx, GY - 2) || L.get(tx - 1, GY - 1) === 5 || L.get(tx + 1, GY - 1) === 5) continue;
    if (L.lamps.some(l => Math.abs(l.x - tx * T) < 40) || L.statues.some(s => Math.abs(s.x - tx * T) < 90)) continue;
    L.statues.push({ x: tx * T + 2, y: GY * T, kind: ri(0, 3), flip: Math.random() < 0.5, spoke: false, slump: 0, wake: 0 });
  }
}

// ---- what only clear blue fire shows (守火): pictures under the grime, star bridges, and one 青焰密室 a floor ----
// The murals tell what the people here remember; the one beside the star bridges draws the way up.
const MURAL_KINDS = { 1: ['lamps', 'kite', 'sunrise'], 2: ['dew', 'leaf', 'quarrel'], 3: ['valley', 'cage', 'hunger'], 4: ['bell', 'promise', 'clock'] };
function placeMurals(L) {
  const kinds = MURAL_KINDS[L.ch]; if (!kinds) return;
  const order = kinds.slice().sort(() => Math.random() - 0.5);
  for (let k = 0; k < 3; k++) {
    let tx = Math.floor(16 + (k + 0.5) * (L.w - 40) / 3);
    for (let n = 0; n < 30 && !(L.solid(tx, GY) && !L.get(tx, GY - 4) && !L.get(tx + 3, GY - 4)); n++) tx++;
    if (L.murals.some(m => Math.abs(m.x - tx * T) < 90)) continue;
    L.murals.push({ x: tx * T, y: GY * T - 76, kind: order[k] });
  }
}
// 青焰密室: flat ground, two star bridges up, and a small room of 青焰石 high over the path, open on the near side.
// Three easy hops, each a full jump while running: ground → bridge (3 rows up) → bridge (3 more) → the room's floor (2 more).
// Inside, one shrine for every time 守火 was chosen; each holds a blessing of 灯魂 rarity or better.
const SECRET_W = 21;
function secretChunk(L, x, n) {
  fillGround(L, x, SECRET_W);
  for (let i = 2; i <= 5; i++) L.set(x + i, GY - 3, 15);
  for (let i = 6; i <= 9; i++) L.set(x + i, GY - 6, 15);
  const r = x + 11; // the room: 8 tiles wide, its floor 8 rows up, 4 rows inside, open towards the bridges
  for (let i = 0; i < 8; i++) { L.set(r + i, GY - 8, 16); L.set(r + i, GY - 13, 16); }
  for (let y = GY - 12; y <= GY - 9; y++) L.set(r + 7, y, 16);
  L.secret = { x: r * T, y: (GY - 13) * T, w: 8 * T, h: 6 * T, from: x * T, // from: where the way up starts
    floor: (GY - 8) * T, in: { x0: r * T, x1: (r + 7) * T }, door: -1 };   // inside: x0..x1 over the floor, open on the left
  for (let k = 0; k < n; k++) L.shrines.push({ x: (r + 4 - (n - 1) + k * 2) * T, y: (GY - 8) * T, used: false });
  L.murals.push({ x: x * T - 58, y: GY * T - 76, kind: 'path' }); // just before the steps: the way up, drawn
  return SECRET_W;
}
// 守火: a stretch of star bridge over flat ground, one more on each floor for every time 守火 was chosen. Two hops up
// (3 rows, then 3 more), tears along both bridges, a seal box over the upper one, and a 隐影 moth over it all.
const STAR_W = 13;
function starChunk(L, x) {
  fillGround(L, x, STAR_W);
  for (let i = 1; i <= 4; i++) L.set(x + i, GY - 3, 15);
  for (let i = 6; i <= 10; i++) L.set(x + i, GY - 6, 15);
  tearRow(L, x + 2, 3, GY - 4); tearRow(L, x + 6, 2, GY - 7); tearRow(L, x + 9, 2, GY - 7);
  L.set(x + 8, GY - 10, 3);
  L.stars.push({ x: x * T, y: (GY - 6) * T, w: STAR_W * T, box: { tx: x + 8, ty: GY - 10 } });
  enemyAt(L, 'moth', x + 11, GY - 9, { veiled: true });
  return STAR_W;
}
function addBoxRows(L) {
  for (let tx = 14; tx < L.w - 18; tx += 6) {
    let ok = true;
    for (let i = 0; i < 3; i++) if (!L.solid(tx + i, GY) || L.get(tx + i, GY - 1) || L.get(tx + i, GY - 4) || L.get(tx + i, GY - 5) || L.get(tx + i, GY - 3)) ok = false;
    if (!ok) continue;
    for (let i = 0; i < 3; i++) L.set(tx + i, GY - 4, Math.random() < 0.6 ? 3 : 2);
    tearRow(L, tx, 3, GY - 5);
  }
}
// 雨之森: wherever the open ground runs on too long without a roof, a lotus leaf grows over it
function addShelters(L) {
  let last = 4;
  for (let tx = 14; tx < L.w - 16; tx++) {
    if (!L.solid(tx, GY)) continue;
    if (roofOver(L, tx * T + 8, (GY - 1) * T)) { last = tx; continue; }
    if (tx - last < 22) continue;
    let ok = true;
    for (let i = 0; i < 3; i++) for (let k = 1; k <= 5; k++) if (!L.solid(tx + i, GY) || L.get(tx + i, GY - k)) ok = false;
    if (!ok) continue;
    for (let i = 0; i < 3; i++) L.set(tx + i, GY - 4, 14);
    last = tx;
  }
}
// anything overhead keeps the rain off: a lotus leaf, a plank, a brick, a roof (a star bridge is only light)
function roofOver(L, x, y) {
  const tx = Math.floor(x / T);
  for (let ty = Math.floor(y / T); ty >= 0; ty--) { const v = L.get(tx, ty); if (SOLID_T[v] === 1 || v === 6 || v === 7 || v === 14) return true; }
  return false;
}
// The chapter's story relic waits in one seal box on its second floor.
const CHAPTER_RELIC = { 1: 'kite', 2: 'dew', 3: 'mirror_shard' };
function chooseRelicBox(L) {
  const rel = CHAPTER_RELIC[L.ch];
  if (!rel || L.floor !== 2 || !G.run || G.run.relics.includes(rel)) return;
  let boxes = [];
  for (let tx = 12; tx < L.w - 16; tx++) for (let ty = 2; ty < GY; ty++) if (L.get(tx, ty) === 3) boxes.push({ tx, ty });
  if (!boxes.length) {
    for (let tx = 20; tx < L.w - 20; tx++) {
      if (L.get(tx, GY) === 1 && [1, 2, 3, 4, 5].every(k => !L.get(tx, GY - k)) && !L.get(tx - 1, GY - 1) && !L.get(tx + 1, GY - 1)) { L.set(tx, GY - 4, 3); boxes = [{ tx, ty: GY - 4 }]; break; }
    }
  }
  if (boxes.length) L.relicBox = Object.assign(pick(boxes), { id: rel });
}

// 影势 (state.js): a few more shadows, wherever one fits. Outside: on firm ground, or a moth in the air over it.
// In the tower: on a sound plank, a bat under one, or a moth beside one; never on the first or the last landing.
function addUmbraSpawns(L, pool) {
  const shadows = L.spawns.filter(s => !EDEF[s.type].friendly).length;
  const want = Math.round(shadows * (Math.min(UMBRA.countCap, UMBRA.count * umbraOf(G.run)) + modeOf(G.run).count[clamp(L.ch, 1, 4) - 1] - 1)); // and in 困难 many more
  const free = (tx, ty) => !L.get(tx, ty) && L.spawns.every(s => Math.abs(s.tx - tx) > 2 || Math.abs(s.ty - ty) > 3);
  let n = 0;
  for (let k = 0; n < want && k < 400; k++) {
    const type = pick(pool), tx = L.vertical ? ri(2, TOWER_W - 3) : ri(16, L.w - 18), ty = L.vertical ? ri(TOWER_SKY + 4, L.h - 8) : GY;
    if (L.vertical ? L.get(tx, ty) !== 6 : !L.solid(tx, ty)) continue;
    let at = null;
    if (type === 'bat') { if (L.vertical && free(tx, ty + 1) && free(tx, ty + 2)) at = { ty, dy: 4 }; } // hangs under the plank
    else if (type === 'moth') { const y = ty - (L.vertical ? 3 : 6); if (free(tx, y) && free(tx, y + 1)) at = { ty: y }; }
    else if (free(tx, ty - 1) && !L.get(tx, ty - 2)) at = { ty: ty - 1 };
    if (!at) continue;
    enemyAt(L, type, tx, at.ty, at.dy ? { dy: at.dy } : undefined); n++;
  }
  L.umbra = { base: shadows, added: n }; // (for the tests)
}
// ---- 分火: the light the companions bring, and the shadows it draws ----
// Every companion walking with the wick brings one more seal box to each floor and leaves one 回火物 on the way:
// 赫尔 a 街角小灯, 缪拉 a 温露, 维恩 a 暖镜. Touched, it gives flame back, once (combat.js, updateHeals). Each light draws a
// 扑灯影 from further along the way, which flies straight for it and snuffs it out: to keep a light for later, catch the
// 扑灯影 first.
function shareWorld(L) {
  const allies = alliesWith(G.run), S = ROUTE_FX.share;
  if (!allies.length || L.kind === 'treasure') return;
  const boxes = () => { let n = 0; for (let i = 0; i < L.t.length; i++) if (L.t[i] === 3) n++; return n; }, had = boxes();
  const want = allies.length * S.allyBoxes;
  if (L.vertical) for (let k = 0; k < 3 && boxes() - had < want; k++) towerBoxes(L, want - (boxes() - had)); // spacing starts over each try
  else groundBoxes(L, want);
  L.shareBoxes = boxes() - had; // how many the companions brought (the smoke test reads it)
  allies.forEach((key, i) => {
    const at = L.vertical ? towerHealSpot(L, i, allies.length) : groundHealSpot(L, i, allies.length);
    if (!at) return;
    L.heals.push({ x: at.tx * T + 8, y: at.ty * T, kind: ALLY_HEAL[key], ally: key, used: false, snuffed: false, t: ri(0, 99) });
    const m = L.vertical ? { tx: clamp(at.tx + ri(-5, 5), 3, TOWER_W - 4), ty: at.ty - ri(8, 10) } // above: the wick climbs up to it
      : { tx: Math.min(L.w - 18, at.tx + ri(9, 12)), ty: GY - ri(5, 6) };                            // further on: the wick walks to it
    enemyAt(L, 'pouncer', m.tx, m.ty, { heal: L.heals.length - 1 });
  });
}
// seal boxes over open ground, four rows up, well apart from each other and from the boxes already there
function groundBoxes(L, n) {
  const near = tx => { for (let x = tx - 6; x <= tx + 6; x++) for (let y = 2; y < GY; y++) if (L.get(x, y) === 3) return true; return false; };
  const spots = [];
  for (let tx = 16; tx < L.w - 20; tx++) {
    if (!L.solid(tx, GY) || [1, 2, 3, 4, 5].some(k => L.get(tx, GY - k)) || L.get(tx - 1, GY - 4) || L.get(tx + 1, GY - 4)) continue;
    if (!L.lamps.some(l => Math.abs(l.x - tx * T) < 40)) spots.push(tx);
  }
  let placed = 0;
  for (const tx of spots.sort(() => Math.random() - 0.5)) {
    if (placed >= n) break;
    if (!near(tx)) { L.set(tx, GY - 4, 3); placed++; }
  }
  return placed;
}
// a light stands on open ground; the lights spread out along the floor
function groundHealSpot(L, i, n) {
  const want = Math.round(18 + (i + 0.5) * (L.w - 44) / n);
  for (let d = 0; d < 40; d++) for (const tx of [want + d, want - d]) {
    if (tx < 14 || tx > L.w - 24 || !L.solid(tx, GY) || !L.solid(tx + 1, GY)) continue;
    if ([1, 2, 3].some(k => L.get(tx, GY - k) || L.get(tx + 1, GY - k))) continue;
    if (L.lamps.some(l => Math.abs(l.x - tx * T) < 48) || L.statues.some(s => Math.abs(s.x - tx * T) < 32)) continue;
    if (L.spawns.some(s => Math.abs(s.tx - tx) < 3 && s.ty >= GY - 3)) continue;
    return { tx, ty: GY };
  }
  return null;
}
// in the tower: on a sound plank with room above it, the lights spread out from the foot to the top
function towerHealSpot(L, i, n) {
  const top = TOWER_SKY + 6, bottom = L.h - 7, want = Math.round(bottom - (i + 0.5) * (bottom - top) / n);
  for (let d = 0; d < 30; d++) for (const ty of [want + d, want - d]) {
    if (ty < top || ty > bottom) continue;
    const xs = [];
    for (let tx = 2; tx < TOWER_W - 3; tx++) {
      if (L.get(tx, ty) !== 6 || L.get(tx + 1, ty) !== 6 || [1, 2, 3].some(k => L.get(tx, ty - k) || L.get(tx + 1, ty - k))) continue;
      if (L.lamps.some(l => Math.abs(l.x - tx * T) < 40 && Math.abs(l.y + 30 - ty * T) < 40)) continue;
      if (L.statues.some(s => Math.abs(s.x - tx * T) < 32 && Math.abs(s.y - ty * T) < 8) || L.bells.some(b => Math.abs(b.x - tx * T) < 32 && Math.abs(b.top + 22 - ty * T) < 24)) continue;
      xs.push(tx);
    }
    if (xs.length) return { tx: pick(xs), ty };
  }
  return null;
}
// ---- 吞火: what the wick swallowed comes back (state.js DEVOUR_WORLD) ----
// 蜡魂 rise from 蜡泊 left on this floor (one melted figure each), spread along the way; a swallowed keeper's shadow waits
// a little past the middle of his next chapter's second floor.
function devourWorld(L) {
  const R = G.run; if (!R || L.kind === 'treasure') return;
  const n = R.soulsDue || 0;
  for (let i = 0; i < n; i++) {
    const at = L.vertical ? towerSpot(L, i, n, 3) : groundSpot(L, (i + 1) / (n + 1), 3);
    if (!at) continue;
    L.statues.push({ x: at.tx * T + 2, y: at.ty * T, kind: ri(0, 3), flip: Math.random() < 0.5, spoke: true, slump: 1, wake: 0, soul: true });
    enemyAt(L, 'waxsoul', at.tx, at.ty - 1, { statue: L.statues.length - 1 });
  }
  L.souls = n;
  const k = keeperShadeFor(R, L.ch, L.floor);
  if (!k) return;
  const at = L.vertical ? towerSpot(L, 0, 1, 5) : groundSpot(L, 0.58, 5);
  if (at) { enemyAt(L, 'kshade', at.tx, at.ty - 1, { form: k }); L.kshade = k; }
}
// flat open ground with `room` empty rows over it, near the given share of the floor's length, away from lamps and figures
function groundSpot(L, share, room) {
  const want = Math.round(16 + share * (L.w - 40));
  for (let d = 0; d < 50; d++) for (const tx of [want + d, want - d]) {
    if (tx < 14 || tx > L.w - 22 || !L.solid(tx, GY) || !L.solid(tx - 1, GY) || !L.solid(tx + 1, GY)) continue;
    let free = true;
    for (let k = 1; k <= room && free; k++) for (let dx = -1; dx <= 1; dx++) if (L.get(tx + dx, GY - k)) free = false;
    if (!free || L.lamps.some(l => Math.abs(l.x - tx * T) < 40) || L.statues.some(s => Math.abs(s.x - tx * T) < 40)) continue;
    if (L.heals.some(h => Math.abs(h.x - tx * T) < 40) || L.spawns.some(s => Math.abs(s.tx - tx) < 3 && s.ty >= GY - 3)) continue;
    return { tx, ty: GY };
  }
  return null;
}
// in the tower: a sound plank with room over it, the i-th of n spread from the foot to the top
function towerSpot(L, i, n, room) {
  const top = TOWER_SKY + 6, bottom = L.h - 7, want = Math.round(bottom - (i + 0.5) * (bottom - top) / n);
  for (let d = 0; d < 30; d++) for (const ty of [want + d, want - d]) {
    if (ty < top || ty > bottom) continue;
    const xs = [];
    for (let tx = 3; tx < TOWER_W - 3; tx++) {
      if (L.get(tx, ty) !== 6 || L.get(tx - 1, ty) !== 6 || L.get(tx + 1, ty) !== 6) continue;
      let free = true;
      for (let k = 1; k <= room && free; k++) for (let dx = -1; dx <= 1; dx++) if (L.get(tx + dx, ty - k)) free = false;
      if (!free || L.statues.some(s => Math.abs(s.x - tx * T) < 32 && Math.abs(s.y - ty * T) < 8)) continue;
      if (L.lamps.some(l => Math.abs(l.x - tx * T) < 40 && Math.abs(l.y + 30 - ty * T) < 40)) continue;
      if (L.bells.some(b => Math.abs(b.x - tx * T) < 32 && Math.abs(b.top + 22 - ty * T) < 24)) continue;
      xs.push(tx);
    }
    if (xs.length) return { tx: pick(xs), ty };
  }
  return null;
}
// ---- 守火: what the clear blue fire shows besides the way (state.js ROUTE_FX.keep) ----
// A share of the shadows only shows inside the wick's light (隐影, drawn in draw-actors.js); in the tower the stretches of
// star bridge go up beside a step (on the ground they are chunks of their own, starChunk); a 守密影 keeps the 青焰密室,
// and its shrines stay dark until it is beaten (combat.js wardenGone).
const STAR_SPREAD = { 1: [0.25], 2: [0.25, 0.75], 3: [0.2, 0.45, 0.75] }; // where along a floor (of its chunks) the stretches go
function keepWorld(L) {
  const R = G.run; if (!R || !R.seeHidden) return;
  if (L.vertical && L.kind !== 'treasure') towerStars(L, R.starStretches || 0);
  for (const s of L.spawns) { const D = EDEF[s.type]; if (D.shade && !D.fixed && !D.friendly && !s.veiled && Math.random() < R.veil) s.veiled = true; }
  const S = L.secret; if (!S || L.kind === 'treasure') return;
  const tx = S.door < 0 ? S.in.x1 / T - 2 : S.in.x0 / T + 1; // at the back of the room, by the shrines
  enemyAt(L, 'warden', tx, S.floor / T - 1);
  for (const sh of L.shrines) sh.locked = true;
}
// in the tower: two short star bridges going up beside a step (2 or 3 rows up and 0-2 tiles out, then 3 rows more,
// straight up or a step further out), tears on both, a seal box over the upper one and a 隐影 moth beside it. Star bridges
// never stop a jump from below, so only the bridges (with room over them) and the box (with room under it) need open air;
// nothing else may be close: a lamp, a figure, a bell or the way it throws the wick, a lift's path, the 青焰密室.
function towerStars(L, n) {
  const steps = [];
  for (let y = TOWER_SKY + 12; y < L.h - 6; y++) for (let a = 1; a < TOWER_W - 1; a++) {
    if (L.get(a, y) !== 6 || L.get(a - 1, y) === 6) continue;
    let b = a; while (L.get(b + 1, y) === 6) b++;
    if (b - a < TOWER_W - 5) steps.push({ a, b, y });
    else for (let x = 3; x < TOWER_W - 4; x += 4) steps.push({ a: x, b: x + 1, y }); // a landing: from anywhere along it
  }
  const top = TOWER_SKY + 6, bottom = L.h - 7, S = L.secret;
  const free = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x < 1 || x > TOWER_W - 2 || L.get(x, y)) return false; return true; };
  const bridge = (a, y) => free(a - 1, y, a + 3, y) && free(a, y - 2, a + 2, y - 1) && free(a, y + 1, a + 2, y + 1); // apart, room to stand
  const near = (x0, y0, x1, y1) => L.bells.some(b => b.x + 20 > x0 * T - 32 && b.x < (x1 + 1) * T + 32 && b.top - BELL_ROWS * T < (y1 + 1) * T && b.top + 22 > y0 * T) // and the way it throws the wick
    || L.platforms.some(q => q.x0 + q.w > x0 * T - 16 && q.x0 < (x1 + 1) * T + 16 && q.y0 + q.ay > y0 * T - 32 && q.y0 - q.ay < (y1 + 2) * T)
    || L.lamps.some(l => l.x > x0 * T - 24 && l.x < (x1 + 1) * T + 24 && l.y + 30 > y0 * T && l.y < (y1 + 1) * T)
    || L.statues.some(q => q.x > x0 * T - 24 && q.x < (x1 + 1) * T + 24 && q.y > y0 * T && q.y < (y1 + 2) * T)
    || (S && S.x < (x1 + 3) * T && S.x + S.w > (x0 - 2) * T && S.y < (y1 + 2) * T && S.floor + 8 * T > y0 * T);
  const shapes = [];
  for (const dy of [3, 2]) for (const gap of [0, 1, 2]) for (const out of [2, 0]) shapes.push({ dy, gap, out });
  let placed = 0;
  const rows = []; // the steps they climb off: 8 rows apart if they fit, else 5
  for (const apart of [8, 5]) for (let i = 0; i < n && placed < n; i++) {
    const want = Math.round(bottom - (i + 0.5) * (bottom - top) / n);
    const order = steps.filter(s => rows.every(y => Math.abs(y - s.y) >= apart)).sort((p, q) => Math.abs(p.y - want) - Math.abs(q.y - want) + rnd(-3, 3));
    search: for (const s of order) {
      const wide = s.a - 1 > TOWER_W - 2 - s.b ? -1 : 1; // the wider side first
      for (const side of [wide, -wide]) for (const { dy, gap, out } of shapes) {
        const a1 = side > 0 ? s.b + 1 + gap : s.a - 3 - gap, y1 = s.y - dy, a2 = a1 + side * out, y2 = y1 - 3, bx = a2 + 1, by = y2 - 4;
        if (!bridge(a1, y1) || !bridge(a2, y2) || !free(bx - 1, by - 1, bx + 1, y2 - 1)) continue;
        if (near(Math.min(a1, a2) - 1, by - 1, Math.max(a1, a2) + 3, s.y) || L.spawns.some(q => Math.abs(q.tx - bx) <= 2 && q.ty >= by - 2 && q.ty <= y2)) continue;
        for (let k = 0; k < 3; k++) { L.set(a1 + k, y1, 15); L.set(a2 + k, y2, 15); }
        tearRow(L, a1, 3, y1 - 1); tearRow(L, a2, 3, y2 - 1);
        L.set(bx, by, 3);
        const mx = clamp(bx + side * 3, 2, TOWER_W - 3);
        enemyAt(L, 'moth', L.get(mx, y2 - 2) ? bx : mx, y2 - 2, { veiled: true });
        L.stars.push({ x: (Math.min(a1, a2) - 1) * T, y: y2 * T, w: (Math.abs(a2 - a1) + 5) * T, box: { tx: bx, ty: by } });
        rows.push(s.y); placed++; break search;
      }
    }
  }
  return placed;
}
function generateFloor(ch, floor, kind = 'normal') {
  if (floor > FLOORS) return genBossArena(ch);
  if (lookFor(ch).tower) return generateTower(ch, floor, kind);
  const diff = diffOf(ch, floor), d = Math.min(1, (diff - 1) / 12);
  const C = { ch, floor, diff, pool: enemyPoolFor(ch, floor) };
  const chunks = kind === 'treasure' ? 6 : 7 + floor, secret = G.run ? G.run.secretRooms : 0;
  const stars = kind === 'treasure' || !G.run ? 0 : G.run.starStretches || 0; // 守火: after these chunks, spread out, never by the room
  const starAt = (STAR_SPREAD[stars] || []).map(f => { const i = Math.floor(f * chunks); return secret && i === (chunks >> 1) ? i + 1 : i; });
  const toy = toyFor(ch, floor, kind); let toyAt = toy ? Math.floor(chunks * 0.35) : -1; // a 顽影's game, about a third of the way along
  while (toy && (starAt.includes(toyAt) || (secret && toyAt === (chunks >> 1)))) toyAt++;
  const heapAt = heapPlaces(kind, chunks, [toyAt, secret ? chunks >> 1 : -1, ...starAt]); // 影堆 (heaps.js)
  const L = new Level(30 + chunks * 28 + 30 + (secret ? SECRET_W : 0) + stars * STAR_W + (toy ? toyWidth(toy) : 0) + heapAt.length * HEAP.width);
  L.ch = ch; L.floor = floor;
  fillGround(L, 0, 12); tearRow(L, 5, 4, GY - 2);
  let x = 12, last = '';
  for (let i = 0; i < chunks; i++) {
    let c = (FIRST_CHUNKS[ch] && floor === 1 && FIRST_CHUNKS[ch][i]) || pickChunk(C, d); if (c === last) c = 'flat';
    if (kind === 'treasure' && ['batcave', 'tunnel', 'spikes'].includes(c)) c = pick(['flat', 'hill', 'waxspring', 'stairs']);
    x += CHUNKS[c](L, x, d, C); last = c;
    if (secret && i === (chunks >> 1)) { x += secretChunk(L, x, secret); last = 'flat'; } // 守火 only: halfway along
    for (const k of starAt) if (k === i) { x += starChunk(L, x); last = 'flat'; }
    if (i === toyAt && TOYS[toy].n) { x += toyChunk(L, x, toy); last = 'flat'; }
    if (heapAt.includes(i)) { x += heapChunk(L, x, C.pool, kind === 'elite'); last = 'flat'; }
  }
  fillGround(L, x, 14); L.candle = { x: (x + 7) * T, y: GY * T, hidden: false }; x += 14;
  L.w = x; L.kind = kind;
  if (kind === 'treasure') { L.spawns = []; addBoxRows(L); }
  if (kind === 'elite') {
    for (let i = 0; i < chunks; i++) {
      const tx = ri(16, L.w - 18);
      if (L.solid(tx, GY) && !L.get(tx, GY - 1) && !L.get(tx, GY - 2)) enemyAt(L, pick(enemyPoolFor(ch, floor + 1)), tx, GY - 1);
    }
  }
  if (lookFor(ch).rain) addShelters(L);
  if (kind !== 'treasure') placeLamps(L, `${ch}-${floor}`);
  placeStatues(L, ri(3, 5));
  placeMurals(L);
  chooseRelicBox(L);
  addUmbraSpawns(L, enemyPoolFor(ch, kind === 'elite' ? floor + 1 : floor)); quietToy(L);
  shareWorld(L); devourWorld(L); keepWorld(L);
  if (toy) openToy(L, toy);
  placeStand(L); placeDusk(L, ch, floor, kind); // 夜影 (tiers.js)
  if (ch === 1 && floor === 1) L.paintings.push({ x: 5 * T, y: GY * T - 70, w: 48, h: 34, lore: 'gate_01', seen: false });
  if (ch === 3 && floor === 1) L.paintings.push({ x: 5 * T, y: GY * T - 60, w: 40, h: 60, lore: 'lake_01', seen: false, kind: 'mirror' }); // a great mirror on the shore
  return L;
}

// ---- 风之钟楼: a tower, climbed from the bottom up ----
// One screen wide; the view follows the wick up (main.js). Three stretches of climbing. The first two end at a landing,
// a floor of planks across the tower (the wick jumps up through it, and a fall stops on it) with a street lamp by the wall;
// the last ends at the top, by the candle. Every step is one jump from the step below it: 2 rows up with up to 4 tiles
// between them, 3 rows with up to 2, and 4 rows only straight up through the plank. Besides planks: rotten planks, lifts
// going up and down, and bronze bells: land on a bell's crown and it rings and throws the wick up through the step above.
// Gusts of wind cross the tower now and then (rain.js).
const TOWER_W = 30, TOWER_SKY = 8; // TOWER_SKY: rows of night over the top landing
const LIFT_ROWS = 6, BELL_ROWS = 9; // how far a lift carries the wick; how far over the bell's step the next step hangs
const BELL_JUMP = 9.6; // a bell throws the wick about nine rows up (combat.js)
function towerPool(floor) {
  const p = ['blob', 'bat', 'bat', 'moth'];
  if (floor >= 2) p.push('hopper', 'moth');
  if (floor >= 3) p.push('spiker');
  if (runFire(G.run) === 'devour') p.push(...DEVOUR_WORLD.pool.filter(t => t !== 'caster')); // its step-through needs flat ground
  return p;
}
function generateTower(ch, floor, kind) {
  const diff = diffOf(ch, floor), d = Math.min(1, (diff - 1) / 12), secret = G.run ? G.run.secretRooms : 0;
  const len = [0, 1, 2].map(() => 19 + floor * 2 + ri(0, 4)), toy = toyFor(ch, floor, kind); // how many rows each stretch climbs
  const H = TOWER_SKY + len[0] + len[1] + len[2] + 3;
  const L = new Level(TOWER_W, H); L.ch = ch; L.floor = floor; L.kind = kind; L.vertical = true;
  for (let y = 0; y < H; y++) { L.set(0, y, 1); L.set(TOWER_W - 1, y, 1); } // the tower's walls
  let row = H - 3; fillGround(L, 1, TOWER_W - 2, row);
  L.start = { x: 3 * T + 3, y: row * T };
  tearRow(L, 7, 4, row - 1);
  const C = { ch, floor, d, kind, pool: towerPool(floor), lifts: 0, bells: 0, avoid: null };
  const lit = Meta.data ? Meta.data.lit_lamp_ids : [];
  let cur = { a: 1, b: TOWER_W - 2, y: row };
  for (let s = 0; s < 3; s++) {
    const top = row - len[s];
    climb(L, cur, top, C); C.avoid = null;
    for (let x = 1; x < TOWER_W - 1; x++) L.set(x, top, 6); // the landing: planks right across the tower
    if (s < 2) {
      const left = s === 0, tx = left ? 2 : TOWER_W - 3, id = `${ch}-${floor}-${s}`;
      L.lamps.push({ id, x: tx * T + 4, y: top * T - 30, lit: lit.includes(id), visited: false, flick: 0 });
      L.banners.push({ x: (left ? TOWER_W - 4 : 3) * T, y: top * T }); // on the other side, a banner shows the wind
      towerStatue(L, top, left ? [7, TOWER_W - 7] : [6, TOWER_W - 8]);
      if (secret && s === 0) towerSecret(L, top, secret, C, left ? 1 : -1);
    }
    cur = { a: 1, b: TOWER_W - 2, y: top }; row = top;
  }
  L.candle = { x: (TOWER_W - 6) * T, y: row * T, hidden: false };
  L.banners.push({ x: 4 * T, y: row * T });
  if (toy && TOYS[toy].n) towerToy(L, row, toy);
  towerBoxes(L, kind === 'treasure' ? 10 : ri(3, 4));
  towerMurals(L, len);
  for (const s of [1, 0].slice(0, heapsOn(kind))) enemyAt(L, 'heap', TOWER_W >> 1, H - 3 - len.slice(0, s + 1).reduce((a, b) => a + b, 0) - 1, Object.assign(newHeap(ch, floor, C.pool), { lead: kind === 'elite' })); // 影堆, on a landing
  if (kind === 'treasure') L.spawns = [];
  if (kind === 'elite') for (let i = 0; i < 7; i++) enemyAt(L, pick(['moth', 'moth', 'bat']), ri(3, TOWER_W - 4), ri(TOWER_SKY + 6, H - 10));
  addUmbraSpawns(L, towerPool(floor)); quietToy(L);
  shareWorld(L); devourWorld(L); keepWorld(L);
  if (toy) openToy(L, toy);
  placeStand(L); placeDusk(L, ch, floor, kind);
  return L;
}
// one stretch: from the step the wick stands on (cur: tiles a..b of row y) up to the row of the next landing
function climb(L, cur, top, C) {
  for (let n = 0; cur.y - top > 4; n++) {
    const room = cur.y - top;
    if (n && cur.real && room >= LIFT_ROWS + 6 && C.lifts < 2 && Math.random() < 0.14 + C.d * 0.1) { cur = towerLift(L, cur, C); C.lifts++; continue; }
    if (n && cur.real && room >= BELL_ROWS + 4 && C.bells < 3 && Math.random() < 0.18) { cur = towerBell(L, cur); C.bells++; continue; }
    let dy = Math.random() < 0.55 ? 3 : Math.random() < 0.6 ? 2 : 4;
    dy = Math.max(2, Math.min(dy, room - 2));
    const y = cur.y - dy, w = Math.max(2, ri(3, 6) - (C.d > 0.5 && Math.random() < 0.5 ? 1 : 0));
    const a = placeStep(cur, w, dy <= 2 ? 4 : dy === 3 ? 2 : -1, y, C);
    const v = n && Math.random() < 0.1 + C.d * 0.15 ? 7 : 6; // now and then a rotten plank
    for (let i = 0; i < w; i++) L.set(a + i, y, v);
    stepLife(L, a, w, y, v, C);
    cur = { a, b: a + w - 1, y, real: v === 6 };
  }
  return cur;
}
// where the next step goes: to one side of the step below (mostly away from the nearer wall), at most `reach` tiles past
// its edge (negative: the two overlap by that much), and clear of the 青焰密室
function placeStep(cur, w, reach, y, C) {
  const mid = (cur.a + cur.b) / 2;
  for (let k = 0; k < 16; k++) {
    const right = Math.random() < (mid < TOWER_W / 2 ? 0.72 : 0.28), g = ri(-2, reach);
    const a = clamp(right ? cur.b + 1 + g : cur.a - g - w, 1, TOWER_W - 1 - w);
    if (!C.avoid || !rectHit(C.avoid, a, w, y)) return a;
  }
  return clamp(cur.a, 1, TOWER_W - 1 - w);
}
const rectHit = (r, a, w, y) => y >= r.y0 && y <= r.y1 && a <= r.x1 && a + w - 1 >= r.x0;
// what lives on a step: tears to pick up, and a shadow walking it, a bat hanging under it or a moth near it
function stepLife(L, a, w, y, v, C) {
  if (Math.random() < 0.5) tearRow(L, a, Math.min(w, 3), y - 1);
  if (C.kind === 'treasure') return;
  const r = Math.random(), walkers = C.pool.filter(t => t !== 'bat' && t !== 'moth');
  if (w >= 4 && v === 6 && r < 0.2 + C.d * 0.15) enemyAt(L, pick(walkers), a + (w >> 1), y - 1);
  else if (r < 0.36 + C.d * 0.15) enemyAt(L, 'bat', a + ri(0, w - 1), y, { dy: 4 }); // hangs under the plank
  else if (r < 0.46 + C.d * 0.15) enemyAt(L, 'moth', clamp(a + ri(-2, w + 1), 2, TOWER_W - 3), y - 3);
}
// a lift beside the step, going up and down LIFT_ROWS rows; the next step is reached from its top
function towerLift(L, cur, C) {
  const right = (cur.a + cur.b) / 2 < TOWER_W / 2;
  const lx = right ? Math.min(cur.b + 1, TOWER_W - 4) : Math.max(cur.a - 3, 1);
  const bot = (cur.y - 1) * T, top = (cur.y - 1 - LIFT_ROWS) * T;
  L.platforms.push({ x0: lx * T, y0: (top + bot) / 2, w: 48, ax: 0, ay: (bot - top) / 2, period: Math.round(250 - C.d * 50), phase: Math.random() * 6.28 });
  tearRow(L, lx, 3, cur.y - 2 - LIFT_ROWS);
  return { a: lx, b: lx + 2, y: cur.y - 1 - LIFT_ROWS, real: false };
}
// a bronze bell standing on the step: land on its crown and it rings and throws the wick up through the step above it
function towerBell(L, cur) {
  const bx = clamp(ri(cur.a, Math.max(cur.a, cur.b - 1)), 1, TOWER_W - 3);
  L.bells.push({ x: bx * T + 6, top: cur.y * T - 22, w: 20, ring: 0 });
  const y = cur.y - BELL_ROWS, w = 4, a = clamp(bx - ri(0, 2), 1, TOWER_W - 1 - w);
  for (let i = 0; i < w; i++) L.set(a + i, y, 6);
  for (let k = 3; k < BELL_ROWS; k += 2) L.tears.push({ x: bx * T + 16, y: (cur.y - k) * T });
  return { a, b: a + w - 1, y, real: true };
}
// a sleeper in the wax on a landing, away from its lamp
function towerStatue(L, row, xs) {
  const tx = pick(xs);
  L.statues.push({ x: tx * T + 2, y: row * T, kind: ri(0, 3), flip: Math.random() < 0.5, spoke: false, slump: 0, wake: 0 });
}
// 守火's 青焰密室: a small room of 青焰石 against one wall over the first landing, two star bridges up to it
function towerSecret(L, row, n, C, side) {
  const left = side < 0, rx = left ? 1 : TOWER_W - 9, fy = row - 8; // 8 tiles wide, its floor 8 rows over the landing
  for (let i = 0; i < 8; i++) { L.set(rx + i, fy, 16); L.set(rx + i, fy - 5, 16); }
  const b2 = left ? rx + 9 : rx - 5, b1 = left ? rx + 13 : rx - 9; // the bridges climb from the middle towards the open side
  for (let i = 0; i < 4; i++) { L.set(b1 + i, row - 3, 15); L.set(b2 + i, row - 6, 15); }
  L.secret = { x: rx * T, y: (fy - 5) * T, w: 8 * T, h: 6 * T, from: b1 * T, fy: row * T,
    floor: fy * T, in: { x0: rx * T, x1: (rx + 8) * T }, door: left ? 1 : -1 }; // the tower's wall closes the far side
  for (let k = 0; k < n; k++) L.shrines.push({ x: (rx + 4 - (n - 1) + k * 2) * T, y: fy * T, used: false });
  L.murals.push({ x: (left ? b1 + 5 : b1 - 4) * T, y: row * T - 52, kind: 'path' }); // beside the steps: the way up, drawn
  C.avoid = { x0: Math.min(rx, b1) - 1, x1: Math.max(rx + 7, b1 + 3) + 1, y0: fy - 7, y1: row - 1 };
}
// a few seal boxes over the middle of a plank, where nothing above is in the way (nor a bell's or a lift's path)
function towerBoxes(L, max) {
  const spots = [];
  for (let y = TOWER_SKY + 6; y < L.h - 4; y++) for (let x = 2; x < TOWER_W - 2; x++) {
    if (L.get(x, y) !== 6 || L.get(x - 1, y) !== 6 || L.get(x + 1, y) !== 6) continue;
    let clear = true;
    for (let k = 1; k <= 6 && clear; k++) for (let dx = -1; dx <= 1; dx++) if (L.get(x + dx, y - k)) clear = false;
    if (!clear || L.bells.some(b => Math.abs(b.x + 10 - x * T - 8) < 40 && b.top > (y - 7) * T && b.top < (y + 1) * T)) continue;
    if (L.platforms.some(q => Math.abs(q.x0 + 24 - x * T - 8) < 48 && Math.abs(q.y0 - y * T) < q.ay + 96)) continue;
    spots.push({ x, y });
  }
  const chosen = [], many = max > 6; // a treasure floor: boxes closer together, several to a landing
  for (const sp of spots.sort(() => Math.random() - 0.5)) {
    if (chosen.length >= max) break;
    if (chosen.some(c => (many ? Math.abs(c.y - sp.y) < 4 && Math.abs(c.x - sp.x) < 7 : Math.abs(c.y - sp.y) < 7))) continue;
    chosen.push(sp); L.set(sp.x, sp.y - 4, 3);
  }
}
// the pictures 阿诺 carved into the windward stone, one in each stretch (only clear blue fire shows them)
function towerMurals(L, len) {
  const kinds = MURAL_KINDS[L.ch].slice().sort(() => Math.random() - 0.5);
  let row = L.h - 3;
  len.forEach((n, i) => { row -= n; L.murals.push({ x: ri(6, 18) * T, y: (row + Math.floor(n / 2)) * T, kind: kinds[i] }); });
}

// ---- 序幕 · 初火祭坛: a fixed lesson in moving, jumping, melting wax ----
function genPrologue() {
  const W = 80, L = new Level(W); L.ch = 0; L.floor = 0; L.kind = 'prologue';
  fillGround(L, 0, 22);
  for (let i = 4; i <= 7; i++) L.set(i, GY - 1, 2); // the altar
  fillGround(L, 24, 12);
  for (let k = 1; k <= 5; k++) L.set(31, GY - k, 10); // a wall of frozen wax: too tall to jump
  fillGround(L, 36, 14);
  L.set(39, GY - 1, 11); fillGround(L, 42, 3, GY - 5); // a frozen spring, and a ledge only a spring can reach
  L.set(47, GY - 4, 3);
  fillGround(L, 50, 30);
  enemyAt(L, 'blob', 55, GY - 1);
  tearRow(L, 13, 4, GY - 2); tearArc(L, 21, 4, GY - 2, 2); tearRow(L, 33, 2, GY - 2); tearRow(L, 42, 3, GY - 6);
  const lid = '0-0-0';
  L.lamps = [{ id: lid, x: 62 * T + 4, y: GY * T - 30, lit: Meta.data.lit_lamp_ids.includes(lid), visited: false, flick: 0 }];
  L.exit = { x: 73 * T, y: (GY - 5) * T, w: 3 * T, h: 5 * T };
  L.altar = { x: 4 * T, y: (GY - 1) * T, w: 4 * T };
  L.matchSpot = { x: 9 * T + 6, y: GY * T };
  L.hints = [['move', 1], ['jump', 17], ['melt', 27], ['spring', 37], ['box', 45], ['stomp', 51], ['lamp', 58], ['exit', 66]].map(([key, tx]) => ({ key, x: tx * T, done: false }));
  return L;
}

// ---- boss arenas ----
const BOSS_OF = { 1: 'hel', 2: 'myra', 3: 'wynn', 4: 'night' }; // who waits at the end of each chapter (第四章: 原初长夜, after 阿诺)
function genBossArena(ch) {
  const W = 40, L = new Level(W); L.ch = ch; L.floor = FLOORS + 1;
  fillGround(L, 0, W);
  for (let y = 0; y < GY; y++) { L.set(0, y, 2); L.set(W - 1, y, 2); }
  const row = (a, b, r, v = 6) => { for (let i = a; i <= b; i++) L.set(i, r, v); };
  if (ch === 2) return myraArena(L, row);
  if (ch === 3) return wynnArena(L, row);
  if (ch === 4) return belfry(L, row);
  row(3, 5, GY - 4); row(34, 36, GY - 4);
  // 赫尔's street lamps: stomp one and he drops his guard to run and relight it
  L.posts = [9, 20, 31].map(tx => ({ x: tx * T + 2, top: (GY - 3) * T, lit: true, tilt: 0, glow: 0 }));
  L.spawns.push({ type: 'hel', tx: 26, ty: GY - 1 });
  L.boss = 'hel'; L.kind = 'boss';
  L.candle = { x: 35 * T, y: GY * T, hidden: true };
  L.statues = [{ x: 2 * T + 4, y: GY * T, kind: 1, flip: false, spoke: true, slump: 0 }, { x: 37 * T, y: GY * T, kind: 2, flip: true, spoke: true, slump: 0 }];
  return L;
}
// 缪拉's clearing in the rain. Which of her three forms waits here follows the fire the wick has mostly burned (state.js).
function myraArena(L, row) {
  const form = bossForm(2, G.run);
  L.boss = 'myra'; L.kind = 'boss'; L.form = form;
  if (form === 'mist') { row(4, 6, GY - 4, 14); row(33, 35, GY - 4, 14); row(17, 22, GY - 7, 14); } // leaves to hide under from the soft rain
  else if (form === 'storm') { row(4, 7, GY - 4); row(32, 35, GY - 4); row(17, 22, GY - 6); } // planks her dives break
  else { // star bridges up to three wind lanterns
    row(3, 5, GY - 3, 15); row(6, 8, GY - 6, 15); row(11, 13, GY - 9, 15); row(17, 22, GY - 8, 15);
    row(26, 28, GY - 9, 15); row(31, 33, GY - 6, 15); row(34, 36, GY - 3, 15);
    L.lanterns = [[7, GY - 9], [19.5, GY - 11], [32, GY - 9]].map(([tx, ty]) => ({ x: tx * T + 3, y: ty * T, lit: false, swing: 0 }));
  }
  L.spawns.push({ type: 'myra', tx: 20, ty: GY - 8, form });
  L.candle = { x: 35 * T, y: GY * T, hidden: true };
  L.statues = [{ x: 2 * T + 4, y: GY * T, kind: 3, flip: false, spoke: true, slump: 0 }, { x: 37 * T, y: GY * T, kind: 2, flip: true, spoke: true, slump: 0 }];
  return L;
}

// 维恩's stretch of the lake: the floor is a sheet of mirror ice (tile 19) over open water. Which form waits follows the fire.
function wynnArena(L, row) {
  const form = bossForm(3, G.run), W = L.w;
  L.boss = 'wynn'; L.kind = 'boss'; L.form = form;
  if (form !== 'char') for (let x = 4; x < W - 4; x++) { L.set(x, GY, 19); for (let y = GY + 1; y < ROWS; y++) L.set(x, y, 0); }
  if (form === 'glimmer') { row(4, 6, GY - 4); row(33, 35, GY - 4); row(17, 22, GY - 7); }
  else if (form === 'char') { row(4, 7, GY - 4); row(32, 35, GY - 4); row(16, 23, GY - 7); } // the mirrors here are all broken: plain dark ice
  else { // four old lamps in the corners: two on the shore ice, two up on stone ledges; two of the slabs in between are only reflections
    for (const [a, b] of [[1, 3], [36, 38]]) for (let x = a; x <= b; x++) L.set(x, GY - 8, 2);
    row(7, 9, GY - 3); row(4, 6, GY - 6); row(30, 32, GY - 3); row(33, 35, GY - 6);
    row(18, 21, GY - 5); row(13, 15, GY - 5, 18); row(24, 26, GY - 5, 18);
    L.posts = [[2, GY], [37, GY], [2, GY - 8], [37, GY - 8]].map(([tx, ty], id) => ({ id, kind: 'ancient', x: tx * T + 6, top: ty * T - 12, lit: false, tilt: 0, glow: 0 }));
  }
  L.spawns.push({ type: 'wynn', tx: form === 'flawless' ? 20 : 26, ty: GY - 1, form });
  L.candle = { x: 35 * T, y: GY * T, hidden: true };
  L.statues = [{ x: 2 * T + 4, y: GY * T, kind: 3, flip: false, spoke: true, slump: 0 }, { x: 37 * T, y: GY * T, kind: 1, flip: true, spoke: true, slump: 0 }];
  if (form === 'flawless') L.statues = [];
  return L;
}

// 塔顶 · the belfry: the great bell, silent for a thousand years; the 更漏 stopped at 第零刻; and 阿诺 asleep in the wax
// beside it, the mallet in his lap. The wick meets him here before 原初长夜 rises (main.js), in the shape the wick fed it:
//   无星之夜 (分火): no planks; three empty lamp stands, which the companions become (NIGHT_LAMPS, lit in main.js)
//   黑日 (吞火): planks to climb out of its fire
//   凝时之夜 (守火): planks, and four of 阿诺's murals, which only blue fire shows; when time stops, the lit ones mark where to stand
const NIGHT_LAMPS = [5, 17, 29]; // the left tile of each lamp stand, 4 tiles wide, at GY - 3
const NIGHT_MURALS = [6.5, 15.5, 24.5, 33.5]; // the middle of each of 阿诺's murals, in tiles
function belfry(L, row) {
  const form = bossForm(4, G.run);
  L.boss = BOSS_OF[4] || false; L.kind = 'boss'; L.form = L.boss ? form : null;
  if (L.form === 'still') {
    row(10, 12, GY - 4); row(19, 21, GY - 7); row(28, 30, GY - 4);
    L.murals = NIGHT_MURALS.map((tx, i) => ({ x: tx * T - 28, y: GY * T - 76, kind: ['bell', 'clock', 'promise', 'sunrise'][i], still: true }));
  } else if (L.form === 'starless') { // three empty lamp stands, platforms of light once lit; each keeper's stand waits for that keeper
    const R = G.run;
    NIGHT_LAMPS.forEach((tx, i) => L.platforms.push({ x0: tx * T, y0: (GY - 3) * T, w: 4 * T, ax: 0, ay: 0, period: 1, phase: 0,
      lamp: { key: KEEPERS[i], owner: R && R.companions.includes(KEEPERS[i]) ? KEEPERS[i] : null, lit: false, hand: 0, cool: 0, dark: 0 } }));
  } else { row(4, 7, GY - 4); row(25, 28, GY - 4); row(16, 23, GY - 7); }
  L.summit = { x: 29 * T, seen: false, arno: { x: 30 * T, y: GY * T, melt: 0 }, clock: { x: 34 * T, y: GY * T } };
  L.candle = { x: 36 * T, y: GY * T, hidden: true };
  L.banners.push({ x: 3 * T, y: GY * T });
  return L;
}

// ---- tile collision ----
function moveX(e, L) {
  e.x += e.vx; e.hitWall = 0;
  const top = Math.floor(e.y / T), bot = Math.floor((e.y + e.h - 0.01) / T);
  if (e.vx > 0) {
    const tx = Math.floor((e.x + e.w) / T);
    for (let ty = top; ty <= bot; ty++) if (L.solid(tx, ty)) { e.x = tx * T - e.w - 0.01; e.vx = 0; e.hitWall = 1; e.wallTile = { tx, ty }; break; }
  } else if (e.vx < 0) {
    const tx = Math.floor(e.x / T);
    for (let ty = top; ty <= bot; ty++) if (L.solid(tx, ty)) { e.x = (tx + 1) * T; e.vx = 0; e.hitWall = -1; e.wallTile = { tx, ty }; break; }
  }
}
// With gravity reversed (e.gdir < 0, the wick in a 镜湖 reflection) the ceiling is the floor: it stands on what is above,
// bumps its head on what is below, and one-way slabs no longer hold it.
function moveY(e, L) {
  const prevBottom = e.y + e.h, flip = e.gdir < 0;
  e.y += e.vy; e.onGround = false; e.hitHead = null;
  const left = Math.floor(e.x / T), right = Math.floor((e.x + e.w - 0.01) / T);
  if (e.vy > 0) {
    const ty = Math.floor((e.y + e.h) / T);
    for (let tx = left; tx <= right; tx++) {
      if (L.solid(tx, ty) || (!flip && isOneWay(L.get(tx, ty)) && !e.dropThrough && prevBottom <= ty * T + 0.5)) {
        e.y = ty * T - e.h - 0.01; e.vy = 0; if (flip) e.hitHead = { tx, ty }; else e.onGround = true; break;
      }
    }
  } else if (e.vy < 0) {
    const ty = Math.floor(e.y / T), cx = Math.floor((e.x + e.w / 2) / T);
    for (const tx of [cx, left, right]) if (L.solid(tx, ty)) { e.y = (ty + 1) * T; e.vy = 0; if (flip) e.onGround = true; else e.hitHead = { tx, ty }; break; }
  }
}
// the tiles the wick stands on (above it, while it walks upside down)
function tilesUnder(e, L) {
  const fy = e.gdir < 0 ? Math.floor((e.y - 1) / T) : Math.floor((e.y + e.h + 1) / T), out = [];
  for (let tx = Math.floor(e.x / T); tx <= Math.floor((e.x + e.w - 0.01) / T); tx++) out.push({ tx, ty: fy, v: L.get(tx, fy) });
  return out;
}
function touchingSpike(L, e) {
  const x0 = Math.floor(e.x / T), x1 = Math.floor((e.x + e.w - 0.01) / T), y0 = Math.floor(e.y / T), y1 = Math.floor((e.y + e.h - 0.01) / T);
  for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++)
    if (L.get(tx, ty) === 5 && e.y + e.h > ty * T + 7 && e.x + e.w > tx * T + 2 && e.x < tx * T + T - 2) return true;
  return false;
}
function findVents(L) {
  const out = [];
  for (let tx = 0; tx < L.w; tx++) for (let ty = 0; ty < L.h; ty++) if (L.get(tx, ty) === 9) out.push({ x: tx * T, y: (ty - 10) * T, w: T, h: 10 * T });
  return out;
}
