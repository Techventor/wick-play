'use strict';
// ---- weapons: what J does ----
// The wick always carries one (R.weapon). J strikes, and strikes that follow each other closely make a chain. J held down gathers
// strength (GATHER frames), and letting go does something bigger. ↓ + J in the air strikes below. Every weapon has its own reach
// and pace, and its own telling blow (crit): something to wait for, that hits twice as hard. A heavy or a telling blow that
// finishes a shadow opens it: it turns back into a firefly, as it does under a stomp (killEnemy in combat.js).
// Tempered (R.wlv: 1, 2, 3), a weapon hits harder and learns what its `up` says.
const W_LV = [1, 1.3, 1.65], GATHER = 26, RAD = Math.PI / 180;
const CHAIN_WAIT = 26; // frames after a strike in which the next one still belongs to the chain
// how hard it is to push a shadow about (0: not at all). Elites and sated ones are heavier.
const MASS = { turret: 0, eel: 0, spiker: 1.25, shield: 1.4, warden: 1.8, kshade: 2.4, waxsoul: 0.8, moth: 0.75, bat: 0.75, pouncer: 0.75, caster: 1.1 };
// blows on a keeper who cannot be hurt yet still wear down his guard: at POISE it breaks, and he is open for BREAK_T frames
const POISE = { hel: 9, myra: 9, wynn: 10, night: 12 }, POISE_GROW = 3, BREAK_T = 125;
const REST_STATE = { hel: 'walk', myra: 'float', wynn: 'drift', night: 'hover' }; // between two moves: where a guard can break
const weaponOf = R => (R && WEAPONS[R.weapon]) || null;
const wlvOf = R => clamp((R && R.wlv) || 1, 1, 3);

// A move: wind (frames before the blow), act (the blow), rec (after it); dmg, push, lift, stun, poise; heavy: it throws shadows,
// breaks shields and shakes the ground. box: the space it covers, [back, ahead, up, down] from the middle of the wick; circle:
// all round, this far. a0, a1: the arc the weapon is swung through (degrees, 0 ahead, clockwise); r: how far its mark reaches.
// step: how far it carries the wick forward. go: what else it does as the blow begins; tick: every frame of the blow.
const WEAPONS = {
  hook: {
    name: '灯钩', g: '钩', color: '#ffd166', chain: 3,
    tap: '三连击，第三下把影砸飞，撞上别的影也疼。', hold: '甩出钩子：轻的影被拽到跟前；碰到重的影和墙，灯芯自己飞过去。', down: '向下戳。戳中影或蜡刺就弹起来，能一直弹。',
    crit: '打在半空中的影身上', tells: (p, e) => !e.boss && e.stunT > 0 && !e.fly && !e.onGround,
    up: ['第三下砸出一道贴地跑的火浪。', '钩子穿过一整串影，一起拽回来。'],
    moves: {
      a1: { tap: 1, wind: 3, act: 5, rec: 8, a0: 80, a1: -75, r: 32, th: 7, dmg: 0.6, push: 1.6, lift: 0.6, stun: 16, poise: 1, step: 0.7, box: [6, 32, 22, 9], snd: 'swish' },
      a2: { tap: 1, wind: 3, act: 5, rec: 8, a0: -100, a1: 65, r: 32, th: 7, dmg: 0.6, push: 1.6, stun: 16, poise: 1, step: 0.7, box: [6, 32, 24, 9], snd: 'swish' },
      a3: { tap: 1, wind: 8, act: 5, rec: 15, a0: -165, a1: 70, r: 38, th: 11, dmg: 1.6, push: 4.8, lift: 2.2, stun: 40, poise: 2.4, heavy: 1, step: 1.5, box: [10, 38, 34, 10], snd: 'swoosh',
        go(p) { if (wlvOf(G.run) > 1 && p.onGround) crestWave(p, p.face, 1.1, 96); } },
      air: { tap: 1, wind: 2, act: 11, rec: 5, a0: -100, a1: 250, r: 28, th: 7, dmg: 0.6, push: 1.7, lift: 1.4, stun: 18, poise: 1, circle: 29, snd: 'swish' },
      down: { tap: 1, wind: 2, act: 12, rec: 3, jab: 90, r: 26, dmg: 0.9, push: 0.3, stun: 16, poise: 1, box: [8, 8, -2, 30], snd: 'swish', pogo: 5.7 },
      hold: { wind: 5, act: 3, rec: 14, a0: -150, a1: -8, r: 24, th: 5, snd: 'swoosh', go(p) { throwHook(p); } }
    }
  },
  lantern: {
    name: '提灯', g: '灯', color: '#ff9a3d', chain: 2,
    tap: '抡起提灯，灯油洒在地上，接着烧。', hold: '把灯抛出去，落地炸开一片火。飞着的时候再按 J，提前炸。', down: '往脚下扔，气浪把灯芯顶上去。',
    crit: '打在着火的影身上', tells: (p, e) => e.burnN > 0 || G.flames.some(f => !(f.oil && f.life > 84 && f.life <= 95) && aabb(f, e)), // (not in the oil this very blow has just spilled)
    up: ['着火的影倒下时会炸开，把火传给旁边的影。', '抛出去的灯炸开后，再蹦出两盏小的。'],
    moves: {
      a1: { tap: 1, wind: 5, act: 7, rec: 10, a0: 140, a1: -55, r: 32, th: 8, len: 14, dmg: 0.85, push: 1.1, lift: 0.4, stun: 24, poise: 1.2, step: 0.7, box: [6, 32, 24, 9], snd: 'swoosh', go(p, a) { if (!a.M.tired) spill(p, [16, 27]); } },
      a2: { tap: 1, wind: 5, act: 12, rec: 12, a0: -120, a1: 240, r: 35, th: 8, len: 17, dmg: 1, push: 2.7, lift: 1.2, stun: 22, poise: 1.6, circle: 36, snd: 'swoosh', go(p) { spill(p, [-25, 25]); } },
      air: { tap: 1, wind: 4, act: 12, rec: 7, a0: -120, a1: 240, r: 33, th: 8, len: 15, dmg: 0.85, push: 2, lift: 1.4, stun: 18, poise: 1.2, circle: 34, snd: 'swoosh', go(p, a) { if (!a.M.tired) spill(p, [-14, 14]); } },
      down: { tap: 1, wind: 3, act: 2, rec: 12, jab: 90, r: 12, snd: 'swoosh', away: 1, go(p) { throwLantern(p, 0, 6.5 * p.gdir); p.vy = -4.9 * p.gdir; p.jumping = false; } },
      hold: { wind: 5, act: 3, rec: 14, a0: -170, a1: -20, r: 26, th: 6, snd: 'swoosh', away: 1, go(p, a) { throwLantern(p, p.face * (2.1 + 1.5 * a.power), -4.1 * p.gdir); } }
    }
  },
  lens: {
    name: '镜片', g: '镜', color: '#cfe8f5', chain: 3,
    tap: '看准了再出手：第一瞬间能弹回子弹、架住扑来的影（连着乱按架不住）。第三下把镜片飞出去再收回来。', hold: '聚起一道光，穿透前面的一切（耗 3 火）。', down: '脚下垫一面镜子，再跳一次。',
    crit: '架住攻击以后的那一击', tells: p => p.edgeT > 0,
    up: ['架住攻击时，放出三枚光片；弹回去的光能穿透。', '架住攻击时，周围慢下来一会儿；光束散成三道。'],
    moves: {
      a1: { tap: 1, wind: 2, act: 5, rec: 7, a0: -75, a1: 55, r: 25, th: 6, dmg: 0.6, push: 1.3, stun: 15, poise: 0.9, step: 0.6, box: [5, 25, 18, 9], parry: 11, snd: 'swish' },
      a2: { tap: 1, wind: 2, act: 5, rec: 7, a0: 75, a1: -65, r: 25, th: 6, dmg: 0.6, push: 1.3, lift: 0.8, stun: 15, poise: 0.9, step: 0.6, box: [5, 25, 20, 9], parry: 11, snd: 'swish' },
      a3: { tap: 1, wind: 4, act: 2, rec: 12, a0: -120, a1: 10, r: 24, th: 6, parry: 10, snd: 'swoosh', away: 1, go(p) { throwDisc(p); } },
      down: { tap: 1, wind: 0, act: 4, rec: 8, jab: 90, r: 9, dmg: 0.8, push: 1, stun: 18, poise: 1, box: [12, 12, -4, 24], parry: 10, snd: 'swish', go(p) { mirrorStep(p); } },
      hold: { wind: 6, act: 26, rec: 10, jab: 0, r: 10, slow: 0.1, go(p) { if (G.run.flame_hp > 4) G.run.flame_hp -= 3; Sfx.play('zap', p.cx); wSound('ray'); }, tick(p, a) { lensBeam(p, a); } }
    }
  },
  chime: {
    name: '风铃', g: '铃', color: '#d8c8ff', chain: 1,
    tap: '敲一声，声浪震开四周的影。踩着音乐的拍子敲，声浪更大、更狠。', hold: '长鸣：两道声浪贴地推出去，把影定住。', down: '向下敲，把自己托起来。',
    crit: '敲在拍子上。连着敲准四拍，会响起一口大钟', tells: null,
    up: ['每一声都带着一圈回声。', '第四拍的大钟，把满屏的影都定住。'],
    moves: {
      a1: { tap: 1, wind: 3, act: 5, rec: 9, jab: -70, r: 10, go(p, a) { chimeRing(p, a.M.tired); } },
      down: { tap: 1, wind: 2, act: 5, rec: 8, jab: 90, r: 8, go(p) { chimeRing(p); if (p.chimeUps++ < 2) { p.vy = -4.3 * p.gdir; p.jumping = false; } } },
      hold: { wind: 5, act: 6, rec: 16, jab: -80, r: 13, go(p) { for (const d of [-1, 1]) crestWave(p, d, 1, 170, true); G.shake = Math.max(G.shake, 4); wSound('toll', 0.7); ringNote(0, 0.9); ringNote(2, 0.7); } }
    }
  },
  shears: {
    name: '烛剪', g: '剪', color: '#e6eef5', chain: 2,
    tap: '慢，可是狠。影只剩一点血时，一剪就断。', hold: '张着剪刀冲过去；剪刀合拢时，路过的影一起断开。', down: '合拢剪刀，直直扎下去。',
    crit: '从背后剪，或者剪晕住的影', tells: (p, e) => e.stunT > 4 || (!e.fly && !e.boss && e.dir === (Math.sign(e.cx - p.cx) || p.face)) || e.brokenT > 0,
    up: ['剪断一只影，下一剪立刻出手，还回 2 点火。', '剪断时，旁边快倒下的影也跟着断。'],
    moves: {
      a1: { tap: 1, wind: 8, act: 4, rec: 11, jab: 0, r: 11, open: 1, dmg: 1.4, push: 1.3, stun: 26, poise: 1.8, step: 0.9, box: [2, 30, 13, 9], snd: 'snip' },
      a2: { tap: 1, wind: 6, act: 4, rec: 15, jab: -6, r: 15, open: 1, dmg: 1.7, push: 2.4, lift: 1.6, stun: 26, poise: 2, heavy: 1, step: 1.6, box: [2, 34, 15, 9], snd: 'snip' },
      down: { wind: 3, act: 70, rec: 7, jab: 90, r: 9, dmg: 1.8, push: 1.2, stun: 28, poise: 2, heavy: 1, box: [7, 7, -4, 23], snd: 'swoosh', dive: 7.6, pogo: 5 },
      hold: { wind: 5, act: 13, rec: 15, jab: 0, r: 8, open: 1, snd: 'swoosh', slow: 1, rush: 6.6, tick(p, a) { for (const e of G.enemies) if (canStrike(e) && aabb(e, { x: p.x - 8, y: p.y - 10, w: p.w + 16, h: p.h + 14 })) a.hit.add(e); }, done(p, a) { G.thrown.push({ kind: 'cuts', t: 0, x: p.cx, y: p.cy, face: p.face, list: [...a.hit] }); } }
    }
  },
  flame: {
    name: '火苗', g: '苗', color: '#ff8a4a', chain: 1,
    tap: '弹出火星打得远，可很费气力；贴身喷火，才打得省。', hold: '攒一颗大火球，炸开一片（耗 4 火）。', down: '往脚下喷火，把自己顶上去（耗 1 火）。',
    crit: '趁影扑来、出招或喘气时打中', tells: (p, e) => !!e.act && e.act !== 'hop',
    up: ['火星会拐弯，追着影走。', '大火球炸开以后，再蹦出六枚火星。'],
    moves: {
      a1: { tap: 1, wind: 1, act: 4, rec: 9, jab: -8, r: 10, slow: 0.85, dmg: 0.45, push: 2.2, stun: 14, poise: 0.7, box: [2, 21, 11, 8], go(p, a) { if (!a.M.tired) ownSpark(p, p.face, 0); } },
      down: { tap: 1, wind: 1, act: 5, rec: 8, jab: 90, r: 8, dmg: 0.7, push: 1.4, stun: 16, poise: 0.8, box: [9, 9, -4, 34], go(p) { if (G.run.flame_hp > 6) { G.run.flame_hp -= 1; p.vy = -4.4 * p.gdir; p.jumping = false; } Sfx.play('fire', p.cx); Particles.burst(p.cx, p.y + (p.gdir > 0 ? p.h : 0), 12, flameNow(), 1.8, 20); } },
      hold: { wind: 3, act: 4, rec: 14, jab: -4, r: 11, go(p) { throwComet(p); } }
    }
  }
};
const WEAPON_IDS = Object.keys(WEAPONS);

