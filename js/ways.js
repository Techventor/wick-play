'use strict';
// ---- 芯法: the seven ways to burn ----
// Every blessing belongs to one way (a few to two). Two cards of a way wake its first gift, four its second; the gifts change
// how the wick plays, not just its numbers. A 合璧 card joins two ways the wick holds two cards of each (perks.js, duosReady).
// The count is R.ways, worked out from R.perks whenever a card is taken (countWays).
const WAYS = {
  flame: { name: '飞焰', color: '#ff8a4a', line: '出手就是火：烧着，炸开，传下去。',
    two: { name: '余焰', desc: '每第 4 次出手，多甩出一枚穿透的大火球，不耗火。' },
    four: { name: '燎原', desc: '你打灭的影，倒下的地方会烧起一片往两边蔓延的火。' } },
  stomp: { name: '踏影', color: '#c4a8ff', line: '从影的头顶上一路踩过去。',
    two: { name: '借势', desc: '落地后 0.7 秒内再踩到影，连踩不会断。' },
    four: { name: '踏浪', desc: '连踩到第 3 下起，每一脚都踩出一圈火浪，伤到附近的影。' } },
  dash: { name: '疾影', color: '#7fe3d0', line: '快到影追不上。',
    two: { name: '余势', desc: '冲刺之后 1.2 秒跑得更快，光也更亮。' },
    four: { name: '影止', desc: '冲刺擦过影或飞来的东西时，周围的一切慢下来一秒多。' } },
  air: { name: '乘风', color: '#9fd0ff', line: '能不落地，就不落地。',
    two: { name: '踏空', desc: '在空中起跳时，脚下炸开一团火花，伤到下面的影。' },
    four: { name: '风刃', desc: '在空中起跳时，左右各甩出一道能穿透的风刃。' } },
  shell: { name: '蜡壳', color: '#f2b8a0', line: '烧得久，比烧得猛要紧。',
    two: { name: '厚蜡', desc: '每层开始时多 1 层护盾。' },
    four: { name: '迸蜡', desc: '护盾碎掉时炸开，伤到身边的影；之后多一会儿无敌。' } },
  tears: { name: '烛泪', color: '#ffd75e', line: '捡得越多，越能打。',
    two: { name: '泪暖', desc: '每捡 10 滴烛泪，回 4 点火。' },
    four: { name: '金火', desc: '每捡 5 滴烛泪，就有一枚金火星飞向最近的影。' } },
  glow: { name: '萤火', color: '#d9ff8a', line: '光先把影照虚，你再收尾。',
    two: { name: '引萤', desc: '踩影变成的萤火会跟上你，各射两枚火花再飞走。' },
    four: { name: '灯塔', desc: '亮着的路灯会向附近的影射火花；所有火花伤害 +1。' } }
};
const WAY_AT = [2, 4]; // cards for the first and the second gift
const WAY_FX = {
  bigShot: 4, wild: { steps: 5, every: 5, life: 120 }, // 余焰: every fourth stroke; 燎原: how far the fire spreads to each side (10 px a step), how fast, how long it burns
  grace: 42, wave: { from: 3, r: 80, dmg: 2 }, // 借势: frames on the ground a chain of stomps survives; 踏浪
  rush: 72, rushSpeed: 1.25, slow: 72, slowWait: 240, // 余势; 影止: how long the world runs at half speed, and how long until it can again
  kick: { r: 44, dmg: 1 }, blade: { v: 4.8, life: 34 }, // 踏空, 风刃
  shellInv: 45,                                // 迸蜡: more frames of safety
  warm: { every: 10, heal: 4 }, gold: { every: 5, dmg: 2 }, // 泪暖, 金火: tears picked up
  guests: 4, guestShots: 2, guestEvery: 45, lampEvery: 75, lampR: 160 // 引萤, 灯塔
};
function countWays(R) {
  const n = {}; for (const k in WAYS) n[k] = 0;
  for (const id in R.perks) for (const k of (PERK_BY_ID[id] || { w: [] }).w) n[k] += R.perks[id];
  return n;
}
const wayLv = (R, k) => { const n = (R && R.ways && R.ways[k]) || 0; return n >= WAY_AT[1] ? 2 : n >= WAY_AT[0] ? 1 : 0; };
const sparkDmg = () => 1 + (wayLv(G.run, 'glow') === 2 ? 1 : 0); // what a homing spark does (灯塔: one more)

