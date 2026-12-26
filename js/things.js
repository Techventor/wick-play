'use strict';
// ---- things to pick up, to throw and to dodge ----
const THING_INK = { a: '#b98a48', b: '#e6c27a', c: '#fbe7b4', d: '#fffdf0', 1: '#5b86a4', 2: '#8fbdd6', 3: '#cfe8f5', 4: '#ffffff', 5: '#7a4a2c', 6: '#c9a36a', 7: '#efe2c4', 8: '#fff8e6', 9: '#c23a34', 0: '#ff8a6a' };
const thing = (name, rows, o = {}) => SPR.add(name, rows, Object.assign({ line: 'o', ay: rows.length / 2 + 1 }, o, { ink: Object.assign({}, THING_INK, o.ink) }));
thing('tear', ['...c...', '...c...', '..bcb..', '..bdb..', '.bdcbb.', '.bdcba.', '.bccba.', '..baa..'], { ink: { o: '#6b4a2c' } }); // 烛泪
thing('r-kite', [ // the child's paper kite
  '......8......', '.....876.....', '....87767....', '...8776677...', '..877766777..', '.87777667777.', '5666666666665', '.77777667766.', '..777766766..', '...7776676...', '....77666....', '.....766.....', '......6......'
]);
thing('r-dew', ['...55...', '...65...', '..3443..', '..3..3..', '.34..23.', '34.....2', '34112212', '34222222', '32222212', '.322221.', '..2211..'], { ink: { '.': null } }); // a bottle of cold dew
thing('r-shard', ['...44.....', '..4433....', '.443332...', '.44333221.', '4433322221', '4332332221', '.33323221.', '.3332221..', '..32321...', '...221....', '...11.....']); // a cracked shard of mirror
thing('r-wood', ['.1111111.....', '1232111211pq.', '1112321111rR.', '.11111121.qp.'], { ink: { 1: '#2b1f1d', 2: '#4a3630', 3: '#6b5046', p: '#7a2a16', q: '#c9481f', r: '#ff9a3d', R: '#fff0b0' } }); // half an inch of charred wood, still warm at one end
thing('h-wax', ['.WWw.', 'WWwwx', 'Wwwwx', 'wwwxX', '.xxX.'], { line: 'X', ink: { X: '#8a6a4e' } });
thing('h-shard', ['..4.', '.43.', '.432', '4332', '4322', '3321', '.321', '.21.', '.1..']);
thing('h-shard-dark', ['..4.', '.43.', '.432', '4332', '4322', '3321', '.321', '.21.', '.1..'], { line: 'v', ink: { 1: '#120d20', 2: '#1d1636', 3: '#2d2352', 4: '#8e84b8', v: '#6a58ad' } });
thing('h-drop', ['..4..', '..3..', '.433.', '.4332', '43332', '43322', '.222.'], { ink: { o: '#2f5a74' } });
thing('h-drop-dark', ['..4..', '..3..', '.433.', '.4332', '43332', '43322', '.222.'], { line: 'v', ink: { 2: '#120d20', 3: '#1d1636', 4: '#8e84b8', v: '#6a58ad' } });
thing('h-drop-time', ['..4..', '..4..', '.443.', '.4332', '44332', '43322', '.222.'], { ink: { o: '#5d6880', 2: '#a9b5c8', 3: '#dfe6ee', 4: '#ffffff' } });
thing('h-spear', ['.43.', '.43.', '.43.', '.43.', '.43.', '.43.', '.43.', '.43.', '4332', '4332', '4332', '.43.', '.43.', '.4..'], { ink: { o: '#5d6880', 2: '#8f9ab0', 3: '#c9d3e0', 4: '#ffffff' } });
thing('h-star', ['....v....', '....v....', '...v1v...', '..v131v..', 'vv13431vv', '..v131v..', '...v1v...', '....v....', '....v....'], { line: '1', ink: { 1: '#120d20', 3: '#3a2f62', 4: '#f3ecff', v: '#8e7fd0' } });
thing('h-ink', ['.443..', '44332.', '433321', '333221', '.2221.', '..11..'], { line: 'v', ink: { 1: '#120d20', 2: '#1d1636', 3: '#2d2352', 4: '#6b4fa0', v: '#6a58ad' } });
thing('firefly', ['3..3', '.33.', '.yY.', '.Yy.'], { line: null, ink: { 3: '#e8ffd0', y: '#c8f06a', Y: '#fbffd8', 5: '#3e7a63' } });
thing('firefly-2', ['....', '3333', '.yY.', '.Yy.'], { line: null, ink: { 3: '#e8ffd0', y: '#c8f06a', Y: '#fbffd8', 5: '#3e7a63' } });

