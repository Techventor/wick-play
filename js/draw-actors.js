'use strict';
// ---- drawing: the wick and what it carries, the shadows' marks, things to pick up and to dodge (people: people.js, shadows: shades.js) ----
const cv = document.getElementById('game'); let ctx = cv.getContext('2d'); // (the little stages on the cards borrow the name while they draw: stage.js)
const R = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
const Rf = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }; // unrounded, for transformed sprites

// The flame takes the colour of the dominant fire, easing over for a moment after a choice.
function flameNow() {
  const to = flameColor(G.run), s = G.flameShift;
  return s ? mixHex(s.from, s.to, clamp(s.t / s.dur, 0, 1)) : to;
}
const flamePalette = base => [mixHex(base, '#7a1d10', 0.35), base, mixHex(base, '#fffbe8', 0.6)];

// where the hand and the weapon are while a blow is struck or strength is gathered (null: carried, CARRY in sprites.js)
const swingEase = k => 1 - (1 - k) * (1 - k);
function armOf(p) {
  const W = weaponOf(G.run), a = p.atk; if (!W) return null;
  if (!a) {
    if (!(p.holdT > 8)) return null;
    const k = Math.min(1, (p.holdT - 8) / (GATHER - 8)), jit = p.holdT >= GATHER && G.frame % 4 < 2 ? 1 : 0; // gathering: drawn back, and trembling once it is ready
    switch (G.run.weapon) {
      case 'hook': return { hand: [-2 - jit, -9 - 3 * k], ang: -2.3 - 0.4 * k };
      case 'lantern': return { hand: [1, -13], ang: G.frame * (0.2 + 0.25 * k), len: 6 + 7 * k };
      case 'lens': return { hand: [8 + jit, -9], ang: 0 };
      case 'chime': return { hand: [6, -13 - 4 * k], ang: Math.PI / 2 + (jit ? 0.2 : -0.2) * k, len: 3 };
      case 'shears': return { hand: [-3 - jit, -7], ang: -0.15, open: true };
      default: return { hand: [5, -14 - 3 * k], ang: 0, grow: k * 7 + jit };
    }
  }
  const M = a.M, t = a.t; let ang, reach = 8;
  if (M.jab != null) { // a thrust: back, and out
    ang = M.jab * RAD; reach = t <= M.wind ? 5 - 5 * (M.wind ? t / M.wind : 1) : t <= M.wind + M.act ? M.r : M.r * (1 - (t - M.wind - M.act) / Math.max(1, M.rec)) + 6 * ((t - M.wind - M.act) / Math.max(1, M.rec));
  } else {
    const A0 = M.a0 * RAD, A1 = M.a1 * RAD, way = Math.sign(A1 - A0);
    if (t <= M.wind) ang = A0 - way * 0.35 * (1 - t / Math.max(1, M.wind)); else ang = A0 + (A1 - A0) * swingEase(Math.min(1, (t - M.wind) / M.act));
  }
  return { hand: [2 + Math.cos(ang) * reach, -8 + Math.sin(ang) * reach * 0.8], ang, len: M.len, open: !!M.open && t <= M.wind + (M.rush ? M.act : 1), away: !!M.away && t > M.wind };
}
// the weapon is out of the hand while it flies
const weaponOut = () => G.thrown.some(o => (o.kind === 'hook' || o.kind === 'disc' || (o.kind === 'lantern' && !o.small)));
// how the flame on its head stands now
function flameShape(p) {
  const R0 = G.run, ratio = R0 ? clamp(R0.flame_hp / R0.flame_max, 0, 1) : 1, low = ratio < 0.25, gd = p.gdir || 1, big = p.big || 0, live = 1 - (p.out || 0);
  const flick = Math.sin(G.frame * (low ? 0.9 : 0.45)) * (low ? 1.5 : 0.8), hot = (p.boostT > 0 || p.rushT > 0 ? 3 : 0) + (p.streakT > 0 ? streakTier(p.streak) * 1.6 : 0) + (p.rageT > 0 ? 3 : 0); // 连击 makes it burn higher
  // 孤焰新王 swells the flame into the new great candle; 第零次黎明 lets it go down to nothing
  const h = (4.5 + 6 * ratio + hot + flick + big * 26 + (p.holdT > 8 ? Math.min(1, (p.holdT - 8) / 18) * 3 : 0)) * live * (p.vy * gd > 2 ? 1.2 : 1), w = (3.6 + 3.2 * ratio + hot * 0.5 + big * 13) * (0.4 + 0.6 * live);
  const lean = Math.abs(p.vx) > 0.6 ? clamp(-p.vx * 1.5, -6, 6) : woodPull(p) * 3 + (G.wind ? G.wind.dir * G.wind.k * 3 : 0); // near the warm spot in the ash it leans toward it
  return live > 0.02 && h > 1 ? { h, w, lean } : null;
}
function drawPlayer(p, camX) {
  const F = flamePalette(flameNow()), R0 = G.run, small = p.w < 10, art = small ? 'wick-small' : 'wick', gd = p.gdir || 1;
  for (const t of p.trail) if (t.life % 3 === 0 || p.trail.length < 5) { // where it was a moment ago, as a shape of light
    const ty = gd > 0 ? t.y + p.h : t.y; ctx.save(); ctx.translate(Math.round(t.x + p.w / 2 - camX), Math.round(ty)); ctx.scale(1, gd);
    SPR.draw(ctx, art, 0, -2, { flip: p.face < 0, skin: F[1], alpha: t.life / 34, lean: 2 }); ctx.restore();
  }
  ctx.globalAlpha = 1;
  if (p.inv > 0 && p.dashT <= 0 && !p.zip && !(p.hurtT > 12) && G.state === 'play' && Math.floor(p.inv / 4) % 2 === 0 && !(p.edgeT > 80)) return;
  if (p.fade >= 1) return; // 星火人间: it is all sparks now
  ctx.save(); ctx.translate(Math.round(p.x + p.w / 2 - camX), Math.round(gd > 0 ? p.y + p.h : p.y)); if (gd < 0) ctx.scale(1, -1); // upside down in a reflection of the lake
  if (G.rewind) ctx.globalAlpha = clamp(1 - G.rewind.t / 24, 0, 1);
  if (p.fade) ctx.globalAlpha = 1 - p.fade;
  const P = wickPose(p), A = armOf(p), id = R0 && R0.weapon, hurt = p.hurtT > 13;
  if (A || p.atk) { if (P.eyes !== 'hurt') P.eyes = 'fierce'; P.lean += p.atk ? 1 : -1; }
  if (p.gliding) drawGlider(p, F);
  const wantSway = clamp(-p.vx * 0.16, -0.7, 0.7) + (p.onGround ? 0 : clamp(-p.vy * 0.06, -0.3, 0.3)) * p.face; p.sway = (p.sway || 0) + ((p.swayV = ((p.swayV || 0) + (wantSway * p.face - (p.sway || 0)) * 0.12) * 0.86));
  drawWick(ctx, 0, 0, P, { p, face: p.face, small, unlit: G.unlit, F: hurt ? ['#ffffff', '#ffffff', '#ffffff'] : F, flame: G.unlit ? null : flameShape(p), skin: hurt ? FLASH_SKIN : null, vx: p.vx,
    weapon: G.unlit || G.fin || G.wave ? null : id, lv: R0 ? R0.wlv : 1, arm: A, away: (A && A.away) || (id && weaponOut()), sway: p.sway });
  if (A && A.grow > 0 && id === 'flame') drawFlame(ctx, A.hand[0] * p.face, A.hand[1] + 3, 6 + A.grow * 1.6, 5 + A.grow, 0, F, 1);
  if (p.edgeT > 0 && id === 'lens') { const k = p.edgeT / 110; if (G.frame % 6 < 4) drawHoop(ctx, 7 * p.face, -6, 8, 1, '#ffffff', 3); ctx.globalAlpha *= k; }
  ctx.globalAlpha = 1;
  if (R0 && R0.shield > 0 && !p.fade) { // the shield: a thin shell of wax-light, with a bead for every blow it can take
    const r = 15 + Math.round(Math.sin(G.frame * 0.1) * 0.6); ctx.globalAlpha = 0.55; drawHoop(ctx, 0, -10, r, 1, '#7fe3d0', 4); ctx.globalAlpha = 1;
    for (let i = 0; i < Math.min(5, R0.shield); i++) { const a = G.frame * 0.03 + i * 6.283 / Math.min(5, R0.shield); Rf(Math.round(Math.cos(a) * r) - 1, Math.round(-10 + Math.sin(a) * r) - 1, 3, 3, '#1f5a58'); Rf(Math.round(Math.cos(a) * r), Math.round(-10 + Math.sin(a) * r), 1, 1, '#d8fff6'); }
  }
  ctx.restore();
}
// what carries it when it glides: the child's paper kite, or its own scarf spread wide
function drawGlider(p, F) {
  const t = G.frame, c = scarfOf(G.run);
  if (G.run && G.run.relics.includes('kite')) {
    const kx = Math.round(Math.sin(t * 0.05) * 2), ky = -48; pixelLine(ctx, kx, ky + 9, 5 * p.face, -13, '#d9c6a0');
    for (let i = -9; i <= 9; i++) { const w = Math.round((9 - Math.abs(i)) * 0.95); Rf(kx - w - 1, ky + i, w * 2 + 2, 1, '#4d2c33'); if (w > 0) { Rf(kx - w, ky + i, w, 1, i < 0 ? '#fff6e0' : '#efe2c4'); Rf(kx, ky + i, w, 1, i < 0 ? '#efe2c4' : '#d9c39a'); } }
    Rf(kx, ky - 9, 1, 18, '#a8854f'); Rf(kx - 8, ky, 16, 1, '#a8854f');
    for (let i = 0; i < 4; i++) { const x = kx + Math.round(Math.sin(t * 0.12 + i) * 3); Rf(x - 1, ky + 12 + i * 4, 3, 2, i % 2 ? '#e0503a' : '#f2a93b'); }
    return;
  }
  for (const d of [-1, 1]) for (let i = 0; i < 13; i++) { // two wings of cloth, filled by the air
    const x = d * (5 + i), y = -17 - Math.round(Math.sin((i + 2) / 15 * Math.PI) * 7 + Math.sin(t * 0.2 + i * 0.4) * 1.1), h = Math.max(2, Math.round((13 - i) * 0.75));
    Rf(x, y - 1, 1, h + 2, INK.o); Rf(x, y, 1, h, i % 4 === 0 ? c[0] : i < 5 ? c[1] : c[2]);
  }
}

