'use strict';
// ---- drawing: the world, its light and its colour ----
// The world is drawn grey; colour comes back only where there is light.
const lightC = document.createElement('canvas'); lightC.width = VW; lightC.height = VH;
const lctx = lightC.getContext('2d');
const grayC = document.createElement('canvas'); grayC.width = VW; grayC.height = VH;
const gctx = grayC.getContext('2d');
let skyGrad = null, skyFor = null;
const FONT = px => `${px}px "ZCOOL KuaiLe","PingFang SC","Microsoft YaHei","Noto Sans SC",sans-serif`;

// 分火 lights a few windows far away (or the forest huts' windows); each one is a small light of its own
const kindled = () => (G.run && G.run.fires ? Math.min(3, G.run.fires.share) : 0);
function drawBackground(B, L, camX) {
  G.bgLights = [];
  if (skyFor !== B) { skyGrad = ctx.createLinearGradient(0, 0, 0, VH); skyGrad.addColorStop(0, B.sky[0]); skyGrad.addColorStop(1, B.sky[1]); skyFor = B; }
  ctx.fillStyle = skyGrad; ctx.fillRect(0, 0, VW, VH);
  if (B.key === 'rain_forest') { drawForestBack(B, L, camX); return; }
  if (B.key === 'mirror_lake') { drawLakeBack(B, L, camX); return; }
  if (B.tower) { drawTowerBack(B, L, camX); return; }
  const sun = sunK(); // after 第零次黎明 the sky over the title is morning
  if (sun > 0) morningSky(sun, 0, 0, VW, VH);
  for (let i = 0; i < 70; i++) {
    const sx = (((hash(i, 7) * 1400 - camX * 0.06) % VW) + VW) % VW, sy = hash(i, 3) * 160;
    ctx.globalAlpha = (0.25 + ((Math.sin(G.frame * 0.04 + i * 1.7) + 1) / 2) * 0.55) * (1 - sun);
    if (ctx.globalAlpha > 0.01) R(sx | 0, sy | 0, hash(i, 9) < 0.15 ? 2 : 1, 1, '#f3e6c8');
  }
  ctx.globalAlpha = 1;
  if (sun > 0) { drawSun(Math.round(318 - camX * 0.02), Math.round(150 - 52 * sun), 15, sun); if (G.morning) drawKite(camX); }
  const haze = (c, k) => (sun > 0 ? mixHex(c, '#8d90b4', k * sun) : c), far = haze(B.far, 0.55), near = haze(B.near, 0.3); // the morning haze lightens what is far off
  if (B.key === 'altar') {
    // far away, the stump of the great candle that once lit the world
    const gx = Math.round(300 - camX * 0.05);
    R(gx, 52, 76, VH, '#141122'); R(gx + 60, 52, 16, VH, '#100d1b');
    for (let i = 0; i < 9; i++) { const dx = gx + 4 + i * 8, dh = 6 + hash(i, 41) * 26; R(dx, 50, 5, dh, '#181528'); }
    R(gx - 6, 46, 88, 6, '#181528'); R(gx + 34, 38, 3, 9, '#0c0a14');
    for (let x = 0; x < VW; x += 4) { const wx = x + camX * 0.2; R(x, (176 - Math.sin(wx * 0.012 + L.seed) * 18 - Math.sin(wx * 0.04) * 5) | 0, 4, VH, far); }
    for (let x = 0; x < VW; x += 4) { const wx = x + camX * 0.45; R(x, (200 - Math.sin(wx * 0.02 + L.seed * 2) * 12) | 0, 4, VH, near); }
    return;
  }
  const mx = 404 - (camX * 0.02) % 60;
  if (sun < 1) { // the moon, gone by morning
    ctx.globalAlpha = 1 - sun; ctx.fillStyle = '#e6dcc0'; ctx.beginPath(); ctx.arc(mx, 40, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = B.sky[0]; ctx.beginPath(); ctx.arc(mx + 5, 37, 10, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
  }
  if (B.key === 'ash_town') {
    // the bell tower on the horizon, where this road ends
    const tx = Math.round(360 - camX * 0.08), tc = haze('#151220', 0.6);
    R(tx, 38, 22, VH, tc); R(tx + 4, 24, 14, 14, tc); R(tx + 9, 12, 4, 12, tc);
    ctx.fillStyle = haze('#211c2e', 0.6); ctx.beginPath(); ctx.arc(tx + 11, 48, 6, 0, Math.PI * 2); ctx.fill(); R(tx + 11, 44, 1, 4, tc); R(tx + 11, 48, 3, 1, tc);
    // rooftops far away
    for (let x = -24; x < VW + 24; x += 2) {
      const wx = x + camX * 0.25, seg = Math.floor(wx / 26), h = 118 + hash(seg, 3) * 46, local = wx - seg * 26;
      const gable = hash(seg, 5) < 0.5 ? Math.max(0, 10 - Math.abs(local - 13)) : 0;
      R(x, (h - gable) | 0, 2, VH, far);
      if (hash(seg, 8) < 0.3 && local > 17 && local < 21) R(x, (h - 12) | 0, 2, 12, far);
    }
    // house fronts nearer by, most windows dark
    for (let x = -40; x < VW + 40; x += 2) {
      const wx = x + camX * 0.5, seg = Math.floor(wx / 48), h = 160 + hash(seg, 11) * 26, local = wx - seg * 48;
      R(x, h | 0, 2, VH, near);
      if (local > 6 && local < 42 && Math.floor(local) % 12 < 6) {
        for (let k = 0; k < 2; k++) {
          const wy = (h + 10 + k * 18) | 0, hv = hash(seg * 7 + Math.floor(local / 12), k), lit = hv < 0.12, warm = !lit && hv < 0.12 + kindled() * 0.14;
          R(x, wy, 2, 8, warm ? '#e8a84c' : lit ? '#3d2c1c' : '#14111c');
          if (warm && Math.floor(local) % 12 === 2) G.bgLights.push({ x: x + 1, y: wy + 4 });
        }
      }
    }
  }
}

// ---- 第零次黎明, and the title after it: how light the sky has gone (0 night … 1 morning) ----
const sunK = () => (G.morning ? 1 : G.sunrise || 0);
const MORNING = ['#8fb9dc', '#f3cf9f', '#ffe6b8']; // the top of the sky, the band above the horizon, the horizon
function morningSky(k, x, y, w, h) {
  const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, MORNING[0]); g.addColorStop(0.62, MORNING[1]); g.addColorStop(1, MORNING[2]);
  ctx.globalAlpha = k; ctx.fillStyle = g; ctx.fillRect(x, y, w, h); ctx.globalAlpha = 1;
}
function drawSun(x, y, r, k) {
  const g = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 4); g.addColorStop(0, 'rgba(255,244,214,0.75)'); g.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.globalAlpha = k; ctx.fillStyle = g; ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
  ctx.fillStyle = '#fff4d6'; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
}
// the child's paper kite, up in the morning wind over the title
function drawKite(camX) {
  const t = G.frame * 0.02, kx = Math.round(120 + Math.sin(t) * 10), ky = Math.round(54 + Math.cos(t * 1.3) * 6);
  ctx.strokeStyle = 'rgba(90,70,60,0.55)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(kx, ky + 8);
  ctx.quadraticCurveTo(kx + 30, ky + 60, kx + 60 + Math.sin(t * 2) * 4, VH); ctx.stroke();
  ctx.fillStyle = '#efe2c4'; ctx.beginPath(); ctx.moveTo(kx, ky - 8); ctx.lineTo(kx + 7, ky); ctx.lineTo(kx, ky + 8); ctx.lineTo(kx - 7, ky); ctx.closePath(); ctx.fill();
  R(kx - 6, ky, 12, 1, '#c9a36a'); R(kx, ky - 7, 1, 14, '#c9a36a');
  for (let i = 0; i < 4; i++) R(kx - 1 + Math.round(Math.sin(t * 3 + i) * 2), ky + 9 + i * 4, 2, 2, '#e0503a'); // its tail
}

// 风之钟楼: inside the tower. Courses of old stone drifting past at half speed, narrow windows onto the starless night,
// and two bell ropes hanging down from somewhere far above.
function drawTowerBack(B, L, camX) {
  const off = G.camY * 0.45, belfry = !L.vertical;
  R(0, 0, VW, VH, B.far);
  for (let y = -(off % 20); y < VH; y += 20) {
    const yy = Math.round(y), row = Math.round((y + off) / 20);
    R(0, yy, VW, 1, B.near);
    for (let x = (row & 1) * 17 - 4; x < VW; x += 34) R(x, yy + 1, 1, 19, B.near);
    if (hash(row, 3) < 0.5) R(Math.round(hash(row, 5) * VW), yy + 5, 9, 1, '#1b1830');
  }
  if (belfry) { // the top of the tower: open arches all round, and the night outside (morning, in 第零次黎明)
    const sun = sunK(), arch = ax => { ctx.rect(ax, 40, 72, 124); ctx.moveTo(ax + 72, 40); ctx.arc(ax + 36, 40, 36, 0, Math.PI, true); };
    for (let i = 0; i < 4; i++) {
      const ax = Math.round(24 + i * 120 - (camX * 0.3) % 120);
      R(ax - 4, 36, 80, 128, B.near); R(ax, 40, 72, 124, '#05040b'); ctx.fillStyle = '#05040b'; ctx.beginPath(); ctx.arc(ax + 36, 40, 36, Math.PI, 0); ctx.fill();
      for (let j = 0; j < 4; j++) if (hash(i, j) < 0.7) { ctx.globalAlpha = (0.3 + ((Math.sin(G.frame * 0.04 + i * 3 + j) + 1) / 2) * 0.5) * (1 - sun); R(ax + 8 + Math.round(hash(j, i + 9) * 56), 24 + Math.round(hash(i + 4, j) * 110), 1, 1, '#f3e6c8'); ctx.globalAlpha = 1; }
    }
    if (sun > 0) {
      ctx.save(); ctx.beginPath();
      for (let i = 0; i < 4; i++) arch(Math.round(24 + i * 120 - (camX * 0.3) % 120));
      ctx.clip(); morningSky(sun, 0, 0, VW, 164);
      drawSun(Math.round(372 - camX * 0.05), Math.round(190 - 70 * sun), 18, sun);
      ctx.restore();
    }
    return;
  }
  for (let k = 0; k < 3; k++) { // windows: their spacing repeats every 150 px of the climb
    const wx = 58 + k * 168, shift = k === 1 ? 75 : 0;
    for (let j = -1; j < 3; j++) {
      const n = Math.floor((off + shift) / 150) + j, wy = Math.round(n * 150 - off - shift + 30);
      if (wy > VH || wy < -60) continue;
      R(wx - 3, wy + 46, 18, 3, B.near); R(wx - 2, wy + 4, 16, 44, B.near);
      R(wx, wy + 8, 12, 38, '#05040b'); R(wx + 2, wy + 4, 8, 4, '#05040b'); R(wx + 4, wy + 2, 4, 2, '#05040b');
      for (let i = 0; i < 3; i++) if (hash(n * 3 + i, k) < 0.55) { // a few stars, very far away
        ctx.globalAlpha = 0.3 + ((Math.sin(G.frame * 0.05 + i + n) + 1) / 2) * 0.5;
        R(wx + 2 + Math.round(hash(n, k * 5 + i) * 8), wy + 10 + Math.round(hash(k + i, n) * 30), 1, 1, '#f3e6c8'); ctx.globalAlpha = 1;
      }
    }
  }
  for (const [rx, ph] of [[150, 0], [342, 2]]) { // the bell ropes
    const sw = Math.round(Math.sin(G.frame * 0.02 + ph) * (1 + (G.wind ? G.wind.k * 2 : 0)));
    R(rx + sw, 0, 1, VH, '#2c2738'); R(rx + 1 + sw, 0, 1, VH, '#221e2e');
    for (let y = -((off * 1.2) % 40); y < VH; y += 40) R(rx + sw - 1, Math.round(y), 3, 2, '#3a3348');
  }
}

// 雨之森: no stars behind the rain clouds, only tree trunks fading into mist
function drawForestBack(B, L, camX) {
  for (let i = 0; i < 6; i++) { // low clouds
    const cx = (((i * 97 - camX * 0.03) % (VW + 120)) + VW + 120) % (VW + 120) - 60, cy = 16 + (i % 3) * 9;
    R(cx, cy, 90, 6, '#0d161c'); R(cx + 12, cy - 5, 60, 5, '#0d161c');
  }
  for (let x = -20; x < VW + 20; x += 2) { // far trunks under a dark canopy
    const wx = x + camX * 0.2, seg = Math.floor(wx / 34), local = wx - seg * 34;
    if (local > 10 && local < 14 + hash(seg, 2) * 6) R(x, 0, 2, VH, B.far);
    R(x, 0, 2, (46 + Math.sin(wx * 0.03) * 10 + Math.sin(wx * 0.11) * 5) | 0, B.far);
  }
  const par = camX * 0.2, warm = kindled(); // far stilt huts of the forest folk, their windows dark unless 分火 came by
  for (let seg = Math.floor((par - 60) / 180); seg <= Math.floor((par + VW + 60) / 180); seg++) {
    if (hash(seg, 21) > 0.55) continue;
    const hx = Math.round(seg * 180 + 60 + hash(seg, 23) * 40 - par), hy = (148 + hash(seg, 22) * 16) | 0;
    R(hx + 3, hy + 14, 2, 60, B.far); R(hx + 25, hy + 14, 2, 60, B.far); R(hx - 2, hy + 14, 34, 2, B.far);
    R(hx, hy, 30, 15, B.far);
    ctx.fillStyle = B.far; ctx.beginPath(); ctx.moveTo(hx - 5, hy + 1); ctx.lineTo(hx + 15, hy - 11); ctx.lineTo(hx + 35, hy + 1); ctx.fill();
    for (let k = 0; k < 2; k++) {
      const wx = hx + 6 + k * 13, lit = hash(seg * 5 + k, 24) < warm * 0.34;
      R(wx, hy + 4, 5, 6, lit ? '#e8a84c' : '#091114');
      if (lit) G.bgLights.push({ x: wx + 2.5, y: hy + 7 });
    }
  }
  ctx.globalAlpha = 0.045; // mist between the trees: a slow, uneven band, thicker in its middle
  for (let x = 0; x < VW; x += 4) {
    const wx = x + camX * 0.3, top = 128 + Math.sin(wx * 0.021 + G.frame * 0.004) * 7 + Math.sin(wx * 0.067) * 3;
    R(x, top | 0, 4, 22, '#cfe6ff'); R(x, (top + 5) | 0, 4, 12, '#cfe6ff');
  }
  ctx.globalAlpha = 1;
  for (let x = -40; x < VW + 40; x += 2) { // near trunks, and big leaves in the undergrowth
    const wx = x + camX * 0.45, seg = Math.floor(wx / 70), local = wx - seg * 70;
    if (local > 20 && local < 28 + hash(seg, 5) * 10) R(x, 0, 2, VH, B.near);
    R(x, (194 + Math.sin(wx * 0.05 + L.seed) * 8 + Math.abs(Math.sin(wx * 0.13)) * 10) | 0, 2, VH, B.near);
  }
}

