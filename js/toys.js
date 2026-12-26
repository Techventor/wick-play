'use strict';
// ---- 顽影: shadows that remember how to play ----
// Not every shadow is hungry for fire. The light they are made of once shone on children at their games, and some of it
// remembers the games. One of them waits on most floors (level.js), with one of four:
//   riddle  灯谜: three lanterns with a word on each; the right one lights when it is bumped from below
//   chime   学钟: four chimes play a few notes, to be bumped in the same order (at the lake, in the mirrored one)
//   shell   藏火: a spark hides in one of three boxes, and the boxes change places
//   tag     抓我呀: it runs ahead, stops to laugh, and wants to be caught three times
// Nothing here hurts and nothing is in the way: a wick in a hurry walks on. A wick that plays gets something for it, and the
// shadow, which has had enough at last, turns into a firefly by itself. Its words are in story.json (toys).
const TOY_TILE = 20, TOY_HELD = 99; // a block of a game (solid; drawn here); air kept free for one while the floor is being built
const TOY_ROWS = 4, TOY_GAP = 3; // the blocks hang four rows up like a seal box, three tiles apart
const TOYS = { // n: how many blocks; color: the ribbon it wears
  riddle: { n: 3, color: '#ef6a5a' }, chime: { n: 4, color: '#7fd0d8' }, shell: { n: 3, color: '#ffc861' }, tag: { n: 0, color: '#ff9f5a' }
};
const TOY_PRIZE = { riddle: 20, second: 10, heal: 30, shell: [8, 12, 20], tag: 4 }; // tears for a riddle that cannot give a 星火, for the second guess, flame, tears a round, tears a catch
const SHELL_ROUNDS = [{ n: 4, len: 26 }, { n: 6, len: 19 }, { n: 8, len: 14 }]; // how often the boxes change places, and how many frames each time takes
// 抓我呀: how near the wick must come, how fast it runs (after a catch, and when the wick has got past it), how long a sprint is, how long it
// laughs after one (each time a little longer: it tires), how far it lets the wick fall behind; wait: in the tower, how long it lets the wick come close
const TAG = { catches: 3, see: 120, run: 2.6, dash: 3.1, pass: 3.9, burst: 52, rest: 34, tire: 9, lead: 250, wait: 30 };

// ---- putting one on a floor ----
// The four games are dealt out over a chapter's three floors, in a new order every chapter. None where time is short.
function toyFor(ch, floor, kind) {
  const R = G.run; if (!R || kind === 'treasure' || kind === 'tide' || floor > FLOORS) return null;
  if (!R.toys || R.toys.ch !== ch) {
    const deck = Object.keys(TOYS).sort(() => Math.random() - 0.5), left = R.toys ? deck.indexOf(R.toys.deck[FLOORS]) : 0;
    if (left === FLOORS) deck.unshift(deck.pop()); // the one the last chapter had no floor for comes now
    R.toys = { ch, deck };
  }
  return R.toys.deck[floor - 1];
}
const toyWidth = kind => (TOYS[kind].n ? 10 + (TOYS[kind].n - 1) * TOY_GAP : 0);
function newToy(kind, x, y) {
  const q = { kind, x, y, face: 1, state: 'wait', t: 0, pose: 'sit', poseT: 0, hop: 0, blocks: [], x0: x - 12, x1: x + 12, tries: 0, note: null };
  q.head = { get cx() { return q.x; }, get y() { return q.y - 16 - q.hop; } }; // where its words rise from
  return q;
}
// on the ground: a stretch of its own
function toyChunk(L, x, kind) {
  fillGround(L, x, toyWidth(kind)); holdToy(L, kind, x + 2, GY, x + 6);
  return toyWidth(kind);
}
// in the tower: on the top landing, with the night sky behind it, between the banner and the candle
function towerToy(L, row, kind) { const kx = TOYS[kind].n > 3 ? 6 : 7; holdToy(L, kind, kx, row, kx + 3); }
function holdToy(L, kind, kx, row, first) {
  const q = L.toy = newToy(kind, kx * T + 8, row * T), last = first + (TOYS[kind].n - 1) * TOY_GAP;
  for (let tx = first; tx <= last; tx += TOY_GAP) q.blocks.push({ tx, ty: row - TOY_ROWS, x: tx * T + 8, y: (row - TOY_ROWS) * T, t: 0 });
  q.x0 = (kx - 1) * T; q.x1 = (last + 2) * T;
  for (let ty = row - 6; ty < row; ty++) for (let tx = kx - 1; tx <= last + 1; tx++) if (!L.get(tx, ty)) L.set(tx, ty, TOY_HELD); // nothing else may be put here
}
// no other shadow starts out in the middle of a game
function quietToy(L) {
  const q = L.toy; if (q) L.spawns = L.spawns.filter(s => s.tx * T < q.x0 - 32 || s.tx * T > q.x1 + 32 || s.ty * T > q.y || s.ty * T < q.y - 130);
}
// the floor is finished: give back the air that was kept free, hang up the game, or let the one that runs take its place
function openToy(L, kind) {
  for (let i = 0; i < L.t.length; i++) if (L.t[i] === TOY_HELD) L.t[i] = 0;
  if (kind === 'tag') {
    let at = null;
    if (!L.vertical) at = groundSpot(L, 0.12, 3);
    else for (let y = L.h - 4; y > TOWER_SKY && !at; y--) if ([2, 9, 15, 21, 27].every(x => L.get(x, y) === 6)) at = { tx: 15, ty: y }; // the first landing
    if (at) L.toy = newToy('tag', at.tx * T + 8, at.ty * T);
  }
  const q = L.toy; if (!q || !q.blocks.length) return;
  for (const b of q.blocks) L.set(b.tx, b.ty, TOY_TILE);
  if (lookFor(L.ch).rain) for (let tx = q.x0 / T; tx < q.x1 / T; tx++) L.set(tx, GY - 7, 14); // no one plays in the rain: a great leaf over it all
}

