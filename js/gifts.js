'use strict';
// ---- what the cards do in a fight ----
// A card has to be felt in the next fight, whatever the wick holds in its hand. So the cards hang on moments, not on a weapon:
//   strokeGifts   a blow begins (weapons.js stepMove)      满焰 落锤 重影 掷金 余焰 萤火伴生
//   strikeGifts   a blow, or a fireball, lands             灼芯 冷焰 连锁电弧 火漆 灯花爆 溅金 旋风 冲天烛 百宝匣, and the count of 连击
//   killGifts     a shadow goes out (combat.js killEnemy)  灼芯 烟花 燎原 借力 满城灯火
//   hurtGifts     the wick is struck (player.js hurt)      荆棘蜡衣 怒芯
//   dashGifts     a dash begins, passes, ends              蜡替身 长影 影刃 先手 风行
//   landGifts     it comes down from high up               弹簧靴
//   tickGifts     every frame                              速燃 轻羽 烛心如日
// What a card throws is marked `gift`: 1, its blows set off nothing more; 2 (重影, 掷金), they still burn, chill and seal, but do not
// count towards the next one. So nothing runs away with itself.
const GIFT = {
  heat: { step: 0.14, hold: 120, cool: 0.02 },   // 速燃: how much hotter every blow that lands makes the hand, and how long that lasts
  seal: { at: 4, dmg: 2.4, near: 1.2, r: 46 },   // 火漆
  bloom: { r: 48, dmg: 0.9 },                    // 灯花爆
  ice: { n: 7, dmg: 0.9, life: 24, boss: 6 },    // 冷焰: splinters; a keeper cannot be frozen, but at this many blows the ice on him cracks
  fire: { r: 48, dmg: 1 },                       // 灼芯: a burning shadow going out
  whirl: { every: 4, life: 96, v: 1.8, dmg: 0.4, beat: 13, max: 6 }, // 旋风
  pillar: { every: 8, h: 68, dmg: 2.6 },         // 冲天烛
  arsenal: { every: 6 },                         // 百宝匣
  hammer: { r: 50, dmg: 0.9 },                   // 落锤
  echo: { after: 10, part: 0.5 },                // 重影
  moon: { at: 0.8, v: 5.4, life: 30, dmg: 0.7 }, // 满焰: the share of flame it needs
  decoy: { life: 84, r: 56, dmg: 2.4, lure: 170, wait: 150 }, // 蜡替身
  gust: { r: 52, dmg: 0.5 },                     // 风行
  blade: { dmg: 2.2 },                           // 影刃
  rage: { t: 240, might: 1.6, haste: 1.25 },     // 怒芯
  ram: { run: 36, dmg: 1.6, push: 1.7 },         // 轻羽: frames of running before a blow becomes a charge
  land: { from: 52, r: 44, dmg: 0.9 },           // 弹簧靴
  low: { from: 0.6 },                            // 回光: below this share of flame it begins to count
  rich: { per: 10, each: 0.05, max: 0.6 },       // 千金
  coin: { dmg: 1.5, hops: 3, reach: 150 },       // 掷金
  thorns: { r: 84, dmg: 3 },                     // 荆棘蜡衣
  flash: { stun: 110, dmg: 1 },                  // 守灯
  town: { max: 4, life: 420, every: 60, r: 150 }, // 满城灯火
  aim: { r: 150, v: 7.2, t: 30 },                // 瞬踏: how far the dash looks for a head, how fast, how long
  swallow: 3,                                    // 燕回: dashes and jumps that give each other back before it lands
  quake: 1, tear: 0.6,                           // 震地踩踏, 烛泪磁石
  box: { r: 48, dmg: 1.5 }, honey: { r: 62, dmg: 1.5 }, star: { r: 46, dmg: 1.2 }, ball: { r: 34, dmg: 0.8 }, // 厚匣, 蜜蜡, 坠星, 巨焰
  phoenix: 6                                     // 不灭之焰: to everyone on the screen
};

// ---- 连击: blows that land one after another, without the wick being struck ----
// Everyone has it, whatever the cards: at 10, 25 and 50 the fire in the hand grows, and every blow with it.
const STREAK = { wait: 150, at: [10, 25, 50], might: [1, 1.15, 1.3, 1.5], names: ['', '火旺了', '火烈了', '烧透了'], colors: ['#f3e6c8', '#ffd75e', '#ff9a3d', '#ff5a3d'] };
const streakTier = n => (n >= STREAK.at[2] ? 3 : n >= STREAK.at[1] ? 2 : n >= STREAK.at[0] ? 1 : 0);
function countHit(p, n = 1) {
  const R = G.run, S = R.stats, was = p.streak || 0; p.streak = was + n;
  p.streakT = p.streakMax = STREAK.wait + S.streakWait; p.streakPop = 9;
  const t = streakTier(p.streak);
  if (t > streakTier(was)) { giftRing(p.cx, p.cy, 34 + t * 10, STREAK.colors[t], 90); wSound('tell', 0.6); Sfx.play('ignite', p.cx, 0.6); floatText(p.cx, p.y - 16, STREAK.names[t], STREAK.colors[t]); Particles.burst(p.cx, p.cy, 14 + t * 6, STREAK.colors[t], 2.4, 26); }
  if (p.streak % 5 === 0) Music.chime(Math.min(8, p.streak / 5)); // every fifth sounds one note higher
  if (S.comboHeal && Math.floor(p.streak / 10) > Math.floor(was / 10) && R.flame_hp < R.flame_max) { // 连珠
    R.flame_hp = Math.min(R.flame_max, R.flame_hp + S.comboHeal); floatText(p.cx + 12, p.y - 6, '+' + S.comboHeal, '#d9ff8a'); Sfx.play('heal', p.cx, 0.5);
  }
}

// ---- how hard and how fast ----
// what the cards and the way the fight is going make of a blow (the weapon's, and a fireball's)
function cardMight(p, e) {
  const R = G.run, S = R.stats; let k = S.might * STREAK.might[streakTier(p.streak || 0)];
  if (S.lowFire) k *= 1 + S.lowFire * lowness(R);
  if (S.rich) k *= 1 + richness(R);
  if (p.rageT > 0) k *= GIFT.rage.might;
  if (S.airMight && !p.onGround) k *= 1 + S.airMight;
  if (S.lit && e && Math.hypot(e.cx - p.cx, e.y + e.h / 2 - p.cy) < wickLightR(p)) k *= 1 + S.lit; // 明眸
  return k;
}
const lowness = R => clamp((GIFT.low.from - R.flame_hp / R.flame_max) / GIFT.low.from, 0, 1); // 回光
const richness = R => Math.min(GIFT.rich.max, Math.floor(R.wax_tears / GIFT.rich.per) * GIFT.rich.each); // 千金
const cardHaste = p => { const S = G.run.stats; return S.haste * (1 + S.heat * (p.heat || 0)) * (p.rageT > 0 ? GIFT.rage.haste : 1); };
const ramOf = M => Object.assign({}, M, { dmg: M.dmg * GIFT.ram.dmg, push: (M.push || 1.4) * GIFT.ram.push, lift: Math.max(M.lift || 0, 1.8), stun: Math.max(M.stun || 0, 34), poise: (M.poise || 1) * 1.5, heavy: 1 }); // 轻羽

// ---- small tools ----
let giftNow = 0, bigNow = false; // what is at work right now (weapons.js): something a card threw; the blow of a gathered strength, or what it let loose
const strikable = (x, y, r, but) => G.enemies.filter(e => e !== but && canStrike(e) && Math.hypot(clamp(x, e.x, e.x + e.w) - x, clamp(y, e.y, e.y + e.h) - y) < r);
// one blow of a card's on one shadow: like a weapon's, so it wears a guard down and throws a shadow about, but it sets off nothing more
const giftBlow = (p, e, M, x, y, dir) => weaponHit(p, e, Object.assign({ gift: 1, stun: 20, poise: 1 }, M), { dir: dir || Math.sign(e.cx - x) || p.face, x, y, quiet: true, far: true });
// a word over what has just happened, the first few times in a run only
function callOut(id, x, y, word, color, times) { const c = G.run.cries; if (Demo.on || (c[id] || 0) >= times) return; c[id] = (c[id] || 0) + 1; floatText(x, y, word, color); }
const giftFx = (kind, x, y, life, o) => { G.fx.push(Object.assign({ kind, x, y, life, max: life, glow: true, seed: Math.random() * 9 }, o)); };
const giftRing = (x, y, r, color, light) => giftFx('ring', x, y, 18, { r, color, light });
const giftThrow = (o, gift = 1) => { const t = Object.assign({ t: 0, gift }, o); G.thrown.push(t); return t; };
const onScreen = () => G.enemies.filter(e => canStrike(e) && e.x + e.w > G.camX - 10 && e.x < G.camX + VW + 10 && e.y + e.h > G.camY - 10 && e.y < G.camY + VH + 10);
// the first floor below a point (its top edge); null over a pit
function groundUnder(x, y, far = 9) {
  const L = G.level, tx = Math.floor(x / T); for (let ty = Math.max(0, Math.floor(y / T)), n = 0; n <= far && ty < L.h; ty++, n++) if (L.solid(tx, ty) || isOneWay(L.get(tx, ty))) return ty * T;
  return null;
}
// A card speaks its name the first few times it does something big, so the player learns which one that was. After that the
// picture is enough: with a dozen cards in hand their names would cover the road. Never two at once.
const CRY = { times: 4, again: 420, apart: 36 };
function cry(id, x, y) {
  if (Demo.on) return; const said = G.cried, all = G.run.cries, last = said[id] == null ? -999 : said[id];
  if ((all[id] || 0) >= CRY.times || G.frame - last < CRY.again || G.frame - (said.any == null ? -999 : said.any) < CRY.apart) return;
  said[id] = said.any = G.frame; all[id] = (all[id] || 0) + 1; const p = PERK_BY_ID[id]; floatText(x, y, p.name, WAYS[p.w[0]].color);
}

