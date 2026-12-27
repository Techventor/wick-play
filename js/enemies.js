'use strict';
// ---- shadows and the keepers of the fire ----
// shade: a shadow. Stomped from above it turns back into a firefly.
// 扑灯影: how fast it flies at the light (× its speed), how long it gnaws before the light goes out, how high over the
// light it hangs while it does, how far it hunts the wick afterwards, and how far out of view it already sets off
const POUNCE = { seek: 1.6, feed: 100, over: 16, range: 170, wake: 120 };
// 蜡魂: wakes when the wick comes within `wake` px of its 蜡泊, rises (frames), asks (frames, harmless), then haunts the wick
// `over` px above its head and lets a drop of wax fall every `drop` frames when it is over it. Beaten down, or stomped twice, it goes.
const WAXSOUL = { wake: 140, rise: 45, ask: 150, drop: 110, over: 44, stomps: 2 };
// 吞火: a swallowed keeper's shadow. It waits, asks (harmless), then fights with one old move of his, keeping `keep` px from
// the wick, the move every `every` frames after a `warn`. Three stomps (KSHADE.inv frames apart) or enough blows disperse it.
const KSHADE = {
  lamplighter: { w: 14, h: 38, hp: 8, fly: false, spd: 0.55, move: 'lantern', every: 150, keep: 80, color: '#ffd75e' },
  rain_weaver: { w: 18, h: 26, hp: 8, fly: true, spd: 0.8, move: 'needles', every: 140, keep: 60, color: '#9fc6d8' },
  mirror_smith: { w: 14, h: 28, hp: 8, fly: true, spd: 0.8, move: 'shards', every: 160, keep: 70, color: '#e8f7ff' },
  stomps: 3, inv: 30, wake: 150, ask: 150, warn: 36
};
// 守火: a 守密影 keeps each 青焰密室 (level.js keepWorld). It sleeps curled up at the back of the room, by the shrines, until
// the wick comes within `wake` px; rises (`rise` frames, harmless), then fights inside the room and never leaves it: it
// walks at the wick, and every `every` frames, with the wick level with it, crouches for `tell` frames and lunges, then
// stands winded for `pant` frames (the time to stomp it). A stomp that does not finish it throws it back, staggering and
// harmless for `reelT` frames (`reel` px a frame, slowing), and it catches its breath for `recover` frames before it walks
// again (the wick has come down from the bounce by then). Three stomps (`inv` frames apart) or its hp in fire; beaten,
// it lets the shrines burn (combat.js wardenGone).
const WARDEN = { wake: 100, rise: 40, every: 120, tell: 34, lunge: 2.8, lungeT: 24, pant: 48, reel: 2.4, reelT: 18, recover: 20, stomps: 3, inv: 30 };
// a shadow that was harmless (asking, rising, reeling) and turns harmful with the wick inside its body shoves it out first,
// with no blow, towards the side with more room (never into a wall or the back of a 青焰密室), and stays harmless until
// they are apart or SHOVE frames have passed (Enemy.arm)
const SHOVE = 20;
// A keeper gives way a third at a time, in three turns. No blow takes more than what is left of the third (combat.js); when it is
// gone he falters: what he had thrown burns away, the fire in his hands falls to the ground (one 火种, `tears` tears), and for
// `time` frames he only gathers himself, reeling `back`, out of reach and harming nobody. By then 赫尔 has lit his lamps again,
// 雨幕织者 has woven her curtain and 无瑕镜灵 has closed; and he comes on faster than before (paceOf). 黑日 flares up instead.
const TURNS = { parts: 3, time: 64, tears: 5, back: 3 };
const turnMark = e => e.maxHp * (TURNS.parts - 1 - e.turns) / TURNS.parts; // where the third he is in ends
const paceOf = (e, top) => 1 + (top - 1) * Math.min(1, (e.turns || 0) / (TURNS.parts - 1)); // up to `top` times as fast, in his last third
// 困难 keepers rest less (MODES.boss.rest, state.js). A pause between two moves simply shrinks; a window the wick hits him in
// (open) never goes under three quarters
const keeperRest = (frames, open) => frames * (open ? Math.max(0.75, modeOf(G.run).boss.rest) : modeOf(G.run).boss.rest);
const breath = e => keeperRest(e.turns === TURNS.parts - 1 && e.moveI % 2 ? 0.3 : 1); // in his last third every other pause is a short one: two moves run together
const bowed = e => e.brokenT > 0 || (e.state === 'falter' && e.st < 38); // (how he is drawn)
// which shadows can eat a 蜡泊 (a melted wax figure) and grow sated, and which can learn 赫尔's craft (walk to a lamp)
const EATERS = ['blob', 'hopper', 'spiker', 'moth', 'bat', 'bomber', 'shield'], WALKERS = ['blob', 'spiker', 'bomber'];
// a 蜡鳗 waits this long between two rises, a 蜡炮 and a 施法影 between two shots, by tier
const EEL_WAIT = [120, 85, 60], TURRET_WAIT = [110, 85, 65], CASTER_WAIT = [150, 115, 90];
const eelAt = e => { const w = EEL_WAIT[e.tier - 1]; return Math.max(0, (e.t + e.phase) % (w + 50) - w + 120); }; // the ground boils from 90 on, it is up from 120 to 170
const EDEF = {
  blob: { w: 12, h: 10, hp: 1.6, spd: 0.45, stomp: true, edge: true, shade: true },
  hopper: { w: 12, h: 12, hp: 1.6, spd: 0.7, stomp: true, shade: true },
  spiker: { w: 14, h: 12, hp: 2.4, spd: 0.4, stomp: false, edge: true, shade: true },
  moth: { w: 12, h: 10, hp: 1.2, spd: 0.6, stomp: true, fly: true, shade: true },
  turret: { w: 14, h: 14, hp: 2.4, spd: 0, stomp: true },
  bomber: { w: 12, h: 10, hp: 1.2, spd: 0.4, stomp: true, edge: true },
  shield: { w: 12, h: 14, hp: 2.6, spd: 0.3, stomp: true, edge: true },
  bat: { w: 12, h: 10, hp: 1.2, spd: 0.8, stomp: true, fly: true, shade: true },
  eel: { w: 10, h: 20, hp: 2.4, spd: 0, stomp: false },
  jelly: { w: 14, h: 12, hp: 99, spd: 0, stomp: true, friendly: true, fly: true },
  caster: { w: 12, h: 16, hp: 3.2, spd: 0, stomp: true },
  pouncer: { w: 14, h: 10, hp: 1, spd: 0.85, stomp: true, fly: true, shade: true }, // 扑灯影 (分火): goes for the companions' lights
  // 吞火 (state.js DEVOUR_WORLD): fixed means no elites and no extra hp from 影势 (every shadow is thicker the further on it stands: state.js floorThick)
  waxsoul: { w: 12, h: 18, hp: 3, spd: 0.55, stomp: true, fly: true, fixed: true }, // 蜡魂: a townsperson the wick melted
  kshade: { w: 14, h: 38, hp: 8, spd: 0.6, stomp: true, fixed: true },             // a swallowed keeper's shadow (KSHADE)
  heap: { w: 34, h: 18, hp: 1, spd: 0, stomp: true, fixed: true, noElite: true }, // 影堆: a handful of shadows asleep in a heap (heaps.js)
  dusk: { w: 18, h: 26, hp: 18, spd: 0.55, stomp: true, shade: true, fixed: true, noElite: true }, // 夜影, the fourth tier (tiers.js)
  // 守火: guards a 青焰密室 (WARDEN); thicker with floors and 影势, but never an elite
  warden: { w: 16, h: 18, hp: 6, spd: 0.5, stomp: true, shade: true, noElite: true },
  hel: { w: 16, h: 40, hp: 42, spd: 0.55, stomp: true, boss: true },
  myra: { w: 22, h: 28, hp: 18, spd: 1, stomp: true, fly: true, boss: true }, // the size and the rest come from her form (MYRA_FORMS)
  wynn: { w: 14, h: 28, hp: 16, spd: 1, stomp: true, fly: true, boss: true }, // likewise from his form (WYNN_FORMS); 焦黑噬影 walks and falls by itself
  night: { w: 30, h: 30, hp: 18, spd: 1, stomp: true, fly: true, boss: true }, // 原初长夜: its shape and the rest come from its form (NIGHT_FORMS)
  // move library kept for the bosses of later chapters
  queen: { w: 28, h: 22, hp: 20, spd: 1.1, stomp: true, fly: true, boss: true },
  king: { w: 30, h: 28, hp: 22, spd: 0.8, stomp: true, boss: true },
  snuffer: { w: 20, h: 30, hp: 24, spd: 0.9, stomp: true, fly: true, boss: true },
  abyss: { w: 40, h: 34, hp: 40, spd: 0.6, stomp: true, boss: true }
};