// 镜湖: a frozen lake under the stars. Far away on a cliff stands the great mirror that once turned light into the valleys,
// and something still glows inside it. Everything above the far shore is mirrored, faintly, in the ice below it.
function drawLakeBack(B, L, camX) {
  const hz = 150; // the far shore
  for (let i = 0; i < 80; i++) {
    const sx = (((hash(i, 7) * 1400 - camX * 0.05) % VW) + VW) % VW, sy = hash(i, 3) * (hz - 12);
    const tw = 0.25 + ((Math.sin(G.frame * 0.04 + i * 1.7) + 1) / 2) * 0.55;
    ctx.globalAlpha = tw; R(sx | 0, sy | 0, 1, 1, '#e6f2ff');
    ctx.globalAlpha = tw * 0.3; R(sx | 0, (2 * hz - sy) | 0, 1, 1, '#e6f2ff');
  }
  ctx.globalAlpha = 1;
  const gx = Math.round(330 - camX * 0.06);
  R(gx + 18, 80, 6, hz - 80, '#121a28'); R(gx + 8, hz - 6, 26, 6, '#121a28');
  ctx.fillStyle = '#1c2638'; ctx.beginPath(); ctx.ellipse(gx + 21, 64, 20, 30, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2a3a52'; ctx.beginPath(); ctx.ellipse(gx + 21, 64, 16, 26, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#0e1420'; ctx.lineWidth = 1; ctx.beginPath();
  ctx.moveTo(gx + 13, 46); ctx.lineTo(gx + 22, 62); ctx.lineTo(gx + 17, 80); ctx.moveTo(gx + 22, 62); ctx.lineTo(gx + 32, 70); ctx.stroke();
  ctx.globalAlpha = 0.25 + 0.2 * Math.sin(G.frame * 0.03); R(gx + 19, 58, 4, 9, '#cfe8f5'); R(gx + 20, 56, 2, 2, '#ffffff'); ctx.globalAlpha = 1;
  for (let x = 0; x < VW; x += 3) { // far mountains, and their reflection
    const wx = x + camX * 0.1, h = 30 + Math.abs(Math.sin(wx * 0.011 + L.seed)) * 30 + Math.sin(wx * 0.05) * 6;
    R(x, (hz - h) | 0, 3, h | 0, B.far);
    ctx.globalAlpha = 0.3; R(x, hz, 3, (h * 0.8) | 0, B.far); ctx.globalAlpha = 1;
  }
  R(0, hz, VW, 1, '#33465c');
  ctx.globalAlpha = 0.1;
  for (let i = 0; i < 6; i++) { const span = VW + 200, sx = (((i * 131 - camX * (0.2 + i * 0.04)) % span) + span) % span - 100; R(sx, hz + 6 + i * 9, 90 + i * 10, 1, '#cfe8f5'); }
  ctx.globalAlpha = 1;
  for (let x = -20; x < VW + 20; x += 2) { // rocks on the near shore
    const wx = x + camX * 0.45, h = 200 + Math.sin(wx * 0.04 + L.seed * 2) * 8 + Math.abs(Math.sin(wx * 0.13)) * 6;
    R(x, h | 0, 2, VH, B.near);
  }
}

function drawMural(camX) { // shown only by clear blue fire: the first sunrise mural, one word scraped away
  if (!G.mural || !G.remnant) return;
  const x = Math.round(G.remnant.x - camX) - 40, y = 74;
  ctx.globalAlpha = G.mural * 0.8; ctx.strokeStyle = '#4CC9F0'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x + 40, y + 40, 16, Math.PI, 0); ctx.stroke();
  for (let i = 0; i < 7; i++) { const a = Math.PI + (i + 0.5) * Math.PI / 7; ctx.beginPath(); ctx.moveTo(x + 40 + Math.cos(a) * 20, y + 40 + Math.sin(a) * 20); ctx.lineTo(x + 40 + Math.cos(a) * 28, y + 40 + Math.sin(a) * 28); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(x, y + 40); ctx.lineTo(x + 80, y + 40); ctx.stroke();
  for (let i = 0; i < 6; i++) {
    if (i === 2) { R(x + 14 + i * 9, y + 50, 6, 6, '#120e18'); R(x + 15 + i * 9, y + 51, 4, 1, '#3a6f80'); R(x + 16 + i * 9, y + 54, 3, 1, '#3a6f80'); }
    else { R(x + 14 + i * 9, y + 50, 6, 1, '#4CC9F0'); R(x + 16 + i * 9, y + 51, 1, 5, '#4CC9F0'); R(x + 14 + i * 9, y + 54, 5, 1, '#4CC9F0'); }
  }
  ctx.globalAlpha = 1;
}

// an old picture on a stretch of town wall: a bright round thing over the roofs, and no great candle; wax covers its lower half
function drawPaintings(L, camX) {
  for (const a of L.paintings) {
    const x = Math.round(a.x - camX), y = a.y; if (x < -70 || x > VW + 20) continue;
    if (a.kind === 'mirror') { drawShoreMirror(a, x, y); continue; }
    const wx = x - 10, wy = y - 12, ww = a.w + 20;
    R(wx, wy, ww, GY * T - wy, '#2a2430'); R(wx, wy, ww, 2, '#3a3140');
    for (let r = 0; wy + 6 + r * 7 < GY * T; r++) {
      R(wx, wy + 6 + r * 7, ww, 1, '#221d28');
      for (let c = (r % 2) * 6; c < ww; c += 12) R(wx + c, wy + 7 + r * 7, 1, 6, '#221d28');
    }
    R(x - 1, y - 1, a.w + 2, a.h + 2, '#1b1720'); R(x, y, a.w, a.h, '#5c5552');
    R(x + 2, y + 2, a.w - 4, 18, '#77707e'); R(x + 2, y + 14, a.w - 4, 6, '#857a78');
    ctx.fillStyle = '#c9b47a'; ctx.beginPath(); ctx.arc(x + 31, y + 10, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f2dfa0'; ctx.beginPath(); ctx.arc(x + 31, y + 10, 4, 0, Math.PI * 2); ctx.fill();
    R(x + 2, y + 20, a.w - 4, 1, '#3d3640');
    R(x + 5, y + 16, 6, 4, '#4a4250'); R(x + 7, y + 14, 2, 2, '#4a4250'); R(x + 15, y + 17, 9, 3, '#4a4250'); R(x + 38, y + 16, 5, 4, '#4a4250');
    R(x, y + 22, a.w, a.h - 22, '#d6ccb4'); R(x, y + 22, a.w, 1, '#efe5cc');
    for (let i = 0; i < a.w; i += 3) R(x + i, y + a.h, 2, 1 + Math.round(hash(i, 17) * 5), '#cfc4aa');
  }
}

// a great cracked mirror on the lake shore. What it shows: the wick, facing the other way, and behind it
// one small candlestick for every choice it has made, each burning in the colour of that fire.
function drawShoreMirror(a, x, y) {
  const p = G.player, R0 = G.run;
  R(x - 3, y - 3, a.w + 6, a.h + 3, '#2a3446'); R(x - 3, y - 3, a.w + 6, 1, '#7390aa'); R(x - 6, GY * T - 3, a.w + 12, 3, '#2a3446');
  R(x, y, a.w, a.h, '#18222f');
  ctx.globalAlpha = 0.22; R(x + 3, y + 4, 3, a.h - 12, '#cfe8f5'); R(x + 8, y + 4, 1, a.h - 20, '#cfe8f5'); ctx.globalAlpha = 1;
  if (p && R0) {
    const d = p.cx - (a.x + a.w / 2), k = clamp(1.3 - Math.abs(d) / 130, 0, 1);
    if (k > 0) {
      ctx.globalAlpha = k * 0.9;
      R0.choices.forEach((c, i) => { const cx = x + 7 + i * 12, cy = y + a.h - 24; R(cx, cy + 5, 2, 9, '#8a6d3a'); R(cx - 1, cy + 1, 4, 4, ROUTE_FX[c].color); R(cx, cy, 2, 2, '#fffbe8'); });
      const mx = Math.round(x + a.w / 2 - 3 - clamp(d * 0.12, -12, 12)), my = y + a.h - 15;
      R(mx, my + 3, 6, 9, '#d9cfb8'); R(mx + 2, my, 2, 4, flameNow()); R(mx + (d > 0 ? 3 : 1), my + 6, 1, 1, '#2a1f3d');
      ctx.globalAlpha = 1;
    }
  }
  ctx.strokeStyle = '#0b111a'; ctx.lineWidth = 1; ctx.beginPath();
  ctx.moveTo(x + 26.5, y); ctx.lineTo(x + 20.5, y + 18); ctx.lineTo(x + 29.5, y + 30); ctx.moveTo(x + 20.5, y + 18); ctx.lineTo(x + 8.5, y + 26); ctx.stroke();
}

function drawStreetLamp(l, camX) {
  const x = Math.round(l.x - camX), on = l.lit || l.flick > 0; if (x < -20 || x > VW + 20) return;
  R(x + 3, l.y + 8, 2, 22, '#2b2833'); R(x + 1, l.y + 28, 6, 2, '#2b2833'); R(x + 2, l.y + 9, 4, 1, '#3a3644');
  R(x - 1, l.y - 2, 10, 2, '#2b2833'); R(x + 3, l.y - 4, 2, 2, '#2b2833');
  R(x, l.y, 8, 8, on ? '#ffd75e' : '#2a2540'); R(x, l.y, 1, 8, '#2b2833'); R(x + 7, l.y, 1, 8, '#2b2833'); R(x, l.y + 8, 8, 1, '#2b2833');
  if (on) R(x + 3, l.y + 2 - ((G.frame >> 3) % 2), 2, 4, '#fff2b0');
}
function bumpOffset(tx, ty) { for (const b of G.bumps) if (b.tx === tx && b.ty === ty) return b.squash ? Math.round(Math.sin((b.t / 10) * Math.PI) * 4) : -Math.round(Math.sin((b.t / 8) * Math.PI) * 4); return 0; }

function drawTiles(L, B, camX) {
  const x0 = Math.max(0, Math.floor(camX / T)), x1 = Math.min(L.w - 1, x0 + Math.ceil(VW / T) + 1), town = B.key === 'ash_town';
  const y0 = Math.max(0, Math.floor(G.camY / T) - 1), y1 = Math.min(L.h - 1, Math.floor((G.camY + VH) / T) + 1);
  for (let tx = x0; tx <= x1; tx++) for (let ty = y0; ty <= y1; ty++) {
    const v = L.get(tx, ty); if (!v) continue;
    const px = Math.round(tx * T - camX); let py = ty * T;
    const open = () => { const up = L.get(tx, ty - 1); return !(SOLID_T[up] === 1 && up !== 8 && up !== 9); };
    switch (v) {
      case 1:
        if (B.tower) { // dressed stone: two courses to a tile
          R(px, py, T, T, B.stone); R(px, py + 7, T, 1, '#24212d'); R(px, py + 15, T, 1, '#24212d');
          R(px + ((tx + ty) % 2 ? 5 : 12), py, 1, 7, '#24212d'); R(px + ((tx + ty) % 2 ? 12 : 4), py + 8, 1, 7, '#24212d');
          if (hash(tx, ty * 5) < 0.3) R(px + 2, py + 2, 4, 1, B.stoneHi);
          if (open()) { R(px, py, T, 2, B.top); R(px, py + 2, T, 1, B.top2); }
          break;
        }
        if (town && ty < GY) { // stone house walls and steps
          R(px, py, T, T, B.wall); R(px, py + 7, T, 1, '#3a3036'); R(px, py + 15, T, 1, '#3a3036'); R(px + (ty % 2 ? 4 : 11), py, 1, 7, '#3a3036'); R(px + (ty % 2 ? 11 : 4), py + 8, 1, 7, '#3a3036');
          if (open()) { R(px, py, T, 2, B.wallHi); R(px, py + 2, T, 1, '#2c252b'); }
          else if (hash(tx, ty * 3) < 0.14) { R(px + 5, py + 4, 6, 7, '#14111c'); R(px + 5, py + 4, 6, 1, '#6a5a4e'); R(px + 7, py + 5, 1, 6, '#2a2430'); }
        } else {
          R(px, py, T, T, B.dirt);
          if (hash(tx, ty) < 0.5) R(px + 3, py + 9, 3, 2, B.dirt2);
          if (hash(ty, tx) < 0.4) R(px + 10, py + 4, 2, 2, B.dirt2);
          if (open()) { R(px, py, T, 3, B.top); R(px, py + 3, T, 1, B.top2); if (hash(tx, 1) < 0.5) R(px + ((hash(tx, 2) * 12) | 0), py - 1, 2, 1, B.top); }
        }
        if (!L.solid(tx - 1, ty)) R(px, py, 1, T, B.dirt2);
        if (!L.solid(tx + 1, ty)) R(px + T - 1, py, 1, T, B.dirt2);
        if (B.mirror && ty < GY && !L.solid(tx, ty + 1)) { // the underside of an ice shelf: in a reflection, this is the floor
          R(px, py + T - 2, T, 2, B.iceHi);
          for (let k = 0; k < 3; k++) if (hash(tx * 3 + k, ty) < 0.55) R(px + 2 + k * 5, py + T, 1, 2 + ((tx + k) % 3), B.ice);
        }
        break;
      case 2:
        py += bumpOffset(tx, ty);
        R(px, py, T, T, B.brick); R(px, py, T, 1, B.brickHi);
        ctx.fillStyle = 'rgba(0,0,0,.32)';
        ctx.fillRect(px, py + 7, T, 1); ctx.fillRect(px, py + 15, T, 1); ctx.fillRect(px + 7, py, 1, 7); ctx.fillRect(px + 3, py + 8, 1, 7); ctx.fillRect(px + 11, py + 8, 1, 7);
        break;
      case 3: { // 封蜡匣: a wax-sealed box
        py += bumpOffset(tx, ty);
        R(px, py, T, T, '#8f7650'); R(px + 1, py + 1, T - 2, T - 2, '#e3cf9f'); R(px + 1, py + 1, T - 2, 1, '#f6ead0'); R(px + 1, py + 7, T - 2, 1, '#c7ae7c');
        const pulse = (Math.sin(G.frame * 0.12 + tx) + 1) / 2;
        R(px + 5, py + 5, 6, 6, '#8e2620'); R(px + 6, py + 4, 4, 8, '#a5302a'); R(px + 6, py + 6, 2, 2, '#d0574c');
        if (L.relicBox && L.relicBox.tx === tx && L.relicBox.ty === ty) { ctx.globalAlpha = 0.35 + pulse * 0.5; ctx.strokeStyle = '#ffd75e'; ctx.lineWidth = 1; ctx.strokeRect(px - 0.5, py - 0.5, T + 1, T + 1); ctx.globalAlpha = 1; }
        break;
      }
      case 4: py += bumpOffset(tx, ty); R(px, py, T, T, '#5a4c3a'); R(px + 2, py + 2, T - 4, T - 4, '#2a2430'); R(px + 1, py + 1, T - 2, 1, '#7a6a52'); R(px + 9, py + 3, 3, 2, '#7a2620'); break;
      case 5:
        if (B.mirror) { for (let i = 0; i < 4; i++) { R(px + i * 4 + 1, py + 7, 2, 9, B.shard); R(px + i * 4, py + 12, 4, 4, B.ice2); R(px + i * 4 + 1, py + 6, 1, 2, '#ffffff'); } break; } // broken mirror glass
        for (let i = 0; i < 4; i++) { R(px + i * 4 + 1, py + 8, 2, 8, '#d8ccb2'); R(px + i * 4, py + 12, 4, 4, '#b9ad94'); R(px + i * 4 + 1, py + 7, 1, 2, '#fffbe8'); } break;
      case 6:
        if (B.mirror) { drawIceSlab(B, px, py, false); break; }
        R(px, py, T, 4, '#6a4a36'); R(px, py, T, 1, '#9a7458'); R(px + 2, py + 4, 2, 3, '#4a3426'); R(px + 12, py + 4, 2, 3, '#4a3426'); break;
      case 7: {
        const c = G.crumbles.find(k => k.tx === tx && k.ty === ty), sh = c ? Math.round(rnd(-1, 1)) : 0;
        R(px + sh, py, T, 4, '#7d6450'); R(px + sh, py, T, 1, '#a58a70'); R(px + 5 + sh, py + 1, 1, 3, '#4a3426'); R(px + 11 + sh, py, 1, 2, '#4a3426');
        break;
      }
      case 8: { // a spring pad
        const sq = bumpOffset(tx, ty);
        R(px + 2, py + 13, 12, 3, '#3a3644');
        for (let k = 0; k < 3; k++) R(px + (k % 2 ? 4 : 3), py + 7 + k * 2 + Math.max(0, sq) / 2, 9, 1, '#8a8494');
        R(px + 1, py + 4 + sq, 14, 3, '#c9b28a'); R(px + 1, py + 4 + sq, 14, 1, '#efe0bd');
        break;
      }
      case 9:
        R(px, py, T, T, '#3a4048'); for (let i = 1; i < T; i += 3) R(px + i, py + 2, 1, T - 4, '#1c2028'); R(px, py, T, 1, '#6a7480');
        if (G.frame % 6 === 0) Particles.list.push({ x: tx * T + rnd(2, 14), y: py, vx: 0, vy: -rnd(1.5, 2.5), life: 40, max: 40, color: '#cfe6ff', grav: 0, size: 1 });
        break;
      case 10: case 11: case 12: drawFrozen(L, B, tx, ty, px, py, v); break;
      case 13: drawRoof(B, px, py, tx); break;
      case 14: drawLeaf(L, B, tx, ty, px, py); break;
      case 15: drawStarBridge(tx, ty, px, py); break;
      case 16: drawBlueStone(L, tx, ty, px, py); break;
      case 17: R(px, py, T, T, B.ice2); R(px, py, T, 3, B.ice); R(px, py, T, 1, B.iceHi); if (hash(tx, ty) < 0.45) R(px + 3 + ((hash(ty, tx) * 6) | 0), py + 6, 5, 1, B.iceHi); break;
      case 19: R(px, py, T, T, B.ice2); R(px, py, T, 2, B.iceHi); R(px, py + 2, T, 1, B.ice); break; // 维恩's mirror ice: under the bright edge, the lake shows through (drawReflection)
      // 18, the false slabs, are drawn after the lake's reflection (drawFalseSlabs), so they never show in it
    }
  }
  drawWater(L, B, camX);
}
// a lotus leaf: a run of these tiles is one leaf, held up by a stalk from its middle
function drawLeaf(L, B, tx, ty, px, py) {
  let a = tx, b = tx;
  while (a > tx - 6 && L.get(a - 1, ty) === 14) a--;
  while (b < tx + 6 && L.get(b + 1, ty) === 14) b++;
  const q = L.toy, great = q && ty === GY - 7 && tx * T >= q.x0 && tx * T < q.x1; // the great leaf over a 顽影's game stands on a stalk at either end, out of the way
  if (great ? tx * T === q.x0 || (tx + 1) * T === q.x1 : tx === ((a + b) >> 1)) { // the stalk, down into the ground or the water
    let bot = GY * T + 6;
    for (let k = ty + 1; k < ROWS; k++) if (L.solid(tx, k)) { bot = k * T; break; }
    R(px + (a + b) % 2 * 8 + 6, py + 4, 2, Math.max(0, bot - py - 4), B.stalk || '#2e5a3a');
  }
  const l = tx === a ? 2 : 0, r = tx === b ? 2 : 0;
  R(px + l, py, T - l - r, 4, B.leaf || '#3d8a55'); R(px + l + 1, py, T - l - r - 2, 1, B.leafHi || '#78c47e');
  R(px + l, py + 4, T - l - r, 1, B.leafDark || '#2a6340');
  if (tx === ((a + b) >> 1)) R(px + 7, py + 1, 2, 2, B.leafDark || '#2a6340');
}
function drawIceSlab(B, px, py, cracking) {
  R(px, py, T, 4, B.ice); R(px, py, T, 1, B.iceHi); R(px + 3, py + 1, 4, 1, '#ffffff'); R(px, py + 4, T, 1, B.ice2);
  if (cracking) { R(px + 5, py, 1, 4, '#2d3846'); R(px + 10, py + 1, 1, 3, '#2d3846'); R(px + 6, py + 2, 4, 1, '#2d3846'); }
}
// 镜湖's water shows what stands above it, upside down and rippling. A false slab is not there to be reflected.
const reflC = document.createElement('canvas'); reflC.width = VW; reflC.height = 64;
const rctx = reflC.getContext('2d');
function drawReflection(L, B, camX) {
  if (!B.mirror) return;
  const top = GY * T + 4, depth = VH - top;
  const x0 = Math.max(0, Math.floor(camX / T)), x1 = Math.min(L.w - 1, x0 + Math.ceil(VW / T) + 1);
  rctx.globalCompositeOperation = 'copy'; rctx.drawImage(cv, 0, top - depth, VW, depth, 0, 0, VW, depth);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (let tx = x0; tx <= x1; tx++) {
    if (L.solid(tx, ROWS - 1)) continue;
    let end = tx; while (end < x1 && !L.solid(end + 1, ROWS - 1)) end++;
    const px = Math.round(tx * T - camX), w = (end - tx + 1) * T;
    for (let k = 0; k < depth; k += 2) {
      ctx.globalAlpha = 0.72 - k / depth * 0.35;
      ctx.drawImage(reflC, px + Math.sin(k * 0.45 + G.frame * 0.07) * (0.5 + k * 0.06), depth - 2 - k, w, 2, px, top + k, w, 2);
    }
    ctx.globalAlpha = 0.3; R(px, top, w, depth, B.water); ctx.globalAlpha = 1;
    for (let x = px; x < px + w; x += 4) R(x, top + Math.round(Math.sin((x + camX) * 0.15 + G.frame * 0.06) * 1.2), 3, 1, B.waterHi);
    tx = end;
  }
  ctx.restore();
}
// 镜影台: drawn like a real slab; clear blue fire shows it hollow, a dashed outline with nothing inside
function drawFalseSlabs(L, B, camX) {
  if (!B.mirror) return;
  const x0 = Math.max(0, Math.floor(camX / T)), x1 = Math.min(L.w - 1, x0 + Math.ceil(VW / T) + 1), p = G.player, blue = p && G.run && G.run.seeHidden;
  for (let tx = x0; tx <= x1; tx++) for (let ty = 0; ty < ROWS; ty++) {
    if (L.get(tx, ty) !== 18) continue;
    const c = G.crumbles.some(k => k.tx === tx && k.ty === ty), px = Math.round(tx * T - camX) + (c ? Math.round(rnd(-1, 1)) : 0), py = ty * T;
    if (!blue) { drawIceSlab(B, px, py, c); continue; }
    const a = clamp(1.4 - Math.hypot(tx * T + 8 - p.cx, py + 2 - p.cy) / 120, 0.2, 1);
    ctx.globalAlpha = (1 - a) * 0.9; drawIceSlab(B, px, py, c);
    ctx.globalAlpha = a; ctx.strokeStyle = '#4CC9F0'; ctx.lineWidth = 1; ctx.setLineDash([2, 2]); ctx.strokeRect(px + 0.5, py + 0.5, T - 1, 3); ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  }
}
// where up and down change places: a column of pale light under the ice shelf, motes drifting up into it
function drawFlipZones(L, camX) {
  for (const f of L.flips) {
    const x = Math.round(f.x0 - camX), w = f.x1 - f.x0; if (x + w < -10 || x > VW + 10) continue;
    const top = (f.row + 1) * T, bot = GY * T + 4, g = ctx.createLinearGradient(0, top, 0, bot);
    g.addColorStop(0, 'rgba(207,232,245,0.2)'); g.addColorStop(1, 'rgba(207,232,245,0.02)');
    ctx.fillStyle = g; ctx.fillRect(x, top, w, bot - top);
    ctx.globalAlpha = 0.5;
    for (let i = 0; i < 16; i++) R(x + hash(i, f.x0) * w, bot - ((G.frame * (0.5 + hash(i, 3) * 0.6) + hash(i, 9) * 400) % (bot - top)), 1, 2, '#e8f7ff');
    ctx.globalAlpha = 1;
  }
}
// a star bridge: only the clear blue fire of 守火 shows it, and only near the wick
function drawStarBridge(tx, ty, px, py) {
  const p = G.player; if (!p || !G.run || !G.run.seeHidden) return;
  ctx.globalAlpha = clamp(1.3 - Math.hypot(tx * T + 8 - p.cx, ty * T + 2 - p.cy) / 100, 0.06, 1);
  R(px, py, T, 3, '#4CC9F0'); R(px, py, T, 1, '#bff0ff');
  for (let i = 0; i < 2; i++) R(px + 3 + i * 8 + Math.round(Math.sin(G.frame * 0.1 + tx + i)), py + 4 + ((tx + i) % 2), 1, 1, '#e0f8ff');
  ctx.globalAlpha = 1;
}
// 青焰石: the walls of a 青焰密室, dark stone with runes that answer clear blue fire
function drawBlueStone(L, tx, ty, px, py) {
  const p = G.player, near = p ? clamp(1.3 - Math.hypot(tx * T + 8 - p.cx, ty * T + 8 - p.cy) / 120, 0.12, 1) : 0.12;
  ctx.globalAlpha = near;
  R(px, py, T, T, '#13202c'); R(px, py + 7, T, 1, '#0b141c'); R(px + (ty % 2 ? 5 : 11), py, 1, 7, '#0b141c'); R(px + (ty % 2 ? 11 : 5), py + 8, 1, 8, '#0b141c');
  if (L.get(tx, ty - 1) !== 16) R(px, py, T, 1, '#3f7f9a');
  if (hash(tx, ty * 5) < 0.3) { ctx.globalAlpha = near * (0.5 + 0.4 * Math.sin(G.frame * 0.05 + tx)); R(px + 6, py + 4, 4, 1, '#4CC9F0'); R(px + 7, py + 3, 2, 4, '#4CC9F0'); }
  ctx.globalAlpha = 1;
}
// ---- the layer only clear blue fire shows (守火): murals under the grime, and the inside of a 青焰密室 ----
// Line pictures 56×36, drawn in blue, fading in as the wick comes close.
const MURALS = {
  path(x, y) { // the way up: two floating steps, and a door with a flame in it
    mLine(x + 2, y + 34, x + 14, y + 34); mLine(x + 14, y + 25, x + 26, y + 25); mLine(x + 26, y + 16, x + 38, y + 16);
    ctx.setLineDash([2, 2]); mLine(x + 6, y + 31, x + 20, y + 20); mLine(x + 20, y + 20, x + 33, y + 11); ctx.setLineDash([]);
    mRect(x + 42, y + 2, 11, 14); R(x + 46, y + 8, 3, 5, '#4CC9F0'); R(x + 47, y + 6, 1, 2, '#bff0ff');
  },
  lamps(x, y) { // a man on a ladder, lighting a row of street lamps
    for (let i = 0; i < 3; i++) { const lx = x + 8 + i * 18; mLine(lx, y + 36, lx, y + 10); mRect(lx - 3, y + 4, 6, 6); if (i < 2) R(lx - 1, y + 6, 2, 2, '#bff0ff'); }
    mLine(x + 40, y + 36, x + 47, y + 8); mLine(x + 46, y + 36, x + 53, y + 8); for (let k = 0; k < 5; k++) mLine(x + 41 + k * 1.4, y + 32 - k * 5.5, x + 47 + k * 1.4, y + 32 - k * 5.5);
    mCirc(x + 49, y + 14, 2.5); mLine(x + 49, y + 17, x + 49, y + 25); mLine(x + 49, y + 19, x + 45, y + 12);
  },
  kite(x, y) { // two children and a kite on a long string
    for (const cx of [x + 10, x + 20]) { mCirc(cx, y + 24, 2.5); mLine(cx, y + 27, cx, y + 33); mLine(cx, y + 33, cx - 2, y + 36); mLine(cx, y + 33, cx + 2, y + 36); }
    mLine(x + 21, y + 28, x + 25, y + 24); ctx.beginPath(); ctx.moveTo(x + 25, y + 24); ctx.quadraticCurveTo(x + 36, y + 22, x + 44, y + 9); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + 44, y + 2); ctx.lineTo(x + 50, y + 8); ctx.lineTo(x + 44, y + 14); ctx.lineTo(x + 38, y + 8); ctx.closePath(); ctx.stroke();
    mLine(x + 44, y + 14, x + 42, y + 20);
  },
  sunrise(x, y) { // roofs, and over them half a sun
    ctx.beginPath(); ctx.arc(x + 28, y + 20, 10, Math.PI, 0); ctx.stroke();
    for (let i = 0; i < 5; i++) { const a = Math.PI + (i + 0.5) * Math.PI / 5; mLine(x + 28 + Math.cos(a) * 13, y + 20 + Math.sin(a) * 13, x + 28 + Math.cos(a) * 18, y + 20 + Math.sin(a) * 18); }
    for (let i = 0; i < 4; i++) { const hx = x + 2 + i * 14; ctx.beginPath(); ctx.moveTo(hx, y + 26); ctx.lineTo(hx + 6, y + 21); ctx.lineTo(hx + 12, y + 26); ctx.stroke(); mRect(hx + 1, y + 26, 10, 9); }
  },
  dew(x, y) { // someone lifts a bottle of cold dew to a great candle burning too hot
    mRect(x + 30, y + 12, 14, 24); mLine(x + 37, y + 12, x + 37, y + 7); R(x + 36, y + 2, 3, 5, '#bff0ff');
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x + 33 + i * 4, y + 6); ctx.quadraticCurveTo(x + 31 + i * 4, y + 3, x + 34 + i * 4, y); ctx.stroke(); }
    mCirc(x + 12, y + 18, 2.5); mLine(x + 12, y + 21, x + 12, y + 31); mLine(x + 12, y + 31, x + 9, y + 36); mLine(x + 12, y + 31, x + 15, y + 36);
    mLine(x + 12, y + 23, x + 20, y + 15); mRect(x + 19, y + 11, 4, 5); for (let i = 0; i < 3; i++) R(x + 24 + i * 2, y + 14 + i * 3, 1, 2, '#bff0ff');
  },
  leaf(x, y) { // rain on a big leaf, and a little lamp kept dry under it
    for (let i = 0; i < 7; i++) mLine(x + 4 + i * 8, y, x + 2 + i * 8, y + 7);
    ctx.beginPath(); ctx.moveTo(x + 6, y + 16); ctx.quadraticCurveTo(x + 28, y + 6, x + 50, y + 16); ctx.stroke(); mLine(x + 28, y + 11, x + 28, y + 36);
    mRect(x + 16, y + 26, 6, 8); R(x + 18, y + 28, 2, 3, '#bff0ff'); mLine(x + 19, y + 26, x + 19, y + 23);
  },
  valley(x, y) { // a great mirror on a stand, turning a beam of light down into a valley with a house in it
    mRect(x + 4, y + 4, 12, 18); mLine(x + 10, y + 22, x + 10, y + 34); mLine(x + 5, y + 34, x + 15, y + 34);
    ctx.setLineDash([2, 2]); mLine(x + 16, y + 10, x + 44, y + 26); ctx.setLineDash([]);
    mLine(x + 26, y + 36, x + 40, y + 22); mLine(x + 40, y + 22, x + 55, y + 36);
    mRect(x + 40, y + 28, 7, 6); R(x + 42, y + 30, 2, 2, '#bff0ff');
  },
  cage(x, y) { // rain all round a mirror, and a small sun shut inside it behind bars
    for (let i = 0; i < 6; i++) mLine(x + 3 + i * 10, y, x + 1 + i * 10, y + 7);
    mRect(x + 16, y + 8, 24, 28); mCirc(x + 28, y + 22, 5); R(x + 27, y + 21, 2, 2, '#bff0ff');
    for (let i = 0; i < 4; i++) mLine(x + 20 + i * 5, y + 10, x + 20 + i * 5, y + 34);
  },
  hunger(x, y) { // the light in the mirror has eyes now, and small dark things crawl out under the frame
    mRect(x + 14, y + 2, 26, 30); mCirc(x + 27, y + 15, 7);
    R(x + 24, y + 13, 2, 2, '#bff0ff'); R(x + 29, y + 13, 2, 2, '#bff0ff'); mLine(x + 24, y + 19, x + 30, y + 19);
    for (const [bx, d] of [[x + 6, -1], [x + 48, 1], [x + 22, 0]]) { mCirc(bx, y + 34, 3); mLine(bx + d * 3, y + 32, bx + d * 6, y + 29); }
  },
  bell(x, y) { // a man hauls on a rope; over him a great bell, and the sound going out from it
    ctx.beginPath(); ctx.moveTo(x + 34, y + 2); ctx.lineTo(x + 40, y + 2); ctx.quadraticCurveTo(x + 44, y + 10, x + 48, y + 18); ctx.lineTo(x + 26, y + 18); ctx.quadraticCurveTo(x + 30, y + 10, x + 34, y + 2); ctx.stroke();
    for (const r of [6, 10]) { ctx.beginPath(); ctx.arc(x + 37, y + 10, r + 10, -0.5, 0.5); ctx.stroke(); ctx.beginPath(); ctx.arc(x + 37, y + 10, r + 10, Math.PI - 0.5, Math.PI + 0.5); ctx.stroke(); }
    mLine(x + 37, y + 18, x + 37, y + 24); mLine(x + 37, y + 24, x + 16, y + 20);
    mCirc(x + 14, y + 24, 2.5); mLine(x + 14, y + 27, x + 14, y + 33); mLine(x + 14, y + 33, x + 11, y + 36); mLine(x + 14, y + 33, x + 17, y + 36); mLine(x + 14, y + 28, x + 17, y + 21);
  },
  promise(x, y) { // two people: one paints a sun on the wall, one walks off holding a small flame. Between them, a word scraped away
    mCirc(x + 10, y + 16, 2.5); mLine(x + 10, y + 19, x + 10, y + 29); mLine(x + 10, y + 29, x + 7, y + 36); mLine(x + 10, y + 29, x + 13, y + 36); mLine(x + 10, y + 21, x + 4, y + 14);
    ctx.beginPath(); ctx.arc(x + 4, y + 8, 4, Math.PI, 0); ctx.stroke(); mLine(x - 1, y + 8, x + 9, y + 8);
    mCirc(x + 46, y + 16, 2.5); mLine(x + 46, y + 19, x + 46, y + 29); mLine(x + 46, y + 29, x + 43, y + 36); mLine(x + 46, y + 29, x + 50, y + 36); mLine(x + 46, y + 21, x + 52, y + 19);
    R(x + 52, y + 15, 2, 3, '#bff0ff'); R(x + 24, y + 22, 8, 6, '#4CC9F0'); R(x + 25, y + 23, 6, 4, '#0a141c');
  },
  clock(x, y) { // a water clock, three pots one over another, and the drops falling between them; a mark at the very bottom of its scale
    mRect(x + 8, y + 4, 12, 6); mRect(x + 20, y + 16, 12, 6); mRect(x + 32, y + 28, 12, 6);
    for (const [dx, dy] of [[x + 21, y + 11], [x + 33, y + 23]]) { R(dx, dy, 1, 2, '#bff0ff'); R(dx, dy + 3, 1, 1, '#bff0ff'); }
    mLine(x + 50, y + 4, x + 50, y + 34); for (let i = 0; i < 4; i++) mLine(x + 50, y + 6 + i * 8, x + 53, y + 6 + i * 8);
    R(x + 47, y + 33, 7, 2, '#bff0ff');
  },
  quarrel(x, y) { // two people with a small light between them; rain over one of them
    for (const [cx, d] of [[x + 12, 1], [x + 44, -1]]) { mCirc(cx, y + 16, 2.5); mLine(cx, y + 19, cx, y + 29); mLine(cx, y + 29, cx - 3, y + 36); mLine(cx, y + 29, cx + 3, y + 36); mLine(cx, y + 22, cx + d * 7, y + 18); }
    for (let i = 0; i < 4; i++) mLine(x + 4 + i * 5, y + 2, x + 3 + i * 5, y + 8);
    R(x + 27, y + 20, 3, 3, '#bff0ff'); mLine(x + 28, y + 16, x + 28, y + 13);
  }
};
function mLine(a, b, c, d) { ctx.beginPath(); ctx.moveTo(Math.round(a) + 0.5, Math.round(b) + 0.5); ctx.lineTo(Math.round(c) + 0.5, Math.round(d) + 0.5); ctx.stroke(); }
function mRect(x, y, w, h) { ctx.strokeRect(Math.round(x) + 0.5, Math.round(y) + 0.5, w, h); }
function mCirc(x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); }
function drawHiddenLayer(L, camX) {
  const p = G.player; if (!p || !G.run) return;
  for (const m of L.murals) if (m.safe) { // 凝时之夜 stopped time: the murals that light up are where the spears will not fall
    const x = Math.round(m.x - camX), pulse = 0.75 + 0.25 * Math.sin(G.frame * 0.15);
    ctx.globalAlpha = 0.2 * pulse; R(x, m.y + 36, 56, GY * T - m.y - 36, '#4CC9F0');
    ctx.globalAlpha = 0.95; ctx.strokeStyle = '#bff0ff'; ctx.lineWidth = 1; MURALS[m.kind](x, m.y);
  }
  ctx.globalAlpha = 1;
  if (!G.run.seeHidden) return;
  ctx.strokeStyle = '#4CC9F0'; ctx.lineWidth = 1;
  const S = L.secret;
  if (S && S.x + S.w > camX && S.x < camX + VW) { // the room's back wall, and a sunrise drawn on it
    ctx.globalAlpha = clamp(1.3 - Math.hypot(S.x + S.w / 2 - p.cx, S.y + S.h / 2 - p.cy) / 160, 0.1, 0.9);
    R(S.x - camX, S.y, S.w, S.h, '#0a141c');
    MURALS.sunrise(S.x - camX + 36, S.y + 32);
    ctx.globalAlpha = 1;
  }
  for (const m of L.murals) {
    const x = Math.round(m.x - camX); if (x < -70 || x > VW + 10 || m.safe) continue;
    const a = clamp(1.45 - Math.hypot(m.x + 28 - p.cx, m.y + 18 - p.cy) / 110, 0, 0.8); if (a < 0.03) continue;
    ctx.globalAlpha = a; MURALS[m.kind](x, m.y);
  }
  ctx.globalAlpha = 1;
}
// a shrine in a 青焰密室: a small stone stand with a blessing burning blue over it, until it is taken
function drawShrines(L, camX) {
  for (const s of L.shrines) {
    const x = Math.round(s.x - camX), y = s.y; if (x < -20 || x > VW + 20) continue;
    R(x - 5, y - 8, 10, 8, '#1d2e3b'); R(x - 6, y - 9, 12, 2, '#3f7f9a'); R(x - 4, y - 2, 8, 2, '#13202c');
    if (s.used) continue;
    if (s.locked) { // 守密影 sits on it: the blessing is a cold, smothered spark under a curl of shadow
      const k = 0.5 + 0.5 * Math.sin(G.frame * 0.05 + s.x);
      R(x - 1, y - 13, 2, 3, '#1f4a5c'); ctx.globalAlpha = 0.35 + 0.3 * k; R(x - 1, y - 12, 2, 1, ROUTE_FX.keep.color); ctx.globalAlpha = 1;
      R(x - 4, y - 16, 8, 2, '#0c0913'); R(x - 3, y - 18, 3, 2, '#0c0913'); R(x + 1, y - 19 + Math.round(k), 2, 2, '#0c0913');
      continue;
    }
    const f = Math.sin(G.frame * 0.08) * 2, c = ROUTE_FX.keep.color;
    R(x - 2, y - 19 + f, 4, 6, c); R(x - 1, y - 21 + f, 2, 2, '#e0f8ff'); R(x - 1, y - 17 + f, 2, 3, '#e0f8ff');
    if (G.frame % 8 === 0) Particles.list.push({ x: s.x + rnd(-3, 3), y: y - 16, vx: rnd(-0.2, 0.2), vy: -0.5, life: 20, max: 20, color: c, grav: 0, size: 1 });
  }
}
// the dark water of the forest ponds, wherever there is no ground
function drawWater(L, B, camX) {
  if (!B.water) return;
  const x0 = Math.max(0, Math.floor(camX / T)), x1 = Math.min(L.w - 1, x0 + Math.ceil(VW / T) + 1), top = GY * T + 4;
  for (let tx = x0; tx <= x1; tx++) {
    if (L.solid(tx, ROWS - 1)) continue;
    const px = Math.round(tx * T - camX);
    R(px, top, T, VH - top, B.water);
    for (let i = 0; i < T; i += 4) R(px + i, top + Math.round(Math.sin((tx * T + i) * 0.15 + G.frame * 0.06) * 1.2), 3, 1, B.waterHi);
  }
}
function drawRoof(B, px, py, tx) {
  const roof = B.roof || '#7a3a34', hi = B.roofHi || '#a5524a';
  R(px, py, T, T, roof); R(px, py, T, 2, hi);
  for (let r = 0; r < 4; r++) { R(px, py + 3 + r * 4, T, 1, 'rgba(0,0,0,.28)'); R(px + ((r + tx) % 2 ? 3 : 10), py + 4 + r * 4, 1, 3, 'rgba(0,0,0,.22)'); }
}
// frozen wax: blocks, springs and roofs that the wick's sparks can melt
function drawFrozen(L, B, tx, ty, px, py, v) {
  const heat = (G.heat.get(ty * L.stride + tx) || 0) / FROZEN[v].heat, sh = heat > 0.5 ? Math.round(rnd(-1, 1) * heat) : 0;
  px += sh;
  if (v === 12) { drawRoof(B, px, py, tx); R(px, py, T, 4, '#e3e9eb'); R(px, py + 4, T, 2, 'rgba(227,233,235,.55)'); R(px + 3, py + 6, 1, 2, '#e3e9eb'); R(px + 11, py + 6, 1, 3, '#e3e9eb'); }
  else {
    if (v === 11) { R(px + 2, py + 12, 12, 3, '#3a3644'); for (let k = 0; k < 3; k++) R(px + 3, py + 6 + k * 2, 9, 1, '#8a8494'); }
    ctx.globalAlpha = v === 11 ? 0.75 : 1;
    R(px, py, T, T, '#bfd2d9'); R(px + 1, py + 1, T - 2, T - 2, '#d9e7ec'); R(px + 2, py + 2, 4, 1, '#f4fafb'); R(px + 2, py + 2, 1, 5, '#f4fafb');
    R(px + 9, py + 5, 1, 6, '#a7bec7'); R(px + 10, py + 9, 3, 1, '#a7bec7');
    ctx.globalAlpha = 1;
    if (!L.solid(tx, ty + 1) || L.get(tx, ty + 1) !== v) { R(px + 3, py + T, 1, 2, '#d9e7ec'); R(px + 11, py + T, 1, 1, '#d9e7ec'); }
  }
  if (heat > 0) { ctx.globalAlpha = heat * 0.45; R(px, py, T, T, '#ffb347'); ctx.globalAlpha = 1; }
}

