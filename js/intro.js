'use strict';
// ---- 开场：大烛的神话。三个镜头 + 一张黑场字卡，字幕逐句从 story.json 的 opening 读 ----
// 镜头一：从亮着的村子往上摇到大烛的火焰。镜头二：火焰熄灭，长夜降临，颜色褪尽，人凝成蜡像，影从地里冒出来。
// 镜头三：大烛脚下的灰里，最后一截芯上亮着一粒火星。字卡：那个被烧掉的字。
// 字幕讲的是「人们说」的神话，但每一句在真相揭开以后都会读出另一层意思。
const Intro = { t: 0, onDone: null, beat: -1, beats: [], smoke: [], people: [], shades: [] };
const SHOT = [0, 660, 1560, 2460], INTRO_END = 2820; // frames at 60 fps: 11 s, 15 s, 15 s, then 6 s of black for the last card
const CAM_LOW = 298, BAR_TOP = 16, BAR_LOW = 42; // camera at the village; letterbox bars (subtitles sit in the lower one)
const ease = k => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const span = (t, a, b) => ease((t - a) / (b - a));

// each shot's lines share its length evenly; a short gap between lines lets one fade out before the next
function buildBeats() {
  const O = STORY.opening, out = [];
  for (let s = 0; s < 3; s++) {
    const lines = O.shots[s] || [], a = SHOT[s] + 40, d = (SHOT[s + 1] - a) / Math.max(1, lines.length);
    lines.forEach((text, i) => out.push({ start: Math.round(a + i * d), end: Math.round(a + (i + 1) * d) - 80, text }));
  }
  out.push({ start: SHOT[3] + 70, end: INTRO_END - 80, text: Meta.data && Meta.data.dawn_cleared && O.card_dawn ? O.card_dawn : O.card, card: true }); // after the true ending, the word is remembered
  return out;
}
function playIntro(onDone) {
  Object.assign(Intro, { t: 0, onDone, beat: -1, beats: buildBeats(), smoke: [] });
  Intro.people = Array.from({ length: 12 }, (_, i) => {
    let x = 14 + i * 38 + rnd(-6, 6); if (x > 196 && x < 284) x += 90;
    return { x, dir: Math.random() < 0.5 ? -1 : 1, spd: rnd(0.06, 0.14) };
  });
  Intro.shades = Array.from({ length: 8 }, (_, i) => ({ x: 24 + i * 60 + (i >= 4 ? 30 : 0), delay: rnd(0, 0.5) }));
  $('cine').hidden = false; cineText(null);
  setState('intro');
}
// the forgotten word is set as a charred block with a faint ember edge; once remembered, as a word in warm light
function cineText(s, card) {
  const el = $('cine-text');
  if (s == null) { el.classList.remove('on'); return; }
  el.classList.toggle('cine-card', !!card); el.textContent = '';
  const mark = dawnWord(), lit = mark !== STORY.dawn.hidden;
  s.split(mark).forEach((part, i, all) => {
    el.append(part);
    if (i < all.length - 1) { const b = document.createElement('span'); b.className = lit ? 'dawn lit' : 'dawn'; b.textContent = mark; el.append(b); }
  });
  el.classList.add('on');
}
function introNext() { // jump to the next line
  const I = Intro, nb = I.beats.find(b => b.start > I.t + 1);
  I.t = nb ? nb.start - 1 : INTRO_END - 1; I.beat = -2; cineText(null);
}
function endIntro() {
  $('cine').hidden = true; cineText(null);
  const cb = Intro.onDone; Intro.onDone = null; if (cb) cb();
}
function tickIntro() {
  const I = Intro; I.t++;
  const b = I.beats.findIndex(x => I.t >= x.start && I.t < x.end);
  if (b !== I.beat) { I.beat = b; if (b < 0) cineText(null); else cineText(fmt(I.beats[b].text), I.beats[b].card); }
  if (I.t === 720) Sfx.play('snuff');
  if (I.t === 1860) Sfx.play('ember');
  if (I.t === SHOT[3] + 70) Sfx.play(Meta.data.dawn_cleared ? 'dissolve' : 'snuff');
  const drain = I.t < 990 ? 0 : span(I.t, 990, 1150);
  for (const p of I.people) if (drain < 0.25) { p.x += p.dir * p.spd; if (p.x < 10 || p.x > 470 || (p.x > 196 && p.x < 284)) p.dir *= -1; }
  if (I.t > 720 && I.t < 1300 && I.t % 4 === 0) I.smoke.push({ x: 240 + rnd(-1, 1), y: 56, vy: -rnd(0.3, 0.6), life: 150 });
  for (const s of I.smoke) { s.life--; s.y += s.vy; s.x += Math.sin((s.y + I.t) * 0.04) * 0.25; }
  I.smoke = I.smoke.filter(s => s.life > 0);
  if (I.t >= INTRO_END) endIntro();
}
function introValues(t) {
  return {
    camY: t < SHOT[1] ? CAM_LOW * (1 - span(t, 200, 600)) : t < SHOT[2] ? CAM_LOW * span(t, 900, 1060) : CAM_LOW,
    flame: t < 700 ? 1 : 1 - span(t, 700, 790),
    night: t < SHOT[1] ? 0 : t < SHOT[2] ? span(t, 760, 900) : 1,
    drain: t < 990 ? 0 : t < SHOT[2] ? span(t, 990, 1150) : 1,
    rise: t < 1240 ? 0 : t < SHOT[2] ? span(t, 1240, 1420) : 1,
    zoom: t < SHOT[2] ? 1 : 1 + 1.1 * span(t, 1600, 2050),
    ember: t < 1850 ? 0 : span(t, 1850, 1950),
    fade: Math.max(1 - span(t, 0, 40), span(t, SHOT[3] - 20, SHOT[3] + 40))
  };
}
function introCamera(V) {
  if (V.zoom > 1) { // ease in on the ash heap at the candle's foot
    const fy = 514 - V.camY, k = (V.zoom - 1) / 1.1, ty = fy + (150 - fy) * k;
    ctx.translate(240, ty); ctx.scale(V.zoom, V.zoom); ctx.translate(-240, -fy);
  }
  ctx.translate(0, -V.camY);
}
function iGlow(x, y, r, rgb, a) {
  if (a <= 0 || r <= 0) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(1, `rgba(${rgb},0)`);
  ctx.fillStyle = g; ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function iEllipse(x, y, rx, ry, c) { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); ctx.fill(); }