class Enemy {
  constructor(type, x, footY, diff, extra = {}) {
    const D = EDEF[type]; Object.assign(this, D);
    Object.assign(this, { type, x, y: footY - D.h, vx: 0, vy: 0, dir: -1, t: ri(0, 60), flash: 0, dead: false, burnCd: 0, inv: 0,
      stunT: 0, kx: 0, ky: 0, flung: 0, frozenT: 0, cold: 0, poise: 0, poiseT: 0, broken: 0, brokenT: 0, // what the wick's weapons do to it (weapons.js)
      slowT: 0, burnN: 0, burnT: 0, orbCd: 0, fuse: 0, st: 0, state: 'idle', phase: extra.phase || 0, hidden: false, guard: type === 'hel' });
    if (type === 'bat') { this.y = footY - T; this.state = 'hang'; }
    if (type === 'eel') { this.groundY = footY; this.y = footY; this.hidden = true; }
    if (type === 'jelly') this.y = footY - T - 8;
    if (type === 'pouncer') { this.heal = extra.heal; this.state = 'seek'; }
    if (type === 'heap') { this.kinds = extra.kinds || ['blob', 'blob', 'hopper']; this.tiers = extra.tiers || []; this.lead = extra.lead; this.state = 'sleep'; this.w = Math.ceil(this.kinds.length * 0.6) * 10 + 4; this.x += (D.w - this.w) / 2; }
    if (type === 'waxsoul') Object.assign(this, { statue: extra.statue, state: 'sleep', hidden: true, harmless: true, stompsLeft: WAXSOUL.stomps });
    if (type === 'kshade') {
      this.form = KSHADE[extra.form] ? extra.form : 'lamplighter';
      const F = KSHADE[this.form];
      Object.assign(this, { w: F.w, h: F.h, hp: F.hp, spd: F.spd, fly: F.fly, y: footY - F.h - (F.fly ? 40 : 0), state: 'wait', harmless: true, stompsLeft: KSHADE.stomps, cd: 0 });
      this.baseY = this.y;
    }
    if (type === 'warden') Object.assign(this, { state: 'sleep', harmless: true, stompsLeft: WARDEN.stomps, dir: 1 });
    if (type === 'dusk') Object.assign(this, { state: 'sleep', harmless: true });
    if (extra.veiled) this.veiled = true;      // 隐影 (守火): only shows inside the wick's light (draw-actors.js)
    if (extra.craft) this.craft = extra.craft; // a craft learned from a swallowed keeper (state.js KEEPER_CRAFT)
    if (extra.image) this.image = true;        // a reflection split off a shadow that learned 维恩's craft: one hit
    this.baseY = this.y;
    if (D.boss) { this.state = 'intro'; this.info = bossInfo(type); }
    if (type === 'myra') {
      const F = MYRA_FORMS[extra.form] ? MYRA_FORMS[extra.form] : MYRA_FORMS.mist;
      this.form = MYRA_FORMS[extra.form] ? extra.form : 'mist';
      Object.assign(this, { w: F.w, h: F.h, hp: F.hp, y: footY - F.h, moveI: 0, hist: [], guard: this.form === 'veil' });
    }
    if (type === 'wynn') {
      this.form = WYNN_FORMS[extra.form] ? extra.form : 'glimmer';
      const F = WYNN_FORMS[this.form], R = G.run;
      Object.assign(this, { w: F.w, h: F.h, hp: F.hp, y: footY - F.h, moveI: 0, hist: [], guard: true, lampT: 0,
        moves: wynnMoves(this.form, R), copied: this.form === 'char' && R ? R.relics.filter(id => WYNN_COPIES[id]) : [],
        mirrorDash: this.form === 'char' && !!R && R.relics.includes('mirror_shard') });
    }
    if (type === 'night') {
      this.form = NIGHT_FORMS[extra.form] ? extra.form : 'starless';
      const F = NIGHT_FORMS[this.form];
      Object.assign(this, { w: F.w, h: F.h, hp: F.hp, y: footY - F.h, moveI: 0, hist: [], guard: true, phaseN: 0, moves: nightMoves(this.form, G.run, 0) });
    }
    if (!D.boss && !D.friendly && !extra.image) this.hp = Math.round(this.hp * floorThick(diff) * modeOf(G.run).thick * 10) / 10; // thicker every floor, and in 困难 (state.js)
    const tier = type === 'dusk' ? 4 : extra.tier || 1; if (tier > 1) giveTier(this, tier); // 浓影, 深影, 夜影 (tiers.js)
    if (extra.bit) { this.bit = true; this.hp *= 0.5; } // a scrap of a bigger one (分裂, 唤群)
    if (!D.boss && !D.friendly && !D.fixed) this.hp += umbraHp(G.run); // and with 影势
    if (D.boss) this.turns = 0; // how many thirds he has lost (TURNS)
    if (D.boss) this.hp = Math.round(this.hp * modeOf(G.run).boss.hp); // 困难: thicker keepers (MODES, state.js)
    this.maxHp = this.hp;
  }
  get cx() { return this.x + this.w / 2; }
  update(L, p) {
    const R = G.run;
    let sp = this.spd * R.stats.enemySpeed * R.enemySpeedMult * (1 + Math.min(0.4, (runDiff() - 1) * 0.025)) * TIERS[this.tier].haste * spurred(this);
    const far = this.type === 'pouncer' ? POUNCE.wake : 0; // a 扑灯影 sets off a little before it comes into view
    if (!this.boss && (this.x > G.camX + VW + 48 + far || this.x + this.w < G.camX - 160 || this.y > G.camY + VH + 90 || this.y + this.h < G.camY - 110 - far)) return;
    this.t++; this.st++;
    if (this.shove > 0) this.shoveOut(p);
    if (this.flash > 0) this.flash--; if (this.burnCd > 0) this.burnCd--; if (this.orbCd > 0) this.orbCd--; if (this.inv > 0) this.inv--;
    if (this.slowT > 0) { this.slowT--; sp *= 0.4; }
    if (this.sated) sp *= DEVOUR_WORLD.sated.speed;
    if (!this.sated && !this.image && EATERS.includes(this.type) && G.frame % 3 === 0) this.eatWax(L);
    if (this.burnN > 0 && --this.burnT <= 0) {
      this.burnN--; this.burnT = 40; Particles.burst(this.cx, this.y + 2, 4, '#ff6a3d', 1, 14);
      damageEnemy(this, 1, 'burn'); if (this.dead) return;
    }
    if (this.fuse > 0) { this.fuse--; this.vy += GRAV; this.vx *= 0.97; if (this.vx) moveX(this, L); moveY(this, L); if (this.fuse === 0) explode(this); return; }
    if (this.frozenT > 0) this.frozenT--;
    if (this.sealT > 0 && --this.sealT === 0) this.seals = 0; // 火漆 falls off
    if (this.thinT > 0 && --this.thinT === 0) this.hp = Math.max(this.hp, this.maxHp * THIN.back); // 照虚: nobody came, and it has gathered itself (ways.js)
    if (this.tier > 1) this.gritTick();
    if (this.boss) {
      if (this.state === 'falter') { this.falterTick(L, p); return; }
      if (this.poiseT > 0) this.poiseT--; else if (this.poise > 0 && this.t % 15 === 0) this.poise = Math.max(0, this.poise - 0.5);
      if (this.brokenT > 0) { this.brokenTick(L); return; }
      if (this.breakDue && this.state === REST_STATE[this.type] && !this.harmless) { breakGuard(this); return; }
    } else if (this.stunT > 0) { this.reelTick(L); return; }
    const g = GRAV * G.biome.grav;
    if (this.veiled) this.unveil(R);
    if (this.shade && G.frame % 9 === 0 && !(this.veiled && this.seen < 0.5)) Particles.list.push({ x: this.x + rnd(1, this.w - 1), y: this.y + 1, vx: rnd(-0.15, 0.15), vy: -rnd(0.3, 0.6), life: 20, max: 20, color: '#2a2140', grav: 0, size: 1 });
    if (NOTICE.kinds.includes(this.type)) this.notice(p);
    const awake = this.roused || this.type === 'caster' || (this.type === 'bat' && this.state === 'fly');
    if (this.arts && awake && this.tier < 4 && this.artStep(L, p, sp, g, G.enemies)) { this.actCue(p); return; } // a move of its own (tiers.js)
    switch (this.type) {
      case 'blob': case 'spiker': case 'bomber': if (this.craft === 'snuff' && !this.act && this.toLamp(L, sp, g)) break; if (this.roused) this.stalk(L, p, sp, g, G.enemies); else this.walk(L, sp, g); break;
      case 'shield': {
        const near = Math.abs(p.cx - this.cx) < (this.roused ? HEAP.sight : 110) && Math.abs(p.y - this.y) < 40;
        if (near) {
          this.dir = p.cx < this.cx ? -1 : 1; this.vy += g;
          const tx = Math.floor((this.dir > 0 ? this.x + this.w + 1 : this.x - 1) / T), below = Math.floor((this.y + this.h + 2) / T);
          this.vx = (L.solid(tx, below) || isOneWay(L.get(tx, below))) ? this.dir * sp : 0;
          moveX(this, L); moveY(this, L);
        } else this.walk(L, sp, g);
        break;
      }
      case 'hopper':
        this.vy += g;
        if (this.onGround) { this.vx = 0; if (this.t % (this.roused ? HEAP.hop : 70) === 0) { this.dir = p.x < this.x ? -1 : 1; this.vy = -5; this.vx = this.dir * sp * 1.6; } }
        moveX(this, L); if (this.hitWall) this.dir *= -1; moveY(this, L);
        break;
      case 'moth': this.chase(p, sp, this.roused ? HEAP.sight : 150); break;
      case 'pouncer': this.pouncerAI(L, p, sp); break;
      case 'waxsoul': this.waxsoulAI(L, p, sp); break;
      case 'heap': heapSleeps(this, p); break;
      case 'kshade': this.kshadeAI(L, p, sp, g); break;
      case 'warden': this.wardenAI(L, p, sp, g); break;
      case 'dusk': this.duskAI(L, p, sp, g); break;
      case 'bat':
        if (this.state === 'hang') { if (Math.abs(p.cx - this.cx) < 44 && p.y > this.y) { this.state = 'drop'; this.st = 0; this.vy = 0; } }
        else if (this.state === 'drop') { this.vy = Math.min(this.vy + 0.25, 3.2); this.y += this.vy; if (this.y >= p.y - 6 || this.st > 50) { this.state = 'fly'; this.vx = 0; this.vy = 0; } }
        else this.chase(p, sp * 1.4, 400);
        break;
      case 'eel': {
        const c = eelAt(this);
        this.hidden = c < 120;
        if (c >= 90 && c < 120 && c % 6 === 0) Particles.burst(this.cx, this.groundY, 3, G.biome.dirt2, 1.2, 14);
        this.y = this.hidden ? this.groundY : this.groundY - 20 * Math.min(1, (c - 120) / 6);
        break;
      }
      case 'jelly': this.y = this.baseY + Math.sin((this.t + this.phase) / 26) * 18; break;
      case 'turret':
        this.dir = p.x < this.x ? -1 : 1; this.vy += g; moveY(this, L);
        if (this.t % TURRET_WAIT[this.tier - 1] === 0 && Math.abs(p.x - this.x) < 230)
          G.hazards.push({ kind: 'wax', x: this.cx - 3 + this.dir * 8, y: this.y + 3, w: 6, h: 6, vx: this.dir * 2, vy: 0, life: 170 });
        break;
      case 'caster':
        this.dir = p.cx < this.cx ? -1 : 1; this.vy += g; moveY(this, L);
        if (this.tp) this.teleport(L);
        if (this.t % Math.round(CASTER_WAIT[this.tier - 1] * (raging(this) ? 0.6 : 1)) === 0 && Math.abs(p.cx - this.cx) < 230) {
          G.hazards.push({ kind: 'orb', x: this.cx - 4, y: this.y - 6, w: 8, h: 8, vx: this.dir * 0.8, vy: -0.6, life: 280, homing: true });
          Particles.burst(this.cx, this.y, 8, '#b18cff', 1.5, 18);
        }
        break;
      case 'hel': this.helAI(L, p, sp, g); break;
      case 'myra': this.myraAI(L, p); break;
      case 'wynn': this.wynnAI(L, p); break;
      case 'night': this.nightAI(L, p); break;
      case 'queen': this.queenAI(L, p); break;
      case 'king': this.kingAI(L, p, sp, g); break;
      case 'snuffer': this.snufferAI(L, p); break;
      case 'abyss': this.abyssAI(L, p, sp, g); break;
    }
    if (this.craft === 'cloud') rainCloud(this, p);
    if (this.act !== this.acted) this.actCue(p);
    if (this.y > L.h * T + 30 && !this.fly) this.dead = true;
  }
  // ---- 吞火 ----
  // a shadow crossing a 蜡泊 eats it: bigger (DEVOUR_WORLD.sated.grow), faster, a little thicker, and a stomp only makes it
  // spit the wax out (combat.js enemyContacts). The 蜡泊 the 蜡魂 rise from are not eaten.
  eatWax(L) {
    for (const s of L.statues) {
      if (s.slump < 1 || s.eaten || s.soul || !aabb(this, { x: s.x - 4, y: s.y - 10, w: 22, h: 12 })) continue;
      const S = DEVOUR_WORLD.sated;
      s.eaten = true; this.sated = true; this.hp += S.hp; this.maxHp += S.hp;
      this.x -= S.grow / 2; this.y -= S.grow; this.w += S.grow; this.h += S.grow;
      Sfx.play('melt'); Particles.burst(s.x + 6, s.y - 3, 14, '#e8d6ae', 1.6, 24);
      const R = G.run;
      if (!R.satedTold && G.player) { R.satedTold = true; whisper(fmt(STORY.devour.sated), { follow: G.player, kind: 'night', life: 200 }); }
      return;
    }
  }
  spitWax() {
    const S = DEVOUR_WORLD.sated;
    this.sated = false; this.hp = Math.max(1, this.hp - S.hp); this.maxHp = Math.max(1, this.maxHp - S.hp);
    this.x += S.grow / 2; this.y += S.grow; this.w -= S.grow; this.h -= S.grow; this.flash = 8;
    Sfx.play('stomp'); Particles.burst(this.cx, this.y + 2, 16, '#e8d6ae', 2.4, 26);
  }
  // 赫尔's craft, turned around: a lit lamp near it on its own level, it walks over and blows it out (combat.js blowOutLamp)
  toLamp(L, sp, g) {
    if (this.snuffCd > 0) { this.snuffCd--; return false; }
    const foot = this.y + this.h, l = L.lamps.find(q => q.lit && Math.abs(q.x + 4 - this.cx) < 220 && Math.abs(q.y + 30 - foot) < 20);
    if (!l) return false;
    if (Math.abs(l.x + 4 - this.cx) < 5) { blowOutLamp(l, this); this.snuffCd = 480; return false; }
    const d = Math.sign(l.x + 4 - this.cx), ahead = Math.floor((d > 0 ? this.x + this.w + 1 : this.x - 1) / T), below = Math.floor((foot + 2) / T);
    const ledge = this.onGround && !(L.solid(ahead, below) || isOneWay(L.get(ahead, below)));
    if ((this.lampT = (this.lampT || 0) + 1) > 360 || ledge) { this.lampT = 0; this.snuffCd = 300; return false; } // it can't get there
    this.dir = d; this.vy += g; this.vx = d * sp * 1.2;
    moveX(this, L); moveY(this, L);
    if (this.hitWall) { this.snuffCd = 240; this.dir = -d; }
    return true;
  }
  // 蜡魂: asleep in its 蜡泊 until the wick comes near; it rises, asks, then haunts
  waxsoulAI(L, p, sp) {
    const s = L.statues[this.statue], hx = s ? s.x + 6 : this.cx, hy = s ? s.y : this.y + this.h, R = G.run;
    if (this.state === 'sleep') {
      if (Math.abs(p.cx - hx) > WAXSOUL.wake || Math.abs(p.y + p.h - hy) > 100) return;
      Object.assign(this, { state: 'rise', st: 0, hidden: false, x: hx - this.w / 2, y: hy - this.h });
      Sfx.play('melt');
      if (!R.soulsTold) { R.soulsTold = true; whisper(fmt(STORY.devour.souls_rise), { follow: p, kind: 'night', life: 220 }); }
      return;
    }
    if (this.state === 'rise') { // it pulls itself up out of the wax and floats up over its puddle
      this.y += (hy - WAXSOUL.over - this.h - this.y) * 0.05;
      if (G.frame % 4 === 0) Particles.list.push({ x: hx + rnd(-6, 6), y: hy - 2, vx: 0, vy: -rnd(0.3, 0.8), life: 20, max: 20, color: '#e8d6ae', grav: 0, size: 1 });
      if (this.st >= WAXSOUL.rise) {
        this.state = 'ask'; this.st = 0;
        const lines = STORY.devour.souls.ask; R.soulLine = (R.soulLine || 0) + 1;
        whisper(fmt(lines[R.soulLine % lines.length]), { follow: this, kind: 'statue', life: WAXSOUL.ask + 40 });
      }
      return;
    }
    if (this.state === 'ask') {
      this.dir = p.cx < this.cx ? -1 : 1; this.y = hy - WAXSOUL.over - this.h + Math.sin(this.t / 20) * 2;
      if (this.st >= WAXSOUL.ask) { this.state = 'haunt'; this.st = 0; this.arm(p); }
      return;
    }
    const dx = p.cx - this.cx, dy = p.y - WAXSOUL.over - (this.y + this.h / 2), d = Math.hypot(dx, dy) || 1;
    this.vx += (dx / d * sp - this.vx) * 0.05; this.vy += (dy / d * sp - this.vy) * 0.05;
    this.dir = Math.sign(dx) || this.dir; this.x += this.vx; this.y += this.vy;
    if (this.st > 30 && this.st % WAXSOUL.drop === 0 && Math.abs(dx) < 40) {
      G.hazards.push({ kind: 'wax', x: this.cx - 3, y: this.y + this.h, w: 6, h: 6, vx: 0, vy: 0.6, grav: 0.12, life: 160 });
    }
  }
  // a swallowed keeper's shadow (KSHADE): waits, asks, then fights with his old move
  kshadeAI(L, p, sp, g) {
    const F = KSHADE[this.form], R = G.run, dx = p.cx - this.cx;
    const settle = () => { if (F.fly) this.y = this.baseY + Math.sin(this.t / 24) * 3; else { this.vx = 0; this.vy += g; moveY(this, L); } };
    if (this.state === 'wait') {
      settle();
      if (Math.abs(dx) < KSHADE.wake && Math.abs(p.cy - (this.y + this.h / 2)) < 120) {
        this.state = 'ask'; this.st = 0; this.dir = Math.sign(dx) || this.dir;
        if (!R.shadesMet.includes(this.form)) R.shadesMet.push(this.form);
        whisper(fmt(STORY.devour.shades[this.form].ask), { follow: this, kind: 'night', life: KSHADE.ask + 60 });
      }
      return;
    }
    if (this.state === 'ask') {
      settle(); this.dir = Math.sign(dx) || this.dir;
      if (this.st >= KSHADE.ask) { this.state = 'fight'; this.st = 0; this.arm(p); this.cd = 40; }
      return;
    }
    this.dir = Math.sign(dx) || this.dir; // fighting: it keeps a little away from the wick, facing it
    const gx = p.cx - this.dir * F.keep, ex = gx - this.cx;
    if (F.fly) {
      let hy = p.y - 56; const col = Math.floor(this.cx / T);
      while (hy < p.y - 8 && L.solid(col, Math.floor(hy / T))) hy += T; // under a ledge it comes down below it, not into it
      const ey = hy - (this.y + this.h / 2);
      this.vx += (clamp(ex * 0.03, -sp * 2, sp * 2) - this.vx) * 0.1; this.vy += (clamp(ey * 0.03, -sp * 2, sp * 2) - this.vy) * 0.1;
      this.x += this.vx; this.y += this.vy;
    } else {
      this.vy += g; this.vx = this.state === 'cast' || Math.abs(ex) < 6 ? 0 : Math.sign(ex) * sp;
      const ahead = Math.floor((this.vx > 0 ? this.x + this.w + 1 : this.x - 1) / T), below = Math.floor((this.y + this.h + 2) / T);
      if (this.vx && this.onGround && !(L.solid(ahead, below) || isOneWay(L.get(ahead, below)))) this.vx = 0; // not off a ledge
      moveX(this, L); moveY(this, L);
    }
    if (this.state === 'fight') { if (--this.cd <= 0) { this.state = 'cast'; this.st = 0; Sfx.play('threat', this.cx); } return; }
    if (this.st < KSHADE.warn) { if (G.frame % 3 === 0) Particles.burst(this.cx, this.y + 6, 2, F.color, 1, 12); return; } // the warning
    if (this.st === KSHADE.warn) {
      if (F.move === 'lantern') { G.hazards.push({ kind: 'lantern', dark: true, x: this.cx - 4, y: this.y - 4, w: 8, h: 8, vx: clamp((p.cx - this.cx) / 55, -3.2, 3.2), vy: -5.2, grav: 0.22, life: 220 }); Sfx.play('fire'); }
      else if (F.move === 'needles') { for (let i = 0; i < 5; i++) G.hazards.push({ kind: 'needle', dark: true, thru: true, x: this.cx - 2, y: this.y + this.h - 4, w: 4, h: 12, vx: (i - 2) * 0.55, vy: 2.4, life: 200 }); Sfx.play('zap'); }
      else { for (let i = 0; i < 5; i++) G.hazards.push({ kind: 'shard', dark: true, x: p.cx + (i - 2) * 30 - 3, y: G.camY - 12 - (i % 2) * 18, w: 6, h: 9, vx: 0, vy: 1.4, life: 360 }); Sfx.play('clink'); }
    }
    if (this.st > KSHADE.warn + 20) { this.state = 'fight'; this.cd = F.every; }
  }
  // 隐影 (守火): how much of it the wick's light shows now (veilShow); the first time it shows, a flare of blue and, once
  // a run, a word about what the clear blue fire finds
  unveil(R) {
    this.seen = veilShow(this);
    if (this.seen < 0.5 || this.found) return;
    this.found = true; Particles.burst(this.cx, this.y + this.h / 2, 10, ROUTE_FX.keep.color, 1.4, 22); Sfx.play('whisper');
    if (!R.veilTold && G.player) { R.veilTold = true; whisper(fmt(STORY.keep.veiled), { follow: G.player, kind: 'hint', life: 220 }); }
  }
  // 守密影 (WARDEN): asleep before the shrines, then a fight that stays inside the 青焰密室
  wardenAI(L, p, sp, g) {
    const S = L.secret, I = S ? S.in : { x0: this.x - 64, x1: this.x + 64 }, dx = p.cx - this.cx, level = Math.abs(p.y + p.h - (this.y + this.h)) < 20;
    this.vy += g;
    if (this.state === 'sleep') {
      this.vx = 0;
      if (Math.abs(dx) < WARDEN.wake && Math.abs(p.y + p.h - (this.y + this.h)) < 4 * T) {
        this.state = 'rise'; this.st = 0; this.dir = Math.sign(dx) || this.dir; Sfx.play('whisper');
        const lines = STORY.keep.warden.ask, R = G.run;
        whisper(fmt(lines[(R.wardenN = (R.wardenN || 0) + 1) % lines.length]), { follow: this, kind: 'night', life: 170 });
      }
    } else if (this.state === 'rise') {
      this.vx = 0; this.dir = Math.sign(dx) || this.dir;
      if (this.st >= WARDEN.rise) { this.state = 'walk'; this.st = 0; this.arm(p); }
    } else {
      if (this.inv === WARDEN.inv - 1) { this.state = 'reel'; this.st = 0; this.harmless = true; this.vx = -(Math.sign(dx) || this.dir) * WARDEN.reel; } // stomped: thrown back
      if (this.state === 'reel') {
        this.vx *= 0.9;
        if (this.st >= WARDEN.reelT) { this.state = 'pant'; this.st = 0; this.pantT = WARDEN.recover; this.arm(p); }
      } else if (this.state === 'walk') {
        this.dir = Math.sign(dx) || this.dir;
        this.vx = Math.abs(dx) < 4 ? 0 : this.dir * sp;
        if (this.onGround && this.st > WARDEN.every && level && Math.abs(dx) < 110) { this.state = 'tell'; this.st = 0; this.vx = 0; Sfx.play('threat', this.cx); }
      } else if (this.state === 'tell') {
        this.vx = 0;
        if (G.frame % 3 === 0) Particles.burst(this.cx, this.y + 4, 2, ROUTE_FX.keep.color, 0.8, 12);
        if (this.st >= WARDEN.tell) { this.state = 'lunge'; this.st = 0; this.vx = this.dir * WARDEN.lunge; }
      } else if (this.state === 'lunge') {
        this.vx *= 0.98;
        if (G.frame % 2 === 0) Particles.list.push({ x: this.cx - this.dir * 8, y: this.y + rnd(4, this.h - 2), vx: -this.dir * 0.4, vy: 0, life: 14, max: 14, color: '#0c0913', grav: 0, size: 2 });
        if (this.st >= WARDEN.lungeT || this.hitWall) { this.state = 'pant'; this.st = 0; this.pantT = WARDEN.pant; }
      } else if (this.state === 'pant') { // winded after the lunge, or catching its breath after a stomp
        this.vx *= 0.7;
        if (this.st % 16 === 8) Particles.burst(this.cx + this.dir * 6, this.y + 7, 2, '#9fb3c8', 0.5, 16);
        if (this.st >= this.pantT) { this.state = 'walk'; this.st = 0; }
      }
    }
    moveX(this, L); moveY(this, L);
    const lo = I.x0 + 2, hi = I.x1 - this.w - 2; // never out of its room
    if (this.x < lo || this.x > hi) { this.x = clamp(this.x, lo, hi); if (this.state === 'lunge') { this.state = 'pant'; this.st = 0; this.pantT = WARDEN.pant; } }
  }
  arm(p) { this.harmless = false; if (aabb(p, this)) { this.harmless = true; this.shove = SHOVE; } }
  shoveOut(p) {
    this.shove--;
    if (aabb(p, this)) {
      if (!this.shoveDir) { // the way with more room, up to 80 px
        const L = G.level, I = this.type === 'warden' && L.secret ? L.secret.in : null, ty = Math.floor((p.y + p.h / 2) / T);
        const room = s => { let d = 0; for (; d < 80; d += 4) { const x = s > 0 ? p.x + p.w + d : p.x - d; if (L.solid(Math.floor(x / T), ty) || (I && (x < I.x0 || x > I.x1))) break; } return d; };
        this.shoveDir = room(1) > room(-1) ? 1 : room(1) < room(-1) ? -1 : p.cx < this.cx ? -1 : 1;
      }
      p.vx = this.shoveDir * 2.6; if (p.onGround) p.vy = -2.5;
    } else this.shove = 0;
    if (this.shove <= 0) { this.shove = 0; this.shoveDir = 0; this.harmless = false; }
  }
  walk(L, sp, g) {
    this.vy += g; this.vx = this.dir * sp;
    moveX(this, L); if (this.hitWall) this.dir *= -1;
    moveY(this, L);
    if (this.onGround) {
      const tx = Math.floor((this.dir > 0 ? this.x + this.w + 1 : this.x - 1) / T);
      const below = Math.floor((this.y + this.h + 2) / T), here = Math.floor((this.y + this.h - 2) / T);
      if ((this.edge && !(L.solid(tx, below) || isOneWay(L.get(tx, below)))) || L.get(tx, here) === 5) this.dir *= -1;
    }
  }
  // it has seen the wick (Enemy.notice), or came out of a 影堆 (heaps.js), and comes for it; near enough it crouches, leaps, and stands winded
  stalk(L, p, sp, g, all) {
    const dx = p.cx - this.cx; if (this.actT > 0) this.actT--;
    if (this.act === 'tell' && this.actT <= 0) { this.act = 'leap'; this.dir = dx < 0 ? -1 : 1; this.vy = -HEAP.up; this.vx = this.dir * HEAP.over; this.onGround = false; }
    else if (this.act === 'leap' && this.onGround) { this.act = 'pant'; this.actT = HEAP.pant; }
    else if (this.act === 'pant' && this.actT <= 0) this.act = null;
    else if (!this.act && this.onGround) {
      if (Math.abs(dx) > 10 && this.t % 14 === 0) this.dir = Math.sign(dx);
      if (this.type !== 'bomber' && Math.abs(dx) < HEAP.near && Math.abs(p.y + p.h - this.y - this.h) < 30 && mayStrike(all) && footing(L, this, Math.sign(dx) * 44)) { this.act = 'tell'; this.actT = HEAP.tell; this.dir = dx < 0 ? -1 : 1; }
    }
    if (this.act !== 'leap') { // on foot: never over an edge or onto thorns
      const tx = Math.floor((this.dir > 0 ? this.x + this.w + 1 : this.x - 1) / T), below = Math.floor((this.y + this.h + 2) / T), here = Math.floor((this.y + this.h - 2) / T);
      this.vx = this.act || !(L.solid(tx, below) || isOneWay(L.get(tx, below))) || L.get(tx, here) === 5 ? 0 : this.dir * sp * HEAP.haste;
    }
    this.vy += g; moveX(this, L); moveY(this, L);
  }
  chase(p, sp, range) {
    const dx = p.cx - this.cx, dy = p.cy - (this.y + this.h / 2), d = Math.hypot(dx, dy) || 1;
    if (d < range) {
      this.vx += dx / d * 0.05; this.vy += dy / d * 0.05;
      const m = sp * 1.8, v = Math.hypot(this.vx, this.vy); if (v > m) { this.vx *= m / v; this.vy *= m / v; }
      this.dir = Math.sign(this.vx) || this.dir;
    } else {
      this.vx = this.dir * sp * 0.6; this.vy = (this.baseY + Math.sin(this.t / 22) * 14 - this.y) * 0.08;
      if (this.t % 160 === 0) this.dir *= -1;
    }
    const L = G.level, low = L.vertical ? L.h * T : GY * T; // in the tower the ground is far below: it flies anywhere in it
    this.x += this.vx; this.y = clamp(this.y + this.vy, 4, low - this.h - 2);
  }
  // 扑灯影 (分火): flies straight for the light a companion left (level.js shareWorld), settles on it and gnaws it out
  // (POUNCE.feed frames). Stomp it before it is done and the light stays. Once the light is gone or used, it hunts the wick.
  pouncerAI(L, p, sp) {
    const h = L.heals[this.heal];
    if (this.state === 'hunt' || !h || h.used) { this.state = 'hunt'; this.chase(p, sp, POUNCE.range); return; }
    if (this.state === 'feed') {
      h.eater = this; h.dim = Math.min(1, (h.dim || 0) + 1 / POUNCE.feed);
      this.x += (h.x - this.w / 2 - this.x) * 0.25; this.y += (h.y - POUNCE.over - this.h / 2 + Math.sin(this.t / 4) * 1.5 - this.y) * 0.25;
      if (G.frame % 5 === 0) Particles.list.push({ x: h.x + rnd(-4, 4), y: h.y - 14, vx: rnd(-0.3, 0.3), vy: -rnd(0.4, 0.9), life: 18, max: 18, color: '#2a2140', grav: 0, size: 1 });
      if (h.dim >= 1) { snuffHeal(h, this); this.state = 'hunt'; }
      return;
    }
    if (this.pounceStep(h, sp) < 8) { this.state = 'feed'; this.st = 0; this.vx = this.vy = 0; Sfx.play('hiss'); }
    if (!G.run.pouncerTold && this.x < G.camX + VW - 20 && this.x + this.w > G.camX + 20 && this.y > G.camY + 10 && this.y < G.camY + VH - 20) {
      G.run.pouncerTold = true; whisper(fmt(STORY.lights.pouncer), { follow: p, kind: 'ally', life: 220 });
    }
  }
  pounceStep(h, sp) {
    const dx = h.x - this.cx, dy = h.y - POUNCE.over - (this.y + this.h / 2), d = Math.hypot(dx, dy) || 1, m = sp * POUNCE.seek;
    this.vx += (dx / d * m - this.vx) * 0.12; this.vy += (dy / d * m - this.vy) * 0.12;
    this.dir = Math.sign(this.vx) || this.dir; this.x += this.vx; this.y += this.vy;
    return d;
  }
  teleport(L) {
    this.tp = false;
    for (let i = 0; i < 12; i++) {
      const tx = Math.floor((this.cx + rnd(-90, 90)) / T);
      if (L.solid(tx, GY) && !L.get(tx, GY - 1) && !L.get(tx, GY - 2)) {
        Particles.burst(this.cx, this.y + 8, 12, '#b18cff', 2, 20);
        this.x = tx * T + 2; this.y = GY * T - this.h - 0.01; this.vy = 0;
        Particles.burst(this.cx, this.y + 8, 12, '#b18cff', 2, 20); return;
      }
    }
  }
  next(state) { this.state = state; this.st = 0; }

