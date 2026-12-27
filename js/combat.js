'use strict';
// ---- damage, projectiles, world gadgets, and the world answering the wick's fire ----
const targetable = e => !e.dead && !e.friendly && !e.hidden;
// (spark: a homing light; wind: 风刃; star: 坠星)
const PLAYER_SRC = ['fire', 'mirror', 'stomp', 'blade', 'quake', 'burn', 'orbit', 'zap', 'blast', 'bump', 'thorns', 'spark', 'wind', 'star', 'weapon', 'crash']; // (weapon: weapons.js; crash: a shadow thrown into something)
// 吞火's bonus is a share of a blow's base damage. Fireballs already carry their blessings (cardMight, gifts.js),
// so for them the bonus is added on top of the base 1 instead of multiplying the doubled number: 2 + 0.6, not 2 × 1.6.
function routeDamage(dmg, src) {
  const k = G.run.dmgMult - 1;
  if (k <= 0) return dmg;
  return src === 'fire' || src === 'mirror' || src === 'zap' ? dmg + k : dmg * (1 + k);
}

function damageEnemy(e, dmg, src) {
  if (!targetable(e) || e.fuse > 0) return;
  if (e.type === 'heap') { burstHeap(e, true); return; } // 影堆, struck in its sleep
  // a guarded keeper: 赫尔 while all his lamps burn, 雨幕织者 behind her curtain, 维恩 except when he holds still.
  // A shot thrown back by 裂镜片 is 维恩's own light coming home: it always reaches him.
  if (e.guard && !(src === 'mirror' && e.type === 'wynn')) {
    if (src === 'fire' || src === 'mirror' || src === 'stomp' || src === 'blade') { Sfx.play('clink'); Particles.burst(e.cx, e.y + 10, 6, { wynn: '#e8f7ff', night: '#8e84b8' }[e.type] || '#ffd75e', 1.5, 12); e.flash = 3; guardHit(e, src === 'stomp' ? 1.8 : src === 'fire' ? 0.5 : 1); }
    return;
  }
  if (e.boss && src === 'stomp') {
    if (e.inv > 0) return;
    if (e.type === 'myra' && e.state !== 'rest' && !(e.brokenT > 0)) { // 缪拉 is rain in the air: only when she is spent and resting does her head take a stomp
      Sfx.play('clink'); Particles.burst(e.cx, e.y + 2, 6, '#cfe6ff', 1.4, 12); e.flash = 3; guardHit(e, 1.8); return;
    }
    e.inv = 25;
  }
  if (e.boss && (e.state === 'falter' || e.state === 'flare')) return; // gathering himself (Enemy.falter)
  if (e.type === 'dusk' && e.harmless) { if (e.state === 'sleep' && src !== 'spark') e.woken = true; return; } // struck asleep it only wakes
  if (e.harmless && (e.type === 'waxsoul' || e.type === 'kshade' || (e.type === 'warden' && e.state !== 'reel'))) return; // still asking (or asleep): it does not fight yet
  if (G.run && PLAYER_SRC.includes(src)) { dmg = routeDamage(dmg, src); if (src !== 'weapon') dmg *= W_LV[wlvOf(G.run) - 1]; } // tempered fire is in all it does, not only in the weapon (whose blows have it already)
  dmg *= warded(e, src); // (tiers.js)
  if (src === 'spark' && !e.boss && e.hp <= dmg) { wearThin(e); return; } // light alone puts no shadow out (ways.js)
  if (e.boss) dmg = litBlow(e, dmg, src);
  if (e.craft === 'mirror' && !e.split) splitImage(e);
  if (e.boss && REST_STATE[e.type] && e.turns < TURNS.parts - 1 && e.hp - dmg <= turnMark(e)) { e.hp = turnMark(e); e.flash = 8; Sfx.play('hit', e.cx); e.falter(G.player); return; } // a third at a time
  e.hp -= dmg; e.flash = 8; Sfx.play('hit', e.cx);
  if (e.type === 'caster' && e.hp > 0) e.tp = true;
  if (e.tier > 2 && e.hp > 0) grind(e, GRIND[src] || 0); // its 架势 (tiers.js)
  if (e.hp <= 0) {
    if (e.type === 'bomber') { e.fuse = 50; e.vx = 0; e.harmless = true; floatText(e.cx, e.y - 4, '！', '#ff6a3d'); return; }
    killEnemy(e, src);
  }
}
function killEnemy(e, src) {
  e.dead = true;
  const R = G.run, S = R.stats, cx = e.cx, cy = e.y + e.h / 2;
  R.kills++;
  if (e.boss) {
    Sfx.play('boss', cx);
    const release = { hel: 'snuff', myra: 'splash', wynn: 'shatter', night: 'dissolve' }[e.type];
    if (release) Sfx.play(release, cx, 0.8);
    G.shake = 20; Particles.burst(cx, cy, 70, '#ffd75e', 3.5, 50);
    for (const o of G.enemies) if (!o.dead && !o.friendly && o !== e) { o.dead = true; Particles.burst(o.cx, o.y + o.h / 2, 10, '#6b4fa0', 2, 25); }
    G.hazards = [];
    onBossDefeated(e);
    return;
  }
  if (e.type === 'waxsoul' || e.type === 'kshade') { // what the wick swallowed: a line, and nothing else
    Particles.burst(cx, cy, 18, e.type === 'waxsoul' ? '#e8d6ae' : '#6b4fa0', 2, 34); Sfx.play('melt');
    const lines = STORY.devour.souls.gone, text = e.type === 'kshade' ? STORY.devour.shades[e.form].gone : lines[(R.soulGone = (R.soulGone || 0) + 1) % lines.length];
    whisper(fmt(text), { at: { x: cx, y: e.y - 6 }, kind: e.type === 'kshade' ? 'night' : 'statue', life: 220 });
    return;
  }
  if (e.type === 'warden') wardenGone(e); // 守火: the shrines it kept can burn now
  // stomped shadows are not destroyed: they turn back into fireflies. So do those a heavy or a telling blow opens (weaponHit)
  const purified = (src === 'stomp' || (src === 'weapon' && e.clean)) && e.shade, back = src === 'stomp' ? R.stompHeal : Math.ceil(R.stompHeal * 0.6);
  Particles.burst(cx, cy, 14, purified ? '#d9ff8a' : '#6b4fa0', 2.5, 30);
  Sfx.play(purified ? 'purify' : 'stomp', cx);
  const rich = S.bounty && (e.elite || e.type === 'warden') ? 2 : 1, n = (e.type === 'warden' ? 5 : tierTears(e)) * rich + (e.thinT > 0 ? 1 : 0); // (照虚: it had nothing left to hold them with)
  for (let i = 0; i < n; i++) G.pickups.push(makePickup('tear', cx, cy, rnd(-1.8, 1.8), rnd(-4.5, -2)));
  if ((e.elite && (S.bounty || Math.random() < TIERS[e.tier].flame)) || (S.honey && Math.random() < 0.04)) G.pickups.push(makePickup('flame', cx, cy, 0, -3));
  splitApart(e, src); if (e.type === 'dusk') duskGone(e, cx, cy);
  killGifts(e, src, cx, cy); // 灼芯, 烟花, 燎原, 借力, 满城灯火 (gifts.js)
  if (R.weapon === 'lantern' && R.wlv > 1 && !e.oilBlown && (src === 'burn' || e.burnN > 0 || G.flames.some(f => f.oil && aabb(f, e)))) oilDeath(e, cx, cy); // 提灯, tempered
  if (purified) {
    R.purified++;
    G.fireflies.push({ x: cx, y: cy, vx: rnd(-0.3, 0.3), vy: -0.55, t: ri(0, 60), life: 260,
      guest: wayLv(R, 'glow') && G.fireflies.filter(f => f.guest).length < WAY_FX.guests ? WAY_FX.guestShots : 0 }); // 引萤: it stays a while
    if (R.flame_hp < R.flame_max) { R.flame_hp = Math.min(R.flame_max, R.flame_hp + back); floatText(cx, e.y - 10, '+' + back, '#d9ff8a'); }
    if (S.waxPile && (R.pileN = (R.pileN || 0) + 1) % S.waxPile === 0 && R.shield < 3) growShield(G.player);
  }
  if (S.starfall) starfall(e); // 坠星: a star that puts one out calls the next
  if (S.leech) {
    R.leechCount = (R.leechCount || 0) + 1;
    if (R.leechCount >= S.leech) { R.leechCount = 0; if (R.flame_hp < R.flame_max) { R.flame_hp = Math.min(R.flame_max, R.flame_hp + 15); Sfx.play('heal'); floatText(cx, e.y - 16, '+15', flameNow()); } }
  }
}
function blast(x, y, r, dmg, hurtsPlayer) {
  G.shake = Math.max(G.shake, 8); Sfx.play('boom', x); ring(x, y, r, '#ff6a3d'); ring(x, y, r * 0.6, '#ffd75e');
  Particles.burst(x, y, 30, '#ffb347', 3.5, 30);
  for (const o of G.enemies) if (targetable(o) && Math.hypot(o.cx - x, o.y + o.h / 2 - y) < r) damageEnemy(o, dmg, 'blast');
  const p = G.player;
  if (hurtsPlayer && p && Math.hypot(p.cx - x, p.cy - y) < r * 0.7 && p.hurt(1)) { p.vx = p.cx < x ? -3 : 3; p.vy = -4; }
}
function explode(e) { killEnemy(e, 'blast'); blast(e.cx, e.y + e.h / 2, 46, 2, true); }

