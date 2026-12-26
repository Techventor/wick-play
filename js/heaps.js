'use strict';
// ---- 影堆: shadows that have huddled together ----
// One by one along the road, shadows are only something to get past. Now and then a handful of them have fallen asleep in a
// heap. Come near and they stir, the heap bursts, and they are all there at once: this is where a chain of blows, a
// whirlwind, a shadow thrown into another have something to work on. Strike it while it still sleeps and they come out
// dazed. Nothing bars the way past, but whoever puts out the last of them gets back what the heap had swallowed: flame and
// tears. Its few words are in story.json (heaps).
const HEAP = {
  wake: 128, high: 84,       // how near the wick comes before it stirs: across, and up or down
  stir: 42,                  // frames it stirs before it bursts
  daze: 28, caught: 130,     // frames they stand dazed as they come out: by themselves, and struck asleep
  width: 22,                 // its stretch of road, in tiles
  most: 8,
  tears: n => 4 + n * 2,     // what the last of them gives back, and one 火种
  forget: 460,               // px: the wick has gone on, and there is nothing to give back
  // awake, they have seen the wick and come for it (Enemy.stalk): walkers `haste` times as fast as usual, and within `near` px
  // they crouch for `tell` frames (their eyes flare up: a blow now always tells), leap, and stand winded for `pant`; never more
  // than `atOnce` of them, so that the leaps can be told apart. Hoppers hop every `hop` frames, moths see `sight` px far.
  haste: 1.35, near: 78, tell: 28, up: 3.2, over: 2.2, pant: 52, atOnce: 2, hop: 44, sight: 400
};
// who huddles with whom, dealt round until the heap is full. Only kinds that live on the floor (level.js enemyPoolFor, towerPool)
const HEAPS = [
  ['blob', 'blob', 'hopper'], ['hopper', 'blob', 'hopper'], ['moth', 'blob', 'moth'], ['blob', 'spiker', 'hopper'], ['blob', 'moth', 'caster', 'hopper', 'blob'],
  ['bat', 'blob', 'moth'], ['bomber', 'blob', 'bomber'], ['shield', 'blob', 'moth']
];
// a road without one: no time for it (影潮, the treasure room), and the arenas
const heapsOn = kind => (kind === 'treasure' || kind === 'tide' ? 0 : kind === 'elite' ? 2 : 1);
const heapSize = (ch, floor) => Math.min(HEAP.most, 3 + (ch > 1 ? 1 : 0) + (ch > 2 ? 1 : 0) + (floor >= FLOORS ? 1 : 0) + Math.floor(umbraOf(G.run) / 6));
function newHeap(ch, floor, pool) {
  const of = pick(HEAPS.filter(h => h.every(t => pool.includes(t) || t === 'blob'))), n = heapSize(ch, floor);
  return { kinds: Array.from({ length: n }, (_, i) => of[i % of.length]) };
}
// on the ground: a stretch of its own, open and flat, with a plank to jump from at either end
function heapChunk(L, x, pool, elite) {
  const W = HEAP.width; fillGround(L, x, W);
  for (const a of [3, W - 7]) { for (let i = 0; i < 4; i++) L.set(x + a + i, GY - 4, 6); tearRow(L, x + a, 4, GY - 5); }
  enemyAt(L, 'heap', x + (W >> 1), GY - 1, Object.assign(newHeap(L.ch, L.floor, pool), { lead: elite }));
  return W;
}
// which chunks it comes after: near the end of the road; on the way of the elites another near the beginning. Never where
// something else has its place (star bridges, a 顽影, the 青焰密室)
function heapPlaces(kind, chunks, taken) {
  const at = []; for (const want of [chunks - 2, 1].slice(0, heapsOn(kind))) { let i = want; while (i > 0 && (taken.includes(i) || at.includes(i))) i--; at.push(i); }
  return at;
}
// where each of them lies in the heap: x from the middle, and which row
const heapSeats = n => { const b = Math.ceil(n * 0.6); return Array.from({ length: n }, (_, i) => (i < b ? { dx: (i - (b - 1) / 2) * 10, row: 0 } : { dx: (i - b - (n - b - 1) / 2) * 10, row: 1 })); };