  // ---- what a blow does to it (weapons.js) ----
  // thrown back: it flies, lands, and stands dazed until stunT runs out. The heavy ones (MASS) only budge under a heavy blow
  knock(vx, vy, stun, heavy) {
    const base = MASS[this.type] != null ? MASS[this.type] : 1, m = base * TIERS[this.tier].mass * (this.sated ? 1.3 : 1);
    if (this.frozenT > 0 || this.harmless) return;
    const k = gritKnock(this, heavy); if (!k) return; // it stands (tiers.js)
    stun *= k;
    if (this.type === 'bat' && this.state === 'hang') this.state = 'fly';
    if (this.type === 'pouncer' && this.state === 'feed') this.state = 'seek'; // it lets go of the light
    if (!base || (base * (this.sated ? 1.3 : 1) > 1.7 && !heavy)) { this.stunT = Math.max(this.stunT, Math.round(stun * 0.3)); this.kx = base ? vx * 0.15 : 0; return; }
    this.kx = vx / m; if (this.fly) this.ky = vy / m * 0.8; else if (vy) { this.vy = vy / Math.sqrt(m); this.onGround = false; }
    this.stunT = Math.max(this.stunT, Math.round(stun / Math.sqrt(m)));
    if (heavy) { this.flung = 34; this.crashed = new Set([this]); }
  }
  reelTick(L) {
    const kx = this.kx, pit = L.h * T + 30;
    this.stunT--; if (this.flung > 0) this.flung--; this.act = null; // (it forgets the leap it was crouching for)
    if (MASS[this.type] === 0) { if (this.type === 'turret') { this.vy += GRAV; moveY(this, L); } return; }
    let wall = 0;
    if (this.fly) {
      const nx = this.x + kx, at = kx > 0 ? nx + this.w : nx;
      if (Math.abs(kx) > 0.3 && L.solid(Math.floor(at / T), Math.floor((this.y + this.h / 2) / T))) wall = Math.sign(kx); else this.x = nx;
      this.y = Math.max(4, this.y + this.ky); this.ky *= 0.88; this.vx = this.vy = 0;
    } else { this.vx = kx; this.vy = Math.min(this.vy + GRAV * G.biome.grav, 7); moveX(this, L); wall = this.hitWall; moveY(this, L); }
    if (this.type === 'warden' && L.secret) this.x = clamp(this.x, L.secret.in.x0 + 2, L.secret.in.x1 - this.w - 2); // it never leaves its room
    if (wall && this.flung > 0 && Math.abs(kx) > 1.6) { // against a wall
      this.flung = 0; this.kx = -kx * 0.35; if (!this.fly) this.vy = -2; this.stunT = Math.max(this.stunT, 26); G.shake = Math.max(G.shake, 3);
      starFx(wall > 0 ? this.x + this.w : this.x, this.y + this.h / 2, false); Particles.burst(wall > 0 ? this.x + this.w : this.x, this.y + this.h / 2, 8, '#a99f8a', 1.8, 18); wSound('thwack', 0.7);
      this.clean = true; damageEnemy(this, 1, 'crash'); return;
    }
    this.kx *= this.onGround && !this.fly ? 0.83 : 0.96;
    if (this.flung > 0 && Math.abs(kx) > 1.2) for (const o of G.enemies) if (!this.crashed.has(o) && targetable(o) && !o.boss && !o.harmless && aabb(this, o)) { // into another shadow
      this.crashed.add(o); o.knock(Math.sign(kx) * 2.4, -1.8, 24, false); starFx((this.cx + o.cx) / 2, o.y + o.h / 2, false); wSound('thwack', 0.7); damageEnemy(o, 1, 'crash');
    }
    if (this.y > pit && !this.fly) { this.dead = true; G.run.kills++; addTears(2 * G.run.stats.coinMult); if (G.player) floatText(this.cx, Math.min(GY * T, G.camY + VH - 30), '+2', '#f3dca0'); } // knocked into a pit
  }
  // a keeper whose guard broke: down on the ground, open to every blow, until he gathers himself
  brokenTick(L) {
    const F = { myra: MYRA_FORMS, wynn: WYNN_FORMS, night: NIGHT_FORMS }[this.type], walks = this.type === 'hel' || (F && F[this.form] && F[this.form].walk);
    this.brokenT--; this.guard = false; this.beam = null; this.vx = 0;
    if (walks) { this.vy += GRAV; moveY(this, L); } else this.y += (GY * T - this.h - 1 - this.y) * 0.14;
    if (this.brokenT > 0) return;
    this.poise = 0; if (this.type === 'myra' && this.form === 'veil') this.guard = this.held && !G.lanterns.every(q => q.lit);
    this.next(walks ? REST_STATE[this.type] : 'rise');
  }
  // a third of him is gone (TURNS)
  falter(p) {
    const x = this.cx, y = this.y + this.h / 2, line = this.info.turns && this.info.turns[this.turns];
    this.turns++; Object.assign(this, { lit: 0, brokenT: 0, breakDue: false, poise: 0, beam: null, vx: 0, harmless: true });
    G.freeze = Math.max(G.freeze, 12); G.shake = Math.max(G.shake, 9); Sfx.play('shatter', x); Sfx.play('boss', x); ring(x, y, 68, '#ffd75e'); ring(x, y, 38, '#fff6d8'); Particles.burst(x, y, 30, '#ffd75e', 3.2, 36);
    for (const h of G.hazards) { h.life = 0; Particles.burst(h.x + h.w / 2, h.y + h.h / 2, 3, '#ffb347', 1, 12); }
    if (G.flood) G.flood.t = Math.max(G.flood.t, FLOOD.rise + FLOOD.hold); // the dark over the floor ebbs
    G.pickups.push(makePickup('flame', x, y, 0, -4)); for (let i = 0; i < TURNS.tears; i++) G.pickups.push(makePickup('tear', x, y, rnd(-2.4, 2.4), rnd(-5, -2.6)));
    this.guard = this.type !== 'myra';
    if (this.form === 'black_sun') { this.phaseN = this.turns; this.next('flare'); return; }
    this.kx = (x < p.cx ? -1 : 1) * TURNS.back; this.next('falter');
    if (this.form === 'veil') this.reweave(); else if (this.form === 'flawless') { this.lampsOut(false); healMirror(G.level); }
    if (line) whisper(fmt(line), { follow: this, kind: 'boss', life: 170 });
  }
  falterTick(L, p) {
    const F = { myra: MYRA_FORMS, wynn: WYNN_FORMS, night: NIGHT_FORMS }[this.type], f = F && F[this.form], k = this.st / TURNS.time;
    this.x = clamp(this.x + this.kx, 18, L.w * T - 18 - this.w); this.kx *= 0.9; this.vx = 0;
    if (!f || f.walk) { this.vy += GRAV; moveY(this, L); }
    else this.y += ((f.hoverY != null ? f.hoverY : GY * T - this.h - f.hover - 0.01) - this.y) * (k < 0.4 ? 0.015 : 0.09);
    if (k > 0.25 && k < 0.9 && this.st % 2) { // what was scattered gathers to him again
      const a = rnd(0, 6.28), d = rnd(26, 46); Particles.list.push({ x: this.cx + Math.cos(a) * d, y: this.y + this.h / 2 + Math.sin(a) * d, vx: -Math.cos(a) * d / 17, vy: -Math.sin(a) * d / 17, life: 17, max: 17, color: pick(['#ffd75e', '#b18cff', '#fff6d8']), grav: 0, size: pick([1, 2]) });
    }
    if (this.type === 'hel' && this.st === 40) for (const q of G.posts) if (!q.lit) { q.lit = true; q.tilt = 0; Sfx.play('lamp', q.x); Particles.burst(q.x + 2, q.top + 8, 14, '#ffd75e', 2, 24); }
    if (this.st < TURNS.time) return;
    this.next(REST_STATE[this.type]); this.arm(p); Sfx.play('threat', this.cx);
    if (this.form === 'veil' && G.lanterns.every(q => q.lit)) this.onLanternsLit(); else if (this.form === 'flawless') this.onLampLit(); // (whoever was quick enough to light them all meanwhile)
  }