// ---- playing ----
const toySay = (q, text, life = 150, vars) => whisper(fmt(Array.isArray(text) ? pick(text) : text, vars), { follow: q.head, kind: 'toy', life });
const toyPose = (q, pose, n = 60) => { q.pose = pose; q.poseT = n; };
const toyNext = (q, state) => { q.state = state; q.t = 0; };
function updateToys(p) {
  const L = G.level, q = L.toy; if (G.hush > 0) G.hush--;
  if (!q || q.state === 'gone') return;
  q.t++; if (q.poseT > 0 && --q.poseT === 0) q.pose = 'sit';
  for (const b of q.blocks) if (b.t > 0) b.t--;
  const near = p.gdir > 0 && Math.abs(p.y + p.h - q.y) < 110 && p.cx > q.x0 - 40 && p.cx < q.x1 + 40;
  q.note = null; q.near = near;
  if (q.state === 'over') toyFarewell(q, p);
  else {
    if (!G.run.toyTold && (near || (q.kind === 'tag' && Math.hypot(p.cx - q.x, p.y + p.h - q.y) < TAG.see + 30))) { // the first one in a run: say what it is, before it says anything itself
      G.run.toyTold = true; q.hold = q.kind === 'tag' ? 0 : 140; whisper(fmt(STORY.toys.first), { follow: p, kind: 'hint', life: 170 });
    }
    if (q.kind !== 'tag') q.face = p.cx < q.x ? -1 : 1;
    if (q.hold > 0) { q.hold--; q.t = 0; q.pose = 'wave'; q.poseT = 20; } else TOY_PLAY[q.kind](q, p, near);
  }
  if (G.state === 'play') ToyNote.show(q.note, q.y - G.camY < VH * 0.6); // not over the game itself
}
// how a game goes, frame by frame
const TOY_PLAY = {
  riddle(q, p, near) {
    const S = STORY.toys.riddle, R = G.run;
    if (q.state === 'wait') {
      if (!near) return;
      const told = R.riddles || (R.riddles = []), all = STORY.toys.riddles.filter(r => r.ch.includes(G.level.ch)), fresh = all.filter(r => !told.includes(r.q));
      const r = q.riddle = pick(fresh.length ? fresh : all); told.push(r.q);
      const words = [r.a, ...r.no].sort(() => Math.random() - 0.5);
      q.blocks.forEach((b, i) => { b.word = fmt(words[i]); b.right = words[i] === r.a; });
      toySay(q, S.ask); toyPose(q, 'wave', 90); toyNext(q, 'ask');
    } else if (near) q.note = [S.name, S.how, fmt(q.riddle.q)];
  },
  chime(q, p, near) {
    const S = STORY.toys.chime, R = G.run;
    if (q.state === 'wait') {
      if (!near) return;
      if (!q.tune) {
        const n = R.chimes = (R.chimes || 0) + 1; // the first is what the music box plays, the second how it goes on, then it makes them up
        q.tune = n === 1 ? [0, 1, 2, 3] : n === 2 ? [0, 1, 2, 3, 2, 1] : Array.from({ length: 5 }, () => 0).reduce(a => { let k = ri(0, 3); while (k === a[a.length - 1]) k = ri(0, 3); return [...a, k]; }, []);
        q.back = !!lookFor(G.level.ch).mirror; q.want = q.back ? q.tune.slice().reverse() : q.tune; q.at = 0; q.pitch = Music.motif();
        toySay(q, q.back ? S.mirror : S.ask, q.back ? 210 : 150); toyPose(q, 'wave', 90);
      }
      toyNext(q, 'ask'); return;
    }
    if (!near) { if (q.state !== 'ask' && q.t > 200) toyNext(q, 'wait'); return; } // it stops when nobody listens
    q.note = [S.name, q.back ? S.back : S.how, '●'.repeat(q.at) + '○'.repeat(q.want.length - q.at)];
    G.hush = 24; // the music steps back
    if (q.state === 'ask') { if (q.t > (q.tries ? 45 : 90)) { q.at = 0; toyNext(q, 'show'); } return; }
    if (q.state === 'show') {
      const beat = q.tries > 1 ? 38 : 28; if (q.t % beat !== 1) return;
      const k = Math.floor(q.t / beat); if (k < q.tune.length) { ringChime(q, q.tune[k], false); toyPose(q, 'point', 14); } else { toyNext(q, 'play'); toySay(q, S.go, 90); }
      return;
    }
    if (q.tries > 2 && q.t % 46 === 0) q.blocks[q.want[q.at]].t = 12; // after three misses the right one winks
    if (q.t > 600) toyNext(q, 'ask');
  },
  shell(q, p, near) {
    const S = STORY.toys.shell;
    if (q.state === 'wait') {
      if (!near) return;
      q.round = 0; q.purse = 0; q.fire = ri(0, 2); q.slot = [0, 1, 2]; // slot[box]: where that box is now
      toySay(q, S.ask); toyPose(q, 'wave', 40); toyNext(q, 'hide'); return;
    }
    if (near) q.note = [S.name, S.how, '●'.repeat(q.round) + '○'.repeat(3 - q.round)];
    else if (q.state !== 'pick') { q.t--; return; } // it waits while nobody watches
    const D = SHELL_ROUNDS[q.round];
    if (q.state === 'hide') { // the spark jumps from its hand into a box
      if (q.t === 58) { Sfx.play('ember', q.blocks[q.slot[q.fire]].x); q.blocks[q.slot[q.fire]].t = 10; }
      if (q.t > 84) { q.swaps = 0; q.swap = null; toyNext(q, 'mix'); }
    } else if (q.state === 'mix') {
      if (!q.swap) { // the next two: not the same two as last time, and the spark is one of them more often than not
        let a, b; do { a = ri(0, 2); b = (a + ri(1, 2)) % 3; } while (q.last === a + b && Math.random() < 0.8 || (a !== q.fire && b !== q.fire && Math.random() < 0.5));
        q.last = a + b; q.swap = [a, b]; q.t = 0; Sfx.play('glide', q.blocks[1].x, 0.35);
      }
      if (q.t < D.len) return;
      const [a, b] = q.swap; [q.slot[a], q.slot[b]] = [q.slot[b], q.slot[a]]; q.swap = null;
      if (++q.swaps >= D.n) { toyNext(q, 'pick'); toySay(q, S.go, 100); toyPose(q, 'giggle', 80); }
    } else if (q.state === 'open' && q.t > 78) { q.shown = false; toyNext(q, 'hide'); }
  },
  tag(q, p) {
    const S = STORY.toys.tag, L = G.level;
    if (q.inv > 0) q.inv--;
    if (L.vertical) tagUpTower(q, p, S); else tagAlong(q, p, S);
    if (q.state === 'over' || q.inv > 0) return;
    const me = { x: q.x - 8, y: q.y - 16 - q.hop, w: 16, h: 17 }, shot = G.shots.find(s => s.life > 0 && !s.homing && aabb(s, me));
    if (shot) shot.life = 0;
    if (shot || aabb(p, me)) caughtOnce(q, S);
  }
};
// along the ground: off in a burst, faster than the wick; then it has to stop and laugh. It never leaves the wick behind,
// and never stays behind: when the wick runs past, it jumps over its head and goes on
function tagAlong(q, p, S) {
  const L = G.level, gap = q.x - p.cx, ground = toyGround(L, q.x);
  const run = speed => { q.speed = speed; q.burst = TAG.burst + ri(-8, 8); q.runs = (q.runs || 0) + 1; q.over = gap < 24; toyNext(q, 'run'); };
  if (q.state === 'wait') {
    q.pose = 'wave'; q.face = gap > 0 ? -1 : 1;
    if (Math.abs(gap) < TAG.see && Math.abs(p.y + p.h - q.y) < 100) { if (!q.asked) toySay(q, S.ask); q.asked = true; run(TAG.run); }
    else if (gap < -40 && gap > -VW) { toySay(q, q.asked ? S.past : S.ask, 110); q.asked = true; run(TAG.run); }
    else if (q.asked && q.t % 260 === 120 && gap < VW) toySay(q, S.wait, 110);
  } else if (q.state === 'run') {
    if (gap < -20) q.over = true;
    q.pose = 'run'; q.face = 1; q.x += q.over ? TAG.pass : q.speed;
    if (q.over && Math.abs(gap) < 70) q.inv = Math.max(q.inv || 0, 6); // over the wick's head: out of reach
    if (q.over && gap > 80) q.over = false;
    if (q.t > q.burst && ground.firm && !q.over) toyNext(q, 'rest');
  } else { // out of breath
    q.pose = 'giggle'; q.face = gap > 0 ? -1 : 1;
    if (gap > TAG.lead) toyNext(q, 'wait'); else if (q.t > TAG.rest + TAG.tire * Math.min(6, q.runs)) run(TAG.run);
  }
  q.y += clamp(ground.y - q.y, -7, 7);
  const step = q.state === 'run' ? Math.abs(Math.sin(q.t * 0.2)) * (ground.firm ? 8 : 20) : 0, leap = q.over ? 52 * Math.max(0, 1 - (gap / 80) ** 2) : 0;
  q.hop = Math.max(step, leap);
  if (q.x > L.candle.x - 56) { toySay(q, S.lost, 170); toyOver(q, false); }
}
// the ground under it. It is a shadow: over a pit it just takes a longer jump
function toyGround(L, x) {
  const tx = Math.floor(x / T); let ty = GY; if (!L.solid(tx, ty)) return { y: GY * T, firm: false };
  while (ty > 4 && L.solid(tx, ty - 1)) ty--;
  return { y: ty * T, firm: true };
}
// up the tower: it sits on a step, lets the wick come close, and hops on to a higher one
function tagUpTower(q, p, S) {
  const L = G.level, d = Math.hypot(q.x - p.cx, q.y - p.y - p.h);
  if (q.state === 'jump') {
    const k = Math.min(1, q.t / 22); q.x = q.from.x + (q.to.x - q.from.x) * k; q.y = q.from.y + (q.to.y - q.from.y) * k; q.hop = Math.sin(k * Math.PI) * 22; q.pose = 'run';
    if (k >= 1) { q.hop = 0; q.scare = 0; toyNext(q, 'wait'); if (q.y <= L.candle.y) { toySay(q, S.lost, 170); toyOver(q, false); } }
    return;
  }
  q.pose = d < 90 ? 'giggle' : 'wave'; q.face = p.cx < q.x ? -1 : 1;
  if (d < TAG.see && !q.asked) { q.asked = true; toySay(q, S.ask); }
  if (q.asked && d > 150 && q.t % 260 === 120) toySay(q, S.wait, 110);
  q.scare = d < 60 ? (q.scare || 0) + 1 : 0;
  if (q.scare > TAG.wait || (q.asked && q.t > 20 && q.y - p.y - p.h > 60)) tagHop(q, 1); // too close, or the wick has climbed past it
}
function tagHop(q, n) { // n steps up: to the nearest one 2 to 6 rows higher each time
  const L = G.level; let x = Math.floor(q.x / T), y = Math.round(q.y / T);
  for (let k = 0; k < n; k++) {
    let best = null, cost = 1e9;
    for (let ty = y - 6; ty <= y - 2; ty++) for (let tx = 2; tx < TOWER_W - 2; tx++) {
      if (ty < TOWER_SKY || L.get(tx, ty) !== 6 || L.get(tx - 1, ty) !== 6 && L.get(tx + 1, ty) !== 6 || L.get(tx, ty - 1) || L.get(tx, ty - 2)) continue;
      const c = Math.abs(tx - x) + Math.abs(y - ty - 3) * 2 + Math.random(); if (c < cost) { cost = c; best = { tx, ty }; }
    }
    if (!best) break; x = best.tx; y = best.ty;
  }
  q.from = { x: q.x, y: q.y }; q.to = { x: x * T + 8, y: y * T }; q.face = q.to.x < q.x ? -1 : 1; Sfx.play('boing', q.x, 0.4); toyNext(q, 'jump');
}
function caughtOnce(q, S) {
  q.tags = (q.tags || 0) + 1; q.inv = 50; toySay(q, S.caught[q.tags - 1] || S.caught[2], 130); Music.solo('kal', Music.motif()[Math.min(3, q.tags)] + 12);
  Sfx.play('boing', q.x); Particles.burst(q.x, q.y - 8, 12, TOYS.tag.color, 2, 24); ring(q.x, q.y - 8, 20, TOYS.tag.color);
  for (let i = 0; i < TOY_PRIZE.tag; i++) G.pickups.push(makePickup('tear', q.x, q.y - 10, rnd(-1.6, 1.6), rnd(-4, -2.5)));
  if (q.tags >= TAG.catches) { q.gift = true; toyOver(q, true); return; }
  if (G.level.vertical) tagHop(q, 2); else { q.speed = TAG.dash; q.burst = TAG.burst; q.runs = 0; q.over = false; toyNext(q, 'run'); }
}
function ringChime(q, i, byWick) {
  const b = q.blocks[i]; b.t = 26; b.swing = byWick ? 1 : 0.6;
  Music.solo('bell', q.pitch[i], 0.6, 1.6); Music.solo('glass', q.pitch[i] + 12, 1, 1.4);
  Particles.burst(b.x, b.y + 18, 4, CHIME_COLORS[i], 1, 18);
}

