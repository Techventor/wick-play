'use strict';
// ---- 雨之森: the cold rain, places to hide from it, the wind lanterns, and the keepers who walk with the wick ----
// The rain comes and goes. While it pours, every second out in the open costs flame (never below a tenth, never out).
// Shelter: anything overhead (roofOver in level.js), 赫尔's umbrella, the 冷露瓶, or the clear blue fire of 守火.
// In a keeper's arena it only drizzles: there, her rain is in her attacks.
const RAIN = { dry: [220, 300], drizzle: 90, pour: [260, 330], drain: 1.8, floor: 0.1 }; // frames; drain is flame per second
const RAIN_NEXT = { dry: 'drizzle', drizzle: 'pour', pour: 'dry' };
const rainLen = ph => { const v = RAIN[ph]; return Array.isArray(v) ? ri(v[0], v[1]) : v; };
const rainProof = R => (R.weatherProof ? 'keep' : R.stats.rainProof ? 'dew' : '');
function newRain(B, boss) {
  if (!B.rain) return null;
  return { phase: boss ? 'drizzle' : 'dry', t: 0, len: boss ? Infinity : rainLen('dry'), k: boss ? 0.4 : 0, boss: !!boss, covered: false, proof: '' };
}
function updateRain(p) {
  const w = G.rain; if (!w) return;
  const R = G.run;
  if (++w.t >= w.len) {
    w.phase = RAIN_NEXT[w.phase]; w.t = 0; w.len = rainLen(w.phase);
    if (w.phase === 'drizzle' && !R.rainTold) { // the first rain of the run: say what it does, and what keeps it off
      R.rainTold = true;
      const say = STORY.rain[rainProof(R) || (G.allies.some(a => a.key === 'lamplighter') ? 'umbrella' : 'warn')];
      whisper(fmt(say), { follow: p, kind: 'hint', life: 240 });
    }
  }
  w.k += ((w.boss ? 0.4 : w.phase === 'pour' ? 1 : w.phase === 'drizzle' ? 0.35 : 0) - w.k) * 0.03;
  w.proof = rainProof(R);
  w.covered = roofOver(G.level, p.cx, p.y) || umbrellaOver(p);
  if (w.k > 0.3) rainSplash();
  if (w.boss || w.phase !== 'pour' || w.k < 0.5) return;
  if (w.proof) { // the rain runs off the clear blue fire, or never reaches the wick under the cold dew
    if (G.frame % 9 === 0) Particles.list.push({ x: p.cx + rnd(-7, 7), y: p.y - 9, vx: rnd(-0.6, 0.6), vy: -0.3, life: 14, max: 14, color: w.proof === 'keep' ? ROUTE_FX.keep.color : '#cfe6ff', grav: 0.05, size: 1 });
    return;
  }
  if (w.covered) return;
  const loss = Math.min(RAIN.drain / 60, R.flame_hp - R.flame_max * RAIN.floor);
  if (loss <= 0) return;
  R.flame_hp -= loss; R.rainLoss += loss;
  if (G.frame % 6 === 0) Particles.list.push({ x: p.cx + rnd(-3, 3), y: p.y - 5, vx: rnd(-0.3, 0.3), vy: -rnd(0.4, 0.9), life: 20, max: 20, color: '#cfd8dc', grav: 0, size: 1 }); // the flame hisses
  if (G.frame % 50 === 0) Sfx.play('hiss');
}
// 吞火, 缪拉's craft: a shadow carrying a patch of her rain (drawn with it, draw-actors.js). Under it the wick loses flame
// as out in a downpour, never below a tenth; the 冷露瓶 keeps it off. Two such shadows over the wick rain twice as hard.
const CLOUD = { half: 16, reach: 120 }; // px either side of the shadow, and down from it
function rainCloud(e, p) {
  if (!p || G.state !== 'play') return;
  const top = e.y - 10, R = G.run;
  if (Math.abs(p.cx - e.cx) > CLOUD.half || p.y + p.h < top || p.y > top + CLOUD.reach || rainProof(R)) return;
  const loss = Math.min(RAIN.drain / 60, R.flame_hp - R.flame_max * RAIN.floor);
  if (loss <= 0) return;
  R.flame_hp -= loss; R.rainLoss += loss;
  if (G.frame % 6 === 0) Particles.list.push({ x: p.cx + rnd(-3, 3), y: p.y - 5, vx: rnd(-0.3, 0.3), vy: -rnd(0.4, 0.9), life: 20, max: 20, color: '#cfd8dc', grav: 0, size: 1 });
  if (G.frame % 50 === 0) Sfx.play('hiss');
  if (!R.cloudTold) { R.cloudTold = true; whisper(fmt(STORY.devour.cloud), { follow: p, kind: 'night', life: 200 }); }
}
// little splashes wherever the rain lands on screen
function rainSplash() {
  const L = G.level, n = G.rain.k > 0.7 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const x = G.camX + rnd(0, VW), tx = Math.floor(x / T);
    let y = GY * T + 4; // the water of a pond, if nothing is above it
    for (let ty = 0; ty < ROWS; ty++) { const v = L.get(tx, ty); if (SOLID_T[v] === 1 || v === 6 || v === 7 || v === 14) { y = ty * T; break; } }
    Particles.list.push({ x, y: y - 1, vx: rnd(-0.5, 0.5), vy: -rnd(0.4, 1.1), life: 10, max: 10, color: '#9fc6d8', grav: 0.12, size: 1 });
  }
}
// drawn over the lighting, so the rain shows even in the dark
function drawRain(camX) {
  const w = G.rain; if (!w || w.k < 0.03) return;
  const n = Math.round(w.k * 160), span = VW + 60;
  ctx.strokeStyle = 'rgba(190,220,235,0.3)'; ctx.lineWidth = 1; ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const sp = 6 + hash(i, 2) * 3, len = 4 + hash(i, 3) * 8 * w.k;
    const x = (((hash(i, 1) * span + G.frame * 1.3 - camX) % span) + span) % span - 30;
    const y = ((hash(i, 4) * (VH + 30) + G.frame * sp) % (VH + 30)) - 15;
    ctx.moveTo(x, y); ctx.lineTo(x + len * 0.2, y + len);
  }
  ctx.stroke();
}
const rainLabel = () => { // a word for the HUD about the weather
  const w = G.rain; if (!w || w.boss) return '';
  if (w.phase === 'drizzle') return '要下雨了';
  if (w.phase !== 'pour') return '';
  return w.proof === 'keep' ? '青焰不怕雨' : w.proof === 'dew' ? '冷露瓶挡雨' : w.covered ? '避雨中' : '冷雨扣火';
};