function enemyContacts(p) {
  const S = G.run.stats;
  for (const e of G.enemies) {
    if (e.dead || e.hidden || !aabb(p, e)) continue;
    // "from above" along the wick's own gravity: upside down in a reflection, it stomps from below
    const gd = p.gdir || 1, fromAbove = gd > 0 ? p.vy > 0 && (p.y + p.h - p.vy) <= e.y + 6 : p.vy < 0 && (p.y - p.vy) >= e.y + e.h - 6;
    const standOn = () => { p.y = gd > 0 ? e.y - p.h - 0.01 : e.y + e.h + 0.01; };
    if (e.friendly) {
      if (fromAbove) { standOn(); p.vy = (Input.down.jump ? -8.2 : -7) * gd; p.jumping = false; p.airJumps = S.jumps - 1; p.pounding = false; Sfx.play('boing'); e.squish = 10; }
      continue;
    }
    if (e.harmless) continue;
    if (fromAbove && (e.stomp || (S.spikeImmune && e.type === 'spiker'))) { // (铁底鞋: a 刺影 too)
      const cx = e.cx, cy = e.y;
      standOn(); p.vy = ((Input.down.jump ? -6.6 : -4.6) - S.stompUp) * gd; p.jumping = false;
      p.airJumps = S.jumps - 1; p.combo++; G.freeze = 3; Music.chime(p.combo); // every stomp of a chain sounds one note higher
      if (p.combo >= 2) { p.boostT = 100; p.boostLv = p.combo; } // chained stomps: faster and brighter for a moment
      const dmg = e.boss || e.tier > 1 ? S.stompBoss + (p.pounding ? 1 : 0) + (S.skyfall ? fallTiers(p) >> 1 : 0) : 99;
      p.pounding = false;
      if (e.sated) e.spitWax(); // 吞火: the first stomp only makes a sated shadow spit the wax out
      else if (e.stompsLeft > 1) {
        if (e.inv <= 0 && !e.harmless) { e.stompsLeft--; e.inv = (e.type === 'warden' ? WARDEN : KSHADE).inv; e.flash = 10; Sfx.play('stomp'); Particles.burst(cx, cy, 10, e.type === 'warden' ? ROUTE_FX.keep.color : '#e8d6ae', 1.8, 20); }
      }
      else if (e.tier > 1) tierStomp(e, dmg);
      else damageEnemy(e, dmg, 'stomp');
      if (S.leverage) { p.dashCd = 0; p.dashN = S.dashes; }
      if (p.combo >= 2) { addTears((p.combo - 1) * S.coinMult); floatText(cx, cy - 8, '×' + p.combo, '#ffd75e'); }
      if (S.quake) quakeWave(p, e, cx, cy + e.h / 2);
      Particles.burst(cx, cy, 8, '#f3e6c8', 2, 18);
      stompGifts(p, e, cx, cy);
      vigorUp(p, VIGOR.gain.stomp);
    } else if (p.dashT > 0) {
      brush(p);
      dashThrough(p, e); // 影刃, 长影
    } else if (p.inv <= 0 && !(e.stunT > 0) && !(e.brokenT > 0) && p.hurt(e.boss ? 0.75 : G.run.contactMult || 1)) { p.vx = p.cx < e.cx ? -2.2 : 2.2; p.vy = -3.5; } // a boss: 15 flame; 吞火: harder
  }
}

function chainFrom(src, n, dmg) {
  let from = src; const hit = new Set([src]);
  for (let i = 0; i < n; i++) {
    let best = null, bd = 95 * 95;
    for (const e of G.enemies) { if (!targetable(e) || hit.has(e)) continue; const d = dist2(e, from); if (d < bd) { bd = d; best = e; } }
    if (!best) break;
    zapLine(from.cx, from.y + from.h / 2, best.cx, best.y + best.h / 2);
    hit.add(best); damageEnemy(best, dmg, 'zap'); from = best;
  }
  if (hit.size > 1) Sfx.play('zap');
}
function nearestEnemy(x, y, range, light) { // light: for a spark, which has nothing left to do to a shadow worn thin, and lets a 影堆 sleep
  let best = null, bd = range * range;
  for (const e of G.enemies) { if (!targetable(e) || (light && (e.thinT > 0 || e.type === 'heap' || (e.type === 'dusk' && e.harmless)))) continue; const d = (e.cx - x) ** 2 + (e.y + e.h / 2 - y) ** 2; if (d < bd) { bd = d; best = e; } }
  return best;
}