  // ---- 赫尔 · 残烛守灯人 (否认) ----
  // He sweeps his lamplighter's pole along the ground. While every lamp in the square burns he cannot be hurt;
  // stomp a lamp dark and he forgets you entirely, running to light it again.
  helAI(L, p, sp, g) {
    const fast = paceOf(this, 1.35), dark = G.posts.filter(q => !q.lit);
    this.vy += g;
    this.guard = dark.length === 0;
    if (!this.guard && !['panic', 'relight', 'intro'].includes(this.state)) this.next('panic');
    switch (this.state) {
      case 'intro': this.vx = 0; if (this.st > 40) this.next('walk'); break;
      case 'walk': {
        this.dir = p.cx < this.cx ? -1 : 1;
        const dx = Math.abs(p.cx - this.cx);
        this.vx = dx > 28 ? this.dir * sp * fast : 0;
        if (this.st > keeperRest(50 / fast) && dx < 74) this.next('windup');
        else if (this.st > keeperRest(150 / fast)) this.next(fast > 1 && Math.random() < 0.6 ? 'toss' : 'windup');
        break;
      }
      case 'windup':
        this.vx = 0;
        if (this.st === 1) this.dir = p.cx < this.cx ? -1 : 1;
        if (this.st > 34 / fast) { this.next('sweep'); this.swings = fast > 1 ? 2 : 1; Sfx.play('dash'); }
        break;
      case 'sweep': {
        this.vx = 0;
        const box = this.sweepBox();
        if (this.st >= 4 && this.st <= 16 && aabb(box, p) && p.hurt(1)) { p.vx = this.dir * 3; p.vy = -4; }
        if (this.st % 2 === 0 && this.st <= 16) {
          const k = this.st / 16, sx = this.dir > 0 ? box.x + k * box.w : box.x + box.w - k * box.w;
          Particles.list.push({ x: sx, y: box.y + rnd(4, 18), vx: 0, vy: -0.3, life: 18, max: 18, color: '#ffd75e', grav: 0, size: 2 });
        }
        if (this.st > 22) { if (--this.swings > 0) { this.dir *= -1; this.st = 0; Sfx.play('dash'); } else this.next(this.turns === TURNS.parts - 1 ? 'toss' : 'walk'); }
        break;
      }
      case 'toss': // (in his last third two lanterns, and one straight after his pole)
        this.vx = 0; this.dir = p.cx < this.cx ? -1 : 1;
        if (this.st === 18 || (this.st === 36 && this.turns === TURNS.parts - 1)) {
          G.hazards.push({ kind: 'lantern', x: this.cx - 4, y: this.y - 4, w: 8, h: 8, vx: clamp((p.cx - this.cx) / 55, -3.2, 3.2), vy: -5.2, grav: 0.22, life: 220 });
          Sfx.play('fire');
        }
        if (this.st > (this.turns === TURNS.parts - 1 ? 58 : 40)) this.next('walk');
        break;
      case 'panic': {
        const tgt = dark.reduce((b, q) => (!b || Math.abs(q.x - this.cx) < Math.abs(b.x - this.cx) ? q : b), null);
        if (!tgt) { this.next('walk'); break; }
        if (this.st === 1 || this.st % 160 === 0) this.cry();
        // he relights it from beside the post, reaching up with the pole, so his head stays open to a stomp
        const spot = this.cx < tgt.x + 2 ? tgt.x - 16 : tgt.x + 20, dx = spot - this.cx;
        this.dir = Math.sign(dx) || this.dir;
        if (Math.abs(dx) > 4) this.vx = this.dir * sp * 1.7 * fast;
        else { this.vx = 0; this.dir = tgt.x + 2 > this.cx ? 1 : -1; this.target = tgt; this.next('relight'); }
        break;
      }
      case 'relight': {
        this.vx = 0;
        const q = this.target;
        if (!q || q.lit) { this.next(G.posts.every(o => o.lit) ? 'walk' : 'panic'); break; }
        if (this.st % 6 === 0) Particles.list.push({ x: q.x + 2 + rnd(-3, 3), y: q.top + 8, vx: 0, vy: -rnd(0.2, 0.6), life: 20, max: 20, color: '#ffd75e', grav: 0, size: 1 });
        if (this.st > keeperRest(108 / fast, true)) { // 1.8 s to relight a lamp (about 1.3 s once he is below half; 困难: a fifth less)
          q.lit = true; q.tilt = 0; Sfx.play('lamp', q.x); Particles.burst(q.x + 2, q.top + 8, 14, '#ffd75e', 2, 24);
          this.next(G.posts.every(o => o.lit) ? 'walk' : 'panic');
        }
        break;
      }
    }
    moveX(this, L); moveY(this, L);
  }
  sweepBox() { const w = 50; return { x: this.dir > 0 ? this.cx : this.cx - w, y: GY * T - 22, w, h: 22 }; }
  onLampOut() { if (this.state !== 'intro' && this.state !== 'falter') this.next('panic'); }
  cry() { const lines = this.info.guard_break; if (lines && lines.length) whisper(fmt(pick(lines)), { follow: this, kind: 'boss', life: 150 }); }