// ---- what they do ----
function spark(x, y, target, o = {}) { // a small homing light
  G.shots.push(Object.assign({ x: x - 2, y: y - 2, w: 4, h: 4, vx: rnd(-1.6, 1.6), vy: rnd(-2.2, -0.8), life: 110, homing: true, target, hit: new Set(), dmg: sparkDmg() }, o));
}
// 照虚: a shadow is where the light is not, so light wears it thin, but it does not open it: that takes a hand. What a spark
// would have put out is left standing, dazed, with the light shining through it, and the next blow on it always tells
// (weapons.js weaponHit; a stomp or a fireball will do as well). If nobody comes, it gathers itself again.
const THIN = { t: 200, back: 0.4, told: 4 };
function wearThin(e) {
  if (e.thinT > 0) return;
  e.hp = Math.min(e.hp, 0.1); e.thinT = THIN.t; e.stunT = Math.max(e.stunT, THIN.t); e.kx = e.ky = e.vx = 0; e.flash = 6;
  if (e.type === 'bat' && e.state === 'hang') e.state = 'fly'; if (e.type === 'pouncer' && e.state === 'feed') e.state = 'seek';
  Sfx.play('ignite', e.cx, 0.35); Particles.burst(e.cx, e.y + e.h / 2, 10, WAYS.glow.color, 1.4, 24);
  callOut('thin', e.cx, e.y - 8, '照虚', WAYS.glow.color, THIN.told);
}
// A keeper is too big to be worn thin. Of a spark he feels a part; the rest stays on him as points of light, until the wick's
// own blow (its weapon, its feet, a fireball) sets them all off at once. The pale end of his bar is what that blow will add.
const LIT = { part: 0.4, most: 0.1, own: ['weapon', 'stomp', 'fire'] }; // most: of all his health
function litBlow(e, dmg, src) {
  if (src === 'spark') { e.lit = Math.min(e.maxHp * LIT.most, (e.lit || 0) + dmg * (1 - LIT.part)); return dmg * LIT.part; }
  if (!(e.lit > 0) || !LIT.own.includes(src)) return dmg;
  const n = e.lit, k = n / (e.maxHp * LIT.most), y = e.y + e.h / 2; e.lit = 0;
  Particles.burst(e.cx, y, 8 + Math.round(k * 20), WAYS.glow.color, 1.6 + k * 1.6, 28); ring(e.cx, y, 14 + k * 22, WAYS.glow.color); Sfx.play('ignite', e.cx, 0.3 + k * 0.4);
  if (k > 0.6) callOut('thin', e.cx, e.y - 8, '照虚', WAYS.glow.color, THIN.told);
  return dmg + n;
}
// the wick put a shadow out: the ground it falls on catches fire, and the fire runs out to both sides (燎原)
function wildfire(x, y) {
  if (wayLv(G.run, 'flame') < 2) return;
  const g = groundUnder(x, y, 8); if (g == null) return;
  giftThrow({ kind: 'wild', x, y: g, ends: [g, g] }); Sfx.play('ignite', x, 0.5);
}
// a stomp landed on e: the third in a chain sends out a wave (踏浪), and the 合璧 that start from a stomp
function stompGifts(p, e, cx, cy) {
  const S = G.run.stats, R = G.run, W = WAY_FX.wave;
  countHit(p); // a stomp counts towards 连击 like any blow
  if (S.blink) { p.dashCd = 0; p.dashN = S.dashes; } // 瞬踏
  const wave = (r, dmg, c) => { ring(cx, cy, r, c); for (const o of G.enemies) if (o !== e && targetable(o) && Math.hypot(o.cx - cx, o.y + o.h / 2 - cy) < r) damageEnemy(o, dmg, 'quake'); };
  if (wayLv(R, 'stomp') === 2 && p.combo >= W.from) { wave(W.r, W.dmg, '#ffb347'); ring(cx, cy, W.r * 0.6, '#ff6a3d'); G.shake = Math.max(G.shake, 4); }
  const h = fallTiers(p);
  if (S.skyfall && h) { wave(34 + h * 16, 1 + h, '#cfe6ff'); G.shake = Math.max(G.shake, 3 + h * 2); Particles.burst(cx, cy, 8 + h * 5, '#cfe6ff', 2 + h * 0.5, 24); }
  if (S.meteor) for (const d of [-1, 1]) fireBall(cx + d * 6, cy - 2, d, 0, { life: 46 });
}
// 天降: how far it fell before it struck, in steps of 40 px, four at most
const fallTiers = p => clamp(Math.floor((p.y - p.apex) * (p.gdir || 1) / 40), 0, 4);
// a chain of stomps is over (the wick has been on the ground too long)
function comboOver(p) {
  const n = p.combo; p.combo = 0;
  if (n >= 2 && G.run.stats.swarm) for (let i = 0; i < Math.min(8, n); i++) spark(p.cx + rnd(-8, 8), p.y - 4, nearestEnemy(p.cx, p.cy, 220, true));
}
// a jump off nothing: 踏空 bursts under the feet, 风刃 fly out to both sides
function airGifts(p) {
  const lv = wayLv(G.run, 'air'), K = WAY_FX.kick, y = p.y + (p.gdir > 0 ? p.h : 0); if (!lv) return;
  ring(p.cx, y + 8 * p.gdir, K.r * 0.7, WAYS.air.color); Particles.burst(p.cx, y, 10, WAYS.air.color, 1.8, 18);
  for (const e of G.enemies) if (targetable(e) && Math.abs(e.cx - p.cx) < K.r && (e.y + e.h / 2 - y) * p.gdir > -8 && Math.abs(e.y + e.h / 2 - y) < K.r) damageEnemy(e, K.dmg, 'blade');
  if (lv === 2) for (const d of [-1, 1]) G.shots.push({ x: p.cx - 4 + d * 6, y: p.cy - 5, w: 8, h: 10, vx: d * WAY_FX.blade.v, vy: 0, life: WAY_FX.blade.life, wind: true, dmg: 1, hit: new Set() });
}
// 影止: a dash brushed past something that would have hurt
function brush(p) {
  if (wayLv(G.run, 'dash') < 2 || G.slowT > 0 || G.frame < G.slowNext) return;
  G.slowT = WAY_FX.slow; G.slowNext = G.frame + WAY_FX.slowWait;
  Sfx.play('stop', p.cx, 0.6); ring(p.cx, p.cy, 60, WAYS.dash.color); floatText(p.cx, p.y - 8, WAYS.dash.four.name, WAYS.dash.color);
}
// the wick dashed into something flying at it: 以身为烛 breaks it
function dashInto(p, h) {
  brush(p);
  const R = G.run; if (!R.stats.dashGuard || !SOFT_SHOTS.includes(h.kind)) return;
  h.life = 0; Particles.burst(h.x + h.w / 2, h.y + h.h / 2, 8, WAYS.shell.color, 1.8, 18); Sfx.play('clink', h.x);
  if ((R.guardN = (R.guardN || 0) + 1) % 3 === 0 && R.shield < 3) growShield(p);
}
function growShield(p) { G.run.shield++; Sfx.play('shield'); floatText(p.cx, p.y - 6, '护盾', '#7fe3d0'); }
// 彗尾: five fireballs fanned out behind the dash
function cometTail(p) { for (let i = -2; i <= 2; i++) fireBall(p.cx - p.face * 6, p.cy - 4, -p.face, i * 1.1, { life: 40 }); }
// a tear picked up: 泪暖 and 金火
function tearGifts(p) {
  const R = G.run, lv = wayLv(R, 'tears'), W = WAY_FX; if (!lv) return;
  if ((R.tearN = (R.tearN || 0) + 1) % W.warm.every === 0 && R.flame_hp < R.flame_max) { R.flame_hp = Math.min(R.flame_max, R.flame_hp + W.warm.heal); floatText(p.cx, p.y - 8, '+' + W.warm.heal, '#f3dca0'); }
  if (lv === 2 && R.tearN % W.gold.every === 0) { const e = nearestEnemy(p.cx, p.cy, 260, true); if (e) { spark(p.cx, p.y - 4, e, { gold: true, dmg: W.gold.dmg }); Sfx.play('zap', p.cx, 0.35); } }
}
// 坠星: a star falls on the nearest other shadow
function starfall(e) {
  const t = G.enemies.filter(o => o !== e && targetable(o)).sort((a, b) => Math.hypot(a.cx - e.cx, a.y - e.y) - Math.hypot(b.cx - e.cx, b.y - e.y))[0];
  if (t && Math.abs(t.cx - e.cx) < 240) G.shots.push({ x: t.cx - 6, y: t.y - 140, w: 12, h: 14, vx: 0, vy: 6, life: 60, star: true, ghost: true, prey: t, low: t.y + t.h, dmg: 2, hit: new Set() }); // (it bursts where it strikes: starLands)
}
// the fireflies that follow (引萤) and the lamps that shoot (灯塔)
function guestLight(f, p, i) {
  const a = f.t * 0.05 + i * 1.6; f.life = 200;
  f.x += (p.cx + Math.cos(a) * 20 - f.x) * 0.12; f.y += (p.y - 8 + Math.sin(a) * 9 - f.y) * 0.12;
  if (f.t % WAY_FX.guestEvery !== 0) return;
  const e = nearestEnemy(f.x, f.y, 170, true); if (!e) return;
  spark(f.x, f.y, e); if (--f.guest === 0) f.life = 120;
}
function lampSparks(l, i) {
  if (!l.lit || wayLv(G.run, 'glow') < 2 || (G.frame + i * 25) % WAY_FX.lampEvery !== 0 || l.x < G.camX - 40 || l.x > G.camX + VW + 40) return;
  const e = nearestEnemy(l.x + 4, l.y + 4, WAY_FX.lampR, true); if (e) spark(l.x + 4, l.y + 2, e);
}