// a ball of fire (or of anything else): a round core and a tail that trails after it. F: outer, middle, core
function drawBall(q, x, y, r, F, vx = 0, vy = 0, seed = 0) {
  const sp = Math.hypot(vx, vy) || 1, ux = vx / sp, uy = vy / sp, L = Math.min(5, 1.5 + sp * 0.7), t = G.frame * 0.5 + seed;
  for (let i = 5; i >= 1; i--) { const k = i / 5, d = k * r * L * 0.8, w = Math.max(1, Math.round(r * 1.7 * (1 - k * 0.8))), wob = Math.sin(t + i * 1.4) * k * 1.6; q.fillStyle = i > 2 ? F[0] : F[1]; q.fillRect(Math.round(x - ux * d - uy * wob - w / 2), Math.round(y - uy * d + ux * wob - w / 2), w, w); }
  pixelOval(q, x, y, r, r, F[0]); pixelOval(q, x + ux * 0.5, y + uy * 0.5, r * 0.7, r * 0.7, F[1]); pixelOval(q, x + ux, y + uy, Math.max(1, r * 0.4), Math.max(0.6, r * 0.4), F[2]);
}
const DARK_FIRE = ['#3a0f1c', '#ef476f', '#ffc2d0'], SHADE_FIRE = ['#2d2352', '#8a6ad8', '#f0e6ff'], GLASS_FIRE = ['#7fb0cc', '#d6eefa', '#ffffff'], COIN = ['#8a5a1c', '#ffd75e', '#fff6d8'];

const RELIC_ART = { charred_wood: 'r-wood', dew: 'r-dew', mirror_shard: 'r-shard' };
function drawPickups(camX) {
  for (const k of G.pickups) {
    const x = Math.round(k.x - camX), y = Math.round(k.y + (k.phys ? 0 : Math.sin(k.t / 12) * 2)); if (x < -14 || x > VW + 14) continue;
    if (k.type === 'tear') { // now and then a glint runs over it
      SPR.draw(ctx, 'tear', x + 4, y + 5, {}); const g = (k.t + Math.floor(k.x) * 7) % 110; if (g < 9) { const s = g < 3 || g > 6 ? 1 : 2; R(x + 2 - s, y + 3, s * 2 + 1, 1, '#ffffff'); R(x + 2, y + 3 - s, 1, s * 2 + 1, '#ffffff'); }
    } else if (k.type === 'relic') { // something left behind: slow rays turn behind it
      const cx = x + 4, cy = y + 4; for (let i = 0; i < 8; i++) { const a = k.t * 0.018 + i * 0.7854, L = i % 2 ? 12 : 16; ctx.globalAlpha = 0.5; for (let d = 9; d < L; d += 2) R(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1, 1, '#ffe9a8'); ctx.globalAlpha = 1; }
      SPR.draw(ctx, RELIC_ART[k.id] || 'r-kite', cx, cy, { lean: Math.sin(k.t / 16) * 1.5 });
      if (!RELIC_ART[k.id]) for (let i = 0; i < 4; i++) R(cx - 1 + Math.sin(k.t * 0.1 + i) * 2, cy + 9 + i * 3, 2, 2, i % 2 ? '#c23a34' : '#ff8a6a'); // the kite's tail
      if (k.id === 'charred_wood') { const s = (k.t * 0.02) % 1; ctx.globalAlpha = (1 - s) * 0.6; R(cx + 6 + Math.sin(k.t * 0.07) * 1.5, cy - 4 - s * 10, 1, 2, '#c9b8b0'); ctx.globalAlpha = 1; }
    } else drawFlame(ctx, x + 4, y + 10, 11 + Math.sin(k.t * 0.2) * 1.5, 7, 0, flamePalette(flameNow()), k.x); // a spare flame
  }
}