function shotHitsTile(L, s, tx, ty) {
  if (!L.solid(tx, ty)) return false;
  if (FROZEN[L.get(tx, ty)]) addHeat(L, tx, ty, 8); // a fireball melts frozen wax at once
  return true;
}
function updateShots(L, p) {
  const S = G.run.stats;
  for (const s of G.shots) {
    if (s.life <= 0) continue; // already spent this frame (caught by a mirror, say)
    s.life--; s.age = (s.age || 0) + 1;
    if (s.homing) {
      const soft = !s.ember, t = s.target && targetable(s.target) && !(soft && s.target.thinT > 0) ? s.target : (s.target = nearestEnemy(s.x, s.y, 200, soft));
      if (t) { const dx = t.cx - s.x, dy = t.y + t.h / 2 - s.y, d = Math.hypot(dx, dy) || 1; s.vx = s.vx * 0.92 + dx / d * 0.4; s.vy = s.vy * 0.92 + dy / d * 0.4; const v = Math.hypot(s.vx, s.vy); if (v > 3.6) { s.vx *= 3.6 / v; s.vy *= 3.6 / v; } }
      s.x += s.vx; s.y += s.vy;
    } else if (s.boomer && s.returning) {
      const dx = p.cx - s.x, dy = p.cy - s.y, d = Math.hypot(dx, dy) || 1;
      s.vx = dx / d * 4.4; s.vy = dy / d * 4.4; s.x += s.vx; s.y += s.vy;
      if (d < 10) s.life = 0;
    } else {
      if (s.boomer && s.age === 30) { s.returning = true; s.hit = new Set(); }
      if (s.bounce) s.vy += 0.3;
      if (s.chase) { const t = nearestEnemy(s.x + s.vx * 8, s.y, 90); if (t) s.vy += (clamp((t.y + t.h / 2 - s.y) / Math.max(14, Math.abs(t.cx - s.x)) * 4.2, -2.8, 2.8) - s.vy) * 0.22; } // 火苗, tempered
      s.x += s.vx;
      if (s.ghost) { // 坠星: it falls through the roofs, after the shadow it is meant for
        s.y += s.vy; if (s.prey && !s.prey.dead) { s.x += clamp(s.prey.cx - s.w / 2 - s.x, -4, 4); s.low = s.prey.y + s.prey.h; }
        if (s.y + s.h > s.low) { starLands(null, s); s.life = 0; }
      }
      else if (shotHitsTile(L, s, Math.floor((s.x + s.w / 2) / T), Math.floor((s.y + s.h / 2) / T))) {
        if (s.boomer) { s.returning = true; s.hit = new Set(); } else { s.life = 0; Particles.burst(s.x, s.y, 5, '#ffb347', 1.5, 12); continue; }
      }
      if (!s.ghost) s.y += s.vy;
      const tx = Math.floor((s.x + s.w / 2) / T);
      if (s.bounce) {
        const ty = Math.floor((s.y + s.h) / T);
        if (s.vy > 0 && (L.solid(tx, ty) || isOneWay(L.get(tx, ty)))) { if (FROZEN[L.get(tx, ty)]) addHeat(L, tx, ty, 8); s.y = ty * T - s.h; s.vy = -3.4; layFire(s.x + s.w / 2 - 5, ty * T - 11, 55); } // 跳跳火: a little fire wherever it bounces
      } else if (!s.boomer && !s.ghost && shotHitsTile(L, s, tx, Math.floor((s.y + s.h / 2) / T))) { s.life = 0; Particles.burst(s.x, s.y, 5, '#ffb347', 1.5, 12); continue; }
    }
    if (s.x < G.camX - 60 || s.x > G.camX + VW + 60 || s.y > Math.min(L.h * T, G.camY + VH + 60) || s.y < G.camY - 40) s.life = 0;
    if (G.frame % 2 === 0) Particles.list.push({ x: s.x + s.w / 2, y: s.y + s.h / 2, vx: 0, vy: -0.3, life: 10, max: 10, color: shotColor(s), grav: 0, size: s.homing ? 1 : 2 });
    for (const e of G.enemies) {
      if (!targetable(e) || s.hit.has(e) || (s.homing && !s.ember && e.thinT > 0) || !aabb(s, e)) continue;
      s.hit.add(e);
      if (s.own) { // 火苗's spark
        weaponHit(p, e, { dmg: s.dmg, push: 1.1, stun: 13, poise: 0.7 }, { dir: Math.sign(s.vx) || 1, x: s.x, y: s.y, quiet: true, far: true }); s.life = 0; break;
      }
      if ((e.type === 'shield' || shellUp(e)) && Math.sign(s.vx) === -e.dir && !s.homing) { // (a big one breaks a 硬壳)
        if (shellUp(e) && s.big) crackShell(e); else { s.life = 0; Sfx.play('clink'); Particles.burst(s.x, s.y, 6, '#f3e6c8', 1.5, 12); break; }
      }
      const ball = !s.homing && !s.wind && !s.star; // a real fireball: only it carries the fire blessings
      let dmg = s.dmg != null ? s.dmg : s.mirrored ? 2 : ball ? S.fireDmg : 1; // a shot thrown back by the mirror shard hits harder
      const held = e.guard, tells = ball && (e.thinT > 0 || (S.fury > 0 && Math.random() < S.fury));
      if (ball) dmg = dmg * cardMight(p, e) * (tells ? S.critMult : 1) + (held ? 0 : shatterCold(e));
      damageEnemy(e, dmg, s.mirrored ? 'mirror' : s.wind ? 'wind' : s.star ? 'star' : s.homing && !s.ember ? 'spark' : 'fire');
      if (ball && !held) { starFx(s.x + s.w / 2, s.y + s.h / 2, tells); if (tells) wSound('tell', 0.5); strikeGifts(p, e, dmg, tells, { gift: s.gift, heavy: s.big }, { x: s.x + s.w / 2, y: s.y + s.h / 2 }); } // a fireball is a blow like any other
      if (s.star) starLands(e, s);
      if (!(s.pierce || s.wind || s.star)) { s.life = 0; break; }
    }
  }
  for (const s of G.shots) if (s.life <= 0 && s.bursts && !s.returning && !s.burnt) { s.burnt = true; ballBursts(p, s); } // 巨焰
  G.shots = G.shots.filter(s => s.life > 0);
}

const shotColor = s => (s.mirrored ? '#cfe8f5' : s.hue != null ? SPARKLE[s.hue % SPARKLE.length][0] : s.ember ? WAYS.flame.color : s.gold ? WAYS.tears.color : s.wind || s.star ? '#cfe6ff' : s.homing ? '#d9ff8a' : flameNow());
const SOFT_SHOTS = ['wax', 'ink', 'orb', 'dust', 'lantern', 'drop', 'needle', 'shard', 'cinder', 'sunfire', 'star', 'tdrop'];
const HAZARD_SPARK = { wax: '#e8d6ae', sunfire: '#ef476f', star: '#8e84b8', tdrop: '#dfe6ee', spear: '#dfe6ee', hand: '#dfe6ee', sweep: '#ffb347' };
// what falls from above: 缪拉's rain and 微光倒影's mirror shards. A lotus leaf, a plank or 赫尔's umbrella stops it as well as a wall.
const RAIN_SHOTS = ['drop', 'needle', 'shard'];
function updateHazards(L, p) {
  const stopped = G.timeStop > 0; // 凝时之夜 has stopped time: what was thrown hangs where it is, and still hurts to touch
  for (const h of G.hazards) {
    if (h.life <= 0) continue; // already spent this frame: a mirror or a flame caught it
    if (stopped) { if (!h.warn && aabb(h, p) && p.hurt(1)) { p.vx = h.x + h.w / 2 < p.cx ? 2.5 : -2.5; p.vy = -3.5; } continue; }
    h.life--;
    if (h.warn > 0) { // first only a warning shows where it will strike; it does not hurt yet
      h.warn--;
      if (h.kind === 'tendril' && h.warn % 5 === 0) Particles.burst(h.x + 6, GY * T, 2, '#6b4fa0', 1, 12);
      if (h.warn === 0 && h.kind === 'hand') { h.vy = 9; Sfx.play('zap'); }
      continue;
    }
    if (h.kind === 'tendril') { /* it stands where it rose */ }
    else if (h.kind === 'bell') {
      if (!h.landed) { h.vy = Math.min(h.vy + h.grav, 9); h.y += h.vy; if (h.y + h.h >= GY * T) { h.y = GY * T - h.h; h.landed = 1; h.life = 50; G.shake = 9; Sfx.play('boom'); Particles.burst(h.x + 14, GY * T, 16, '#c98a4a', 2.5, 22); } }
    } else if (h.kind !== 'pool') {
      if (h.homing) { const dx = p.cx - h.x, dy = p.cy - h.y, d = Math.hypot(dx, dy) || 1; h.vx += dx / d * 0.05; h.vy += dy / d * 0.05; const v = Math.hypot(h.vx, h.vy); if (v > 1.3) { h.vx *= 1.3 / v; h.vy *= 1.3 / v; } }
      if (h.grav) h.vy += h.grav;
      h.x += h.vx; h.y += h.vy;
      let hit = L.solid(Math.floor((h.x + h.w / 2) / T), Math.floor((h.y + h.h / 2) / T));
      // thrown from inside a wall or a leaf (a shadow drifts through them): it falls out of it first
      if (h.thru) { if (hit || isOneWay(L.get(Math.floor((h.x + h.w / 2) / T), Math.floor((h.y + h.h) / T)))) hit = false; else h.thru = false; }
      if (RAIN_SHOTS.includes(h.kind) && !h.thru) {
        const foot = h.y + h.h, under = L.get(Math.floor((h.x + h.w / 2) / T), Math.floor(foot / T));
        if (hit || (h.vy > 0 && isOneWay(under) && foot % T < 6) || h.y > L.h * T) {
          h.life = 0; if (h.y < L.h * T) Particles.burst(h.x + h.w / 2, foot, 4, '#cfe6ff', 1, 12); continue;
        }
      }
      if (h.kind === 'lantern' && (hit || (!h.dark && h.y + h.h >= GY * T))) {
        // 赫尔's thrown lantern breaks into a puddle of burning oil (his shadow's, out on a floor: dark oil, on whatever it struck)
        let top = GY * T;
        if (h.dark && hit) { const tx = Math.floor((h.x + h.w / 2) / T); let ty = Math.floor((h.y + h.h / 2) / T); while (ty > 0 && L.solid(tx, ty - 1)) ty--; top = ty * T; }
        Object.assign(h, { kind: 'pool', x: h.x - 14, y: top - 7, w: 36, h: 7, vx: 0, vy: 0, grav: 0, life: 110 });
        Sfx.play('boom'); Particles.burst(h.x + 18, top - 4, 16, h.dark ? '#8e5aa8' : '#ffb347', 2.2, 24); continue;
      }
      if (h.kind === 'star' && nearLitLamp(h.x + 3, h.y + 3, NIGHT_LAMP.reach)) { // a falling star burns away in a lamp's light
        h.life = 0; Particles.burst(h.x + 3, h.y + 3, 6, ROUTE_FX.share.color, 1.2, 14); continue;
      }
      if (h.near && waveEnds(L, h)) { h.life = 0; continue; } // 震地 (tiers.js)
      if (h.kind === 'hand' && hit) { G.shake = Math.max(G.shake, 6); Sfx.play('boom'); }
      if (h.kind === 'dust' && L.solid(Math.floor((h.x + 4) / T), Math.floor((h.y + 8) / T))) {
        Object.assign(h, { kind: 'puff', x: h.x - 7, y: Math.floor((h.y + 8) / T) * T - 10, w: 22, h: 10, vx: 0, vy: 0, grav: 0, life: 50 });
      } else if (!['wave', 'puff', 'orb'].includes(h.kind) && hit) {
        h.life = 0; Particles.burst(h.x + h.w / 2, h.y + h.h / 2, 6, HAZARD_SPARK[h.kind] || '#6b4fa0', 1.5, 15); continue;
      }
    } else if (G.frame % 4 === 0) Particles.list.push({ x: h.x + rnd(0, h.w), y: h.y, vx: 0, vy: -rnd(0.4, 1), life: 18, max: 18, color: pick(h.dark ? ['#6b4fa0', '#b18cff'] : ['#ffb347', '#ff6a3d']), grav: 0, size: 2 });
    if (p.dashT > 0 && aabb(h, p)) dashInto(p, h); // 影止, 以身为烛
    else if (aabb(h, p) && p.hurt(1)) { p.vx = h.x + h.w / 2 < p.cx ? 2.5 : -2.5; p.vy = -3.5; if (SOFT_SHOTS.includes(h.kind)) h.life = 0; }
    if (SOFT_SHOTS.includes(h.kind)) for (const s of G.shots) if (aabb(s, h)) { h.life = 0; if (!(s.pierce || s.wind || s.star)) s.life = 0; Particles.burst(h.x, h.y, 6, '#ffb347', 1.5, 12); }
  }
  G.hazards = G.hazards.filter(h => h.life > 0);
  for (const f of G.flames) {
    f.life--;
    if (f.vy && !L.solid(Math.floor((f.x + 5) / T), Math.floor((f.y + 11) / T))) f.y += f.vy;
    for (const e of G.enemies) if (targetable(e) && e.burnCd <= 0 && aabb(f, e)) { e.burnCd = 30; damageEnemy(e, 1, 'burn'); }
  }
  G.flames = G.flames.filter(f => f.life > 0);
}

