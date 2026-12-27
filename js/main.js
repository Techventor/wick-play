'use strict';
// ---- a run: the altar, the town's floors, the keeper of the fire, the candle choice, and the ash flowing back ----
const $ = byId;
const OV = { title: $('ov-title'), perk: $('ov-perk'), arms: $('ov-arms'), route: $('ov-route'), shop: $('ov-shop'), pause: $('ov-pause'), choice: $('ov-choice'), ending: $('ov-ending'), save: $('ov-save'), book: $('ov-book'), mode: $('ov-mode') };
const HEAL_COST = 15, HEAL_AMT = 20, MAXUP_COST = 45, MAXUP_AMT = 15;
const CHOICE_KEYS = ['share', 'devour', 'keep'];
const ROUTE_NAME = { neutral: '初火', share: '分火 · 暖金', devour: '吞火 · 炽绯', keep: '守火 · 澄青' };
let hudKey = '', routes = [], shopItems = [];
// the blessing screen: the cards on the table, where they came from, the rarity they promise, a 星火 for certain (PITY), whether one has
// shown, rerolls so far, the card marked to be kept, and when the screen opened
let offer = [], offerMode = 'level', offerMin = 1, offerSure = false, offerStar = false, offerRolls = 0, keepI = -1, openedAt = 0;
const isTouch = () => { try { return matchMedia('(pointer:coarse)').matches; } catch (e) { return false; } };
// on a phone the keys a text names are the buttons under the picture
const keyText = t => (isTouch() ? t.replace(/按 L 或 Shift /g, '按「冲」').replace(/按 J/g, '按「攻」').replace(/按 ↓ /g, '按 ▼ ') : t);
const lineOf = l => (typeof l === 'string' ? { who: 'narrator', text: l } : l);
const storyLines = arr => (arr || []).filter(l => typeof l === 'string' || lineMet(l.if, G.run)).map(lineOf);

function setState(s) {
  if (G.state !== s && (['intro', 'rewind', 'ending'].includes(G.state) || s === 'rewind')) Sfx.clearVoices();
  G.state = s; if (!['arms', 'perk', 'shop'].includes(s)) Demo.close();
  Sfx.nextMix = 0;
  for (const k in OV) OV[k].hidden = k !== s;
  $('hud').hidden = !['play', 'pause', 'wave'].includes(s); if (document.body.classList.contains('titled') !== titleShown()) { document.body.classList.toggle('titled', titleShown()); fit(); }
  $('pad').style.visibility = s === 'play' ? 'visible' : 'hidden';
  Input.clear(); hudKey = '';
  document.querySelectorAll('.pad-btn.on').forEach(b => b.classList.remove('on'));
  Debug.render(true);
}
function focusFirst(sel) { setTimeout(() => { const b = document.querySelector(sel); if (b) b.focus({ preventScroll: true }); }, 60); }
// Cards, roads and the shop's shelf: none is lit up when the screen opens, and for a moment nothing can be picked, so a jump
// pressed on the way in never takes one. ← → move between them.
const CARD_WAIT = 450;
const cardsReady = () => performance.now() - openedAt >= CARD_WAIT;
function moveCard(sel, dir) {
  const all = [...document.querySelectorAll(sel)].filter(c => !c.disabled), i = all.indexOf(document.activeElement); if (!all.length) return;
  all[i < 0 ? (dir > 0 ? 0 : all.length - 1) : (i + dir + all.length) % all.length].focus({ preventScroll: true });
}

// ---- building a level ----
function spawnFromLevel(L) {
  const diff = L.ch ? diffOf(L.ch, Math.min(L.floor, FLOORS + 1)) : 1;
  // 吞火: from the chapter after a keeper was swallowed, some shadows have learned his craft (state.js KEEPER_CRAFT)
  const crafts = craftsOf(G.run), learn = Math.min(DEVOUR_WORLD.learnCap, DEVOUR_WORLD.learn * crafts.length);
  const craftFor = t => {
    if (!crafts.length || !EATERS.includes(t) || Math.random() >= learn) return null;
    const can = crafts.filter(c => c !== 'snuff' || WALKERS.includes(t)); // only a walker can go and blow out a lamp
    return can.length ? pick(can) : null;
  };
  G.enemies = L.spawns.map(s => {
    const D = EDEF[s.type];
    return new Enemy(s.type, s.tx * T + (T - D.w) / 2, (s.ty + 1) * T + (s.dy || 0), diff, { phase: s.phase, form: s.form, heal: s.heal, statue: s.statue, kinds: s.kinds, lead: s.lead,
      craft: craftFor(s.type), veiled: s.veiled, tier: D.boss || D.friendly || D.fixed || D.noElite ? 1 : s.tier || tierRoll(diff, L.kind) }); // (tiers.js)
  });
  G.pickups = L.tears.map(s => makePickup('tear', s.x, s.y));
  G.shots = []; G.hazards = []; G.flames = []; G.fx = []; G.texts = []; G.bumps = []; Particles.list = [];
  G.embers = []; G.fireflies = []; G.heat = new Map(); G.melts = []; G.mirrors = [];
  G.platforms = L.platforms.map(p => ({ ...p, x: p.x0 + Math.sin(p.phase) * p.ax, y: p.y0 + Math.sin(p.phase) * p.ay, dx: 0, dy: 0, t: 0 }));
  G.maces = L.maces.map(m => ({ ...m })); G.crumbles = []; G.vents = findVents(L);
  G.posts = L.posts; G.lanterns = L.lanterns; G.bells = L.bells; G.statueTalk = 0; G.floorLore = false;
}
function resetScene() {
  G.slowT = 0; G.slowNext = 0; // 影止 (ways.js)
  G.thrown = []; // what the weapon has out (weapons.js)
  G.heaps = []; // 影堆 that have burst, until the last of them is out (heaps.js)
  G.decoy = null; G.cried = {}; // 蜡替身; which cards have spoken their name lately (gifts.js)
  G.hush = 0; ToyNote.hide(); // a 顽影's game (toys.js)
  G.wave = null; G.rewind = null; G.remnant = null; G.mural = 0; G.muralTarget = 0; G.npc = null; G.tide = null; G.eclipse = 0; G.firefly = null; G.camTarget = null; G.memQueue = [];
  G.flood = null; G.timeStop = 0; G.lampsAwake = false; // 原初长夜's dark, stopped time, and the lamps the companions become
  G.fin = null; G.sunrise = 0; G.flash = 0; G.dawnReveal = false; G.morning = false; // the endings
  G.wood = null; // the warm spot in the old match's ash (半寸焦木)
  G.armsHint = 0;
  G.umbraWait = 90; // 影势 rose since the last floor: say so a moment after this one starts (tickUmbra)
}
function buildAttract() {
  const L = generateFloor(1, 1); G.level = L; G.biome = lookFor(1); spawnFromLevel(L);
  resetScene(); G.player = null; G.camX = 0; G.camY = 0; G.camYMax = 0; G.unlit = false; G.lightGrow = 1; G.rain = null; G.wind = null; G.allies = [];
  G.morning = !!Meta.data.dawn_cleared; // after 第零次黎明 the title is always morning
  document.body.classList.toggle('morning', G.morning);
}
function buildLevel() {
  const R = G.run, L = R.chapter === 0 ? genPrologue() : generateFloor(R.chapter, R.floor, R.kind);
  if (L.souls) R.soulsDue = 0; // the 蜡魂 that were waiting rose on this floor (level.js devourWorld)
  if (R.chapter > 0 && !R.weapon) R.weapon = 'hook'; // (a chapter jumped to, or a run from before there were weapons)
  G.level = L; G.biome = lookFor(R.chapter); spawnFromLevel(L); resetScene();
  const start = L.altar ? { x: L.altar.x + 27, y: L.altar.y } : L.start || { x: 2 * T + 3, y: GY * T };
  G.player = new Player(start.x, start.y - 0.01, R.stats);
  G.camX = 0; G.camY = L.vertical ? Math.max(0, L.h * T - VH) : 0; G.camYMax = G.camY;
  G.candleReady = !L.boss && !L.summit; R.shield = shieldsPerFloor(R); hudKey = '';
  G.rain = newRain(G.biome, L.boss); G.wind = newWind(G.biome, L.kind === 'boss'); buildAllies();
  if (L.kind === 'tide') G.tide = newTide(L, G.player);
  G.night = L.kind === 'night'; G.levelMult = G.night ? 2 : 1;
  G.timer = L.kind === 'treasure' ? 40 * 60 : 0; G.allLamps = false;
  G.floorStart = { tears: R.earned, purified: R.purified };
  clearWhispers();
}