// 无星之夜's lamp stands: a ledge of light while lit, in a companion's own warm gold (or the wick's colour, if the wick lit it);
// put out, only a dotted outline of where the light was, and a cold bowl
function drawNightLamp(pl, x, y) {
  const l = pl.lamp, w = pl.w, cx = x + w / 2;
  if (!l.lit) {
    ctx.globalAlpha = 0.55; for (let i = 0; i < w; i += 4) R(x + i, y, 2, 1, '#4a4058'); ctx.globalAlpha = 1;
    R(cx - 5, y - 4, 10, 3, '#3a3448'); R(cx - 3, y - 1, 6, 1, '#2a2436');
    if (G.lampsAwake && l.cool <= 0 && G.frame % 40 < 22) R(cx - 1, y - 6, 2, 2, '#8e84b8'); // a cold wick, waiting for fire
    return;
  }
  const col = l.owner ? ROUTE_FX.share.color : flameNow(), shiver = l.hand > 0.55 && G.frame % 4 < 2, f = Math.round(Math.sin(G.frame * 0.3 + pl.x));
  ctx.globalAlpha = shiver ? 0.45 : 0.92;
  R(x, y, w, 4, mixHex(col, '#7a1d10', 0.25)); R(x + 1, y, w - 2, 1, '#fffbe8'); R(x + 3, y + 4, w - 6, 2, mixHex(col, '#2a1f3d', 0.5));
  ctx.globalAlpha = 1;
  R(cx - 5, y - 4, 10, 3, '#5a4a32');
  if (shiver) return;
  R(cx - 3, y - 13 - f, 6, 9 + f, mixHex(col, '#7a1d10', 0.3)); R(cx - 2, y - 11 - f, 4, 7 + f, col); R(cx - 1, y - 7, 2, 3, '#fffbe8');
  if (l.owner === 'lamplighter') R(cx - 3, y - 16 - f, 6, 2, '#2f2937'); // a little of who is in the flame: 赫尔's hat,
  else if (l.owner === 'rain_weaver') R(cx + 4, y - 9 + ((G.frame >> 4) % 3), 1, 2, '#bfe9ff'); // 缪拉's tear,
  else if (l.owner === 'mirror_smith') { R(cx - 2, y - 10 - f, 1, 1, '#ffffff'); R(cx + 1, y - 10 - f, 1, 1, '#ffffff'); } // 维恩's spectacles
}
// the dark that 无星之夜 pours over the floor, in from both walls
function drawFlood(camX) {
  const f = G.flood; if (!f) return;
  const W = G.level.w * T, top = GY * T - FLOOD.h * f.k;
  for (const [x0, x1] of [[0, f.reach], [W - f.reach, W]]) {
    const sx = Math.round(x0 - camX), sw = Math.round(x1 - x0); if (sw <= 0) continue;
    ctx.globalAlpha = 0.94; R(sx, Math.round(top), sw, Math.ceil(GY * T - top) + 2, '#07050d'); ctx.globalAlpha = 1;
    for (let i = 0; i < sw; i += 3) R(sx + i, Math.round(top + Math.sin((x0 + i) * 0.15 + G.frame * 0.12) * 1.3), 3, 1, '#2c2442');
    for (let i = 0; i < sw; i += 23) if ((G.frame + i) % 50 < 25) R(sx + i + 5, Math.round(top + 6 + (i % 7)), 1, 1, '#8e84b8');
  }
}
// 分火: what the companions leave on the way (combat.js updateHeals). 赫尔's street-corner lamp, 缪拉's warm dew in a
// leaf, 维恩's warm mirror. A 扑灯影 gnawing at one dims it (h.dim); used, it stays dark; snuffed, the mirror cracks.
function drawHeals(L, camX) {
  for (const h of L.heals) {
    const x = Math.round(h.x - camX), y = h.y; if (x < -20 || x > VW + 20) continue;
    const on = !h.used, k = on ? 1 - 0.8 * (h.dim || 0) : 0, t = G.frame + h.t;
    if (h.kind === 'lamp') {
      R(x - 1, y - 13, 2, 13, '#3a3036'); R(x - 3, y - 2, 6, 2, '#3a3036'); R(x - 2, y - 3, 4, 1, '#4a4046');
      R(x - 5, y - 21, 10, 1, '#2b2833'); R(x - 1, y - 23, 2, 2, '#2b2833'); R(x - 4, y - 20, 8, 7, '#2b2833'); R(x - 3, y - 13, 6, 1, '#2b2833');
      R(x - 3, y - 19, 6, 5, on ? mixHex('#4a3e34', '#ffd166', k) : '#2a2540');
      if (on && k > 0.4) R(x - 1, y - 18 + ((t >> 3) % 2), 2, 3, '#fff2b0');
      R(x + 3, y - 12, 2, 3, '#b5462e'); // a scrap of red ribbon, 赫尔's
    } else if (h.kind === 'dew') {
      R(x, y - 7, 1, 7, '#2f6a40'); R(x - 2, y - 3, 2, 1, '#2f6a40');
      R(x - 6, y - 9, 12, 2, '#3d8a55'); R(x - 7, y - 11, 2, 2, '#3d8a55'); R(x + 5, y - 11, 2, 2, '#3d8a55'); R(x - 5, y - 9, 10, 1, '#5fae72');
      if (on) {
        const b = Math.round(Math.sin(t / 14)), c = mixHex('#4a5a66', '#bfe9ff', k);
        R(x - 3, y - 15 + b, 6, 5, c); R(x - 2, y - 17 + b, 4, 2, c); R(x - 1, y - 18 + b, 2, 1, c);
        R(x - 1, y - 13 + b, 2, 2, mixHex('#5a5a50', '#ffe9a8', k)); R(x - 2, y - 15 + b, 1, 2, '#ffffff');
      } else R(x - 2, y - 10, 4, 1, '#4a5a66'); // only a wet mark left in the leaf
    } else {
      R(x - 4, y - 3, 2, 3, '#6a4e2a'); R(x + 2, y - 3, 2, 3, '#6a4e2a');
      R(x - 5, y - 19, 10, 16, '#8a6a3a'); R(x - 3, y - 21, 6, 2, '#8a6a3a'); R(x - 1, y - 22, 2, 1, '#b08a4a');
      R(x - 4, y - 18, 8, 14, on ? mixHex('#4a545e', '#e8f7ff', k) : '#3e4650');
      R(x - 4, y - 10, 8, 6, on ? mixHex('#4a545e', '#ffd9a0', k) : '#3e4650'); // the fire it holds, warm in the lower half
      const g = (t >> 2) % 28;
      if (on && k > 0.4 && g < 13) R(x - 3 + (g >> 2), y - 17 + g, 2, 1, '#ffffff');
      if (h.snuffed) { R(x - 1, y - 17, 1, 4, '#22282e'); R(x, y - 13, 1, 3, '#22282e'); R(x + 1, y - 10, 1, 3, '#22282e'); R(x - 3, y - 12, 2, 1, '#22282e'); }
    }
    if (on && h.dim > 0 && t % 6 < 3) R(x - 4, y - 20, 8, 1, '#2a2140'); // the shade's shadow flickers over it
  }
}
function drawGadgets(L, camX) {
  for (const pl of G.platforms) {
    const x = Math.round(pl.x - camX), y = Math.round(pl.y); if (x < -60 || x > VW + 10) continue;
    if (pl.plate) { drawPlate(pl, x, y); continue; }
    if (pl.lamp) { drawNightLamp(pl, x, y); continue; }
    R(x, y, pl.w, 6, '#6a5440'); R(x, y, pl.w, 1, '#a58a70'); R(x + 2, y + 6, pl.w - 4, 2, '#3a2e24');
    R(x + pl.w / 2 - 2, y + 8, 4, 4, '#ffb347');
    if (L.vertical) { R(x + 4, y - 200, 1, 200, '#2c2738'); R(x + pl.w - 5, y - 200, 1, 200, '#2c2738'); } // a lift hangs on two chains
  }
  for (const b of G.bells) drawBell(b, camX);
  for (const b of L.banners) drawBanner(b, camX);
  if (L.summit) drawSummit(L, camX);
  for (const m of G.maces) {
    const bx = m.px + Math.sin(m.ang) * m.len, by = m.py + Math.cos(m.ang) * m.len;
    for (let k = 1; k < 6; k++) R(m.px + Math.sin(m.ang) * m.len * k / 6 - camX - 1, m.py + Math.cos(m.ang) * m.len * k / 6 - 1, 2, 2, '#6a6070');
    const x = Math.round(bx - camX), y = Math.round(by);
    R(x - 6, y - 6, 12, 12, '#1c1430'); R(x - 4, y - 4, 4, 3, '#3b2a5e');
    R(x - 1, y - 9, 2, 3, '#d8d0e8'); R(x - 1, y + 6, 2, 3, '#d8d0e8'); R(x - 9, y - 1, 3, 2, '#d8d0e8'); R(x + 6, y - 1, 3, 2, '#d8d0e8');
  }
  for (const l of L.lamps) drawStreetLamp(l, camX);
  drawHeals(L, camX);
  for (const q of G.lanterns) { // 雨幕织者's wind lanterns, hanging on long chains
    const x = Math.round(q.x - camX), sw = Math.round(Math.sin(G.frame * 0.09) * 3 * q.swing); if (x < -20 || x > VW + 20) continue;
    R(x + 4, 0, 1, q.y - 2, '#3a3644'); R(x + 1 + sw, q.y - 2, 8, 2, '#2b2833');
    R(x + sw, q.y, 10, 14, '#2b2833'); R(x + 1 + sw, q.y + 2, 8, 10, q.lit ? flameNow() : '#22303a'); R(x + 2 + sw, q.y + 12, 6, 2, '#2b2833');
    if (q.lit) R(x + 4 + sw, q.y + 4 - ((G.frame >> 3) % 2), 2, 5, '#f4fbff');
  }
  for (const q of G.posts) { // 赫尔's lamps: stand on the crossbar
    const x = Math.round(q.x - camX); if (x < -30 || x > VW + 30) continue;
    if (q.kind === 'ancient') { drawAncientLamp(q, x); continue; }
    R(x, q.top, 4, GY * T - q.top, '#2b2833'); R(x - 2, GY * T - 3, 8, 3, '#2b2833');
    R(x - 6, q.top, 16, 3, '#3a3644'); R(x - 6, q.top, 16, 1, '#5a5468');
    const sway = q.lit ? 0 : Math.round(Math.sin(G.frame * 0.15) * 2 * q.tilt), lx = x + 8 + sway, ly = q.top + 4;
    R(lx, ly - 1, 1, 2, '#2b2833'); R(lx - 3, ly + 1, 7, 9, '#2b2833'); R(lx - 2, ly + 2, 5, 7, q.lit ? '#ffd75e' : '#3a3346');
    if (q.lit) R(lx - 1, ly + 3, 2, 4, '#fff2b0');
  }
  drawCandle(L, camX); drawExit(L, camX); drawAsh(L, camX);
}
const B4 = { bronze: '#7a5a30', bronzeHi: '#c99a52' }; // the bronze of the tower's bells
// 维恩's slab of mirror light: thin and bright, flickering out at the end
function drawPlate(pl, x, y) {
  const k = pl.life / pl.max; if (k < 0.25 && (G.frame >> 2) % 2) return;
  ctx.globalAlpha = 0.5 + 0.4 * Math.min(1, k * 2);
  R(x, y, pl.w, 3, '#bfe9ff'); R(x, y, pl.w, 1, '#ffffff'); R(x + 4, y + 3, pl.w - 8, 1, '#6aa8c8');
  for (let i = 0; i < 3; i++) R(x + 6 + ((G.frame + i * 13) % (pl.w - 12)), y + 1, 2, 1, '#ffffff');
  ctx.globalAlpha = 1;
}
// a bronze bell standing on a step; land on its crown and it swings and rings
function drawBell(b, camX) {
  const x = Math.round(b.x - camX), y = b.top; if (x < -30 || x > VW + 30) return;
  const sw = b.ring > 0 ? Math.round(Math.sin(b.ring * 0.45) * 2 * b.ring / 60) : 0, cx = x + b.w / 2 + sw;
  R(cx - 3, y - 3, 6, 3, '#4a3a22'); R(cx - 2, y - 2, 4, 1, '#2a2016'); // the crown
  R(cx - 6, y, 12, 4, B4.bronze); R(cx - 7, y + 4, 14, 8, B4.bronze); R(cx - 9, y + 12, 18, 6, B4.bronze); R(cx - 10, y + 18, 20, 3, '#5a4224');
  R(cx - 5, y + 1, 2, 14, B4.bronzeHi); R(cx - 8, y + 13, 16, 1, '#a07a40'); R(cx + 4, y + 4, 2, 12, '#5a4224');
  R(cx - 1, y + 21, 2, 1, '#2a2016');
  if (b.ring > 40) { ctx.globalAlpha = (b.ring - 40) / 20; ctx.strokeStyle = '#ffe9b0'; ctx.lineWidth = 1; for (const r of [14, 20]) { ctx.beginPath(); ctx.arc(cx, y + 10, r + (60 - b.ring), -2.6, -0.5); ctx.stroke(); } ctx.globalAlpha = 1; }
}
// a torn banner on a pole: it hangs still, then streams out in the gusts, so the wind can be seen coming
function drawBanner(b, camX) {
  const x = Math.round(b.x - camX), y = b.y; if (x < -40 || x > VW + 40) return;
  R(x, y - 44, 2, 44, '#3a3044'); R(x - 1, y - 46, 4, 2, '#5a4f68');
  const w = G.wind, k = w ? w.k : 0, dir = w ? w.dir : 1;
  for (let i = 0; i < 6; i++) {
    const len = 4 + Math.round(k * 14), droop = Math.round((1 - k) * i * 1.6), flap = Math.round(Math.sin(G.frame * 0.3 + i) * k * 2);
    const bx = dir > 0 ? x + 2 + Math.round(i * (1 - k) * 0.3) : x - len + Math.round(-i * (1 - k) * 0.3);
    R(bx, y - 42 + i * 3 + droop + flap, len - (i === 5 ? 3 : 0), 3, i % 2 ? '#6a2a2a' : '#7e3430');
  }
}
// the top of the tower: the great bell that has not rung for a thousand years, the 更漏 stopped at 第零刻, and 阿诺 in wax
function drawSummit(L, camX) {
  const S = L.summit, bx = Math.round(19.5 * T - camX);
  R(Math.round(4 * T - camX), 2 * T, 32 * T, 6, '#3a2c22'); R(Math.round(4 * T - camX), 2 * T, 32 * T, 1, '#5a4434'); // the beam
  R(bx - 2, 2 * T + 6, 4, 6, '#2a2016');
  const swing = S.bellT > 0 ? Math.sin(S.bellT * 0.11) * 0.09 * Math.max(0, 1 - S.bellT / 320) : 0; // 第零次黎明: it rings
  ctx.save(); ctx.translate(bx, 2 * T + 10); ctx.rotate(swing); ctx.translate(-bx, -(2 * T + 10));
  ctx.fillStyle = B4.bronze; ctx.beginPath(); // the great bell
  ctx.moveTo(bx - 10, 2 * T + 12); ctx.lineTo(bx + 10, 2 * T + 12); ctx.quadraticCurveTo(bx + 16, 2 * T + 30, bx + 26, 2 * T + 58); ctx.lineTo(bx - 26, 2 * T + 58); ctx.quadraticCurveTo(bx - 16, 2 * T + 30, bx - 10, 2 * T + 12); ctx.fill();
  R(bx - 27, 2 * T + 56, 54, 4, '#5a4224'); R(bx - 6, 2 * T + 16, 3, 34, B4.bronzeHi); R(bx - 20, 2 * T + 46, 40, 1, '#a07a40');
  R(bx - 3 + Math.round(swing * -40), 2 * T + 60, 6, 6, '#3a2c1c'); // the clapper, still until the bell rings
  ctx.restore();
  drawClock(S.clock, camX);
  drawArno(S.arno, camX);
}
// 更漏: three bronze pots one above another, and the water stopped between them. The float in the last one points at 第零刻.
function drawClock(c, camX) {
  const x = Math.round(c.x - camX), y = c.y; if (x < -40 || x > VW + 40) return;
  R(x - 2, y - 72, 3, 72, '#3a2c22'); R(x + 30, y - 72, 3, 72, '#3a2c22'); R(x - 4, y - 74, 39, 3, '#4a3828');
  const pot = (px, py, w) => { R(px, py, w, 8, B4.bronze); R(px + 1, py + 8, w - 2, 2, '#5a4224'); R(px, py, w, 1, B4.bronzeHi); R(px + w - 3, py + 2, 3, 2, '#5a4224'); };
  pot(x + 2, y - 66, 14); pot(x + 9, y - 46, 14); pot(x + 14, y - 26, 16);
  if (!c.running) { // the drops, frozen where they fell: they do not move, they catch the light now and then
    for (const [dx, dy] of [[x + 17, y - 59], [x + 24, y - 39]]) { R(dx, dy, 1, 2, '#bfe9ff'); R(dx, dy + 6, 1, 1, (G.frame % 120) < 6 ? '#ffffff' : '#8ab8d0'); }
  } else for (const [dx, dy] of [[x + 17, y - 59], [x + 24, y - 39]]) { // time moves again: drop after drop
    const k = ((c.t || 0) % 40) / 40; R(dx, dy + Math.round(k * 12), 1, 2, '#bfe9ff');
  }
  const rise = c.running ? Math.min(5, Math.floor((c.t || 0) / 90)) : 0; // the float leaves 第零刻 behind, mark by mark
  R(x + 21, y - 30 - rise, 1, 8, '#c9b28a'); R(x + 19, y - 31 - rise, 5, 1, '#c9b28a'); // the float's rod
  for (let i = 0; i < 5; i++) R(x + 31, y - 30 + i * 5, 2, 1, i === 4 ? '#ffd75e' : '#6a5a48'); // the marks; the last one is 第零刻
  R(x + 12, y - 4, 22, 4, '#3a2c22');
}
const ARNO_SHELL = 0.55;
// 无瑕镜灵's old lamps: a squat stone lantern to stand on. Lit, it burns with the wick's flame, which shrinks as the time runs out.
function drawAncientLamp(q, x) {
  const lx = x - 6, base = q.top + 12, w = G.enemies.find(e => e.type === 'wynn' && e.form === 'flawless' && !e.dead);
  R(lx + 2, base - 3, 12, 3, '#2d3846'); R(lx + 4, q.top + 3, 8, base - q.top - 6, '#3b4858'); R(lx, q.top, 16, 3, '#4b5b70'); R(lx, q.top, 16, 1, '#7390aa');
  R(lx + 5, q.top + 4, 6, 4, q.lit ? flameNow() : '#1c2430'); R(lx + 7, q.top + 4, 2, 4, q.lit ? '#fff2b0' : '#141a24');
  if (!q.lit) return;
  const k = w && w.lampT ? clamp(w.lampT / WYNN_FORMS.flawless.lampTime, 0.15, 1) : 1, h = Math.max(1, Math.round(6 * k)), f = Math.round(Math.sin(G.frame * 0.5 + q.id));
  const F = flamePalette(flameNow()); R(lx + 6, q.top - h - f, 4, h + f, F[0]); R(lx + 7, q.top - h + 1 - f, 2, h - 1 + f, F[1]);
}
// the mirror floor of 维恩's lake, over its reflection: where it is cracking, and where it has given way into the water
function drawMirrorCracks(L, B, camX) {
  for (const c of G.crumbles) {
    if (c.kind !== 'mirror' || c.t < 0) continue;
    const px = Math.round(c.tx * T - camX), py = c.ty * T; if (px < -T || px > VW) continue;
    if (c.gone) {
      R(px, py, T, 12, B.water); for (let i = 0; i < 3; i++) R(px + 2 + i * 5, py + 4 + Math.round(Math.sin(G.frame * 0.1 + i + c.tx)), 3, 1, B.waterHi);
      if (hash(c.tx, 7) < 0.6) R(px + 4 + ((hash(c.tx, 3) * 6) | 0), py + 2, 4, 2, B.iceHi); // a floating bit of the mirror
      continue;
    }
    const k = clamp(c.t / CRUMBLE.mirror.holds, 0, 1), n = 1 + Math.floor(k * 4);
    ctx.strokeStyle = '#2d3846'; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i < n; i++) { const a = hash(c.tx, i) * 12 + 2; ctx.moveTo(px + a + 0.5, py + 0.5); ctx.lineTo(px + a + (hash(i, c.tx) - 0.5) * 10 + 0.5, py + 3 + k * 8 + 0.5); }
    ctx.stroke(); R(px, py, T, 1, k > 0.6 && (G.frame >> 2) % 2 ? '#ffffff' : B.iceHi);
  }
}
// 主烛台: the great candlestick at the end of every floor
function drawCandle(L, camX) {
  const c = L.candle; if (!c || c.hidden) return;
  const x = Math.round(c.x - camX), y = c.y; if (x < -40 || x > VW + 40) return;
  R(x - 2, y - 4, 24, 4, '#6a5530'); R(x + 1, y - 6, 18, 2, '#8a6d3a');
  R(x + 8, y - 30, 4, 24, '#7a6234'); R(x + 9, y - 30, 1, 24, '#b08d4a');
  R(x + 2, y - 33, 16, 3, '#8a6d3a'); R(x + 2, y - 33, 16, 1, '#c9a45a');
  R(x + 5, y - 49, 10, 16, '#efe2c4'); R(x + 13, y - 49, 2, 16, '#d2c3a2'); R(x + 5, y - 49, 10, 1, '#fff8e6'); R(x + 6, y - 46, 1, 5, '#d2c3a2');
  R(x + 9, y - 52, 1, 3, '#2a1f3d');
  if (G.wave) {
    const F = flamePalette(flameNow()), f = Math.round(Math.sin(G.frame * 0.4));
    R(x + 7, y - 62 - f, 6, 11 + f, F[0]); R(x + 8, y - 60 - f, 4, 9 + f, F[1]); R(x + 8, y - 55, 4, 3, F[2]);
  } else if (G.candleReady && G.frame % 14 === 0) Particles.list.push({ x: c.x + 9 + rnd(-3, 3), y: y - 52, vx: 0, vy: -rnd(0.3, 0.7), life: 30, max: 30, color: '#ffd75e', grav: 0, size: 1 });
}
function drawExit(L, camX) {
  const e = L.exit; if (!e) return;
  const x = Math.round(e.x - camX), y = e.y; if (x < -60 || x > VW + 60) return;
  ctx.globalAlpha = 0.4 + 0.12 * Math.sin(G.frame * 0.05); R(x + 2, y + 8, e.w - 4, e.h - 8, '#2a2540'); ctx.globalAlpha = 1;
  R(x - 6, y + 6, 8, e.h - 6, '#4a4552'); R(x + e.w - 2, y + 6, 8, e.h - 6, '#4a4552'); R(x - 6, y + 6, 1, e.h - 6, '#6a6474');
  R(x - 8, y, e.w + 16, 8, '#5a5560'); R(x - 8, y, e.w + 16, 1, '#7a7480');
  if (G.frame % 10 === 0) Particles.list.push({ x: e.x + rnd(4, e.w - 4), y: y + e.h - 2, vx: rnd(-0.1, 0.1), vy: -rnd(0.3, 0.7), life: 50, max: 50, color: '#f3e6c8', grav: 0, size: 1 });
}
// the ash heap on the altar: one layer for every run that ended here, tinted with that run's fire.
// On a run that can find the 半寸焦木 its top two layers are the fires of two different endings, and a glow breathes on top.
const ashLayers = (M, hint) => Math.max(Math.min(M.run_count, 10), hint ? 2 : 0);
const ashBreath = () => 0.5 + 0.5 * Math.sin(G.frame * 0.045);
function ashTop(L) { const a = L.altar; return { x: a.x + a.w / 2, y: Math.round(a.y - 2 - (ashLayers(Meta.data, true) - 1) * 1.6) - 1 }; }
function drawAsh(L, camX) {
  const a = L.altar; if (!a) return;
  const cx = Math.round(a.x + a.w / 2 - camX), base = a.y, M = Meta.data, hint = woodHintActive(M, G.run);
  const n = ashLayers(M, hint), cols = M.ash_colors, top2 = hint ? seenNormalEndings(M).slice(-2).map(k => ROUTE_FX[ENDING_FIRE[k]].color) : null;
  R(cx - 22, base - 1, 44, 1, '#6e6a72');
  for (let i = 0; i < n; i++) {
    const w = Math.round(40 - i * 3.2), yy = Math.round(base - 2 - i * 1.6), ending = top2 && i >= n - 2, col = ending ? top2[i - n + 2] : cols[cols.length - n + i] || '#8e8894';
    R(cx - w / 2, yy, w, 2, mixHex(col, '#6e6a72', ending ? 0.35 : 0.6));
    if (i === n - 1) for (let k = 0; k < 3; k++) R(cx - w / 2 + 3 + k * Math.round(w / 3), yy, 2, 1, mixHex(col, '#ffffff', 0.25));
  }
  if (hint) { const t = ashTop(L); ctx.globalAlpha = 0.2 + 0.8 * ashBreath(); R(cx - 1, t.y, 2, 1, '#ffd27a'); R(cx, t.y - 1, 1, 1, '#fff2c0'); ctx.globalAlpha = 1; }
}