const HAZARD_ART = {
  wax(h, x, y) { SPR.draw(ctx, 'h-wax', x + 3, y + 3, {}); for (let i = 1; i < 4; i++) R(x + 2 - h.vx * i * 1.5, y + 2 - h.vy * i * 1.5, i < 2 ? 2 : 1, 1, '#d3b594'); },
  ink(h, x, y) { SPR.draw(ctx, 'h-ink', x + 4, y + 4, {}); for (let i = 1; i < 4; i++) R(x + 3 - h.vx * i * 2, y + 3 - h.vy * i * 2, 3 - i * 0.7, 3 - i * 0.7, '#3b2a5e'); },
  orb(h, x, y) { drawBall(ctx, x + 4, y + 4, 4 + Math.sin(G.frame * 0.2) * 0.5, SHADE_FIRE, h.vx * 1.6, h.vy * 1.6, h.x); }, // it follows the wick
  dust(h, x, y) { for (let i = 0; i < 6; i++) { const a = G.frame * 0.12 + i * 1.05; R(x + 4 + Math.cos(a) * 3, y + 4 + Math.sin(a * 1.3) * 3, i % 3 ? 1 : 2, i % 3 ? 1 : 2, i % 2 ? '#ffe9a8' : '#e8d6ae'); } R(x + 3, y + 3, 2, 2, '#fff8e2'); },
  puff(h, x, y) { ctx.globalAlpha = Math.min(1, h.life / 20) * 0.85; const n = Math.max(2, Math.round(h.w / 7)); for (let i = 0; i < n; i++) pixelOval(ctx, x + (i + 0.5) * h.w / n, y + h.h * 0.55 + Math.sin(G.frame * 0.08 + i * 2) * 2, h.w / n * 0.8, h.h * 0.42, i % 2 ? '#c9b68e' : '#e0d0a8'); ctx.globalAlpha = 1; },
  wave(h, x, y) { for (let i = 0; i < 3; i++) drawFlame(ctx, x + 2 + i * 3, y + h.h, h.h * (i === 1 ? 1.1 : 0.75), 5, -h.vx, SHADE_FIRE, i * 2); },
  bell(h, x, y) { drawBellShot(x, y); },
  lantern(h, x, y) { SPR.turn(ctx, 'k-lantern', x + 4, y + 4, (h.life || 0) * 0.16 * Math.sign(h.vx || 1), { skin: h.dark ? LAMP_DARK : null }); if (!h.dark) for (let i = 1; i < 4; i++) R(x + 4 - h.vx * i * 2, y + 4 - h.vy * i * 2, 2, 2, i < 2 ? '#ffd75e' : '#ff8a3a'); }, // 赫尔's lantern, thrown
  drop(h, x, y) { SPR.draw(ctx, h.dark ? 'h-drop-dark' : 'h-drop', x + 3, y + 4, {}); },
  tdrop(h, x, y) { SPR.draw(ctx, 'h-drop-time', x + 3, y + 4, {}); },
  needle(h, x, y) { const [a, b, c] = h.dark ? ['#1d1636', '#3a2f62', '#a99ae0'] : ['#4d88a8', '#bfe0f0', '#ffffff']; const vx = h.vx || 0, L = h.h; for (let i = 0; i < L; i++) { const k = i / L, w = k < 0.12 || k > 0.8 ? 1 : 2, px = x + 1 - vx * (L - i) * 0.12; R(px - 1, y + i, w + 2, 1, a); } for (let i = 0; i < L; i++) { const k = i / L, w = k < 0.12 || k > 0.8 ? 1 : 2, px = x + 1 - vx * (L - i) * 0.12; R(px, y + i, w, 1, k > 0.66 ? c : b); } },
  star(h, x, y) { const tw = (G.frame + (h.x | 0)) % 20 < 10; for (let i = 1; i < 5; i++) { ctx.globalAlpha = 0.6 - i * 0.12; R(x + 3 - (h.vx || 0) * i * 2, y - i * 4, 1, 3, '#6a58ad'); } ctx.globalAlpha = 1; SPR.draw(ctx, 'h-star', x + 3.5, y + 3.5, { sx: tw ? 1 : 0.85, sy: tw ? 1 : 0.85 }); }, // swallowed by 无星之夜, falling cold and dark
  sunfire(h, x, y) { drawBall(ctx, x + 4, y + 4, 4, ['#1a0508', '#ef476f', '#ffd0dc'], h.vx, h.vy, h.x); },
  cinder(h, x, y) { drawBall(ctx, x + 4, y + 4, 4, DARK_FIRE, h.vx, h.vy, h.y); }, // 焦黑噬影's fire, learned from the wick
  sweep(h, x, y) { // 赫尔's lamp-fire inside 黑日: first a glow at the wall it will come from, then a running wall of fire
    if (h.warn > 0) { ctx.globalAlpha = 0.3 + 0.3 * Math.sin(G.frame * 0.6); R(x - 2, y + h.h - 4, h.w + 4, 4, '#ffb347'); ctx.globalAlpha = 1; return; }
    for (let i = 0; i < 3; i++) drawFlame(ctx, x + 1 + i * 5, y + h.h, h.h * [0.85, 1.15, 0.8][i], 8, -h.vx * 1.5, ['#8a1a34', '#ef476f', '#ffd27a'], i * 2.1);
  },
  spear(h, x, y) { const sh = G.timeStop > 0 && (G.frame + (h.x | 0)) % 30 < 2 ? 1 : 0; SPR.draw(ctx, 'h-spear', x + 2 + sh, y + 8, {}); }, // frozen time; it shivers while time stands still
  hand(h, x, y) { // the stopped clock's hand: a pale line where it will fall, then the hand itself, point down
    if (h.warn > 0) { ctx.globalAlpha = 0.3 + 0.3 * Math.sin(G.frame * 0.7); R(x + h.w / 2 - 1, Math.round(G.camY), 2, GY * T - Math.round(G.camY), '#dfe6ee'); ctx.globalAlpha = 1; return; }
    const cx = x + h.w / 2, end = y + h.h; for (let r = 0; r < h.h; r++) { const k = h.h - r, w = k < 5 ? k * 0.5 : k < 15 ? 2 + Math.sin((k - 5) / 10 * Math.PI) * 5 : 2; R(cx - w - 1, y + r, w * 2 + 2, 1, '#12101c'); } for (let r = 1; r < h.h - 1; r++) { const k = h.h - r, w = k < 5 ? k * 0.5 : k < 15 ? 2 + Math.sin((k - 5) / 10 * Math.PI) * 5 : 2; R(cx - w, y + r, w * 2, 1, '#4a4660'); R(cx - w, y + r, 1, 1, '#c9d3e0'); } pixelOval(ctx, cx, end - 10, 2, 2, '#12101c');
  },
  shard(h, x, y) { SPR.draw(ctx, h.dark ? 'h-shard-dark' : 'h-shard', x + 3, y + 4, { flip: (h.x | 0) % 2 === 0 }); if (!h.dark && (G.frame + (h.x | 0)) % 24 < 4) R(x + 2, y + 2, 2, 1, '#ffffff'); }, // 微光倒影's mirror, broken; dark: 维恩's shadow's
  pool(h, x) { const k = Math.min(1, h.life / 25), n = Math.max(2, Math.round(h.w / 5)), F = h.dark ? SHADE_FIRE : EMBER; for (let i = 0; i < n; i++) drawSmallFlame(ctx, x + (i + 0.5) * h.w / n, h.y + h.h, (6 + (i * 5 % 4)) * k, 5, F, i * 1.9 + h.x); },
  tendril(h, x, y) { if (h.warn > 0) { ctx.globalAlpha = 0.4 + 0.4 * Math.sin(G.frame * 0.5); R(x - 2, GY * T - 2, h.w + 4, 2, '#b18cff'); ctx.globalAlpha = 1; } else drawTress(ctx, x + h.w / 2, y, h.h, 5, 0, G.frame * 0.1, ['#0d0917', '#1c1430', '#3a2f62'], '#6b4fa0'); }
};
function drawProjectiles(camX) {
  const F = flamePalette(flameNow());
  for (const f of G.flames) { // little fires on the ground, no two the same height; the oil of 提灯 burns taller
    const k = Math.min(1, f.life / 40), x = f.x + 5 - camX, y = f.y + 11, tall = (f.oil ? 13 : 10) * (0.8 + 0.2 * Math.sin(f.x * 1.7)) * k; if (x < -20 || x > VW + 20) continue;
    drawSmallFlame(ctx, x - 4, y, tall * 0.62, 4, F, f.x * 0.7 + 2); drawSmallFlame(ctx, x + 3, y, tall * 0.72, 4.5, F, f.x * 0.9 + 4); drawSmallFlame(ctx, x, y, tall, 6.5, F, f.x);
  }
  for (const h of G.hazards) { const x = Math.round(h.x - camX); if (x > -60 && x < VW + 60 && HAZARD_ART[h.kind]) HAZARD_ART[h.kind](h, x, Math.round(h.y)); }
  for (const s of G.shots) {
    const x = Math.round(s.x - camX), y = Math.round(s.y), cx = x + s.w / 2, cy = y + s.h / 2; if (x < -40 || x > VW + 40) continue;
    if (s.mirrored) drawBall(ctx, cx, cy, 3.5, GLASS_FIRE, s.vx, s.vy); // thrown back by a mirror image
    else if (s.homing) { const c = shotColor(s); for (let i = 1; i < 4; i++) { ctx.globalAlpha = 0.7 - i * 0.18; R(cx - 1 - s.vx * i * 0.9, cy - 1 - s.vy * i * 0.9, i < 2 ? 2 : 1, i < 2 ? 2 : 1, c); } ctx.globalAlpha = 1; pixelOval(ctx, cx, cy, 2, 2, c); R(cx - 1, cy - 1, 2, 2, '#ffffff'); }
    else if (s.wind) { const d = s.vx > 0 ? 1 : -1; for (let i = -7; i <= 7; i++) { const k = 1 - Math.abs(i) / 7.5, w = Math.max(1, Math.round(k * 4)), bx = cx + d * (4 * Math.sqrt(Math.max(0, k)) - 2); R(d > 0 ? bx - w : bx, cy + i, w, 1, w > 2 ? '#ffffff' : '#9fd0ff'); } } // 风刃: a crescent
    else if (s.star) { for (let i = 0; i < 7; i++) { ctx.globalAlpha = 0.75 - i * 0.1; R(cx - Math.max(1, 3 - i * 0.4) / 2, y - 3 - i * 4, Math.max(1, 3 - i * 0.4), 4, i < 2 ? '#fff6d8' : '#ffd166'); } ctx.globalAlpha = 1; drawStar(ctx, cx, cy, 0.25, ['#ffd166', '#ffe9a8', '#ffffff'], false, G.frame * 0.1); } // 坠星
    else if (s.coin) { const w = [6, 4, 2, 4][(G.frame >> 2) % 4], r = s.w / 2 + 1; for (let i = -Math.floor(r); i <= Math.floor(r); i++) { const k = Math.sqrt(1 - (i / (r + 0.3)) ** 2), ww = Math.max(1, Math.round(w * k)); R(cx - ww / 2 - 1, cy + i, ww + 2, 1, COIN[0]); R(cx - ww / 2, cy + i, ww, 1, i < 0 ? COIN[2] : COIN[1]); } } // 掷金: it spins
    else drawBall(ctx, cx, cy, s.w / 2 + 0.5, F, s.vx, s.vy, s.x * 0.01);
  }
}
function drawCompanions(p, camX) {
  const S = G.run.stats, bug = (x, y) => SPR.draw(ctx, G.frame % 6 < 3 ? 'firefly' : 'firefly-2', x, y, {});
  if (S.firefly && G.firefly) bug(G.firefly.x - camX, G.firefly.y);
  const O = orbitOf(S); // the fireballs of 火环, each with its tail along the ring
  for (let i = 0; i < S.orbit; i++) { const a = G.frame * O.turn + i * Math.PI * 2 / S.orbit, d = Math.sign(O.turn) || 1; drawBall(ctx, p.cx + Math.cos(a) * O.r - camX, p.cy + Math.sin(a) * O.r, O.half, flamePalette(flameNow()), -Math.sin(a) * d * 4, Math.cos(a) * d * 4, i); }
  if (S.skyGlow && !p.onGround) for (let i = 0; i < 5; i++) { const w = skyLight(p, i); bug(w.x - camX, w.y); } // 萤云
}
function drawFireflies(camX) {
  for (const f of G.fireflies) { ctx.globalAlpha = clamp(f.life / 60, 0, 1) * (0.62 + 0.38 * Math.sin(f.t / 6)); SPR.draw(ctx, G.frame % 6 < 3 ? 'firefly' : 'firefly-2', f.x - camX, f.y, {}); }
  ctx.globalAlpha = 1;
}
// 裂镜片's image: the wick as it was when it dashed, held in cracked glass (red when 焦黑噬影 has learned the trick)
const GLASS_SKIN = rampSkin('glass', ['#3f6c88', '#6f9ab4', '#9cc4da', '#cfe8f5', '#ffffff']), RED_GLASS_SKIN = rampSkin('redglass', ['#2a101c', '#5a1f34', '#93304c', '#d4506c', '#ffc2d0']);
function drawMirrors(camX) {
  for (const m of G.mirrors) {
    const x = m.x + m.w / 2 - camX, gd = m.gdir || 1, k = clamp(m.life / 40, 0, 1), c = m.foe ? ['#93304c', '#ffc2d0'] : ['#9cc4da', '#ffffff']; if (x < -30 || x > VW + 30) continue;
    ctx.save(); ctx.translate(Math.round(x), Math.round(gd > 0 ? m.y + m.h : m.y)); ctx.scale(1, gd);
    ctx.globalAlpha = k * 0.28; pixelOval(ctx, 0, -10, 10, 14, c[0]); ctx.globalAlpha = k * 0.9; drawHoop(ctx, 0, -10, 13 + Math.sin(G.frame * 0.12), 1, c[0], 3);
    SPR.draw(ctx, m.w < 10 && !m.foe ? 'wick-small' : 'wick', 0, -2, { flip: m.face < 0, skin: m.foe ? RED_GLASS_SKIN : GLASS_SKIN });
    for (const [x0, y0, x1, y1] of [[-6, -21, -1, -14], [-1, -14, 4, -11], [-1, -14, -3, -6], [4, -11, 7, -4]]) pixelLine(ctx, x0, y0, x1, y1, c[1], 1);
    const g = (G.frame * 0.5) % 60; if (g < 12) { ctx.globalAlpha = k * 0.7; pixelLine(ctx, -8 + g, -4, -2 + g, -18, c[1], 1); } // a glint runs across the glass
    ctx.restore();
  }
}
