'use strict';
// ---- 淡影, 浓影, 深影, 夜影: four tiers of shadow ----
// Every shadow sees the wick now and comes for it (crouches, leaps, stands winded: Enemy.stalk). What a higher tier has over a
// lower one: more health, moves of its own (ARTS: a 浓影 one, a 深影 two, a 夜影 three), and above all it is harder to stagger, each
// tier in its own way (GRIT). Every move is shown before it comes, in what the shadow does and in the colour of its eyes, and
// after every attack it stands winded. How often each tier turns up depends on the mode (TIER_MIX; MODES in state.js).
// size: how much bigger it is drawn (and is). hp: times a 淡影's health. tears: what it leaves, [from, to]; flame: how often a
// 火种 as well. every: frames between two of its moves. haste, mass: how fast it walks, how little a blow moves it. cut: how much of a
// cut that ends a shadow at once (烛剪, 断芯) still works on it.
const TIERS = [null,
  { name: '淡影', size: 1, hp: 1, haste: 1, mass: 1, cut: 1, ward: 1, tears: [1, 2], flame: 0, every: 0 },
  { name: '浓影', size: 1.15, hp: 2, haste: 1.1, mass: 1.25, cut: 0.8, ward: 0.85, tears: [5, 5], flame: 0.25, every: 130 },
  { name: '深影', size: 1.35, hp: 3, haste: 1.15, mass: 1.6, cut: 0.5, ward: 0.65, tears: [8, 8], flame: 0.5, every: 95 },
  { name: '夜影', size: 1, hp: 1, haste: 1, mass: 3, cut: 0, ward: 0.5, tears: [16, 16], flame: 1, every: 60 } // (its size and health are its own: EDEF.dusk)
];
// ward (above): how much of what burns, circles and flies by itself gets through to it, until its 架势 is broken: the cards wear a
// 淡影 down alone, but a deeper one wants the wick's own hand
const BY_ITSELF = ['burn', 'orbit', 'spark', 'star', 'zap', 'thorns'];
const warded = (e, src) => (e.tier > 1 && !(e.brokenT > 0) && BY_ITSELF.includes(src) ? TIERS[e.tier].ward : 1);
// How a blow staggers it. A 淡影 reels from every blow. A 浓影 reels from `light` blows in a row; then it plants its feet, and for
// `armour` frames only a heavy or a telling blow moves it (`calm` frames without a blow and the count starts again). A 深影 shrugs off
// light blows altogether; a 夜影 shrugs off heavy ones too, except while it stands winded. But every blow wears down the 架势 of
// these two, as it does a keeper's: at `poise` it breaks (破势), and they lie open for `broken` frames; each time takes `grow` more.
// stun: how much of a blow's stagger gets through; winded: how much faster 架势 goes while it stands winded; steady: frames after one
// telling blow has moved it before another can (a heavy one always can). What is thrown from afar never tells enough to move them.
const GRIT = [null,
  { light: Infinity, stun: 1 },
  { light: 3, stun: 0.85, armour: 75, calm: 90, steady: 60 },
  { light: 0, stun: 0.75, poise: 6, grow: 2, broken: 100, winded: 1.5, steady: 110 },
  { light: 0, stun: 0.5, poise: 14, grow: 4, broken: 130, winded: 2, steady: 60 }
];
// what else wears down 架势 (a weapon's blow brings its own: weapons.js), by the source of the damage
const GRIND = { fire: 0.5, mirror: 2, spark: 0.15, blast: 1.6, crash: 1, wind: 0.5, star: 0.8, bump: 1, quake: 0.8, thorns: 0.6, blade: 1, zap: 0.4 };
// and each kind has a footing of its own: light ones are knocked about more easily, the heavy ones less
// A light blow from more than `far` px away moves any of them only a little, and it comes running at whoever threw it: for `t` frames, `haste` times as fast
const GOAD = { far: 64, move: 0.4, t: 100, haste: 1.6 };
const spurred = e => (raging(e) ? RAGE.haste : 1) * (e.goadT > 0 && !e.act ? GOAD.haste : 1);
function goad(e) { if (e.boss || e.fixed || !e.spd || Demo.on) return; e.goadT = GOAD.t; if (!e.roused && NOTICE.kinds.includes(e.type)) { e.roused = true; e.noticeT = 34; } }
const GRIT_KIND = { moth: 1, bat: 1, bomber: 1, caster: 1, spiker: -1, shield: -1 }; // blows more or fewer before a 浓影 plants its feet; × 1.5 off a 深影's 架势
// which shadows notice the wick by themselves, and from how far: across, and up or down (a flying one looks further down)
const NOTICE = { kinds: ['blob', 'hopper', 'spiker', 'moth', 'bomber', 'shield'], far: 150, more: 20, high: 44, fly: 100, forget: 420 };