// ---- a blow begins ----
// what the wick brings into it: a dash just before (先手), a run-up (轻羽)
function readyStroke(p, M) {
  if (p.drawT > 0) { p.drawT = 0; p.sureT = M.wind + (M.act || 0) + 16; p.vx = p.face * Math.max(Math.abs(p.vx), 3.4); }
  if (G.run.stats.ram && p.runT >= GIFT.ram.run) { p.runT = 0; p.ramT = M.wind + (M.act || 0) + 14; p.vx = p.face * 4.6; Sfx.play('dash', p.cx, 0.7); cry('swift', p.cx, p.y - 14); }
}
function strokeGifts(p, a) {
  const R = G.run, S = R.stats, M = a.M, W = weaponOf(R), down = a.key === 'down', gd = p.gdir || 1; if (!M.tap) return;
  p.strokeN = (p.strokeN || 0) + 1;
  if (S.fullBlade && R.flame_hp >= R.flame_max * GIFT.moon.at) giftThrow({ kind: 'moon', x: p.cx + (down ? 0 : p.face * 10), y: p.cy + (down ? 8 * gd : -2), vx: down ? 0 : p.face * GIFT.moon.v, vy: down ? GIFT.moon.v * gd : 0, hit: new Set() }, 2);
  if (S.hammer && a.key === 'a' + W.chain && (W.chain > 1 || p.strokeN % 3 === 0)) { const g = groundUnder(p.cx + p.face * 22, p.y + p.h - 2, 3); shock(p, p.cx + p.face * 22, g != null && p.onGround ? g : p.y + p.h, GIFT.hammer.r * S.reach, GIFT.hammer.dmg); cry('hammer', p.cx + p.face * 22, p.y - 10); }
  if (S.echo) giftThrow({ kind: 'echo', x: p.cx, y: p.cy, M, key: a.key, on: { x: p.x, y: p.y, w: p.w, h: p.h, cx: p.cx, cy: p.cy, face: p.face, gdir: gd, onGround: p.onGround } }, 2);
  if (S.coinShot && R.wax_tears > 0) { R.wax_tears--; giftThrow({ kind: 'coin', x: p.cx + p.face * 8, y: p.cy - 2, vx: p.face * 5.6, vy: down ? 3 * gd : 0, hops: GIFT.coin.hops, hit: new Set() }, 2); Sfx.play('coin', p.cx, 0.6); }
  if (S.firefly && G.firefly && !(G.firefly.cd > G.frame)) { const f = G.firefly, t = nearestEnemy(f.x, f.y, 170, true); if (t) { spark(f.x, f.y, t, { vx: Math.sign(t.cx - f.x) * 2, vy: -1, life: 100 }); f.cd = G.frame + (S.firefly > 1 ? 16 : 26); } }
  if (wayLv(R, 'flame') && p.strokeN % WAY_FX.bigShot === 0) { fireBall(p.cx + p.face * 6, p.y + 3, p.face, 0, { big: true, pierce: true, bounce: false, boomer: false, life: 64 }); Sfx.play('fire', p.cx); Sfx.play('dash', p.cx, 0.5); } // 余焰
}
// the ground is struck so hard that it throws everyone up (落锤, 坠星踏, 弹簧靴)
function shock(p, x, y, r, dmg) {
  giftFx('crack', x, y, 26, { r, light: 70 }); giftRing(x, y - 4, r, '#ffb347'); G.shake = Math.max(G.shake, 6); wSound('smash', 0.8);
  for (let i = 0; i < 14; i++) { const d = rnd(-1, 1); Particles.list.push({ x: x + d * r * 0.7, y: y - 2, vx: d * 1.6, vy: -rnd(1, 3.4), life: rnd(14, 26), max: 26, color: pick(['#a99f8a', '#ffb347', '#ffe2a0']), grav: 0.14, size: pick([1, 2, 3]), glow: i % 2 === 0 }); }
  for (const e of strikable(x, y - 8, r)) giftBlow(p, e, { dmg, push: 1.8, lift: 3.8, stun: 38, poise: 1.6, heavy: 1 }, x, y - 6);
}

// ---- a blow lands ----
// frozen through: the next blow shatters it (冷焰). Returns what the breaking adds to the blow.
function shatterCold(e) {
  if (!(e.frozenT > 0)) return 0;
  e.frozenT = 0; e.stunT = 0; Sfx.play('shatter', e.cx, 0.8); Particles.burst(e.cx, e.y + e.h / 2, 18, '#dff2ff', 2.6, 26);
  if (G.run.stats.frost) { iceBurst(e); cry('frost', e.cx, e.y - 10); }
  return FREEZE.dmg;
}
function iceBurst(e) {
  const I = GIFT.ice, x = e.cx, y = e.y + e.h / 2; giftRing(x, y, 24, '#dff2ff', 60);
  for (let i = 0; i < I.n; i++) { const a = -Math.PI * (0.02 + 0.96 * i / (I.n - 1)) + rnd(-0.12, 0.12); giftThrow({ kind: 'icicle', x, y, vx: Math.cos(a) * 4.4, vy: Math.sin(a) * 4 - 0.4, hit: new Set([e]) }); }
}
function strikeGifts(p, e, dmg, crit, M, o = {}) {
  const R = G.run, S = R.stats, g = M.gift || giftNow, own = !g, x = o.x != null ? o.x : e.cx, y = o.y != null ? o.y : e.y + e.h / 2;
  if (g !== 1) {
    countHit(p);
    if (S.heat) { p.heat = Math.min(1, (p.heat || 0) + GIFT.heat.step); p.heatT = GIFT.heat.hold; }
    if (S.burn && !e.dead) { e.burnN = Math.max(e.burnN, 3); e.burnT = Math.min(e.burnT || 40, 40); }
    if (S.frost && !e.dead) chill(e, M.heavy ? 2 : 1);
    if (S.chain) chainFrom(e, S.chain, 0.7);
    if (S.seal) stampSeal(p, e);
  }
  if (crit && S.bloom) bloom(p, e, x, y);
  if (S.spill && own && (crit || M.heavy) && (e.spilt || 0) < (e.boss ? 14 : 4)) { // 溅金
    e.spilt = (e.spilt || 0) + 1; for (let i = crit ? 2 : 1; i > 0; i--) G.pickups.push(makePickup('tear', x, y, rnd(-2.2, 2.2), rnd(-4.6, -2.4))); Sfx.play('coin', x, 0.5); Particles.burst(x, y, 6, '#ffd75e', 2, 20);
  }
  if (own) {
    p.landed = (p.landed || 0) + 1;
    if (S.whirl && (p.whirlN = (p.whirlN || 0) + 1) % GIFT.whirl.every === 0) whirlwind(p, e.cx - p.face * 6, e.boss ? p.y + p.h : e.y + e.h, p.face);
    if (S.pillar && (p.pillarN = (p.pillarN || 0) + 1) % GIFT.pillar.every === 0) riseCandle(e);
    if (S.arsenal && (p.arsenalN = (p.arsenalN || 0) + 1) % GIFT.arsenal.every === 0) arsenalTrick(p);
  }
}
// 火漆: every blow stamps a seal of red wax on it; with the fourth they all burst
function stampSeal(p, e) {
  const Q = GIFT.seal; e.seals = (e.seals || 0) + 1; e.sealT = 300; if (e.seals < Q.at) { wSound('stamp', 0.5); return; }
  e.seals = 0; const x = e.cx, y = e.y + e.h / 2;
  giftFx('stamp', x, y, 24, { light: 80 }); giftRing(x, y, Q.r, '#ff4a3a'); wSound('burst', 1); G.shake = Math.max(G.shake, 5); G.freeze = Math.max(G.freeze, 3); cry('seal', x, e.y - 10);
  for (let i = 0; i < 22; i++) { const a = rnd(0, 6.28), v = rnd(1, 4); Particles.list.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: rnd(14, 30), max: 30, color: pick(['#d0342c', '#ff6a4a', '#7d1a1a']), grav: 0.12, size: pick([2, 3]), glow: true }); }
  if (!e.dead) giftBlow(p, e, { dmg: Q.dmg, push: 1.4, lift: 2, stun: 26, poise: 2.4, heavy: 1 }, x, y);
  for (const o of strikable(x, y, Q.r, e)) giftBlow(p, o, { dmg: Q.near, push: 2.6, lift: 2, stun: 24, heavy: 1 }, x, y);
}
// 灯花爆: a telling blow opens like the burr on a lamp's wick
function bloom(p, e, x, y) {
  const B = GIFT.bloom; giftFx('bloom', x, y, 24, { r: B.r, light: 84 }); wSound('crackle', 0.45); cry('crit', x, e.y - 12);
  for (const o of strikable(x, y, B.r, e)) giftBlow(p, o, { dmg: B.dmg, push: 2.2, lift: 1.4, stun: 22 }, x, y);
}
// 旋风
function whirlwind(p, x, y, dir) { giftThrow({ kind: 'whirl', x, y, dir, n: new Map(), fire: G.run.stats.fireWhirl || G.run.stats.burn, chase: G.run.stats.fireWhirl, big: G.run.stats.fireWhirl ? 1.45 : 1 }, G.run.stats.fireWhirl ? 2 : 1); wSound('gale', 0.8); cry(G.run.stats.fireWhirl ? 'firedrake' : 'whirl', x, y - 40); }
// 冲天烛: a great candle bursts out of the ground under it
function riseCandle(e) {
  const g = groundUnder(e.cx, e.y + e.h - 3, 10); giftThrow({ kind: 'pillar', x: e.cx, y: g != null ? g : e.y + e.h + 8, h: 0, hit: new Set() }); cry('pillar', e.cx, e.y - 14);
}
// 百宝匣: another weapon jumps out of its box and does its trick
const TRICKS = {
  hook(p) { for (const d of [-1, 1]) crestWave(p, d, 1.1, 110); wSound('smash', 0.7); },
  lantern(p) { throwLantern(p, p.face * 1.6, -4.2, true); throwLantern(p, p.face * 3, -3.4, true); Sfx.play('glide', p.cx, 0.5); },
  lens(p) { throwDisc(p); wSound('swoosh'); },
  chime(p) { G.thrown.push({ kind: 'sound', x: p.cx, y: p.cy, r: 8, R: 96 * G.run.stats.reach, v: 6, dmg: 1, push: 3, stun: 40, crit: true, heavy: 1, hit: new Set(), t: 0 }); wSound('toll', 0.8); },
  shears(p) { const near = strikable(p.cx, p.cy, 130).sort((a, b) => dist2(a, p) - dist2(b, p)).slice(0, 3); for (const e of near) giftFx('mark', e.cx, e.y + e.h / 2, 12, {}); G.thrown.push({ kind: 'cuts', t: 0, x: p.cx, y: p.cy, face: p.face, dmg: 1.6, list: near }); wSound('snip', 0.8); },
  flame(p) { G.thrown.push({ kind: 'comet', x: p.cx + p.face * 12, y: p.cy - 4, vx: p.face * 4.6, vy: 0, t: 0, hit: new Set() }); Sfx.play('fire', p.cx); }
};
function arsenalTrick(p) {
  const near = nearestEnemy(p.cx, p.cy, 170), n = G.thrown.length, id = pick(WEAPON_IDS.filter(k => k !== G.run.weapon)), was = p.face; if (!near) return;
  if (['lantern', 'lens', 'flame'].includes(id)) p.face = Math.sign(near.cx - p.cx) || p.face; // it is thrown at someone, wherever the wick looks
  TRICKS[id](p); p.face = was; for (let i = n; i < G.thrown.length; i++) G.thrown[i].gift = 1;
  floatText(p.cx, p.y - 18, WEAPONS[id].name, WEAPONS[id].color); giftRing(p.cx, p.cy, 20, WEAPONS[id].color, 50);
}