// ---- 序幕 · 初火祭坛 ----
// mode: 简单 or 困难, from the mode screen. A run begun again (灰烬倒流, or after an ending) goes on in the one it had
function startRun(mode) {
  const m = MODES[mode] ? mode : (G.run && G.run.mode) || Meta.data.mode || 'easy';
  Sfx.init(); hideBanner(); Dialog.cancel();
  G.run = newRunState(); G.run.mode = m; deriveFromChoices(G.run);
  if (Meta.data.mode !== m) { Meta.data.mode = m; Meta.save(); }
  buildLevel();
  const L = G.level;
  G.npc = { x: L.matchSpot.x, y: L.matchSpot.y, state: 'idle', t: 0, flame: true };
  G.unlit = true; G.lightGrow = 0; G.flameShift = null;
  const P = STORY.prologue, M = Meta.data, runs = M.run_count, seq = [], hint = woodHintActive(M, G.run);
  matchLines(runs).forEach(text => seq.push({ who: 'match', text }));
  seq.push({ act: 'light_wick' });
  // on a run that can find the 半寸焦木 he lingers: one more line once the wick is lit, and a different last one
  if (hint) { if (M.wood_missed) seq.push({ who: 'match', text: P.wood_missed }); seq.push({ who: 'match', text: P.wood_hint }, { who: 'match', text: P.wood_farewell }); }
  else seq.push({ who: 'match', text: P.farewell });
  seq.push({ act: 'match_ash' });
  G.wood = hint ? { x: L.matchSpot.x, y: L.matchSpot.y, glow: 0, revealed: false, taken: false } : null;
  setState('talk'); Dialog.play(seq, () => setState('play'));
}
// beats inside dialog: each returns how many frames it needs, or finishes at once when skipped
const ACTIONS = {
  light_wick(instant) {
    const m = G.npc;
    if (instant || !m) { if (m) { m.flame = false; if (m.state === 'lighting') m.state = 'idle'; } igniteWick(); return 0; }
    m.state = 'lighting'; m.t = 0; return 72;
  },
  night_lamps(instant) { // 无星之夜: the companions walk into the empty lamp stands and become their flames
    lightNightLamps(); return instant ? 0 : 60;
  },
  arno_melt(instant) { // 吞火 at the top of the tower: the wick's fire is too hot to stand near him
    const a = G.level.summit && G.level.summit.arno; if (!a) return 0;
    if (instant) { a.melt = 1; a.melting = true; return 0; }
    a.melting = true; Sfx.play('melt'); return 170;
  },
  match_ash(instant) {
    const m = G.npc; if (!m) return 0;
    if (instant) { m.state = 'gone'; return 0; }
    m.state = 'ash'; m.t = 0; Sfx.play('ashes', m.x); return 96;
  },
  // ---- the wick's answer at the top of the tower (the endings); each moves a value of G.fin or the summit from 0 to 1 ----
  end_scatter(instant) { // 分火: the wick breaks into a thousand sparks of gold, and they drift down off the tower
    const p = G.player; G.fin.scatter = instant ? 1 : FIN_START;
    if (!instant) { Sfx.play('scatter'); ring(p.cx, p.cy, 70, ROUTE_FX.share.color); Particles.burst(p.cx, p.y, 40, ROUTE_FX.share.color, 3, 50); }
    return instant ? 0 : 110;
  },
  end_merge(instant) { // 吞火: what is left of the night flows into the wick; the two halves rise as the new great candle
    G.fin.merge = instant ? 1 : FIN_START; if (G.remnant) Object.assign(G.remnant, { state: 'merge', t: instant ? 99 : 0 });
    if (!instant) Sfx.play('drone');
    return instant ? 0 : 150;
  },
  end_cut(instant) { // 守火: one stroke of clear blue fire parts the wick from the night; the 更漏 drips again
    G.fin.cut = instant ? 1 : FIN_START; if (G.remnant) Object.assign(G.remnant, { state: 'cut', t: instant ? 99 : 0 });
    if (instant) G.level.summit.clock.running = true; else { Sfx.play('zap'); G.shake = 6; }
    return instant ? 0 : 100;
  },
  arno_wake(instant) { // 第零次黎明: the breath of the charred wood cracks the wax, and 阿诺 wakes
    const a = G.level.summit.arno; a.wake = instant ? 1 : FIN_START; if (!instant) Sfx.play('melt');
    return instant ? 0 : 110;
  },
  dawn_bell(instant) { // the bell that has been silent a thousand years rings; the water in the 更漏 falls; time moves
    const S = G.level.summit; S.bellT = instant ? 999 : 1; S.clock.running = true;
    if (!instant) { Sfx.play('greatBell'); G.shake = 5; }
    return instant ? 0 : 120;
  },
  dawn_reveal(instant) { // the forgotten word, said aloud: from here on {DAWN} is written as a word
    G.dawnReveal = true;
    if (!instant) { const a = G.level.summit.arno; Sfx.play('ember'); Particles.burst(a.x + 8, a.y - 34, 24, '#ffe9b0', 1.6, 40); ring(a.x + 8, a.y - 30, 40, '#ffe9b0'); }
    return instant ? 0 : 40;
  },
  sunrise(instant) { G.sunrise = instant ? 1 : FIN_START; return instant ? 0 : 170; }, // the sky goes light
  wick_out(instant) { G.fin.out = instant ? 1 : FIN_START; return instant ? 0 : 90; } // the wick puts its own flame out
};
// the beats above start their value just above 0; tickFinale carries it on to 1 in the number of frames given here
const FIN_START = 0.001, FIN_FRAMES = { scatter: 90, merge: 140, cut: 80, out: 80, wake: 110, sun: 170 };
function tickFinale() {
  const f = G.fin, L = G.level, S = L && L.summit, p = G.player; if (!f || !p) return;
  const grow = (k, n) => (k > 0 && k < 1 ? Math.min(1, k + 1 / n) : k);
  f.t++;
  f.scatter = grow(f.scatter, FIN_FRAMES.scatter); p.fade = f.scatter;
  if (f.scatter > 0) { // sparks of gold out of the wick, then falling over the whole view, on and on
    const gold = () => pick([ROUTE_FX.share.color, '#ffe9a8', '#ffb347']);
    if (f.scatter < 0.85) for (let i = 0; i < 4; i++) Particles.list.push({ x: p.cx, y: p.y + 4, vx: rnd(-2.4, 2.4), vy: rnd(-3.4, -0.6), life: 70, max: 70, color: gold(), grav: 0.03, size: ri(1, 2), glow: true });
    if (f.scatter > 0.3 && f.t % 2 === 0) Particles.list.push({ x: G.camX + rnd(0, VW), y: G.camY - 4, vx: rnd(-0.3, 0.3), vy: rnd(0.5, 1.3), life: 240, max: 240, color: gold(), grav: 0, size: 1, glow: true });
  }
  f.merge = grow(f.merge, FIN_FRAMES.merge);
  if (f.merge > 0) { // the night flows in (the first part); then the flame swells and the wick rises
    const k = clamp((f.merge - 0.3) / 0.7, 0, 1); p.big = k;
    if (k > 0.15) p.y -= 0.9 * k;
    if (k > 0 && f.t % 3 === 0) Particles.list.push({ x: p.cx + rnd(-10, 10), y: p.y + rnd(-20, 10), vx: rnd(-0.6, 0.6), vy: -rnd(0.5, 1.8), life: 40, max: 40, color: pick(['#EF476F', '#ffb347', '#fff0f3']), grav: 0, size: 2 });
    if (f.merge >= 1 && !f.flashed) { f.flashed = true; G.flash = 1; Sfx.play('boom'); G.shake = 10; }
  }
  f.cut = grow(f.cut, FIN_FRAMES.cut);
  if (f.cut > 0.35 && S && !S.clock.running) S.clock.running = true;
  if (f.cut > 0 && f.cut < 0.8 && G.remnant && f.t % 2 === 0) Particles.list.push({ x: G.remnant.x + rnd(-4, 4), y: G.remnant.y + rnd(-8, 4), vx: rnd(-0.8, 0.8), vy: -rnd(0.2, 1), life: 34, max: 34, color: pick(['#4CC9F0', '#bff0ff', '#2c2442']), grav: 0, size: 1 });
  if (f.out > 0 && f.out < 0.7 && f.out + 1 / FIN_FRAMES.out >= 0.7) Sfx.play('snuff', p.cx, 0.7);
  f.out = grow(f.out, FIN_FRAMES.out); p.out = f.out;
  if (f.out >= 1 && f.t % 9 === 0) Particles.list.push({ x: p.cx + rnd(-1, 1), y: p.y - 2, vx: rnd(-0.15, 0.15), vy: -rnd(0.3, 0.6), life: 50, max: 50, color: '#cfc8d8', grav: 0, size: 1 }); // a thread of smoke
  G.sunrise = grow(G.sunrise || 0, FIN_FRAMES.sun);
  if (f.id === 'daybreak' && f.cut >= 1) G.sunrise = Math.min(0.4, (G.sunrise || 0) + 0.004); // 破晓之芯: the sky starts to go pale
  if (G.flash > 0) G.flash = Math.max(0, G.flash - 0.02);
  if (!S) return;
  const a = S.arno;
  if (a.wake > 0 && a.wake < 1) {
    const was = a.wake; a.wake = grow(a.wake, FIN_FRAMES.wake);
    if (a.wake < ARNO_SHELL && f.t % 4 === 0) Particles.list.push({ x: a.x + rnd(0, 16), y: a.y - rnd(4, 32), vx: rnd(-0.4, 0.4), vy: rnd(-0.2, 0.4), life: 30, max: 30, color: '#efe6d2', grav: 0.05, size: 1 });
    if (was < ARNO_SHELL && a.wake >= ARNO_SHELL) { Sfx.play('crumble'); Particles.burst(a.x + 8, a.y - 18, 34, '#d6cab0', 2.2, 36); } // the wax falls away
  }
  if (S.bellT > 0 && S.bellT < 999) {
    S.bellT++;
    if (S.bellT % 50 === 0 && S.bellT <= 150) { ring(19.5 * T, 2 * T + 40, 90, '#ffd75e'); }
  }
  if (S.clock.running) {
    const t = S.clock.t = (S.clock.t || 0) + 1;
    // Match drawClock's 40-frame fall. Let the first four drops recede into the silence.
    if (G.state === 'talk' && t <= 160 && t % 40 === 0) Sfx.play('drip', S.clock.x, 1.15 - t / 200);
  }
}
function runAction(name, instant) { const f = ACTIONS[name]; return f ? f(instant) : 0; }
function igniteWick() {
  if (!G.unlit) return;
  G.unlit = false; G.lightGrow = 0.02;
  const p = G.player; Sfx.play('ignite'); Particles.burst(p.cx, p.y, 26, flameNow(), 2.6, 34); ring(p.cx, p.y, 40, '#ffd75e');
}
function tickCine() {
  if (!G.unlit && G.lightGrow < 1) G.lightGrow = Math.min(1, G.lightGrow + 0.025);
  const m = G.npc; if (!m || m.state === 'gone' || m.state === 'idle') return;
  m.t++;
  if (m.state === 'lighting') { // the match's last flame drifts over to the wick
    const p = G.player;
    if (m.t === 24) { m.flame = false; Sfx.play('match', m.x); }
    if (m.t >= 24 && m.t < 48 && m.t % 2 === 0) {
      const k = (m.t - 24) / 24, sx = m.x + 2, sy = m.y - 33;
      Particles.list.push({ x: sx + (p.cx - sx) * k, y: sy + (p.y - sy) * k - Math.sin(k * Math.PI) * 14, vx: 0, vy: 0, life: 16, max: 16, color: '#ffb347', grav: 0, size: 2 });
    }
    if (m.t === 50) igniteWick();
    if (m.t >= 70) m.state = 'idle';
  } else if (m.state === 'ash') {
    if (m.t % 2 === 0) Particles.list.push({ x: m.x + rnd(-2, 6), y: m.y - 30 + (m.t / 72) * 30, vx: rnd(-0.4, 0.4), vy: rnd(-0.6, 0.1), life: 50, max: 50, color: pick(['#8e8894', '#6e6a72', '#b5aeb8']), grav: 0.02, size: 1 });
    if (m.t >= 80) m.state = 'gone';
  }
}
function updatePrologue(p) {
  const L = G.level;
  for (const h of L.hints) if (!h.done && p.cx > h.x) {
    h.done = true; const t = STORY.tutorial[h.key];
    if (t) whisper(fmt(isTouch() ? t.touch : t.keys), { follow: p, kind: 'hint', life: 240 });
  }
  tickWood(p);
  if (L.exit && aabb(p, L.exit)) {
    if (G.wood && !G.wood.taken) { Meta.data.wood_missed = true; Meta.save(); } // he will say so next time
    showArms('altar'); return true; // a weapon first (armory.js), then the first blessing
  }
  return false;
}
// 半寸焦木: a warm spot where the old match turned to ash. Staying by it (about 3 s, no countdown) makes it glow brighter
// until the wood comes up out of the ash; walking off lets the glow sink back.
const WOOD_STAY = 180;
function tickWood(p) {
  const w = G.wood; if (!w || w.taken || !G.npc || G.npc.state !== 'gone') return;
  if (G.run.has_charred_wood) { w.taken = true; Meta.data.wood_missed = false; Meta.save(); return; }
  if (w.revealed) return;
  const near = Math.abs(p.cx - w.x) < 22 && p.onGround;
  w.glow = near ? Math.min(1, w.glow + 1 / WOOD_STAY) : Math.max(0, w.glow - 1 / 300);
  if (Math.random() < 0.03 + w.glow * 0.35) Particles.list.push({ x: w.x + rnd(-3, 5), y: w.y - 3, vx: rnd(-0.2, 0.2), vy: -rnd(0.3, 0.6 + w.glow * 0.6), life: 50, max: 50, color: pick(['#ffb347', '#ff7a3d', '#ffd27a']), grav: 0, size: w.glow > 0.6 && Math.random() < 0.4 ? 2 : 1, glow: true });
  if (w.glow >= 1) { // it comes up out of the ash
    w.revealed = true; Sfx.play('ember', w.x); Particles.burst(w.x + 1, w.y - 4, 16, '#ffb347', 1.4, 30); ring(w.x + 1, w.y - 4, 26, '#ffd27a');
    G.pickups.push(Object.assign(makePickup('relic', w.x + 1, w.y - 8, 0, -2.6), { id: 'charred_wood' }));
  }
}

