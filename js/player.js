'use strict';
// ---- the wick: its flame is its life ----
class Player {
  constructor(x, y, S) {
    const w = S.tiny ? 8 : 10, h = S.tiny ? 11 : 14;
    Object.assign(this, { x, y: y - h, w, h, vx: 0, vy: 0, face: 1, onGround: false, coyote: 0, jumpBuf: 0, airJumps: 0, jumping: false,
      inv: 60, dashT: 0, dashInv: 0, dashCd: 0, dashN: S.dashes, rushT: 0, fireCd: 0, wall: 0, combo: 0, groundT: 0, dropT: 0, dropThrough: false, squash: 0, gliding: false, walkT: 0,
      atk: null, atkBuf: 0, holdT: 0, chain: 0, chainT: 0, edgeT: 0, snipT: 0, hurtT: 0, zip: null, stepped: false, beats: 0, beatT: 0, chimeUps: 0, // the weapon in its hand (weapons.js)
      streak: 0, streakT: 0, streakMax: 1, streakPop: 0, heat: 0, heatT: 0, rageT: 0, drawT: 0, sureT: 0, ramT: 0, runT: 0, decoyCd: 0, aim: null, aimT: 0, swallowN: 0, // 连击, and what the cards keep count of (gifts.js)
      vigor: vigorMax(G.run), vigorT: 0, spent: false, vigorFade: 0, vigorShake: 0, fizzles: 0, strokeAgo: 99, // 气力, what a strike costs (vigor.js)
      pounding: false, poundHang: 0, riding: null, inVent: false, boostT: 0, boostLv: 0, hitWall: 0, gdir: 1, apex: 0 });
    this.apex = this.y; // the highest it has been since it last pushed off (天降)
    this.safe = { x: this.x, y: this.y }; this.trail = []; this.bladeHit = new Set();
  }
  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }
  update(L) {
    const S = G.run.stats, R = G.run, I = Input, B = G.biome;
    const ax = (I.down.left ? -1 : 0) + (I.down.right ? 1 : 0);
    this.checkFlip(L); const gd = this.gdir; // 1, or -1 inside a reflection of the lake, where the wick falls up
    if (I.pressed.jump) this.jumpBuf = 6; else if (this.jumpBuf > 0) this.jumpBuf--; // jump buffer: 0.1 s
    if (this.onGround) { // coyote time: 0.1 s
      this.coyote = 6; this.airJumps = S.jumps - 1; this.groundT++;
      if (this.combo && this.groundT > (wayLv(R, 'stomp') ? WAY_FX.grace : 0)) comboOver(this); // 借势: a chain of stomps survives a short touch of the ground
    } else { this.groundT = 0; if (this.coyote > 0) this.coyote--; }
    if (this.onGround || this.vy * gd <= 0) this.apex = this.y;
    if (useStand(this)) I.pressed.down = false; // (armory.js)
    if (I.pressed.down && this.onGround && gd > 0 && (this.riding || tilesUnder(this, L).some(t => isOneWay(t.v)))) { this.dropT = 10; this.riding = null; }
    else if (S.pound && I.pressed.down && !this.onGround && !this.pounding && this.dashT <= 0 && !I.down.fire && !this.atk) {
      this.pounding = true; this.poundHang = 7; this.vx = 0; this.vy = 0; Sfx.play('dash');
    }
    this.dropThrough = this.dropT > 0; if (this.dropT > 0) this.dropT--;

    if (this.dashCd > 0) this.dashCd--; else this.dashN = S.dashes;
    if (this.dashInv > 0) this.dashInv--;
    if (I.pressed.dash && S.dash && this.dashN > 0 && this.dashT <= 0 && !this.pounding) {
      this.atk = null; this.zip = null; this.holdT = 0; // a dash breaks off whatever the weapon was doing
      this.dashT = S.dashLen; this.dashInv = Math.round(S.dashLen * R.invulnMult); this.dashN--; this.dashCd = S.dashCd; this.bladeHit.clear(); Sfx.play('dash');
      Particles.burst(this.cx, this.cy, 8, flameNow(), 1.5, 20, 0);
      if (S.comet) cometTail(this);
      if (S.mirrorDash) leaveMirror(this); // 裂镜片: a mirror image stays where the dash began
      dashBegins(this); // (gifts.js)
    }
    if (this.onGround) this.stepped = false;
    if (this.zip) zipAlong(this); // 灯钩 pulls it along
    else if (this.pounding) {
      this.vx = 0;
      if (this.poundHang > 0) { this.poundHang--; this.vy = 0; } else this.vy = 8 * gd;
      if (G.frame % 2 === 0) this.trail.push({ x: this.x, y: this.y, life: 10 });
    } else if (this.dashT > 0) {
      this.dashT--; this.vy = 0; this.vx = this.face * 4.6; if (this.aim) homeIn(this); // 瞬踏
      this.trail.push({ x: this.x, y: this.y, life: 14 });
      if (S.ember && this.dashT % 2 === 0) layFire(this.x, this.y + this.h - 10, 150);
      if (this.dashT === 0) { this.vx = this.face * S.speed; if (wayLv(R, 'dash')) this.rushT = WAY_FX.rush; dashEnds(this); } // 余势
    } else {
      const frozenUnder = this.onGround && tilesUnder(this, L).some(t => t.v === 12 || t.v === 17);
      const slip = this.onGround && (B.slip || frozenUnder);
      const acc = this.onGround ? (slip ? 0.07 : 0.22) : 0.16 * R.airControl;
      if (ax) {
        const turning = this.vx !== 0 && Math.sign(this.vx) !== ax;
        this.vx += ax * (acc + (turning && this.onGround && !slip ? 0.18 : 0)); if (!this.atk) this.face = ax;
      } else { this.vx *= this.onGround ? (slip ? 0.975 : 0.78) : (R.airControl > 1 ? 0.9 : 0.95); if (Math.abs(this.vx) < 0.04) this.vx = 0; }
      const m = S.speed * (this.boostT > 0 ? 1 + 0.08 * Math.min(this.boostLv, 4) : 1) * (this.rushT > 0 ? WAY_FX.rushSpeed : 1)
        * (this.onGround && this.atk ? this.atk.M.slow || 0.6 : this.holdT > 12 ? 0.75 : 1); // a blow is struck from firm feet
      if (this.vx > m) this.vx = Math.max(m, this.vx * 0.92); else if (this.vx < -m) this.vx = Math.min(-m, this.vx * 0.92);

      this.wall = 0;
      if (S.wallJump && !this.onGround) {
        const t0 = Math.floor((this.y + 2) / T), t1 = Math.floor((this.y + this.h - 2) / T);
        const lx = Math.floor((this.x - 1) / T), rx = Math.floor((this.x + this.w + 1) / T);
        for (let ty = t0; ty <= t1; ty++) { if (L.solid(lx, ty)) this.wall = -1; if (L.solid(rx, ty)) this.wall = 1; }
      }
      if (this.jumpBuf > 0) {
        if (this.coyote > 0) { this.doJump(S.jumpVel); Sfx.play('jump'); }
        else if (this.wall) {
          this.vy = -S.jumpVel * 0.95 * gd; this.vx = -this.wall * 2.6; this.face = -this.wall; this.jumpBuf = 0; this.jumping = true;
          Sfx.play('jump'); Particles.burst(this.wall > 0 ? this.x + this.w : this.x, this.cy, 6, '#f3e6c8', 1.2, 15); airGifts(this);
        } else if (this.airJumps > 0) {
          this.airJumps--; this.doJump(S.jumpVel * 0.9); Sfx.play('djump'); ring(this.cx, this.y + this.h, 10, flameNow()); airGifts(this); swallowJump(this);
        }
      }
      // everything below measures "up" and "down" along the wick's own gravity (gd)
      if (this.jumping && !I.down.jump && this.vy * gd < -2) { this.vy = -2 * gd; this.jumping = false; } // let go early, fall early
      if (this.vy * gd >= 0) this.jumping = false;
      let g = GRAV * B.grav;
      if (this.vy * gd > 0) g *= 1.15 * S.fall; else if (Math.abs(this.vy) < 1.2 && I.down.jump) g *= 0.55;
      this.vy += g * gd;
      let maxFall = 6.5 * S.fall;
      const glide = S.glide && I.down.jump && this.vy * gd > 0 && !this.onGround;
      if (glide && !this.gliding) Sfx.play('glide');
      this.gliding = glide;
      if (this.gliding) {
        maxFall = 0.8;
        if (S.dustGlide && G.frame % 4 === 0) G.flames.push({ x: this.x + rnd(-14, 14), y: this.y + this.h, w: 10, h: 10, vy: 2.4, life: 70 }); // 火羽: a rain of fire
      }
      if (this.wall && ax === this.wall && this.vy * gd > 0) maxFall = 1.4;
      if (S.hover && this.atk && !this.atk.M.dive && !this.atk.M.pogo) maxFall = Math.min(maxFall, 0.45); // 轻烟
      if (this.vy * gd > maxFall) this.vy = gd * Math.max(maxFall, this.vy * gd - 0.8);
      this.inVent = false;
      for (const v of G.vents) if (aabb(this, v)) { this.vy = Math.max(this.vy - 0.85, -4); this.inVent = true; }
    }

    if (this.fireCd > 0) this.fireCd--;
    updateWeapon(this);

    moveX(this, L);
    const wasGround = this.onGround, vyBefore = this.vy, prevBottom = this.y + this.h;
    moveY(this, L);
    if (this.onGround) this.riding = null; else landOnPlatforms(this, prevBottom);
    if (this.onGround && !wasGround && !this.pounding) landGifts(this, (this.y - this.apex) * gd); // 弹簧靴
    if (this.onGround && !wasGround && vyBefore * gd > 3) { this.squash = 6; Particles.burst(this.cx, gd > 0 ? this.y + this.h : this.y, 4, '#a99f8a', 1, 12); }
    if (this.hitHead) bumpTile(L, this.hitHead.tx, this.hitHead.ty, false);
    if (this.onGround && Math.abs(this.vx) > 0.3) this.walkT++;
    this.emitEmbers(ax);

    if (this.onGround) {
      const under = tilesUnder(this, L);
      if (!wasGround && vyBefore * gd > 3 && !this.pounding && !under.some(t => t.v === 8 || t.v === 18)) {
        // Tile 6 is an ice slab at the lake and a plank elsewhere, as in drawTiles.
        const wood = under.some(t => t.v === 7 || (t.v === 6 && !B.mirror));
        const ice = under.some(t => t.v === 17 || t.v === 19 || FROZEN[t.v] || (B.mirror && (t.v === 6 || (t.v === 1 && gd < 0))));
        Sfx.play(wood ? 'landWood' : ice ? 'landIce' : 'land', this.cx, Math.min(1, vyBefore * gd / 6));
      }
      for (const t of under) if (FROZEN[t.v]) addHeat(L, t.tx, t.ty, 1 / 6); // the wick's warmth seeps into frozen wax
      if (this.pounding) this.poundLand(L, under);
      for (const t of under) if (t.v === 7) startCrumble(t.tx, t.ty, 'plank'); else if (t.v === 18) shatterFalse(L, t.tx, t.ty);
      const pad = under.find(t => t.v === 8);
      if (pad) {
        this.vy = -9.2 * gd; this.onGround = false; this.jumping = false; this.airJumps = S.jumps - 1; this.coyote = 0;
        Sfx.play('boing'); G.bumps.push({ tx: pad.tx, ty: pad.ty, t: 10, squash: true });
        Particles.burst(this.cx, this.y + this.h, 8, '#f3dca0', 1.5, 18);
      } else if (!this.riding && gd > 0 && under.every(t => [1, 2, 4, 13, 17].includes(t.v) || (L.vertical && t.v === 6)) // (in a tower, planks too)
        && !touchingSpike(L, { x: this.x - T, y: this.y, w: this.w + 2 * T, h: this.h })) this.safe = { x: this.x, y: this.y };
    }
    if (!S.spikeImmune && touchingSpike(L, this) && this.hurt(1)) this.vy = -4.5;
    if (gd > 0 && this.y < SKY_TOP) { this.y = SKY_TOP; this.vy = Math.max(0, this.vy); }
    if (this.y > pitLine(L) || (gd < 0 && this.y < SKY_LOST)) this.fallIntoPit(); // into the water, out of the bottom of the view in a tower, or up into the sky of a reflection

    if (S.regen && R.shield === 0) {
      R.regenT = (R.regenT || 0) + 1;
      if (R.regenT >= 1200) { R.regenT = 0; R.shield = 1; Sfx.play('shield'); floatText(this.cx, this.y - 6, '护盾', '#7fe3d0'); }
    }
    if (this.inv > 0) this.inv--;
    if (this.squash > 0) this.squash--;
    if (this.boostT > 0) this.boostT--;
    if (this.rushT > 0) this.rushT--;
    for (const t of this.trail) t.life--;
    this.trail = this.trail.filter(t => t.life > 0);
  }
  // 镜湖: inside a stretch of reflected light the wick's gravity turns over; leaving it, it turns back
  checkFlip(L) {
    const inside = L.flips.some(f => this.cx > f.x0 && this.cx < f.x1), gd = inside ? -1 : 1;
    if (gd === this.gdir) return;
    this.gdir = gd; this.onGround = false; this.coyote = 0; this.jumping = false; this.riding = null; this.pounding = false;
    this.vy *= 0.3; Sfx.play('turn', this.cx); ring(this.cx, this.cy, 16, '#cfe8f5');
    Particles.burst(this.cx, this.cy, 10, '#e8f7ff', 1.4, 20, 0);
  }
  // 余烬生花: sparks fall from the wick as it moves; pressed against a wall, they spray onto it
  emitEmbers(ax) {
    if (this.hitWall && ax === this.hitWall) {
      if (G.frame % 2 === 0) spawnEmber(this.hitWall > 0 ? this.x + this.w - 1 : this.x + 1, this.y + rnd(1, this.h - 1), this.hitWall * rnd(0.9, 1.7), rnd(-0.9, 0.2));
      return;
    }
    const rate = this.onGround ? (Math.abs(this.vx) > 0.4 ? 4 : 18) : 6;
    if (G.frame % rate === 0) spawnEmber(this.cx + rnd(-3, 3), this.y + this.h - 4, -this.vx * 0.25 + rnd(-0.5, 0.5), rnd(-1.6, -0.5));
  }
  poundLand(L, under) {
    const S = G.run.stats;
    this.pounding = false; this.squash = 8; G.shake = 7; Sfx.play('stomp');
    shock(this, this.cx, this.gdir > 0 ? this.y + this.h : this.y, 60 * S.reach, 2); // (gifts.js)
    for (const t of under) if (t.v === 3 || (t.v === 2 && S.headbutt)) bumpTile(L, t.tx, t.ty, true);
  }
  doJump(v) {
    this.vy = -v * this.gdir; this.jumpBuf = 0; this.coyote = 0; this.onGround = false; this.jumping = true; this.riding = null;
    Particles.burst(this.cx, this.y + this.h, 5, '#f3e6c8', 1, 15);
    for (let i = 0; i < 4; i++) spawnEmber(this.cx + rnd(-4, 4), this.y + this.h - 2, rnd(-1, 1), rnd(-0.4, 0.9));
  }
  shoot(S) {
    const n = S.fire;
    for (let i = 0; i < n; i++) {
      const off = i - (n - 1) / 2;
      fireBall(this.cx + this.face * 6, this.y + 3, this.face, S.boomer ? off * 0.6 : S.fireBounce ? -1.5 + off * 1.0 : off * 0.7,
        { bounce: S.fireBounce && !S.boomer, boomer: S.boomer, life: S.boomer ? 90 : S.fireBounce ? 120 : 64 });
    }
    Sfx.play('fire');
  }
  hurt(d, force) {
    if (!force && (this.inv > 0 || this.dashInv > 0)) return false;
    if (!force && parry(this)) return false; // 镜片
    this.atk = null; this.zip = null; this.holdT = 0; this.hurtT = 18;
    const R = G.run, S = R.stats;
    if (R.shield > 0) { // a blessing's shield, or a companion stepping in front of the blow
      const burst = S.shieldBlast || wayLv(R, 'shell') === 2; // 迸蜡
      R.shield--; R.blocked++; this.inv = Math.round((50 + (burst ? WAY_FX.shellInv : 0)) * R.invulnMult); Sfx.play('shield'); allyGuard();
      Particles.burst(this.cx, this.cy, 14, '#7fe3d0', 2.5, 25);
      if (burst) blast(this.cx, this.cy, 60, 3, false);
      hurtGifts(this, true); return true;
    }
    if (S.goldBody && !force && R.wax_tears >= GOLD_BODY.cost) { // 金身: tears instead of flame, and most of them can be picked up again
      R.wax_tears -= GOLD_BODY.cost; R.blocked++; this.inv = Math.round(S.invuln * R.invulnMult); Sfx.play('clink'); Sfx.play('coin'); G.shake = 6; G.freeze = 3;
      for (let i = 0; i < GOLD_BODY.back; i++) G.pickups.push(Object.assign(makePickup('tear', this.cx, this.cy, rnd(-2.6, 2.6), rnd(-5, -2.5)), { one: true, hold: 26 }));
      floatText(this.cx, this.y - 8, '-' + GOLD_BODY.cost, '#f3dca0'); Particles.burst(this.cx, this.cy, 18, '#f0c674', 2.6, 28);
      hurtGifts(this, true); return true;
    }
    R.flame_hp -= Math.round(d * HIT * (force ? 1 : floorHitMult() * modeOf(R).hit)); // a blow costs a little more every floor and in 困难 (state.js), a fall the same everywhere
    R.hits++; this.inv = Math.round(S.invuln * R.invulnMult); Sfx.play('hurt'); G.shake = 10; G.freeze = 4;
    Particles.burst(this.cx, this.cy, 16, flameNow(), 2.5, 30);
    if (force) this.streak = 0; else hurtGifts(this, false); // 荆棘蜡衣, 怒芯; the count of 连击 is lost
    if (R.flame_hp <= 0) this.flameOut();
    return true;
  }
  // the flame has run out: a blessing may rekindle it once, otherwise the ash flows back to the altar
  flameOut() {
    const R = G.run, S = R.stats;
    if (S.revive > 0) {
      S.revive = 0; R.flame_hp = 40; this.inv = 150; Sfx.play('heal'); phoenixFire(this);
    } else if (S.lifeline && R.wax_tears >= 40) {
      R.wax_tears -= 40; R.flame_hp = 15; this.inv = 120; Sfx.play('heal');
      floatText(this.cx, this.y - 6, '-40', '#ffd75e'); Particles.burst(this.cx, this.cy, 30, '#ffb347', 3, 40);
    } else if (Demo.on) R.flame_hp = 1; // (on a card's little stage nobody dies)
    else { R.flame_hp = 0; ashRewind(); }
  }
  fallIntoPit() {
    this.inv = 0; this.dashT = 0; this.pounding = false; this.atk = null; this.zip = null;
    if (!allyCatch(this)) {
      if (this.gdir > 0 && [2, 3].includes(G.level.ch)) Sfx.play('splash', this.cx);
      this.hurt(1.25, true);
    }
    if (G.state !== 'play') return;
    this.x = this.safe.x; this.y = this.safe.y; this.vx = 0; this.vy = 0; this.inv = 70; this.riding = null; this.gdir = 1;
    if (G.level.vertical) G.camYMax = Math.max(G.camYMax, this.y + this.h + 48 - VH); // the view may have to go back down to it
    tideBehind(this);
    Particles.burst(this.cx, this.cy, 16, flameNow(), 2, 30);
  }
}