// ---- a shadow goes out ----
function killGifts(e, src, x, y) {
  const R = G.run, S = R.stats, p = G.player, mine = ['weapon', 'fire', 'mirror', 'burn', 'crash'].includes(src); if (!p) return;
  if (S.burn && !e.oilBlown && (src === 'burn' || e.burnN > 0)) fireDeath(p, e, x, y);
  if (mine) wildfire(x, y, e); // 燎原
  if (S.firework && (src === 'weapon' || src === 'fire' || src === 'mirror') && G.thrown.filter(o => o.kind === 'rocket').length < 6) giftThrow({ kind: 'rocket', x, y, vy: -4.4, seed: ri(0, 4) });
  if (S.leverage && p.dashCd > 0) { p.dashCd = 0; p.dashN = S.dashes; giftRing(p.cx, p.cy, 14, WAYS.dash.color); } // 借力
  if (S.town) { const g = groundUnder(x, y, 6), up = G.thrown.filter(o => o.kind === 'post' && !o.gone); if (g != null) { if (up.length >= GIFT.town.max) up[0].t = Math.max(up[0].t, GIFT.town.life - 20); giftThrow({ kind: 'post', x, y: g }); Sfx.play('lamp', x, 0.5); cry('town', x, g - 34); } }
}
// 灼芯: a burning shadow bursts as it goes out, and hands its fire on
function fireDeath(p, e, x, y) {
  const Q = GIFT.fire; e.oilBlown = true; giftFx('bloom', x, y, 20, { r: Q.r * 0.8, light: 90, hot: 1 }); giftRing(x, y, Q.r, '#ff8a3d'); Sfx.play('boom', x, 0.6); G.shake = Math.max(G.shake, 4); Particles.burst(x, y, 16, '#ffb347', 2.8, 26); cry('burn', x, y - 16);
  for (const o of G.enemies) if (o !== e && targetable(o) && !o.harmless && Math.hypot(o.cx - x, o.y + o.h / 2 - y) < Q.r) { o.burnN = Math.max(o.burnN, 3); o.burnT = Math.min(o.burnT || 26, 26); damageEnemy(o, Q.dmg, 'burn'); }
}

// ---- the wick is struck ----
function hurtGifts(p, held) { // held: a shield took it, and the count of 连击 goes on
  const S = G.run.stats, Q = GIFT.thorns; if (!held) p.streak = p.heat = 0;
  if (S.rage) { p.rageT = GIFT.rage.t; giftRing(p.cx, p.cy, 40, '#ff3a2a', 100); Sfx.play('ignite', p.cx); cry('rage', p.cx, p.y - 16); }
  if (!S.thorns) return;
  giftFx('thorns', p.cx, p.cy, 18, { r: Q.r, light: 60 }); giftRing(p.cx, p.cy, Q.r, WAYS.shell.color); wSound('snip', 0.8); cry('thorns', p.cx, p.y - 26);
  for (const e of strikable(p.cx, p.cy, Q.r)) giftBlow(p, e, { dmg: Q.dmg, push: 4, lift: 2.4, stun: 36, poise: 2, heavy: 1 }, p.cx, p.cy);
}