// ---- what the weapons leave in the air ----
const THROWN_ART = {
  hook(o, camX, F) {
    const p = G.player, x = o.x - camX, y = o.y, hx = p.cx - camX + p.face * 7, hy = p.y + p.h - 9;
    const n = Math.round(Math.hypot(x - hx, y - hy) / 4); for (let i = 0; i < n; i++) { const k = i / n, sag = Math.sin(k * Math.PI) * (o.state === 'back' ? 6 : 1.5); R(hx + (x - hx) * k, hy + (y - hy) * k + sag, i % 2 ? 2 : 3, 2, i % 2 ? '#8a6a4a' : '#d7a869'); }
    SPR.turn(ctx, 'w-hook-head', x, y, Math.atan2(y - hy, Math.abs(x - hx)), { flip: x < hx, skin: weaponSkin(wlvOf(G.run)) });
  },
  lantern(o, camX, F) {
    const x = o.x - camX; if (o.small) { R(x - 3, o.y - 3, 7, 7, INK.o); R(x - 2, o.y - 2, 5, 5, F[1]); R(x - 1, o.y - 1, 3, 3, F[2]); return; }
    SPR.turn(ctx, 'w-lantern-mid', x, o.y, o.spin, { flip: o.vx < 0, skin: { key: 'lamp' + F[1], of: (ch, col) => (ch === 'U' ? F[2] : ch === 'u' ? mixHex(F[1], '#ffffff', 0.35) : col) } });
  },
  disc(o, camX) { SPR.turn(ctx, 'w-lens', o.x - camX, o.y, o.t * 0.5, { skin: weaponSkin(wlvOf(G.run)) }); },
  sound(o, camX, F) {
    if (o.t < 0) return; const k = clamp(o.r / o.R, 0, 1), c = o.crit ? '#fff6d8' : WEAPONS.chime.color; ctx.globalAlpha = 1 - k * 0.75;
    const x = o.x - camX, th = o.heavy ? 5 : o.crit ? 4 : 3;
    drawHoop(ctx, x, o.y, o.r, th, k > 0.6 ? WEAPONS.chime.color : c); ctx.globalAlpha *= 0.55; drawHoop(ctx, x, o.y, Math.max(3, o.r - th - 3), 2, '#8f7fd6', 2); if (o.crit) drawHoop(ctx, x, o.y, Math.max(3, o.r - th - 9), 1, WEAPONS.chime.color, 3);
    ctx.globalAlpha = 1 - k; if (o.crit) for (let i = 0; i < 8; i++) { const a = i * 0.785 + o.x * 0.01, nx = Math.round(x + Math.cos(a) * (o.r + 5)), ny = Math.round(o.y + Math.sin(a) * (o.r + 5)); R(nx, ny, 3, 2, '#ffffff'); R(nx + 2, ny - 5, 1, 6, '#ffffff'); if (i % 2) R(nx + 2, ny - 5, 3, 1, '#ffffff'); } // small notes fly ahead of it
    ctx.globalAlpha = 1;
  },
  crest(o, camX, F) {
    const x = o.x - camX, k = 1 - o.went / o.far, h = (o.sound ? 32 : 17) * (0.45 + 0.55 * k), c = o.sound ? ['#8a78c8', WEAPONS.chime.color, '#ffffff'] : F;
    for (let i = 0; i < 4; i++) { const g = h * (1 - i * 0.2), bx = x - o.dir * i * 4; for (let r = 0; r < g; r++) { const w = Math.max(1, Math.round((1 - r / g) * (i ? 3 : 5))), cx = bx + o.dir * Math.round(Math.sin(r / g * 2.2) * 5); R(cx - w / 2, o.y - r, w, 1, i === 0 ? (r < g * 0.55 ? c[2] : c[1]) : i === 1 ? c[1] : c[0]); } }
  },
  comet(o, camX, F) {
    const x = o.x - camX, r = 8 + Math.sin(o.t * 0.8); for (const [k, c] of [[1, F[0]], [0.76, F[1]], [0.45, F[2]]]) for (let i = -r * k; i <= r * k; i++) { const w = Math.sqrt(Math.max(0, r * r * k * k - i * i)); R(x - w, o.y + i, w * 2, 1, c); }
  }
};
Object.assign(THROWN_ART, GIFT_ART); // what the cards throw (gifts.js)
function drawThrown(camX) { const F = flamePalette(flameNow()); for (const o of G.thrown) if (!o.gone && THROWN_ART[o.kind]) THROWN_ART[o.kind](o, camX, F); ctx.globalAlpha = 1; }
// the ray of 镜片, and the beat 风铃 waits for
function drawWeaponAura(p, camX) {
  const a = p.atk, F = flamePalette(flameNow()), R0 = G.run; if (!R0 || G.unlit || G.fin) return;
  drawGiftAura(p, camX);
  if (a && a.rays && a.t > a.M.wind && a.t < a.M.wind + a.M.act) {
    const k = Math.sin(Math.min(1, (a.t - a.M.wind) / a.M.act) * Math.PI), W = wlvOf(R0) > 2 ? 5 : 4;
    for (const r of a.rays) for (let d = 10; d < r.d; d += 1) { const x = Math.round(p.cx - camX + r.dx * d), y = p.cy - 1 + r.dy * d, w = Math.max(1, Math.round((W + Math.sin(d * 0.2 - G.frame * 0.8)) * (0.4 + k))); R(x, y - w, 1, w * 2, F[1]); R(x, y - w * 0.55, 1, Math.max(1, Math.round(w * 1.1)), '#fffbe8'); }
  }
  if (R0.weapon === 'chime' && G.state === 'play' && (p.beatT > 0 || Demo.on || G.enemies.some(e => !e.dead && !e.harmless && Math.abs(e.cx - p.cx) < 170 && Math.abs(e.y - p.y) < 110))) { // a ring closing in on every beat, while there is someone to strike
    const k = Beat.left(), x = p.cx - camX, y = p.cy - 2; ctx.globalAlpha = p.holdT > 8 ? 0 : 0.2 + 0.6 * (1 - k); drawHoop(ctx, x, y, 13 + k * 15, 1, k < 0.16 ? '#ffffff' : WEAPONS.chime.color, 4); ctx.globalAlpha = 1;
  }
}