// ---- the sounds of the weapons: made by the game itself, like the instruments (music.js) ----
// a rush of air: noise that brightens and dulls again as it passes
function airTone(d, amp, rise, fall, lo, hi) {
  let a = 0, b = 0;
  for (let i = 0; i < d.length; i++) {
    const t = i / MUSIC_RATE, e = t < rise ? t / rise : Math.exp(-(t - rise) / fall), k = lo + (hi - lo) * e;
    a += k * (Math.random() * 2 - 1 - a); b += k * 0.35 * (a - b); d[i] += (a - b) * amp * e;
  }
}
Object.assign(INST, {
  swish: { len: 0.2, vol: 0.62, make(d) { airTone(d, 1, 0.035, 0.03, 0.12, 0.7); } },
  swoosh: { len: 0.34, vol: 0.85, make(d) { airTone(d, 1, 0.075, 0.055, 0.04, 0.34); } },
  thwack: { len: 0.26, vol: 1.15, make(d) { skinTone(d, 240, 92, 0.022, 1, 0.05); puffTone(d, 0.8, 0.011, 0.12, 0.7); } },
  smash: { len: 0.6, vol: 1.7, make(d) { skinTone(d, 170, 46, 0.05, 1, 0.14); puffTone(d, 1.1, 0.045, 0.04, 0.45); ringTone(d, 610, 0.12, 0.05); } },
  snip: { len: 0.22, vol: 0.8, make(d) { for (const [at, f] of [[0, 2900], [0.05, 3700]]) { const s = d.subarray(Math.round(at * MUSIC_RATE)); ringTone(s, f, 0.6, 0.012); ringTone(s, f * 1.52, 0.5, 0.008); puffTone(s, 0.7, 0.006, 0.4, 0.98); } } },
  tell: { len: 0.7, vol: 0.85, make(d) { ringTone(d, 1318, 0.6, 0.16); ringTone(d, 1976, 0.5, 0.11); ringTone(d, 2637, 0.35, 0.07); puffTone(d, 0.6, 0.01, 0.2, 0.9); } }, // a telling blow
  ward: { len: 0.6, vol: 0.9, make(d) { ringTone(d, 987, 0.7, 0.13); ringTone(d, 1480, 0.6, 0.1); ringTone(d, 2489, 0.4, 0.05); puffTone(d, 0.7, 0.008, 0.3, 0.95); } }, // a blow thrown back
  ray: { len: 0.7, vol: 0.5, make(d) { for (const [f, a] of [[523, 0.6], [784, 0.5], [1047, 0.5], [1568, 0.3]]) ringTone(d, f, a, 0.22); airTone(d, 0.4, 0.05, 0.25, 0.3, 0.8); } },
  toll: { len: 2.6, vol: 1.2, make(d) { for (const [r, a, t] of [[0.5, 0.5, 1.3], [1, 1, 0.9], [1.19, 0.4, 0.6], [1.5, 0.3, 0.5], [2, 0.5, 0.5], [2.66, 0.2, 0.3], [4.1, 0.08, 0.1]]) ringTone(d, 196 * r, a, t); } }
});
const wSound = (name, v = 1) => Music.solo(name, 0, v, 9);

