'use strict';
// ---- the little stages on the cards ----
// A card shows what it does before it is taken. On every card the game's own code plays a short scene over and over, in a
// world of its own inside G, with its own particles and its own keys: without a sound, and without touching the game.
//   a weapon's card    the weapon at work on a shadow that cannot be hurt (WEAPON_SCENES)
//   a blessing's card  what the blessing adds, with the weapon the wick holds now (CARD_SCENES)
// A scene: at (where the wick starts), len, foes, acts. A foe is how far ahead of the wick it stands, or { dx, hp, type, walk… };
// one without hp cannot be hurt and walks back to its place. An act is [frame, what, how long]:
//   tap, hold, below: J, J held, ↓ + J; jump, dash, down, left, right: that key; blows n: J until n strokes have begun
//   over: down onto the heads of the shadows, one after another; shot: a ball of dark comes flying; or a function of (p, s)
// Under its feet it can show what the card counts on: flame (it starts with so much), tears (so many), streak (连击).
const STAGE = { arm: { w: 132, h: 64, ground: 54 }, card: { w: 168, h: 72, ground: 61 } };
const WEAPON_SCENES = {
  hook: { len: 330, foes: [32], acts: [[16, 'tap'], [32, 'tap'], [48, 'tap'], [150, 'hold', 34], [212, 'tap'], [250, 'jump', 9], [262, 'below']] },
  lantern: { len: 300, foes: [34], acts: [[16, 'tap'], [44, 'tap'], [110, 'hold', 40], [232, 'jump', 9], [246, 'below']] },
  lens: { len: 330, foes: [52], acts: [[8, 'shot'], [24, 'tap'], [74, 'tap'], [90, 'tap'], [106, 'tap'], [190, 'hold', 32]] },
  chime: { len: 330, foes: [36], acts: [[34, 'tap'], [72, 'tap'], [110, 'tap'], [148, 'tap'], [232, 'hold', 36]] },
  shears: { len: 290, foes: [34], acts: [[16, 'tap'], [48, 'tap'], [120, 'hold', 34]] },
  flame: { len: 290, foes: [62], acts: [[14, 'tap'], [30, 'tap'], [46, 'tap'], [96, 'hold', 34], [222, 'jump', 9], [234, 'below']] }
};
const WEAK = 0.4, one = t => [[t, 'blows', 1]], again = (...t) => t.map(f => [f, 'blows', 1]), LEAP = [[8, 'jump', 18]];
const lampAt = dx => (p, s) => { s.L.lamps = [{ x: p.x + dx, y: GY * T - 30, lit: false, visited: false, id: 'stage', flick: 0 }]; };
const CARD_SCENES = {
  // 飞焰
  fire: { foes: [92], acts: again(12, 64, 110) },
  multi: { pre: ['fire'], foes: [84, 112], acts: again(12, 64, 110) },
  rapid: { foes: [24], acts: [[10, 'blows', 14]], len: 170 },
  bounce: { pre: ['fire'], foes: [68, 104], acts: again(12, 80), len: 170 },
  giant: { pre: ['fire'], foes: [70, 98], acts: again(12, 84), len: 160 },
  glass: { foes: [{ dx: 26, hp: 0.7 }, { dx: 36, hp: 0.7 }, 74], acts: [[14, 'blows', 3]], len: 90 },
  chain: { foes: [24, 66, 100], acts: again(14, 56, 98), len: 140 },
  boomer: { pre: ['fire'], foes: [70], acts: again(12, 90), len: 170 },
  burn: { foes: [{ dx: 24, hp: 1.9 }, 52, 78], acts: [[14, 'blows', 5]], len: 170 },
  frost: { foes: [24, 66], acts: [[12, 'blows', 6]], len: 190 },
  crit: { foes: [24, 58], stats: { fury: 1 }, acts: again(14, 76), len: 140 },
  seal: { foes: [24, 56], acts: [[12, 'blows', 4]], len: 190 },
  lowfire: { flame: 7, foes: [{ dx: 24, hp: 1 }, { dx: 36, hp: 1 }, 74], acts: [[20, 'blows', 3]], len: 100 },
  fullblade: { bar: true, foes: [76, 108], acts: again(12, 66), len: 120 },
  firework: { foes: [{ dx: 24, hp: WEAK }, 80, 108], acts: one(14), len: 110 },
  twinflame: { foes: [84, 112], acts: again(12, 60, 108), len: 150 },
  // 疾影
  dash: { foes: [44], acts: [[18, 'dash']], len: 70 },
  ember: { pre: ['dash'], foes: [44], acts: [[18, 'dash']], len: 150 },
  gust: { pre: ['dash'], foes: [72, 96], acts: [[16, 'dash']], len: 96 },
  leverage: { pre: ['dash'], foes: [{ dx: 84, hp: WEAK }], acts: [[12, 'dash'], [27, 'blows', 1], [44, 'dash']], len: 100 },
  blade: { pre: ['dash'], foes: [38, 56], acts: [[16, 'dash']], len: 90 },
  draw: { pre: ['dash'], foes: [88], acts: [[14, 'dash'], [28, 'blows', 1]], len: 90 },
  decoy: { pre: ['dash'], at: 50, foes: [-24, 34], acts: [[12, 'dash']], len: 150 },
  echo: { foes: [24], acts: again(14, 66), len: 130 },
  swift: { at: 6, foes: [112], acts: [[2, 'right', 40], [42, 'blows', 1]], len: 110 },
  tiny: { foes: [24], acts: [[10, 'blows', 7]], len: 130 },
  longdash: { pre: ['dash'], foes: [34, 52], acts: [[16, 'dash']], len: 100 },
  twindash: { pre: ['dash'], at: 6, foes: [36, 100], acts: [[12, 'dash'], [30, 'dash']], len: 90 },
  // 乘风
  djump: { at: 60, foes: [], acts: [[10, 'jump', 14], [32, 'jump', 14]], len: 110 },
  spring: { at: 74, foes: [30, -26], acts: LEAP, len: 130 },
  wall: { at: 62, foes: [], tiles: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map(y => [3, y, 1]), acts: [[2, 'right', 26], [8, 'jump', 16], [34, 'jump', 12], [44, 'right', 20], [66, 'jump', 12], [78, 'right', 80]], len: 160 },
  glide: { at: 12, foes: [], acts: [[6, 'jump', 92], [6, 'right', 92]], len: 120 },
  whirl: { foes: [24, 62, 96], set: p => { p.whirlN = 3; }, acts: one(14), len: 150 },
  longwind: { foes: [42], acts: [[14, 'blows', 3]], len: 120 },
  smoke: { at: 56, foes: [{ dx: 22, dy: -50, pin: true, type: 'moth' }], acts: [[8, 'jump', 16], [22, 'blows', 5]], len: 140 },
  feather: { pre: ['glide'], at: 14, foes: [44, 80], acts: [[6, 'jump', 96], [6, 'right', 96]], len: 150 },
  starstep: { at: 30, foes: [], acts: [[8, 'jump', 14], [30, 'jump', 80], [8, 'right', 100]], len: 130 },
  // 踏影
  quake: { foes: [{ dx: 54, hp: WEAK }, 24, 88], acts: [[1, 'over', 40]], len: 110 },
  pound: { at: 74, foes: [30, -28], acts: [[8, 'jump', 16], [28, 'down']], len: 110 },
  headbutt: { at: 74, foes: [46, -40], tiles: [[0, 11, 2], [1, 11, 2], [-1, 11, 2]], acts: [[14, 'jump', 14], [58, 'jump', 14]], len: 110 },
  boots: { foes: [{ dx: 44, hp: WEAK, type: 'spiker' }, { dx: 84, hp: WEAK, type: 'spiker' }], acts: [[1, 'over', 90]], len: 110 },
  heavy: { foes: [24], acts: [[12, 'blows', 3]], len: 120 },
  hammer: { at: 44, foes: [24, 66, -16], acts: [[12, 'blows', 3]], len: 140 },
  exec: { foes: [{ dx: 24, hp: 3.1, max: 9 }], acts: [[16, 'blows', 1]], len: 74 },
  combo: { flame: 60, streak: true, foes: [24], set: p => { p.streak = 8; p.streakT = 200; p.streakMax = 210; }, acts: [[12, 'blows', 5]], len: 150 },
  starfall: { foes: [{ dx: 24, hp: WEAK }, { dx: 74, hp: 2 }, 112], acts: one(14), len: 130 },
  // 蜡壳
  shield: { shield: 1, foes: [], acts: [[4, 'shot']], len: 90 },
  regen: { shield: 1, foes: [], acts: [[4, 'shot'], [96, p => growShield(p)]], len: 150 },
  heart: { flame: 36, foes: [], acts: [[34, p => { G.run.flame_hp = G.run.flame_max; ring(p.cx, p.cy, 34, '#ffd75e'); Particles.burst(p.cx, p.cy, 24, '#ffd75e', 2.4, 30); floatText(p.cx, p.y - 12, '+20', '#ffd75e'); }]], len: 110 },
  honey: { at: 70, foes: [32, -30], flame: 50, set: p => { G.pickups.push(makePickup('flame', p.cx, p.y - 34, 0, 0.01)); }, acts: [], len: 110 },
  thorns: { shield: 1, at: 74, foes: [34, -34], acts: [[4, 'shot']], len: 110 },
  rage: { foes: [24], acts: [[4, 'shot'], [48, 'blows', 9]], len: 190 },
  phoenix: { flame: 4, foes: [54, 92], acts: [[4, 'shot']], len: 130 },
  lifeline: { flame: 4, tears: 46, foes: [], acts: [[4, 'shot']], len: 110 },
  sunheart: { bar: true, foes: [{ dx: 120, walk: 34 }, { dx: 100, walk: 24 }], acts: [], len: 200 },
  waxpile: { foes: [{ dx: 54, hp: WEAK }], set: () => { G.run.pileN = 5; }, acts: [[1, 'over', 40]], len: 100 },
  // 烛泪
  magnet: { tears: 12, foes: [40, 58], stats: { magnet: 20 }, set: p => { for (let i = 0; i < 6; i++) G.pickups.push(makePickup('tear', p.x + 100 + i % 3 * 9 + i, GY * T - 9, 0, 0)); }, acts: [[26, () => { G.run.stats.magnet = 150; }]], len: 100 },
  greed: { tears: 0, foes: [{ dx: 24, hp: WEAK }, { dx: 120, walk: 60 }], acts: one(14), after: p => twiceTears(p, 5), len: 120 },
  interest: { tears: 100, at: 74, foes: [], acts: [[14, p => { G.run.wax_tears += 15; floatText(p.cx, p.y - 14, '+15%', WAYS.tears.color); for (let i = 0; i < 10; i++) G.pickups.push(makePickup('tear', p.cx - 4 + (i % 2 ? 1 : -1) * rnd(18, 44), p.y - 40 - i * 7, 0, 1)); }]], len: 130 },
  spill: { tears: 0, foes: [24], stats: { fury: 1 }, acts: [...again(14, 50, 86), [104, () => { G.run.stats.magnet = 140; }]], len: 140 },
  rich: { tears: 130, foes: [{ dx: 24, hp: 0.9 }, { dx: 36, hp: 0.9 }], acts: [[20, 'blows', 3]], len: 120 },
  arsenal: { foes: [24, 60], set: p => { p.arsenalN = 5; }, acts: [[14, 'blows', 1], [78, p => { p.arsenalN = 5; }], [80, 'blows', 1]], len: 170 },
  luck: { foes: [], acts: [], len: 150, draw: luckScene },
  goldwax: { tears: 0, foes: [{ dx: 24, hp: WEAK }, 78], acts: one(14), after: p => twiceTears(p, 8), len: 120 },
  thickbox: { tears: 0, at: 74, foes: [26, -22], tiles: [[0, 11, 3]], acts: [[14, 'jump', 14], [62, () => { G.run.stats.magnet = 140; }]], len: 110 },
  bounty: { tears: 0, foes: [{ dx: 24, hp: WEAK, elite: true }], acts: [[16, 'blows', 1], [50, () => { G.run.stats.magnet = 140; }]], len: 120 },
  // 萤火
  eyes: { foes: [24, 66], acts: [[12, 'blows', 3]], len: 120 },
  firefly: { foes: [96], acts: again(30, 80, 130), len: 170 },
  orbit: { at: 60, foes: [{ dx: 70, walk: 20 }], acts: [], len: 170 },
  bigorbit: { pre: ['orbit'], at: 60, foes: [{ dx: 70, walk: 26 }, { dx: -60, walk: -26 }], acts: [], len: 170 },
  focus: { foes: [24, 60], acts: [[10, 'hold', GATHER / 2 + 4]], len: 130 },
  pillar: { foes: [24, 62], set: p => { p.pillarN = 7; }, acts: one(12), len: 130 },
  lampwish: { foes: [], at: 20, flame: 60, set: lampAt(50), acts: [[10, 'right', 28]], len: 120 },
  lampkeep: { foes: [84, 112], at: 16, set: lampAt(44), acts: [[8, 'right', 26]], len: 130 },
  leech: { flame: 45, foes: [{ dx: 24, hp: WEAK }], set: () => { G.run.leechCount = 7; }, acts: one(16), len: 100 },
  // 合璧
  meteor: { foes: [{ dx: 54, hp: WEAK }, 116, -10], acts: [[1, 'over', 40]], len: 110 },
  comet: { pre: ['dash'], at: 84, foes: [-40, -66], acts: [[16, 'dash']], len: 110 },
  coinshot: { tears: 20, foes: [50, 82, 112], acts: again(12, 76), len: 150 },
  firedrake: { foes: [24, 62, 96], set: p => { p.whirlN = 3; }, acts: one(14), len: 170 },
  town: { foes: [{ dx: 24, hp: WEAK }, 78, 108], acts: one(12), len: 220 },
  skyfall: { foes: [{ dx: 54, hp: WEAK }, 24, 88], acts: [[1, 'over', 50]], from: 74, len: 120 },
  swarm: { foes: [{ dx: 44, hp: WEAK }, { dx: 74, hp: WEAK }, 116], acts: [[1, 'over', 74]], len: 170 },
  blink: { at: 12, foes: [{ dx: 104, hp: WEAK }], acts: [[14, 'dash']], len: 90 },
  swallow: { at: 14, foes: [{ dx: 126, dy: -46, pin: true, type: 'moth' }, { dx: 100, dy: -58, pin: true, type: 'moth' }], acts: [[6, 'jump', 12], [18, 'dash'], [36, 'jump', 10], [48, 'dash']], len: 110 },
  bodycandle: { pre: ['dash'], foes: [], set: () => { G.run.guardN = 0; }, acts: [[1, 'shot'], [9, 'shot'], [17, 'shot'], [32, 'dash']], len: 90 },
  skyglow: { at: 40, foes: [44, 90], acts: [[8, 'jump', 20]], len: 120 },
  goldbody: { tears: 30, foes: [], acts: [[4, 'shot']], len: 120 }
};
// 幸运灯花: three cards are turned over, and the last one shines
function luckScene(q, t) {
  const glow = '#ffd75e'; [['#f3e6c8', 20], ['#7fe3d0', 40], [glow, 60]].forEach(([c, at], i) => {
    const k = clamp((t - at) / 12, 0, 1), w = Math.max(2, Math.round(Math.abs(Math.cos(k * Math.PI)) * 26)), x = 38 + i * 46 - (w >> 1), y = 14 - Math.round(Math.sin(k * Math.PI) * 5), up = k > 0.5;
    if (up && i === 2) for (let j = 0; j < 14; j++) { const a = j * 0.449 + t * 0.02, far = 26 + (j % 2) * 9; for (let d = 20; d < far; d += 2) { q.fillStyle = j % 2 ? '#ff8a4a' : glow; q.fillRect(Math.round(130 + Math.cos(a) * d), Math.round(33 + Math.sin(a) * d), 1, 1); } }
    q.fillStyle = up ? c : '#453e68'; q.fillRect(x, y, w, 38); q.fillStyle = '#1b1833'; q.fillRect(x + 1, y + 1, w - 2, 36); if (!up) { q.fillStyle = '#2c2748'; q.fillRect(x + 3, y + 3, Math.max(0, w - 6), 32); }
    if (up && w > 12) { const cx = x + (w >> 1); drawFlame(q, cx, y + 27, 9 + i * 5, 6 + i * 2.5, 0, i === 1 ? ['#2f7f78', '#7fe3d0', '#e8fffa'] : i ? EMBER : ['#8a7a60', '#d8c49a', '#fff8e2'], i); }
  });
}