// Fire on the ground. Where some burns already it burns on, instead of a second one standing on top of it (the oil of 提灯 has rules of its own)
function layFire(x, y, life) {
  const f = G.flames.find(f => !f.oil && !f.vy && Math.abs(f.x - x) < 6 && Math.abs(f.y - y) < 6);
  if (f) f.life = Math.max(f.life, life); else G.flames.push({ x, y, w: 10, h: 10, life });
}

// ---- moving platforms, and the crossbars of 赫尔's lamps ----
function updatePlatforms(p) {
  if (G.platforms.some(pl => pl.life !== undefined && --pl.life <= 0)) {
    for (const pl of G.platforms) if (pl.life <= 0 && p && p.riding === pl) p.riding = null;
    G.platforms = G.platforms.filter(pl => !(pl.life <= 0));
  }
  for (const pl of G.platforms) {
    pl.t++;
    const a = pl.phase + pl.t * Math.PI * 2 / pl.period;
    const nx = pl.x0 + Math.sin(a) * pl.ax, ny = pl.y0 + Math.sin(a) * pl.ay;
    pl.dx = nx - pl.x; pl.dy = ny - pl.y; pl.x = nx; pl.y = ny;
    if (p && p.riding === pl) {
      const vx = p.vx; p.vx = pl.dx; moveX(p, G.level); p.vx = vx; p.y += pl.dy;
    }
  }
}
function landOnPlatforms(p, prevBottom) {
  p.riding = null;
  if (p.vy < 0 || p.dropThrough || p.gdir < 0) return;
  const fall = p.vy;
  for (const pl of G.platforms) {
    if (pl.lamp && !pl.lamp.lit) continue; // a lamp of 无星之夜 put out: only its light held the wick up
    if (p.x + p.w > pl.x && p.x < pl.x + pl.w && prevBottom <= pl.y + 2 + Math.abs(pl.dy) && p.y + p.h >= pl.y) {
      p.y = pl.y - p.h - 0.01; p.vy = 0; p.onGround = true; p.riding = pl; return;
    }
  }
  for (const b of G.bells) { // 风之钟楼: a bell rings under the wick and throws it up
    if (p.x + p.w > b.x + 2 && p.x < b.x + b.w - 2 && prevBottom <= b.top + 3 && p.y + p.h >= b.top) { ringBell(b, p); return; }
  }
  for (const q of G.posts) {
    if (p.x + p.w > q.x - 6 && p.x < q.x + 10 && prevBottom <= q.top + 2 && p.y + p.h >= q.top) {
      p.y = q.top - p.h - 0.01; p.vy = 0; p.onGround = true;
      if (q.kind === 'ancient') { if (!q.lit && fall > 0.5) lightAncient(q, p); } // a landing lights it; standing on a dark one does not
      else if (fall > 1 && q.lit) stompPost(q, p);
      return;
    }
  }
}
function ringBell(b, p) {
  p.y = b.top - p.h - 0.01; p.vy = -BELL_JUMP; p.onGround = false; p.jumping = false; p.coyote = 0; p.pounding = false;
  p.airJumps = G.run.stats.jumps - 1; p.squash = 5;
  b.ring = 60; Sfx.play('bell', b.x + b.w / 2); G.shake = Math.max(G.shake, 3);
  ring(b.x + b.w / 2, b.top + 10, 34, '#c99a52'); Particles.burst(b.x + b.w / 2, b.top, 10, '#f3dca0', 1.6, 20);
  for (const e of G.enemies) if (!e.dead && !e.boss && e.shade && Math.hypot(e.cx - b.x - b.w / 2, e.y + e.h / 2 - b.top - 10) < 56) damageEnemy(e, 1, 'quake'); // the shadows near it flinch
}
function stompPost(q, p) {
  q.lit = false; q.tilt = 1;
  p.vy = Input.down.jump ? -6.6 : -5; p.onGround = false; p.jumping = false;
  G.shake = 8; Sfx.play('stomp'); Sfx.play('clink');
  Particles.burst(q.x + 2, q.top + 8, 18, '#ffd75e', 2.5, 28);
  const hel = G.enemies.find(e => e.type === 'hel' && !e.dead);
  if (hel) hel.onLampOut();
}
// 无瑕镜灵's old lamps: stepping onto one lights it with the wick's flame
function lightAncient(q, p) {
  q.lit = true; q.tilt = 0; Sfx.play('lamp', q.x); Sfx.play('clink', q.x, 0.55);
  Particles.burst(q.x + 2, q.top + 2, 16, flameNow(), 2, 26); ring(q.x + 2, q.top + 2, 22, flameNow());
  const w = G.enemies.find(e => e.type === 'wynn' && !e.dead); if (w) w.onLampLit();
}
// ---- swinging maces, crumbling planks ----
function maceBox(m) { return { x: m.px + Math.sin(m.ang) * m.len - 6, y: m.py + Math.cos(m.ang) * m.len - 6, w: 12, h: 12 }; }
function updateMaces(p) {
  for (const m of G.maces) { m.ang += m.speed; if (aabb(maceBox(m), p) && p.hurt(1)) { p.vx = p.cx < m.px ? -2.5 : 2.5; p.vy = -3.5; } }
}
// what crumbles, how long it holds once it starts to give (frames), when it comes back, and as what
const CRUMBLE = { plank: { holds: 28, back: 220, tile: 7 }, fake: { holds: 12, back: 240, tile: 18 }, mirror: { holds: 40, back: 230, tile: 19 } };
function startCrumble(tx, ty, kind = 'plank', delay = 0) {
  if (!G.crumbles.some(c => c.tx === tx && c.ty === ty)) G.crumbles.push({ tx, ty, t: -delay, gone: false, kind });
}
// 镜影台: the whole slab rings like glass, holds for a moment, and breaks; the first time, the wick learns why
function shatterFalse(L, tx, ty) {
  if (G.crumbles.some(c => c.tx === tx && c.ty === ty)) return;
  let a = tx, b = tx;
  while (L.get(a - 1, ty) === 18) a--;
  while (L.get(b + 1, ty) === 18) b++;
  for (let x = a; x <= b; x++) startCrumble(x, ty, 'fake');
  Sfx.play('clink', tx * T + 8, 0.78); G.shake = Math.max(G.shake, 3);
  const R = G.run;
  if (R && !R.fakeTold && STORY.mirror) { R.fakeTold = true; whisper(fmt(STORY.mirror.fake), { follow: G.player, kind: 'hint', life: 220 }); }
}
// a rotten plank gives way after a while and grows back; a false slab of ice breaks almost at once and comes back later;
// the mirror floor of 维恩's lake cracks, gives way into the water, and freezes over again
function updateCrumbles(L) {
  for (const c of G.crumbles) {
    const K = CRUMBLE[c.kind] || CRUMBLE.plank;
    c.t++;
    if (!c.gone && c.t === K.holds) {
      c.gone = true; L.set(c.tx, c.ty, 0);
      if (c.kind === 'plank') { Sfx.play('crumble', c.tx * T); Particles.burst(c.tx * T + 8, c.ty * T + 2, 8, '#b5875f', 1.5, 20); }
      else { Sfx.play('shatter', c.tx * T + 8, 0.8); Particles.burst(c.tx * T + 8, c.ty * T + 2, 10, '#e8f7ff', 1.8, 22); }
    }
    if (c.gone && c.t > K.back && !(G.player && aabb(G.player, { x: c.tx * T, y: c.ty * T, w: T, h: T }))) { L.set(c.tx, c.ty, K.tile); c.done = true; }
  }
  G.crumbles = G.crumbles.filter(c => !c.done);
}