// ---- the beat ----
// 风铃 listens to the music: how far (in seconds) the nearest beat is. Without music the wick keeps its own time.
const Beat = {
  own: 38, // frames
  near() {
    const c = Sfx.ctx, b = Music.beats; let d = 9;
    if (Music.on && c && c.state === 'running' && !Sfx.muted && b.length) { for (const t of b) d = Math.min(d, Math.abs(t - c.currentTime + 0.02)); if (d < 2) return d; }
    const f = G.frame % this.own; return Math.min(f, this.own - f) / 60;
  },
  // how much of the time to the next beat is left, 1 … 0
  left() {
    const c = Sfx.ctx, b = Music.beats;
    if (Music.on && c && c.state === 'running' && !Sfx.muted && b.length > 1) {
      const now = c.currentTime, next = b.find(t => t >= now), len = Math.max(0.2, b[b.length - 1] - b[b.length - 2]);
      return clamp(((next != null ? next : b[b.length - 1] + len) - now) / len, 0, 1);
    }
    return 1 - (G.frame % this.own) / this.own;
  }
};
const ON_BEAT = 0.105, PARRY_CALM = 28;

// ---- striking ----
const canStrike = e => targetable(e) && !(e.harmless && !(e.fuse > 0) && e.state !== 'reel');
function startMove(p, key, power = 1) {
  const W = weaponOf(G.run); let M = W && W.moves[key]; if (!M) return;
  if (M.tap) aimFace(p);
  const v = vigorStroke(p, W, key, M); if (!v) { p.atkBuf = 0; return; } // 气力 (vigor.js): spent, a tap comes out weak and a big move not at all
  key = v.key; M = v.M;
  p.atk = { key, M, t: 0, hit: new Set(), tiles: new Set(), dir: p.face, power, pogo: false, tired: !!M.tired, fresh: p.strokeAgo >= PARRY_CALM && !M.tired };
  p.strokeAgo = 0;
  p.atkBuf = 0; p.pounding = false;
  if (key === 'a1' && W.chain === 2 && p.snipT > 0 && !M.tired) p.atk.t = 5; // 烛剪, tempered: the cut before ended a shadow, and this one comes at once
  if (!M.tired) { readyStroke(p, M); if (M.tap) cardVolley(p); } // 先手, 轻羽 (gifts.js); 火种
}
// nobody ahead and a shadow close behind: turn to it
function aimFace(p) {
  if (Input.down.left || Input.down.right) return;
  const near = d => G.enemies.some(e => canStrike(e) && (e.cx - p.cx) * d > -4 && Math.abs(e.cx - p.cx) < 46 && Math.abs(e.y + e.h / 2 - p.cy) < 30);
  if (!near(p.face) && near(-p.face)) p.face *= -1;
}
// 火种 and its cards: every strike also throws fireballs, as often as S.fireCd allows (1 flame a time)
function cardVolley(p) {
  const R = G.run, S = R.stats; if (!(S.fire > 0) || p.fireCd > 0 || R.flame_hp <= 6) return;
  R.flame_hp -= 1; p.shoot(S); p.fireCd = Math.round(S.fireCd / (1 + S.heat * p.heat)); // 速燃
}
// every frame, from Player.update: read J, go on with the blow that is under way
function updateWeapon(p) {
  const I = Input, R = G.run, W = weaponOf(R), S = R.stats; tickGifts(p); tickVigor(p); p.strokeAgo++;
  if (p.chainT > 0 && --p.chainT === 0) p.chain = 0;
  for (const k of ['edgeT', 'snipT', 'hurtT']) if (p[k] > 0) p[k]--;
  if (p.onGround) p.chimeUps = 0;
  p.stillT = p.onGround && !p.vx && !p.atk ? (p.stillT || 0) + 1 : 0;
  if (!W) return;
  const busy = p.dashT > 0 || p.pounding || p.zip || G.unlit;
  if (I.pressed.fire) {
    const out = G.thrown.find(o => o.kind === 'lantern' && !o.gone && o.t > 3); // 提灯 in the air: J sets it off
    if (out && !(I.down.down && !p.onGround)) { bigNow = !!out.held; breakLantern(out); bigNow = false; p.atkBuf = 0; } else p.atkBuf = 9;
    p.holdT = 0;
  } else if (p.atkBuf > 0) p.atkBuf--;
  if (I.down.fire && !busy) {
    const was = p.holdT || 0; if (!p.atk || p.atk.M.tap) p.holdT = was + (S.focus ? 2 : 1); // 聚光: twice as fast
    if (was < GATHER && p.holdT >= GATHER) { Sfx.play('mark', p.cx, 0.8); ring(p.cx, p.cy, 16, W.color); }
    if (p.holdT > 8 && p.holdT < GATHER && G.frame % 3 === 0) { const a = rnd(0, 6.28); Particles.list.push({ x: p.cx + Math.cos(a) * 18, y: p.cy + Math.sin(a) * 18, vx: -Math.cos(a) * 1.4, vy: -Math.sin(a) * 1.4, life: 12, max: 12, color: W.color, grav: 0, size: 1, glow: true }); }
  } else if (p.holdT > 0) {
    const n = p.holdT; p.holdT = 0;
    if (n >= GATHER && !busy) { p.chain = 0; startMove(p, 'hold', Math.min(1, (n - GATHER) / 40)); }
  }
  const a = p.atk;
  if (a && a.t >= a.M.wind + a.M.act + 3 + (a.M.tired ? VIGOR.tired.rec : 0) && p.atkBuf > 0 && a.M.tap && !busy) endMove(p); // the next strike of a chain need not wait for the last one to settle
  if (!p.atk && p.atkBuf > 0 && !busy) {
    if (!p.onGround && I.down.down && W.moves.down) startMove(p, 'down');
    else if (!p.onGround && W.moves.air) startMove(p, 'air');
    else startMove(p, 'a' + ((p.chain || 0) % W.chain + 1));
  }
  if (p.atk) stepMove(p);
}
function endMove(p) {
  const a = p.atk; if (!a) return;
  p.atk = null;
  if (a.M.tired) p.chain = 0; // the chain starts over
  else if (/^a\d/.test(a.key)) { p.chain = +a.key[1] % weaponOf(G.run).chain; p.chainT = CHAIN_WAIT; }
}
function stepMove(p) {
  const a = p.atk, M = a.M, t0 = a.t, gd = p.gdir || 1, haste = cardHaste(p), act = M.act / haste, n = G.thrown.length; a.t += haste;
  bigNow = a.key === 'hold'; // (the cards that make the gathered blow stronger: 聚光, 重芯)
  if (t0 <= M.wind && a.t > M.wind) { // the blow begins
    if (M.snd) wSound(M.snd, M.tired ? 0.45 : 1);
    if (M.step && p.onGround) p.vx += p.face * M.step;
    if (M.a0 != null) G.fx.push({ kind: 'slash', on: p, face: p.face, gd, a0: M.a0 * RAD, a1: M.a1 * RAD, r: M.r * G.run.stats.reach, th: M.th, act, life: act + 8, max: act + 8, glow: true });
    if (M.go) M.go(p, a);
    if (!M.tired) strokeGifts(p, a);
  }
  const on = a.t > M.wind && a.t <= M.wind + M.act + 0.01;
  if (parrying(p)) throwBack(p);
  if (on) {
    if (M.dive && !p.onGround) { p.vy = M.dive * gd; p.vx *= 0.6; }
    if (M.rush) { p.vx = p.face * M.rush * Math.min(1.5, haste); p.vy = 0; p.dashInv = Math.max(p.dashInv, 4); if (G.frame % 2) p.trail.push({ x: p.x, y: p.y, life: 14 }); }
    if (M.dmg) sweep(p, a);
    if (M.tick) M.tick(p, a);
    if (M.dive && p.onGround) { a.t = M.wind + M.act + 0.02; G.shake = Math.max(G.shake, 4); wSound('smash', 0.6); Particles.burst(p.cx, p.y + p.h, 10, '#a99f8a', 1.8, 18); }
  }
  if (t0 <= M.wind + M.act && a.t > M.wind + M.act && M.done) M.done(p, a);
  if (bigNow) { for (let i = n; i < G.thrown.length; i++) if (!G.thrown[i].gift) G.thrown[i].held = true; bigNow = false; }
  if (p.atk === a && a.t >= M.wind + M.act + M.rec) endMove(p);
}
// the space a blow covers right now
function strikeBox(p, M) {
  const k = G.run.stats.reach, [b, f, u, d] = M.box, gd = p.gdir || 1, up = gd > 0 ? u : d, dn = gd > 0 ? d : u, F = f * k;
  return { x: p.face > 0 ? p.cx - b : p.cx - F, y: p.cy - up * (up > 0 ? k : 1), w: b + F, h: up * (up > 0 ? k : 1) + dn * (dn > 0 ? k : 1) };
}
function sweep(p, a) {
  const M = a.M, k = G.run.stats.reach, box = M.box ? strikeBox(p, M) : { x: p.cx - M.circle * k, y: p.cy - M.circle * k, w: M.circle * 2 * k, h: M.circle * 2 * k };
  const near = e => !M.circle || Math.hypot(clamp(p.cx, e.x, e.x + e.w) - p.cx, clamp(p.cy, e.y, e.y + e.h) - p.cy) < M.circle * k;
  for (const e of [...G.enemies]) if (!a.hit.has(e) && canStrike(e) && aabb(e, box) && near(e)) { a.hit.add(e); const r = weaponHit(p, e, M); if (r && M.pogo) pogo(p, a); }
  if (!parrying(p)) for (const h of G.hazards) if (h.life > 0 && !(h.warn > 0) && SOFT_SHOTS.includes(h.kind) && aabb(h, box)) { // what flies at the wick is cut out of the air
    h.life = 0; Sfx.play('clink', h.x, 0.6); starFx(h.x + h.w / 2, h.y + h.h / 2, false); Particles.burst(h.x, h.y, 5, HAZARD_SPARK[h.kind] || '#6b4fa0', 1.4, 14);
  }
  if (M.pogo && touchingSpike(G.level, { x: p.x, y: p.y, w: p.w, h: p.h + 16 }) && p.vy >= 0) { pogo(p, a); Sfx.play('clink', p.cx, 0.7); }
  strikeTiles(a, box);
}
function pogo(p, a) {
  if (a.pogo) return;
  a.pogo = true; p.vy = -a.M.pogo * p.gdir; p.jumping = false; p.airJumps = G.run.stats.jumps - 1; a.t = Math.max(a.t, a.M.wind + a.M.act); // up again, ready for the next
}
// a blow opens the seal boxes it touches, melts frozen wax, and with 铁头 breaks bricks
function strikeTiles(a, box) {
  const L = G.level, S = G.run.stats;
  for (let ty = Math.floor(box.y / T); ty <= Math.floor((box.y + box.h - 1) / T); ty++) for (let tx = Math.floor(box.x / T); tx <= Math.floor((box.x + box.w - 1) / T); tx++) {
    const v = L.get(tx, ty), key = tx + ',' + ty; if (a.tiles.has(key) || !(v === 3 || FROZEN[v] || (v === 2 && S.headbutt))) continue;
    a.tiles.add(key); if (FROZEN[v]) addHeat(L, tx, ty, 2); else bumpTile(L, tx, ty, false);
  }
}
const starFx = (x, y, big, tilt = rnd(0, 0.8)) => G.fx.push({ kind: 'star', x, y, big, tilt, life: big ? 12 : 8, max: big ? 12 : 8, glow: true });
// One blow of the wick's on one shadow. o: { dir, crit, x, y, quiet }. Returns 'hit', 'crit', 'block' (a 盾影's shield),
// 'guard' (a keeper who cannot be hurt yet), or null when it did not land.
function weaponHit(p, e, M, o = {}) {
  const g = M.gift || giftNow; if (!g && p.ramT > 0) M = ramOf(M); // g: a card's blow, not the wick's own (gifts.js); 轻羽
  const R = G.run, S = R.stats, W = weaponOf(R) || WEAPONS.hook, dir = o.dir || Math.sign(e.cx - p.cx) || p.face;
  const hx = o.x != null ? clamp(o.x, e.x, e.x + e.w) : e.cx - dir * e.w * 0.3, hy = clamp(o.y != null ? o.y : p.cy - 2, e.y + 2, e.y + e.h - 2);
  if (e.fuse > 0) { // a 炸影 about to go off: knock it away, into the others
    e.vx = dir * 4.4; e.vy = -3; starFx(hx, hy, false); wSound('thwack'); return 'hit';
  }
  if (!canStrike(e)) return null;
  const caught = !g && (e.act === 'tell' || e.act === 'wind') && !M.tired; // struck as it crouches to leap (heaps.js), or shows the move it is about to make (tiers.js)
  const crit = e.thinT > 0 ? true : g === 1 ? false : caught || (!g && p.sureT > 0) || (o.crit != null ? o.crit : !!W.tells && !!W.tells(p, e)) || (S.fury > 0 && Math.random() < S.fury);
  const might = cardMight(p, e);
  if (e.type === 'shield' && !M.heavy && !crit && dir === -e.dir && !(e.stunT > 0)) { // the shield holds: only a heavy or a telling blow gets past it
    Sfx.play('clink', e.cx); starFx(hx, hy, false); e.x += G.level.solid(Math.floor((dir > 0 ? e.x + e.w + 2 : e.x - 2) / T), Math.floor((e.y + 4) / T)) ? 0 : dir; if (!o.far) p.vx = -dir * 1.6; return 'block';
  }
  if (o.far && dir === -e.dir && shellUp(e)) { // 硬壳: thrown at it from the front, only something heavy gets through
    if (M.heavy) crackShell(e); else { Sfx.play('clink', e.cx); starFx(hx, hy, false); return 'block'; }
  }
  if (!g && e.boss && e.guard) vigorHit(p, o, crit || !!M.heavy, false); // (气力, vigor.js)
  if (e.boss && e.guard) { if (!g) countHit(p); guardHit(e, (M.poise || 1) * (crit ? 1.6 : 1) * Math.min(2, might / S.might)); starFx(hx, hy, false); if (!o.quiet) G.freeze = Math.max(G.freeze, 2); return 'guard'; }
  if (e.boss && e.type === 'myra' && e.state !== 'rest' && !(e.brokenT > 0)) guardHit(e, (M.poise || 1) * 0.6); // 缪拉 in the air has no guard, but enough blows bring her down
  let base = M.dmg * W_LV[wlvOf(R) - 1] * might * (crit ? S.critMult : 1) * (e.brokenT > 0 ? 1.25 : 1); const dead0 = e.dead;
  if (!g && (M.heavy || bigNow)) base *= (1 + S.heavyUp) * (bigNow && S.focus ? 1.5 : 1); // 重芯, 聚光
  base += shatterCold(e); // frozen through: it shatters (冷焰)
  e.clean = g === 1 ? !!M.clean : crit || !!M.heavy; e.struck = dir;
  if (caught) callOut('break', e.cx, e.y - 8, '打断', '#ffd75e', 4);
  damageEnemy(e, base, 'weapon');
  if (!e.dead && !e.boss) {
    const cut = g === 1 ? 0 : W === WEAPONS.shears ? (S.exec ? 0.5 : 0.3) : S.exec; // 烛剪, and 断芯 for all of them
    if (cut && !(e.fuse > 0) && e.hp <= e.maxHp * cut * TIERS[e.tier].cut && !e.fixed) { e.clean = true; e.severed = true; damageEnemy(e, 99, 'weapon'); } // nearly gone: one cut ends it
    else {
      grind(e, (M.poise || (M.heavy ? 1.5 : 0.6)) * (crit ? 1.6 : 1) * (o.far ? 0.6 : 1));
      const off = o.far && !M.heavy && !g && Math.abs(e.cx - p.cx) > GOAD.far, weak = off ? GOAD.move : 1; if (off) goad(e); // thrown at from afar, it is hardly moved, and comes running
      if (!M.tired) e.knock(dir * (M.push || 0) * (crit ? 1.25 : 1) * weak, -(M.lift || 0) * weak, Math.max(M.stun || 0, caught ? 36 : 0) * weak, strongBlow(e, M, crit, caught, o.far));
    }
  }
  if (!p.onGround && !o.far && !M.pogo && !M.rush && p.vy * p.gdir > 0) p.vy = 0.4 * p.gdir; // a blow that lands holds the wick up for a moment
  starFx(hx, hy, crit || !!M.heavy);
  for (let i = 0; i < (crit ? 12 : 6); i++) Particles.list.push({ x: hx, y: hy, vx: dir * rnd(0.6, crit ? 4 : 2.8), vy: rnd(-1.8, 1), life: rnd(9, 18), max: 18, color: i % 3 ? flameNow() : '#fff6d8', grav: 0.08, size: i % 4 ? 1 : 2, glow: true });
  if (!o.quiet) {
    G.freeze = Math.max(G.freeze, crit ? 6 : M.heavy ? 5 : 2);
    if (M.heavy || crit) G.shake = Math.max(G.shake, crit ? 5 : 4);
  }
  wSound(M.heavy ? 'smash' : 'thwack', o.quiet ? 0.5 : 0.9); if (crit) wSound('tell', 0.7);
  strikeGifts(p, e, base, crit, M, { x: hx, y: hy });
  if (e.dead && !dead0) severGifts(p, e);
  if (!g) vigorHit(p, o, crit || !!M.heavy, e.dead && !dead0 && e.type !== 'heap');
  return crit ? 'crit' : 'hit';
}
// 烛剪, tempered: a shadow cut off
function severGifts(p, e) {
  const R = G.run; if (e.severed || R.weapon === 'shears') G.fx.push({ kind: 'cut', x: e.cx, y: e.y + e.h / 2, a: rnd(-0.5, 0.5), len: 26 + e.w, life: 14, max: 14, glow: true });
  if (R.weapon !== 'shears') { if (e.severed) { wSound('snip', 0.7); cry('exec', e.cx, e.y - 10); } return; }
  if (wlvOf(R) > 1) { p.snipT = 70; if (R.flame_hp < R.flame_max) { R.flame_hp = Math.min(R.flame_max, R.flame_hp + 2); floatText(p.cx, p.y - 8, '+2', '#d9ff8a'); } }
  if (wlvOf(R) > 2) for (const o of [...G.enemies]) if (o !== e && canStrike(o) && !o.boss && !o.fixed && !(o.fuse > 0) && o.hp <= o.maxHp * 0.5 * TIERS[o.tier].cut && dist2(o, e) < 62 * 62) {
    G.fx.push({ kind: 'cut', x: o.cx, y: o.y + o.h / 2, a: rnd(-0.6, 0.6), len: 30, life: 14, max: 14, glow: true }); o.clean = true; damageEnemy(o, 99, 'weapon');
  }
}
// 提灯, tempered: a burning shadow bursts as it falls, and sets fire to the ones beside it
function oilDeath(e, x, y) {
  e.oilBlown = true; ring(x, y, 34, '#ff8a3d'); Sfx.play('boom', x, 0.5); Particles.burst(x, y, 14, '#ffb347', 2.6, 24); G.shake = Math.max(G.shake, 4);
  for (const o of [...G.enemies]) if (o !== e && targetable(o) && !o.harmless && Math.hypot(o.cx - x, o.y + o.h / 2 - y) < 38) { o.burnN = Math.max(o.burnN, 3); o.burnT = Math.min(o.burnT || 24, 24); damageEnemy(o, 0.8, 'burn'); }
}
// cold gathers on a shadow: three blows and it is frozen through, and the next one shatters it (冷焰)
const FREEZE = { at: 3, time: 110, dmg: 2 };
function chill(e, n) {
  if (e.boss || e.fixed) { // too big to freeze: the ice on him cracks now and then
    e.slowT = Math.max(e.slowT, 60); if (!e.boss || (e.cold = (e.cold || 0) + n) < GIFT.ice.boss) return;
    e.cold = 0; iceBurst(e); Sfx.play('shatter', e.cx, 0.8); giftBlow(G.player, e, { dmg: FREEZE.dmg, poise: 2 }, e.cx, e.y + e.h / 2); return;
  }
  if (e.frozenT > 0) return;
  e.cold = (e.cold || 0) + n; e.slowT = Math.max(e.slowT, 90);
  if (e.cold >= FREEZE.at) { e.cold = 0; e.frozenT = Math.round(FREEZE.time * (e.tier > 2 ? 0.5 : 1)); e.stunT = e.frozenT; e.kx = 0; e.ky = 0; Sfx.play('landIce', e.cx); Particles.burst(e.cx, e.y + e.h / 2, 10, '#cfe6ff', 1.4, 20); }
}