// 贪婪契约, 金蜡契约: tears out of the shadow, and every one of them counts twice
function twiceTears(p, n) {
  for (let i = 0; i < n; i++) G.pickups.push(makePickup('tear', p.cx + 26, GY * T - 12, rnd(-1.6, 1.6), rnd(-4.4, -2.4)));
  G.run.stats.magnet = 0; floatText(p.cx + 30, GY * T - 34, '×2', '#f3dca0'); G.timer = 34;
}

const Demo = {
  on: false, stages: [],
  open(canvas, id, lv, card) { // id, lv: the weapon in its hand; card: the blessing it shows (none: the weapon itself)
    const size = card ? STAGE.card : STAGE.arm, scene = card ? CARD_SCENES[card] : WEAPON_SCENES[id]; if (!scene) return null;
    const L = new Level(40, 17), look = G.run ? G.run.route : 'neutral'; fillGround(L, 0, 40);
    const run = Object.assign(newRunState(), { chapter: 1, floor: 1, weapon: id, wlv: lv }); deriveFromChoices(run); run.route = look; // the colour of its fire, and nothing else of the run
    if (card) for (const k of [...(scene.pre || []), card]) PERK_BY_ID[k].apply(run.stats, run);
    const s = { cv: canvas, q: canvas.getContext('2d'), size, sky: size.ground,  scene: Object.assign({ at: 30, foes: [], acts: [], len: 150 }, scene), card, L, run0: { ...run }, stats0: Object.assign({ ...run.stats }, scene.stats), parts: [], down: {}, pressed: {},
      g: { state: 'play', run, level: L, biome: lookFor(1), player: null, enemies: [], pickups: [], shots: [], hazards: [], flames: [], fx: [], texts: [], bumps: [], platforms: [], maces: [], crumbles: [], vents: [],
        thrown: [], embers: [], fireflies: [], heat: new Map(), melts: [], statues: [], posts: [], lanterns: [], allies: [], mirrors: [], bells: [], firefly: null, decoy: null, cried: {}, tide: null, rain: null, wind: null, flood: null,
        levelMult: 1, npc: null, remnant: null, wave: null, rewind: null, wood: null, fin: null, timer: 0, timeStop: 0, slowT: 0, slowNext: 0, hush: 0, unlit: false, shake: 0, freeze: 0, frame: 0, camX: 11 * T, camY: 0, camYMax: 0 } };
    s.q.imageSmoothingEnabled = false; this.stages.push(s); this.inside(s, () => this.reset(s)); return s;
  },
  close() { this.stages = []; },
  // the blessings on a screen (main.js): one stage for every canvas with a card's name on it
  deal(box) {
    this.close(); const R = G.run; box.querySelectorAll('.card-cv').forEach(c => this.open(c, R.weapon || 'hook', wlvOf(R), c.dataset.card));
  },
  // everything the scene reads and writes is this stage's own while fn runs; no sound, no words
  inside(s, fn) {
    const world = { ...G }, parts = Particles.list, down = Input.down, pressed = Input.pressed, c = ctx;
    Object.assign(G, s.g); Particles.list = s.parts; Input.down = s.down; Input.pressed = s.pressed; ctx = s.q; this.on = true;
    try { fn(); } finally {
      for (const k in s.g) s.g[k] = G[k];
      s.parts = Particles.list; s.pressed = Input.pressed;
      for (const k in G) if (!(k in world)) delete G[k];
      Object.assign(G, world); Particles.list = parts; Input.down = down; Input.pressed = pressed; ctx = c; this.on = false;
    }
  },
  reset(s) {
    const A = s.scene, L = s.L, R = G.run; s.t = 0; s.blows = 0; s.lift = 0; s.rest = 0; s.fell = false; s.done = A.acts.length ? Math.max(...A.acts.map(([at, , n = 2]) => at + n)) : A.len; G.frame = 0; Input.down = s.down = {}; Input.pressed = {};
    Object.assign(G, { shots: [], hazards: [], flames: [], fx: [], thrown: [], pickups: [], texts: [], bumps: [], fireflies: [], freeze: 0, shake: 0, firefly: null, decoy: null, slowT: 0 }); Particles.list = [];
    Object.assign(R, s.run0, { stats: { ...s.stats0 }, perks: { ...s.run0.perks }, shield: A.shield || 0, wax_tears: A.tears || 0 }); R.flame_hp = A.flame ? Math.min(R.flame_max, A.flame) : R.flame_max;
    for (let y = 0; y < GY; y++) for (let x = 0; x < L.w; x++) L.set(x, y, 0); L.lamps = [];
    const p = G.player = new Player(G.camX + A.at, GY * T - 0.01, R.stats); p.inv = 0; p.onGround = true; p.dashInv = 9999; p.apex = p.y;
    for (const [dx, y, v] of A.tiles || []) L.set(Math.floor(p.cx / T) + dx, y, v);
    if (A.tiles) p.x = Math.floor(p.cx / T) * T + 8 - p.w / 2; // right under it
    G.enemies = A.foes.map(f => {
      const o = typeof f === 'number' ? { dx: f } : f, e = new Enemy(o.type || 'blob', p.x + p.w / 2 + o.dx, GY * T + (o.dy || 0), 1, {});
      return Object.assign(e, { spd: 0, vx: 0, dir: Math.sign(-o.dx) || -1, elite: !!o.elite, dummy: !o.hp, hp: o.hp || 999, maxHp: o.max || o.hp || 999, home: e.x, homeY: e.y, strollTo: o.walk == null ? null : p.x + p.w / 2 + o.walk - e.w / 2, pinned: !!o.pin });
    });
    if (A.set) A.set(p, s);
  },
  // still pictures for those who asked their system for less motion: each scene stops at its fullest moment
  calm: () => { try { return matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) { return false; } },
  tick() {
    const calm = this.stages.length && this.calm();
    for (const s of this.stages) {
      if (calm) { if (!s.still) { s.still = true; this.inside(s, () => { const run = n => { let best = 0, at = 1; for (let i = 1; i <= n; i++) { this.step(s); const v = G.fx.length * 2 + G.thrown.length * 3 + G.shots.length * 2 + Particles.list.length * 0.1; if (v > best && i > 10) { best = v; at = i; } } return at; };
        const at = run(s.scene.len - 12); this.reset(s); run(at); this.draw(s); }); } continue; }
      this.inside(s, () => { this.step(s); this.draw(s); });
    }
  },
  step(s) {
    const A = s.scene, p = G.player, W = s.size.w; if (++s.t > A.len) { this.reset(s); return; }
    if (s.done < A.len) { // over sooner than it might have been: a breath, and once more
      const busy = s.t < s.done + 16 || p.atk || !p.onGround || Math.abs(p.vx) > 0.3 || G.fx.length || G.thrown.length || G.shots.length || G.hazards.length || G.texts.length || G.enemies.some(e => e.stunT > 0 || e.burnN > 0 || Math.abs(e.x - e.home) > 1);
      s.rest = busy ? 0 : s.rest + 1; if (s.rest > 14 && s.t < A.len - 10) s.t = A.len - 10;
    }
    const hold = {};
    for (const [at, what, n = 2] of A.acts) {
      if (typeof what === 'function') { if (s.t === at) what(p, s); }
      else if (what === 'shot') { if (s.t === at + 2) G.hazards.push({ kind: 'orb', x: G.camX + W - 14, y: GY * T - 16, w: 8, h: 8, vx: -2.6, vy: 0, life: 120 }); }
      else if (what === 'blows') { if (s.t === at) s.blows = n; }
      else if (what === 'over') { if (s.t >= at && s.t < at + n) this.fall(s, p, hold, s.t === at); }
      else if (s.t >= at && s.t < at + n) { if (what === 'below') hold.down = hold.fire = true; else hold[what === 'tap' || what === 'hold' ? 'fire' : what] = true; }
    }
    if (s.blows > 0 && !hold.fire && !(p.atkBuf > 0) && !s.down.fire && (!p.atk || p.atk.t > p.atk.M.wind + p.atk.M.act)) { hold.fire = true; s.blows--; s.cap = 9; }
    for (const k of ['jump', 'fire', 'down', 'dash', 'left', 'right']) Input.set(k, !!hold[k]);
    G.frame++; if (s.cap > 0) s.cap--;
    if (G.freeze > 0) { G.freeze--; return; } // (what was pressed meanwhile is not lost)
    if (p.inv > 16) p.inv = 16; if (!(p.inv > 0)) p.dashInv = 9999; // (it does not blink for long)
    if (G.timer > 0 && --G.timer === 0) G.run.stats.magnet = 140;
    p.update(s.L); Input.pressed = {}; if (p.dead) return;
    p.x = clamp(p.x, G.camX + 4, G.camX + W - 18);
    for (const e of G.enemies) {
      if (e.dead) continue; if (e.dummy) e.hp = 999; if (!s.card) e.burnN = Math.min(e.burnN, 1);
      e.update(s.L, lureOf(e, p)); if (e.dead) continue;
      if (e.x < G.camX + 2 || e.x > G.camX + W - e.w - 2) { if (e.strollTo == null || e.kx) { e.x = clamp(e.x, G.camX + 2, G.camX + W - e.w - 2); e.kx *= -0.4; } }
      if (e.strollTo != null) e.home += clamp(e.strollTo - e.home, -0.5, 0.5);
      if (e.pinned && !(e.stunT > 0)) { e.y += clamp(e.homeY - e.y, -2, 2); e.vy = 0; }
      if (!(e.stunT > 0) && (s.card || !p.atk)) { const goal = G.decoy && !G.decoy.gone && s.card ? G.decoy.cx - e.w / 2 : e.home, d = goal - e.x; e.x += clamp(d, -0.7, 0.7); e.dir = Math.sign((G.decoy || p).cx - e.cx) || -1; }
    }
    if (s.card) enemyContacts(p);
    updateShots(s.L, p); updateThrown(p);
    for (const h of G.hazards) {
      h.x += h.vx; h.y += h.vy; h.life--; if (!s.card || h.life <= 0 || !aabb(h, p)) continue;
      if (p.dashT > 0) dashInto(p, h); else { h.life = 0; p.dashInv = 0; p.inv = 0; p.hurt(1); }
    }
    G.hazards = G.hazards.filter(h => h.life > 0 && h.x > G.camX - 10);
    for (const f of G.flames) { f.life--; if (f.vy) { f.y += f.vy; if (f.y + f.h > GY * T) { f.y = GY * T - f.h; f.vy = 0; } } if (s.card) for (const e of G.enemies) if (targetable(e) && e.burnCd <= 0 && aabb(f, e)) { e.burnCd = 30; damageEnemy(e, 1, 'burn'); } }
    G.flames = G.flames.filter(f => f.life > 0);
    if (s.card) {
      if (A.after && !s.fell && G.enemies.some(e => e.dead)) { s.fell = true; A.after(p, s); }
      G.enemies = G.enemies.filter(e => !e.dead); updateCompanions(p); updateLamps(p); updatePickups(s.L, p); updateFireflies();
    }
    Particles.update(); updateFx(); if (G.shake > 0) G.shake = Math.max(0, G.shake - 0.6);
    if (s.t === 1 && s.cv.clientWidth) s.sky = s.size.ground - Math.max(0, s.size.h - Math.round(s.size.w * s.cv.clientHeight / s.cv.clientWidth)); // on a low screen the card shows less of its sky
    const up = Math.max(0, GY * T - s.sky + 14 - p.y); s.lift += (up - s.lift) * 0.16; if (s.lift < up - 7) s.lift = up - 7; // the view follows it up
  },
  // down onto one head after another: it steers for the nearest shadow still there
  fall(s, p, hold, first) {
    const e = G.enemies.filter(o => !o.dead && !o.dummy).sort((a, b) => Math.abs(a.cx - p.cx) - Math.abs(b.cx - p.cx))[0]; if (!e) return;
    if (first) { p.x = e.cx - p.w / 2 - 22; p.y = e.y - p.h - (s.scene.from || 30); p.vx = 1.4; p.vy = 0; p.onGround = false; p.coyote = 0; p.apex = p.y; }
    const d = e.cx - p.cx; if (Math.abs(d) > 2) hold[d > 0 ? 'right' : 'left'] = true;
  },
  draw(s) {
    const q = s.q, p = G.player, cx = G.camX, { w, h, ground } = s.size, sh = G.shake > 1 ? Math.round(rnd(-G.shake, G.shake) * 0.25) : 0, F = flamePalette(flameNow()), A = s.scene;
    q.save(); q.globalAlpha = 1; q.fillStyle = '#15132a'; q.fillRect(0, 0, w, h);
    if (A.draw) A.draw(q, s.t, s); else {
      q.translate(sh, ground - GY * T + Math.round(s.lift));
      const y0 = GY * T, gx = p.cx - cx, gy = p.cy - 10, top = y0 - ground - Math.round(s.lift), g = q.createRadialGradient(gx, gy, 4, gx, gy, 64 + Math.min(60, G.run.stats.light)); g.addColorStop(0, F[1] + '3d'); g.addColorStop(1, F[1] + '00');
      q.fillStyle = '#1b1833'; for (let i = 0; i < 7; i++) q.fillRect(i * 30 - 4, y0 - 30 - (i * 7 % 13), 20, 40); // houses, far off
      q.fillStyle = g; q.fillRect(-4, top, w + 8, h + s.lift);
      q.fillStyle = '#2c2748'; q.fillRect(-4, y0, w + 8, 20); q.fillStyle = '#6a6194'; q.fillRect(-4, y0, w + 8, 1); q.fillStyle = '#453e68'; q.fillRect(-4, y0 + 1, w + 8, 1);
      if (s.card) { this.tiles(s, q, cx); for (const l of s.L.lamps) { q.fillStyle = '#5d5680'; q.fillRect(l.x - cx + 2, l.y - 3, 4, 33); q.fillRect(l.x - cx, l.y + 27, 8, 3); drawStreetLamp(l, cx); } drawPickups(cx); }
      for (const e of G.enemies) drawEnemy(e, cx);
      drawProjectiles(cx); if (s.card) drawFireflies(cx); drawPlayer(p, cx); if (s.card) drawCompanions(p, cx); Particles.draw(q, cx); drawFx(cx); Particles.draw(q, cx, true); drawThrown(cx); drawWeaponAura(p, cx); drawFx(cx, true); if (s.card) drawTexts(cx);
    }
    q.restore();
    const k = Math.max(0, 1 - s.t / 10, 1 - (A.len - s.t) / 10); if (k > 0) { q.globalAlpha = Math.min(1, k); q.fillStyle = '#15132a'; q.fillRect(0, 0, w, h); q.globalAlpha = 1; }
    if (A.draw) return;
    const hint = A.acts.find(([at, what, n = 2]) => KEY_CAPS[what] && s.t >= at && s.t < at + Math.max(n, 12)); // the key, while it is down
    if (hint) this.key(q, h - 12, hint[1], hint[1] === 'hold' ? clamp((s.t - hint[0]) / hint[2], 0, 1) : 1); else if (s.cap > 0) this.key(q, h - 12, 'tap', 1);
    if (A.flame || A.bar) { const n = clamp(G.run.flame_hp / G.run.flame_max, 0, 1); q.fillStyle = '#0b0a17'; q.fillRect(w - 41, h - 8, 37, 5); q.fillStyle = '#6a6194'; q.fillRect(w - 40, h - 7, 35, 3); q.fillStyle = flameNow(); q.fillRect(w - 40, h - 7, Math.max(1, Math.round(35 * n)), 3); }
    else if (A.tears != null) { q.font = FONT(9); q.textAlign = 'right'; q.lineWidth = 3; q.strokeStyle = '#0b0a17'; q.strokeText(G.run.wax_tears, w - 4, h - 2); q.fillStyle = '#f3dca0'; q.fillText(G.run.wax_tears, w - 4, h - 2); SPR.draw(q, 'tear', w - 9 - Math.ceil(q.measureText(G.run.wax_tears).width), h - 5, {}); }
    if (A.streak) drawStreak(q, p, w - 8, h - Math.round(s.sky) - 11 + 22);
  },
  tiles(s, q, cx) { // what hangs in the air: bricks, a seal box, a wall
    const A = s.scene; if (!A.tiles) return; const tx0 = Math.floor((cx + A.at + 5) / T), B = G.biome;
    for (const [dx, ty] of A.tiles) {
      const v = s.L.get(tx0 + dx, ty), x = (tx0 + dx) * T - cx, y = ty * T + bumpOffset(tx0 + dx, ty); if (!v) continue;
      if (v === 2) { R(x, y, T, T, B.brick); R(x, y, T, 1, B.brickHi); R(x, y + 7, T, 1, '#3a3036'); R(x, y + 15, T, 1, '#3a3036'); R(x + 7, y, 1, 7, '#3a3036'); R(x + 3, y + 8, 1, 7, '#3a3036'); R(x + 11, y + 8, 1, 7, '#3a3036'); }
      else if (v === 3) { R(x, y, T, T, '#8f7650'); R(x + 1, y + 1, T - 2, T - 2, '#e3cf9f'); R(x + 1, y + 1, T - 2, 1, '#f6ead0'); R(x + 5, y + 5, 6, 6, '#8e2620'); R(x + 6, y + 4, 4, 8, '#a5302a'); R(x + 6, y + 6, 2, 2, '#d0574c'); }
      else if (v === 4) { R(x, y, T, T, '#5a4c3a'); R(x + 2, y + 2, T - 4, T - 4, '#2a2430'); R(x + 1, y + 1, T - 2, 1, '#7a6a52'); }
      else { R(x, y, T, T, B.wall); R(x, y + 7, T, 1, '#3a3036'); R(x, y + 15, T, 1, '#3a3036'); R(x, y, 1, T, B.wallHi); }
    }
  },
  key(q, y, what, k) { // a small key cap under its feet: J, J held (it fills), ↓ and J… On a phone, a thumb pressing down
    if (isTouch()) { pixelOval(q, 11, y + 5, 5, 5, '#f3e6c8'); pixelOval(q, 11, y + 5, 4, 4, '#0b0a17'); pixelOval(q, 11, y + 5, 1 + 2 * k, 1 + 2 * k, '#f2a93b'); return; }
    const cap = (x, rows, fill) => { q.fillStyle = '#0b0a17'; q.fillRect(x, y, 11, 11); q.fillStyle = '#f3e6c8'; q.fillRect(x, y, 11, 1); q.fillRect(x, y + 10, 11, 1); q.fillRect(x, y, 1, 11); q.fillRect(x + 10, y, 1, 11);
      if (fill < 1) { q.fillStyle = '#f2a93b'; q.fillRect(x + 1, y + 10 - Math.round(9 * fill), 9, Math.round(9 * fill)); } q.fillStyle = '#ffffff'; rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') q.fillRect(x + 3 + i, y + 3 + j, 1, 1); }); };
    KEY_CAPS[what].forEach((rows, i) => cap(4 + i * 13, rows, what === 'hold' ? Math.min(0.99, k) : 1));
  }
};
const CAP = { J: ['..##.', '...#.', '...#.', '#..#.', '.##..'], L: ['#....', '#....', '#....', '#....', '####.'], down: ['..#..', '..#..', '#.#.#', '.###.', '..#..'], up: ['..#..', '.###.', '#.#.#', '..#..', '..#..'] };
const KEY_CAPS = { tap: [CAP.J], hold: [CAP.J], below: [CAP.down, CAP.J], jump: [CAP.up], dash: [CAP.L], down: [CAP.down] };