  // ---- 缪拉 · 织雨人 (愤怒) ----
  // One skeleton for all three forms: float over the wick → a move from her form's list → (sometimes) sink to the ground,
  // spent, where a stomp can reach her → rise again. MYRA_FORMS only changes the numbers and which moves she knows.
  myraAI(L, p) {
    const F = MYRA_FORMS[this.form], fast = paceOf(this, 1.25), W = L.w * T, right = W - 20 - this.w;
    if (this.t % 3 === 0) { this.hist.unshift({ x: this.cx, y: this.y + this.h / 2 }); if (this.hist.length > 14) this.hist.pop(); }
    switch (this.state) {
      case 'intro': this.y += (F.hoverY - this.y) * 0.05; if (this.st > 50) this.next('float'); break;
      case 'float': {
        this.dir = p.cx < this.cx ? -1 : 1;
        // 雨幕织者 keeps her distance while she hides; the others hang over the wick's head
        const aim = F.keepAway ? p.cx + (p.cx < W / 2 ? F.keepAway : -F.keepAway) : p.cx + Math.sin(this.t / 70) * 70;
        this.x += clamp(clamp(aim - this.w / 2, 20, right) - this.x, -F.speed * fast, F.speed * fast);
        this.y += (F.hoverY + Math.sin(this.t / 25) * 8 - this.y) * 0.06;
        if (this.st > F.float / fast * breath(this)) this.next(this.nextMove(F));
        break;
      }
      case 'rest': // spent, she sinks to the ground: her head is open to a stomp
        this.y += (GY * T - this.h - 2 - this.y) * 0.08;
        if (this.st > keeperRest(F.rest, true)) { if (this.form === 'veil') this.reweave(); this.next('rise'); }
        break;
      case 'rise': this.y -= F.rise * fast; if (this.y <= F.hoverY) this.next('float'); break;
      default: if (MYRA_MOVES[this.state](this, p, L, fast)) this.next(this.thenRest ? 'rest' : 'float');
    }
    this.x = clamp(this.x, 18, right + 2);
  }
  nextMove(F) {
    this.thenRest = false;
    if (this.form === 'veil' && !this.guard) return 'rest';
    const m = F.moves[this.moveI++ % F.moves.length];
    if (m === 'rest' && Math.random() < 0.6) this.cry();
    return m;
  }
  // 雨幕织者: once all three wind lanterns burn, her rain curtain parts and she falls within reach
  onLanternsLit() {
    if (this.state === 'falter') return;
    this.guard = false; this.next('rest'); this.cry(); G.shake = 6; Sfx.play('boss');
    for (const h of G.hazards) if (RAIN_SHOTS.includes(h.kind)) { h.life = 0; Particles.burst(h.x + h.w / 2, h.y + h.h, 4, '#cfe6ff', 1, 12); } // the curtain parts: what was falling falls no more
  }
  // ...and when she gets up, she blows them out and weaves the curtain again
  reweave() {
    this.guard = true; Sfx.play('wave');
    for (const q of G.lanterns) { q.lit = false; q.swing = 1; Particles.burst(q.x + 5, q.y + 8, 10, '#cfe6ff', 1.6, 22); }
  }

  // ---- 维恩 · 铸镜师 (讨价还价) ----
  // One skeleton for all three forms: move about near the wick → a move from his list → hold still ('open'), the only time
  // a stomp or a fireball reaches him → move about again. WYNN_FORMS only changes the numbers, the moves, and what opens him:
  // 微光倒影 hesitates after every move, 焦黑噬影 is winded after the ones that throw its whole body, and 无瑕镜灵 only
  // cracks once all four old lamps in the corners burn at the same time. A shot thrown back by 裂镜片 is his own light
  // coming home, and reaches him whenever it lands (combat.js).
  wynnAI(L, p) {
    const F = WYNN_FORMS[this.form], fast = paceOf(this, F.rage), W = L.w * T, right = W - 20 - this.w;
    const floorY = GY * T - this.h - 0.01;
    if (this.t % 3 === 0) { this.hist.unshift({ x: this.x, y: this.y }); if (this.hist.length > 6) this.hist.pop(); }
    this.guard = this.state !== 'open';
    if (this.state !== 'flash') this.beam = null; // a mirror flash cut short leaves no light behind
    if (F.lamps) this.lampClock(F);
    if (this.told && this.told.length && this.t % 80 === 0) this.announce(this.told.shift());
    switch (this.state) {
      case 'intro':
        if (F.walk) { this.vy += GRAV; moveY(this, L); } else this.y += (floorY - F.hover - this.y) * 0.1;
        if (this.st > 50) { this.next('drift'); this.told = this.copied.slice(); }
        break;
      case 'drift': {
        this.dir = p.cx < this.cx ? -1 : 1;
        const aim = clamp(p.cx - this.dir * F.keep - this.w / 2, 20, right), v = F.speed * fast;
        if (F.walk) { // 焦黑噬影 walks over the ice like the wick does
          this.vy += GRAV; this.vx = Math.abs(aim - this.x) > 6 ? Math.sign(aim - this.x) * v : 0;
          moveX(this, L); moveY(this, L);
        } else {
          this.x += clamp(aim - this.x, -v, v);
          this.y += (floorY - F.hover + Math.sin(this.t / 18) * (F.hover ? 3 : 0) - this.y) * 0.15;
        }
        if (F.lamps) { this.crackUnder(L, p, F, fast); break; } // 无瑕镜灵 never stops coming
        if (this.st > F.drift / fast * breath(this)) this.next(this.nextWynnMove());
        break;
      }
      case 'open': // 微光倒影 hesitates, 焦黑噬影 is winded, 无瑕镜灵 has cracked and lies on the ice
        this.vx = 0;
        if (F.walk) { this.vy += GRAV; moveY(this, L); } else this.y += (floorY - this.y) * 0.2;
        if (this.st === 1 && F.hesitate && Math.random() < 0.5) this.hesitate();
        if (this.st > keeperRest(F.open, true)) {
          if (F.lamps) { this.lampsOut(false); healMirror(L); }
          this.next(F.lamps ? 'rise' : 'drift');
        }
        break;
      case 'rise': this.y -= 1.4; if (this.y <= floorY - F.hover) this.next('drift'); break;
      default: if (WYNN_MOVES[this.state](this, p, L, fast)) this.next(this.thenOpen ? 'open' : 'drift');
    }
    this.x = clamp(this.x, 18, right + 2);
  }
  nextWynnMove() { this.thenOpen = false; return this.moves[this.moveI++ % this.moves.length]; }
  // 焦黑噬影 says, one by one, which of the wick's relics it has taken for itself
  announce(id) {
    const f = formInfo('wynn', this.form), r = STORY.relics[id]; if (!f || !f.copy || !r) return;
    whisper(fmt(f.copy.replace('{relic}', `【${r.name}】`)), { follow: this, kind: 'boss', life: 150 });
  }
  // 微光倒影, holding still: it reaches a hand out to the wick, the way the wick reached out to the others
  hesitate() { const f = formInfo('wynn', this.form); if (f && f.hesitate) whisper(fmt(pick(f.hesitate)), { follow: this, kind: 'boss', life: 110 }); }
  // ---- 无瑕镜灵 and the four old lamps ----
  // the first lamp lit starts the sand running; all four must burn before it runs out, or they all go dark again
  lampClock(F) {
    if (!this.guard) return;
    const lit = G.posts.filter(q => q.kind === 'ancient' && q.lit).length;
    if (!lit) { this.lampT = 0; return; }
    if (!this.lampT) this.lampT = F.lampTime;
    if (--this.lampT <= 0) this.lampsOut(true);
  }
  onLampLit() {
    if (this.form !== 'flawless' || !this.guard || this.state === 'falter' || !G.posts.every(q => q.kind !== 'ancient' || q.lit)) return;
    this.guard = false; this.lampT = 0; this.next('open'); this.cry(); G.shake = 10; Sfx.play('boss'); Sfx.play('clink');
    Particles.burst(this.cx, this.y + this.h / 2, 30, '#e8f7ff', 3, 34); ring(this.cx, this.y + this.h / 2, 40, '#cfe8f5');
    healMirror(G.level); // the ice closes, so the wick can reach it
  }
  lampsOut(late) {
    for (const q of G.posts) if (q.kind === 'ancient' && q.lit) { q.lit = false; q.tilt = 1; Particles.burst(q.x + 2, q.top + 2, 10, '#cfe8f5', 1.5, 22); }
    this.lampT = 0;
    if (late) { Sfx.play('snuff'); const f = formInfo('wynn', this.form); if (f && f.lamps_out) whisper(fmt(f.lamps_out), { follow: G.player, kind: 'hint', life: 180 }); }
  }
  // now and then the mirror under the wick cracks: the crack runs over from the spirit's side, and the ice gives way a moment later
  crackUnder(L, p, F, fast) {
    const every = Math.round(F.crack / fast);
    if (this.st === 0 || this.st % every !== 0) return;
    const c = Math.floor(p.cx / T), from = this.cx < p.cx ? -1 : 1;
    for (let k = -2; k <= 2; k++) {
      const tx = c + k; if (L.get(tx, GY) !== 19) continue;
      startCrumble(tx, GY, 'mirror', (k * from + 2) * 4); // the side nearer the spirit cracks first
    }
    Sfx.play('clink');
  }

  // ---- 原初长夜 (绝望) ----
  // The fear the ancestors melted into the great candle: the other half of the wick. One skeleton for its three shapes:
  // hang over the wick → a move from its list → after the last move of a round it is spent and sinks to the floor ('rest'),
  // the only time a stomp or a fireball reaches it → rise again. NIGHT_FORMS only changes the numbers and the moves.
  nightAI(L, p) {
    const F = NIGHT_FORMS[this.form], fast = paceOf(this, F.rage), right = L.w * T - 20 - this.w;
    if (this.t % 3 === 0) { this.hist.unshift({ x: this.cx, y: this.y + this.h / 2 }); if (this.hist.length > 10) this.hist.pop(); }
    // 黑日 flares up again each time a third of it is gone (falter), with more of the fire it swallowed
    // (it flares up from under the wick that has just stomped it, far faster than the wick can get away: the flare itself is
    // no blow. When it ends, a wick still inside it is shoved out, as Enemy.arm does)
    this.guard = this.state !== 'rest';
    switch (this.state) {
      case 'intro': this.y += (F.hoverY - this.y) * 0.05; if (this.st > 60) { this.next('hover'); if (F.phases) this.sunVoice(); } break;
      case 'hover': {
        this.dir = p.cx < this.cx ? -1 : 1;
        const aim = clamp(p.cx - this.w / 2 + Math.sin(this.t / 70) * F.sway, 20, right), v = F.speed * fast;
        this.x += clamp(aim - this.x, -v, v);
        this.y += (F.hoverY + Math.sin(this.t / 26) * 6 - this.y) * 0.06;
        if (this.st > F.hover / fast * breath(this)) this.next(this.nextNightMove());
        break;
      }
      case 'rest': // spent, it sinks to the floor of the belfry: the one time the wick can reach it
        this.y += (GY * T - this.h - 1 - this.y) * 0.1;
        if (this.st === 1 && Math.random() < 0.7) this.cry();
        if (this.st > keeperRest(F.rest, true)) this.next('rise');
        break;
      case 'rise': this.y -= 1.5 * fast; if (this.y <= F.hoverY) { this.y = F.hoverY; this.next('hover'); } break;
      case 'flare': // 黑日 flares: it rises burning, what it threw burns away, and a fire it swallowed speaks out of it
        if (this.st === 1) {
          Sfx.play('boss'); G.shake = 10; ring(this.cx, this.y + this.h / 2, 64, ROUTE_FX.devour.color);
          for (const h of G.hazards) { h.life = 0; Particles.burst(h.x + h.w / 2, h.y + h.h / 2, 3, '#ef476f', 1, 12); }
          this.moves = nightMoves(this.form, G.run, this.phaseN); this.moveI = 0; this.beam = null;
          this.sunVoice();
        }
        this.y += (F.hoverY - this.y) * 0.08;
        if (this.st % 3 === 0) Particles.list.push({ x: this.cx + rnd(-20, 20), y: this.y + rnd(0, this.h), vx: rnd(-1, 1), vy: -rnd(0.5, 1.5), life: 26, max: 26, color: pick(['#ef476f', '#ffb347', '#3a0f1c']), grav: 0, size: 2 });
        if (this.st > 70) { this.next('hover'); this.arm(p); }
        break;
      default: if (NIGHT_MOVES[this.state](this, p, L, fast)) this.next(this.thenRest ? 'rest' : 'hover');
    }
    if (this.state !== 'flash') this.beam = null;
    this.x = clamp(this.x, 18, right + 2);
  }
  nextNightMove() { this.thenRest = false; return this.moves[this.moveI++ % this.moves.length]; }
  // 黑日 is made of the fires the wick swallowed: at the start of each phase, one of them speaks out of it
  sunVoice() {
    const f = formInfo('night', this.form); if (!f || !f.voices) return;
    const k = devouredKeepers(G.run)[this.phaseN], line = k ? f.voices[k] : this.phaseN === 0 ? f.voices.self : null;
    if (line) whisper(fmt(line), { follow: this, kind: 'boss', life: 180 });
  }