// ---- the guard of a keeper ----
const poiseMax = e => (POISE[e.type] || 99) + (e.broken || 0) * POISE_GROW;
function guardHit(e, n) {
  if (e.brokenT > 0 || e.harmless || e.state === 'intro' || G.timeStop > 0) return;
  e.poise = Math.min(poiseMax(e), (e.poise || 0) + n * G.run.stats.might); e.poiseT = 170; e.flash = 4; Sfx.play('clink', e.cx);
  if (e.poise >= poiseMax(e)) { e.breakDue = true; if (e.state === REST_STATE[e.type]) breakGuard(e); } // in the middle of a move: as soon as it is over
}
function breakGuard(e) {
  Object.assign(e, { poise: 0, broken: (e.broken || 0) + 1, brokenT: BREAK_T, breakDue: false, held: e.guard, guard: false, beam: null, vx: 0 });
  G.freeze = 11; G.shake = 11; Sfx.play('shatter', e.cx); Sfx.play('boom', e.cx, 0.8); wSound('tell');
  ring(e.cx, e.y + e.h / 2, 46, '#ffd75e'); ring(e.cx, e.y + e.h / 2, 26, '#ffffff'); Particles.burst(e.cx, e.y + e.h / 2, 34, '#ffd75e', 3.4, 34);
  floatText(e.cx, e.y - 10, '破势', '#ffd75e');
  vigorUp(G.player, VIGOR.gain.broke);
}