function heapSleeps(e, p) {
  const near = Math.abs(p.cx - e.cx), R = G.run;
  if (near < 230 && !R.heapTold && Math.abs(p.y - e.y) < 90) { R.heapTold = true; whisper(fmt(STORY.heaps.first), { follow: p, kind: 'umbra', life: 260 }); }
  if (e.state === 'sleep') { if (near < HEAP.wake && Math.abs(p.y + p.h - e.y - e.h) < HEAP.high) { e.next('stir'); Sfx.play('threat', e.cx, 0.6); floatText(e.cx, e.y - 10, '！', '#ffd75e'); } }
  else if (e.st > HEAP.stir) burstHeap(e, false);
}
// they all come out: caught, somebody struck them in their sleep
function burstHeap(e, caught) {
  if (e.dead) return; e.dead = true;
  const p = G.player, n = e.kinds.length, foot = e.y + e.h;
  const list = e.kinds.map((type, i) => {
    const D = EDEF[type], k = n > 1 ? i / (n - 1) * 2 - 1 : 0, q = new Enemy(type, e.cx + k * 10 - D.w / 2, foot, runDiff(), { phase: i * 40, elite: !!e.lead && i === 0 && !D.noElite });
    q.roused = true; q.dir = p.cx < e.cx ? -1 : 1; q.stunT = caught ? HEAP.caught + i * 6 : HEAP.daze + i * 3; q.kx = k * 3.2 + rnd(-0.4, 0.4); q.t = i * 17;
    if (D.fly) { q.y = foot - 26 - (i % 2) * 14; q.baseY = foot - 54 - (i % 2) * 16; q.ky = -rnd(1.6, 2.6); if (type === 'bat') q.state = 'fly'; }
    else { q.vy = -rnd(3.2, 4.8); q.onGround = false; }
    if (p.atk) p.atk.hit.add(q); // the blow that woke them has done its work
    return q;
  });
  G.enemies.push(...list); G.heaps.push({ list, n, x: e.cx, y: foot - 8, foot });
  Sfx.play('stomp', e.cx); Sfx.play('boom', e.cx, 0.4); ring(e.cx, foot - 10, 40, caught ? '#ffd75e' : '#6b4fa0'); G.shake = Math.max(G.shake, 4);
  Particles.burst(e.cx, foot - 8, 22, '#4b3a78', 2.8, 30); Particles.burst(e.cx, foot - 4, 8, '#8e84b8', 2, 20);
}
function updateHeaps(p) {
  for (const h of G.heaps) {
    const left = h.list.filter(e => !e.dead && e.y < h.foot + 180); // (one that leapt off a landing is gone too)
    if (left.length) { const e = left[0]; h.x = e.cx; h.y = e.y + e.h / 2; if (left.every(o => Math.hypot(o.cx - p.cx, o.y - p.y) > HEAP.forget)) h.over = true; heapLeaps(left, p); continue; }
    h.over = true; heapGone(h, p);
  }
  if (G.heaps.length) G.heaps = G.heaps.filter(h => !h.over);
}
function heapLeaps(list, p) { // what is heard and said of their leaps
  const R = G.run;
  for (const e of list) if (e.act !== e.acted) {
    e.acted = e.act;
    if (e.act === 'tell') Particles.burst(e.cx + e.dir * 3, e.y + 3, 5, '#ffb347', 1.1, 16); else if (e.act === 'leap') Sfx.play('dash', e.cx, 0.35);
  }
  if (!R.leapTold && list.some(e => e.act === 'tell')) { R.leapTold = true; whisper(fmt(STORY.heaps.leap), { follow: p, kind: 'umbra', life: 200 }); }
}
// the last of them is out
function heapGone(h, p) {
  const R = G.run, safe = groundUnder(h.x, h.y, 12) != null && Math.abs(h.x - p.cx) < 260, x = safe ? h.x : p.cx, y = safe ? h.y : p.cy - 6; // (not down a pit)
  R.heapsGone = (R.heapsGone || 0) + 1; G.freeze = Math.max(G.freeze, 11); G.shake = Math.max(G.shake, 5);
  ring(x, y, 78, '#ffd75e'); ring(x, y, 46, '#fff6d8'); giftFx('ring', x, y, 26, { r: 90, color: '#ffd75e', light: 150 }); Sfx.play('purify', x); Music.strum();
  Particles.burst(x, y, 30, '#ffe08a', 3, 40);
  for (let i = HEAP.tears(h.n); i > 0; i--) G.pickups.push(makePickup('tear', x, y, rnd(-2.6, 2.6), rnd(-6, -3)));
  G.pickups.push(makePickup('flame', x, y, 0, -4.6));
  if (p.streak > 0) p.streakT = p.streakMax; // time to find the next one
  if (R.heapsGone === 1) whisper(fmt(STORY.heaps.clear), { follow: p, kind: 'umbra', life: 200 });
}

// ---- the look of it: each of them in its own shape, asleep on the others, breathing; stirring, their eyes open one by one ----
function drawHeap(e, x, y, skin) {
  const n = e.kinds.length, foot = y + e.h, mid = x + e.w / 2, stir = e.state === 'stir' ? Math.min(1, e.st / HEAP.stir) : 0;
  const shake = stir ? Math.round(Math.sin(e.st * 1.7) * (0.6 + stir * 1.4)) : 0;
  heapSeats(n).forEach((s, i) => {
    const type = e.kinds[i], D = EDEF[type], up = stir > (i + 1) / (n + 1), breath = Math.sin(e.t * 0.045 + i * 1.3);
    const q = { type, w: D.w, h: D.h, t: up ? e.t : 60 + i * 7, x: i * 31, y: 0, vx: 0, vy: 0, dir: i % 2 ? -1 : 1, onGround: true, stunT: up ? 0 : 1, frozenT: 0, state: type === 'bat' ? 'fly' : 'idle', fuse: 0, elite: !!e.lead && i === 0 };
    const qx = Math.round(mid + s.dx + shake * (i % 2 ? -1 : 1) - D.w / 2), qy = Math.round(foot - D.h - s.row * 8 - (up ? stir * 2 : 0)), S = shadeStance(q, qx, qy);
    S.sy *= 1 + breath * 0.05 + stir * 0.05; S.sx *= 1 - breath * 0.03;
    SHADE_ART[type](q, qx, qy, S, skin || (q.elite ? shadeSkin(q, false) : null));
  });
  if (!stir) for (let i = 0; i < 2; i++) { // z z
    const k = (e.t * 0.009 + i * 0.5) % 1, zx = Math.round(mid + 9 + k * 8 + Math.sin(k * 7) * 2), zy = Math.round(foot - 22 - k * 15), a = ctx.globalAlpha, c = '#b9a8e8';
    ctx.globalAlpha = a * Math.min(1, (1 - k) * 2) * Math.min(1, k * 5); R(zx, zy, 4, 1, c); R(zx + 2, zy + 1, 1, 1, c); R(zx + 1, zy + 2, 1, 1, c); R(zx, zy + 3, 4, 1, c); ctx.globalAlpha = a;
  }
}