// one fireball: from the wick's own hand, or from a card that throws it for free. big: 余焰
const GOLD_BODY = { cost: 15, back: 9 }; // 金身: what a blow costs in tears, and how many of them scatter
function fireBall(x, y, dir, vy, o = {}) {
  const S = G.run.stats, size = o.big ? 13 : S.pierce ? 9 : 6;
  const s = Object.assign({ x: x - size / 2, y: y - (o.big ? 4 : 0), w: size, h: size, vx: dir * 4.2, vy, life: 64, age: 0, hit: new Set(),
    dmg: S.fireDmg + (o.big ? 1 : 0), pierce: S.pierce || !!o.big, bursts: S.pierce }, o); // bursts: 巨焰, where it ends
  G.shots.push(s); return s;
}

// ---- seal boxes, bricks, pickups ----
function bumpTile(L, tx, ty, fromAbove) {
  const v = L.get(tx, ty), S = G.run.stats;
  if (v === 3) {
    L.set(tx, ty, 4); Sfx.play('block');
    const cx = tx * T + 8, sy = fromAbove ? ty * T - 6 : ty * T - 4, rb = L.relicBox;
    if (rb && rb.tx === tx && rb.ty === ty) {
      G.pickups.push(Object.assign(makePickup('relic', cx, sy, 0, -3.5), { id: rb.id })); L.relicBox = null;
      Particles.burst(cx, ty * T + 8, 24, '#ffd75e', 2.4, 30);
    } else {
      const n = ri(2, 4) + S.box; // 厚匣
      for (let i = 0; i < n; i++) G.pickups.push(makePickup('tear', cx, sy, rnd(-1.4, 1.4), rnd(-4, -2.5)));
      if (Math.random() < (S.honey ? 0.36 : 0.18) + S.box * 0.04) G.pickups.push(makePickup('flame', cx, sy, 0, -3));
      memoryWhisper(L.ch); if (S.box) boxBurst(cx, ty * T + 8);
    }
    Particles.burst(cx, ty * T + 8, 12, '#e8d6ae', 2, 22);
  } else if (v === 2 && S.headbutt) {
    L.set(tx, ty, 0); Sfx.play('crumble'); addTears(1);
    Particles.burst(tx * T + 8, ty * T + 8, 14, G.biome.brickHi, 2.2, 26); brickShards(tx * T + 8, ty * T + 8);
    return;
  } else if (v === TOY_TILE) { toyBump(tx, ty, fromAbove); return; }
  else if (FROZEN[v]) { addHeat(L, tx, ty, 2); Sfx.play('hit'); }
  else { Sfx.play('hit'); Particles.burst(tx * T + 8, ty * T + T, 4, '#a99f8a', 1, 12); }
  G.bumps.push({ tx, ty, t: 8 });
  if (!fromAbove) for (const e of G.enemies)
    if (!e.dead && !e.boss && !e.friendly && e.x + e.w > tx * T && e.x < tx * T + T && Math.abs((e.y + e.h) - ty * T) < 3) damageEnemy(e, 99, 'bump');
}
// a memory surfaces above the wick's head: the first box of a floor always remembers, later ones sometimes
function memoryWhisper(ch) {
  const R = G.run; if (!R || !G.player || Demo.on) return;
  if (G.floorLore && (G.frame - (R.lastLoreT || -9999) < 300 || Math.random() > 0.5)) return;
  const l = nextLore(ch); if (!l) return;
  G.floorLore = true; R.lastLoreT = G.frame; learnLore(l);
  whisper(fmt(l.text), { follow: G.player, kind: 'memory' });
}
function makePickup(type, x, y, vx = 0, vy = 0) {
  const phys = !!(vx || vy);
  return { type, x: x - 4, y: y - 4, w: 8, h: 8, vx, vy, phys, age: 0, t: Math.random() * 100 };
}
function addTears(n) { G.run.wax_tears += n; G.run.earned += n; }
function gainRelic(id) {
  const R = G.run, p = PERK_BY_ID[id]; if (!p || R.relics.includes(id)) return;
  const was = R.ways; takePerk(R, p); Sfx.play('perk'); toast(`获得遗物：${p.name}`); wayNews(was, R);
  const rel = STORY.relics[id], l = rel && rel.lore ? loreById(rel.lore) : null;
  if (l) { learnLore(l); whisper(fmt(l.text), { follow: G.player, kind: 'memory', life: 260 }); }
}
function updatePickups(L, p) {
  const S = G.run.stats, R = G.run;
  for (const k of G.pickups) {
    k.age++; k.t++;
    const dx = p.cx - (k.x + 4), dy = p.cy - (k.y + 4), d = Math.hypot(dx, dy) || 1;
    const ready = k.age >= (k.hold || 12); // what 金身 scattered cannot be picked up at once
    if (k.type === 'tear' && S.magnet > 0 && d < S.magnet && ready) { k.phys = false; k.x += dx / d * 5; k.y += dy / d * 5; if (S.scald) scald(k); }
    else if (k.phys) { k.vy = Math.min(k.vy + GRAV * 0.8, 6); moveX(k, L); moveY(k, L); if (k.onGround) k.vx *= 0.85; }
    if (d < 12 && !(k.phys && !ready)) {
      k.dead = true;
      if (k.type === 'tear') { // (what 金身 scattered comes back one for one, and wakes nothing)
        if (k.one) R.wax_tears++; else { addTears(S.coinMult * G.levelMult); tearGifts(p); }
        Sfx.play('coin'); Particles.burst(k.x + 4, k.y + 4, 3, '#f3dca0', 1, 12);
      }
      else if (k.type === 'relic') gainRelic(k.id);
      else if (R.flame_hp < R.flame_max) {
        const h = S.honey ? 35 : 20; R.flame_hp = Math.min(R.flame_max, R.flame_hp + h);
        Sfx.play('heal'); floatText(k.x, k.y - 6, `+${h}`, flameNow());
      } else { addTears(5); Sfx.play('coin'); floatText(k.x, k.y - 6, '+5', '#f3dca0'); }
      if (S.honey && k.type === 'flame') honeyBurst(p); // 蜜蜡
    }
  }
  G.pickups = G.pickups.filter(k => !k.dead && k.y < L.h * T + 20);
}