// ---- parrying (镜片) ----
// Only a strike made on purpose parries: the first after PARRY_CALM frames without one (mashing J throws nothing back). A parry that
// lands readies the glass for the next one at once.
const parrying = p => !!(p.atk && p.atk.M.parry && p.atk.fresh && p.atk.t <= p.atk.M.parry);
// a blow that arrives in the first moments of a strike is thrown back (Player.hurt asks first)
function parry(p) {
  if (!parrying(p)) return false; p.strokeAgo = PARRY_CALM;
  const lv = wlvOf(G.run), box = { x: p.face > 0 ? p.cx - 8 : p.cx - 44, y: p.y - 26, w: 52, h: p.h + 40 };
  vigorUp(p, VIGOR.gain.parry);
  p.inv = Math.max(p.inv, 26); p.edgeT = 110; p.atk.parried = true; G.freeze = 7; G.shake = Math.max(G.shake, 4); wSound('ward');
  ring(p.cx + p.face * 10, p.cy, 30, '#ffffff'); starFx(p.cx + p.face * 14, p.cy - 2, true, 0); floatText(p.cx, p.y - 12, '架住', WEAPONS.lens.color);
  for (const e of [...G.enemies]) if (canStrike(e) && aabb(e, box)) { if (e.boss) guardHit(e, 3); else e.knock((Math.sign(e.cx - p.cx) || p.face) * 2.6, -1.6, 52, true); }
  if (lv > 1) for (const v of [-0.9, 0, 0.9]) shardOfLight(p.cx + p.face * 10, p.cy, p.face * 4.4, v, 1);
  if (lv > 2 && !(G.slowT > 0)) G.slowT = 60;
  return true;
}
// what flies into the glass goes back where it came from
function throwBack(p) {
  const box = { x: p.face > 0 ? p.cx - 4 : p.cx - 26, y: p.y - 14, w: 30, h: p.h + 22 };
  for (const h of G.hazards) if (h.life > 0 && !(h.warn > 0) && SOFT_SHOTS.includes(h.kind) && aabb(h, box)) returnShot(h, p);
}
function returnShot(h, p) {
  const x = h.x + h.w / 2, y = h.y + h.h / 2, t = nearestEnemy(x, y, 260), d = t ? Math.hypot(t.cx - x, t.y + t.h / 2 - y) || 1 : 1;
  h.life = 0; p.edgeT = Math.max(p.edgeT || 0, 70); G.freeze = Math.max(G.freeze, 3); wSound('ward', 0.7); starFx(x, y, false);
  shardOfLight(x, y, t ? (t.cx - x) / d * 5.2 : p.face * 5.2, t ? (t.y + t.h / 2 - y) / d * 5.2 : -0.6, 2);
}
const shardOfLight = (x, y, vx, vy, dmg) => G.shots.push({ x: x - 4, y: y - 4, w: 8, h: 8, vx, vy, life: 80, age: 0, hit: new Set(), mirrored: true, dmg: dmg * W_LV[wlvOf(G.run) - 1], pierce: wlvOf(G.run) > 1 });