// ---- 【裂镜片】: a dash leaves a mirror image of the wick behind; the first shot that touches it is thrown back ----
// The thrown-back shot flies at the nearest enemy. Thrown back by 焦黑噬影's own mirror, it flies at the wick instead.
const MIRROR_LIFE = 150;
function leaveMirror(o) { G.mirrors.push({ x: o.x, y: o.y, w: o.w, h: o.h, face: o.face || 1, life: MIRROR_LIFE, gdir: o.gdir || 1, foe: !!o.boss }); }
function updateMirrors(p) {
  for (const m of G.mirrors) {
    m.life--;
    if (m.foe) { // the boss's image throws the wick's own fireballs back
      for (const s of G.shots) if (!s.homing && !s.mirrored && aabb(s, m)) { s.life = 0; mirrorBreak(m); G.hazards.push({ kind: 'orb', x: s.x, y: s.y, w: 8, h: 8, vx: -s.vx * 0.5, vy: -1, life: 220, homing: true }); break; }
      continue;
    }
    for (const h of G.hazards) {
      if (h.life <= 0 || !SOFT_SHOTS.includes(h.kind) || !aabb(h, m)) continue;
      h.life = 0; mirrorBreak(m);
      const t = nearestEnemy(h.x, h.y, 400);
      G.shots.push({ x: h.x, y: h.y, w: 6, h: 6, vx: -(h.vx || 0) || -m.face * 2, vy: -Math.abs(h.vy || 1), life: 120, homing: true, target: t, hit: new Set(), mirrored: true });
      break;
    }
  }
  G.mirrors = G.mirrors.filter(m => m.life > 0);
}
function mirrorBreak(m) {
  m.life = 0; Sfx.play('clink'); Sfx.play('zap');
  Particles.burst(m.x + m.w / 2, m.y + m.h / 2, 14, '#e8f7ff', 2, 22); ring(m.x + m.w / 2, m.y + m.h / 2, 18, '#cfe8f5');
}

// ---- companions: firefly and orbiting flames ----
const orbitOf = S => (S.orbitBig ? { r: 32, half: 7, turn: 0.1, dmg: 2 } : { r: 22, half: 4, turn: 0.07, dmg: 1 }); // 大火轮
const skyLight = (p, i) => { const a = G.frame * 0.06 + i * Math.PI * 0.4; return { x: p.cx + Math.cos(a) * 17, y: p.cy + Math.sin(a * 1.3) * 12 }; }; // 萤云: the i-th of five lights round the wick in the air
function updateCompanions(p) {
  const S = G.run.stats;
  if (S.firefly) {
    const f = G.firefly || (G.firefly = { x: p.cx, y: p.y - 12, t: 0 });
    f.t++;
    f.x += (p.cx - p.face * 14 - f.x) * 0.08; f.y += (p.y - 12 + Math.sin(f.t / 15) * 4 - f.y) * 0.08;
    if (f.t % (S.firefly > 1 ? 55 : 85) === 0) {
      const tgt = nearestEnemy(f.x, f.y, 170, true);
      if (tgt) spark(f.x, f.y, tgt, { vx: Math.sign(tgt.cx - f.x) * 2, vy: -1, life: 100 });
    }
  }
  if (S.skyGlow && !p.onGround && G.frame % 14 === 0) { const e = nearestEnemy(p.cx, p.cy, 190, true); if (e) { const w = skyLight(p, ri(0, 4)); spark(w.x, w.y, e); } } // 萤云
  const O = orbitOf(S);
  for (let i = 0; i < S.orbit; i++) {
    const a = G.frame * O.turn + i * Math.PI * 2 / S.orbit;
    const o = { x: p.cx + Math.cos(a) * O.r - O.half, y: p.cy + Math.sin(a) * O.r - O.half, w: O.half * 2, h: O.half * 2 };
    for (const e of G.enemies) if (targetable(e) && e.orbCd <= 0 && aabb(o, e)) { e.orbCd = 30; damageEnemy(e, O.dmg, 'orbit'); }
    for (const h of G.hazards) if (SOFT_SHOTS.includes(h.kind) && aabb(o, h)) { h.life = 0; Particles.burst(h.x, h.y, 5, '#ffb347', 1.2, 10); }
  }
}