// the wick bumped a block from below (player.js bumpTile)
function toyBump(tx, ty) {
  const q = G.level.toy, i = q ? q.blocks.findIndex(b => b.tx === tx && b.ty === ty) : -1; if (i < 0) return;
  const b = q.blocks[i]; b.bump = G.frame;
  if (!(q.state !== 'gone' && TOY_BUMP[q.kind](q, i, b))) Sfx.play('block', b.x, 0.5);
}
const TOY_BUMP = { // true: it made its own sound
  riddle(q, i, b) {
    const S = STORY.toys.riddle; if (q.state !== 'ask' || q.t < 30 || b.out) return false;
    if (b.right) {
      b.lit = true; Sfx.play('lamp', b.x); Music.strum(); Particles.burst(b.x, b.y + 8, 24, '#ffd75e', 2.4, 34); ring(b.x, b.y + 8, 34, '#ffd75e');
      toySay(q, q.riddle.word && !Meta.data.dawn_cleared ? S.word : S.right, 190); toyOver(q, true); return true;
    }
    b.out = true; q.tries++; Sfx.play('hiss', b.x); Particles.burst(b.x, b.y + 8, 12, '#8e8894', 1.2, 26);
    if (q.tries > 1) { toySay(q, S.lost, 200, { a: fmt(q.riddle.a) }); for (const o of q.blocks) if (o.right) o.lit = true; toyOver(q, false); } else { toySay(q, S.wrong); toyPose(q, 'no', 50); }
    return true;
  },
  chime(q, i) {
    if (!q.pitch) return false;
    const S = STORY.toys.chime; ringChime(q, i, true); if (q.state !== 'play') return true;
    if (i === q.want[q.at]) {
      q.t = 0; if (++q.at < q.want.length) return true;
      toySay(q, S.right, 170); toyOver(q, true);
    } else { q.tries++; q.at = 0; Sfx.play('hit', q.x); toySay(q, S.wrong); toyPose(q, 'no', 50); toyNext(q, 'ask'); }
    return true;
  },
  shell(q, i, b) {
    if (q.state !== 'pick' || q.t < 12) return false;
    const S = STORY.toys.shell, box = q.slot.indexOf(i); q.shown = true; q.opened = box;
    if (box !== q.fire) { Sfx.play('hiss', b.x); toySay(q, S.wrong, 170); toyPose(q, 'giggle', 90); toyOver(q, false); return true; }
    const n = TOY_PRIZE.shell[q.round]; q.purse += n; q.round++;
    Sfx.play('ember', b.x); Particles.burst(b.x, b.y + 8, 18, '#ffd75e', 2.2, 30);
    for (let k = 0; k < n; k++) G.pickups.push(makePickup('tear', b.x, b.y + 18, rnd(-1.8, 1.8), rnd(-2, 1)));
    if (q.round >= 3) { toySay(q, S.last, 180); toyOver(q, true); } else { toySay(q, S.right, 130); toyPose(q, 'cheer', 70); toyNext(q, 'open'); }
    return true;
  },
  tag: () => false
};