// ---- how often each tier turns up ----
// two: 浓影, three: 深影; each [at the first floor, more every floor, at most]. from: the floor they begin at. 影势 adds to the
// first (state.js UMBRA) and half as much to the second; the way of the elites adds `road`.
const TIER_MIX = {
  easy: { two: [0.1, 0.02, 0.3], three: null, from: 2, road: [0.35, 0] },
  hard: { two: [0.24, 0.02, 0.42], three: [0.04, 0.018, 0.24], from: 1, road: [0.3, 0.2] }
};
const mixNow = () => TIER_MIX[(G.run && G.run.mode) || 'easy'] || TIER_MIX.easy;
function tierRoll(diff, kind) {
  const M = mixNow(), up = Math.min(UMBRA.eliteCap, UMBRA.elite * umbraOf(G.run)), at = (q, i) => (q && diff >= M.from ? Math.min(q[2], q[0] + q[1] * (diff - 1)) : 0) + (kind === 'elite' ? M.road[i] : 0);
  const three = M.three ? at(M.three, 1) + up / 2 : 0, two = at(M.two, 0) + up, r = Math.random();
  return r < three ? 3 : r < three + two ? 2 : 1;
}
// a 夜影 keeps one stretch of the road: in 困难, at the end of the first chapter and on the second and third floors after it
const duskOn = (ch, floor, kind) => (G.run && G.run.mode) === 'hard' && kind !== 'tide' && kind !== 'treasure' && floor >= (ch === 1 ? FLOORS : 2);

// ---- the moves ----
// go: an attack, begun when the wick is between `from` and `to` px away and no more than `high` px above or below. wind: frames it
// shows what is coming; pant: frames it stands winded afterwards. eyes: the colour its eyes flare up in. The others (dodge, shell, rage,
// split) are not begun but happen. Most of them answer a wick that stands far off and throws things.
const ARTS = {
  charge: { name: '突进', eyes: '#ff5a3c', wind: 36, pant: 58, from: 58, to: 215, high: 18, run: 46, v: 3.1 },
  spit: { name: '吐影', eyes: '#c79bff', wind: 32, pant: 34, from: 72, to: 240, high: 90, v: 1.9 },
  dive: { name: '俯冲', eyes: '#ff5a3c', wind: 28, pant: 46, from: 34, to: 180, high: 130, run: 34, v: 3.4 },
  slam: { name: '震地', eyes: '#ffc24a', wind: 30, pant: 56, from: 30, to: 120, high: 60, up: 6.4 },
  sink: { name: '潜行', eyes: '#6fd0ff', wind: 26, pant: 60, from: 64, to: 260, high: 22, glide: 2.5, mark: 36, up: 5.2 },
  call: { name: '唤群', eyes: '#f4ffc8', wind: 46, pant: 48, from: 0, to: 260, high: 90, once: true },
  dodge: { name: '躲闪' }, shell: { name: '硬壳' }, rage: { name: '狂怒' }, split: { name: '分裂' }
};
const RAGE = { at: 0.4, haste: 1.35, wind: 0.72 };
const DODGE = [0, 0, 135, 90, 0]; // frames between two, by tier
// what each kind can learn: attacks, and the rest. (蜡炮 and 蜡鳗 stay where they are; from 浓影 on 蜡炮 fires faster.)
const LEARN = {
  blob: [['charge', 'spit', 'sink'], ['dodge', 'shell', 'rage', 'split']],
  hopper: [['slam', 'spit'], ['dodge', 'rage', 'split']],
  spiker: [['charge', 'spit'], ['shell', 'rage']],
  moth: [['dive', 'spit'], ['dodge', 'rage']],
  bat: [['dive'], ['dodge', 'rage']],
  bomber: [['charge'], ['dodge']],
  shield: [['charge'], ['rage']],
  caster: [[], ['dodge', 'rage']]
};
// a 浓影 learns one thing of either sort; a 深影 an attack and something else, now and then the call as well; a 夜影 three attacks,
// one that reaches the wick wherever it stands (charge or sink) always among them
function artsFor(type, tier) {
  if (type === 'dusk') { const a = [pick(['charge', 'sink'])], rest = ['charge', 'sink', 'slam', 'spit', 'call'].filter(k => !a.includes(k)); while (a.length < 3) a.push(rest.splice(ri(0, rest.length - 1), 1)[0]); return a; }
  const K = LEARN[type]; if (!K || tier < 2) return [];
  if (tier === 2) return [pick([...K[0], ...K[1]])];
  const a = [K[0].length ? pick(K[0]) : null, K[1].length ? pick(K[1]) : null].filter(Boolean);
  if (['blob', 'shield'].includes(type) && Math.random() < 0.3) a[1] = 'call';
  return a;
}
const hasArt = (e, k) => !!e.arts && e.arts.includes(k);
const raging = e => hasArt(e, 'rage') && e.hp < e.maxHp * RAGE.at;
// 硬壳: a plate held up towards the wick while it is coming from afar. It turns away whatever is thrown at it from the front; close by,
// or while the shadow attacks, stands winded or reels, it is down
const shellUp = e => hasArt(e, 'shell') && !e.act && !(e.stunT > 0) && !(e.frozenT > 0) && !(e.thinT > 0) && e.shellT > 6;
// a wave along the ground goes no further than the ground does (only 震地's: `near`)
const waveEnds = (L, h) => { const tx = Math.floor((h.x + h.w / 2) / T), row = Math.floor((h.y + h.h + 2) / T); return L.solid(tx, Math.floor((h.y + h.h / 2) / T)) || !(L.solid(tx, row) || isOneWay(L.get(tx, row))); };
const striking = e => !e.dead && (e.act === 'tell' || e.act === 'leap' || e.act === 'wind' || e.act === 'go');
const mayStrike = all => { let n = 0; for (const e of all) if (striking(e)) n++; return n < modeOf(G.run).atOnce; }; // never more at once than can be told apart
// something to land on, `ahead` px in front of it, no more than two rows up or down
function footing(L, e, ahead) {
  const tx = Math.floor((e.x + e.w / 2 + ahead) / T), row = Math.floor((e.y + e.h + 2) / T);
  for (let r = row - 1; r <= row + 2; r++) if ((L.solid(tx, r) || isOneWay(L.get(tx, r))) && L.get(tx, r - 1) !== 5) return true;
  return false;
}
const edgeAhead = (L, e, dir) => { const tx = Math.floor((dir > 0 ? e.x + e.w + 2 : e.x - 2) / T), row = Math.floor((e.y + e.h + 2) / T); return !(L.solid(tx, row) || isOneWay(L.get(tx, row))) || L.get(tx, row - 1) === 5; };