// ---- 影潮: the shadow tide behind the wick (the 影潮追击 road) ----
// It breathes in and out as it comes, hurries only when it has fallen far behind, and hangs back when it is close. One bite
// of flame burns it: it draws back and gathers itself before it comes on again, and it never runs on past the wick, so the
// road ahead always stays clear. A lit street lamp holds it for a while, a fireball knocks it back, and after a fall it is
// behind the wick again. In a tower it rises from below by the same rules.
const TIDE = {
  start: 230, wait: 100,                                   // how far behind the wick it begins, and how long it holds still first
  speed: 0.55, perFloor: 0.015, speedMax: 0.8, tower: 0.6, // pixels a frame (the wick runs 1.75); slower up a tower
  far: 330, hurry: 0.02, hurryMax: 1.6,                    // further behind than this, it makes up ground
  near: 100, slow: 0.7,                                    // closer than this it slows down: a last chance to get away
  ebb: 5.5, ebbTo: 200, rest: 100,                         // after a bite: how fast and how far it draws back, how long it waits
  lamp: 150, shot: 12,                                     // how long a lit lamp holds it; how far a fireball knocks it back
  tears: 25                                                // for getting through (never bitten: the next blessing is 灯魂 or better)
};
function newTide(L, p) {
  const base = Math.min(TIDE.speedMax, TIDE.speed + runDiff() * TIDE.perFloor) * (L.vertical ? TIDE.tower : 1);
  const t = { up: !!L.vertical, x: 0, y: 0, base, rest: TIDE.wait, ebb: 0, ebbT: 0, knock: 0, held: null, bites: 0, burnt: 0, t: 0 };
  if (t.up) t.y = p.y + p.h + TIDE.start; else t.x = p.x - TIDE.start;
  return t;
}
const tideGap = (t, o) => (t.up ? t.y - (o.y + o.h) : o.x - t.x); // how far its edge still is from something (below 0: over it)
const tideMove = (t, d) => { if (t.up) t.y -= d; else t.x += d; }; // forward is towards the wick
// the wick was set back on its feet somewhere else (a fall): the tide is behind it there too
function tideBehind(p) {
  const t = G.tide; if (!t) return;
  const gap = tideGap(t, p); t.ebb = 0; t.knock = 0;
  if (gap < TIDE.ebbTo) { tideMove(t, gap - TIDE.ebbTo); t.rest = Math.max(t.rest, TIDE.rest * 0.6); }
}
// the lit lamp whose light its edge is just reaching, while that lamp still has strength to hold it
function tideLamp(t, v) {
  for (const l of G.level.lamps) {
    if (!l.lit || l.tideHold === 0) continue;
    const d = t.up ? t.y - (l.y + 30) : l.x - 6 - t.x;
    if (d >= -1 && d <= v + 1) return l;
  }
  return null;
}
function updateTide(p) {
  const t = G.tide; if (!t) return;
  const R = G.run, tell = (k, kind) => { const told = R.tideTold || (R.tideTold = {}); if (!told[k] && STORY.tide) { told[k] = true; whisper(fmt(STORY.tide[k]), { follow: p, kind, life: 200 }); } };
  t.t++; t.held = null; if (t.burnt > 0) t.burnt--;
  if (t.t === 40) tell('first', 'hint');
  for (const s of G.shots) { // a fireball flies into it and knocks it back
    if (s.life <= 0 || tideGap(t, { x: s.x + s.w / 2, y: s.y, h: s.h / 2 }) > 0) continue;
    s.life = 0; t.knock = Math.min(48, t.knock + TIDE.shot); t.burnt = Math.max(t.burnt, 10);
    Particles.burst(s.x, s.y, 8, '#b18cff', 1.8, 18); Sfx.play('hiss', s.x, 0.6);
  }
  const gap = tideGap(t, p);
  if (t.knock > 0) { const d = Math.min(3, t.knock); t.knock -= d; tideMove(t, -d); }
  else if (t.ebb) { if (gap < t.ebb && t.ebbT++ < 90) tideMove(t, -TIDE.ebb); else t.ebb = 0; }
  else if (t.rest > 0) t.rest--;
  else {
    let v = t.base * (1 + 0.5 * Math.sin(t.t / 50));
    if (gap > TIDE.far) v += Math.min(TIDE.hurryMax, (gap - TIDE.far) * TIDE.hurry); else if (gap < TIDE.near) v *= TIDE.slow;
    const lamp = t.held = tideLamp(t, v);
    if (lamp) {
      lamp.tideHold = (lamp.tideHold === undefined ? TIDE.lamp : lamp.tideHold) - 1;
      if (lamp.tideHold % 5 === 0) Particles.list.push({ x: lamp.x + rnd(-8, 4), y: lamp.y + rnd(0, 30), vx: -rnd(0.4, 1.2), vy: -rnd(0.2, 0.8), life: 24, max: 24, color: pick(['#ffd75e', '#b18cff']), grav: 0, size: 2 });
      if (lamp.tideHold === TIDE.lamp - 1) Sfx.play('hiss', lamp.x);
      if (gap < 260) tell('lamp', 'hint');
    } else tideMove(t, Math.min(v, Math.max(0, gap + 6))); // never on past the wick
  }
  if (!t.ebb && tideGap(t, p) < 0 && p.hurt(1)) { // one bite, and it is burnt
    if (G.state !== 'play') return;
    t.bites++; t.ebb = TIDE.ebbTo; t.ebbT = 0; t.rest = TIDE.rest; t.burnt = 60;
    if (t.up) { p.vy = -7; p.onGround = false; } else { p.vx = 2.2; p.vy = -3.5; }
    p.boostT = Math.max(p.boostT, 120); p.boostLv = Math.max(p.boostLv, 3); // the flame flares up: a head start
    ring(p.cx, p.cy, 80, flameNow()); Sfx.play('dissolve', p.cx, 0.7);
    tell('bite', 'hint');
  }
  for (const e of G.enemies) if (!e.dead && !e.boss && !e.friendly && tideGap(t, { x: e.x + e.w, y: e.y - e.h, h: e.h }) < 0) e.dead = true; // the shadows it runs over become part of it
  if (G.frame % 4 === 0) Particles.list.push(t.up
    ? { x: rnd(0, VW), y: t.y + rnd(-4, 4), vx: rnd(-0.5, 0.5), vy: -rnd(0.2, 1), life: 30, max: 30, color: '#3b2a5e', grav: 0, size: 3 }
    : { x: t.x + rnd(-4, 4), y: rnd(0, VH), vx: rnd(0.2, 1), vy: rnd(-0.5, 0.5), life: 30, max: 30, color: '#3b2a5e', grav: 0, size: 3 });
}
function tideLabel() { const t = G.tide; return t && G.player ? `影潮在${t.up ? '脚下' : '身后'} ${Math.max(0, Math.round(tideGap(t, G.player) / T))} 格` : ''; }

// ---- street lamps: lit ones stay lit across runs, and a lit lamp is warm ----
function updateLamps(p) {
  const R = G.run, S = R.stats, L = G.level;
  for (const l of L.lamps) {
    lampSparks(l, L.lamps.indexOf(l)); // 灯塔
    if (!l.lit) { if (l.flick > 0) l.flick--; else if (Math.random() < 0.004) l.flick = ri(6, 30); } // someone keeps trying to relight them
    const foot = l.y + 30, near = Math.abs(p.cx - (l.x + 4)) <= 12 && p.y + p.h >= l.y && p.y < foot;
    if (near && l.snuffed) { l.snuffed = false; l.lit = true; Sfx.play('lamp', l.x); Music.strum(); ring(l.x + 4, l.y + 4, 26, '#ffd75e'); Particles.burst(l.x + 4, l.y + 4, 12, '#ffd75e', 1.6, 24); }
    if (near && !l.visited) {
      l.visited = true; p.safe = { x: l.x - 2, y: foot - p.h - 0.01 };
      if (!l.lit) {
        l.lit = true; R.lampsLit++; if (!Demo.on) Meta.unlock('lit_lamp_ids', l.id);
        addTears(3 * S.coinMult); Sfx.play('lamp', l.x); Music.strum(); Particles.burst(l.x + 4, l.y + 4, 24, '#ffd75e', 2.2, 36);
        floatText(l.x + 4, l.y - 8, '+3', '#ffd75e');
      } else { Sfx.play('ember', l.x, 0.55); ring(l.x + 4, l.y + 4, 26, '#ffd75e'); }
      if (S.lampKeep) lampFlash(p, l); // 守灯
      if (S.lampWish) { R.flame_hp = Math.min(R.flame_max, R.flame_hp + 15); if (R.shield < shieldsPerFloor(R) + 1) R.shield++; ring(l.x + 4, l.y + 4, 40, '#ffd75e'); Sfx.play('heal'); }
      if (L.lamps.every(x => x.visited)) { G.allLamps = true; ring(l.x + 4, l.y + 4, 60, '#ffd75e'); }
    }
    if (l.lit && Math.abs(p.cx - (l.x + 4)) < 28 && Math.abs(p.y + p.h - foot) < 40 && R.flame_hp < R.flame_max && G.frame % (S.lampKeep ? 7 : 20) === 0) {
      R.flame_hp = Math.min(R.flame_max, R.flame_hp + 1);
      Particles.list.push({ x: p.cx + rnd(-4, 4), y: p.y + p.h, vx: 0, vy: -0.6, life: 26, max: 26, color: '#ffd75e', grav: 0, size: 1 });
    }
  }
}