// ---- what leaves the hand ----
// Each has a step (every frame) and a draw (draw-actors.js, THROWN_ART); `gone` takes it away.
function spill(p, at) { // 提灯: burning oil on the ground
  for (const dx of at) G.flames.push({ x: p.cx + p.face * dx - 5, y: p.y + p.h - 12, w: 10, h: 10, vy: 2.4, life: 95, oil: true });
}
function throwHook(p) {
  const t = G.enemies.filter(e => canStrike(e) && (e.cx - p.cx) * p.face > 6 && Math.hypot(e.cx - p.cx, e.y + e.h / 2 - p.cy) < 170 && Math.abs(e.y + e.h / 2 - p.cy) < Math.abs(e.cx - p.cx) * 1.5 + 8)
    .sort((a, b) => dist2(a, p) - dist2(b, p))[0];
  const a = t ? Math.atan2(t.y + t.h / 2 - p.cy, Math.abs(t.cx - p.cx)) : p.onGround ? 0 : -0.75 * (p.gdir || 1); // in the air with nobody there it goes for a ledge
  G.thrown.push({ kind: 'hook', x: p.cx + p.face * 8, y: p.cy - 2, vx: Math.cos(a) * 9 * p.face, vy: Math.sin(a) * 9, t: 0, state: 'out', got: [], face: p.face });
}
function throwLantern(p, vx, vy, small) {
  G.thrown.push({ kind: 'lantern', x: p.cx + p.face * 6, y: p.cy - 6, vx: vx + p.vx * 0.3, vy, t: 0, spin: 0, small: !!small });
  if (!small) Sfx.play('glide', p.cx, 0.5);
}
function breakLantern(o) {
  if (o.gone) return;
  o.gone = true;
  const p = G.player, r = (o.small ? 28 : 44) * G.run.stats.reach;
  G.shake = Math.max(G.shake, o.small ? 4 : 7); Sfx.play('boom', o.x, o.small ? 0.6 : 1); ring(o.x, o.y, r, '#ff8a3d'); ring(o.x, o.y, r * 0.6, '#ffe2a0');
  Particles.burst(o.x, o.y, o.small ? 14 : 30, '#ffb347', 3.2, 30);
  for (const e of [...G.enemies]) if (canStrike(e) && Math.hypot(clamp(o.x, e.x, e.x + e.w) - o.x, clamp(o.y, e.y, e.y + e.h) - o.y) < r)
    weaponHit(p, e, { dmg: o.small ? 1 : 1.9, push: 3.6, lift: 2.6, stun: 34, poise: o.small ? 1.5 : 3, heavy: 1 }, { dir: Math.sign(e.cx - o.x) || 1, x: o.x, y: o.y, quiet: o.small, thrown: true });
  for (let i = o.small ? -1 : -2; i <= (o.small ? 1 : 2); i++) G.flames.push({ x: o.x + i * 9 - 5, y: o.y - 8, w: 10, h: 10, vy: 2.4, life: o.small ? 100 : 170, oil: true });
  if (!o.small && wlvOf(G.run) > 2) for (const d of [-1, 1]) G.thrown.push({ kind: 'lantern', x: o.x, y: o.y - 6, vx: d * 1.9, vy: -3.6, t: 0, spin: 0, small: true });
}
function throwDisc(p) {
  G.thrown.push({ kind: 'disc', x: p.cx + p.face * 10, y: p.cy - 2, vx: p.face * 5.4, vy: 0, t: 0, hit: new Set() });
}
function mirrorStep(p) { // one more jump off a mirror under the feet, once before the wick touches ground
  if (p.stepped) return;
  p.stepped = true; p.vy = -5.6 * p.gdir; p.jumping = false; p.airJumps = Math.max(p.airJumps, G.run.stats.jumps - 1);
  G.fx.push({ kind: 'plate', x: p.cx, y: p.y + (p.gdir > 0 ? p.h + 1 : -1), life: 22, max: 22, glow: true }); Sfx.play('clink', p.cx); Particles.burst(p.cx, p.y + p.h, 8, '#e8f7ff', 1.4, 18);
}
function lensBeam(p, a) { // a ray to the first wall, three of them once it is tempered to the end
  const L = G.level, n = wlvOf(G.run) > 2 ? [-0.2, 0, 0.2] : [0], rays = []; if (!a.next) a.next = 0;
  for (const v of n) {
    let d = 8; const dx = p.face * Math.cos(v), dy = Math.sin(v), y0 = p.cy - 1;
    while (d < 340 && !L.solid(Math.floor((p.cx + dx * d) / T), Math.floor((y0 + dy * d) / T))) d += 4;
    rays.push({ dx, dy, d });
  }
  a.rays = rays;
  if (a.t < a.next) return;
  a.next = a.t + 6;
  for (const e of [...G.enemies]) if (canStrike(e)) for (const r of rays) {
    const along = clamp((e.cx - p.cx) * r.dx + (e.y + e.h / 2 - p.cy) * r.dy, 0, r.d), qx = p.cx + r.dx * along, qy = p.cy - 1 + r.dy * along;
    if (qx > e.x - 4 && qx < e.x + e.w + 4 && qy > e.y - 6 && qy < e.y + e.h + 6) { weaponHit(p, e, { dmg: 0.55, push: 0.7, stun: 14, poise: 0.8 }, { dir: p.face, x: qx, y: qy, quiet: true, far: true }); break; }
  }
  for (const h of G.hazards) if (h.life > 0 && SOFT_SHOTS.includes(h.kind)) for (const r of rays) {
    const along = clamp((h.x - p.cx) * r.dx + (h.y - p.cy) * r.dy, 0, r.d); if (Math.hypot(p.cx + r.dx * along - h.x - h.w / 2, p.cy + r.dy * along - h.y - h.h / 2) < 10) { h.life = 0; starFx(h.x, h.y, false); }
  }
}
// 风铃: a ring of sound. On the beat it is wider and tells; the four notes in a row are the ones every tune here grows from
const ringNote = (i, v) => { const m = Music.motif(); Music.solo('glass', m[i % 4] + 12, v, 1.6); Music.solo('kal', m[i % 4], v * 0.7, 1.2); };
function chimeRing(p, tired) { // tired (vigor.js): small and weak, and it neither counts for the beat nor echoes
  const on = !tired && Beat.near() < ON_BEAT, lv = wlvOf(G.run); if (!tired) p.beats = on ? (p.beats || 0) + 1 : 0; p.beatT = 30;
  const toll = on && p.beats === 4, k = G.run.stats.reach, R1 = (toll ? 130 : on ? 56 : 38) * k * (tired ? 0.6 : 1);
  if (on) vigorUp(p, vigorCost(p, p.atk.key) / 2); // on the beat it costs half
  G.thrown.push({ kind: 'sound', x: p.cx, y: p.cy, r: 8, R: R1, v: toll ? 7 : on ? 5 : 4.2, dmg: (toll ? 2.2 : on ? 0.62 : 0.55) * (tired ? VIGOR.tired.dmg : 1), push: tired ? 0 : toll ? 4.4 : on ? 2.6 : 1.7, stun: tired ? 0 : toll ? 60 : 24, crit: on, heavy: toll, hit: new Set(), t: 0, tired });
  if (lv > 1 && !tired) G.thrown.push({ kind: 'sound', x: p.cx, y: p.cy, r: 4, R: R1 * 0.75, v: 3.6, dmg: 0.4, push: 1.4, stun: 16, crit: false, hit: new Set(), t: -14 });
  if (!p.onGround && p.vy * p.gdir > 0) p.vy *= 0.3; // it hangs on the sound for a moment
  ringNote(on ? p.beats - 1 : 0, on ? 1 : tired ? 0.3 : 0.55);
  if (on) floatText(p.cx, p.y - 12, toll ? '和鸣' : '♪' + p.beats, WEAPONS.chime.color);
  if (toll) {
    p.beats = 0; G.shake = 8; wSound('toll'); G.freeze = 4;
    if (lv > 2) for (const e of G.enemies) if (canStrike(e) && !e.boss && !e.fixed && e.x > G.camX - 20 && e.x < G.camX + VW + 20) { daze(e, 90); e.kx = e.ky = 0; }
  }
}
// a wave along the ground: 灯钩's third blow, 风铃's long note
function crestWave(p, dir, dmg, far, sound) {
  G.thrown.push({ kind: 'crest', x: p.cx + dir * 14, y: p.y + p.h, dir, v: sound ? 4.4 : 4.8, far, went: 0, dmg, sound: !!sound, hit: new Set(), t: 0 });
}
function ownSpark(p, dir, vy) { // 火苗: a spark of its own costs no flame, but its tap costs much 气力; it reaches far, and tells only while the shadow is at something
  const s = fireBall(p.cx + dir * 9, p.cy - 5, dir, vy, { life: 34, own: true, dmg: 0.62, bounce: false, boomer: false, chase: wlvOf(G.run) > 1 });
  if (s) { s.w = s.h = 5; s.pierce = false; }
  Sfx.play('fire', p.cx, 0.7);
}
function throwComet(p) {
  if (G.run.flame_hp > 6) G.run.flame_hp -= 4;
  G.thrown.push({ kind: 'comet', x: p.cx + p.face * 12, y: p.cy - 4, vx: p.face * 4.6, vy: 0, t: 0, hit: new Set() });
  p.vx -= p.face * 1.6; Sfx.play('ignite', p.cx); Sfx.play('fire', p.cx); G.shake = Math.max(G.shake, 3);
}
const inSolid = (x, y) => G.level.solid(Math.floor(x / T), Math.floor(y / T));
const THROWN = {
  hook(o, p) {
    const reel = () => { o.state = 'back'; o.t = 0; };
    if (o.state === 'out') {
      for (let i = 0; i < 3; i++) {
        o.x += o.vx / 3; o.y += o.vy / 3;
        const tx = Math.floor(o.x / T), ty = Math.floor(o.y / T), slab = !inSolid(o.x, o.y) && isOneWay(G.level.get(tx, ty)) && Math.abs(o.vy) > 3 && !p.onGround;
        if (inSolid(o.x, o.y) || slab) {
          if (G.level.get(tx, ty) === 3) { bumpTile(G.level, tx, ty, false); return reel(); }
          Sfx.play('clink', o.x); starFx(o.x, o.y, false);
          if (o.got.length) return reel();
          o.state = 'zip'; o.t = 0; p.zip = { x: slab ? o.x : o.x - p.face * 9, y: slab ? ty * T - 10 : o.y, t: 0 }; Sfx.play('dash', p.cx, 0.7); return;
        }
        const e = G.enemies.find(q => canStrike(q) && !o.got.includes(q) && aabb(q, { x: o.x - 6, y: o.y - 6, w: 12, h: 12 }));
        if (!e) continue;
        const light = !e.boss && MASS[e.type] !== 0 && (MASS[e.type] || 1) < 1.7 && e.tier < 3; // (a 深影 it cannot drag: the wick goes to it)
        const r = weaponHit(p, e, { dmg: 0.5, push: 0, stun: 46, poise: 1.4 }, { dir: p.face, x: o.x, y: o.y, far: true });
        if (e.dead || (e.type === 'shield' && r === 'block')) return reel();
        if (!light) { o.state = 'zip'; o.t = 0; o.e = e; p.zip = { x: e.cx - Math.sign(e.cx - p.cx) * (e.w / 2 + 12), y: e.y + e.h / 2, t: 0 }; Sfx.play('dash', p.cx, 0.7); return; }
        o.got.push(e); if (wlvOf(G.run) < 3) { o.state = 'pull'; o.t = 0; return; }
      }
      if (o.t > 14) { if (o.got.length) { o.state = 'pull'; o.t = 0; } else reel(); }
    } else if (o.state === 'pull') {
      let far = 0;
      for (const [i, e] of o.got.entries()) {
        if (e.dead) continue;
        const gx = p.cx + p.face * (17 + i * 5) - e.w / 2, gy = p.y + p.h - e.h - 3;
        e.x += (gx - e.x) * 0.3; e.y += (gy - e.y) * 0.3; e.vx = e.vy = e.kx = 0; e.stunT = 34; e.onGround = false; far = Math.max(far, Math.abs(gx - e.x));
      }
      const l = o.got.find(e => !e.dead); if (l) { o.x = l.cx; o.y = l.y + l.h / 2; }
      if (far < 5 || o.t > 16) {
        for (const e of o.got) if (!e.dead) { e.vy = -3.4; e.stunT = 44; if (e.fly) e.ky = -1; } // up in the air in front of the wick: the next blow tells
        o.gone = true; Sfx.play('land', p.cx, 0.6);
      }
    } else if (o.state === 'zip') { if (!p.zip) o.gone = true; }
    else { o.x += (p.cx - o.x) * 0.35; o.y += (p.cy - o.y) * 0.35; if (o.t > 9) o.gone = true; }
  },
  lantern(o) {
    o.vy += 0.24; o.x += o.vx; o.y += o.vy; o.spin += o.vx * 0.09;
    if (G.frame % 2 === 0) Particles.list.push({ x: o.x + rnd(-2, 2), y: o.y, vx: 0, vy: -0.4, life: 14, max: 14, color: '#ffb347', grav: 0, size: 2, glow: true });
    const tx = Math.floor(o.x / T), slab = o.vy > 0 && isOneWay(G.level.get(tx, Math.floor((o.y + 5) / T))) && (o.y + 5) % T < o.vy + 1;
    if (inSolid(o.x, o.y + 4) || slab || (o.t > 2 && G.enemies.some(e => canStrike(e) && aabb(e, { x: o.x - 5, y: o.y - 5, w: 10, h: 11 })))) breakLantern(o);
    else if (o.y > G.level.h * T + 20 || o.t > 160) o.gone = true;
  },
  disc(o, p) {
    if (o.t === 22) o.hit.clear();
    if (o.t >= 20) { const dx = p.cx - o.x, dy = p.cy - o.y, d = Math.hypot(dx, dy) || 1; o.vx = o.vx * 0.86 + dx / d * 0.95; o.vy = o.vy * 0.86 + dy / d * 0.95; if (d < 12) { o.gone = true; Sfx.play('mark', p.cx, 0.5); return; } }
    o.x += o.vx; o.y += o.vy;
    if (o.t < 20 && inSolid(o.x + Math.sign(o.vx) * 5, o.y)) { o.t = 20; o.vx *= -0.6; Sfx.play('clink', o.x); starFx(o.x, o.y, false); }
    if (o.t > 110) o.gone = true;
    const box = { x: o.x - 7, y: o.y - 7, w: 14, h: 14 };
    for (const e of [...G.enemies]) if (!o.hit.has(e) && canStrike(e) && aabb(e, box)) { o.hit.add(e); weaponHit(p, e, { dmg: 0.75, push: 1.6, lift: 0.8, stun: 18, poise: 1.1 }, { dir: Math.sign(o.vx) || 1, x: o.x, y: o.y, far: true }); }
    for (const h of G.hazards) if (h.life > 0 && !(h.warn > 0) && SOFT_SHOTS.includes(h.kind) && aabb(h, box)) returnShot(h, p);
  },
  sound(o, p) {
    if (o.t < 0) { o.x = p.cx; o.y = p.cy; return; }
    o.r += o.v;
    for (const e of [...G.enemies]) if (!o.hit.has(e) && canStrike(e) && Math.hypot(clamp(o.x, e.x, e.x + e.w) - o.x, clamp(o.y, e.y, e.y + e.h) - o.y) < o.r) {
      o.hit.add(e); weaponHit(p, e, { dmg: o.dmg, push: o.push, lift: 1, stun: o.stun, poise: (o.crit ? 1.4 : 0.9) * (o.tired ? VIGOR.tired.dmg : 1), heavy: o.heavy, tired: o.tired }, { dir: Math.sign(e.cx - o.x) || 1, crit: o.crit, x: o.x, y: o.y, quiet: o.t > 3 && !o.heavy, far: true });
    }
    for (const h of G.hazards) if (o.crit && h.life > 0 && !(h.warn > 0) && SOFT_SHOTS.includes(h.kind) && Math.hypot(h.x - o.x, h.y - o.y) < o.r) { h.life = 0; Particles.burst(h.x, h.y, 5, WEAPONS.chime.color, 1.3, 14); }
    if (o.r >= o.R) o.gone = true;
  },
  crest(o, p) {
    o.x += o.dir * o.v; o.went += o.v;
    const L = G.level, tx = Math.floor(o.x / T), ty = Math.floor((o.y + 2) / T);
    if (o.went > o.far || L.solid(tx, Math.floor((o.y - 6) / T)) || !(L.solid(tx, ty) || isOneWay(L.get(tx, ty)))) { o.gone = true; return; }
    const h = o.sound ? 34 : 18, box = { x: o.x - 8, y: o.y - h, w: 16, h };
    if (G.frame % 2 === 0) Particles.list.push({ x: o.x, y: o.y - 2, vx: -o.dir * 0.5, vy: -rnd(0.6, 1.8), life: 16, max: 16, color: o.sound ? WEAPONS.chime.color : flameNow(), grav: 0.05, size: 2, glow: true });
    for (const e of [...G.enemies]) if (!o.hit.has(e) && canStrike(e) && aabb(e, box)) { o.hit.add(e); weaponHit(p, e, { dmg: o.dmg, push: o.sound ? 1.2 : 2.2, lift: o.sound ? 0 : 2, stun: o.sound ? 75 : 24, poise: 1.5 }, { dir: o.dir, crit: false, x: o.x, y: o.y - 8, quiet: true, far: true }); }
  },
  comet(o, p) {
    o.x += o.vx; o.y += o.vy;
    for (let i = 0; i < 2; i++) Particles.list.push({ x: o.x - o.vx * i, y: o.y + rnd(-5, 5), vx: -o.vx * 0.1, vy: rnd(-0.6, 0.3), life: 20, max: 20, color: i ? '#ff6a3d' : flameNow(), grav: 0, size: 3, glow: true });
    const box = { x: o.x - 8, y: o.y - 8, w: 16, h: 16 }; let end = o.t > 52 || inSolid(o.x + Math.sign(o.vx) * 6, o.y);
    for (const e of [...G.enemies]) if (!o.hit.has(e) && canStrike(e) && aabb(e, box)) { o.hit.add(e); weaponHit(p, e, { dmg: 1.2, push: 2, stun: 20, poise: 1.5 }, { dir: Math.sign(o.vx), x: o.x, y: o.y, crit: false, far: true }); if (!e.dead) end = true; } // it burns through the weak ones and bursts on the first that stands
    if (!end) return;
    o.gone = true; const r = 48 * G.run.stats.reach;
    G.shake = Math.max(G.shake, 9); Sfx.play('boom', o.x); ring(o.x, o.y, r, '#ff6a3d'); ring(o.x, o.y, r * 0.6, '#ffe2a0'); Particles.burst(o.x, o.y, 34, flameNow(), 3.6, 32);
    for (const e of [...G.enemies]) if (canStrike(e) && Math.hypot(clamp(o.x, e.x, e.x + e.w) - o.x, clamp(o.y, e.y, e.y + e.h) - o.y) < r) weaponHit(p, e, { dmg: 2.2, push: 4.2, lift: 3, stun: 40, poise: 3.4, heavy: 1 }, { dir: Math.sign(e.cx - o.x) || 1, x: o.x, y: o.y, far: true });
    if (wlvOf(G.run) > 2) for (let i = 0; i < 6; i++) spark(o.x, o.y, nearestEnemy(o.x, o.y, 220), { ember: true, dmg: 1 });
  },
  // 烛剪's rush is over, and what it passed falls apart a moment later
  cuts(o, p) {
    if (o.t < 9) return;
    o.gone = true; const list = o.list.filter(e => canStrike(e)); if (!list.length) return;
    wSound('snip'); G.freeze = Math.max(G.freeze, o.dmg ? 5 : 8); G.shake = 7;
    for (const e of list) {
      G.fx.push({ kind: 'cut', x: e.cx, y: e.y + e.h / 2, a: rnd(-0.45, 0.45), len: 44 + e.w, life: 18, max: 18, glow: true });
      weaponHit(p, e, { dmg: o.dmg || 2.1, push: 2.2, lift: 2, stun: 36, poise: 3.4, heavy: 1 }, { dir: o.face, far: true });
    }
  }
};
function updateThrown(p) {
  for (const o of G.thrown) {
    if (o.gone) continue;
    const n = G.thrown.length; o.t++; giftNow = o.gift || 0; bigNow = !!o.held; THROWN[o.kind](o, p);
    for (let i = n; i < G.thrown.length; i++) { const c = G.thrown[i]; if (o.gift && c.gift == null) c.gift = o.gift; else if (o.held && !c.gift) c.held = true; } // what it lets loose is of the same kind
    giftNow = 0; bigNow = false; if (G.state !== 'play') break;
  }
  G.thrown = G.thrown.filter(o => !o.gone);
}
// 灯钩 pulls the wick along (Player.update): nothing can touch it on the way, and it ends with a little hop
function zipAlong(p) {
  const z = p.zip, dx = z.x - p.cx, dy = z.y - p.cy, d = Math.hypot(dx, dy) || 1, v = Math.min(7.4, d);
  if (++z.t > 28 || d < 9 || (z.t > 2 && ((p.hitWall && Math.abs(dy) < 12) || p.hitHead))) {
    p.zip = null; p.vy = -3.3 * p.gdir; p.vx = Math.sign(dx) * 0.8; p.airJumps = G.run.stats.jumps - 1; p.jumping = false; return;
  }
  p.vx = dx / d * v; p.vy = dy / d * v; p.dashInv = Math.max(p.dashInv, 6); p.dropThrough = dy > 8; p.onGround = false; p.riding = null;
  if (G.frame % 2) p.trail.push({ x: p.x, y: p.y, life: 14 });
}