// a house of the village: plaster and beams, a tiled roof with a chimney, a door; its windows go out with the great candle
function introHouse(hx, i, dark, N, t) {
  const hh = 24 + Math.round(hash(i, 31) * 12), top = 520 - hh, wall = ['#9a6f52', '#8a6a5e', '#a5805a', '#7d6664'][i % 4], roof = ['#a8483c', '#96503c', '#8c4450', '#b05a3a'][i % 4], win = mixHex('#ffd27a', '#0e0c14', N);
  R(hx + 21, top - 14, 4, 9, dark('#6a4a44')); R(hx + 20, top - 15, 6, 2, dark('#8a6458'));
  if (N < 0.9) for (let k = 0; k < 4; k++) { const q = (t * 0.006 + k / 4 + i * 0.13) % 1; ctx.globalAlpha = (1 - q) * 0.45 * (1 - N); R(hx + 22 + Math.sin(q * 5 + i) * 3 + q * 5, top - 17 - q * 20, 2, 2, '#d8c0b4'); ctx.globalAlpha = 1; }
  R(hx, top, 30, hh, dark(wall)); R(hx, top, 1, hh, dark(mixHex(wall, '#ffe0b0', 0.4))); R(hx + 25, top, 5, hh, dark(mixHex(wall, '#2a1a20', 0.3)));
  const beam = dark(mixHex(wall, '#2a1a1c', 0.62)); R(hx, top + 1, 30, 1, beam); R(hx, top + 16, 30, 1, beam); for (const b of [0, 14, 29]) R(hx + b, top, 1, hh, beam); for (let k = 0; k < 5; k++) R(hx + 1 + k * 2, Math.min(519, top + 17 + k), 2, 1, beam);
  for (let r = 0; r < 14; r++) { const w = Math.round(37 - r * 2.55); R(hx + 15 - w / 2, top - r, w, 1, dark(mixHex(roof, r % 3 === 0 ? '#2a1218' : '#ffb080', r % 3 === 0 ? 0.35 : r % 3 === 2 ? 0.16 : 0))); if (r % 3) for (let k = (r > 6 ? 2 : 0); k < w; k += 5) R(hx + 15 - w / 2 + k, top - r, 1, 1, dark(mixHex(roof, '#2a1218', 0.3))); }
  for (const wx of [5, 19]) { R(hx + wx - 1, top + 5, 7, 8, beam); R(hx + wx, top + 6, 5, 6, win); R(hx + wx + 2, top + 6, 1, 6, beam); R(hx + wx, top + 8, 5, 1, beam); R(hx + wx - 1, top + 13, 7, 1, dark('#c9a27a')); }
  R(hx + 17, 509, 7, 11, beam); R(hx + 18, 510, 5, 10, dark(['#5d7a6a', '#7a4a42', '#4f6488', '#7a6a3e'][i % 4])); R(hx + 22, 515, 1, 1, dark('#f2d28a')); R(hx + 16, 519, 9, 1, dark('#8a7a68'));
  if (N < 0.5) for (const wx of [7, 21]) iGlow(hx + wx, top + 9, 13, '255,210,122', 0.4 * (1 - N * 2));
}
function drawIntroScene(V, t) {
  const N = V.night, dark = (c, k = 0.85) => mixHex(c, '#120f1a', N * k);
  // sky: a world lit warm by the great candle, then the long night
  const g = ctx.createLinearGradient(0, 0, 0, 540);
  g.addColorStop(0, mixHex('#232a52', '#030308', N)); g.addColorStop(0.55, mixHex('#6e5070', '#0a0914', N)); g.addColorStop(0.85, mixHex('#d89a60', '#141222', N));
  ctx.fillStyle = g; ctx.fillRect(0, 0, VW, 600);
  for (let i = 0; i < 90; i++) { ctx.globalAlpha = (0.12 + N * 0.7) * (0.4 + 0.6 * hash(i, 5)); R(hash(i, 1) * VW, hash(i, 2) * 420, hash(i, 3) < 0.15 ? 2 : 1, 1, '#f3e6c8'); }
  ctx.globalAlpha = 1;
  iGlow(240, 60, 520, '255,170,90', 0.32 * V.flame);
  if (V.flame > 0.01) { // rays from the flame
    ctx.fillStyle = `rgba(255,214,150,${0.05 * V.flame})`;
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2 + t * 0.0025;
      ctx.beginPath(); ctx.moveTo(240, 40); ctx.lineTo(240 + Math.cos(a - 0.035) * 520, 40 + Math.sin(a - 0.035) * 520); ctx.lineTo(240 + Math.cos(a + 0.035) * 520, 40 + Math.sin(a + 0.035) * 520); ctx.fill();
    }
  }
  for (let x = 0; x < VW; x += 2) R(x, 458 - Math.sin(x * 0.013 + 2) * 13 - Math.sin(x * 0.031) * 4, 4, 90, dark('#6d6a72'));
  for (let x = 0; x < VW; x += 2) { const y = 474 - Math.sin(x * 0.02) * 10 - Math.sin(x * 0.051 + 1) * 5 - (hash(x, 7) < 0.4 ? 2 : 0); R(x, y, 4, 80, dark('#4a5a58')); R(x, y, 2, 1, dark('#66785e')); }
  // the village
  for (const [i, hx] of [12, 52, 94, 136, 300, 342, 384, 428].entries()) {
    const lx = hx + 38, ly = 508 + Math.round(hash(i, 33) * 3); R(lx - 1, ly + 5, 2, 9, dark('#5a4030')); // a tree beside each house
    for (const [dx, dy, r, c] of [[0, 0, 7, '#2f4a34'], [-3, 2, 4, '#2f4a34'], [-1, -1, 5, '#3f6240'], [-2, -3, 3, '#5d8450']]) pixelOval(ctx, lx + dx, ly + dy, r * 0.9, r, dark(c));
    introHouse(hx, i, dark, N, t);
  }
  R(0, 520, VW, 80, dark('#5a4a36')); R(0, 520, VW, 1, dark('#8a744e')); for (let i = 0; i < 70; i++) { const x = hash(i, 91) * VW; R(x, 520, 2, 1, dark('#6f8a4e')); if (i % 2) R(x, 519, 1, 1, dark('#7d9a56')); R(hash(i, 92) * VW, 523 + hash(i, 93) * 40, 3, 1, dark('#4a3c2e')); }
  // the great candle
  const wax = ['#7d6a56', '#a8947a', '#cbb996', '#e6d8b6', '#f7eed4', '#fffdf4'].map((c, i) => mixHex(c, ['#1f1d28', '#2b2934', '#3a3742', '#4c4954', '#625f69', '#7d7a82'][i], N * 0.92));
  pixelOval(ctx, 240, 521, 54, 4, wax[1]); pixelOval(ctx, 238, 520, 48, 3, wax[3]); pixelOval(ctx, 233, 519, 30, 1, wax[4]);
  drawWaxColumn(ctx, 210, 70, 60, 451, wax, { seed: 61, runs: 11, len: 150, rim: 5 });
  R(239, 54, 2, 15, '#2a1f3d'); R(239, 54, 1, 4, V.flame > 0.4 ? '#ffb347' : '#4a4456');
  if (V.flame > 0.01) {
    const f = V.flame, fl = 1 + Math.sin(t * 0.25) * 0.06 + (1 - f) * Math.sin(t * 0.9) * 0.25;
    iGlow(240, 44, 110 * f, '255,200,120', 0.6); drawFlame(ctx, 240, 65, 52 * f * fl, 25 * f, Math.sin(t * 0.03) * 3, ['#ff7a2e', '#ffc04e', '#fff6d0'], 1); iGlow(240, 48, 22 * f, '255,246,214', 0.5);
  }
  for (const s of Intro.smoke) { ctx.globalAlpha = clamp(s.life / 150, 0, 1) * 0.5; R(s.x, s.y, 2, 2, '#9a96a0'); }
  ctx.globalAlpha = 1;
  // the townsfolk, freezing into wax as the colour drains away
  for (const [i, p] of Intro.people.entries()) drawTiny(ctx, p.x, 520, i, p.dir, V.drain < 0.25 ? ((t + i * 9) >> 4) % 2 : null, V.drain);
  // shadows rising out of the dark
  for (const [i, s] of Intro.shades.entries()) {
    const r = clamp((V.rise - s.delay) / 0.5, 0, 1); if (r <= 0) continue;
    const name = ['sh-blob', 'sh-hopper', 'sh-caster', 'sh-blob'][i % 4], y = 521 + Math.round((1 - r) * 15), face = s.x < 240 ? 1 : -1, low = i % 4 === 2 ? 9 : i % 4 === 1 ? 7 : 6;
    ctx.save(); ctx.beginPath(); ctx.rect(s.x - 20, 480, 40, 41); ctx.clip(); SPR.draw(ctx, name, s.x, y, { flip: face < 0, sy: 1 + Math.sin(t * 0.07 + i) * 0.04 });
    if (Math.sin(t * 0.05 + s.x) > -0.7) SPR.draw(ctx, i % 4 === 2 ? 'se-slit' : 'se-round', s.x + face * 2, y - low, { flip: face < 0 }); ctx.restore();
    ctx.globalAlpha = r * 0.8; for (let k = 0; k < 3; k++) { const q = (t * 0.02 + k / 3 + i * 0.2) % 1; R(s.x - 4 + k * 4, y - 12 - q * 8, q < 0.5 ? 2 : 1, 1, '#3a2c62'); } ctx.globalAlpha = 1;
  }
  // the ash at the candle's foot, and the last wick lying in it: only once the great candle is dead
  if (t >= SHOT[2]) {
    ctx.globalAlpha = span(t, SHOT[2], SHOT[2] + 40);
    pixelOval(ctx, 240, 519, 25, 4, '#3f3c46'); pixelOval(ctx, 239, 517, 21, 4, '#57535e'); pixelOval(ctx, 236, 515, 14, 3, '#6e6a76');
    SPR.turn(ctx, 'wick-small', 228, 513, Math.PI / 2, { skin: UNLIT_SKIN }); R(237, 511, 3, 1, '#3a3444'); R(237, 515, 3, 1, '#3a3444'); // the wick itself, on its side, asleep in the ash (its eyes are shut)
    R(240, 513, 4, 1, '#2a1f3d'); pixelOval(ctx, 231, 519, 13, 2, '#66626e'); for (let i = 0; i < 26; i++) R(218 + hash(i, 95) * 46, 514 + hash(i, 96) * 7, 1, 1, i % 3 ? '#86828e' : '#4a4652');
    ctx.globalAlpha = 1;
  }
}
function renderIntro() {
  const t = Intro.t, V = introValues(t);
  ctx.save(); R(0, 0, VW, VH, '#000'); introCamera(V); drawIntroScene(V, t); ctx.restore();
  if (V.drain > 0.01) { // the colour drains out of the world
    gctx.globalCompositeOperation = 'copy'; gctx.drawImage(cv, 0, 0);
    gctx.globalCompositeOperation = 'saturation'; gctx.fillStyle = `rgba(128,128,128,${V.drain * 0.92})`; gctx.fillRect(0, 0, VW, VH);
    gctx.globalCompositeOperation = 'source-over'; ctx.drawImage(grayC, 0, 0);
  }
  if (V.ember > 0) { // one spark keeps its colour
    const pulse = 1 + Math.sin(t * 0.12) * 0.25;
    ctx.save(); introCamera(V);
    iGlow(243.5, 512.5, 12 * V.ember * pulse, '255,179,71', 0.7 * V.ember); R(243, 512, 1, 1, '#fff2b0');
    ctx.restore();
  }
  R(0, 0, VW, BAR_TOP, '#000'); R(0, VH - BAR_LOW, VW, BAR_LOW, '#000');
  if (V.fade > 0) { ctx.globalAlpha = V.fade; R(0, 0, VW, VH, '#000'); ctx.globalAlpha = 1; }
}
// the narration (and the book of myths) is set in web fonts: only the characters a text needs are fetched,
// in one request per face, so a later request never hides glyphs an earlier one brought
function loadFontFor(family, text) {
  try {
    const chars = [...new Set(text.replace(/\s/g, ''))].join('');
    const link = document.createElement('link'); link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${family}&display=swap&text=` + encodeURIComponent(chars);
    document.head.appendChild(link);
  } catch (e) { /* falls back to a system face */ }
}