// e.elite is what the older parts of the game ask: is it more than a 淡影
Object.defineProperty(Enemy.prototype, 'elite', { get() { return this.tier > 1; }, set(v) { if (!v) Object.assign(this, { tier: 1, arts: null }); else if (this.tier < 2) this.tier = 2; } });
// what a tier gives a shadow (called by the Enemy constructor before its health is worked out)
function giveTier(e, tier) {
  e.tier = tier; const Q = TIERS[tier]; e.hp *= Q.hp; e.arts = artsFor(e.type, tier); e.artI = 0; e.artCd = ri(20, 60);
  if (Q.size > 1) { const w = Math.round(e.w * Q.size), h = Math.round(e.h * Q.size); e.x -= (w - e.w) / 2; e.y -= h - e.h; e.w = w; e.h = h; }
}

Object.assign(Enemy.prototype, {
  tier: 1, arts: null, art: null, act: null, acted: null, actT: 0, artI: 0, artN: 0, artCd: 0, hitN: 0, hitT: 0, armT: 0, steadyT: 0, goadT: 0, shellT: 0, dodgeCd: 0, noticeT: 0, ghostT: 0, marked: false, calledOut: false,
  // it sees the wick, and forgets it again when the wick is long gone
  notice(p) {
    if (this.noticeT > 0) this.noticeT--;
    if (this.t % 8 || !this.spd || Demo.on) return; // (on a card's little stage they stay where they are put)
    const dx = Math.abs(p.cx - this.cx), dy = Math.abs(p.y + p.h - this.y - this.h);
    if (this.roused) { if (dx > NOTICE.forget && !this.act) this.roused = false; return; }
    if (dx < NOTICE.far + NOTICE.more * (this.tier - 1) && dy < (this.fly ? NOTICE.fly : NOTICE.high) && !G.unlit && !(G.hush > 0)) { this.roused = true; this.noticeT = 34; this.artCd = Math.max(this.artCd, 30); }
  },
  // what the blows it has taken leave behind, frame by frame
  gritTick() {
    if (this.hitT > 0 && --this.hitT === 0) this.hitN = 0;
    if (this.armT > 0) this.armT--; if (this.steadyT > 0) this.steadyT--; if (this.goadT > 0) this.goadT--; if (this.ghostT > 0) this.ghostT--; if (this.brokenT > 0) this.brokenT--;
    if (this.poiseT > 0) this.poiseT--; else if (this.poise > 0 && this.t % 15 === 0) this.poise = Math.max(0, this.poise - 0.4);
  },
  // what is heard and said as it crouches, leaps, or begins a move
  actCue(p) {
    if (this.act === this.acted) return; this.acted = this.act; const R = G.run;
    if (this.act === 'tell') { Particles.burst(this.cx + this.dir * 3, this.y + 3, 5, '#ffb347', 1.1, 16); if (!R.leapTold && !Demo.on) { R.leapTold = true; whisper(fmt(STORY.heaps.leap), { follow: p, kind: 'umbra', life: 200 }); } }
    else if (this.act === 'wind') Particles.burst(this.cx + this.dir * 3, this.y + 3, 8, ARTS[this.art].eyes, 1.4, 18);
    else if (this.act === 'leap') Sfx.play('dash', this.cx, 0.35);
  },
  // what it throws (the practice bot's copies of the shadows throw theirs into the bot's own picture of the world)
  emit(h) { G.hazards.push(h); },
  // One frame of its own moves; true: the move had the shadow's body this frame. The practice bot (tools/balance.js) runs the very
  // same functions on its copies of the shadows (sim: true): nothing here may touch the world unless !this.sim.
  artStep(L, p, sp, g, all) {
    if (this.artCd > 0) this.artCd--; if (this.dodgeCd > 0) this.dodgeCd--;
    if (this.art && !this.act) { this.art = null; this.hidden = this.marked = false; this.artCd = Math.max(this.artCd, 40); } // a blow broke it off
    if (hasArt(this, 'shell')) { this.shellT = this.act || Math.abs(p.cx - this.cx) < 54 ? 0 : Math.min(20, this.shellT + 1); if (shellUp(this)) this.dir = p.cx < this.cx ? -1 : 1; }
    if (this.act === 'hop') { this.vy += this.fly ? 0 : g; moveX(this, L); if (this.fly) this.y = Math.max(4, this.y + this.vy); else moveY(this, L); if (--this.actT <= 0 && (this.fly || this.onGround)) this.act = null; return true; }
    if (this.art) { this.artTick(L, p, sp, g); return true; }
    if (this.act || !(this.fly || this.onGround)) return false;
    if (!this.sim && this.dodgeCd <= 0 && hasArt(this, 'dodge') && this.dodge(L)) return true;
    if (this.artCd > 0 || !this.arts.length || !mayStrike(all)) return false;
    const dx = p.cx - this.cx, far = Math.abs(dx), dy = Math.abs(p.y + p.h - this.y - this.h), n = this.arts.length;
    for (let i = 0; i < n; i++) {
      const j = (this.artI + i) % n, k = this.arts[j], A = ARTS[k]; if (!A.wind || far < A.from || far > A.to || dy > A.high) continue;
      if (k === 'call' && (this.calledOut || all.length > 26)) continue;
      if ((k === 'charge' || k === 'sink') && edgeAhead(L, this, Math.sign(dx) || 1)) continue;
      if (k === 'slam' && !footing(L, this, clamp(dx, -92, 92))) continue;
      this.artI = (j + 1) % n; this.dir = dx < 0 ? -1 : 1; this.art = k; this.act = 'wind'; this.artN = 0; this.actT = Math.round(A.wind * (raging(this) ? RAGE.wind : 1));
      if (!this.sim) { Sfx.play(this.tier > 3 ? 'threat' : 'mark', this.cx, this.tier > 3 ? 0.7 : 0.5); if (k === 'call') this.calledOut = true; }
      return true;
    }
    return false;
  },
  artTick(L, p, sp, g) {
    const k = this.art, A = ARTS[k], real = !this.sim, foot = this.y + this.h; this.actT--;
    const stand = () => { this.vx = 0; if (this.fly) this.vy = 0; else { this.vy += g; moveY(this, L); } };
    const pantNow = (n = 1) => { this.act = 'pant'; this.actT = Math.round(A.pant * n); this.hidden = false; this.vx = 0; };
    if (this.act === 'pant') {
      if (this.fly) { this.x += this.vx *= 0.9; this.y = Math.max(4, this.y - 0.35); this.vy = 0; } else { this.vx *= 0.8; this.vy += g; moveX(this, L); moveY(this, L); }
      if (this.actT <= 0) { this.act = null; this.art = null; this.artCd = Math.round(TIERS[this.tier].every * (raging(this) ? 0.6 : 1)); }
      return;
    }
    if (this.act === 'wind') { // what is coming, shown first
      stand(); if (k !== 'charge' || this.actT > 12) this.dir = p.cx < this.cx ? -1 : 1; // (a charge has made up its mind a moment before it runs)
      if (real && k === 'charge' && this.t % 4 === 0) Particles.list.push({ x: this.cx - this.dir * this.w * 0.4, y: foot - 2, vx: -this.dir * rnd(0.6, 1.8), vy: -rnd(0.2, 1), life: 18, max: 18, color: '#a99f8a', grav: 0.04, size: 2 });
      if (this.fly && k === 'dive') { this.x -= this.dir * 0.35; this.y -= 0.2; }
      if (this.actT > 0) return;
      this.act = 'go'; this.artN = 0;
      if (k === 'charge') { this.actT = A.run; if (real) Sfx.play('dash', this.cx, 0.6); }
      else if (k === 'slam') { this.vy = -A.up; this.vx = clamp((p.cx - this.cx) / (2 * A.up / g), -2.3, 2.3); this.onGround = false; this.actT = 90; if (real) Sfx.play('jump', this.cx, 0.6); }
      else if (k === 'dive') { const dx = p.cx - this.cx, dy = p.cy - this.y - this.h / 2, d = Math.hypot(dx, dy) || 1; this.vx = dx / d * A.v; this.vy = dy / d * A.v; this.dir = Math.sign(dx) || 1; this.actT = A.run; if (real) Sfx.play('dash', this.cx, 0.5); }
      else if (k === 'sink') { this.hidden = true; this.actT = 110; if (real) { Sfx.play('melt', this.cx, 0.6); Particles.burst(this.cx, foot - 4, 14, '#2a2140', 1.6, 24); } }
      else if (k === 'spit') this.actT = this.tier > 2 ? 26 : 2;
      else if (k === 'call') { this.actT = 2; if (real) this.callOthers(L, p); }
      return;
    }
    // ---- the move itself ----
    this.artN++;
    if (k === 'charge') {
      const edge = this.onGround && edgeAhead(L, this, this.dir);
      this.vx = edge ? 0 : this.dir * A.v * (raging(this) ? 1.15 : 1); this.vy += g; moveX(this, L); const wall = this.hitWall; moveY(this, L);
      if (real && G.frame % 3 === 0) Particles.list.push({ x: this.cx - this.dir * 6, y: foot - 1, vx: -this.dir * 0.6, vy: -rnd(0.2, 0.8), life: 14, max: 14, color: '#8f86a8', grav: 0.03, size: 1 });
      if (wall) { pantNow(1.5); if (real) { G.shake = Math.max(G.shake, 4); wSound('thwack', 0.7); starFx(this.cx + this.dir * this.w / 2, this.y + this.h / 2, false); } } // straight into a wall: that one costs it
      else if (edge || this.actT <= 0) pantNow();
    } else if (k === 'dive') {
      this.x += this.vx; this.y = clamp(this.y + this.vy, 4, (L.vertical ? L.h * T : GY * T) - this.h - 2);
      if (L.solid(Math.floor(this.cx / T), Math.floor((this.y + this.h / 2) / T)) || this.actT <= 0) { this.vx *= 0.3; const v = this.vx; pantNow(); this.vx = v; }
    } else if (k === 'slam') {
      this.vy += g; moveX(this, L); moveY(this, L);
      if (this.onGround) {
        pantNow(); for (const s of [-1, 1]) this.emit({ kind: 'wave', x: this.cx - 5 + s * 8, y: this.y + this.h - 12, w: 10, h: 12, vx: s * 2, vy: 0, life: this.tier > 3 ? 62 : 40, near: true });
        if (real) { G.shake = Math.max(G.shake, 5); Sfx.play('boom', this.cx, 0.6); Particles.burst(this.cx, this.y + this.h, 14, '#8f86a8', 2.2, 20); }
      } else if (this.actT <= 0) pantNow();
    } else if (k === 'spit') {
      stand(); this.dir = p.cx < this.cx ? -1 : 1;
      if (this.artN % 13 === 1) {
        const x = this.cx + this.dir * this.w / 2, y = this.y + this.h * 0.4, dx = p.cx - x, dy = p.cy - y, a = Math.atan2(dy, dx);
        for (const off of this.tier > 3 ? [-0.32, 0, 0.32] : [0]) this.emit({ kind: 'ink', x: x - 4, y: y - 4, w: 8, h: 8, vx: Math.cos(a + off) * A.v, vy: Math.sin(a + off) * A.v, life: 170 });
        if (real) { Sfx.play('fire', x, 0.5); Particles.burst(x, y, 6, '#6b4fa0', 1.4, 14); }
      }
      if (this.actT <= 0) pantNow();
    } else if (k === 'sink') { // a dark patch runs along the ground until it is under the wick, waits, and it bursts out of it
      if (this.hidden) {
        const dx = p.cx - this.cx, d = Math.sign(dx) || 1;
        if (!this.marked) {
          if (Math.abs(dx) > 5 && this.actT > 0 && !edgeAhead(L, this, d) && !L.solid(Math.floor((this.cx + d * (this.w / 2 + 2)) / T), Math.floor((foot - 4) / T))) this.x += d * Math.min(A.glide, Math.abs(dx)); else { this.marked = true; this.actT = A.mark; }
        } else if (this.actT <= 0) {
          this.marked = false; this.hidden = false; this.vy = -A.up; this.onGround = false; this.actT = 80;
          if (real) { Sfx.play('stomp', this.cx); G.shake = Math.max(G.shake, 4); Particles.burst(this.cx, foot, 20, '#4b3a78', 2.8, 28); }
        }
        if (real && G.frame % (this.marked ? 2 : 5) === 0) Particles.list.push({ x: this.cx + rnd(-8, 8), y: foot - 1, vx: 0, vy: -rnd(0.3, this.marked ? 1.4 : 0.7), life: 18, max: 18, color: this.marked ? '#6fd0ff' : '#4b3a78', grav: 0, size: this.marked ? 2 : 1 });
        return;
      }
      this.vx = 0; this.vy += g; moveY(this, L); if (this.onGround || this.actT <= 0) pantNow();
    } else { stand(); if (this.actT <= 0) pantNow(); }
  },
  // 唤群: two 淡影 climb out of the ground beside it; they leave next to nothing
  callOthers(L, p) {
    const foot = this.y + this.h; Sfx.play('threat', this.cx); ring(this.cx, this.y + this.h / 2, 60, '#8e84b8');
    for (const s of [-1, 1]) {
      const e = new Enemy('blob', this.cx + s * 26 - 6, foot, runDiff(), { bit: true }); if (!footing(L, e, 0) || L.solid(Math.floor(e.cx / T), Math.floor((foot - 6) / T))) continue;
      Object.assign(e, { roused: true, dir: p.cx < e.cx ? -1 : 1, stunT: 26, vy: -2.6, onGround: false }); G.enemies.push(e); Particles.burst(e.cx, foot - 4, 12, '#4b3a78', 2, 24);
    }
  },
  // 躲闪: something thrown is on its way to it, and it is out of the way before it lands
  dodge(L) {
    const mid = this.y + this.h / 2, coming = s => !s.homing && Math.sign(s.vx) === Math.sign(this.cx - s.x) && Math.abs(s.x - this.cx) < 58 && Math.abs(s.y - mid) < 18;
    if (!G.shots.some(coming) && !G.thrown.some(o => (o.kind === 'comet' || o.kind === 'disc' || o.kind === 'lantern') && coming(o))) return false;
    this.dodgeCd = DODGE[this.tier]; if (this.type === 'caster') { this.tp = true; this.dodgeCd *= 1.6; return false; } // (it is somewhere else)
    this.act = 'hop'; const to = Math.sign(G.player.cx - this.cx) || 1;
    if (this.fly) { this.actT = 11; this.vx = to * 0.8; this.vy = mid > G.player.cy ? 2.6 : -2.6; } else { this.actT = 4; this.vy = -4.3; this.vx = footing(L, this, to * 44) ? to * 1.5 : 0; this.onGround = false; }
    Sfx.play('glide', this.cx, 0.5); this.ghostT = 14; return true;
  }
});