// ---- 风之钟楼: the crosswind ----
// Every little while a gust blows across the tower: first a rising whistle (将起风), then a few seconds of wind that pushes the
// wick sideways, harder in the air than on its feet. Close behind a wall on the side the wind comes from, the wick is in the lee.
// 守火's clear blue fire stands straight in it. In the belfry at the top there is no wind: the night holds its breath.
const WIND = { calm: [200, 280], rise: 80, gust: [150, 210], ground: 0.5, air: 0.8 }; // frames; the push is in pixels per frame
const WIND_NEXT = { calm: 'rise', rise: 'gust', gust: 'calm' };
const windLen = ph => { const v = WIND[ph]; return Array.isArray(v) ? ri(v[0], v[1]) : v; };
function newWind(B, boss) {
  if (!B.wind || boss) return null;
  return { phase: 'calm', t: 0, len: windLen('calm'), dir: Math.random() < 0.5 ? -1 : 1, k: 0, lee: false, proof: false, pushed: 0 };
}
// a wall on the side the wind comes from, at most two tiles away, at the wick's height
function inLee(L, p, dir) {
  const ty0 = Math.floor(p.y / T), ty1 = Math.floor((p.y + p.h - 1) / T);
  const tx0 = Math.floor((dir > 0 ? p.x - 1 : p.x + p.w + 1) / T);
  for (let i = 0; i < 3; i++) for (let ty = ty0; ty <= ty1; ty++) if (L.solid(tx0 - dir * i, ty)) return true;
  return false;
}
// move an actor sideways without touching its own speed (so the wind adds to its run instead of replacing it)
function pushX(e, L, dx) {
  const vx = e.vx, hw = e.hitWall, wt = e.wallTile;
  e.vx = dx; moveX(e, L); e.vx = vx; e.hitWall = hw; e.wallTile = wt;
}
function updateWind(p) {
  const w = G.wind; if (!w) return;
  const R = G.run, L = G.level, q = L.toy;
  if (q && q.near && q.blocks.length && q.state !== 'gone') { w.phase = 'calm'; w.t = 0; } // it holds its breath for a 顽影's game (toys.js)
  else if (++w.t >= w.len) {
    w.phase = WIND_NEXT[w.phase]; w.t = 0; w.len = windLen(w.phase);
    if (w.phase === 'rise') {
      w.dir = Math.random() < 0.5 ? -1 : 1; Sfx.play('wind');
      if (!R.windTold) { R.windTold = true; whisper(fmt(STORY.wind[R.weatherProof ? 'keep' : 'warn']), { follow: p, kind: 'hint', life: 240 }); }
    }
  }
  w.k += ((w.phase === 'gust' ? 1 : w.phase === 'rise' ? 0.15 : 0) - w.k) * 0.04;
  w.proof = !!R.weatherProof;
  w.lee = inLee(L, p, w.dir);
  if (w.k < 0.05) return;
  for (const q of Particles.list) q.x += w.dir * w.k * 0.6; // sparks and dust go with the wind
  if (w.k > 0.3 && G.frame % 4 === 0) Particles.list.push({ x: G.camX + (w.dir > 0 ? -4 : VW + 4), y: G.camY + rnd(10, VH - 10), vx: w.dir * rnd(3, 5), vy: rnd(-0.2, 0.2), life: 90, max: 90, color: '#8a84a0', grav: 0, size: 1 });
  if (w.proof) { // the clear blue fire stands straight; a few blue sparks are torn off it, nothing more
    if (w.k > 0.5 && G.frame % 10 === 0) Particles.list.push({ x: p.cx, y: p.y - 8, vx: w.dir * rnd(1, 2), vy: -rnd(0.2, 0.6), life: 18, max: 18, color: ROUTE_FX.keep.color, grav: 0, size: 1 });
    return;
  }
  if (w.lee || p.riding) return; // behind a wall, or holding on to a lift
  const dx = w.dir * w.k * (p.onGround ? WIND.ground : WIND.air);
  pushX(p, L, dx); w.pushed += Math.abs(dx);
}
// streaks of wind across the screen, drawn over the lighting like the rain
function drawWind() {
  const w = G.wind; if (!w || w.k < 0.04) return;
  const n = Math.round(w.k * 44), span = VW + 140;
  ctx.strokeStyle = `rgba(205,205,235,${(0.1 + w.k * 0.16).toFixed(3)})`; ctx.lineWidth = 1; ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const sp = 5 + hash(i, 7) * 5, len = 8 + hash(i, 8) * 28 * w.k;
    const x = ((hash(i, 5) * span + G.frame * sp * w.dir) % span + span) % span - 70;
    const y = Math.round(hash(i, 6) * (VH - 8) + 4 + Math.sin(G.frame * 0.05 + i) * 2);
    ctx.moveTo(x, y + 0.5); ctx.lineTo(x - w.dir * len, y + 0.5 + Math.sin(i * 1.7) * 1.5);
  }
  ctx.stroke();
}
const windLabel = () => {
  const w = G.wind; if (!w) return '';
  if (w.phase === 'rise') return '将起风';
  if (w.phase !== 'gust' || w.k < 0.3) return '';
  return w.proof ? '青焰不怕风' : w.lee ? '避风中' : w.dir > 0 ? '横风 →' : '← 横风';
};