// 影潮: thick at the back and thin at its edge, so the road shows through it, and any light burns it thinner still. It is drawn
// after the dark, or it could not be told from the night. While it is out of the view, a cold glow at that edge of the
// screen says how close it is.
const tideC = document.createElement('canvas'); tideC.width = VW; tideC.height = VH;
const tctx = tideC.getContext('2d');
function drawTide(camX, lights) {
  const t = G.tide, p = G.player; if (!t || !p) return;
  const cy = Math.round(G.camY), f = G.frame, gap = tideGap(t, p), hot = Math.min(1, t.burnt / 30);
  const edge = t.up ? t.y - cy : t.x - camX, out = t.up ? edge - VH : -edge; // out: how far its edge is out of the view
  if (out > 12) {
    const k = clamp(1 - out / 260, 0, 1); if (!k) return;
    const w = 8 + 26 * k, a = k * (0.42 + 0.14 * Math.sin(f * 0.12)), g = t.up ? ctx.createLinearGradient(0, VH, 0, VH - w) : ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, `rgba(140,104,224,${a.toFixed(3)})`); g.addColorStop(1, 'rgba(140,104,224,0)');
    ctx.fillStyle = g; if (t.up) ctx.fillRect(0, VH - w, VW, w); else ctx.fillRect(0, 0, w, VH);
    return;
  }
  const c = tctx, wob = i => Math.round(Math.sin(i * 0.07 + f * 0.07) * 6 + Math.sin(i * 0.19 - f * 0.05) * 3);
  // its fingers, reaching for the wick once it is close
  const reach = i => { const k = clamp(1 - gap / 130, 0, 1) * (t.ebb || t.rest > 0 ? 0 : 1); return k && Math.abs((i + f * 0.2) % 46 - 23) < 5 ? Math.round(k * (10 + 8 * Math.sin(f * 0.11 + i))) : 0; };
  const row = (i, from, to, n) => { if (t.up) c.fillRect(i, VH - to, n, to - from); else c.fillRect(from, i, to - from, n); }; // 0 is the side it comes from
  const deep = t.up ? VH - edge : edge, len = t.up ? VW : VH;
  c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, VW, VH);
  const at = d => (t.up ? VH - d : d), g = t.up ? c.createLinearGradient(0, at(deep - 140), 0, at(deep + 10)) : c.createLinearGradient(deep - 140, 0, deep + 10, 0);
  g.addColorStop(0, 'rgba(9,5,20,0.88)'); g.addColorStop(0.55, 'rgba(15,9,32,0.74)'); g.addColorStop(1, 'rgba(44,27,82,0.5)');
  c.fillStyle = g;
  for (let i = 0; i < len; i += 3) { const d = deep + wob(i) + reach(i); if (d > 0) row(i, 0, d, 3); }
  cutLights(c, lights.map(l => ({ ...l, a: l.a * 0.62 })), 0.9);
  for (let i = 0; i < len; i += 3) { // the crest: always sharp, whatever light falls on it; glowing hot after a bite
    const d = deep + wob(i) + reach(i); if (d <= 0) continue;
    c.fillStyle = mixHex(hash(i, f >> 3) < 0.2 ? '#cbb6ff' : '#7c5cc4', '#ff9a5a', hot); row(i, d - 2, d, 3);
    c.fillStyle = 'rgba(124,92,196,0.28)'; row(i, d - 7, d - 2, 3);
  }
  for (let i = 0; i < 6; i++) { // eyes in it, watching the wick; screwed up shut while it burns
    if ((f + i * 53) % 190 < 8) continue;
    const u = Math.round((i + 0.5) * len / 6 + Math.sin(f * 0.02 + i * 2) * 10), d = Math.round(deep - 14 - hash(i, 5) * 52 + Math.sin(f * 0.03 + i) * 3);
    if (d < 4) continue;
    const x = t.up ? u : d, y = t.up ? VH - d : u, h = t.burnt > 12 ? 1 : 3;
    c.fillStyle = t.burnt > 12 ? '#ffb98a' : '#efe6ff'; c.fillRect(x, y, 3, h); c.fillRect(x + 7, y, 3, h);
    if (h > 1) { c.fillStyle = '#2a1846'; const lx = p.cx - camX > x ? 2 : 0; c.fillRect(x + lx, y + 1, 1, 1); c.fillRect(x + 7 + lx, y + 1, 1, 1); }
  }
  ctx.drawImage(tideC, 0, 0);
}