// ---- being struck ----
// is this blow heavy or telling enough to move a shadow of its tier?
function strongBlow(e, M, crit, caught, far) {
  if (M.heavy) return true; if (!crit || e.tier < 2) return crit;
  if (far || (caught && e.tier > 2) || e.steadyT > 0) return false; // (a 深影 struck as it crouches is hurt, and does not stop)
  e.steadyT = GRIT[e.tier].steady; return true;
}
// a big thing thrown at a 硬壳: it is down for a while
function crackShell(e) { e.shellT = -100; Sfx.play('shatter', e.cx, 0.6); Particles.burst(e.cx + e.dir * e.w / 2, e.y + e.h / 2, 12, '#d8c49a', 2.2, 22); }
// how much of a blow's stagger gets through (asked by Enemy.knock): 0, it stands. heavy: a heavy or a telling blow
function gritKnock(e, heavy) {
  const Q = GRIT[e.tier]; if (e.tier < 2 || e.bit) return 1;
  if (e.brokenT > 0) return 0.6;
  if (e.tier === 2) {
    if (heavy) { e.hitN = 0; e.armT = 0; return 1; }
    if (e.armT > 0) return 0;
    e.hitT = Q.calm;
    if (++e.hitN > Q.light + (GRIT_KIND[e.type] || 0)) { e.hitN = 0; e.armT = Q.armour; e.artCd = Math.min(e.artCd, 6); ring(e.cx, e.y + e.h / 2, 18, '#ffe08a'); Sfx.play('clink', e.cx); tierTold('armour'); return 0; }
    return Q.stun;
  }
  if (heavy && (e.tier < 4 || e.act === 'pant')) return Q.stun;
  if (e.tier === 3) tierTold('deep'); return 0;
}
// the first time a tier shows what it is, one line about it
function tierTold(key) { const R = G.run, t = R.tierTold || (R.tierTold = {}); if (t[key] || Demo.on || !G.player) return; t[key] = true; whisper(fmt(STORY.tiers[key]), { follow: G.player, kind: 'umbra', life: 240 }); }
// 架势: worn down by every blow; when it breaks, whatever it was doing is over and it lies open
const gritMax = e => (GRIT[e.tier].poise || 99) * (e.tier === 3 ? 1 - 0.25 * Math.sign(GRIT_KIND[e.type] || 0) : 1) + (e.broken || 0) * GRIT[e.tier].grow;
function grind(e, n) {
  if (!(e.tier > 2) || e.dead || e.brokenT > 0 || e.harmless) return;
  e.poise += n * (e.act === 'pant' ? GRIT[e.tier].winded : 1); e.poiseT = 150; if (e.poise < gritMax(e)) return;
  const Q = GRIT[e.tier]; Object.assign(e, { poise: 0, broken: (e.broken || 0) + 1, brokenT: Q.broken, stunT: Q.broken, act: null, art: null, hidden: false, marked: false, vx: 0, kx: 0, ky: 0 });
  G.freeze = Math.max(G.freeze, 8); G.shake = Math.max(G.shake, 7); Sfx.play('shatter', e.cx); wSound('tell', 0.8); ring(e.cx, e.y + e.h / 2, 34, '#ffd75e'); ring(e.cx, e.y + e.h / 2, 18, '#ffffff');
  Particles.burst(e.cx, e.y + e.h / 2, 22, '#ffd75e', 2.8, 28); callOut('break', e.cx, e.y - 10, '破势', '#ffd75e', 40);
  vigorUp(G.player, VIGOR.gain.broke);
}
// what else can hold a shadow still for n frames (a bell, ice): the higher tiers shake it off sooner, and a 夜影 only loses footing
function daze(e, n) { if (e.tier > 3) { grind(e, 3); return false; } e.stunT = Math.max(e.stunT, Math.round(n * (e.tier === 3 ? 0.5 : 1))); return true; }
// a stomp no longer puts out the higher tiers at once: two for a 浓影, about three for a 深影; it always counts as a heavy blow
const STOMP_AT = [0, 1, 0.55, 0.36, 0.1], STOMP_GRIND = 2.6;
function tierStomp(e, might) { // might: 2, and more with the cards that make a stomp heavier
  if (e.inv > 0) return; e.inv = 26; damageEnemy(e, e.maxHp * STOMP_AT[e.tier] * (1 + (might - 2) * 0.2), 'stomp'); if (e.dead || e.fuse > 0) return;
  e.flash = 10; e.squish = 8; Sfx.play('stomp', e.cx); grind(e, STOMP_GRIND); if (!(e.brokenT > 0)) e.knock(0, 0, 34, true);
}
// 分裂: put out by anything but a clean blow (a stomp, a heavy or a telling one), it falls apart into two small ones
function splitApart(e, src) {
  if (!hasArt(e, 'split') || src === 'stomp' || e.clean || e.severed) return;
  for (const s of [-1, 1]) { const q = new Enemy(e.type, e.cx + s * 8 - 6, e.y + e.h, runDiff(), { bit: true }); Object.assign(q, { roused: true, stunT: 24, kx: s * 2.4, vy: -3, onGround: false }); G.enemies.push(q); }
  Particles.burst(e.cx, e.y + e.h / 2, 12, '#4b3a78', 2, 22);
}
// what it leaves behind: tears, and how likely a 火种
const tierTears = e => { const [a, b] = TIERS[e.tier].tears; return e.bit ? ri(0, 1) : ri(a, b); };