// ---- a dash ----
function dashBegins(p) {
  const S = G.run.stats, D = GIFT.decoy; p.shoved = new Set(); p.aim = S.blink ? seekHead(p) : null; p.aimT = GIFT.aim.t;
  if (S.swallow) { // 燕回
    if (!p.onGround && p.swallowN < GIFT.swallow) p.airJumps = Math.max(p.airJumps, 1);
    for (const d of [-1, 1]) G.shots.push({ x: p.cx - 4 + d * 8, y: p.cy - 5, w: 8, h: 10, vx: d * WAY_FX.blade.v, vy: 0, life: WAY_FX.blade.life, wind: true, dmg: 1.5, hit: new Set() });
  }
  if (S.decoy && !(p.decoyCd > 0) && !G.unlit) { // 蜡替身
    p.decoyCd = D.wait; G.decoy = giftThrow({ kind: 'decoy', x: p.x, y: p.y, w: p.w, h: p.h, cx: p.cx, cy: p.cy, vx: 0, vy: 0, face: p.face, gdir: p.gdir, onGround: true, small: p.w < 10, inv: 0, dashInv: 0, hurt: () => false });
    Particles.burst(p.cx, p.cy, 10, '#e8d6ae', 1.4, 20);
  }
}
// 瞬踏: the head the dash goes for, and the way there
function seekHead(p) {
  return G.enemies.filter(e => canStrike(e) && e.stomp && !(e.boss && e.guard) && Math.hypot(e.cx - p.cx, e.y - p.cy) < GIFT.aim.r && (e.cx - p.cx) * p.face > -24).sort((a, b) => dist2(a, p) - dist2(b, p))[0] || null;
}
function homeIn(p) {
  const e = p.aim, gd = p.gdir || 1; if (e.dead || --p.aimT <= 0 || (p.aimT < GIFT.aim.t - 3 && (p.hitWall || p.hitHead))) { p.aim = null; return; }
  const dx = e.cx - p.cx, dy = (gd > 0 ? e.y - p.h - 5 : e.y + e.h + 5) - p.y, d = Math.hypot(dx, dy) || 1, v = Math.min(GIFT.aim.v, d);
  p.vx = dx / d * v; p.vy = dy / d * v; p.face = Math.sign(dx) || p.face; p.dashInv = Math.max(p.dashInv, 5); p.onGround = false; p.riding = null; p.dashT = d < 8 ? 0 : Math.max(p.dashT, 2);
}
function swallowJump(p) { if (G.run.stats.swallow && p.swallowN < GIFT.swallow) { p.swallowN++; p.dashCd = 0; p.dashN = Math.max(1, p.dashN); } }
// 蜡替身: whoever a shadow near it goes for (main.js update). The ones that come with a story of their own are not fooled
const LURED = ['blob', 'spiker', 'bomber', 'hopper', 'shield'];
function lureOf(e, p) {
  const d = G.decoy; if (!d || d.gone || e.boss || e.harmless || e.craft === 'cloud' || ['waxsoul', 'kshade', 'warden', 'pouncer'].includes(e.type) || Math.hypot(d.cx - e.cx, d.cy - e.y - e.h / 2) > GIFT.decoy.lure) return p;
  if (LURED.includes(e.type) && e.onGround && Math.abs(d.cx - e.cx) > 8) e.dir = Math.sign(d.cx - e.cx);
  return d;
}
// it passes through a shadow
function dashThrough(p, e) {
  const S = G.run.stats;
  if (S.blade && !p.bladeHit.has(e)) { p.bladeHit.add(e); giftFx('mark', e.cx, e.y + e.h / 2, 16, {}); }
  if (S.dashPush && !p.shoved.has(e) && !e.harmless) { p.shoved.add(e); if (!e.boss) { e.knock(p.face * 5, -2.6, 38, true); starFx(e.cx, e.y + e.h / 2, false); wSound('thwack', 0.8); } }
}
function dashEnds(p) {
  const S = G.run.stats, Q = GIFT.gust;
  if (p.aim) { p.aim = null; p.vx = 0; p.vy = 5 * p.gdir; p.jumping = false; cry('blink', p.cx, p.y - 12); return; } // 瞬踏: down onto its head
  if (S.blade && p.bladeHit.size) giftThrow({ kind: 'cuts', x: p.cx, y: p.cy, face: p.face, dmg: GIFT.blade.dmg, list: [...p.bladeHit] }); // 影刃: what it passed falls apart a moment later
  if (S.draw) { p.drawT = 42; giftRing(p.cx, p.cy, 14, '#ffffff'); } // 先手
  if (!S.gustEnd) return;
  giftFx('gust', p.cx, p.y + p.h, 26, { r: Q.r }); wSound('swoosh'); // 风行
  for (const e of strikable(p.cx, p.cy, Q.r)) giftBlow(p, e, { dmg: Q.dmg, push: 0.8, lift: 5, stun: 48, heavy: 1 }, p.cx, p.cy);
}
// ---- it lands ----
function landGifts(p, fell) {
  const S = G.run.stats, Q = GIFT.land; if (!S.landWave || fell < Q.from || p.gdir < 0) return;
  const y = p.y + p.h, r = Q.r + S.landWave * 12;
  if (!strikable(p.cx, y - 8, r).length) { giftFx('crack', p.cx, y, 18, { r: r * 0.6, light: 30 }); return; } // nobody there: only the ground feels it
  shock(p, p.cx, y, r, Q.dmg * S.landWave); cry('spring', p.cx, p.y - 14);
}
// ---- what else bursts: under a stomp, out of a seal box, round a flame that is picked up, where a star or a great fireball ends ----
function quakeWave(p, e, x, y) { // 震地踩踏
  const r = G.run.stats.quake; giftRing(x, y, r, '#ffb347', 70); giftRing(x, y, r * 0.6, '#ffe2a0'); giftFx('crack', x, e.y + e.h, 22, { r: r * 0.8 });
  for (const o of strikable(x, y, r, e)) giftBlow(p, o, { dmg: GIFT.quake, push: 1.2, lift: 4.4, stun: 44, heavy: 1 }, x, y);
}
function burstAt(p, x, y, Q, o = {}) { // light, fire and a push, all round
  giftFx('bloom', x, y, 24, { r: Q.r * 0.85, light: Q.r * 1.7, hot: o.hot }); giftRing(x, y, Q.r, o.color || '#ffb347');
  for (const e of strikable(x, y, Q.r, o.but)) { if (o.burn && !e.boss) { e.burnN = Math.max(e.burnN, 3); e.burnT = Math.min(e.burnT || 30, 30); } giftBlow(p, e, { dmg: Q.dmg, push: 2.8, lift: 2.6, stun: 28, poise: 1.4, heavy: 1 }, x, y); }
}
const boxBurst = (x, y) => { burstAt(G.player, x, y, GIFT.box, { color: WAYS.tears.color }); Sfx.play('boom', x, 0.35); }; // 厚匣
const honeyBurst = p => { burstAt(p, p.cx, p.cy, GIFT.honey, { hot: 1, burn: 1 }); Sfx.play('ignite', p.cx); cry('honey', p.cx, p.y - 24); }; // 蜜蜡
function starLands(e, s) { // 坠星: on a shadow, or on the ground where it stood
  if (s.burnt) return; s.burnt = true; const x = e ? e.cx : s.x + s.w / 2, y = e ? e.y + e.h / 2 : s.low - 6;
  burstAt(G.player, x, y, GIFT.star, { but: e, color: '#cfe6ff' }); Sfx.play('boom', x, 0.6); G.shake = Math.max(G.shake, 6); cry('starfall', x, y - 20);
}
function ballBursts(p, s) { const x = s.x + s.w / 2, y = s.y + s.h / 2; if (x < G.camX - 20 || x > G.camX + VW + 20 || y < G.camY - 20 || y > G.camY + VH + 20) return; burstAt(p, x, y, GIFT.ball, { hot: 1 }); Sfx.play('boom', x, 0.3); } // 巨焰
function brickShards(x, y) { // 铁头: two pieces to each side, thrown at the nearest shadows there
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? 1 : -1, vy = -rnd(1.6, 3.8), near = G.enemies.filter(e => canStrike(e) && (e.cx - x) * side > 6 && Math.abs(e.cx - x) < 130 && e.y + e.h > y - 30).sort((a, b) => Math.abs(a.cx - x) - Math.abs(b.cx - x)), e = near[i >> 1] || near[0];
    const t = e ? (-vy + Math.sqrt(vy * vy + 0.4 * Math.max(0, e.y + e.h / 2 - y))) / 0.2 : 0; // how long it takes to come down to it
    giftThrow({ kind: 'chunk', x: x + rnd(-4, 4), y: y + rnd(-4, 2), vx: e ? clamp((e.cx - x) / t, -4.5, 4.5) : side * rnd(1.4, 3.6), vy, color: G.biome.brickHi });
  }
}
function scald(k) { // 烛泪磁石: a tear on its way to the wick
  if (G.frame % 2) Particles.list.push({ x: k.x + 4, y: k.y + 4, vx: 0, vy: 0, life: 10, max: 10, color: '#ffd75e', grav: 0, size: 1, glow: true });
  for (const e of G.enemies) if (canStrike(e) && !(k.met && k.met.has(e)) && aabb({ x: k.x - 2, y: k.y - 2, w: 12, h: 12 }, e)) { (k.met || (k.met = new Set())).add(e); damageEnemy(e, GIFT.tear, 'spark'); Particles.burst(k.x + 4, k.y + 4, 5, '#ffd75e', 1.6, 16); }
}
function lampFlash(p, l) { // 守灯
  const x = l.x + 4, y = l.y + 4, Q = GIFT.flash; giftFx('flash', x, y, 36, { light: 280 }); giftRing(x, y, 90, '#fff6d8'); wSound('tell', 0.9); G.shake = Math.max(G.shake, 4); cry('lampkeep', x, y - 14);
  for (const e of onScreen()) { giftBlow(p, e, { dmg: Q.dmg, push: 0.5, poise: 3 }, x, y); if (!e.dead && !e.boss && !e.fixed) { e.stunT = Math.max(e.stunT, Q.stun); e.kx = e.ky = 0; } }
}
function phoenixFire(p) { // 不灭之焰
  giftFx('blaze', p.cx, p.cy, 54, { light: 420 }); giftRing(p.cx, p.cy, 170, '#ffd75e'); giftRing(p.cx, p.cy, 90, '#ffffff'); Sfx.play('boom', p.cx); Sfx.play('ignite', p.cx); wSound('rumble', 1);
  G.shake = 14; G.freeze = Math.max(G.freeze, 10); Particles.burst(p.cx, p.cy, 60, '#ffd75e', 4.5, 50); floatText(p.cx, p.y - 14, PERK_BY_ID.phoenix.name, '#ffd75e');
  for (const h of G.hazards) if (SOFT_SHOTS.includes(h.kind)) h.life = 0;
  for (const e of onScreen()) giftBlow(p, e, { dmg: GIFT.phoenix, push: 4, lift: 4, stun: 70, poise: 6, heavy: 1, clean: 1 }, p.cx, p.cy);
}

// ---- every frame (weapons.js updateWeapon) ----
function tickGifts(p) {
  const R = G.run, S = R.stats;
  for (const k of ['streakPop', 'rageT', 'drawT', 'sureT', 'ramT', 'decoyCd']) if (p[k] > 0) p[k]--;
  if (p.onGround) p.swallowN = 0;
  if (p.streakT > 0 && --p.streakT === 0) p.streak = 0;
  if (p.heatT > 0) p.heatT--; else if (p.heat > 0) p.heat = Math.max(0, p.heat - GIFT.heat.cool);
  if (S.ram) { // 轻羽: a run-up
    if (p.onGround && Math.abs(p.vx) > S.speed * 0.8 && !p.atk) p.runT = Math.min(GIFT.ram.run + 10, (p.runT || 0) + 1); else if (p.onGround) p.runT = Math.max(0, (p.runT || 0) - 3);
    if (p.runT >= GIFT.ram.run && G.frame % 3 === 0) Particles.list.push({ x: p.cx - p.face * rnd(6, 14), y: p.y + rnd(0, p.h), vx: -p.face * rnd(1, 2), vy: 0, life: 10, max: 10, color: '#d8fff6', grav: 0, size: 1, glow: true });
  }
  if (S.aura && !G.unlit && G.frame % 6 === 0) for (const e of strikable(p.cx, p.cy, S.aura)) { if (!(e.burnN > 0)) { e.burnT = 14; Sfx.play('ignite', e.cx, 0.35); Particles.burst(e.cx, e.y + e.h / 2, 10, '#ffb347', 1.8, 20); } e.burnN = Math.max(e.burnN, 2); } // 烛心如日: whoever comes in catches fire
  if (G.frame % 4) return;
  const glint = (color, up = 0.6) => Particles.list.push({ x: p.cx + p.face * rnd(4, 13), y: p.cy + rnd(-7, 6), vx: rnd(-0.3, 0.3), vy: -rnd(up * 0.5, up), life: 16, max: 16, color, grav: 0, size: pick([1, 1, 2]), glow: true });
  if (p.heat > 0.3 || streakTier(p.streak || 0) && p.streakT > 0) glint(STREAK.colors[Math.max(1, streakTier(p.streak || 0))], 1);
  if (S.lowFire && lowness(R) > 0.15 && Math.random() < 0.3 + lowness(R)) glint('#ff5a3d', 1.4);
  if (S.rich && richness(R) >= 0.2 && Math.random() < richness(R) * 1.5) glint('#ffd75e', 0.8);
}