// ---- chapters and floors ----
function enterChapter(ch) {
  const R = G.run; R.chapter = ch; R.floor = 1; R.kind = 'normal';
  startFloor();
}
function startFloor() {
  const R = G.run; buildLevel(); setState('play');
  const L = G.level, info = chapterInfo(R.chapter);
  if (L.summit) { banner(info.name, fmt(STORY.summit.title)); return; } // 原初长夜 rises after 阿诺 (summitScene)
  if (L.boss) { // a form of the keeper (第二章 on) says its own line first
    const b = bossInfo(L.boss), f = formInfo(L.boss, L.form);
    setState('talk');
    Dialog.play(storyLines([...((f && f.before) || []), ...(b.before || [])]), () => { setState('play'); banner(bossTitle(L.boss, L.form), ''); });
    return;
  }
  if (R.floor === 1) banner(info.name, fmt(info.subtitle));
  else if (L.kind !== 'normal' && ROUTES[L.kind]) banner(`${R.chapter}-${R.floor} · ${ROUTES[L.kind].name}`, ROUTES[L.kind].desc);
  else banner(`${info.name} · ${R.chapter}-${R.floor}`, '');
}
const candleBox = c => ({ x: c.x, y: -9999, w: 20, h: c.y + 9999 }); // like a flagpole: touching it at any height counts, over the top of the screen too
// pushing against a wall for a while next to frozen wax: remind how the wax melts
function stuckHint(p, L) {
  const ax = (Input.down.left ? -1 : 0) + (Input.down.right ? 1 : 0);
  p.pushT = p.hitWall && ax === p.hitWall && p.onGround ? (p.pushT || 0) + 1 : 0;
  if (p.pushT < 150 || G.frame - (G.hintT || -9999) < 600) return;
  const tx = Math.floor(p.cx / T); let key = null;
  if (FROZEN[L.get(tx + p.hitWall, GY - 1)] || FROZEN[L.get(tx + p.hitWall, Math.floor(p.cy / T))]) key = 'melt';
  for (let d = -5; d <= 5 && !key; d++) if (L.get(tx + d, GY - 1) === 11) key = 'spring';
  if (!key) return;
  G.hintT = G.frame; const t = STORY.tutorial[key];
  whisper(fmt(isTouch() ? t.touch : t.keys), { follow: p, kind: 'hint', life: 220 });
}
function startWave() {
  const c = G.level.candle; G.wave = { x: c.x + 10, y: c.y - 56, t: 0 };
  Sfx.play('wave'); Particles.burst(c.x + 10, c.y - 56, 30, flameNow(), 3, 40); setState('wave');
}
function tickWave() {
  const w = G.wave; w.t++;
  if (w.t === 78) levelComplete();
}
function levelComplete() {
  const R = G.run, S = R.stats, L = G.level;
  if (L.kind === 'tide') { addTears(TIDE.tears); G.tideClean = G.tide && !G.tide.bites; }
  if (S.interest) addTears(Math.min(30, Math.floor(R.wax_tears * 0.15)));
  if (G.allLamps && L.lamps.length) { G.lampBonus = true; R.flame_hp = Math.min(R.flame_max, R.flame_hp + 10); }
  if (L.kind === 'elite') G.eliteReward = true;
  if (L.toy && L.toy.gift && L.toy.state !== 'gone') R.pity = PITY.sure; // too quick for the 顽影 to turn out its pocket: a 星火 instead
  showPerkChoice(L.boss ? 'boss' : 'level');
}
function afterFloor() {
  const R = G.run; R.floor++;
  if (R.floor > FLOORS) { R.kind = 'boss'; startFloor(); return; }
  routeOrNext();
}
function onBossDefeated(e) {
  const L = G.level, info = bossInfo(e.type);
  if (e.type === 'night') { nightFalls(e); return; }
  G.remnant = { type: e.type, x: clamp(e.cx, 3 * T, (L.w - 4) * T), y: e.fly ? GY * T : e.y + e.h, t: 0, state: 'kneel' };
  for (const q of G.posts) q.lit = q.kind === 'ancient'; // 赫尔's lamps go out with him; the old lamps of the lake stay lit
  if (e.type === 'wynn') healMirror(L);
  L.candle.hidden = false; G.candleReady = true;
  learnLore(loreById(info.lore)); // every keeper leaves one memory behind; the book of myths reads it
  setState('talk');
  Dialog.play(storyLines(info.defeat), () => setState('play'));
}