function updateFx() {
  for (const f of G.fx) f.life--; G.fx = G.fx.filter(f => f.life > 0);
  for (const t of G.texts) { t.life--; t.y -= 0.5; } G.texts = G.texts.filter(t => t.life > 0);
  for (const b of G.bumps) b.t--; G.bumps = G.bumps.filter(b => b.t > 0);
}
function drawFx(camX, glow = false) { // the marks of the weapons glow: they are drawn after the dark
  const F = flamePalette(flameNow());
  for (const f of G.fx) {
    if (!f.glow === glow) continue;
    const k = 1 - f.life / f.max; ctx.globalAlpha = 1 - k;
    if (f.kind === 'ring') { ctx.globalAlpha = Math.min(1, (1 - k) * 1.4); drawHoop(ctx, f.x - camX, f.y, f.r * (0.3 + 0.7 * swingEase(k)), k < 0.4 ? 3 : 2, f.color, k > 0.6 ? 2 : 0); }
    else if (f.kind === 'slash') {
      const t = f.max - f.life, p = f.on, u = Math.min(1, (t + 1) / f.act), x = p.cx - camX, y = f.gd > 0 ? p.y + p.h - 9 : p.y + 9; ctx.globalAlpha = 1;
      drawSlash(ctx, x, y, f.face, f.a0, f.a0 + (f.a1 - f.a0) * swingEase(u), f.r, f.th, t <= f.act ? 0 : (t - f.act) / (f.max - f.act), F, f.gd, p.onGround && f.gd > 0 ? p.y + p.h : 1e9);
    }
    else if (f.kind === 'star') { ctx.globalAlpha = 1; drawStar(ctx, f.x - camX, f.y, k, F, f.big, f.tilt); }
    else if (f.kind === 'cut') { // one clean line of light through it
      ctx.globalAlpha = 1; const n = f.len * Math.min(1, k * 5), c = Math.cos(f.a), s = Math.sin(f.a);
      for (let d = -n / 2; d < n / 2; d++) { const w = Math.max(1, Math.round((1 - Math.abs(d) / (f.len / 2)) * 4 * (1 - k))); R(f.x - camX + c * d - w / 2, f.y + s * d - w / 2, w, w, k < 0.4 ? '#ffffff' : F[2]); }
    }
    else if (f.kind === 'plate') { const w = 26; R(f.x - camX - w / 2, f.y, w, 3, '#7d9cb3'); R(f.x - camX - w / 2 + 1, f.y, w - 2, 1, '#ffffff'); R(f.x - camX - w / 2 + 3, f.y + 1, w - 6, 1, '#cfe8f5'); }
    else if (GIFT_FX[f.kind]) { ctx.globalAlpha = Math.min(1, (1 - k) * 2); GIFT_FX[f.kind](f, f.x - camX, f.y, k, F); } // what the cards leave in the air (gifts.js)
    else { // a spark jumping from one to the next
      let x = f.x1, y = f.y1; const n = 6; for (let i = 1; i <= n; i++) { const q = i / n, nx = f.x1 + (f.x2 - f.x1) * q + (i < n ? rnd(-5, 5) : 0), ny = f.y1 + (f.y2 - f.y1) * q + (i < n ? rnd(-5, 5) : 0); pixelLine(ctx, x - camX, y, nx - camX, ny, '#7fc4ff', 2); pixelLine(ctx, x - camX, y, nx - camX, ny, '#ffffff'); x = nx; y = ny; }
    }
  }
  ctx.globalAlpha = 1;
}
function drawTexts(camX) {
  ctx.font = FONT(10); ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = '#0d0b1a';
  const cy = Math.round(G.camY);
  for (const t of G.texts) { ctx.globalAlpha = Math.min(1, t.life / 15); ctx.strokeText(t.text, t.x - camX, t.y - cy); ctx.fillStyle = t.color; ctx.fillText(t.text, t.x - camX, t.y - cy); }
  ctx.globalAlpha = 1;
}