// ---- what the cards let loose (weapons.js updateThrown runs these with the rest) ----
Object.assign(THROWN, {
  // 重影: where the wick stood, its image strikes the same blow once more
  echo(o, p) {
    const q = o.on, M = o.M, k = G.run.stats.reach; if (o.t < GIFT.echo.after) return;
    if (!o.done) {
      o.done = true; if (M.snd) wSound(M.snd, 0.5); cry('echo', q.cx, q.y - 12);
      if (M.a0 != null) G.fx.push({ kind: 'slash', on: q, face: q.face, gd: q.gdir, a0: M.a0 * RAD, a1: M.a1 * RAD, r: M.r * k, th: M.th, act: M.act, life: M.act + 8, max: M.act + 8, glow: true, light: 50 });
      if (G.run.weapon === 'chime') { G.thrown.push({ kind: 'sound', x: q.cx, y: q.cy, r: 8, R: 40 * k, v: 4.2, dmg: 0.3, push: 1.4, stun: 18, crit: false, hit: new Set(), t: 0, gift: 2 }); return; }
      const box = M.box ? strikeBox(q, M) : M.circle ? null : { x: q.face > 0 ? q.cx : q.cx - 30 * k, y: q.cy - 16, w: 30 * k, h: 26 };
      for (const e of [...G.enemies]) if (canStrike(e) && (box ? aabb(e, box) : Math.hypot(clamp(q.cx, e.x, e.x + e.w) - q.cx, clamp(q.cy, e.y, e.y + e.h) - q.cy) < M.circle * k))
        weaponHit(p, e, Object.assign({}, M, { dmg: (M.dmg || 0.8) * GIFT.echo.part, push: (M.push || 1.4) * 0.6, stun: M.stun || 16, poise: (M.poise || 1) * 0.5, gift: 2 }), { dir: M.circle ? 0 : q.face, x: q.cx + q.face * 16, y: q.cy, quiet: true, far: true });
      if (G.run.weapon === 'flame' && !M.circle) fireBall(q.cx + q.face * 9, q.cy - 5, q.face, 0, { life: 34, dmg: 0.31, gift: 2, bounce: false, boomer: false, pierce: false });
    }
    if (o.t > GIFT.echo.after + 14) o.gone = true;
  },
  // 满焰: a crescent of fire, through everyone in its way
  moon(o, p) {
    o.x += o.vx; o.y += o.vy; const down = !o.vx, box = down ? { x: o.x - 12, y: o.y - 6, w: 24, h: 12 } : { x: o.x - 6, y: o.y - 13, w: 12, h: 24 };
    if (G.frame % 2) Particles.list.push({ x: o.x - o.vx, y: o.y + rnd(-9, 9), vx: -o.vx * 0.1, vy: rnd(-0.4, 0.2), life: 14, max: 14, color: flameNow(), grav: 0, size: 2, glow: true });
    for (const e of [...G.enemies]) if (!o.hit.has(e) && canStrike(e) && aabb(e, box)) { o.hit.add(e); weaponHit(p, e, { dmg: GIFT.moon.dmg, push: 1.4, stun: 16, poise: 0.8 }, { dir: Math.sign(o.vx) || 1, x: o.x, y: o.y, quiet: true, far: true }); }
    for (const h of G.hazards) if (h.life > 0 && !(h.warn > 0) && SOFT_SHOTS.includes(h.kind) && aabb(h, box)) { h.life = 0; starFx(h.x, h.y, false); }
    if (o.t > GIFT.moon.life * G.run.stats.reach || inSolid(o.x + Math.sign(o.vx) * 5, o.y + Math.sign(o.vy) * 5)) { o.gone = true; Particles.burst(o.x, o.y, 8, flameNow(), 1.8, 16); if (inSolid(o.x + Math.sign(o.vx) * 5, o.y)) addHeatAt(o.x + Math.sign(o.vx) * 5, o.y); }
  },
  icicle(o, p) {
    o.vy += 0.16; o.x += o.vx; o.y += o.vy; if (o.t > GIFT.ice.life || inSolid(o.x, o.y)) { o.gone = true; Particles.burst(o.x, o.y, 3, '#dff2ff', 1, 12); return; }
    const box = { x: o.x - 4, y: o.y - 4, w: 8, h: 8 };
    for (const e of [...G.enemies]) if (!o.hit.has(e) && canStrike(e) && aabb(e, box)) { o.hit.add(e); giftBlow(p, e, { dmg: GIFT.ice.dmg, push: 1.2, stun: 12, poise: 0.5 }, o.x, o.y, Math.sign(o.vx)); if (!e.dead) chill(e, 1); o.gone = true; return; }
  },
  // 旋风: it walks along and takes whoever is in its way up into the air
  whirl(o, p) {
    const W = GIFT.whirl; if (o.chase) { const t = nearestEnemy(o.x, o.y - 14, 150); if (t && Math.abs(t.cx - o.x) > 6) o.dir = Math.sign(t.cx - o.x); }
    o.v = (o.v || 0) + (o.dir * W.v - (o.v || 0)) * 0.12; o.x += o.v;
    if (o.t > W.life * (o.chase ? 1.6 : 1)) { o.gone = true; return; } if (inSolid(o.x + o.dir * 6, o.y - 8)) { if (o.chase) o.v = 0; else { o.gone = true; return; } }
    if (G.frame % 2) { const a = rnd(0, 6.28); Particles.list.push({ x: o.x + Math.cos(a) * 14 * o.big, y: o.y - rnd(0, 44), vx: o.v + Math.cos(a) * 0.8, vy: -rnd(0.8, 2), life: 18, max: 18, color: o.fire ? pick(['#ffb347', '#ff6a3d', '#ffe2a0']) : pick(['#cfe6ff', '#ffffff', '#9fd0ff']), grav: -0.03, size: pick([1, 2]), glow: true }); }
    const box = { x: o.x - 14 * o.big, y: o.y - 48 * o.big, w: 28 * o.big, h: 48 * o.big };
    for (const e of [...G.enemies]) if (canStrike(e) && aabb(e, box)) {
      const c = o.n.get(e) || { n: 0, at: -99 }; if (c.n >= W.max * (o.chase ? 1.5 : 1) || o.t - c.at < W.beat) continue;
      c.n++; c.at = o.t; o.n.set(e, c); weaponHit(p, e, { dmg: W.dmg * (o.chase ? 1.5 : 1), push: 0.9, lift: 3.4, stun: 28, poise: 0.7, heavy: 1, gift: o.gift }, { dir: o.dir, x: o.x, y: e.y + e.h / 2, quiet: true, far: true, crit: false });
      if (o.fire && !e.dead) { e.burnN = Math.max(e.burnN, 3); e.burnT = Math.min(e.burnT || 30, 30); }
    }
    for (const h of G.hazards) if (h.life > 0 && !(h.warn > 0) && SOFT_SHOTS.includes(h.kind) && aabb(h, box)) { h.life = 0; Particles.burst(h.x, h.y, 5, '#cfe6ff', 1.4, 14); }
  },
  // 冲天烛
  pillar(o, p) {
    const Q = GIFT.pillar, tall = Q.h * G.run.stats.reach;
    if (o.t < 8) { if (o.t % 2) Particles.list.push({ x: o.x + rnd(-10, 10), y: o.y - 1, vx: rnd(-0.5, 0.5), vy: -rnd(1, 2.4), life: 16, max: 16, color: pick(['#ffe2a0', '#e8d6ae', '#a99f8a']), grav: 0.1, size: 2, glow: true }); return; }
    if (o.t === 8) { G.shake = Math.max(G.shake, 8); wSound('rumble', 1); wSound('smash', 0.7); giftFx('crack', o.x, o.y, 30, { r: 34, light: 110 }); Particles.burst(o.x, o.y - 4, 18, '#e8d6ae', 3, 30); }
    o.h = o.t < 16 ? tall * swingEase((o.t - 8) / 8) : o.t > 44 ? tall * Math.max(0, 1 - (o.t - 44) / 14) : tall;
    if (o.t >= 58) { o.gone = true; Particles.burst(o.x, o.y - 6, 12, '#e8d6ae', 1.6, 24); return; }
    if (o.t > 20) return;
    const box = { x: o.x - 13, y: o.y - o.h - 6, w: 26, h: o.h + 8 };
    for (const e of [...G.enemies]) if (!o.hit.has(e) && canStrike(e) && aabb(e, box)) { o.hit.add(e); weaponHit(p, e, { dmg: Q.dmg, push: 0.3, lift: 6.6, stun: 56, poise: 3, heavy: 1, gift: 1, clean: 1 }, { dir: Math.sign(e.cx - o.x) || 1, x: e.cx, y: e.y + e.h, far: true }); }
  },
  // 烟花: it shoots up out of the shadow, opens, and its sparks look for the others
  rocket(o, p) {
    if (o.t < 13) { o.y += o.vy; o.vy *= 0.93; Particles.list.push({ x: o.x + rnd(-1, 1), y: o.y + 3, vx: rnd(-0.3, 0.3), vy: rnd(0.4, 1), life: 14, max: 14, color: '#ffe2a0', grav: 0.02, size: pick([1, 2]), glow: true }); if (!inSolid(o.x, o.y - 5)) return; }
    o.gone = true; giftFx('firework', o.x, o.y, 46, { r: 44, hue: o.seed, light: 150 }); wSound('crackle', 1); Sfx.play('boom', o.x, 0.4); G.shake = Math.max(G.shake, 3); cry('firework', o.x, o.y - 18);
    for (let i = 0; i < 6; i++) { const a = i * 1.047, t = nearestEnemy(o.x + Math.cos(a) * 30, o.y + 20, 230, true); if (t) spark(o.x, o.y, t, { vx: Math.cos(a) * 2.6, vy: Math.sin(a) * 2.6 - 0.6, hue: o.seed }); }
  },
  // 掷金: it jumps from one to the next; one that finds nobody can be picked up again
  coin(o, p) {
    o.vy += o.hops === GIFT.coin.hops ? 0.05 : 0; o.x += o.vx; o.y += o.vy; const box = { x: o.x - 5, y: o.y - 5, w: 10, h: 10 };
    if (G.frame % 2) Particles.list.push({ x: o.x, y: o.y, vx: 0, vy: 0, life: 9, max: 9, color: '#ffd75e', grav: 0, size: 1, glow: true });
    const e = G.enemies.find(q => !o.hit.has(q) && canStrike(q) && aabb(q, box));
    if (e) {
      o.hit.add(e); o.struck = true; weaponHit(p, e, { dmg: GIFT.coin.dmg, push: 1.6, stun: 16, poise: 1 }, { dir: Math.sign(o.vx) || 1, x: o.x, y: o.y, quiet: true, far: true }); Sfx.play('clink', o.x, 0.6); Particles.burst(o.x, o.y, 6, '#ffd75e', 1.8, 18);
      const t = o.hops-- > 0 && G.enemies.filter(q => !o.hit.has(q) && canStrike(q) && Math.hypot(q.cx - o.x, q.y + q.h / 2 - o.y) < GIFT.coin.reach).sort((a, b) => Math.hypot(a.cx - o.x, a.y - o.y) - Math.hypot(b.cx - o.x, b.y - o.y))[0];
      if (!t) { o.gone = true; return; }
      const dx = t.cx - o.x, dy = t.y + t.h / 2 - o.y, d = Math.hypot(dx, dy) || 1; o.vx = dx / d * 6.2; o.vy = dy / d * 6.2; o.t = 0;
    } else if (o.t > 42 || inSolid(o.x, o.y)) { o.gone = true; if (!o.struck) G.pickups.push(Object.assign(makePickup('tear', o.x - Math.sign(o.vx) * 8, o.y, 0, -1.4), { one: true })); }
  },
  // 蜡替身: the shadows go for it (enemies.js), and then it goes off
  decoy(o, p) {
    const D = GIFT.decoy, y = o.y + o.h / 2; if (o.t > D.life - 26 && o.t % 5 === 0) Sfx.play('mark', o.x, 0.5);
    if (o.t < D.life) return;
    o.gone = true; if (G.decoy === o) G.decoy = null; giftRing(o.cx, y, D.r, '#ffb347', 120); giftRing(o.cx, y, D.r * 0.6, '#fff6e0'); giftFx('bloom', o.cx, y, 22, { r: D.r * 0.8, hot: 1 }); Sfx.play('boom', o.cx); G.shake = Math.max(G.shake, 7);
    for (let i = 0; i < 20; i++) { const a = rnd(0, 6.28), v = rnd(1, 4.4); Particles.list.push({ x: o.cx, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, life: rnd(16, 32), max: 32, color: pick(['#e8d6ae', '#fff6e0', '#ffb347']), grav: 0.14, size: pick([2, 3]), glow: true }); }
    cry('decoy', o.cx, o.y - 12); for (const e of strikable(o.cx, y, D.r)) giftBlow(p, e, { dmg: D.dmg, push: 4.4, lift: 3, stun: 40, poise: 2.4, heavy: 1 }, o.cx, y);
  },
  chunk(o, p) { // 铁头: a piece of a brick
    o.vy += 0.2; o.x += o.vx; o.y += o.vy; if (o.t > 60 || (o.t > 4 && inSolid(o.x, o.y))) { o.gone = true; Particles.burst(o.x, o.y, 3, o.color, 1, 12); return; }
    const e = G.enemies.find(q => canStrike(q) && aabb(q, { x: o.x - 4, y: o.y - 4, w: 8, h: 8 })); if (e) { o.gone = true; giftBlow(p, e, { dmg: 1, push: 2.4, lift: 1.4, stun: 26 }, o.x, o.y, Math.sign(o.vx)); }
  },
  // 燎原: the fire runs out along the ground to both sides, up and down a step
  wild(o) {
    const W = WAY_FX.wild; if (o.t % W.every !== 1) return; const n = Math.floor(o.t / W.every); if (n > W.steps) { o.gone = true; return; }
    for (const i of n ? [0, 1] : [0]) {
      if (o.ends[i] == null) continue; const x = o.x + (i ? 1 : -1) * n * 10, g = groundUnder(x, o.ends[i] - 10, 2);
      if (g == null || inSolid(x, g - 4)) { o.ends[i] = null; continue; }
      o.ends[i] = g; layFire(x - 5, g - 11, W.life); Particles.burst(x, g - 4, 3, '#ffb347', 1, 14);
    }
  },
  // 满城灯火: a small lamp where a shadow went out; for a while it shoots at the others
  post(o, p) {
    const Q = GIFT.town; if (o.t > Q.life) { o.gone = true; Particles.burst(o.x, o.y - 18, 6, '#ffd75e', 1.2, 18); return; }
    if (o.t < 20 || o.t % Q.every !== 0) return; const e = nearestEnemy(o.x, o.y - 18, Q.r, true); if (e) { spark(o.x, o.y - 20, e, { gold: true }); Sfx.play('zap', o.x, 0.25); }
  }
});
const addHeatAt = (x, y) => { const tx = Math.floor(x / T), ty = Math.floor(y / T); if (FROZEN[G.level.get(tx, ty)]) addHeat(G.level, tx, ty, 8); };