// ---- 塔顶: 阿诺 asleep by the stopped 更漏. A fire grown too hot (吞火) melts him where he sits, and he never wakes. ----
function summitScene() {
  const R = G.run, L = G.level, S = STORY.summit;
  L.summit.seen = true; hideBanner();
  G.camTarget = clamp(L.summit.x - VW * 0.3, 0, Math.max(0, L.w * T - VW)); // look at 阿诺 and the 更漏 while it is told
  const seq = [...storyLines(S.arrive)];
  if (R.route === 'devour') seq.push({ act: 'arno_melt' }, ...storyLines(S.melt));
  else seq.push(...storyLines(S.sleep));
  learnLore(loreById(R.route === 'devour' ? 'arno_melt' : 'arno_sleep')); // his page in the book of myths opens either way
  setState('talk');
  Dialog.play(seq, () => { G.camTarget = null; setState('play'); startNight(); });
}
// ---- 原初长夜 rises out of the stopped 更漏, in the shape the wick fed it (enemies.js) ----
function startNight() {
  const L = G.level, form = L.form, F = NIGHT_FORMS[form], info = bossInfo('night'), f = formInfo('night', form) || {};
  Sfx.play('drone');
  G.enemies.push(new Enemy('night', clamp(L.summit.clock.x - 60, 40, L.w * T - 80), F.hoverY - 24 + F.h, runDiff(), { form }));
  const seq = storyLines(f.before || []);
  if (form === 'starless') seq.push(...storyLines(f.lamps || []), { act: 'night_lamps' }, ...storyLines(f.lit || []));
  seq.push(...storyLines(info.before || []));
  setState('talk');
  Dialog.play(seq, () => { setState('play'); banner(bossTitle('night', form), ''); });
}
// 无星之夜: each companion becomes the flame of its own lamp stand; a stand nobody became stays dark until the wick lights it
function lightNightLamps() {
  if (G.lampsAwake) return;
  G.lampsAwake = true;
  for (const a of G.allies) Particles.burst(a.x, a.y - 12, 18, ROUTE_FX.share.color, 2, 30);
  G.allies = [];
  for (const pl of nightLamps()) if (pl.lamp.owner) lightLamp(pl, null);
}
// it is beaten: what is left of it reaches out to the wick and says its last line. The wick's answer is the ending.
function nightFalls(e) {
  const R = G.run, info = bossInfo('night');
  G.flood = null; G.timeStop = 0; clearWhispers(); // its voices stop with it
  for (const m of G.level.murals) m.safe = false;
  for (const pl of nightLamps()) if (pl.lamp.owner) lightLamp(pl, null);
  G.remnant = { type: 'night', form: e.form, x: e.cx, y: Math.min(e.y + e.h / 2, GY * T - 30), t: 0, state: 'reach' };
  learnLore(loreById(info.lore));
  setState('talk');
  Dialog.play(storyLines(info.defeat), () => beginEnding(resolveEnding(R)));
}
// ---- 结局: the wick answers the night at the top of the tower (resolveEnding in state.js decides how), on stage;
// then a black screen, a few lines, one still picture (ending.js), and the closing shot of the altar ----
function beginEnding(id) {
  const R = G.run, L = G.level, p = G.player, E = STORY.endings[id];
  R.endingId = id; G.fin = { id, scatter: 0, merge: 0, cut: 0, out: 0, t: 0 };
  const look = id === 'dawn_zero' ? L.summit.x - VW * 0.42 : p.cx - VW / 2; // the true ending looks at 阿诺, the bell and the 更漏
  G.camTarget = clamp(look, 0, Math.max(0, L.w * T - VW));
  setState('talk');
  Dialog.play(storyLines(E.answer), () => playEnding(id));
}
function tickSummit() {
  const L = G.level, a = L && L.summit && L.summit.arno; if (!a || !a.melting || a.melt >= 1) return;
  a.melt = Math.min(1, a.melt + 1 / 170);
  if (G.frame % 3 === 0) Particles.list.push({ x: a.x + rnd(2, 18), y: a.y - 26 * (1 - a.melt * 0.7) + rnd(0, 8), vx: rnd(-0.2, 0.2), vy: rnd(0.2, 0.7), life: 26, max: 26, color: '#e8d6ae', grav: 0.08, size: 1 });
  if (a.melt >= 1) { Sfx.play('hiss'); Particles.burst(a.x + 10, a.y - 3, 12, '#cfc3a6', 1.2, 22); }
}

// ---- 烛台抉择 ----
function effectText(k, info) {
  const fx = ROUTE_FX[k], pct = v => Math.round(Math.abs(v - 1) * 100);
  if (k === 'share') return `火焰上限 ${fx.maxFlame} · ${info.pronoun || '他'}成为同伴，每层替你挡一次伤 · 灯铺打 ${Math.round(fx.priceMult * 10)} 折，祝福更稀有 · 世界变亮`;
  if (k === 'devour') return `火焰上限 +${fx.maxFlame} · 攻击与冲刺伤害 +${Math.round(fx.dmg * 100)}% · 火会自己慢慢烧掉，踩影回火减半，灯铺贵 ${pct(fx.priceMult)}% · 世界变暗，影更快`;
  return `不怕冷雨和强风 · 空中更好操控 · 受伤和冲刺后的无敌时间 +${pct(fx.invulnMult)}% · 青焰照出隐藏的路和密室`;
}
// the cards, their pictures, marking and sealing an answer: choice.js. The first candle's answer is the run's fire.
function openCandleChoice() {
  Choice.open(bossInfo(G.level.boss));
  setState('choice');
  if (runFire(G.run)) focusFirst('#choices .card:not(:disabled)'); // the first time no card is lit up in advance: 1 / 2 / 3 or ← → pick one
}
function makeChoice(k) {
  if (G.state !== 'choice' || !CHOICE_KEYS.includes(k)) return;
  if (runFire(G.run) && k !== runFire(G.run)) return; // after 赫尔's candle the other two fires will not light
  const R = G.run, from = flameNow();
  R.choices.push(k); deriveFromChoices(R);
  const col = flameColor(R), p = G.player;
  G.flameShift = { from, to: col, t: 0, dur: 45 };
  Particles.burst(p.cx, p.y, 40, col, 3, 40); ring(p.cx, p.cy, 60, col); G.shake = 6;
  if (G.remnant) { // frame both the wick and what is left of the keeper
    G.remnant.state = k; G.remnant.t = 0;
    G.camTarget = clamp((p.cx + G.remnant.x) / 2 - VW / 2, 0, Math.max(0, G.level.w * T - VW));
  }
  if (k === 'keep') G.muralTarget = 1;
  if (k === 'devour' && R.has_charred_wood && !R.wood_cold) { // the road to 第零次黎明 closes, and the wick knows it at once
    R.wood_cold = true; hudKey = ''; Sfx.play('snuff'); Particles.burst(p.cx, p.y + 4, 10, '#8e8894', 0.8, 34);
    whisper(fmt(STORY.relics.charred_wood.cold), { follow: p, kind: 'memory', life: 280 });
  }
  const info = bossInfo(G.level.boss);
  learnLore(loreById((info.choice_lore || {})[k])); // what this fire showed you about the keeper
  setState('talk');
  Dialog.play(storyLines((info.after || {})[k]), () => enterChapter(R.chapter + 1)); // after 维恩, the bell tower
}
function tickRemnant() {
  const r = G.remnant;
  if (r) {
    r.t++;
    if (r.state === 'devour') for (const s of G.level.statues) s.slump = Math.min(1, s.slump + 0.008); // the statues melt in the heat
  }
  if (G.muralTarget && G.mural < 1) G.mural = Math.min(1, G.mural + 0.012);
}
function tickFlameShift() { const s = G.flameShift; if (s && ++s.t >= s.dur) G.flameShift = null; }
// the ending itself: what the wick's answer became, what became of each keeper, the line that answers 老火柴's last words,
// and the closing shot: a spark alight again in the ash on the altar, or (第零次黎明) the ash blown away by the morning wind
const ENDING_GAP = 1.9; // seconds between lines
function playEnding(id) {
  const R = G.run, M = Meta.data, S = STORY.endings, E = S[id], dawn = id === 'dawn_zero', ov = $('ov-ending');
  const notesBefore = bookNoteCount(M), fresh = Meta.unlock('unlocked_endings', id);
  if (R.mode === 'hard') Meta.unlock('hard_endings', id); // a gem in the crown on the title's roof (title.js)
  if (dawn && !M.dawn_cleared) { M.dawn_cleared = true; Meta.save(); } // from now on the title is morning and the word is a word
  const book = bookNoteCount(M) > notesBefore ? fmt(dawn ? STORY.book.toast_last : STORY.book.toast_route) : ''; // a chapter for this road, or the last page
  const fates = dawn ? S.keepers_dawn : S.keepers;
  const keepers = R.choices.map((c, i) => (fates[KEEPERS[i]] || {})[c]).filter(Boolean);
  const coda = E.lines.length + keepers.length; // 孤焰新王 cuts to a thousand years later after the keepers' fates
  const lines = [...E.lines, ...keepers, ...(E.coda || []), E.motto, dawn ? S.ash : S.spark], box = $('ending-lines'), after = ov.querySelector('.ending-after');
  ov.classList.remove('all'); after.classList.remove('shown'); box.textContent = '';
  $('ending-eyebrow').textContent = fmt(dawn ? S.label_true : S.label); $('ending-title').textContent = fmt(E.name);
  lines.forEach((t, i) => {
    const el = document.createElement('p'); el.textContent = fmt(t); el.style.animationDelay = (0.8 + i * ENDING_GAP) + 's';
    el.className = i === lines.length - 1 ? 'closing' : t === E.motto ? 'motto' : '';
    box.appendChild(el);
  });
  after.style.animationDelay = (0.8 + lines.length * ENDING_GAP) + 's';
  const normal = seenNormalEndings(M).length;
  $('ending-note').textContent = `${ROUTE_NAME[R.route]} · ${modeOf(R).name} · 净化的影 ${R.purified} · 记忆碎片 ${M.unlocked_lore_ids.length}/${STORY.lore.length} · 结局 ${M.unlocked_endings.length}/4` +
    (fresh ? '（新）' : '') + '。' + book + (normal < 3 && !dawn ? '换一种火再走一次，结局会不一样。' : '');
  clearEndingTimers(); G.closingShown = false;
  const at = i => (0.8 + i * ENDING_GAP) * 1000, closing = dawn ? 'altar_dawn' : 'altar';
  paintEnding(id);
  if (E.coda && CODA_SHOT[id]) G.endingTimers.push(setTimeout(() => paintEnding(CODA_SHOT[id]), at(coda)));
  G.endingTimers.push(setTimeout(showClosingShot, at(lines.length - 1)));
  G.endingTimers.push(setTimeout(() => { after.classList.add('shown'); focusFirst('#btn-again'); }, at(lines.length)));
  G.endingClosing = closing;
  hideBanner(); clearWhispers(); setState('ending');
}
function clearEndingTimers() { for (const t of G.endingTimers || []) clearTimeout(t); G.endingTimers = []; }
function showClosingShot() {
  if (G.state !== 'ending' || G.closingShown) return;
  G.closingShown = true;
  paintEnding(G.endingClosing);
  Sfx.play(G.endingClosing === 'altar_dawn' ? 'dissolve' : 'ember');
}
function skipEnding() { // show everything at once
  const ov = $('ov-ending'); if (ov.classList.contains('all')) return;
  clearEndingTimers();
  ov.classList.add('all'); ov.querySelector('.ending-after').classList.add('shown'); showClosingShot(); focusFirst('#btn-again');
}
function endRun() { // a run has ended one way or another: the ash heap grows by one layer of this run's fire
  const R = G.run; if (!R || R.ended) return;
  R.ended = true;
  const M = Meta.data; M.run_count++; M.ash_colors.push(flameColor(R)); if (M.ash_colors.length > 10) M.ash_colors.shift(); Meta.save();
}