// ---- 夜影 ----
// It sleeps standing, somewhere on the road where there is room; the wick comes near, and it wakes. Nothing bars the way past it.
const DUSK = { wake: 130, high: 60, rise: 52, room: 13, lose: 520 };
Object.assign(Enemy.prototype, {
  duskAI(L, p, sp, g) {
    const dx = p.cx - this.cx, near = Math.abs(dx) < DUSK.wake && Math.abs(p.y + p.h - this.y - this.h) < DUSK.high;
    if (this.state === 'sleep') { this.vx = 0; this.vy += g; moveY(this, L); if (near || this.woken) { this.woken = false; this.next('rise'); Sfx.play('threat', this.cx); G.shake = Math.max(G.shake, 3); } return; }
    if (this.state === 'rise') {
      this.vx = 0; this.vy += g; moveY(this, L); this.dir = dx < 0 ? -1 : 1;
      if (G.frame % 3 === 0) Particles.list.push({ x: this.cx + rnd(-12, 12), y: this.y + this.h, vx: 0, vy: -rnd(0.5, 1.6), life: 26, max: 26, color: '#4b3a78', grav: 0, size: 2 });
      if (this.st === 20) callOut('dusk', this.cx, this.y - 12, TIERS[4].name, '#ff8f9c', 60);
      if (this.st >= DUSK.rise) { this.next('hunt'); this.arm(p); this.roused = true; this.artCd = 24; tierTold('dusk'); }
      return;
    }
    if (Math.abs(dx) > DUSK.lose && !this.act) { this.next('sleep'); this.harmless = true; return; } // the wick has gone on
    if (!this.artStep(L, p, sp, g, G.enemies)) this.stalk(L, p, sp, g, G.enemies);
  }
});
// it is out: what it had swallowed comes back, and the next blessing is a rare one (main.js offerMin)
function duskGone(e, x, y) {
  G.eliteReward = true; G.freeze = Math.max(G.freeze, 12); G.shake = Math.max(G.shake, 9); Sfx.play('purify', x); Music.strum(); ring(x, y, 80, '#ff8f9c'); ring(x, y, 46, '#fff6d8'); giftFx('ring', x, y, 28, { r: 96, color: '#ffd75e', light: 170 });
  Particles.burst(x, y, 40, '#ffe08a', 3.2, 44); Particles.burst(x, y, 24, '#4b3a78', 2.4, 36); tierTold('dusk_gone');
}
// where it stands: a clear, flat stretch in the second half of the road (in a tower, a landing), away from what else has its place there
function placeDusk(L, ch, floor, kind) {
  if (!duskOn(ch, floor, kind) || L.boss) return;
  if (L.vertical) { // a landing nobody else has, the lowest first; never the last, where the candle is
    const rows = []; for (let y = TOWER_SKY; y < L.h - 4; y++) { let n = 0; for (let x = 1; x < TOWER_W - 1; x++) if (L.get(x, y) === 6) n++; if (n > TOWER_W - 6) rows.push(y); }
    const busy = y => L.spawns.some(s => s.type === 'heap' && Math.abs(s.ty - y) < 3) || (L.toy && Math.abs(L.toy.y / T - y) < 3) || (L.stand && Math.abs(L.stand.y / T - y) < 3 && Math.abs(L.stand.x / T - (TOWER_W >> 1)) < 4), y = rows.reverse().find(r => !busy(r) && r > rows[rows.length - 1]) || null;
    if (y != null) { L.spawns = L.spawns.filter(s => Math.abs(s.ty - y + 1) > 2 || Math.abs(s.tx - (TOWER_W >> 1)) > 5); enemyAt(L, 'dusk', TOWER_W >> 1, y - 1); } return;
  }
  const taken = x => L.spawns.some(s => ['heap', 'kshade', 'waxsoul', 'warden'].includes(s.type) && Math.abs(s.tx - x) < 14) || (L.secret && x * T > L.secret.from - 80 && x * T < L.secret.x + L.secret.w + 80) || (L.toy && Math.abs(L.toy.x / T - x) < 16) || (L.stand && Math.abs(L.stand.x / T - x) < 6)
    || (L.stars || []).some(s => x * T > s.x - 60 && x * T < s.x + s.w + 60) || L.flips.some(f => x * T > f.x0 - 40 && x * T < f.x1 + 40);
  const clear = x => { for (let i = -(DUSK.room >> 1); i <= DUSK.room >> 1; i++) if (!L.solid(x + i, GY) || [1, 2, 3].some(k => L.get(x + i, GY - k))) return false; return true; };
  const at = []; for (let x = Math.floor(L.w * 0.42); x < L.w - 26; x++) if (clear(x) && !taken(x)) at.push(x);
  if (!at.length) return;
  const x = pick(at); L.spawns = L.spawns.filter(s => Math.abs(s.tx - x) > 5 || s.ty < GY - 4); enemyAt(L, 'dusk', x, GY - 1);
}