// 吞火, 赫尔's craft turned around: a shadow blows out a lamp the wick lit. Only for this visit: touch it and it burns again.
function blowOutLamp(l, e) {
  l.lit = false; l.snuffed = true; l.flick = 0;
  Sfx.play('snuff', l.x); Particles.burst(l.x + 4, l.y + 4, 14, '#4a3a6a', 1.4, 28);
  const R = G.run, p = G.player;
  if (!R.snuffTold && p) { R.snuffTold = true; whisper(fmt(STORY.devour.snuff), { follow: p, kind: 'night', life: 220 }); }
}
// 吞火, 维恩's craft: hit, the shadow splits off a reflection of itself (one hit), on its far side from the wick
function splitImage(e) {
  e.split = true;
  const p = G.player, L = G.level, side = p && p.cx < e.cx ? 1 : -1;
  let x = e.x + side * 18;
  if (L.solid(Math.floor((x + e.w / 2) / T), Math.floor((e.y + e.h / 2) / T))) x = e.x - side * 18;
  const o = new Enemy(e.type, x, e.y + e.h, runDiff(), { image: true });
  o.hp = o.maxHp = 1; o.dir = -e.dir; o.state = e.state === 'hang' ? 'fly' : e.state; o.y = e.y; G.enemies.push(o);
  Sfx.play('clink'); Particles.burst(o.cx, o.y + o.h / 2, 12, '#e8f7ff', 1.6, 22); ring(o.cx, o.y + o.h / 2, 16, '#e8f7ff');
  if (!G.run.mirrorTold && p) { G.run.mirrorTold = true; whisper(fmt(STORY.devour.mirror), { follow: p, kind: 'night', life: 200 }); }
}
// standing in the light of a lit street lamp (or one of 赫尔's burning lamps)
function inLampLight(p) {
  for (const l of G.level.lamps) if (l.lit && Math.abs(p.cx - (l.x + 4)) < 48 && p.y + p.h > l.y - 24 && p.y < l.y + 40) return true;
  for (const q of G.posts) if (q.lit && Math.abs(p.cx - (q.x + 8)) < 44) return true;
  return false;
}
// 吞火: a stolen fire burns too hot and wastes itself, but never below a quarter, and not while a lamp shares its light
function drainFlame(p) {
  const R = G.run; if (!R.drain) return;
  const floor = R.flame_max * ROUTE_FX.devour.drainFloor;
  if (R.flame_hp <= floor || inLampLight(p)) return;
  const d = Math.min(R.drain / 60, R.flame_hp - floor);
  R.flame_hp -= d; R.drainLoss += d;
  if (G.frame % 14 === 0) Particles.list.push({ x: p.cx + rnd(-2, 2), y: p.y - 6, vx: rnd(-0.3, 0.3), vy: -rnd(0.6, 1.1), life: 22, max: 22, color: ROUTE_FX.devour.color, grav: 0, size: 1 });
}

// ---- 余烬生花: embers that melt frozen wax ----
function spawnEmber(x, y, vx, vy) { if (G.embers.length < 140) G.embers.push({ x, y, vx, vy, life: rnd(28, 50) }); }
function updateEmbers(L) {
  for (const m of G.embers) {
    m.life--; m.vy = Math.min(m.vy + 0.09, 2.4); m.vx *= 0.97; m.x += m.vx; m.y += m.vy;
    if (!L) continue;
    const tx = Math.floor(m.x / T), ty = Math.floor(m.y / T), v = L.get(tx, ty);
    if (FROZEN[v]) { addHeat(L, tx, ty, 1); m.life = 0; Particles.list.push({ x: m.x, y: m.y, vx: 0, vy: -0.5, life: 12, max: 12, color: '#f6f1e4', grav: 0, size: 1 }); }
    else if (SOLID_T[v] === 1) m.life = 0;
  }
  G.embers = G.embers.filter(m => m.life > 0);
}
function addHeat(L, tx, ty, amt) {
  const f = FROZEN[L.get(tx, ty)]; if (!f) return;
  const k = ty * L.stride + tx, h = (G.heat.get(k) || 0) + amt;
  if (h >= f.heat) { G.heat.delete(k); meltTile(L, tx, ty); } else G.heat.set(k, h);
}
function meltTile(L, tx, ty) {
  const v = L.get(tx, ty), f = FROZEN[v]; if (!f) return;
  L.set(tx, ty, f.to); G.heat.delete(ty * L.stride + tx); Sfx.play('melt', tx * T);
  Particles.burst(tx * T + 8, ty * T + 8, 10, '#f1e4c6', 1.6, 26);
  for (let i = 0; i < 4; i++) Particles.list.push({ x: tx * T + rnd(2, 14), y: ty * T + T - 2, vx: 0, vy: rnd(0.3, 1), life: 30, max: 30, color: '#e8d6ae', grav: 0.05, size: 1 });
  if (v === 10) for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) if (L.get(tx + dx, ty + dy) === 10) G.melts.push({ tx: tx + dx, ty: ty + dy, t: 8 }); // the wall gives way piece by piece
  if (f.to === 8) G.bumps.push({ tx, ty, t: 10, squash: true });
}
function updateMelts(L) {
  for (const m of G.melts) if (--m.t <= 0) { meltTile(L, m.tx, m.ty); m.done = true; }
  G.melts = G.melts.filter(m => !m.done);
}
function updateFireflies() {
  let i = 0;
  for (const f of G.fireflies) {
    f.t++; f.life--;
    if (f.guest > 0 && G.player && G.state === 'play') guestLight(f, G.player, i++); // 引萤
    else { f.x += f.vx + Math.sin(f.t / 14) * 0.3; f.y += f.vy; f.vy *= 0.996; }
  }
  G.fireflies = G.fireflies.filter(f => f.life > 0);
}
// an old picture on a wall: the first time this run the wick walks under it, it remembers what it shows.
// The memory waits until the chapter's title card has gone, so the two never cover each other.
function updatePaintings(p) {
  for (const a of G.level.paintings) {
    if (a.seen || Math.abs(p.cx - (a.x + a.w / 2)) > 20) continue;
    a.seen = true;
    const l = loreById(a.lore); if (l && !G.run.loreRun.includes(l.id)) G.memQueue.push(l);
  }
  if (G.memQueue.length && byId('banner').hidden) {
    const l = G.memQueue.shift(); learnLore(l); whisper(fmt(l.text), { follow: p, kind: 'memory', life: 260 });
  }
}
// the first time this run the wick comes to the lake's false slabs or a reflection, a line says what to look for
function updateMarks(p) {
  const R = G.run, L = G.level;
  for (const m of L.marks) {
    if (m.done || p.cx < m.x - 70) continue;
    m.done = true;
    const told = R.marksTold || (R.marksTold = {});
    if (told[m.key] || !STORY.mirror || p.cx > m.x + 160) continue; // already past it (a debug jump): say nothing
    told[m.key] = true;
    whisper(fmt(STORY.mirror[m.key === 'pond' && R.seeHidden ? 'pond_keep' : m.key]), { follow: p, kind: 'hint', life: 260 });
    return; // one line at a time
  }
}
// wax statues murmur as the wick passes (twice a floor at most), and answer the fire it carries:
// 分火 wakes them, and the first one woken on a floor leaves a seal box; 吞火 melts the ones it comes close to.
function updateStatues(p) {
  const L = G.level, lines = STORY.statues[L.ch], R = G.run, out = L.kind !== 'boss';
  for (const s of L.statues) {
    const d = Math.abs(p.y + p.h - s.y) < 40 ? Math.abs(p.cx - (s.x + 6)) : 999; // (in a tower, only on the same floor)
    if (out && R.route === 'share' && !s.wake && d < 40) wakeStatue(s, L, lines);
    if (s.wake > 0 && s.wake < 1) {
      s.wake = Math.min(1, s.wake + 1 / 70);
      if (G.frame % 4 === 0 && s.wake < 0.6) Particles.list.push({ x: s.x + rnd(0, 12), y: s.y - rnd(4, 26), vx: rnd(-0.6, 0.6), vy: -rnd(0.2, 0.8), life: 22, max: 22, color: '#e8d6ae', grav: 0.1, size: 1 });
    }
    if (out && R.route === 'devour' && d < 44 && !s.slump && !s.wake) s.slump = 0.01; // the heat reaches it: once started, it does not stop
    if (s.slump > 0 && s.slump < 1 && !L.boss) meltStatue(s);
    if (!lines || s.spoke || d > 26 || s.wake || s.slump > 0.2) continue;
    s.spoke = true;
    if (G.statueTalk >= 2 || (R.statueFirst && Math.random() < 0.5)) continue;
    const text = R.statueFirst ? pick(lines.lines) : lines.first;
    R.statueFirst = true; G.statueTalk++;
    whisper(fmt(text), { at: { x: s.x + 6, y: s.y - 32 }, kind: 'statue' });
  }
}
function wakeStatue(s, L, lines) {
  s.wake = 0.01; s.spoke = true; Sfx.play('heal');
  Particles.burst(s.x + 6, s.y - 14, 14, '#e8d6ae', 1.4, 26); ring(s.x + 6, s.y - 14, 22, ROUTE_FX.share.color);
  if (L.wokeBox) return;
  L.wokeBox = true; // the first one woken on this floor leaves a seal box over its head
  const tx = Math.floor((s.x + 6) / T), gy = Math.round(s.y / T);
  for (const dx of [0, 1, -1, 2, -2, 3, -3, 4, -4]) { // the nearest spot with open air over it
    const x = tx + dx, v = L.get(x, gy);
    if (!(SOLID_T[v] === 1 || isOneWay(v)) || [1, 2, 3, 4, 5].some(k => L.get(x, gy - k))) continue;
    L.set(x, gy - 4, 3); s.box = { tx: x, ty: gy - 4 }; G.bumps.push({ tx: x, ty: gy - 4, t: 8 });
    Particles.burst(x * T + 8, (gy - 4) * T + 8, 16, ROUTE_FX.share.color, 1.8, 24);
    break;
  }
  if (!s.box) for (let i = 0; i < 4; i++) G.pickups.push(makePickup('tear', s.x + 6, s.y - 24, rnd(-1.4, 1.4), rnd(-4, -2.5))); // nowhere to put it: the tears, then
  if (lines && lines.woken) whisper(fmt(pick(lines.woken)), { at: { x: s.x + 6, y: s.y - 32 }, kind: 'statue' });
}
function meltStatue(s) {
  s.slump = Math.min(1, s.slump + 0.011);
  if (G.frame % 5 === 0) Particles.list.push({ x: s.x + rnd(0, 12), y: s.y - 22 * (1 - s.slump * 0.65) + rnd(0, 8), vx: rnd(-0.2, 0.2), vy: rnd(0.2, 0.6), life: 24, max: 24, color: '#e8d6ae', grav: 0.08, size: 1 });
  if (s.slump >= 1) { // 影势: every eight; at 8, 16 and 24, 蜡魂 rise on the next floor (state.js DEVOUR_WORLD.souls)
    const R = G.run; Sfx.play('hiss'); Particles.burst(s.x + 6, s.y - 3, 8, '#cfc3a6', 1, 18);
    R.melted++; R.soulsDue = Math.max(R.soulsDue || 0, soulsAt(R.melted));
  }
}