// ---- 灰烬倒流: no game over; the sparks curl back to the altar ----
function ashRewind() {
  if (G.state === 'rewind' || !G.player) return;
  const p = G.player;
  G.rewind = { t: 0, x: p.cx, y: p.cy, color: flameNow(), sparks: [] };
  Particles.burst(p.cx, p.cy, 44, G.rewind.color, 3, 50);
  hideBanner(); clearWhispers(); Dialog.cancel();
  setState('rewind'); Sfx.play('rewind');
}
function tickRewind() {
  const w = G.rewind; w.t++;
  // the sparks run backwards across the screen, in the colour the fire had: drawn above the grey world
  if (w.t > 20 && w.t < 130) for (let i = 0; i < 3; i++) w.sparks.push({ x: rnd(0, VW + 60), y: rnd(20, VH - 20), vx: -rnd(3, 8), life: 42, c: pick([w.color, w.color, '#ffd75e', '#f3e6c8']) });
  for (const s of w.sparks) { s.x += s.vx; s.y += Math.sin((s.x + w.t * 4) * 0.03) * 0.7; s.life--; }
  w.sparks = w.sparks.filter(s => s.life > 0);
  if (w.t > 30) {
    if (G.level.vertical) G.camY = Math.min(G.level.h * T - VH, G.camY + 8 + w.t * 0.25); // in a tower the ash runs back down
    else G.camX = Math.max(0, G.camX - (10 + w.t * 0.3));
  }
  if (w.t === 40) whisper(fmt(pick(STORY.rewind)), { screen: true, at: { x: VW / 2, y: VH * 0.46 }, kind: 'rewind', life: 150 });
  if (w.t >= 175) { endRun(); startRun(); }
}

// ---- blessings, settlement, the lamp shop ----
const DUO_CHANCE = 0.55; // once two ways are walked far enough, how often a screen brings their 合璧
function showPerkChoice(mode) {
  offerMode = mode; const R = G.run, sub = $('perk-sub');
  offerMin = mode === 'boss' ? 3 : mode === 'secret' || (mode === 'level' && (G.lampBonus || G.eliteReward || G.tideClean)) ? 2 : 1; // the rarity it promises, through every reroll
  offerSure = mode === 'level' && R.pity >= PITY.sure; offerStar = false; offerRolls = 0;
  if (mode === 'start') {
    $('perk-eyebrow').textContent = chapterInfo(0).name; $('perk-title').textContent = fmt(STORY.prologue.gift.title); sub.textContent = fmt(STORY.prologue.gift.line);
  } else if (mode === 'secret') { // 青焰密室: a gift, not a shop
    $('perk-eyebrow').textContent = `${chapterInfo(R.chapter).name} · ${R.chapter}-${R.floor} · ${fmt(STORY.secret.name)}`;
    $('perk-title').textContent = '选择一份祝福'; sub.textContent = fmt(STORY.secret.line);
  } else if (mode === 'toy') { // caught three times, the 顽影 turns out its pocket (toys.js)
    $('perk-eyebrow').textContent = `${chapterInfo(R.chapter).name} · ${R.chapter}-${R.floor}`; $('perk-title').textContent = fmt(STORY.toys.pocket.title); sub.textContent = fmt(STORY.toys.pocket.line);
  } else if (mode === 'boss') {
    $('perk-eyebrow').textContent = `${chapterInfo(R.chapter).name} · ${bossInfo(G.level.boss).name}`;
    $('perk-title').textContent = fmt(STORY.settle.boss_title); sub.textContent = fmt(STORY.settle.boss_line);
  } else {
    const L = G.level, fs = G.floorStart || { tears: R.earned, purified: R.purified };
    $('perk-eyebrow').textContent = `${chapterInfo(R.chapter).name} · ${R.chapter}-${R.floor} · 已通过`;
    $('perk-title').textContent = '选择一份祝福';
    const parts = [`净化的影 ${R.purified - fs.purified}`, `获得烛泪 ${R.earned - fs.tears}`];
    if (L.lamps.length) parts.push(`到访路灯 ${L.lamps.filter(l => l.visited).length}/${L.lamps.length}`);
    sub.textContent = parts.join(' · ') + (G.lampBonus ? '。' + fmt(STORY.settle.lamps_all) : '') + (G.tideClean ? '。' + fmt(STORY.tide.clean) : '');
  }
  G.lampBonus = false; G.eliteReward = false; G.tideClean = false;
  dealOffer(); renderCards(); renderShopRow(); openedAt = performance.now(); setState('perk');
}
// Three cards, and the one kept from last time as a fourth. The road says which way two of them belong to (R.lean).
function dealOffer() {
  const R = G.run; keepI = -1;
  if (offerMode === 'start') { offer = rollStarters(); return; }
  const k = R.kept && PERK_BY_ID[R.kept], held = k && (k.duo ? duosReady(R).includes(k) : canTake(k, R)) ? k : null;
  offer = rollPerks(R, 3, null, offerMin, { way: offerMode === 'level' ? R.lean : null, sure: offerSure, skip: held ? [held.id] : [] });
  const duos = duosReady(R).filter(p => p !== held);
  if (duos.length && Math.random() < DUO_CHANCE) layDuo(offer, pick(duos));
  if (offer.some(p => p.r === 3)) offerStar = true;
  if (held) keepI = offer.push(held) - 1; else R.kept = null;
}
function cardHTML(p, i, extra = '') {
  const R = G.run, n = R.perks[p.id] || 0, r = RARITY[p.r];
  return `<button class="card staged ${r.cls}" data-i="${i}"${duoTint(p)}>` + (CARD_SCENES[p.id] ? `<canvas class="card-cv" data-card="${p.id}" width="${STAGE.card.w}" height="${STAGE.card.h}" aria-hidden="true"></canvas>` : '') + `<div class="card-top"><span class="seal ${r.cls}">${p.g}</span><div>` +
    `<div class="card-name">${p.name}</div><div class="card-meta ${r.cls}">${p.relic ? '遗物' : r.name}${p.max > 1 ? ` · Lv ${n + 1}/${p.max}` : ''}</div></div></div>` +
    `<div class="card-ways">${p.w.map(k => wayCount(R, k)).join('')}</div><p class="card-desc">${keyText(p.desc)}</p>` +
    wayNotes(R, p).map(o => `<p class="card-note${o.hot ? ' hot' : ''}">${o.html}</p>`).join('') + extra + '</button>'; // (staged: the little scene on top, stage.js)
}
function renderCards() {
  const box = $('cards'), R = G.run, start = offerMode === 'start';
  box.className = 'cards' + (offer.length > 3 ? ' four' : '');
  box.innerHTML = !offer.length ? '<div class="slot"><button class="card r1" data-i="-1"><div class="card-name">继续前进</div><p class="card-desc">所有祝福都已拿满，领取 20 烛泪。</p></button></div>'
    : offer.map((p, i) => `<div class="slot">${cardHTML(p, i, (start ? `<p class="card-note line">${WAYS[p.w[0]].line}</p>` : '') + `<kbd class="card-num">${i + 1}</kbd>`)}${start ? '' : `<button class="layby" data-keep="${i}"></button>`}</div>`).join('');
  $('perk-ways').innerHTML = waysHTML(R) || '<span class="ways-about">每份祝福都属于一种芯法。同一种芯法拿到 2 张、4 张时，各会醒来一个新本事。</span>';
  $('perk-hint').hidden = start;
  markKept(); Demo.deal(box);
}
// one card can be kept for the next screen: it lies there as a fourth card, until it is taken or another one is kept
function markKept() {
  document.querySelectorAll('#cards .layby').forEach((b, i) => {
    const on = i === keepI; b.textContent = on ? '已留着' : '留着'; b.setAttribute('aria-pressed', on); b.parentElement.classList.toggle('kept', on);
  });
}
function toggleKeep(i) {
  if (G.state !== 'perk' || offerMode === 'start' || !offer[i]) return;
  keepI = keepI === i ? -1 : i; Sfx.play('mark'); markKept();
}
const rerollCost = () => (offerRolls ? priceOfTears(G.run, 6 + (offerRolls - 1) * 5) : 0); // the first on every screen is free
const healCost = R => priceOfTears(R, HEAL_COST), maxupCost = R => priceOfTears(R, MAXUP_COST);
const oddsText = (R, minR) => { const o = rarityOdds(R, minR); return ['烛火', '灯魂', '星火'].map((t, i) => (o[i] ? `${t} ${o[i]}%` : '')).filter(Boolean).join(' · '); };
// the shop line also says what the fire did to it: 分火 makes blessings rarer and things cheaper, 吞火 makes them dearer
function shopTag(R, minR) {
  const t = [`灯铺 Lv ${R.shopLv}${R.rarityBonus ? '（分火 +1）' : ''}`];
  if (R.priceMult && R.priceMult !== 1) t.push(`价格 ×${R.priceMult.toFixed(2).replace(/0$/, '')}`);
  return t.concat(oddsText(R, minR)).join(' · ');
}
// how soon a 星火 is certain: counted in floors without one
const pityText = R => (offerMode !== 'level' || (offerStar && !offerSure) ? '' : offerSure ? ' · 这一层必有星火' : ` · 连着 ${PITY.sure} 层没见到星火，下一层必有${R.pity ? `（已 ${R.pity} 层）` : ''}`);
const canUpgrade = R => R.shopLv < SHOP_UPGRADE.length && R.wax_tears >= upgradeCost(R);
const upgradeLabel = R => (R.shopLv >= SHOP_UPGRADE.length ? '灯铺已满级' : `添灯油 U（${upgradeCost(R)} 烛泪）→ Lv ${R.shopLv + 1}`);
function renderShopRow() {
  const R = G.run, rc = rerollCost();
  $('purse').textContent = R.wax_tears; $('perk-odds').textContent = shopTag(R, offerMin) + pityText(R);
  const rb = $('btn-reroll'), hb = $('btn-heal'), ub = $('btn-upgrade');
  rb.textContent = rc ? `重抽 R（${rc}）` : '重抽 R（免费）'; rb.disabled = R.wax_tears < rc;
  hb.textContent = `补蜡 +${HEAL_AMT} 火 H（${healCost(R)}）· ${Math.ceil(R.flame_hp)}/${R.flame_max}`; hb.disabled = R.wax_tears < healCost(R) || R.flame_hp >= R.flame_max;
  ub.textContent = upgradeLabel(R); ub.disabled = !canUpgrade(R);
  $('shop-row').hidden = ['start', 'secret', 'toy'].includes(offerMode);
}
function choose(i) {
  if (G.state !== 'perk') return;
  const R = G.run, was = R.ways;
  if (i >= 0 && offer[i]) {
    takePerk(R, offer[i]); Sfx.play('perk'); toast(`获得：${offer[i].name}`); wayNews(was, R);
    if (offerMode !== 'start') R.kept = keepI >= 0 && keepI !== i ? offer[keepI].id : null;
  } else if (i === -1) addTears(20); else return;
  if (offerMode === 'level') R.pity = offerStar ? 0 : R.pity + 1;
  if (offerMode === 'start') enterChapter(1);
  else if (offerMode === 'boss') showArms('keeper'); // his embers temper the weapon; then the candle
  else if (offerMode === 'secret' || offerMode === 'toy') { setState('play'); hudKey = ''; }
  else afterFloor();
}
function reroll() { // a card marked to be kept stays on the table
  const R = G.run, c = rerollCost();
  if (G.state !== 'perk' || ['start', 'secret', 'toy'].includes(offerMode) || R.wax_tears < c) return;
  R.wax_tears -= c; R.rerolls++; offerRolls++;
  R.kept = keepI >= 0 ? offer[keepI].id : null;
  dealOffer(); Sfx.play('coin'); renderCards(); renderShopRow(); openedAt = performance.now() - CARD_WAIT / 2;
}
function heal() {
  const R = G.run;
  if (R.wax_tears < healCost(R) || R.flame_hp >= R.flame_max) return;
  R.wax_tears -= healCost(R); R.flame_hp = Math.min(R.flame_max, R.flame_hp + HEAL_AMT); Sfx.play('heal');
  renderShopRow(); if (G.state === 'shop') renderShop();
}
function upgradeShop() {
  const R = G.run; if (!canUpgrade(R)) return;
  R.wax_tears -= upgradeCost(R); R.shopLv++; Sfx.play('perk');
  toast(`灯铺升到 Lv ${R.shopLv}：${oddsText(R)}`);
  if (G.state === 'perk') renderShopRow(); else { restockShop(); renderShop(); }
}