// ---- light ----
// how far the wick's own light reaches: further with more flame (隐影 show inside it, combat.js veilShow)
function wickLightR(p) {
  const R0 = G.run, ratio = clamp(R0.flame_hp / R0.flame_max, 0, 1);
  return (70 + 55 * ratio + R0.stats.light - (G.night ? 40 : 0) - (G.eclipse > 0 ? 50 : 0) + (p.boostT > 0 || p.rushT > 0 ? 24 : 0)) * G.lightGrow;
}
function collectLights(camX, p) {
  const L0 = G.level;
  const out = [], R0 = G.run, S = R0 ? R0.stats : null, cy = Math.round(G.camY);
  const add = (x, y, r, a = 1, c = a) => { y -= cy; if (r > 1 && x > -r && x < VW + r && y > -r && y < VH + r) out.push({ x, y, r, a, c }); }; // a: how much dark it takes away; c: how much colour it gives back
  const person = (x, y, r = 40, a = 0.6) => add(x, y, r, a, 1); // whoever still has some fire in them keeps their own colours, even in the dark
  if (p && !G.unlit) {
    const rad = wickLightR(p);
    const fin = (1 - (p.fade || 0)) * (1 - (p.out || 0)), big = (p.big || 0) * 220; // the endings: sparks, the new great candle, out
    add(p.cx - camX, p.y, (rad + (R0.route === 'devour' ? 12 : 0) + Math.sin(G.frame * 0.3) * 4 + big) * fin, 1); // 吞火: one hard ring of light, and dark all round
  } else if (!p && !G.run) add(VW * 0.5 + Math.sin(G.frame * 0.01) * 120, 150, 110, 0.9);
  if (G.npc && G.npc.flame) { add(G.npc.x - camX + 2, G.npc.y - 33, 36, 0.75); person(G.npc.x - camX, G.npc.y - 18, 50, 0.7); }
  const W = G.wood; // the warm spot in the old match's ash, brighter the longer the wick stays by it
  if (W && !W.revealed && G.npc && G.npc.state === 'gone') add(W.x - camX + 1, W.y - 3, 16 + 40 * W.glow + Math.sin(G.frame * 0.05) * 3, 0.4 + 0.45 * W.glow);
  if (L0.altar && G.run && woodHintActive(Meta.data, G.run)) { const t = ashTop(L0), b = ashBreath(); add(t.x - camX, t.y, 12 + 10 * b, 0.2 + 0.35 * b); } // the heap breathes
  for (const s of G.shots) add(s.x - camX, s.y, s.homing ? 20 : 40, 0.8);
  const lit = new Set(); for (const f of G.flames) { const k = Math.round(f.x / 10) + '|' + Math.round(f.y / 10); if (!lit.has(k)) { lit.add(k); add(f.x - camX + 5, f.y + 5, 26, 0.6); } } // (one light for fires that burn side by side)
  if (G.level.stand) add(G.level.stand.x - camX, G.level.stand.y - 24, 46, 0.75); // a weapon on its stand (armory.js)
  for (const o of G.thrown) if (o.kind !== 'cuts' && !(o.t < 0)) { const g = GIFT_LIGHT[o.kind]; if (g) add(o.x - camX, o.y - g[1], g[0], g[2] || 0.75); else add(o.x - camX, o.y, o.kind === 'sound' ? o.r + 16 : o.kind === 'hook' ? 22 : 40, 0.7); }
  for (const f of G.fx) if (f.light) { const k = f.life / f.max; add(f.x - camX, f.y, f.light * (0.5 + 0.5 * k), k); } // what the cards set off lights up the street
  for (const h of G.hazards) {
    if ((h.kind === 'pool' || h.kind === 'lantern') && !h.dark) add(h.x - camX + h.w / 2, h.y, 30, 0.6); // a shadow's fire gives no light
    else if ((h.kind === 'drop' || h.kind === 'needle') && !h.dark) add(h.x - camX + h.w / 2, h.y + h.h / 2, 12, 0.35); // so her rain can be seen in the dark
    else if (h.kind === 'sunfire' || h.kind === 'sweep') add(h.x - camX + h.w / 2, h.y + h.h / 2, h.kind === 'sweep' ? 34 : 14, 0.5);
    else if (h.kind === 'star' || h.kind === 'tdrop' || (h.kind === 'spear' && (h.x | 0) % 36 < 12)) add(h.x - camX + h.w / 2, h.y + h.h / 2, 16, 0.35);
  }
  for (const a of G.allies) person(a.x - camX, a.y - 18, 38, 0.7);
  for (const b of G.bgLights || []) add(b.x, b.y + cy, 9, 0.55); // windows 分火 lit, far away (already on the screen)
  for (const pl of G.platforms) {
    if (pl.plate) add(pl.x + pl.w / 2 - camX, pl.y, 34, 0.6 * Math.min(1, pl.life / 60));
    else if (pl.lamp) add(pl.x + pl.w / 2 - camX, pl.y - 6, pl.lamp.lit ? 74 : 14, pl.lamp.lit ? 0.9 : 0.3); // 无星之夜's lamps
  }
  for (const m of L0.murals) if (m.safe) add(m.x + 28 - camX, m.y + 40, 62, 0.75);
  for (const b of G.bells) if (b.ring > 0) add(b.x + b.w / 2 - camX, b.top + 10, 20 + b.ring * 0.6, 0.5);
  if (L0.summit) { add(L0.summit.clock.x + 18 - camX, L0.summit.clock.y - 40, 44, 0.5); add(L0.summit.arno.x + 8 - camX, L0.summit.arno.y - 20, (L0.summit.arno.wake || 0) >= ARNO_SHELL ? 54 : 36, 0.45 * (1 - (L0.summit.arno.melt || 0) * 0.6)); }
  if (G.fin && G.fin.scatter > 0) { let n = 0; for (const q of Particles.list) if (q.size === 1 && q.max === 240 && n++ < 40) add(q.x - camX, q.y, 12, 0.45); } // 星火人间: the sparks drifting down glow
  for (const s of G.level.statues) if (s.wake >= 1) person(s.x + 6 - camX, s.y - 14, 30, 0.6); // the woken keep a little of the fire
  for (const h of G.level.heals) if (!h.used) add(h.x - camX, h.y - 12, 30 - 18 * (h.dim || 0), 0.6); // the companions' lights
  toyLights(L0, add, camX);
  for (const s of G.level.shrines) if (!s.used) add(s.x - camX, s.y - 16, s.locked ? 14 : 32, s.locked ? 0.35 : 0.7); // a kept shrine only glimmers
  for (const q of G.lanterns) add(q.x - camX + 5, q.y + 7, q.lit ? 64 : 22, q.lit ? 0.9 : 0.35);
  for (const k of G.pickups) add(k.x - camX + 4, k.y + 4, k.type === 'relic' ? 34 : 14, 0.5);
  for (const f of G.fireflies) add(f.x - camX, f.y, 24, 0.6 * clamp(f.life / 60, 0, 1));
  const L = G.level;
  for (const l of L.lamps) if (l.lit || l.flick > 0) add(l.x - camX + 4, l.y + 4, l.lit ? 72 : 30, l.lit ? 0.85 : 0.4);
  for (const f of L.flips) for (let x = f.x0 + 24; x < f.x1; x += 64) add(x - camX, (f.row + 1) * T + 10, 46, 0.35); // reflected light under the ice
  for (const a of L.paintings) if (a.kind === 'mirror') add(a.x + a.w / 2 - camX, a.y + a.h / 2, 40, 0.35);
  for (const m of G.mirrors) add(m.x + m.w / 2 - camX, m.y + m.h / 2, 26, 0.5);
  for (const q of G.posts) {
    if (q.kind === 'ancient') add(q.x - camX + 2, q.top + 5, q.lit ? 58 : 18, q.lit ? 0.85 : 0.4); // the old lamps glow faintly even unlit, so they can be found
    else if (q.lit) add(q.x - camX + 8, q.top + 9, 62, 0.85);
  }
  for (const e of G.enemies) {
    if (e.dead) continue;
    if (e.type === 'jelly' || e.type === 'caster') add(e.cx - camX, e.y + 4, 30, 0.5);
    if (e.thinT > 0) person(e.cx - camX, e.y + e.h / 2, 24 + 3 * Math.sin(e.thinT * 0.22), 0.6 * Math.min(1, e.thinT / 60)); // 照虚: it glows, so the hand knows where to go
    if (e.type === 'hel') person(e.cx - camX, e.y + e.h / 2, 46, 0.6);
    if (e.type === 'myra') person(e.cx - camX, e.y + e.h / 2, e.guard ? 44 : 54, 0.68); // her own pale glow, so she can be found in the dark
    if ((e.type === 'wynn' || e.type === 'night') && e.beam && e.beam.live) for (let x = e.beam.x0; x < e.beam.x1; x += 48) add(x - camX, e.beam.y + 3, 30, 0.6);
    if (e.type === 'wynn') person(e.cx - camX, e.y + e.h / 2, e.form === 'char' ? 38 : 50, 0.68);
    if (e.type === 'kshade' || e.type === 'warden') person(e.cx - camX, e.y + e.h / 2, 30, 0.4);
    if (e.elite && !e.boss) person(e.cx - camX, e.y + e.h / 2, 20, 0.45); // an elite's gold line shines
    if (e.act === 'tell') person(e.cx - camX, e.y + 3, 26, 0.55); // its eyes flare before it leaps
    if (e.type === 'heap') person(e.cx - camX, e.y + 4, 40, 0.5); // a 影堆 has to be seen from far enough off to creep up on
    if (e.type === 'night') person(e.cx - camX, e.y + e.h / 2, e.form === 'black_sun' ? 66 : e.form === 'still' ? 56 : 44, e.form === 'starless' ? 0.5 : 0.65); // even the night can be seen
    if (e.lantern && e.lantern.lit) add(e.lantern.x - camX, e.lantern.y, 46, 0.8);
  }
  if (G.firefly && S && S.firefly) add(G.firefly.x - camX, G.firefly.y, 26, 0.7);
  if (L.candle && !L.candle.hidden) add(L.candle.x - camX + 10, L.candle.y - 52, G.candleReady ? 34 : 14, 0.6);
  if (L.exit) add(L.exit.x - camX + L.exit.w / 2, L.exit.y + L.exit.h / 2, 44, 0.5);
  if (G.remnant) {
    if (G.remnant.type === 'night') add(G.remnant.x - camX, G.remnant.y, 30, 0.45);
    else { add(G.remnant.x - camX + 1, G.remnant.y - 40, G.remnant.state === 'devour' ? 0 : 38, 0.8); person(G.remnant.x - camX, G.remnant.y - 18, 46, 0.65); }
  }
  if (G.wave) { const k = clamp(G.wave.t / 50, 0, 1); add(G.wave.x - camX, G.wave.y, 40 + k * 620, 1); }
  return out;
}
// one round light, painted once and stretched to every size: full in the middle fifth, gone at the rim
let softC = null;
function softLight() {
  if (softC) return softC; softC = document.createElement('canvas'); softC.width = softC.height = 80; const q = softC.getContext('2d'), g = q.createRadialGradient(40, 40, 8, 40, 40, 40);
  g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(0, 0, 80, 80); return softC;
}
// All the lights on one sheet, half as large as the screen: light is soft, nobody sees the difference, and in a big fight
// with a hundred lights it is a quarter of the work. Then the sheet is cut out of c in one go.
const lampC = document.createElement('canvas'); lampC.width = VW / 2; lampC.height = VH / 2;
const lampX = lampC.getContext('2d');
function cutLights(c, lights, scale, of = 'a') {
  lampX.globalAlpha = 1; lampX.clearRect(0, 0, VW / 2, VH / 2);
  for (const l of lights) { const r = l.r * scale / 2; if (r < 1) continue; lampX.globalAlpha = clamp(l[of] == null ? l.a : l[of], 0, 1); lampX.drawImage(softLight(), l.x / 2 - r, l.y / 2 - r, r * 2, r * 2); }
  c.globalCompositeOperation = 'destination-out'; c.drawImage(lampC, 0, 0, VW, VH); c.globalCompositeOperation = 'source-over';
}
// a grey copy of the frame, with holes cut wherever light falls
function drawDesaturate(lights, amount) {
  if (amount < 0.02) return;
  gctx.globalCompositeOperation = 'copy'; gctx.drawImage(cv, 0, 0);
  gctx.globalCompositeOperation = 'saturation'; gctx.fillStyle = `rgba(128,128,128,${amount})`; gctx.fillRect(0, 0, VW, VH);
  cutLights(gctx, lights, 0.9, 'c');
  ctx.drawImage(grayC, 0, 0);
}
function drawLighting(B, lights, p, sun = 0) {
  const R0 = G.run;
  let dark = B.dark + (G.night ? 0.25 : 0) + (G.eclipse > 0 ? 0.3 : 0) + (R0 ? (0.5 - R0.world_light) * 0.5 : 0) + (G.unlit ? 0.18 : 0);
  if (G.rewind) dark += clamp(G.rewind.t / 120, 0, 1) * 0.45;
  if (G.rain) dark += G.rain.k * 0.08; // a downpour darkens the forest
  if (G.tide) dark -= 0.14; // running from 影潮, the wick has to see where it is going
  dark *= 1 - sun;
  lctx.globalCompositeOperation = 'source-over'; lctx.clearRect(0, 0, VW, VH);
  lctx.fillStyle = `rgba(6,4,16,${clamp(dark, 0, 0.95)})`; lctx.fillRect(0, 0, VW, VH);
  cutLights(lctx, lights, 1);
  ctx.drawImage(lightC, 0, 0);
  if (p && !G.unlit) {
    const [r, g, b] = hexRGB(flameNow()), lx = p.cx - Math.round(G.camX), ly = p.y - Math.round(G.camY);
    ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(lx, ly, 0, lx, ly, 70); gr.addColorStop(0, `rgba(${r},${g},${b},0.16)`); gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = gr; ctx.fillRect(lx - 70, ly - 70, 140, 140);
    ctx.globalCompositeOperation = 'source-over';
  }
}
function drawWave(camX) { // the light wave from the great candlestick
  const w = G.wave; if (!w || w.t > 60) return;
  const k = clamp(w.t / 50, 0, 1), x = w.x - camX, y = w.y - G.camY, r = 20 + k * 560;
  ctx.strokeStyle = flameNow(); ctx.globalAlpha = 1 - k; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = (1 - k) * 0.5; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x, y, r * 0.82, 0, Math.PI * 2); ctx.stroke();
  ctx.globalAlpha = 1;
}
function drawBossBar() {
  const b = G.enemies.find(e => e.boss && !e.dead); if (!b || G.state === 'talk') return;
  const w = 160, x = (VW - w) / 2, y = 24;
  ctx.font = FONT(10); ctx.textAlign = 'center'; ctx.fillStyle = '#ffd75e'; ctx.fillText(bossTitle(b.type, b.form), VW / 2, y - 4);
  R(x - 1, y - 1, w + 2, 6, '#0d0b1a'); R(x, y, w, 4, '#3b2a5e'); R(x, y, Math.max(0, w * b.hp / b.maxHp) | 0, 4, ['#b18cff', '#e07ab8', '#ff6a3d'][b.turns || 0]);
  if (b.lit > 0) { const n = Math.min(b.lit, b.hp - turnMark(b)) / b.maxHp * w, at = x + w * b.hp / b.maxHp - n; R(Math.round(at), y, Math.max(1, Math.round(n)), 4, G.frame % 24 < 12 ? '#d9ff8a' : '#f4ffd8'); } // what the light on him will add to the next blow
  for (let i = 1; i < TURNS.parts; i++) R(x + Math.round(w * i / TURNS.parts) - 1, y - 1, 2, 6, '#0d0b1a'); // his three turns
  // under it, how far his guard is worn down (guardHit in weapons.js); once it breaks, how long he stays open
  const open = b.brokenT > 0, k = open ? b.brokenT / BREAK_T : clamp((b.poise || 0) / poiseMax(b), 0, 1), pw = 96, px = (VW - pw) / 2;
  if (k > 0) { Rf(px - 1, y + 6, pw + 2, 4, '#0d0b1a'); Rf(px, y + 7, Math.round(pw * k), 2, open ? '#7fe3d0' : k > 0.75 && G.frame % 10 < 5 ? '#ffffff' : '#ffc861'); }
  const guardText = b.type === 'hel' ? '灯火护体：踩灭他的路灯' : b.form === 'veil' ? '雨帘护体：点亮三盏风灯' : b.type === 'wynn' ? wynnGuardText(b)
    : b.type === 'night' ? nightGuardText(b) : '';
  if (b.state === 'falter' || (b.state === 'flare' && b.turns)) { ctx.font = FONT(8); ctx.fillStyle = '#ffd75e'; ctx.fillText(['', '第二相', '第三相'][b.turns], VW / 2, y + 14); }
  else if (open || guardText) { ctx.font = FONT(8); ctx.fillStyle = b.guard ? '#ffd75e' : '#7fe3d0'; ctx.fillText(open ? '破势' : b.guard ? guardText : '破防', VW / 2, y + (k > 0 ? 18 : 14)); }
}