  // ---- hover, dive, rain dust, summon (from 蛾后) ----
  queenAI(L, p) {
    const fast = this.hp <= this.maxHp / 2 ? 1.3 : 1;
    this.dir = p.cx < this.cx ? -1 : 1;
    switch (this.state) {
      case 'intro': this.y += (56 - this.y) * 0.05; if (this.st > 80) this.next('hover'); break;
      case 'hover': {
        const tx = clamp(p.cx - this.w / 2 + Math.sin(this.t / 50) * 80, 24, L.w * T - 24 - this.w);
        this.x += clamp(tx - this.x, -1.3 * fast, 1.3 * fast); this.y += (56 + Math.sin(this.t / 25) * 14 - this.y) * 0.05;
        if (this.st > 110 / fast) {
          const moths = G.enemies.filter(e => !e.dead && e.type === 'moth').length, r = Math.random();
          this.next(r < 0.42 ? 'dive' : r < 0.75 || moths >= 3 ? 'dust' : 'summon'); this.target = { x: p.cx, y: p.y };
        }
        break;
      }
      case 'dive':
        if (this.st < 30) this.x += rnd(-1, 1);
        else {
          const dx = this.target.x - this.w / 2 - this.x, dy = GY * T - this.h - 2 - this.y, d = Math.hypot(dx, dy) || 1, s = 3.4 * fast;
          if (d < s + 1 || this.st > 100) { this.next('rest'); G.shake = 5; Particles.burst(this.cx, this.y + this.h, 14, '#b89a78', 2, 20); }
          else { this.x += dx / d * s; this.y += dy / d * s; }
        }
        break;
      case 'rest': if (this.st > 50 / fast) this.next('rise'); break;
      case 'rise': this.y -= 1.5; if (this.y <= 56) this.next('hover'); break;
      case 'dust':
        if (this.st % 12 === 0 && this.st <= 60) G.hazards.push({ kind: 'dust', x: this.cx - 4, y: this.y + this.h, w: 8, h: 8, vx: rnd(-0.8, 0.8), vy: 0.5, grav: 0.1, life: 260 });
        if (this.st > 75) this.next('hover');
        break;
      case 'summon':
        if (this.st === 20) for (const s of [-1, 1]) { const m = new Enemy('moth', this.cx + s * 20, this.y + 20, runDiff()); m.baseY = this.y + 30; G.enemies.push(m); }
        if (this.st > 40) this.next('hover');
        break;
    }
  }
  // ---- leap and slam, spit, summon (from 墨王) ----
  kingAI(L, p, sp, g) {
    const fast = this.hp <= this.maxHp / 2 ? 1.35 : 1;
    this.vy += g;
    switch (this.state) {
      case 'intro': this.vx = 0; if (this.st > 70) this.next('walk'); break;
      case 'walk':
        this.dir = p.cx < this.cx ? -1 : 1; this.vx = this.dir * sp * fast;
        if (this.st > 90 / fast) { const r = Math.random(); this.next(r < 0.45 ? 'leap' : r < 0.75 ? 'spit' : 'summon'); }
        break;
      case 'leap':
        if (this.st === 1) { this.vy = -7.8; this.vx = clamp((p.x - this.x) / 50, -3, 3); }
        else if (this.st > 5 && this.onGround) { this.slamWaves(fast); this.next('walk'); }
        break;
      case 'spit':
        this.vx = 0;
        if (this.st % 14 === 0 && this.st <= 42) {
          G.hazards.push({ kind: 'ink', x: this.cx - 4, y: this.y + 4, w: 8, h: 8, vx: clamp((p.x - this.x) / 70, -3.2, 3.2) + rnd(-0.5, 0.5), vy: -5, grav: 0.2, life: 220 });
          Sfx.play('fire');
        }
        if (this.st > 60) this.next('walk');
        break;
      case 'summon':
        this.vx = 0;
        if (this.st === 30 && G.enemies.filter(e => !e.dead && !e.boss).length < 4)
          for (const s of [-1, 1]) { const e = new Enemy('blob', this.cx + s * 24 - 6, this.y + this.h, runDiff()); e.dir = s; e.vy = -3; G.enemies.push(e); }
        if (this.st > 50) this.next('walk');
        break;
    }
    moveX(this, L); moveY(this, L);
  }
  slamWaves(fast) {
    G.shake = 12; Sfx.play('boss');
    for (const s of [-1, 1]) G.hazards.push({ kind: 'wave', x: this.cx - 5, y: GY * T - 12, w: 10, h: 12, vx: s * 2.2 * fast, vy: 0, life: 130 });
    Particles.burst(this.cx, this.y + this.h, 20, '#3b2a5e', 3, 30);
  }
  // ---- drop bells, gust of wind, call bats (from 熄灯人) ----
  snufferAI(L, p) {
    const fast = this.hp <= this.maxHp / 2 ? 1.3 : 1;
    this.dir = p.cx < this.cx ? -1 : 1;
    const hoverY = 46 + Math.sin(this.t / 30) * 10;
    switch (this.state) {
      case 'intro': this.y += (hoverY - this.y) * 0.05; if (this.st > 80) this.next('drift'); break;
      case 'drift':
        this.x += clamp(p.cx - this.w / 2 - this.x, -1, 1) * fast; this.y += (hoverY - this.y) * 0.06;
        if (this.st > 100 / fast) { const r = Math.random(); this.next(r < 0.45 ? 'snuff' : r < 0.75 ? 'gust' : 'bats'); this.marks = [p.cx]; if (fast > 1) this.marks.push(p.cx + (Math.random() < 0.5 ? -64 : 64)); }
        break;
      case 'snuff':
        if (this.st === 50) {
          for (const mx of this.marks) G.hazards.push({ kind: 'bell', x: mx - 14, y: -30, w: 28, h: 26, vx: 0, vy: 1, grav: 0.35, life: 160, landed: 0 });
          Sfx.play('boss');
        }
        if (this.st > 70) this.next('swoop');
        break;
      case 'swoop': this.y += (GY * T - 70 - this.y) * 0.06; if (this.st > 80) this.next('drift'); break;
      case 'gust':
        if (this.st > 20 && this.st < 100) {
          if (p.dashT <= 0 && !G.run.weatherProof) p.vx = clamp(p.vx + this.dir * 0.2, -3, 3);
          if (this.st % 3 === 0) Particles.list.push({ x: this.cx, y: rnd(40, GY * T), vx: this.dir * 3, vy: 0, life: 50, max: 50, color: '#cfe6ff', grav: 0, size: 1 });
        }
        if (this.st > 110) this.next('drift');
        break;
      case 'bats':
        if (this.st === 20 && G.enemies.filter(e => !e.dead && !e.boss).length < 4)
          for (const s of [-1, 1]) { const b = new Enemy('bat', this.cx + s * 18, this.y + 30, runDiff()); b.state = 'fly'; G.enemies.push(b); }
        if (this.st > 40) this.next('drift');
        break;
    }
    this.x = clamp(this.x, 20, L.w * T - 20 - this.w);
  }
  // ---- slams, tendrils, ink rain, swallowing the light (from 墨渊) ----
  abyssAI(L, p, sp, g) {
    const fast = this.hp <= this.maxHp / 2 ? 1.3 : 1;
    this.vy += g; this.dir = p.cx < this.cx ? -1 : 1;
    switch (this.state) {
      case 'intro': this.vx = 0; if (this.st > 90) this.next('creep'); break;
      case 'creep':
        this.vx = this.dir * sp * fast;
        if (this.st > 80 / fast) {
          const r = Math.random();
          this.next(r < 0.3 ? 'tendrils' : r < 0.55 ? 'leap' : r < 0.75 ? 'rain' : fast > 1 && r < 0.88 ? 'eclipse' : 'summon');
        }
        break;
      case 'tendrils':
        this.vx = 0;
        if (this.st === 10) {
          const n = fast > 1 ? 4 : 3;
          for (let i = 0; i < n; i++) G.hazards.push({ kind: 'tendril', x: p.cx - 6 + (i - (n - 1) / 2) * 44, y: GY * T - 40, w: 12, h: 40, vx: 0, vy: 0, life: 90, warn: 45 });
        }
        if (this.st > 80) this.next('creep');
        break;
      case 'leap':
        if (this.st === 1) { this.vy = -6.6; this.vx = clamp((p.x - this.x) / 60, -2.4, 2.4); }
        else if (this.st > 5 && this.onGround) { this.slamWaves(fast); this.next('creep'); }
        break;
      case 'rain':
        this.vx = 0;
        if (this.st % 8 === 0 && this.st <= 64) G.hazards.push({ kind: 'ink', x: clamp(p.cx + rnd(-120, 120), 20, L.w * T - 20), y: -10, w: 8, h: 8, vx: 0, vy: 1, grav: 0.15, life: 200 });
        if (this.st > 80) this.next('creep');
        break;
      case 'eclipse':
        this.vx = 0; G.eclipse = 200;
        this.next('summon');
        break;
      case 'summon':
        this.vx = 0;
        if (this.st === 25 && G.enemies.filter(e => !e.dead && !e.boss).length < 5)
          for (const s of [-1, 1]) { const e = new Enemy(Math.random() < 0.5 ? 'moth' : 'blob', this.cx + s * 30, this.y + this.h, runDiff()); e.vy = -3; G.enemies.push(e); }
        if (this.st > 45) this.next('creep');
        break;
    }
    moveX(this, L); moveY(this, L);
  }
}

// ---- 缪拉's forms and moves (see myraAI) ----
// mist 雾之母 (分火): slow, soft curtains of rain and long rests; 赫尔's umbrella catches what falls on it
// storm 暴雨龙 (吞火): fast charges and dives that break the planks, dizzy for a moment after each; nobody to help
// veil 雨幕织者 (守火): hidden behind the rain and untouchable until the three wind lanterns burn; the star bridges up to them show only in blue fire
const MYRA_FORMS = {
  mist: { hp: 45, w: 22, h: 28, speed: 0.75, hoverY: 60, float: 75, rest: 150, rise: 1.3, moves: ['curtain', 'ring', 'rest'] },
  storm: { hp: 51, w: 30, h: 18, speed: 1.5, hoverY: 44, float: 45, rest: 95, rise: 1.6, moves: ['charge', 'squall', 'dive', 'charge', 'dive'] },
  veil: { hp: 42, w: 22, h: 28, speed: 1.5, hoverY: 46, float: 70, rest: 200, rise: 1.3, keepAway: 120, moves: ['needles', 'weave'] }
};
function rainDrop(x, y, vx, vy) { G.hazards.push({ kind: 'drop', x, y, w: 6, h: 8, vx, vy, life: 420 }); }
function rainNeedle(x, y, vx, vy) { G.hazards.push({ kind: 'needle', x, y, w: 4, h: 12, vx, vy, life: 200 }); }
// each move gets (缪拉, wick, level, how fast: paceOf) and returns true when it is over
const MYRA_MOVES = {
  // a curtain of slow, soft drops across the clearing, with one dry gap near the wick (a lotus leaf also stops them)
  curtain(e, p, L, fast) {
    if (e.st === 1) {
      const gap = clamp(p.cx + rnd(-30, 30), 40, L.w * T - 40);
      for (let x = 24; x < L.w * T - 24; x += 22) if (Math.abs(x - gap) > 28) rainDrop(x + rnd(-3, 3), -10 - rnd(0, 30), 0, 0.85 * fast);
    }
    return e.st > 60;
  },
  // two slow rings of drops spreading out from her: sideways rain, which an umbrella does not stop
  ring(e, p, L, fast) {
    if (e.st === 20 || e.st === 50) for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2 + e.st; rainDrop(e.cx - 3, e.y + e.h / 2, Math.cos(a) * 0.95 * fast, Math.sin(a) * 0.95 * fast + 0.2); }
    return e.st > 75;
  },
  // flies high to the wall away from the wick, drops into the wick's lane there, rears, and rushes across to the other wall
  charge(e, p, L, fast) {
    const W = L.w * T;
    if (e.st === 1) { e.side = p.cx < W / 2 ? 1 : -1; e.rearT = 0; }
    if (!e.rearT) {
      const wx = e.side < 0 ? 22 : W - 22 - e.w;
      e.x += clamp(wx - e.x, -4, 4) * fast; e.y += (16 - e.y) * 0.1; e.dir = e.side;
      if (Math.abs(wx - e.x) < 1 || e.st > 160) { e.rearT = e.st; e.lane = p.y + p.h > (GY - 3) * T ? GY * T - e.h - 2 : (GY - 4) * T - e.h - 4; }
      return false;
    }
    if (e.st - e.rearT < 50) { e.y += (e.lane - e.y) * 0.12; e.dir = -e.side; return false; } // the lane she will run along glows
    e.x += e.dir * 5.2 * fast;
    if (G.frame % 2 === 0) Particles.list.push({ x: e.cx - e.dir * 14, y: e.y + rnd(2, e.h - 2), vx: -e.dir * rnd(0.5, 1.5), vy: rnd(-0.6, 0.2), life: 20, max: 20, color: '#cfe6ff', grav: 0.05, size: 1 });
    if (e.x <= 20 || e.x + e.w >= W - 20) { G.shake = 10; Sfx.play('boom'); Particles.burst(e.cx + e.dir * 14, e.y + e.h / 2, 18, '#cfe6ff', 2.5, 24); e.thenRest = true; return true; }
    return false;
  },
  // rises, follows the wick from above, then crashes straight down through any plank in the way
  dive(e, p, L, fast) {
    if (e.st < 40) { e.y += (14 - e.y) * 0.1; e.x += clamp(p.cx - e.w / 2 - e.x, -2.4, 2.4) * fast; e.diveX = e.x; return false; }
    if (e.st < 64) { e.x = e.diveX + rnd(-1, 1); return false; } // shaking: the moment to get out from under her
    e.y += 6.5 * fast;
    const ty = Math.floor((e.y + e.h) / T);
    for (let tx = Math.floor(e.x / T); tx <= Math.floor((e.x + e.w - 1) / T); tx++) if ([6, 7].includes(L.get(tx, ty))) startCrumble(tx, ty, 'plank');
    if (e.y + e.h >= GY * T - 2) { e.y = GY * T - e.h - 2; G.shake = 12; Sfx.play('boom'); Particles.burst(e.cx, GY * T, 22, '#cfe6ff', 3, 26); e.thenRest = true; return true; }
    return false;
  },
  // fast needles of rain slanting down around the wick
  squall(e, p, L, fast) {
    if (e.st % 8 === 0 && e.st <= 64) rainNeedle(clamp(p.cx + rnd(-110, 110), 20, L.w * T - 20), -20, 0.7, 3.6 * fast);
    return e.st > 70;
  },
  // needles in three columns around the wick, again and again
  needles(e, p, L, fast) {
    if (e.st === 1) e.cols = [-1, 0, 1].map(k => clamp(p.cx + k * 52, 24, L.w * T - 24));
    if (e.st % 24 === 0 && e.st <= 72) for (const x of e.cols) rainNeedle(x + rnd(-4, 4), -20, 0, 2 * fast);
    return e.st > 90;
  },
  // a woven curtain: quicker drops than the mist's, with one gap
  weave(e, p, L, fast) {
    if (e.st === 1) {
      const gap = clamp(p.cx + rnd(-20, 20), 40, L.w * T - 40);
      for (let x = 24; x < L.w * T - 24; x += 20) if (Math.abs(x - gap) > 32) rainDrop(x, -10 - (x % 40), 0, 1.4 * fast);
    }
    return e.st > 70;
  }
};