// ---- routes ----
function routeOrNext() {
  const R = G.run;
  routes = rollRoutes(diffOf(R.chapter, R.floor), R);
  $('route-sub').textContent = `${chapterInfo(R.chapter).name} · 第 ${R.chapter}-${R.floor} 层。前面分出了${routes.length === 3 ? '三' : '两'}条路。`;
  $('routes').innerHTML = routes.map(({ k, w }, i) => {
    const r = ROUTES[k], n = R.ways[w] || 0;
    return `<button class="card r2" data-i="${i}"><div class="card-top"><span class="seal r2">${r.g}</span><div class="card-name">${r.name}</div></div><p class="card-desc">${r.desc}</p>` +
      `<p class="card-note">路的尽头，多是 ${wayChip(w)} 的祝福${n ? `（你有 ${n} 张）` : ''}</p><span class="card-key">按 ${i + 1} 选择</span></button>`;
  }).join('');
  openedAt = performance.now(); setState('route');
}
function takeRoute(i) {
  if (G.state !== 'route' || !routes[i]) return;
  const { k, w } = routes[i]; Sfx.play('coin'); G.run.lean = w;
  if (k === 'shop') { G.run.kind = 'normal'; openShop(); } else { G.run.kind = k; startFloor(); }
}

// ---- 萤老板的灯铺 ----
function priceOf(p) { return priceOfTears(G.run, [0, 22, 40, 65, 80][p.r] + runDiff() * 2); }
const shelfSize = () => 3 + (G.run.shopLv >= 2 ? 1 : 0);
function stockShelf(n, skip = []) { // a 合璧 always stands on the shelf once the wick is ready for one
  const R = G.run, out = rollPerks(R, n, null, 1, { way: R.lean, skip }), duos = duosReady(R).filter(p => !skip.includes(p.id));
  return duos.length && out.length ? layDuo(out, pick(duos)) : out;
}
function openShop() {
  shopItems = stockShelf(shelfSize()).map(p => ({ p, price: priceOf(p), sold: false }));
  $('shop-line').textContent = fmt(pick(STORY.shop));
  renderShop(); openedAt = performance.now(); setState('shop');
}
function restockShop() { // fresh lamp oil: the unsold shelf is re-rolled at the new odds
  const sold = shopItems.filter(it => it.sold), n = shelfSize() - sold.length;
  const fresh = n > 0 ? stockShelf(n, sold.map(it => it.p.id)) : [];
  shopItems = [...sold, ...fresh.map(p => ({ p, price: priceOf(p), sold: false }))];
}
function renderShop() {
  const R = G.run;
  $('shop-purse').textContent = R.wax_tears; $('shop-odds').textContent = shopTag(R);
  $('shop-items').innerHTML = shopItems.map((it, i) => cardHTML(it.p, i,
    `<span class="price${it.sold || R.wax_tears < it.price ? ' off' : ''}">${it.sold ? '已售出' : `<i class="tear-ico"></i> ${it.price}`}</span>`)).join('');
  shopItems.forEach((it, i) => { $('shop-items').children[i].disabled = it.sold || R.wax_tears < it.price; }); Demo.deal($('shop-items'));
  $('shop-heal').textContent = `补蜡 +${HEAL_AMT} 火（${healCost(R)}）· ${Math.ceil(R.flame_hp)}/${R.flame_max}`; $('shop-heal').disabled = R.wax_tears < healCost(R) || R.flame_hp >= R.flame_max;
  $('shop-maxhp').textContent = `蜡心果：火焰上限 +${MAXUP_AMT}（${maxupCost(R)}）`; $('shop-maxhp').disabled = R.wax_tears < maxupCost(R);
  $('shop-upgrade').textContent = upgradeLabel(R); $('shop-upgrade').disabled = !canUpgrade(R);
}
function buyItem(i) {
  const R = G.run, it = shopItems[i]; if (!it || it.sold || R.wax_tears < it.price) return;
  const was = R.ways; R.wax_tears -= it.price; it.sold = true; takePerk(R, it.p); Sfx.play('perk'); toast(`买下了：${it.p.name}`); wayNews(was, R); renderShop();
}

// ---- pause, title ----
function openPause() {
  if (G.state !== 'play') return;
  const R = G.run, M = Meta.data;
  $('pause-arm').innerHTML = armPauseHTML(R);
  $('pause-perks').innerHTML = perkGlyphsHTML(R) || '<span class="biome">还没有祝福</span>'; $('pause-ways').innerHTML = waysHTML(R, true);
  $('pause-story').textContent = `${chapterInfo(R.chapter).name} · 第 ${M.run_count + 1} 次轮回 · ${modeOf(R).name} · 火色：${ROUTE_NAME[R.route]}${umbraOf(R) ? ` · 影势 ${umbraOf(R)}` : ''} · 烛泪 ${R.wax_tears} · 记忆碎片 ${M.unlocked_lore_ids.length}/${STORY.lore.length}`;
  Sfx.syncButton();
  setState('pause'); focusFirst('#btn-resume');
}
function toggleMute() {
  Sfx.setMuted(!Sfx.muted);
  toast(Sfx.muted ? '已静音' : '声音已打开');
}
function renderTitle() {
  const M = Meta.data, hard = M.hard_endings.length;
  $('title-name').textContent = STORY.title.name; $('title-latin').textContent = STORY.title.latin;
  $('meta-line').textContent = `轮回 ${M.run_count} 次 · 记忆碎片 ${M.unlocked_lore_ids.length}/${STORY.lore.length} · 结局 ${M.unlocked_endings.length}/4 · 常亮的路灯 ${M.lit_lamp_ids.length} 盏${hard ? ` · 困难通关 ${hard}/4` : ''}`;
  $('book-new').hidden = !bookUnseen(M).length;
}
// ---- 简单 or 困难: asked when a run is started from the title ----
// What each means, in a few words; the numbers come from the tables (MODES in state.js, HIT in core.js), so they are not typed twice
const MODE_RULES = {
  easy: m => ['影少一些，多是淡影', `挨一下扣 ${Math.round(HIT * m.hit)} 火`, '司火者按平常的节奏'],
  hard: m => ['影多出一大半，四个等级都有，1-3 起会遇见夜影', `挨一下扣 ${Math.round(HIT * m.hit)} 火`, '司火者更结实，歇得更短', '好祝福更容易出现，通关后标题画面会留下记号']
};
function openMode() {
  const S = STORY.modes, last = MODES[Meta.data.mode] ? Meta.data.mode : 'easy'; // the last one chosen has the focus
  $('mode-title').textContent = fmt(S.title);
  $('modes').innerHTML = Object.entries(MODES).map(([k, m], i) => `<button class="card mode-card" data-mode="${k}"><div class="card-name">${m.name}</div><p class="mode-line">${fmt(S[k])}</p>` +
    `<ul class="mode-rules">${MODE_RULES[k](m).map(t => `<li>${t}</li>`).join('')}</ul><span class="card-key">按 ${i + 1} 选择</span></button>`).join('');
  openedAt = performance.now(); setState('mode'); focusFirst(`#modes .card[data-mode="${last}"]`);
}
function closeMode() { setState('title'); focusFirst('#btn-start'); }
// ---- 清除存档: the level progress only, or everything ----
function openSave() {
  document.querySelectorAll('#save-options .card').forEach(c => c.classList.remove('armed'));
  setState('save'); focusFirst('#save-back');
}
function clearSave(scope) {
  if (scope === 'all') { Meta.clear(); Sfx.configure(true); toast('所有存档已清除'); }
  else { Object.assign(Meta.data, { run_count: 0, ash_colors: [], lit_lamp_ids: [], wood_missed: false }); Meta.save(); toast('关卡存档已清除'); }
  goTitle();
}
function goTitle() {
  G.run = null; Dialog.cancel(); hideBanner(); clearWhispers();
  buildAttract(); renderTitle(); setState('title'); focusFirst('#btn-start');
}