// ---- the game is over ----
function toyOver(q, won) {
  q.won = won; toyNext(q, 'over'); if (won) toyPose(q, 'cheer', 90);
  if (!won) return;
  const R = G.run, p = G.player, S = STORY.toys[q.kind]; R.toysWon = (R.toysWon || 0) + 1; Sfx.play('perk');
  if (q.kind === 'riddle') { // first guess: the next blessing screen has a 星火 (perks.js PITY); already certain, or a second guess: tears
    if (!q.tries && R.pity < PITY.sure) { R.pity = PITY.sure; toast(fmt(S.prize)); }
    else { const n = q.tries ? TOY_PRIZE.second : TOY_PRIZE.riddle; addTears(n); toast(fmt(S.small, { n })); }
  } else if (q.kind === 'chime') {
    R.flame_hp = Math.min(R.flame_max, R.flame_hp + TOY_PRIZE.heal); R.shield++; Music.strum(); ring(p.cx, p.cy, 40, '#7fe3d0'); toast(fmt(S.prize, { n: TOY_PRIZE.heal }));
  } else if (q.kind === 'shell') toast(fmt(S.prize, { n: q.purse }));
}
// it has had enough: a word, and it turns into light
function toyFarewell(q, p) {
  const wait = q.won ? 70 : 110; q.hop = q.won && q.t < 90 ? Math.abs(Math.sin(q.t * 0.22)) * 6 : 0;
  if (q.t === wait) { toySay(q, STORY.toys.done[G.level.ch], 210); q.pose = 'sit'; q.poseT = 0; }
  if (q.t > wait && q.t % 5 === 0) Particles.list.push({ x: q.x + rnd(-6, 6), y: q.y - rnd(0, 14), vx: 0, vy: -0.5, life: 34, max: 34, color: '#d9ff8a', grav: 0, size: 1 });
  if (q.t < wait + 130 || (q.gift && !p.onGround)) return; // (a card screen never opens in the middle of a jump)
  const R = G.run; q.state = 'gone'; R.purified++;
  Sfx.play('purify', q.x); Particles.burst(q.x, q.y - 8, 26, '#d9ff8a', 2.2, 40); ring(q.x, q.y - 8, 30, '#d9ff8a');
  G.fireflies.push({ x: q.x, y: q.y - 10, vx: 0, vy: -0.55, t: 0, life: 320, guest: wayLv(R, 'glow') ? WAY_FX.guestShots : 0 });
  if (q.gift) showPerkChoice('toy');
}