// ---- 半寸焦木: an ember left in the old match's ash, on a run that can find it ----
function woodPull(p) {
  const w = G.wood; if (!w || w.taken || !G.npc || G.npc.state !== 'gone') return 0;
  const dx = w.x + 1 - p.cx; return Math.abs(dx) < 80 && Math.abs(dx) > 3 ? Math.sign(dx) : 0;
}
function drawWood(camX) {
  const w = G.wood; if (!w || w.revealed || !G.npc || G.npc.state !== 'gone') return;
  const x = Math.round(w.x - camX), y = w.y, b = 0.5 + 0.5 * Math.sin(G.frame * 0.05), k = w.glow;
  ctx.globalAlpha = Math.min(1, 0.45 + 0.3 * b + 0.5 * k); R(x, y - 3, 2, 1, '#ff8a3d');
  if (k > 0.35) R(x - 1, y - 4, 4, 2, '#ff9a4a');
  if (k > 0.7) R(x, y - 4, 2, 1, '#ffe2a0');
  ctx.globalAlpha = 1;
}

function drawEnemy(e, camX) {
  if (e.x - camX < -60 || e.x - camX > VW + 60) return;
  const veil = e.veiled && !(e.thinT > 0) ? (e.seen == null ? veilShow(e) : e.seen) : 1; // 隐影 (守火): only inside the wick's light (or with light of its own in it: 照虚)
  if (veil < 1) drawVeilGlint(e, camX, veil);
  if (veil <= 0.02) return;
  ctx.globalAlpha = veil;
  if (e.sated) { // 吞火: drawn at its old size, under a hump of the wax it ate
    const g = DEVOUR_WORLD.sated.grow;
    e.x += g / 2; e.y += g; e.w -= g; e.h -= g;
    try { drawEnemyBody(e, camX); } finally { e.x -= g / 2; e.y -= g; e.w += g; e.h += g; }
    drawSated(e, camX);
  } else if (e.image) { ctx.globalAlpha = 0.5; drawEnemyBody(e, camX); ctx.globalAlpha = 1; drawImageGlint(e, camX); }
  else { if (e.thinT > 0) ctx.globalAlpha = veil * thinAlpha(e); drawEnemyBody(e, camX); }
  ctx.globalAlpha = 1;
  drawAilments(e, camX);
  if (e.tier > 2 && !e.hidden && !e.harmless && (e.tier > 3 || e.poiseT > 0 || e.brokenT > 0 || e.hp < e.maxHp)) drawTierBar(e, camX);
  if (e.craft) drawCraft(e, camX);
}
const thinAlpha = e => 0.8 + 0.14 * Math.sin(e.thinT * 0.22); // 照虚 (ways.js; its colours are THIN_SKIN in shades.js)
// ---- 守火's hidden shadows (隐影) ----
// out of the light it is nothing but, now and then, two faint points where its eyes are
function drawVeilGlint(e, camX, veil) {
  if ((e.t + Math.floor(e.x * 7)) % 130 > 7) return;
  const x = Math.round(e.x - camX), y = Math.round(e.y), ex = e.dir > 0 ? x + e.w - 6 : x + 3;
  ctx.globalAlpha = 0.4 * (1 - veil); R(ex, y + 3, 1, 1, '#bff0ff'); R(ex + 3, y + 3, 1, 1, '#bff0ff'); ctx.globalAlpha = 1;
}
// ---- 吞火's marks on a shadow ----
function drawSated(e, camX) {
  const x = Math.round(e.x - camX), y = Math.round(e.y), w = e.w, WX = '#e8d6ae', WS = '#cfc3a6', puff = (e.t >> 4) % 2;
  R(x + 3, y + 1 - puff, w - 6, 2, WX); R(x + 1, y + 2, w - 2, 3, WX); R(x, y + 4, w, 2, WS); R(x + 2, y + 2, 2, 1, '#fff6e0');
  R(x + 1, y + 6, 1, 2 + puff, WS); R(x + w - 2, y + 6, 1, 3 - puff, WS); // it drips
}
function drawImageGlint(e, camX) { // a reflection: pale glints at its corners
  const x = Math.round(e.x - camX), y = Math.round(e.y), a = (G.frame >> 3) % 2;
  R(x - 1 + a * (e.w + 1), y - 1, 1, 2, '#e8f7ff'); R(x + e.w - a * (e.w + 1), y + e.h - 1, 1, 2, '#e8f7ff');
}
function drawCraft(e, camX) {
  const x = Math.round(e.x - camX), y = Math.round(e.y), right = e.dir > 0;
  if (e.craft === 'snuff') { // 赫尔's: a cold little lantern, carried to blow the lamps out
    const lx = right ? x + e.w : x - 3;
    R(lx + 1, y - 3, 1, 3, '#2b2833'); R(lx, y, 3, 4, '#2b2833'); R(lx + 1, y + 1, 1, 2, '#4a3a6a');
  } else if (e.craft === 'cloud') { // 缪拉's: a patch of her rain riding over it
    const cy = y - 14;
    R(x - 3, cy + 2, e.w + 6, 3, '#4a5260'); R(x, cy, e.w, 3, '#5a6470'); R(x + 2, cy - 1, e.w - 6, 1, '#6a7480');
    for (let i = 0; i < 4; i++) { const k = (G.frame * 2 + i * 17) % 60; ctx.globalAlpha = 0.75 * (1 - k / 60); R(x - 2 + Math.round(i * (e.w + 4) / 3), cy + 5 + k, 1, 3, '#9fc6d8'); }
    ctx.globalAlpha = 1;
  } else if (e.craft === 'mirror' && !e.split) { // 维恩's: a sliver of his mirror in it, glinting
    R(x + e.w - 4, y + 2, 2, 4, '#9cc4da'); if ((G.frame >> 3) % 3 === 0) R(x + e.w - 4, y + 2, 1, 1, '#ffffff');
  }
}
// the body itself: every kind of shadow in shades.js, the keepers in people.js
function drawEnemyBody(e, camX) {
  const x = Math.round(e.x - camX), y = Math.round(e.y), fl = e.flash > 0; if (x < -60 || x > VW + 60 || (e.hidden && e.type !== 'eel')) { if (e.hidden && e.art === 'sink' && x > -60 && x < VW + 60) drawSunk(e, camX); return; }
  if (e.slowT > 0 && G.frame % 6 === 0) Particles.list.push({ x: e.x + rnd(0, e.w), y: e.y, vx: 0, vy: -0.4, life: 16, max: 16, color: '#bfe9ff', grav: 0, size: 1 });
  const big = { kshade: drawKeeperShade, warden: drawWarden, dusk: drawDusk, hel: drawHel, myra: drawMyra, wynn: drawWynn, night: drawNight, queen: drawQueen, king: drawKing, snuffer: drawSnuffer, abyss: drawAbyss }[e.type];
  if (big) { big(e, x, y, fl, camX); return; }
  const S = shadeStance(e, x, y), k = e.bit ? 0.78 : TIERS[e.tier].size; if (!SHADE_ART[e.type]) return;
  if (e.ghostT > 0) for (let i = 1; i < 3; i++) R(S.cx - e.vx * i * 4 - 5, S.foot - 9 - (e.vy || 0) * i, 10, 7, `rgba(122,98,190,${0.3 - i * 0.1})`); // 躲闪
  if (e.act === 'go' && (e.art === 'charge' || e.art === 'dive')) { const a0 = ctx.globalAlpha; for (let i = 1; i < 4; i++) { ctx.globalAlpha *= 0.55; R(S.cx - e.vx * i * 3 - 6, S.foot - 10 - (e.fly ? e.vy * i * 3 : 0), 12, 8, '#7a2f3c'); } ctx.globalAlpha = a0; }
  if (k !== 1) { ctx.save(); ctx.translate(S.cx, S.foot); ctx.scale(k, k); ctx.translate(-S.cx, -S.foot); } // a higher tier is bigger, a scrap of one smaller
  SHADE_ART[e.type](e, x, y, S, shadeSkin(e, fl)); if (e.tier > 1) { drawHorns(e, S); if (hasArt(e, 'shell') && !(e.stunT > 0)) drawShell(e, S); }
  if (k !== 1) ctx.restore();
}
// the points of light a keeper carries (ways.js LIT), drifting round him; the more of them, the closer they crowd
function drawLit(e, camX) {
  const k = clamp(e.lit / (e.maxHp * LIT.most), 0, 1), n = Math.max(1, Math.round(k * 7)), cy = e.y + e.h / 2;
  for (let i = 0; i < n; i++) {
    const a = G.frame * 0.05 + i / n * 6.28, r = 0.62 + 0.12 * Math.sin(G.frame * 0.09 + i * 2), x = Math.round(e.cx - camX + Math.cos(a) * e.w * r), y = Math.round(cy + Math.sin(a * 1.3 + i) * e.h * 0.42);
    Rf(x - 1, y, 3, 1, '#d9ff8a'); Rf(x, y - 1, 1, 3, '#d9ff8a'); Rf(x, y, 1, 1, '#ffffff');
  }
}
// what a blow has done to it: ice round it, stars round its head, flames on it
function drawAilments(e, camX) {
  drawSeals(e, camX); if (e.boss && e.lit > 0) drawLit(e, camX);
  const x = e.x + e.w / 2 - camX, top = e.y - 5, foot = e.y + e.h;
  if (e.frozenT > 0) for (const [dx, h, lean] of [[-e.w / 2 - 1, 8, -0.4], [-e.w / 2 + 3, 4, -0.2], [e.w / 2 - 3, 5, 0.2], [e.w / 2 + 1, 9, 0.4]]) for (let i = 0; i < h; i++) { const w = i < h - 3 ? 3 : i < h - 1 ? 2 : 1, px = x + dx + lean * i - (w >> 1); R(px - 1, foot - i - 1, w + 2, 1, '#5aa8d0'); R(px, foot - i - 1, w, 1, '#d8f4ff'); R(px, foot - i - 1, 1, 1, '#ffffff'); } // splinters of ice at its feet
  else if (e.stunT > 8 && !e.boss) drawDizzy(ctx, x, top - 1, e.w * 0.6);
  if (e.burnN > 0 && !(e.frozenT > 0)) for (let i = 0; i < 2 + (e.w > 16 ? 2 : 0); i++) drawFlame(ctx, x - e.w * 0.3 + i * e.w * 0.6 / (1 + (e.w > 16 ? 2 : 0)), e.y + 4 + (i % 2) * 3, 6 + ((G.frame >> 2) + i) % 3, 4, -e.vx * 2, EMBER, i * 2.7);
}
function drawQueen(e, x, y, fl) {
  const f = Math.sin(e.t * 0.25), wy = Math.round(f * 6), rage = e.hp <= e.maxHp / 2;
  const wing = (sx, dir) => { R(sx, y - 4 + wy, 14, 14 - wy, rage ? '#c98a6a' : '#b89a78'); R(sx + (dir > 0 ? 0 : 4), y + 10, 10, 6, '#9a7a58');
    for (let k = 0; k < 3; k++) R(sx + 3 + k * 4, y + 2 + wy + (k % 2) * 4, 2, 2, '#ffd75e'); };
  wing(x - 10, -1); wing(x + e.w - 4, 1);
  R(x + 8, y + 2, 12, 20, fl ? '#fff' : '#5a4030'); R(x + 9, y + 4, 10, 2, '#7a5a40'); R(x + 9, y + 10, 10, 1, '#4a3020'); R(x + 9, y + 15, 10, 1, '#4a3020');
  R(x + 10, y + 5, 2, 2, '#ff6a3d'); R(x + 16, y + 5, 2, 2, '#ff6a3d');
  R(x + 9, y - 4, 1, 6, '#5a4030'); R(x + 18, y - 4, 1, 6, '#5a4030'); R(x + 10, y - 2, 8, 2, '#ffd75e'); R(x + 13, y - 4, 2, 2, '#ffd75e');
}
function drawKing(e, x, y, fl) {
  const enraged = e.hp <= e.maxHp / 2, body = fl ? '#ffffff' : '#1c1430', wob = Math.round(Math.sin(e.t / 8) * 1.5);
  if (enraged) { ctx.globalAlpha = 0.35; R(x - 2, y + 4 + wob, e.w + 4, e.h - 2, '#ff6a3d'); ctx.globalAlpha = 1; }
  R(x, y + 6 + wob, e.w, e.h - 6 - wob, body); R(x + 3, y + 3 + wob, e.w - 6, 3, body); R(x + 4, y + 6 + wob, 6, 2, '#3b2a5e');
  const cy = y - 6 + wob; R(x + 7, cy + 3, 16, 4, '#ffd75e'); R(x + 7, cy, 3, 3, '#ffd75e'); R(x + 13, cy - 1, 4, 4, '#ffd75e'); R(x + 20, cy, 3, 3, '#ffd75e'); R(x + 14, cy + 4, 2, 2, '#ff6a3d');
  const eye = enraged ? '#ff6a3d' : '#f3e6c8', ex = e.dir > 0 ? x + 13 : x + 6, off = e.dir > 0 ? 2 : 0;
  R(ex, y + 11 + wob, 4, 4, eye); R(ex + 7, y + 11 + wob, 4, 4, eye); R(ex + off, y + 12 + wob, 2, 2, '#000'); R(ex + 7 + off, y + 12 + wob, 2, 2, '#000');
  R(x + 9, y + 19 + wob, 12, 2, '#0a0612'); R(x + 2, y + e.h, 2, 1 + ((e.t >> 4) % 3), body); R(x + e.w - 5, y + e.h, 2, 1 + ((e.t >> 3) % 3), body);
}
function drawSnuffer(e, x, y, fl) {
  const cloak = fl ? '#ffffff' : '#262063';
  ctx.fillStyle = cloak; ctx.beginPath(); ctx.moveTo(x + 4, y + 6); ctx.lineTo(x + 16, y + 6); ctx.lineTo(x + 20, y + 30); ctx.lineTo(x, y + 30); ctx.fill();
  R(x + 5, y, 10, 9, '#c9c3d8'); R(x + 7, y + 3, 2, 2, '#1a1640'); R(x + 11, y + 3, 2, 2, '#1a1640'); R(x + 4, y - 2, 12, 3, '#1a1640');
  const px = e.dir > 0 ? x + 22 : x - 4; R(px, y - 6, 2, 30, '#5a4030');
  const bx = e.dir > 0 ? px - 4 : px - 6; R(bx, y - 14, 12, 9, '#c98a4a'); R(bx + 2, y - 16, 8, 2, '#a8703a'); R(bx - 1, y - 6, 14, 2, '#8a5a2a');
  for (let i = 0; i < 4; i++) R(x + 2 + i * 5, y + 30, 2, 2 + ((e.t >> 3) + i) % 3, cloak);
}
function drawAbyss(e, x, y, fl) {
  const rage = e.hp <= e.maxHp / 2, body = fl ? '#ffffff' : '#120a22', wob = Math.round(Math.sin(e.t / 10) * 2);
  if (rage) { ctx.globalAlpha = 0.3; R(x - 4, y - 2, e.w + 8, e.h + 2, '#b18cff'); ctx.globalAlpha = 1; }
  R(x, y + 8 + wob, e.w, e.h - 8 - wob, body); R(x + 4, y + 4 + wob, e.w - 8, 4, body);
  for (let i = 0; i < 5; i++) { const tx = x + 3 + i * 8, th = 6 + ((e.t >> 3) + i * 3) % 7; R(tx, y + 4 + wob - th, 3, th, body); }
  const ex = x + e.w / 2 + (e.dir > 0 ? 3 : -3);
  ctx.fillStyle = rage ? '#ff6a3d' : '#e8dcff'; ctx.beginPath(); ctx.ellipse(ex, y + 18 + wob, 10, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b4fa0'; ctx.beginPath(); ctx.ellipse(ex + e.dir * 3, y + 18 + wob, 4, 5, 0, 0, Math.PI * 2); ctx.fill();
  R(ex + e.dir * 3 - 1, y + 15 + wob, 2, 6, '#05030c');
  R(x + 6, y + e.h, 3, 2 + ((e.t >> 4) % 3), body); R(x + e.w - 9, y + e.h, 3, 2 + ((e.t >> 3) % 3), body);
}

// a falling bell (not drawBell: that one is the tower's bell, draw-world.js)
function drawBellShot(x, y) { R(x + 4, y + 2, 20, 20, '#c98a4a'); R(x + 8, y, 12, 3, '#a8703a'); R(x, y + 20, 28, 6, '#8a5a2a'); R(x + 6, y + 4, 3, 14, '#e0a868'); }
function drawEmbers(camX) {
  if (!G.embers.length) return;
  const F = flamePalette(flameNow());
  for (const m of G.embers) {
    const x = Math.round(m.x - camX); if (x < -4 || x > VW + 4) continue;
    ctx.globalAlpha = clamp(m.life / 30, 0, 1); R(x, m.y, m.life > 30 ? 2 : 1, m.life > 30 ? 2 : 1, m.life > 20 ? F[2] : F[1]);
  }
  ctx.globalAlpha = 1;
}