// ---- HUD & loop ----
function updateHUD() {
  const R = G.run, p = G.player, L = G.level; streakHUD(p); vigorHUD(p);
  const visited = L.lamps.filter(l => l.visited).length, secs = G.timer ? Math.ceil(G.timer / 60) : 0, col = flameNow();
  const weather = rainLabel() || windLabel(), tide = tideLabel();
  const key = [Math.ceil(R.flame_hp), R.flame_max, R.shield, R.wax_tears, R.chapter, R.floor, R.order.length, p.combo, visited, secs, col, weather, tide, !!(L.summit && L.summit.seen), R.wood_cold, R.umbraShown, R.weapon, R.wlv].join('|');
  if (key === hudKey) return; hudKey = key;
  const ratio = clamp(R.flame_hp / R.flame_max, 0, 1);
  $('hud-flame-fill').style.width = (ratio * 100).toFixed(1) + '%'; $('hud-flame-fill').style.background = col;
  $('hud-flame-ico').style.background = col; $('hud-bar').classList.toggle('low', ratio < 0.25);
  $('hud-flame').textContent = `${Math.ceil(R.flame_hp)}/${R.flame_max}`;
  $('hud-shield').innerHTML = '<i class="pip"></i>'.repeat(R.shield);
  $('hud-tears').textContent = R.wax_tears; $('hud-combo').textContent = p.combo >= 2 ? '  连踩 ×' + p.combo : '';
  $('hud-umbra').textContent = R.umbraShown ? `影势 ${R.umbraShown}` : '';
  const info = chapterInfo(R.chapter);
  $('hud-depth').textContent = R.chapter === 0 ? info.name : L.summit && !L.summit.seen ? `${info.name} · ${fmt(STORY.summit.title)}`
    : L.boss ? `${info.name} · ${bossInfo(L.boss).title}` : `${info.name} · ${R.chapter}-${R.floor}`;
  $('hud-biome').textContent = [tide || (L.kind === 'treasure' ? `${ROUTES.treasure.name} ${secs}s` : L.kind !== 'normal' && ROUTES[L.kind] ? ROUTES[L.kind].name : ''),
    L.lamps.length ? `路灯 ${visited}/${L.lamps.length}` : '', weather].filter(Boolean).join(' · ');
  $('hud-arm').innerHTML = armChip(R);
  $('hud-perks').innerHTML = perkGlyphsHTML(R);
}
function update() {
  G.frame++;
  if (G.freeze > 0) { G.freeze--; Input.held = true; return; }
  const L = G.level, p = G.player;
  updatePlatforms(p);
  p.update(L); if (G.state !== 'play') return;
  const slow = G.slowT > 0 && G.slowT-- % 2 === 1; // 影止: everything but the wick runs at half speed
  if (!(G.timeStop > 0) && !slow) for (const e of G.enemies) if (!e.dead) e.update(L, lureOf(e, p)); // (蜡替身 draws them off) 凝时之夜 can stop everything but the wick
  enemyContacts(p); if (G.state !== 'play') return;
  updateShots(L, p); updateThrown(p); if (G.state !== 'play') return; if (!slow) { updateHazards(L, p); updateMaces(p); updateNight(p); } if (G.state !== 'play') return;
  if (!slow) { updateCrumbles(L); updateTide(p); } updateAllies(p); updateCompanions(p); updateMirrors(p); updateLamps(p); updateHeals(p); updateLanterns(p); updateShrines(p); updateToys(p); updateHeaps(p); updateStand(p); tickArmsHint(p); drainFlame(p); updateRain(p); updateWind(p);
  if (G.state !== 'play') return;
  updatePickups(L, p);
  updateEmbers(L); updateMelts(L); updateFireflies(); updateStatues(p); updatePaintings(p); updateMarks(p); tickCine(); tickRemnant(); tickFlameShift(); tickSummit(); tickUmbra(p);
  G.enemies = G.enemies.filter(e => !e.dead);
  Particles.update(); updateFx();
  if (G.shake > 0) G.shake = Math.max(0, G.shake - 0.6);
  if (G.eclipse > 0) G.eclipse--;
  if (G.timer > 0 && --G.timer === 0) { levelComplete(); return; }
  if (L.vertical) towerCamera(p, L);
  else { // 影潮 comes from behind: leave more of the view for the road ahead
    const target = clamp(p.cx - VW * (G.tide ? 0.34 : 0.42) + p.face * 30, 0, Math.max(0, L.w * T - VW)); G.camX += (target - G.camX) * 0.1;
  }
  if (L.kind === 'prologue' && updatePrologue(p)) return;
  if (L.summit && !L.summit.seen && p.cx > L.summit.x - 100 && p.onGround) { summitScene(); return; }
  stuckHint(p, L);
  if (L.candle && !L.candle.hidden && G.candleReady && aabb(p, candleBox(L.candle))) { startWave(); return; }
  updateHUD();
}
// 影势 rose (a candle answered, a keeper swallowed, the eighth wax figure melted): a moment into the floor the number
// flares on the HUD and the rise floats over the wick; the first time in a run, one line says what it means instead
// (state.js, umbraOf)
function tickUmbra(p) {
  const R = G.run, u = umbraOf(R), was = R.umbraShown || 0;
  if (u <= was || G.umbraWait-- > 0) return;
  R.umbraShown = u; hudKey = '';
  const el = $('hud-umbra'); el.title = fmt(STORY.umbra.about); el.classList.remove('up'); void el.offsetWidth; el.classList.add('up');
  whisper(R.umbraTold ? `影势 +${u - was}` : fmt(STORY.umbra.hint), { follow: p, kind: 'umbra', life: R.umbraTold ? 120 : 220 });
  R.umbraTold = true;
}
// 风之钟楼: the view follows the wick up, and lets it drop back only a little way (DROP_SLACK); whatever falls out of the
// bottom of the lowest view it still allows is lost, like a fall into a pit (pitLine in level.js)
const DROP_SLACK = 110;
function towerCamera(p, L) {
  const want = clamp(p.cy - VH * 0.55, 0, Math.max(0, L.h * T - VH));
  G.camYMax = Math.min(G.camYMax, G.camY + DROP_SLACK);
  // back down into the 青焰密室 from above it: while the wick is in there, the view may follow it down to the landing under the door
  const S = L.secret, feet = p.y + p.h; if (S && p.cx > S.in.x0 && p.cx < S.in.x1 && feet > S.y && feet < S.floor + 4) G.camYMax = Math.max(G.camYMax, S.fy + 48 - VH);
  G.camY += (Math.min(want, G.camYMax) - G.camY) * 0.12;
  G.camX = 0;
}
function ambient() {
  G.frame++; Particles.update(); updateFx(); updateEmbers(G.level); updateFireflies(); tickFlameShift(); tickRemnant(); tickSummit(); tickFinale();
  if (G.shake > 0) G.shake = Math.max(0, G.shake - 0.6);
  if (titleShown()) tickTitle(); else for (const e of G.enemies) if (e.boss) e.t++;
  if (G.camTarget != null && G.state === 'talk') G.camX += (G.camTarget - G.camX) * 0.06;
}
function step() {
  switch (G.state) {
    case 'play': update(); break;
    case 'talk': ambient(); Dialog.tick(); tickCine(); break;
    case 'wave': ambient(); tickWave(); break;
    case 'rewind': ambient(); tickRewind(); break;
    case 'intro': tickIntro(); break;
    case 'choice': ambient(); Choice.tick(); break;
    case 'arms': case 'perk': case 'shop': ambient(); Demo.tick(); break; // the scenes on the cards (stage.js)
    default: ambient();
  }
  updateWhispers(); Debug.render(false);
}
let last = performance.now(), acc = 0;
const STEP = 1000 / 60;
// the game goes on whatever the sound does: a part of it that keeps failing is left out
const soundFaults = {};
function tickSound(name, part) {
  if (soundFaults[name] > 4) return;
  try { part.update(); } catch (e) { soundFaults[name] = (soundFaults[name] || 0) + 1; console.error('Wick sound:', name, e); }
}
function frame(now) {
  requestAnimationFrame(frame); // first of all, so that one bad frame is never the last
  acc += Math.min(100, now - last); last = now;
  let steps = 0;
  while (acc >= STEP && steps < 5) { step(); acc -= STEP; steps++; Input.endStep(); }
  if (steps === 5) acc = 0;
  tickSound('effects', Sfx); tickSound('music', Music);
  if (G.state === 'intro') renderIntro(); else render();
}
function fit() { // the stage gets what is left after the touch pad and, while someone is speaking, the dialog box
  const pad = $('pad'), dlg = $('dialog'), cs = getComputedStyle(document.body);
  const padH = getComputedStyle(pad).display === 'none' ? 0 : pad.offsetHeight + 12;
  const availW = document.body.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  let w = Math.min(availW, 1440);
  dlg.style.width = w + 'px';
  const dlgH = dlg.hidden ? 0 : dlg.offsetHeight + 12;
  w = Math.max(200, Math.min(w, (window.innerHeight - 24 - padH - dlgH) * 16 / 9));
  $('stage').style.width = w + 'px'; pad.style.width = w + 'px'; dlg.style.width = w + 'px';
}
window.addEventListener('resize', () => { fit(); if (G.state === 'book') Book.render(); });