// ---- the words of a game: a strip over the scene, and a word over every lantern (web page elements, like the whispers) ----
const ToyNote = {
  key: '', words: [],
  show(note, low) { // [the game's name, how it goes, the riddle or how far along it is], or nothing; low: along the bottom of the view
    const key = note ? note.join('|') : ''; if (key === this.key) return; this.key = key;
    byId('toy-note').hidden = !note; byId('toy-note').classList.toggle('low', !!low);
    if (note) ['toy-name', 'toy-how', 'toy-line'].forEach((id, i) => { byId(id).textContent = note[i] || ''; });
  },
  hide() { this.show(null); this.clear(); },
  clear() { for (const w of this.words) w.remove(); this.words = []; },
  place(q) { // a word over every lantern, wherever the view is now
    if (!q || !q.riddle || !q.near || q.state === 'gone') { if (this.words.length) this.clear(); return; }
    if (!this.words.length) this.words = q.blocks.map(b => { const el = document.createElement('div'); el.className = 'toy-word'; el.textContent = b.word; byId('whispers').appendChild(el); return el; });
    q.blocks.forEach((b, i) => {
      const el = this.words[i]; el.style.left = ((b.x - G.camX) / VW * 100).toFixed(2) + '%'; el.style.top = ((b.y - 3 - G.camY) / VH * 100).toFixed(2) + '%';
      el.classList.toggle('out', !!b.out); el.classList.toggle('lit', !!b.lit);
    });
  }
};