// ---- their sounds ----
Object.assign(INST, {
  stamp: { len: 0.16, vol: 0.6, make(d) { skinTone(d, 420, 190, 0.012, 1, 0.03); puffTone(d, 0.4, 0.008, 0.1, 0.5); } },                    // a seal pressed on
  burst: { len: 0.5, vol: 1.4, make(d) { skinTone(d, 260, 60, 0.03, 1, 0.1); puffTone(d, 1, 0.05, 0.1, 0.8); ringTone(d, 880, 0.12, 0.06); } }, // four of them going off
  crackle: { len: 0.9, vol: 0.9, make(d) { puffTone(d, 0.9, 0.05, 0.05, 0.6); for (let i = 0; i < 26; i++) { const s = d.subarray(Math.floor((0.05 + 0.75 * Math.random()) * MUSIC_RATE)); puffTone(s, 0.5 * Math.random() + 0.15, 0.004, 0.4, 0.98); } } }, // a firework opening
  gale: { len: 1.3, vol: 0.8, make(d) { airTone(d, 1, 0.3, 0.35, 0.03, 0.22); airTone(d.subarray(Math.floor(0.25 * MUSIC_RATE)), 0.6, 0.2, 0.3, 0.05, 0.4); } },
  rumble: { len: 0.9, vol: 1.6, make(d) { skinTone(d, 95, 34, 0.12, 1, 0.3); puffTone(d, 0.9, 0.2, 0.01, 0.12); } }
});