function nightGuardText(b) {
  if (b.form === 'black_sun') return '黑日护体：等它烧尽落地';
  if (b.form === 'still') return G.timeStop > 0 ? '时间停了：到发亮的壁画底下去' : '凝时护体：等时间重新走动';
  return '长夜护体：守住灯，等它累倒在地';
}
function wynnGuardText(b) {
  if (b.form === 'glimmer') return '镜光护体：等他停下来';
  if (b.form === 'char') return '噬影护体：等它扑空喘气';
  const lit = G.posts.filter(q => q.kind === 'ancient' && q.lit).length;
  return `无瑕：踩亮四角古灯 ${lit}/4${b.lampT ? ` · ${Math.ceil(b.lampT / 60)} 秒` : ''}`;
}
function render() {
  const L = G.level;
  if (!L) { R(0, 0, VW, VH, '#0d0b1a'); return; }
  if (titleShown()) { drawTitle(); return; }
  const B = G.biome, camX = Math.round(G.camX), sh = G.shake > 0 ? G.shake * 0.4 : 0;
  const showPlayer = !!G.player && G.state !== 'title';
  ctx.save(); ctx.translate(Math.round(rnd(-sh, sh)), Math.round(rnd(-sh, sh)));
  drawBackground(B, L, camX);
  ctx.translate(0, -Math.round(G.camY)); // 风之钟楼 scrolls up and down: everything in the world below is drawn at its world height
  drawPaintings(L, camX);
  drawMural(camX);
  drawHiddenLayer(L, camX);
  drawFlipZones(L, camX);
  drawTiles(L, B, camX);
  drawShrines(L, camX);
  drawToy(L, camX);
  drawStand(L, camX);
  drawGadgets(L, camX);
  drawStatues(camX);
  drawNpc(camX);
  drawWood(camX);
  drawRemnant(camX);
  drawPickups(camX);
  for (const e of G.enemies) if (!e.dead) drawEnemy(e, camX);
  drawProjectiles(camX);
  drawMirrors(camX);
  drawEmbers(camX);
  if (showPlayer) { drawAllies(camX); drawPlayer(G.player, camX); drawCompanions(G.player, camX); }
  drawFireflies(camX);
  Particles.draw(ctx, camX);
  drawFx(camX);
  drawReflection(L, B, camX);
  drawFalseSlabs(L, B, camX);
  drawMirrorCracks(L, B, camX);
  drawFlood(camX);
  ctx.restore();
  const lights = collectLights(camX, showPlayer && !G.rewind ? G.player : null);
  const wl = G.run ? G.run.world_light : 0.5;
  const sun = sunK(); // morning brings the colour back and takes the dark away
  drawDesaturate(lights, (G.rewind ? 1 : clamp(0.98 - wl * 0.52, 0.4, 0.95)) * (1 - sun));
  drawLighting(B, lights, showPlayer && !G.rewind ? G.player : null, sun);
  ctx.save(); ctx.translate(0, -Math.round(G.camY)); Particles.draw(ctx, camX, true); drawStandGlow(L, camX); if (showPlayer && !G.rewind) { drawThrown(camX); drawWeaponAura(G.player, camX); drawVigor(G.player, camX); } drawFx(camX, true); ctx.restore(); // glowing sparks (星火人间, the ember in the ash) keep their colour in the dark
  if (showPlayer && !G.rewind) drawTide(camX, lights);
  if (G.flash > 0) { ctx.globalAlpha = G.flash; R(0, 0, VW, VH, '#fff0e6'); ctx.globalAlpha = 1; } // 孤焰新王: the new great candle catches
  const W = G.wood; // the warm spot in the old match's ash swells while the wick stays by it, even inside the wick's own light
  if (W && !W.revealed && W.glow > 0 && G.npc && G.npc.state === 'gone') {
    const wx = W.x + 1 - camX, wy = W.y - 4 - G.camY, r = 8 + 30 * W.glow, g = ctx.createRadialGradient(wx, wy, 0, wx, wy, r);
    g.addColorStop(0, `rgba(255,176,90,${0.55 * W.glow})`); g.addColorStop(1, 'rgba(255,176,90,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(wx - r, wy - r, r * 2, r * 2); ctx.restore();
  }
  if (L.summit && sun > 0) { // the first light comes in through the arches, warm, from the side of the sun
    const g = ctx.createLinearGradient(VW, 60, 0, VH); g.addColorStop(0, 'rgba(255,190,120,0.26)'); g.addColorStop(1, 'rgba(255,190,120,0)');
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = sun; ctx.fillStyle = g; ctx.fillRect(0, 0, VW, VH); ctx.restore();
  }
  if (G.timeStop > 0) { // 凝时: the world goes pale and holds still; near the end of the stop it flickers
    const k = Math.min(1, G.timeStop / 12, (TIME_STOP - G.timeStop + 1) / 8);
    ctx.globalAlpha = (G.timeStop < 40 && G.frame % 8 < 4 ? 0.08 : 0.16) * k; R(0, 0, VW, VH, '#dfe6ee'); ctx.globalAlpha = 1;
  }
  if (G.slowT > 0) { ctx.globalAlpha = 0.2 * Math.min(1, G.slowT / 14, (WAY_FX.slow - G.slowT + 1) / 6); R(0, 0, VW, VH, '#1f7f86'); ctx.globalAlpha = 1; } // 影止: the world under water, for a moment
  drawRain(camX);
  drawWind();
  drawWave(camX);
  if (G.rewind) for (const s of G.rewind.sparks) {
    const a = s.life / 42; ctx.globalAlpha = a; R(s.x, s.y, 2, 2, s.c); ctx.globalAlpha = a * 0.35; R(s.x + 2, s.y, 6, 1, s.c);
  }
  ctx.globalAlpha = 1;
  drawTexts(camX);
  drawBossBar();
}