// ---- 分火: the lights the companions leave on the way (level.js shareWorld) ----
// Touch one and it gives back ROUTE_FX.share.allyHeal flame, once; at full flame it waits for later. A 扑灯影 that reaches
// one gnaws it out (enemies.js pouncerAI): stomp the shade before it is done and the light comes back.
const HEAL_COLOR = { lamp: '#ffd166', dew: '#bfe9ff', mirror: '#e8f7ff' };
const healBox = h => ({ x: h.x - 7, y: h.y - 18, w: 14, h: 18 });
function updateHeals(p) {
  const L = G.level, R = G.run;
  for (const h of L.heals) {
    h.t++;
    if (h.used) continue;
    if (h.eater && (h.eater.dead || h.eater.state !== 'feed')) { // the shade was caught at it
      if (h.eater.dead && h.dim > 0.05) {
        Particles.burst(h.x, h.y - 10, 12, HEAL_COLOR[h.kind], 1.5, 22);
        if (!R.lightSaved) { R.lightSaved = true; whisper(fmt(STORY.lights.saved), { follow: p, kind: 'ally', life: 180 }); }
      }
      h.eater = null;
    }
    if (!h.eater && h.dim > 0) h.dim = Math.max(0, h.dim - 0.03);
    if (!aabb(p, healBox(h))) { h.near = false; continue; }
    const missing = R.flame_max - R.flame_hp;
    if (missing < 1) { // full: it stays for later
      if (!h.near && !R.lightFull) { R.lightFull = true; whisper(fmt(STORY.lights.full), { follow: p, kind: 'ally', life: 180 }); }
      h.near = true; continue;
    }
    const n = Math.min(ROUTE_FX.share.allyHeal, missing), c = HEAL_COLOR[h.kind];
    R.flame_hp += n; h.used = true; h.eater = null; h.dim = 0; R.lightsUsed = (R.lightsUsed || 0) + 1;
    Sfx.play('heal'); floatText(h.x, h.y - 26, '+' + Math.round(n), c);
    Particles.burst(h.x, h.y - 10, 18, c, 1.8, 26); ring(h.x, h.y - 10, 24, c);
    const a = G.allies.find(o => o.key === h.ally); if (a) a.flash = 24;
    R.lightsTold = R.lightsTold || {};
    if (!R.lightsTold[h.ally]) { R.lightsTold[h.ally] = true; whisper(fmt(STORY.lights.heal[h.ally]), { follow: p, kind: 'ally', life: 200 }); }
  }
}
function snuffHeal(h, e) {
  const R = G.run, p = G.player;
  h.used = true; h.snuffed = true; h.eater = null; h.dim = 1; R.lightsSnuffed = (R.lightsSnuffed || 0) + 1;
  Sfx.play('hiss'); Particles.burst(h.x, h.y - 10, 16, '#2a2140', 1.4, 30); ring(h.x, h.y - 10, 18, '#4a3a6a');
  if (!R.lightSnuffedTold && p) { R.lightSnuffedTold = true; whisper(fmt(STORY.lights.snuffed), { follow: p, kind: 'ally', life: 200 }); }
}
// ---- 守火 (level.js keepWorld) ----
// 守密影 beaten: a parting line, and every shrine in its room lights up
function wardenGone(e) {
  const L = G.level, lines = STORY.keep.warden.gone, R = G.run;
  whisper(fmt(lines[(R.wardenGoneN = (R.wardenGoneN || 0) + 1) % lines.length]), { at: { x: e.cx, y: e.y - 6 }, kind: 'night', life: 220 });
  for (const s of L.shrines) if (s.locked) {
    s.locked = false;
    Particles.burst(s.x, s.y - 14, 16, ROUTE_FX.keep.color, 1.8, 30); ring(s.x, s.y - 14, 18, ROUTE_FX.keep.color);
  }
  Sfx.play('perk');
}
// 隐影: how much of a hidden shadow shows: all of it well inside the wick's light, nothing past the light's edge
function veilShow(e) {
  const p = G.player; if (!p || G.unlit || !G.run) return 0;
  const r = wickLightR(p), d = Math.hypot(e.cx - p.cx, e.y + e.h / 2 - p.y);
  return clamp((r * VEIL.edge - d) / (r * VEIL.fade), 0, 1);
}
const VEIL = { edge: 1.05, fade: 0.25 }; // shows from 1.05 × the light's radius, fully from 0.8 ×
// ---- 青焰密室: touch a shrine and pick one blessing of 灯魂 rarity or better ----
function updateShrines(p) {
  const L = G.level, R = G.run;
  if (L.secret && !R.secretTold && Math.abs(p.cx - L.secret.from - 3 * T) < 90 && Math.abs(p.y + p.h - (L.secret.fy || GY * T)) < 60) { // the first time: say what the blue fire shows
    R.secretTold = true; whisper(fmt(STORY.secret.hint), { follow: p, kind: 'hint', life: 220 });
  }
  if (!R.starsTold && L.stars.some(st => p.cx > st.x - 30 && p.cx < st.x + st.w && Math.abs(p.y + p.h - st.y) < 7 * T)) { // the first stretch of star bridge
    R.starsTold = true; whisper(fmt(STORY.keep.stars), { follow: p, kind: 'hint', life: 220 });
  }
  for (const s of L.shrines) {
    if (s.used || !aabb(p, { x: s.x - 6, y: s.y - 22, w: 12, h: 22 })) continue;
    if (s.locked) { // 守密影 is still here: the shrine stays dark
      if (!R.lockedTold) { R.lockedTold = true; whisper(fmt(STORY.keep.locked), { follow: p, kind: 'hint', life: 200 }); }
      continue;
    }
    s.used = true; Sfx.play('perk'); G.shake = 4;
    Particles.burst(s.x, s.y - 12, 24, ROUTE_FX.keep.color, 2, 30); ring(s.x, s.y - 12, 30, ROUTE_FX.keep.color);
    showPerkChoice('secret');
    return;
  }
}