// ---- 维恩's forms and moves (see wynnAI) ----
// glimmer 微光倒影 (分火): a reflection of light. After every move it holds still for 0.8 s, reaching out, and can be hit.
// char 焦黑噬影 (吞火): a charred copy of the wick that has learned what the wick carries: one move for each relic it copies.
// flawless 无瑕镜灵 (守火): a flawless mirror that follows the wick and cracks the ice under it; nothing reaches it until
//   the four old lamps in the corners burn at once (stomp a lamp to light it; the first lit starts a 15 s clock).
const WYNN_FORMS = {
  glimmer: { hp: 78, w: 14, h: 30, speed: 1.05, hover: 0, keep: 64, drift: 56, open: 48, rage: 1.25, moves: ['flash', 'shards', 'skim'], hesitate: true },
  char: { hp: 90, w: 14, h: 25, speed: 1.5, hover: 0, keep: 36, drift: 34, open: 42, rage: 1.3, walk: true },
  flawless: { hp: 60, w: 20, h: 26, speed: 1.05, hover: 8, keep: 0, drift: 0, open: 200, rage: 1.2, lamps: 4, lampTime: 900, crack: 130 }
};
// the relic each of 焦黑噬影's borrowed moves comes from
const WYNN_COPIES = { kite: 'kite', dew: 'dew', mirror_shard: 'dash' };
function wynnMoves(form, R) {
  if (form !== 'char') return WYNN_FORMS[form].moves;
  const m = ['pounce', 'lunge']; // every wick can jump on things and run at them
  if (R && R.stats.fire) m.push('spit'); // it learned fire from the wick
  for (const id of R ? R.relics : []) if (WYNN_COPIES[id] && !m.includes(WYNN_COPIES[id])) m.push(WYNN_COPIES[id]);
  if (R && R.stats.dash && !m.includes('dash')) m.push('dash');
  return m;
}
// the ice of 维恩's lake closes again: every cracked or broken piece of the mirror floor is whole
function healMirror(L) {
  for (const c of G.crumbles) if (c.kind === 'mirror') { if (c.gone) L.set(c.tx, c.ty, 19); c.done = true; }
  G.crumbles = G.crumbles.filter(c => !c.done);
}
// each move gets (维恩, wick, level, speed-up below half health), sets thenOpen if he holds still after it, and returns true when over
const WYNN_MOVES = {
  // ---- 微光倒影 ----
  // 镜光: he turns his hand mirror on the height the wick is at; a thin line shows where, then the light runs along it to the wall
  flash(e, p, L, fast) {
    const W = L.w * T, warn = Math.round(42 / fast);
    if (e.st === 1) {
      e.dir = p.cx < e.cx ? -1 : 1;
      const y = clamp(Math.round(p.y + p.h / 2) - 3, 24, GY * T - 8);
      e.beam = { y, x0: e.dir > 0 ? e.x + e.w : 18, x1: e.dir > 0 ? W - 18 : e.x, live: false };
      Sfx.play('whisper');
    }
    const b = e.beam;
    if (e.st === warn) { b.live = true; Sfx.play('zap'); G.shake = Math.max(G.shake, 3); }
    if (b.live) {
      if (aabb({ x: b.x0, y: b.y - 1, w: b.x1 - b.x0, h: 8 }, p) && p.hurt(1)) { p.vy = -3.5; p.vx = e.dir * 2; }
      if (G.frame % 2 === 0) Particles.list.push({ x: rnd(b.x0, b.x1), y: b.y + rnd(0, 6), vx: e.dir * rnd(0.5, 1.5), vy: 0, life: 14, max: 14, color: '#fff8e0', grav: 0, size: 1 });
    }
    if (e.st >= warn + 22) { e.beam = null; e.thenOpen = true; return true; }
    return false;
  },
  // 碎镜雨: he throws his mirror up; it breaks over the wick into slow-falling shards (a slab or 赫尔's umbrella stops them)
  shards(e, p, L, fast) {
    if (e.st === 1) { e.dir = p.cx < e.cx ? -1 : 1; Sfx.play('whisper'); }
    if (e.st === 24) {
      Sfx.play('clink'); Sfx.play('zap');
      const n = fast > 1 ? 9 : 7, W = L.w * T;
      for (let i = 0; i < n; i++) {
        const x = clamp(p.cx + (i - (n - 1) / 2) * 30 + rnd(-5, 5), 22, W - 28);
        G.hazards.push({ kind: 'shard', x, y: -12 - (i % 3) * 22, w: 6, h: 9, vx: 0, vy: 1.3 * fast, life: 360 });
      }
    }
    if (e.st > 66) { e.thenOpen = true; return true; }
    return false;
  },
  // 掠影: he skims across the ice at the wick and a little past it, afterimages trailing behind
  skim(e, p, L, fast) {
    const W = L.w * T;
    if (e.st === 1) { e.dir = p.cx < e.cx ? -1 : 1; e.goal = clamp(p.cx + e.dir * 56 - e.w / 2, 20, W - 20 - e.w); }
    if (e.st < Math.round(28 / fast)) { e.shiver = 1; return false; } // gathering himself: the moment to get out of the way
    e.shiver = 0;
    const v = 4.4 * fast, dx = e.goal - e.x;
    e.x += clamp(dx, -v, v);
    if (Math.abs(dx) <= v) { e.thenOpen = true; return true; }
    return false;
  },
  // ---- 焦黑噬影 ----
  // 扑: a leap at the wick; landing on the ice it sends two dark waves out along it
  pounce(e, p, L, fast) {
    if (e.st === 1) { e.vy = -6.8; e.vx = clamp((p.cx - e.cx) / 38, -3.6, 3.6) * fast; e.dir = Math.sign(e.vx) || e.dir; Sfx.play('jump'); }
    e.vy += GRAV; moveX(e, L); moveY(e, L);
    if (e.st > 5 && e.onGround) { e.vx = 0; if (e.y + e.h > GY * T - 4) e.slamWaves(fast); else Sfx.play('stomp'); e.thenOpen = true; return true; }
    return false;
  },
  // 噬: low and fast along the ice, all the way to the wall; it hits the wall hard and has to shake itself
  lunge(e, p, L, fast) {
    if (e.st === 1) e.dir = p.cx < e.cx ? -1 : 1;
    e.vy += GRAV;
    if (e.st < Math.round(24 / fast)) { e.vx = 0; e.shiver = 1; moveY(e, L); return false; }
    e.shiver = 0; e.vx = e.dir * 4.2 * fast; moveX(e, L); moveY(e, L);
    if (G.frame % 2 === 0) Particles.list.push({ x: e.cx - e.dir * 6, y: e.y + rnd(2, e.h - 2), vx: -e.dir * rnd(0.4, 1.2), vy: rnd(-0.4, 0.2), life: 18, max: 18, color: '#3a1f2a', grav: 0, size: 2 });
    if (e.hitWall || e.st > 240) { e.vx = 0; G.shake = 8; Sfx.play('boom'); Particles.burst(e.cx + e.dir * 8, e.y + e.h / 2, 14, '#ef476f', 2, 20); e.thenOpen = true; return true; }
    return false;
  },
  // 吐火 (from the wick's 火种): three dark fireballs in a fan
  spit(e, p, L, fast) {
    e.vx = 0; e.vy += GRAV; moveY(e, L);
    if (e.st === 1) e.dir = p.cx < e.cx ? -1 : 1;
    if (e.st === 18 || (fast > 1 && e.st === 36)) {
      const dx = p.cx - e.cx, dy = p.cy - (e.y + 6), d = Math.hypot(dx, dy) || 1;
      for (const a of [-0.24, 0, 0.24]) {
        const c = Math.cos(a), sn = Math.sin(a);
        G.hazards.push({ kind: 'cinder', x: e.cx - 4, y: e.y + 2, w: 8, h: 8, vx: (dx * c - dy * sn) / d * 2.3, vy: (dx * sn + dy * c) / d * 2.3, life: 220 });
      }
      Sfx.play('fire');
    }
    return e.st > 52;
  },
  // 纸风筝 (copied): a high leap, a long glide after the wick, then straight down
  kite(e, p, L, fast) {
    if (e.st === 1) { e.vy = -8.2; e.vx = 0; Sfx.play('djump'); }
    const hang = e.st > 26, drop = e.st > 26 + Math.round(86 / fast);
    if (drop) { e.vx = 0; e.vy = 7.2; e.gliding = false; }
    else if (hang) { e.gliding = true; e.vy = Math.min(e.vy + 0.06, 0.45); e.vx = clamp(e.vx + Math.sign(p.cx - e.cx) * 0.08, -1.8 * fast, 1.8 * fast); }
    else e.vy += GRAV;
    moveX(e, L); moveY(e, L);
    if (e.st > 5 && e.onGround) { e.vx = 0; e.gliding = false; if (drop && e.y + e.h > GY * T - 4) e.slamWaves(fast); else Sfx.play('stomp'); e.thenOpen = true; return true; }
    return false;
  },
  // 冷露瓶 (copied): it throws the bottle up, and cold dew rains down around the wick
  dew(e, p, L, fast) {
    e.vx = 0; e.vy += GRAV; moveY(e, L);
    if (e.st === 20) {
      Sfx.play('boing');
      for (let i = 0; i < 9; i++) G.hazards.push({ kind: 'drop', x: e.cx - 3, y: e.y, w: 6, h: 8, vx: (p.cx - e.cx) / 95 + (i - 4) * 0.26, vy: -4.4 - rnd(0, 0.8), grav: 0.1, life: 320 });
    }
    return e.st > 46;
  },
  // 裂镜片 (copied), or a plain dash: through the air at the wick. With the shard it leaves its own image behind,
  // and that image throws the wick's fireballs back at it.
  dash(e, p, L, fast) {
    const go = Math.round(20 / fast);
    if (e.st === 1) { e.dir = p.cx < e.cx ? -1 : 1; e.face = e.dir; }
    if (e.st < go) { e.vx = 0; e.shiver = 1; e.vy += GRAV; moveY(e, L); return false; }
    if (e.st === go) { e.shiver = 0; Sfx.play('dash'); if (e.mirrorDash) leaveMirror(e); }
    e.vx = e.dir * 6 * fast; e.vy = 0; moveX(e, L);
    if (e.hitWall || e.st > go + 26) { e.vx = 0; e.thenOpen = true; return true; }
    return false;
  }
};

// ---- 原初长夜's shapes and moves (see nightAI) ----
// starless 无星之夜 (分火): it puts out, one by one, the lamps the companions became, and they light them again; it floods
//   the floor with the dark, where only a lit lamp stands above it; the stars it swallowed fall, and burn away near a lamp
// black_sun 黑日 (吞火): made of every fire the wick swallowed; three phases of dark fire, each with more of what it swallowed
// still 凝时之夜 (守火): it stops time. Spears of frozen time hang over the belfry, except under the one or two murals of
//   阿诺's that light up: the only safe places to stand when time moves again
const NIGHT_FORMS = {
  starless: { hp: 54, w: 34, h: 32, speed: 0.9, sway: 70, hoverY: 48, hover: 60, rest: 170, rage: 1.25, moves: ['snuff', 'stars', 'snuff', 'flood'] },
  black_sun: { hp: 48, w: 36, h: 36, speed: 1.1, sway: 90, hoverY: 56, hover: 50, rest: 120, rage: 1.2, phases: 3 },
  still: { hp: 66, w: 30, h: 30, speed: 0.8, sway: 50, hoverY: 50, hover: 66, rest: 190, rage: 1.2, moves: ['drip', 'hand', 'freeze'] }
};
// 黑日's moves: its own dark fire, and one move for each keeper's fire it swallowed, one more of them each phase
const SUN_MOVE = { lamplighter: 'sweep', rain_weaver: 'downpour', mirror_smith: 'flash' };
function nightMoves(form, R, phase) {
  if (form !== 'black_sun') return NIGHT_FORMS[form].moves;
  const m = ['corona', ...devouredKeepers(R).map(k => SUN_MOVE[k]).slice(0, phase + 1)];
  if (phase >= 1) m.splice(1, 0, 'spiral');
  if (phase >= 2) m.push('corona');
  m.push('burnout');
  return m;
}
function sunfire(x, y, vx, vy) { G.hazards.push({ kind: 'sunfire', x: x - 4, y: y - 4, w: 8, h: 8, vx, vy, life: 320 }); }