// ---- how they are shown: on cards, on the roads, in the HUD and the pause menu ----
const wayChip = (k, text) => `<span class="way" style="--w:${WAYS[k].color}">${text || WAYS[k].name}</span>`;
const wayCount = (R, k) => `<span class="way-count" style="--w:${WAYS[k].color}"><span class="way">${WAYS[k].name}</span>${wayPips(R.ways[k] || 0, true)}</span>`; // on a card: the way, and how far along it the wick is
const wayPips = (n, next) => { let s = ''; for (let i = 0; i < WAY_AT[1]; i++) s += `<i class="${i < n ? 'on' : next && i === n ? 'next' : ''}"></i>`; return `<span class="way-pips">${s}</span>`; }; // next: the one this card would add
// what a card would do for the ways it counts for: the gift it completes, a 合璧 it opens, or how far the next gift still is
function wayNotes(R, p) {
  const out = [];
  if (!R || p.relic) return out;
  for (const k of p.w) {
    const n = (R.ways[k] || 0) + 1, W = WAYS[k], g = n === WAY_AT[0] ? W.two : n === WAY_AT[1] ? W.four : null;
    if (g) out.push({ hot: true, html: `凑成 ${wayChip(k, g.name)} ${g.desc}` });
    else if (n < WAY_AT[1]) out.push({ html: `再拿 ${(n < WAY_AT[0] ? WAY_AT[0] : WAY_AT[1]) - n} 张${W.name}，得「${(n < WAY_AT[0] ? W.two : W.four).name}」` });
  }
  if (!p.duo) {
    const then = Object.assign({}, R.ways); for (const k of p.w) then[k] = (then[k] || 0) + 1;
    const now = duosReady(R), d = duosReady(R, then).find(q => !now.includes(q));
    if (d) out.unshift({ hot: true, html: `引出合璧「${d.name}」` });
  }
  return out;
}
// every way the wick has a card of, with its pips and the gifts it has woken
function waysHTML(R, full) {
  const own = Object.keys(WAYS).filter(k => R.ways[k] > 0).sort((a, b) => R.ways[b] - R.ways[a]);
  return own.map(k => {
    const lv = wayLv(R, k), W = WAYS[k], gifts = [W.two, W.four].slice(0, lv);
    return `<span class="way-row${lv ? ' awake' : ''}" style="--w:${W.color}" title="${[W.two, W.four].map((g, i) => `${WAY_AT[i]} 张「${g.name}」：${g.desc}`).join('\n')}">` +
      `<b>${W.name}</b>${wayPips(R.ways[k])}${gifts.length ? `<em>${gifts.map(g => g.name).join(' · ')}</em>` : ''}` +
      (full && gifts.length ? `<small>${gifts.map(g => g.desc).join(' ')}</small>` : '') + '</span>';
  }).join('');
}
// a card was just taken: say which gift or 合璧 it woke
function wayNews(before, R) {
  for (const k in WAYS) {
    const a = before[k] || 0, b = R.ways[k] || 0, W = WAYS[k];
    WAY_AT.forEach((n, i) => { if (a < n && b >= n) { const g = i ? W.four : W.two; toast(`芯法 · ${W.name}「${g.name}」：${g.desc}`, true); } });
  }
}