// ---- 雨幕织者's wind lanterns: touch one to light it; when all three burn, her curtain of rain parts ----
function updateLanterns(p) {
  for (const q of G.lanterns) {
    q.swing *= 0.97;
    if (q.lit || !aabb(p, { x: q.x - 3, y: q.y - 2, w: 16, h: 18 })) continue;
    q.lit = true; q.swing = 1; Sfx.play('heal'); Particles.burst(q.x + 5, q.y + 8, 16, flameNow(), 2, 26); ring(q.x + 5, q.y + 8, 24, flameNow());
    if (G.lanterns.every(o => o.lit)) { const m = G.enemies.find(e => e.type === 'myra' && !e.dead); if (m && m.guard) m.onLanternsLit(); }
  }
}

// ---- 同伴: keepers woken by 分火 walk behind the wick from the next chapter on ----
// 赫尔 follows a few steps back along the wick's path. In the rain he holds his old umbrella over it: close behind a walking
// wick he keeps it dry, but a dash or a long jump leaves him behind. His umbrella also catches 缪拉's falling rain.
function buildAllies() {
  const R = G.run, p = G.player;
  G.trail = [];
  G.allies = R && p ? alliesWith(R)
    .map((key, i) => ({ key, x: p.cx - 16 * (i + 1), y: p.y + p.h, face: 1, t: 0, flash: 0, lag: 8 + i * 10, open: false })) : [];
}
const umbrellaBox = a => ({ x: a.x + a.face * 14 - 17, y: a.y - 46, w: 34, h: 7 });
function umbrellaOver(p) {
  return G.allies.some(a => {
    if (a.key !== 'lamplighter' || !a.open) return false;
    const b = umbrellaBox(a);
    return Math.abs(b.x + b.w / 2 - p.cx) < 16 && b.y < p.y + 2;
  });
}
function updateAllies(p) {
  if (!G.allies.length) return;
  const away = p.gdir < 0; // nobody can follow the wick into a reflection: they wait on the shore and catch up after
  if (!away) { G.trail.push({ x: p.cx, y: p.y + p.h }); if (G.trail.length > 40) G.trail.shift(); }
  for (const a of G.allies) {
    a.t++; if (a.flash > 0) a.flash--;
    if (away) continue;
    const s = G.trail[Math.max(0, G.trail.length - 1 - a.lag)];
    a.x += (s.x - p.face * 8 - a.x) * 0.3; a.y += (s.y - a.y) * 0.3;
    a.face = p.cx >= a.x ? 1 : -1;
    if (a.key === 'mirror_smith') allyPlate(a, p);
    a.open = a.key === 'lamplighter' && ((!!G.rain && G.rain.k > 0.15) || G.hazards.some(h => h.kind === 'shard')); // rain, or mirror shards falling
    if (!a.open) continue;
    const b = umbrellaBox(a);
    for (const h of G.hazards) if (RAIN_SHOTS.includes(h.kind) && h.vy > 0 && aabb(h, b)) { h.life = 0; Particles.burst(h.x + h.w / 2, b.y, 4, '#cfe6ff', 1, 12); }
  }
}
// 缪拉 keeps the dew. Once a floor, when the wick falls into the water or up into the sky of a reflection,
// she catches it in a bubble and sets it back on the shore: no flame lost.
function allyCatch(p) {
  const a = G.allies.find(o => o.key === 'rain_weaver'); if (!a || a.caught || G.state !== 'play') return false;
  a.caught = true; a.flash = 30; Sfx.play('boing'); Sfx.play('heal');
  const s = p.safe; ring(s.x + p.w / 2, s.y + p.h / 2, 26, '#bfe9ff'); Particles.burst(s.x + p.w / 2, s.y + p.h / 2, 18, '#bfe9ff', 2, 30);
  whisper(fmt(STORY.allies.rain_weaver[G.level.vertical ? 'catch_tower' : 'catch']), { follow: p, kind: 'hint', life: 200 });
  return true;
}
// 维恩 keeps a shard of mirror. When the wick falls a long way with nothing below to catch it, she throws a slab of light
// under its feet (once every fifteen seconds). It holds for a few seconds, then fades.
const PLATE = { cd: 900, life: 200, w: 40, fall: 5.2, clear: 5 };
function allyPlate(a, p) {
  if (a.cd > 0) { a.cd--; return; }
  if (p.onGround || p.riding || p.gdir < 0 || p.vy < PLATE.fall || G.state !== 'play') return;
  const L = G.level, foot = p.y + p.h, ty0 = Math.floor(foot / T) + 1;
  for (let ty = ty0; ty <= ty0 + PLATE.clear; ty++) for (const tx of [Math.floor(p.x / T), Math.floor((p.x + p.w - 1) / T)]) {
    const v = L.get(tx, ty); if (SOLID_T[v] === 1 || isOneWay(v)) return; // something will catch it anyway
  }
  if (G.platforms.some(pl => Math.abs(pl.x + pl.w / 2 - p.cx) < pl.w / 2 + 6 && pl.y > foot && pl.y < foot + PLATE.clear * T)) return;
  const x0 = clamp(p.cx - PLATE.w / 2, T, L.w * T - T - PLATE.w), y0 = foot + 14;
  G.platforms.push({ x0, y0, x: x0, y: y0, w: PLATE.w, ax: 0, ay: 0, period: 1, phase: 0, dx: 0, dy: 0, t: 0, life: PLATE.life, max: PLATE.life, plate: true });
  a.cd = PLATE.cd; a.flash = 20; Sfx.play('clink'); ring(p.cx, y0, 22, '#d8f0ff');
  Particles.burst(p.cx, y0, 12, '#d8f0ff', 2, 20);
  if (!a.told) { a.told = true; whisper(fmt(STORY.allies.mirror_smith.plate), { follow: p, kind: 'hint', life: 200 }); }
}
// a companion steps in front of a blow: the shield that caught it was theirs
function allyGuard() {
  const a = G.allies[0]; if (!a) return;
  a.flash = 24; ring(a.x, a.y - 20, 20, ROUTE_FX.share.color);
}