// ---- how they look: what stays in the air a moment (drawFx), what flies (drawThrown), and what the wick wears (drawWeaponAura) ----
const SPARKLE = [['#ffd75e', '#ff8a4a', '#fff6d8'], ['#7fe3d0', '#9fd0ff', '#ffffff'], ['#ff8fb0', '#ffd1e0', '#ffffff'], ['#b6a2ff', '#7fc4ff', '#ffffff'], ['#d9ff8a', '#ffd75e', '#ffffff']]; // the colours of 烟花
const GIFT_LIGHT = { echo: [34, 0], moon: [46, 0], icicle: [16, 0, 0.6], whirl: [50, 22], pillar: [92, 40, 0.95], rocket: [36, 0], coin: [22, 0], decoy: [48, -7], chunk: [6, 0, 0.3], post: [62, 20, 0.85], wild: [14, 6, 0.5] }; // radius, how far above it, how bright (collectLights)
const GIFT_FX = {
  // eight petals of fire opening round a white heart
  bloom(f, x, y, k, F) {
    const r = f.r * swingEase(Math.min(1, k * 1.5)), C = f.hot ? EMBER : ['#ff8a4a', '#ffd75e', '#fff6d8'];
    for (let i = 0; i < 10; i++) { const a = f.seed + i * 0.628, L = r * (i % 2 ? 0.62 : 0.86); for (let d = L * k, w; d < L; d += Math.max(1, w * 0.6)) { const u = (d - L * k) / Math.max(1, L * (1 - k)); w = Math.max(1, Math.round(Math.sin(u * Math.PI) * (i % 2 ? 3 : 4.4) * (1 - k * 0.6))); R(x + Math.cos(a) * d - w / 2, y + Math.sin(a) * d - w / 2, w, w, u < 0.35 ? C[2] : u < 0.72 ? C[1] : C[0]); } }
    if (k < 0.3) pixelOval(ctx, x, y, 7 * (1 - k * 2), 7 * (1 - k * 2), '#ffffff');
  },
  // the seal itself, large, pressed on and broken in two
  stamp(f, x, y, k) {
    const open = k < 0.35 ? 0 : (k - 0.35) * 22, r = k < 0.12 ? 9 + k * 40 : 13; ctx.globalAlpha = 1 - Math.max(0, k - 0.5) * 2;
    for (const s of [-1, 1]) for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j) + (hash(j + 40, f.seed * 9 | 0) - 0.5) * 2.4), cut = Math.round(Math.sin(j * 0.9) * 1.6), ox = s * open, oy = open * 0.5; if (w <= 0) continue; const L = s < 0 ? -w : cut, W = s < 0 ? w + cut : w - cut; if (W > 0) { R(x + L + ox, y + j + oy, W, 1, Math.abs(j) > r - 2 ? '#7d1a1a' : j < -r * 0.3 ? '#ff6a4a' : '#d0342c'); } }
    if (!open) { drawFlame(ctx, x, y + 6, 11, 6, 0, ['#7d1a1a', '#8f2020', '#a82a26'], 0); if (k < 0.12) pixelOval(ctx, x, y, r + 2, r + 2, '#ffffff'); }
  },
  // cracks running out along the ground, still glowing
  crack(f, x, y, k) {
    for (const s of [-1, 1]) { let px = x, py = y + 1; const n = Math.round(f.r / 6), go = Math.min(n, Math.ceil(n * k * 4)); for (let i = 0; i < go; i++) { const nx = px + s * 6, ny = y + 1 + Math.round((hash(i, f.seed * 31 + s | 0) - 0.4) * 5); pixelLine(ctx, px, py, nx, ny, k < 0.4 ? '#fff6d8' : '#ffb347', k < 0.3 ? 2 : 1); px = nx; py = ny; } }
    if (k < 0.5) for (let i = -3; i <= 3; i++) { const h = (1 - Math.abs(i) / 4) * 20 * Math.sin(Math.min(1, k * 2.4) * Math.PI); R(x + i * f.r / 5 - 1, y - h, 3, h, '#ffe2a0'); }
  },
  thorns(f, x, y, k) {
    for (let i = 0; i < 16; i++) { const a = f.seed + i * 0.3927, r1 = f.r * swingEase(Math.min(1, k * 1.3)), r0 = Math.max(8, r1 - 22 * (1 - k)); for (let d = r0, w; d < r1; d += Math.max(1, w * 0.6)) { w = Math.max(1, Math.round((r1 - d) / Math.max(1, r1 - r0) * 4)); R(x + Math.cos(a) * d - w / 2, y + Math.sin(a) * d - w / 2, w, w, d > r1 - 5 ? '#fff8e2' : '#f2b8a0'); } }
  },
  gust(f, x, y, k) {
    for (let i = 0; i < 5; i++) { const yy = y - 4 - i * 9 - k * 22, rx = (0.35 + 0.65 * swingEase(k)) * f.r * (0.45 + i * 0.13), from = f.seed + i * 1.7 + k * 7; for (let a = 0; a < 3.6; a += 0.09) { const q = from + a; R(x + Math.cos(q) * rx, yy + Math.sin(q) * rx * 0.24, a > 1.2 && a < 2.6 ? 3 : 2, a > 1.2 && a < 2.6 ? 2 : 1, i % 2 ? '#e8fffa' : '#a8f0e2'); } }
  },
  // a thin line across it, before it is cut
  mark(f, x, y, k) { const n = 22 * Math.sin(Math.min(1, k * 1.4) * Math.PI / 2); for (let d = -n; d < n; d++) R(x + d, y - d * 0.35, 1, 1, '#ffffff'); },
  // rays out of a lamp, over the whole street
  flash(f, x, y, k) {
    const far = 60 + 260 * swingEase(Math.min(1, k * 1.6)); ctx.globalAlpha = 0.85 * (1 - k);
    for (let i = 0; i < 18; i++) { const a = f.seed + i * 0.349, c = Math.cos(a), s = Math.sin(a), r0 = 10 + k * 60 + (i % 3) * 14, r1 = far * (i % 2 ? 0.7 : 1); for (let d = r0; d < r1; d += 2) { const w = d < r0 + (r1 - r0) * 0.4 ? 2 : 1; R(x + c * d, y + s * d, w, w, i % 2 ? '#ffe2a0' : '#fff6d8'); } }
    ctx.globalAlpha = 1 - k; pixelOval(ctx, x, y, 12 * (1 - k) + 3, 12 * (1 - k) + 3, '#ffffff');
  },
  // fire running out from the wick to both edges of the screen; behind its front the road is clear again at once
  blaze(f, x, y, k) {
    const at = k * (VW + 60), w = 13;
    for (let i = 0; i * w < VW; i++) for (const s of i ? [-1, 1] : [1]) {
      const d = i * w, age = (at - d) / 74; if (age <= 0 || age >= 1) continue; const g = groundUnder(f.x + s * d, f.y - 6, 7); if (g == null) continue;
      const tall = (34 + 26 * hash(i, s + 2)) * Math.sin(Math.PI * Math.sqrt(age)), px = x + s * d; if (tall < 2) continue;
      drawFlame(ctx, px, g + 2, tall, 15, s * (3 + 6 * age), ['#c8431f', '#ff9a3d', '#ffe2a0'], i * 1.7 + s); if (i % 2) drawFlame(ctx, px + s * 4, g + 2, tall * 0.6, 9, s * 3, ['#ff7a3d', '#ffd75e', '#ffffff'], i * 2.3);
    }
  },
  // rings of light falling slowly, every one its own colour
  firework(f, x, y, k) {
    const C = SPARKLE[f.hue % SPARKLE.length], e = 1 - Math.pow(1 - Math.min(1, k * 1.25), 3), fall = k * k * 26;
    ctx.globalAlpha = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1;
    [[1, 20, 0], [0.68, 14, 1], [0.36, 9, 2]].forEach(([s, n, c]) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832 + s, r = f.r * s * e, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.96 + fall, tail = (1 - k) * 7 * s + 1; if (k > 0.55 && (i + (G.frame >> 2)) % 3 === 0) continue; for (let d = 0; d < tail; d++) R(px - Math.cos(a) * d, py - Math.sin(a) * d * 0.96 - d * k * 0.8, d < 2 ? 2 : 1, d < 2 ? 2 : 1, d < 2 ? C[2] : C[c]); } });
    if (k < 0.16) pixelOval(ctx, x, y, 9, 9, '#ffffff');
  }
};
// A whirlwind turns the same way over and over: every kind of it is painted once, as a strip of 24 pictures
const whirlStrips = new Map(), WHIRL_STEPS = 24;
function whirlStrip(fire, chase, big) {
  const key = `${fire}|${chase}|${big.toFixed(2)}`; if (whirlStrips.has(key)) return whirlStrips.get(key);
  const n = Math.round(11 * big), rx = i => (3 + i * (chase ? 1.05 : 1.35)) * big, wide = Math.ceil(rx(n) + n * 0.32 + 5) * 2, tall = Math.ceil(Math.max(n * 4.4 + 6, fire ? 50 * big : 0));
  const c = document.createElement('canvas'), q = c.getContext('2d'), C = fire ? ['#a8361f', '#ff8a3d', '#ffe2a0'] : ['#5f8fc8', '#a8d4ff', '#ffffff']; c.width = wide * WHIRL_STEPS; c.height = tall; c.wide = wide;
  for (let s = 0; s < WHIRL_STEPS; s++) {
    const u = s / WHIRL_STEPS * Math.PI * 2, x = (s + 0.5) * wide;
    if (fire) for (let i = 0; i < 4; i++) flameRows(q, x + Math.sin(u + i * 1.6) * (2 + i * 2.4), tall, (20 + i * 9) * big, 8 + i * 4, Math.sin(u + i) * 5, i % 2 ? ['#a8361f', '#ff7a3d', '#ffb347'] : ['#7d1a1a', '#d0582a', '#ff9a3d'], u * 2 + i * 2); // the body of fire inside it
    for (let i = 0; i < n; i++) {
      const yy = tall - 2 - i * 4.4, r = rx(i), sway = Math.sin(u + i * 0.5) * (1 + i * 0.32), from = u * 2 + i * 0.9;
      for (let a = 0; a < 6.28; a += 1 / Math.max(3, r)) { const back = Math.sin(a) < 0, lit = Math.cos(a - from) > 0.55; if (back && !lit && i % 2) continue; q.fillStyle = lit ? C[2] : back ? C[0] : C[1]; q.fillRect(Math.round(x + sway + Math.cos(a) * r), Math.round(yy + Math.sin(a) * r * 0.28), 1, back ? 1 : 2); }
    }
  }
  if (whirlStrips.size > 12) whirlStrips.clear(); whirlStrips.set(key, c); return c;
}
const DECOY_SKIN = { key: 'decoy', of: (ch, col) => WAX_SKIN.of(ch, col) };
const GIFT_ART = {
  echo(o, camX, F) { // the image of the wick, striking again
    const q = o.on, t = o.t - GIFT.echo.after, a = t < 0 ? 0.25 + 0.3 * o.t / GIFT.echo.after : Math.max(0, 0.6 - t / 24); ctx.save(); ctx.translate(Math.round(q.cx - camX), Math.round(q.gdir > 0 ? q.y + q.h : q.y)); ctx.scale(1, q.gdir);
    SPR.draw(ctx, q.w < 10 ? 'wick-small' : 'wick', t > 0 ? q.face * 3 : 0, -2, { flip: q.face < 0, skin: F[1], alpha: a, lean: t > 0 ? 3 : -2 }); ctx.restore();
  },
  moon(o, camX, F) {
    const x = o.x - camX, down = !o.vx, s = Math.sign(o.vx) || Math.sign(o.vy), fade = o.t > GIFT.moon.life - 8 ? (GIFT.moon.life - o.t) / 8 : 1; ctx.globalAlpha = clamp(fade, 0.2, 1);
    for (let j = -12; j <= 12; j++) { const u = 1 - (j / 12.5) ** 2, th = Math.max(1, Math.round(u * 7)), back = Math.round((j * j) / 15); for (let i = 0; i < th; i++) { const d = s * (5 - back - i), c = i < 2 ? '#ffffff' : i < 4 ? F[2] : F[1]; if (down) R(x + j, o.y + d, 1, 1, c); else R(x + d, o.y + j, 1, 1, c); } }
    ctx.globalAlpha = 1;
  },
  icicle(o, camX) { const x = o.x - camX, d = Math.hypot(o.vx, o.vy) || 1, ux = o.vx / d, uy = o.vy / d; pixelLine(ctx, x - ux * 5, o.y - uy * 5, x + ux * 2, o.y + uy * 2, '#7fc4e8', 3); pixelLine(ctx, x - ux * 3, o.y - uy * 3, x + ux * 5, o.y + uy * 5, '#ffffff', 1); },
  whirl(o, camX) {
    const c = whirlStrip(!!o.fire, !!o.chase, o.big), k = Math.min(1, o.t / 10) * (o.t > GIFT.whirl.life * (o.chase ? 1.6 : 1) - 12 ? 0.6 : 1), w = Math.round(c.wide * k), h = Math.round(c.height * k);
    if (h > 1) ctx.drawImage(c, (o.t % WHIRL_STEPS) * c.wide, 0, c.wide, c.height, Math.round(o.x - camX - w / 2), Math.round(o.y) - h, w, h);
  },
  pillar(o, camX) {
    const x = Math.round(o.x - camX), y = o.y, h = Math.round(o.h); if (o.t < 8 || h < 2) return;
    const W = 9; for (let i = -W - 1; i <= W; i++) { const u = i / W, c = i === -W - 1 || i === W ? '#5d3f33' : u < -0.55 ? '#fff8e2' : u < 0.1 ? '#f4dfb8' : u < 0.6 ? '#dcb588' : '#b98a68'; R(x + i, y - h, 1, h, c); }
    for (let r = 0; r < 5; r++) { const i = -7 + r * 3, L = Math.min(h - 2, 6 + Math.round(hash(r, o.x | 0) * 22)); R(x + i, y - h, 3, L, r < 3 ? '#fff8e2' : '#e6c79a'); R(x + i, y - h + L, 3, 1, '#b98a68'); } // wax run down its sides
    pixelOval(ctx, x - 0.5, y - h, W, 3, '#fff8e2'); pixelOval(ctx, x - 0.5, y - h, 5, 1.6, '#f2c98a'); R(x - 1, y - h - 4, 2, 4, '#4a2f2a');
    drawFlame(ctx, x, y - h - 2, 20 + Math.sin(G.frame * 0.7) * 2, 11, 0, flamePalette(flameNow()), o.x);
    for (let i = -14; i <= 14; i += 4) R(x + i, y - 2 - (hash(i, 3) * 4 | 0), 4, 5, i % 8 ? '#6a6194' : '#a99f8a'); // the paving it broke through
  },
  rocket(o, camX) { R(o.x - camX - 1, o.y - 2, 3, 4, '#ffffff'); R(o.x - camX - 1, o.y + 2, 3, 3, '#ffd75e'); },
  coin(o, camX) { const w = Math.max(1, Math.round(Math.abs(Math.cos(o.t * 0.5)) * 6)), x = Math.round(o.x - camX - w / 2), y = Math.round(o.y) - 4; R(x - 1, y - 1, w + 2, 9, '#7a4f1f'); R(x, y, w, 7, '#ffc93d'); R(x, y, Math.max(1, w >> 1), 7, '#fff0a8'); if (w > 4) R(x + 2, y + 2, 2, 3, '#c98a2a'); },
  decoy(o, camX) {
    const x = o.cx - camX, near = o.t > GIFT.decoy.life - 26, k = near && (o.t >> 1) % 3 === 0; ctx.save(); ctx.translate(Math.round(x), Math.round(o.gdir > 0 ? o.y + o.h : o.y)); ctx.scale(1, o.gdir);
    const s = near ? 1 + (o.t - GIFT.decoy.life + 26) / 26 * 0.3 : 1; SPR.draw(ctx, o.small ? 'wick-small' : 'wick', 0, -2, { flip: o.face < 0, skin: k ? FLASH_SKIN : DECOY_SKIN, sx: s, sy: s }); drawFlame(ctx, 0, -14 * s - 1, near ? 9 : 5, 4, 0, k ? ['#ffffff', '#ffffff', '#ffffff'] : EMBER, 2); ctx.restore();
  },
  chunk(o, camX) { const s = (o.t >> 2) % 2; R(o.x - camX - 3, o.y - 2, 6 - s, 4 + s, '#2a2230'); R(o.x - camX - 2, o.y - 1, 4 - s, 2 + s, o.color); },
  post(o, camX, F) {
    const x = Math.round(o.x - camX), y = o.y, up = Math.min(1, o.t / 12), h = Math.round(18 * up), last = o.t > GIFT.town.life - 60 && o.t % 10 < 4; R(x - 1, y - h, 3, h, '#22131f'); R(x, y - h, 1, h, '#7a4f38'); R(x - 3, y - 1, 7, 1, '#4d2c33');
    R(x - 4, y - h - 8, 9, 9, '#22131f'); R(x - 3, y - h - 7, 7, 7, last ? '#6d5a72' : '#ffd873'); if (!last) drawFlame(ctx, x + 0.5, y - h, 6, 4, 0, EMBER, o.x); R(x - 5, y - h - 9, 11, 2, '#22131f'); R(x - 2, y - h - 11, 5, 2, '#22131f');
  }
};
// what a card makes the wick look like: the ring of 烛心如日, the red fire of 怒芯, the light of 先手 on its hand
function drawGiftAura(p, camX) {
  const S = G.run.stats, x = p.cx - camX, y = p.cy, F = flamePalette(flameNow());
  if (S.aura) { const r = S.aura + Math.sin(G.frame * 0.08) * 1.5; ctx.globalAlpha = 0.5; drawHoop(ctx, x, y, r, 1, F[1], 5); ctx.globalAlpha = 0.9; for (let i = 0; i < 12; i++) { const a = i * 0.5236 + G.frame * 0.012; drawFlame(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r + 3, 5 + (i * 7 + (G.frame >> 2)) % 4, 3, 0, F, i); } ctx.globalAlpha = 1; }
  if (p.rageT > 0 && !(p.rageT < 50 && p.rageT % 8 < 3)) { const C = ['#8f1020', '#ff3a2a', '#ffd0a0']; for (let i = 0; i < 5; i++) drawFlame(ctx, x - 9 + i * 4.5, p.y + p.h + 1, 15 + (i % 2) * 7 + Math.sin(G.frame * 0.5 + i) * 3, 6, -p.vx * 2, C, i * 1.9); }
  if (p.drawT > 0) { const k = p.drawT / 42; ctx.globalAlpha = k; drawStar(ctx, x + p.face * 9, y - 1, 0.3, ['#7fe3d0', '#c8fff4', '#ffffff'], false, G.frame * 0.1); ctx.globalAlpha = 1; }
}
// the seals on a shadow (drawAilments)
function drawSeals(e, camX) {
  if (!(e.seals > 0) || !(e.sealT > 0)) return; const n = e.seals, x0 = e.cx - camX - (n * 6 - 1) / 2, y = Math.round(e.y) - 10;
  for (let i = 0; i < n; i++) { const x = Math.round(x0 + i * 6); R(x, y, 5, 5, '#5a1212'); R(x + 1, y, 3, 5, '#d0342c'); R(x, y + 1, 5, 3, '#d0342c'); R(x + 1, y + 1, 1, 1, '#ff9a80'); R(x + 2, y + 2, 1, 1, '#7d1a1a'); }
}
// 连击, under the blessings in the HUD: how many, how long it still holds, and how hot the hand has grown (main.js updateHUD)
let streakShown = 0;
function streakHUD(p) {
  const n = p && p.streak >= 3 && p.streakT > 0 ? p.streak : 0, box = byId('hud-streak'); if (!n && !streakShown) return;
  if (n !== streakShown) {
    const t = streakTier(n), up = n > streakShown, [num, , , more] = box.children; streakShown = n; box.hidden = !n; if (!n) return;
    box.style.setProperty('--c', STREAK.colors[t]); num.textContent = n; more.textContent = t ? `伤害 ×${STREAK.might[t]}` : '';
    if (up && num.animate && !Demo.calm()) num.animate([{ transform: 'scale(1.5)', color: '#ffffff' }, { transform: 'none' }], 160);
  }
  box.children[2].style.setProperty('--k', clamp(p.streakT / p.streakMax, 0, 1).toFixed(3)); box.style.opacity = Math.min(1, p.streakT / 24).toFixed(2);
}
// the same on a card's little stage (stage.js), where there is only the picture
function drawStreak(q, p, x, y) {
  if (!(p.streak >= 3) || !(p.streakT > 0)) return; const t = streakTier(p.streak), c = STREAK.colors[t];
  q.save(); q.textAlign = 'right'; q.lineWidth = 4; q.strokeStyle = '#0d0b1a'; q.font = FONT(16 + t * 2 + Math.max(0, p.streakPop) * 0.6); q.strokeText(p.streak, x, y); q.fillStyle = p.streakPop > 5 ? '#ffffff' : c; q.fillText(p.streak, x, y);
  q.fillStyle = '#0d0b1a'; q.fillRect(x - 33, y + 4, 34, 4); q.fillStyle = c; const w = Math.round(32 * clamp(p.streakT / p.streakMax, 0, 1)); q.fillRect(x - w, y + 5, w, 2); q.restore();
}