// ---- 无星之夜's lamps: platforms of light (in G.platforms, with a lamp). level.js puts up the three stands, dark; the
// companions become their flames when the night rises (main.js). A stand nobody became waits for the wick's own fire.
const NIGHT_LAMP = { relight: 200, cool: 80, reach: 46 }; // frames until a companion lights its lamp again; frames before the
// wick can; how near a lit lamp a falling star burns away
const nightLamps = () => G.platforms.filter(pl => pl.lamp);
const lampBowl = pl => ({ x: pl.x + pl.w / 2 - 10, y: pl.y - 16, w: 20, h: 24 });
const nearLitLamp = (x, y, r) => nightLamps().some(pl => pl.lamp.lit && Math.abs(pl.x + pl.w / 2 - x) < r + pl.w / 2 - 16 && Math.abs(pl.y - 6 - y) < r);
function lightLamp(pl, by) {
  const l = pl.lamp; if (l.lit) return;
  Object.assign(l, { lit: true, hand: 0, dark: 0, cool: 0 });
  const col = l.owner ? ROUTE_FX.share.color : flameNow(), cx = pl.x + pl.w / 2;
  Sfx.play('heal'); ring(cx, pl.y - 4, 30, col); Particles.burst(cx, pl.y - 6, 16, col, 2, 26);
  const f = formInfo('night', 'starless'), line = by && f && f.relight && f.relight[by];
  if (line) whisper(fmt(line), { at: { x: cx, y: pl.y - 22 }, kind: 'ally', life: 160 });
}
function snuffLamp(pl) {
  const l = pl.lamp, cx = pl.x + pl.w / 2;
  Object.assign(l, { lit: false, hand: 0, dark: 0, cool: NIGHT_LAMP.cool });
  Sfx.play('snuff'); G.shake = Math.max(G.shake, 4); Particles.burst(cx, pl.y - 6, 18, '#2a2140', 1.6, 30);
  if (G.player && G.player.riding === pl) G.player.riding = null;
}
// every frame: a companion lights its own lamp again a while after the night put it out; the wick lights any dark one it touches
function updateNightLamps(p) {
  for (const pl of nightLamps()) {
    const l = pl.lamp;
    if (l.lit) continue;
    if (l.cool > 0) l.cool--;
    if (l.owner && G.lampsAwake && ++l.dark >= NIGHT_LAMP.relight) lightLamp(pl, l.owner);
    else if (l.cool <= 0 && p && aabb(p, lampBowl(pl)) && G.lampsAwake) lightLamp(pl, null);
  }
}
// the dark pouring over the floor (the 'flood' move): it comes in from both walls, stands, and drains away
const FLOOD = { h: 20, rise: 60, hold: 130, ebb: 40 };
function updateFlood(p) {
  const f = G.flood; if (!f) return;
  f.t++;
  const end = FLOOD.rise + FLOOD.hold;
  if (f.t >= end + FLOOD.ebb) { G.flood = null; return; }
  f.k = f.t < FLOOD.rise ? f.t / FLOOD.rise : f.t < end ? 1 : 1 - (f.t - end) / FLOOD.ebb;
  f.reach = G.level.w * T / 2 * clamp(f.t / (FLOOD.rise * 0.7), 0, 1);
  const top = GY * T - FLOOD.h * f.k, W = G.level.w * T;
  if (G.frame % 3 === 0) Particles.list.push({ x: rnd(0, W), y: top + 2, vx: rnd(-0.2, 0.2), vy: -rnd(0.2, 0.6), life: 24, max: 24, color: pick(['#2a2140', '#4a3d66', '#8e84b8']), grav: 0, size: 1 });
  if (!p || p.y + p.h < top + 3 || (p.cx > f.reach && p.cx < W - f.reach) || p.vy < 0) return;
  p.hurt(1); // the dark throws the wick back up, burning cold
  Object.assign(p, { vy: -6.2, onGround: false, jumping: false, coyote: 0, pounding: false, riding: null });
  p.airJumps = G.run.stats.jumps - 1;
  Particles.burst(p.cx, p.y + p.h, 10, '#4a3d66', 1.6, 20);
}
// 凝时之夜: time stands still. The night and everything it threw hang where they are; only the wick moves.
const TIME_STOP = 170;
function stopTime(p, L, fast) {
  const ms = L.murals.filter(m => m.still), mid = m => m.x + 28;
  if (!ms.length) return;
  const near = ms.filter(m => Math.abs(mid(m) - p.cx) > 50 && Math.abs(mid(m) - p.cx) < 220), first = pick(near.length ? near : ms);
  const safe = fast > 1 ? [first] : [first, pick(ms.filter(m => m !== first))]; // below half health only one
  for (const m of ms) m.safe = safe.includes(m);
  for (let x = 22; x < L.w * T - 26; x += 12) {
    if (safe.some(m => Math.abs(x + 2 - mid(m)) < 30)) continue;
    G.hazards.push({ kind: 'spear', x, y: 22 + ((x * 7) % 5) * 9, w: 4, h: 16, vx: 0, vy: 0, life: 420 });
  }
  G.timeStop = TIME_STOP; Sfx.play('stop'); G.shake = 4;
  const R = G.run, f = formInfo('night', 'still');
  if (!R.stopTold && f && f.freeze) { R.stopTold = true; whisper(fmt(f.freeze), { follow: p, kind: 'hint', life: 210 }); }
}
function updateTimeStop() {
  if (!(G.timeStop > 0) || --G.timeStop > 0) return;
  for (const h of G.hazards) if (h.kind === 'spear') h.vy = 8; // time moves again, and every spear falls at once
  Sfx.play('resume'); G.shake = 6;
}

function updateNight(p) { updateTimeStop(); updateFlood(p); updateNightLamps(p); }

// each move gets (原初长夜, wick, level, speed-up below half health), sets thenRest if it is spent after it, and returns true when over
const NIGHT_MOVES = {
  // ---- 无星之夜 ----
  // 掐灯: a hand of night comes down over the lit lamp nearest the wick; the lamp shivers, then goes out under it
  snuff(e, p, L, fast) {
    if (e.st === 1) {
      const lit = nightLamps().filter(pl => pl.lamp.lit), d = pl => Math.abs(pl.x + pl.w / 2 - p.cx);
      e.target = lit.sort((a, b) => d(a) - d(b))[0] || null;
      if (!e.target) return true; // nothing left burning
      Sfx.play('whisper');
    }
    const pl = e.target, warn = Math.round(64 / fast);
    if (!pl || !pl.lamp.lit) return true; // lit again by someone, or already out
    e.x += clamp(pl.x + pl.w / 2 - e.w / 2 - e.x, -2.2, 2.2);
    pl.lamp.hand = Math.min(1, e.st / warn);
    if (e.st >= warn) {
      snuffLamp(pl);
      const f = formInfo('night', e.form); if (f && f.snuffed && Math.random() < 0.5) whisper(fmt(pick(f.snuffed)), { follow: e, kind: 'night', life: 140 });
      return true;
    }
    return false;
  },
  // 坠星: the stars it swallowed fall again, slowly, as cold dark sparks; near a lit lamp they burn away
  stars(e, p, L, fast) {
    const n = fast > 1 ? 9 : 6, every = 14;
    if (e.st % every === 0 && e.st <= every * n) G.hazards.push({ kind: 'star', x: clamp(p.cx + rnd(-130, 130), 24, L.w * T - 30), y: -8 - rnd(0, 16), w: 7, h: 7, vx: rnd(-0.25, 0.25), vy: 0.95 * fast, life: 360 });
    return e.st > every * n + 24;
  },
  // 长夜漫地: the dark pours in over the floor from both walls; only the lamps stand above it. Then the night is spent.
  flood(e, p, L, fast) {
    if (e.st === 1) {
      const lamps = nightLamps();
      if (!lamps.some(pl => pl.lamp.lit)) for (const pl of lamps) if (pl.lamp.owner) lightLamp(pl, pl.lamp.owner); // they will not leave the wick in the dark
      if (!lamps.some(pl => pl.lamp.lit)) { e.thenRest = true; return true; } // nowhere to stand: it does not
      G.flood = { t: 0, k: 0, reach: 0 }; Sfx.play('drone'); G.shake = 4;
      const R = G.run, f = formInfo('night', e.form);
      if (!R.floodTold && f && f.flood) { R.floodTold = true; whisper(fmt(f.flood), { follow: p, kind: 'hint', life: 200 }); }
    }
    if (G.flood) return false;
    e.thenRest = true; return true;
  },
  // ---- 黑日 ----
  // 日冕: two rings of dark fire spread out from it, the second turned half a step
  corona(e, p, L, fast) {
    if (e.st === 20 || e.st === 46) {
      const n = 12, off = e.st === 46 ? 0.5 : 0;
      for (let i = 0; i < n; i++) { const a = (i + off) / n * Math.PI * 2; sunfire(e.cx, e.y + e.h / 2, Math.cos(a) * 1.25 * fast, Math.sin(a) * 1.25 * fast); }
      Sfx.play('fire');
    }
    return e.st > 66;
  },
  // 旋火: a turning spiral of dark fire
  spiral(e, p, L, fast) {
    if (e.st === 1) e.spin = rnd(0, Math.PI * 2);
    if (e.st % 6 === 0 && e.st <= 84) {
      e.spin += 0.42;
      for (const s of [0, Math.PI]) sunfire(e.cx, e.y + e.h / 2, Math.cos(e.spin + s) * 1.4 * fast, Math.sin(e.spin + s) * 1.4 * fast);
      if (e.st % 18 === 0) Sfx.play('fire');
    }
    return e.st > 100;
  },
  // 横扫 (赫尔's fire, swallowed): a wall of his lamp-fire runs along the floor from one wall to the other, from both below half health
  sweep(e, p, L, fast) {
    const W = L.w * T;
    if (e.st === 1) e.fromRight = p.cx < W / 2; // it starts from the wall farther from the wick
    const go = (k, right) => {
      if (e.st !== k) return;
      G.hazards.push({ kind: 'sweep', x: right ? W - 32 : 20, y: GY * T - 20, w: 12, h: 20, vx: (right ? -1 : 1) * 3.2 * fast, vy: 0, warn: 30, life: 260 });
      Sfx.play('fire');
    };
    go(1, e.fromRight); if (fast > 1) go(60, !e.fromRight);
    return e.st > (fast > 1 ? 90 : 50);
  },
  // 骤雨 (缪拉's rain, swallowed): a curtain of black rain with one gap in it, then needles round the wick
  downpour(e, p, L, fast) {
    const W = L.w * T;
    if (e.st === 1) {
      const gap = clamp(p.cx + rnd(-40, 40), 40, W - 40);
      for (let x = 24; x < W - 24; x += 22) if (Math.abs(x - gap) > 30) G.hazards.push({ kind: 'drop', dark: true, x: x + rnd(-3, 3), y: -10 - rnd(0, 30), w: 6, h: 8, vx: 0, vy: 1.2 * fast, life: 420 });
      Sfx.play('wave');
    }
    if (e.st >= 80 && e.st <= 120 && e.st % 10 === 0) G.hazards.push({ kind: 'needle', dark: true, x: clamp(p.cx + rnd(-90, 90), 20, W - 20), y: -20, w: 4, h: 12, vx: 0, vy: 3.4 * fast, life: 200 });
    return e.st > 128;
  },
  // 镜光 (维恩's light, swallowed): a line across the whole belfry at the wick's height, then the light runs along it; twice
  flash(e, p, L, fast) {
    const W = L.w * T, warn = Math.round(46 / fast), len = warn + 26, n = fast > 1 ? 3 : 2;
    const i = Math.floor((e.st - 1) / len), k = (e.st - 1) % len;
    if (i >= n) { e.beam = null; return true; }
    if (k === 0) { e.beam = { y: clamp(Math.round(p.y + p.h / 2) - 3, 24, GY * T - 8), x0: 18, x1: W - 18, live: false, sun: true }; Sfx.play('threat'); }
    const b = e.beam; if (!b) return false;
    if (k === warn) { b.live = true; Sfx.play('zap'); G.shake = Math.max(G.shake, 3); }
    if (b.live) {
      if (aabb({ x: b.x0, y: b.y - 1, w: b.x1 - b.x0, h: 8 }, p) && p.hurt(1)) p.vy = -3.5;
      if (G.frame % 2 === 0) Particles.list.push({ x: rnd(b.x0, b.x1), y: b.y + rnd(0, 6), vx: rnd(-1, 1), vy: 0, life: 14, max: 14, color: '#ffd0dc', grav: 0, size: 1 });
    }
    if (k === len - 1) e.beam = null;
    return false;
  },
  // 燃尽: it gathers everything it has left and throws it out in one great ring; then it falls, spent
  burnout(e, p, L, fast) {
    if (e.st < 34) { e.shiver = 1; if (e.st % 3 === 0) Particles.list.push({ x: e.cx + rnd(-30, 30), y: e.y + e.h / 2 + rnd(-30, 30), vx: 0, vy: 0, life: 12, max: 12, color: '#ef476f', grav: 0, size: 2 }); return false; }
    e.shiver = 0;
    if (e.st === 34) {
      for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; sunfire(e.cx, e.y + e.h / 2, Math.cos(a) * 1.6, Math.sin(a) * 1.6); }
      G.shake = 8; Sfx.play('boom'); ring(e.cx, e.y + e.h / 2, 50, '#ef476f');
    }
    if (e.st > 54) { e.thenRest = true; return true; }
    return false;
  },
  // ---- 凝时之夜 ----
  // 滴漏: drops of stopped time leak out of the air in three columns round the wick, again and again
  drip(e, p, L, fast) {
    if (e.st === 1) e.cols = [-1, 0, 1].map(k => clamp(p.cx + k * 52, 24, L.w * T - 24));
    if (e.st % 20 === 0 && e.st <= 80) for (const x of e.cols) G.hazards.push({ kind: 'tdrop', x: x - 2 + rnd(-3, 3), y: -12, w: 5, h: 8, vx: 0, vy: 1.7 * fast, life: 260 });
    return e.st > 96;
  },
  // 指针: the stopped clock's hand falls where the wick stands; a pale line shows where, first
  hand(e, p, L, fast) {
    const every = Math.round(50 / fast), n = fast > 1 ? 3 : 2;
    if ((e.st - 1) % every === 0 && e.st <= every * n) {
      G.hazards.push({ kind: 'hand', x: clamp(Math.round(p.cx) - 4, 24, L.w * T - 30), y: -72, w: 8, h: 64, vx: 0, vy: 0, warn: 36, life: 200 });
      Sfx.play('clink');
    }
    return e.st > every * n + 40;
  },
  // 凝时: time stops; when it moves again the spears fall; then the night is spent (it waits out the stop in place)
  freeze(e, p, L, fast) {
    if (e.st === 1) { stopTime(p, L, fast); return false; }
    if (G.timeStop > 0 || G.hazards.some(h => h.kind === 'spear')) return false;
    for (const m of L.murals) m.safe = false;
    e.thenRest = true; return true;
  }
};