// ---- wiring ----
const on = (id, fn) => $(id).addEventListener('click', fn);
on('btn-start', () => { if (STORY) openMode(); });
on('mode-back', closeMode);
$('modes').addEventListener('click', e => { const c = e.target.closest('.card'); if (c && cardsReady()) startRun(c.dataset.mode); });
$('modes').addEventListener('keydown', e => { if (e.repeat && e.code.endsWith('Enter')) e.preventDefault(); }); // an Enter held down on 点燃灯芯 picks nothing
on('btn-save', () => { if (STORY) openSave(); });
on('btn-book', () => Book.open('title'));
on('btn-pause-book', () => Book.open('pause'));
on('book-prev', () => Book.flip(-1)); on('book-next', () => Book.flip(1)); on('book-close', () => Book.close());
on('save-back', () => { setState('title'); focusFirst('#btn-start'); });
$('save-options').addEventListener('click', e => { // first click arms a choice, the second one clears
  const c = e.target.closest('.card'); if (!c) return;
  if (c.classList.contains('armed')) { clearSave(c.dataset.scope); return; }
  document.querySelectorAll('#save-options .card').forEach(o => o.classList.toggle('armed', o === c));
});
on('btn-resume', () => setState('play'));
on('btn-mute', toggleMute);
on('btn-quit', () => { setState('play'); ashRewind(); });
on('btn-reroll', reroll); on('btn-heal', heal); on('btn-upgrade', upgradeShop);
on('shop-heal', heal); on('shop-upgrade', upgradeShop);
on('shop-maxhp', () => { const R = G.run; if (R.wax_tears < maxupCost(R)) return; R.wax_tears -= maxupCost(R); addMax(R, MAXUP_AMT); R.flame_hp = Math.min(R.flame_max, R.flame_hp + MAXUP_AMT); Sfx.play('heal'); renderShop(); });
on('shop-leave', () => { if (G.state === 'shop') startFloor(); });
on('btn-again', () => { endRun(); startRun(); });
on('btn-home', () => { endRun(); goTitle(); });
$('cards').addEventListener('click', e => { const k = e.target.closest('.layby'), c = e.target.closest('.card'); if (k) toggleKeep(+k.dataset.keep); else if (c && cardsReady()) choose(+c.dataset.i); });
$('arms').addEventListener('click', e => { const c = e.target.closest('.card'); if (c && cardsReady()) takeArms(+c.dataset.i); });
$('routes').addEventListener('click', e => { const c = e.target.closest('.card'); if (c && cardsReady()) takeRoute(+c.dataset.i); });
$('shop-items').addEventListener('click', e => { const c = e.target.closest('.card'); if (c && cardsReady()) buyItem(+c.dataset.i); });
$('choices').addEventListener('click', e => { const c = e.target.closest('.card'); if (c && !c.disabled) Choice.press(c.dataset.k); });
$('ov-choice').addEventListener('click', e => { if (!e.target.closest('.card')) Choice.cancel(); }); // a click beside the cards lets go of a marked one
const ADVANCE = ['Space', 'Enter', 'NumpadEnter', 'KeyK', 'KeyJ', 'KeyZ', 'KeyX', 'ArrowUp', 'KeyW'];
window.addEventListener('keydown', e => {
  if (Debug.key(e) || e.repeat) return;
  const k = e.code, n = k.startsWith('Digit') ? +k.slice(5) - 1 : -9;
  if (k === 'KeyM') { e.preventDefault(); toggleMute(); return; }
  if (G.state === 'intro' && e.target.closest?.('#cine button') && (k === 'Space' || k === 'Enter')) return;
  switch (G.state) {
    case 'play': if (k === 'KeyP' || k === 'Escape') openPause(); break;
    case 'pause': if (k === 'KeyP' || k === 'Escape') { e.preventDefault(); setState('play'); } break;
    case 'talk': if (ADVANCE.includes(k)) { e.preventDefault(); Dialog.advance(); } else if (k === 'Escape') { e.preventDefault(); Dialog.skip(); } break;
    case 'rewind': if (ADVANCE.includes(k) && G.rewind.t > 45) { e.preventDefault(); G.rewind.t = 175; } break;
    case 'perk':
      if (n >= 0 && n < offer.length) { if (cardsReady()) choose(n); }
      else if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); moveCard('#cards .card', k === 'ArrowRight' ? 1 : -1); }
      else if (k === 'KeyL') toggleKeep([...document.querySelectorAll('#cards .slot')].findIndex(o => o.contains(document.activeElement)));
      else if (k === 'KeyR') reroll(); else if (k === 'KeyH' && offerMode !== 'secret') heal(); else if (k === 'KeyU' && offerMode !== 'start' && offerMode !== 'secret') upgradeShop();
      break;
    case 'arms':
      if (n >= 0 && n < arms.length) { if (cardsReady()) takeArms(n); }
      else if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); moveCard('#arms .card', k === 'ArrowRight' ? 1 : -1); }
      break;
    case 'route':
      if (n >= 0 && n < routes.length) { if (cardsReady()) takeRoute(n); }
      else if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); moveCard('#routes .card', k === 'ArrowRight' ? 1 : -1); }
      break;
    case 'shop': if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); moveCard('#shop-items .card', k === 'ArrowRight' ? 1 : -1); } break;
    case 'choice':
      if (n >= 0 && n < 3) Choice.press(CHOICE_KEYS[n]);
      else if (k === 'Escape') { e.preventDefault(); Choice.cancel(); }
      else if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); Choice.move(k === 'ArrowRight' ? 1 : -1); }
      break;
    case 'ending': if (ADVANCE.includes(k) && !$('ov-ending').classList.contains('all')) { e.preventDefault(); skipEnding(); } break;
    case 'intro': if (ADVANCE.includes(k)) { e.preventDefault(); introNext(); } else if (k === 'Escape') { e.preventDefault(); endIntro(); } break;
    case 'save': if (k === 'Escape') { e.preventDefault(); setState('title'); focusFirst('#btn-start'); } break;
    case 'mode':
      if (n >= 0 && n < 2) { if (cardsReady()) startRun(Object.keys(MODES)[n]); }
      else if (k === 'ArrowLeft' || k === 'ArrowRight') { e.preventDefault(); moveCard('#modes .card', k === 'ArrowRight' ? 1 : -1); }
      else if (k === 'Escape') { e.preventDefault(); closeMode(); }
      break;
    case 'book': if (['ArrowLeft', 'ArrowRight', 'Escape'].includes(k)) e.preventDefault(); Book.key(k); break;
  }
});
$('ov-ending').addEventListener('click', e => { if (!e.target.closest('button')) skipEnding(); });
on('cine-sound', () => {
  if (Sfx.muted) Sfx.setMuted(false);
  else if (Sfx.ctx?.state === 'running') Sfx.setMuted(true);
  else Sfx.init();
  $('cine-sound').blur();
});
$('cine-skip').addEventListener('click', e => { e.stopPropagation(); if (G.state === 'intro') endIntro(); });
$('stage').addEventListener('pointerdown', e => {
  if (G.state === 'intro' && !e.target.closest('#cine button')) { e.preventDefault(); introNext(); }
  else if (G.state === 'talk' && !e.target.closest('#dialog')) { e.preventDefault(); Dialog.advance(); }
  else if (G.state === 'rewind' && G.rewind.t > 45) G.rewind.t = 175;
  else if (G.state === 'play' && e.pointerType === 'touch' && e.target === cv) openPause();
});
document.querySelectorAll('.pad-btn').forEach(b => {
  const act = b.dataset.act;
  const down = e => { e.preventDefault(); Sfx.init(); Input.set(act, true); b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } };
  const up = () => { Input.set(act, false); b.classList.remove('on'); };
  b.addEventListener('pointerdown', down); b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
  b.addEventListener('contextmenu', e => e.preventDefault());
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    openPause(); Sfx.clearVoices();
    Sfx.ctx?.suspend().catch(() => {});
  } else if (Sfx.ctx) Sfx.init();
  Sfx.applyVolume();
});

// ---- boot: load the story, then the title (a live page update keeps a run going) ----
try { window.claude?.hot?.snapshot?.(() => (G.run && ['play', 'pause'].includes(G.state) ? { run: G.run } : {})); } catch (e) { /* not in a viewer */ }
async function boot(data) {
  Meta.load(); Sfx.configure(); Dialog.init(); fit();
  for (const k in OV) OV[k].hidden = true; // a dark stage while the story loads
  requestAnimationFrame(t => { last = t; frame(t); });
  try { await loadStory(); } catch (e) {
    OV.title.hidden = false;
    $('btn-start').textContent = '无法开始'; $('meta-line').textContent = '剧情数据 data/story.json 读取失败，请刷新页面重试。'; return;
  }
  initRelics();
  const bt = bookText(STORY.book); // the serif face and the hand that writes in the book: only the glyphs they need
  loadFontFor('Noto+Serif+SC:wght@500', STORY.opening.shots.flat().join('') + STORY.opening.card + bt.print);
  loadFontFor('Long+Cang', bt.hand);
  $('btn-start').disabled = false; $('btn-start').textContent = '点燃灯芯'; $('btn-book').disabled = false;
  if (data && data.run && data.run.chapter > 0) { G.run = Object.assign(newRunState(), data.run); G.run.stats = Object.assign(defaultStats(), data.run.stats); G.run.ways = countWays(G.run); deriveFromChoices(G.run); buildLevel(); G.unlit = false; setState('play'); openPause(); return; }
  if (!Sfx.muted) { Sfx.prime('effects'); Sfx.prime('myth'); }
  playIntro(goTitle); // every visit opens with the myth; click for the next line, Esc to skip
}
if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data ?? {});