// ---- drawing ----
const CHIME_COLORS = ['#ef8a5a', '#f0c674', '#8fd0a0', '#8fc7f0']; // low to high
function drawToy(L, camX) {
  const q = L.toy; if (G.state === 'play') ToyNote.place(q);
  if (!q) return;
  if (q.blocks.length && q.x1 - camX > -40 && q.x0 - camX < VW + 40) { if (q.kind !== 'shell') toyRope(q, camX); TOY_DRAW[q.kind](q, camX); }
  if (q.state !== 'gone') drawKid(q, camX);
}
// two poles and a rope between them, for what hangs from it
function toyRope(q, camX) {
  const top = q.blocks[0].y - 20, a = Math.round(q.blocks[0].x - 24 - camX), b = Math.round(q.blocks[q.blocks.length - 1].x + 24 - camX);
  for (const x of [a, b]) { R(x - 1, top - 2, 3, q.y - top + 2, '#4a3426'); R(x - 1, top - 2, 1, q.y - top + 2, '#6a4a36'); R(x - 2, top - 4, 5, 2, '#8a684c'); }
  for (let x = a; x < b; x += 2) { const k = (x - a) / (b - a); R(x, Math.round(top + Math.sin(k * Math.PI) * 5), 2, 1, '#8a7a5e'); }
}
const ropeY = (q, x) => { const a = q.blocks[0].x - 24, b = q.blocks[q.blocks.length - 1].x + 24; return Math.round(q.blocks[0].y - 20 + Math.sin((x - a) / (b - a) * Math.PI) * 5); };
const toyKick = b => (b.bump && G.frame - b.bump < 9 ? -Math.round(Math.sin((G.frame - b.bump) / 9 * Math.PI) * 4) : 0);
const TOY_DRAW = {
  riddle(q, camX) { // paper lanterns
    for (const b of q.blocks) {
      const x = Math.round(b.x - camX) - 8, y = b.y + toyKick(b), on = !b.out, glow = b.lit ? 1 : 0.5 + 0.12 * Math.sin(G.frame * 0.07 + b.tx);
      R(x + 7, ropeY(q, b.x), 1, y - ropeY(q, b.x), '#8a7a5e');
      R(x + 4, y, 8, 2, '#3a2a22'); R(x + 1, y + 2, 14, 11, on ? mixHex('#7a2f26', '#f0744e', glow) : '#3a3436'); R(x, y + 4, 16, 7, on ? mixHex('#7a2f26', '#f0744e', glow) : '#3a3436');
      R(x + 5, y + 4, 6, 7, on ? mixHex('#a0522e', '#ffe0a0', glow) : '#4a4446'); for (const k of [3, 12]) R(x + k, y + 3, 1, 9, on ? '#a84a36' : '#2c282a');
      R(x + 4, y + 13, 8, 2, '#3a2a22'); if (on) { R(x + 7, y + 15, 2, 3, '#ffc861'); R(x + 6, y + 18 + (G.frame >> 4) % 2, 1, 2, '#d9583f'); R(x + 9, y + 18, 1, 2, '#d9583f'); }
    }
  },
  chime(q, camX) { // small bells, a coloured paper on each clapper; one that rings swings and shines
    q.blocks.forEach((b, i) => {
      const k = b.t / 26, sw = Math.round(Math.sin(b.t * 0.5) * 2 * k), x = Math.round(b.x - camX) + sw, y = b.y + toyKick(b), c = CHIME_COLORS[i], h = 11 - i; // the higher it sounds, the smaller it is
      R(Math.round(b.x - camX), ropeY(q, b.x), 1, y - ropeY(q, b.x), '#8a7a5e');
      R(x - 2, y, 4, 2, '#5a4224'); R(x - 5, y + 2, 10, h - 4, mixHex(B4.bronze, '#ffe9b0', k)); R(x - 7, y + h - 2, 14, 3, mixHex(B4.bronze, '#ffe9b0', k)); R(x - 4, y + 3, 2, h - 5, mixHex(B4.bronzeHi, '#ffffff', k));
      R(x, y + h + 1, 1, 3, '#8a7a5e'); R(x - 2, y + h + 4, 5, 15 - h, mixHex('#4a4458', c, 0.75 + 0.25 * k)); if (k > 0.2) { ctx.globalAlpha = k; R(x - 9, y - 1, 1, 1, c); R(x + 9, y + 2, 1, 1, c); R(x - 8, y + 9, 1, 1, c); R(x + 8, y + 11, 1, 1, c); ctx.globalAlpha = 1; }
    });
  },
  shell(q, camX) { // three little boxes with a ribbon; while they change places one goes over and one goes under
    const D = SHELL_ROUNDS[Math.min(2, q.round || 0)];
    for (let box = 0; box < 3; box++) {
      const slot = q.slot ? q.slot[box] : box, b = q.blocks[slot]; let x = b.x, y = b.y + toyKick(b), open = false;
      if (q.swap && q.swap.includes(box)) {
        const other = q.blocks[q.slot[q.swap[0] === box ? q.swap[1] : q.swap[0]]], k = Math.min(1, q.t / D.len), e = k * k * (3 - 2 * k);
        x += (other.x - b.x) * e; y += Math.sin(k * Math.PI) * (box === q.swap[0] ? -15 : 13);
      }
      const px = Math.round(x - camX) - 8, py = Math.round(y);
      open = (q.shown && (box === q.fire || box === q.opened)) || (q.state === 'hide' && box === q.fire && q.t > 34 && q.t < 66);
      R(px + 1, py + 5, 14, 10, '#6a4a2e'); R(px + 1, py + 5, 14, 1, '#a57a4a'); R(px + 1, py + 14, 14, 1, '#3f2b1a'); R(px + 7, py + 5, 2, 10, TOYS.shell.color);
      if (open) { R(px + 1, py - 3, 14, 3, '#8a603a'); R(px + 7, py - 4, 2, 3, TOYS.shell.color); if (box === q.fire && q.shown) toySpark(px + 8, py + 1); } else { R(px, py + 2, 16, 4, '#8a603a'); R(px, py + 2, 16, 1, '#c79a62'); R(px + 7, py + 2, 2, 4, TOYS.shell.color); R(px + 5, py, 2, 2, TOYS.shell.color); R(px + 9, py, 2, 2, TOYS.shell.color); }
    }
    if (q.state === 'hide' && q.t < 58) { // the spark: over its head, then in an arc into the box
      const to = q.blocks[q.slot[q.fire]], k = clamp((q.t - 26) / 32, 0, 1);
      toySpark(Math.round(q.x + (to.x - q.x) * k - camX), Math.round(q.y - 22 + (to.y + 4 - q.y + 22) * k - Math.sin(k * Math.PI) * 26));
    }
  }
};
function toySpark(x, y) { const f = (G.frame >> 2) % 2; R(x - 2, y - 2, 4, 5, '#ff8a3a'); R(x - 1, y - 4 - f, 2, 4, '#ffb347'); R(x - 1, y - 1, 2, 3, '#fff2b0'); }
// (the 顽影 itself is drawn by drawKid, in shades.js)
// what glows in it, so that a game can be seen from a way off (draw-world.js collectLights)
function toyLights(L, add, camX) {
  const q = L.toy; if (!q) return;
  if (q.state !== 'gone') add(q.x - camX, q.y - 10, q.state === 'over' ? 40 : 30, 0.6);
  for (const b of q.blocks) {
    const r = q.kind === 'riddle' ? (b.out ? 0 : b.lit ? 54 : 26) : q.kind === 'chime' ? 18 + b.t : 24;
    if (q.state !== 'gone' || b.lit) add(b.x - camX, b.y + 8, r, b.lit ? 0.9 : 0.55);
  }
}
