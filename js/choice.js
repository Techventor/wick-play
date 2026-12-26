'use strict';
// ---- 烛台抉择: the three fires as cards, each with a small moving picture ----
// The first candle (after 赫尔) sets the fire for the whole run, so it takes two presses: the first marks a card (待选),
// the second confirms. At the later candles the other two cards are locked, and one press answers with the run's fire.
// The answer then seals itself over the screen (分火: sparks fly off to the four corners; 吞火: the card is pulled into a
// red core; 守火: a ring of blue light closes round it) before makeChoice() in main.js does what the fire does.
const ART_W = 96, ART_H = 40, ART_GROUND = 38; // each card's picture, in game pixels, scaled up crisp
const FX_SCALE = 3;                            // the seal over the screen: one of its pixels is 3 CSS pixels
const FIRE_RGB = { share: [255, 209, 102], devour: [239, 71, 111], keep: [76, 201, 240] };
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(a, 0, 1).toFixed(3)})`;
const lessMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
function glow(c, x, y, r, col, a) { // a soft round light behind a flame
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(1, rgba(col, 0));
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}

const Choice = {
  arts: {}, hover: null, pending: null, seal: null, fire: null,
  open(info) {
    const O = STORY.choice.options, fire = runFire(G.run), box = byId('choices');
    Object.assign(this, { arts: {}, hover: null, pending: null, seal: null, fire });
    byId('ov-choice').classList.toggle('first', !fire);
    byId('choice-eyebrow').textContent = fmt(STORY.choice.title);
    byId('choice-title').textContent = fmt(info.remnant);
    box.className = fire ? 'cards' : 'cards ceremony'; // the first time, the cards rise one by one
    box.innerHTML = CHOICE_KEYS.map((k, i) => {
      const shut = !!fire && k !== fire;
      return `<button class="card fire ${k}${shut ? ' locked' : ''}" data-k="${k}"${shut ? ' disabled' : ''}>` +
        `<canvas class="fire-art" width="${ART_W}" height="${ART_H}" aria-hidden="true"></canvas>` +
        `<div class="card-top"><span class="seal">${O[k].label.slice(0, 1)}</span><div><div class="card-name">${O[k].label}</div>` +
        `<div class="card-meta">${fmt(O[k].meaning)}</div></div></div>` +
        `<p class="card-desc">${fmt((info.choices && info.choices[k]) || O[k].meaning)}</p>` +
        `<p class="card-fx">${effectText(k, info)}</p><span class="card-key">${this.keyText(k, i)}</span></button>`;
    }).join('');
    box.querySelectorAll('.card').forEach(c => {
      const k = c.dataset.k;
      this.arts[k] = newArt(k, c.querySelector('canvas'));
      const enter = () => { this.hover = k; }, leave = () => { if (this.hover === k) this.hover = null; };
      c.addEventListener('pointerenter', enter); c.addEventListener('pointerleave', leave);
      c.addEventListener('focus', () => { if (c.matches(':focus-visible')) enter(); }); c.addEventListener('blur', leave);
    });
    clearSealFx(); this.refresh(); this.drawArts();
  },
  keyText(k, i) {
    if (this.fire) return k === this.fire ? `按 ${i + 1} 确认` : fmt(STORY.choice.locked);
    return this.pending === k ? `再按 ${i + 1} 确认 · Esc 取消` : `按 ${i + 1} 选择`;
  },
  refresh() { // which card is marked, and what the keys and the line under the title say
    const box = byId('choices'), asking = this.pending && !this.fire && !this.seal;
    box.classList.toggle('marking', !!this.pending);
    box.querySelectorAll('.card').forEach((c, i) => {
      c.classList.toggle('pending', c.dataset.k === this.pending);
      c.querySelector('.card-key').textContent = this.keyText(c.dataset.k, i);
    });
    byId('choice-note').textContent = asking
      ? `${fmt(STORY.choice.confirm)}${isTouch() ? '再点一次这张卡确认。' : '再点一次这张卡（或再按一次数字键）确认，Esc 取消。'}`
      : fmt(this.fire ? STORY.choice.locked_note : STORY.choice.first_note);
  },
  press(k) { // a click, a tap, or 1 / 2 / 3
    if (G.state !== 'choice' || this.seal || !CHOICE_KEYS.includes(k) || (this.fire && k !== this.fire)) return;
    if (!this.fire && this.pending !== k) { this.pending = k; Sfx.play('mark'); this.refresh(); return; } // the first press only marks it
    this.confirm(k);
  },
  cancel() { if (this.pending && !this.seal && !this.fire) { this.pending = null; this.refresh(); } },
  move(d) { // ← → walk between the cards that can still be chosen
    const list = [...byId('choices').querySelectorAll('.card:not(:disabled)')], n = list.length; if (!n) return;
    const i = list.indexOf(document.activeElement);
    list[i < 0 ? (d > 0 ? 0 : n - 1) : (i + d + n) % n].focus();
  },
  confirm(k) {
    const box = byId('choices'), card = box.querySelector(`.card[data-k="${k}"]`), fx = byId('choice-fx'); if (!card) return;
    const r = card.getBoundingClientRect();
    fx.width = Math.max(1, Math.ceil(innerWidth / FX_SCALE)); fx.height = Math.max(1, Math.ceil(innerHeight / FX_SCALE));
    this.pending = k;
    this.seal = { k, t: 0, dur: lessMotion() ? 14 : 62, x: (r.left + r.width / 2) / FX_SCALE, y: (r.top + r.height / 2) / FX_SCALE,
      rad: Math.max(r.width, r.height) / FX_SCALE / 2, parts: [] };
    this.refresh(); box.classList.add('sealing'); card.classList.add('sealed');
    seedSeal(this.seal, fx.width, fx.height); Sfx.play('seal_' + k);
  },
  tick() { // 60 times a second while the candle waits: the pictures move, and a sealed answer finishes
    if (G.state !== 'choice') return;
    for (const k in this.arts) stepArt(this.arts[k], this.speed(k));
    this.drawArts();
    const s = this.seal; if (!s) return;
    if (++s.t >= s.dur) { this.seal = null; clearSealFx(); makeChoice(s.k); return; }
    drawSeal(s);
  },
  speed(k) { return this.fire && k !== this.fire ? 0.25 : this.pending === k ? 2.2 : this.hover === k ? 1.5 : 0.8; },
  drawArts() { for (const k in this.arts) drawArt(this.arts[k], !!this.fire && k !== this.fire, this.pending === k); }
};

// ---- the pictures on the cards ----
// a flame of pixels standing on (x, y), h tall; f is time, for the flicker; cols = [outer, middle, core]
function pixFlame(c, x, y, h, f, cols) {
  [[1, cols[0]], [0.66, cols[1]], [0.36, cols[2]]].forEach(([s, col]) => {
    const lh = Math.max(2, Math.round(h * s)); c.fillStyle = col;
    for (let r = 0; r < lh; r++) {
      const k = r / lh, half = Math.round(lh * 0.36 * Math.pow(1 - k, 0.8) * (k < 0.22 ? 0.55 + k * 2 : 1));
      const sway = Math.round(Math.sin(f * 0.21 + r * 0.55) * k * 1.6);
      c.fillRect(Math.round(x - half + sway), Math.round(y - r - 1), half * 2 + 1, 1);
    }
  });
}
function newArt(k, cv) {
  const a = { k, cv, c: cv.getContext('2d'), t: ri(0, 300), parts: [], cool: 0, gulp: 0, rot: rnd(0, 6.3),
    stars: Array.from({ length: 9 }, () => [ri(1, ART_W - 2), ri(1, 20)]) };
  if (k === 'share') { // houses along the bottom, and their windows
    a.houses = [[2, 13, 12], [16, 10, 8], [28, 11, 13], [57, 12, 10], [70, 9, 7], [81, 13, 14]];
    a.wins = [];
    for (const [x, w, h] of a.houses) for (let wx = x + 2; wx + 2 <= x + w - 2; wx += 4) for (let wy = ART_GROUND - h + 3; wy + 2 <= ART_GROUND - 2; wy += 4)
      a.wins.push({ x: wx, y: wy, lit: Math.random() < 0.3 ? rnd(0.3, 1) : 0 });
  }
  for (let i = 0; i < 90; i++) stepArt(a, 1); // start in the middle of things, not on an empty picture
  return a;
}
function stepArt(a, sp) {
  a.t += sp;
  if (a.k === 'share') { // the candle sends small flames off to the dark windows, which light up and slowly dim again
    for (const w of a.wins) w.lit = Math.max(0, w.lit - 0.0022 * sp);
    if ((a.cool -= sp) <= 0) {
      const dark = a.wins.filter(w => w.lit < 0.25), w = pick(dark.length ? dark : a.wins);
      a.parts.push({ spark: true, w, p: 0, x0: 48, y0: ART_GROUND - 17, cx: (48 + w.x) / 2 + rnd(-8, 8), cy: Math.min(w.y, ART_GROUND - 17) - rnd(8, 16) });
      a.cool = rnd(18, 34);
    }
    for (const q of a.parts) {
      if (q.spark) {
        q.p += 0.018 * sp;
        if (q.p >= 1) { q.dead = true; q.w.lit = 1; for (let i = 0; i < 3; i++) a.parts.push({ x: q.w.x + 1, y: q.w.y, vx: rnd(-0.4, 0.4), vy: rnd(-0.6, -0.1), life: 14 }); }
      } else { q.x += q.vx * sp; q.y += q.vy * sp; if ((q.life -= sp) <= 0) q.dead = true; }
    }
  } else if (a.k === 'devour') { // sparks spiral in from the edges, and every one swallowed makes the flame jump
    a.gulp = Math.max(0, a.gulp - 0.04 * sp);
    if (Math.random() < 0.45 * sp) a.parts.push({ ang: rnd(0, Math.PI * 2), rad: rnd(44, 56) });
    for (const q of a.parts) {
      q.rad -= (0.3 + (56 - q.rad) * 0.022) * sp; q.ang += 0.045 * sp;
      if (q.rad < 3) { q.dead = true; a.gulp = Math.min(1, a.gulp + 0.2); }
    }
  } else a.rot += 0.01 * sp; // 守火: the ring of the seal turns
  a.parts = a.parts.filter(q => !q.dead);
}
function drawArt(a, locked, marked) {
  if (a.k === 'share') drawShareArt(a, a.c, marked);
  else if (a.k === 'devour') drawDevourArt(a, a.c, marked);
  else drawKeepArt(a, a.c, marked);
  if (locked) drawLock(a.c);
}
function drawShareArt(a, c, marked) {
  const gold = FIRE_RGB.share, t = a.t;
  c.fillStyle = '#0c0a18'; c.fillRect(0, 0, ART_W, ART_H);
  c.fillStyle = '#2a2550'; for (const [x, y] of a.stars) c.fillRect(x, y, 1, 1);
  c.fillStyle = '#1b1632';
  for (const [x, w, h] of a.houses) {
    c.fillRect(x, ART_GROUND - h, w, h);
    for (let i = 0; i < w; i++) { const r = Math.min(i, w - 1 - i) >> 1; if (r) c.fillRect(x + i, ART_GROUND - h - r, 1, r); } // the roof
  }
  for (const w of a.wins) {
    if (w.lit > 0.5) { c.fillStyle = rgba(gold, (w.lit - 0.5) * 0.35); c.fillRect(w.x - 1, w.y - 1, 4, 4); }
    c.fillStyle = w.lit > 0.05 ? rgba(gold, 0.25 + w.lit * 0.75) : '#272043'; c.fillRect(w.x, w.y, 2, 2);
  }
  c.fillStyle = '#141026'; c.fillRect(0, ART_GROUND, ART_W, ART_H - ART_GROUND);
  glow(c, 48, ART_GROUND - 13, marked ? 16 : 12, gold, marked ? 0.32 : 0.2);
  c.fillStyle = '#e8d6ae'; c.fillRect(46, ART_GROUND - 7, 4, 7); c.fillStyle = '#c4ae86'; c.fillRect(49, ART_GROUND - 7, 1, 7);
  pixFlame(c, 48, ART_GROUND - 7, 10 + Math.round(Math.sin(t * 0.13) + (marked ? 2 : 0)), t, ['#ff9a3c', '#ffd166', '#fff6d8']);
  for (const q of a.parts) {
    if (!q.spark) { c.fillStyle = rgba(gold, q.life / 14); c.fillRect(Math.round(q.x), Math.round(q.y), 1, 1); continue; }
    for (let j = 2; j >= 0; j--) { // the spark and its short tail, along a curve to its window
      const p = Math.max(0, q.p - j * 0.04), u = 1 - p;
      const x = u * u * q.x0 + 2 * u * p * q.cx + p * p * (q.w.x + 1), y = u * u * q.y0 + 2 * u * p * q.cy + p * p * q.w.y;
      c.fillStyle = j ? rgba(gold, 0.35 / j) : '#fff3c4'; c.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  }
}
function drawDevourArt(a, c, marked) {
  const red = FIRE_RGB.devour, t = a.t, cx = 48, cy = 22;
  c.fillStyle = '#0b0710'; c.fillRect(0, 0, ART_W, ART_H);
  c.fillStyle = '#1a0d14'; c.fillRect(0, ART_GROUND, ART_W, ART_H - ART_GROUND);
  for (const [x, off] of [[10, 0], [83, 0.5]]) { // two sleepers in the wax at the edges, melting in the heat, over and over
    const m = (t / 260 + off) % 1, h = Math.round(8 * (1 - m)), pw = 3 + Math.round(m * 5);
    c.fillStyle = '#bfae8c'; c.fillRect(x + 1 - (pw >> 1), ART_GROUND - 1, pw, 1);
    if (h > 0) { c.fillStyle = '#d9c9a6'; c.fillRect(x, ART_GROUND - 1 - h, 3, h); c.fillRect(x + 1, ART_GROUND - 2 - h, 1, 1); }
  }
  const g = c.createRadialGradient(cx, cy, 6, cx, cy, 56); // the dark closing in
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${marked ? 0.85 : 0.6 + Math.sin(t * 0.05) * 0.08})`);
  c.fillStyle = g; c.fillRect(0, 0, ART_W, ART_H);
  for (const q of a.parts) {
    const x = cx + Math.cos(q.ang) * q.rad, y = cy + Math.sin(q.ang) * q.rad * 0.42, k = 1 - q.rad / 56;
    c.fillStyle = rgba(k > 0.6 ? [255, 160, 176] : red, 0.35 + k * 0.65); c.fillRect(Math.round(x), Math.round(y), 1, 1);
  }
  const h = 14 + Math.round(Math.sin(t * 0.1) * 1.5 + a.gulp * 4 + (marked ? 4 : 0));
  glow(c, cx, ART_GROUND - h * 0.45, h * 0.8 + 4, red, 0.22 + a.gulp * 0.14);
  pixFlame(c, cx, ART_GROUND - 1, h, t * 1.3, ['#8a1430', '#ef476f', '#ffd6de']);
}
function drawKeepArt(a, c, marked) {
  const blue = FIRE_RGB.keep, t = a.t, cx = 48, cy = 20;
  c.fillStyle = '#07101b'; c.fillRect(0, 0, ART_W, ART_H);
  c.fillStyle = '#0d1a28'; c.fillRect(0, ART_GROUND, ART_W, ART_H - ART_GROUND);
  for (let x = 2; x < ART_W - 2; x += 3) { // what the clear blue flame shows: an old mural, the outline of a star bridge
    c.fillStyle = rgba(blue, Math.max(0, 1 - Math.abs(x - cx) / 46) * 0.22); c.fillRect(x, 5, 2, 1); c.fillRect(x + 1, 34, 1, 1);
  }
  for (let x = 6; x < ART_W - 6; x += 2) if (x < 30 || x > 66) { c.fillStyle = rgba(blue, 0.18 + 0.14 * Math.sin(t * 0.05 + x * 0.4)); c.fillRect(x, 30, 1, 1); }
  const rings = marked ? [[26, 13, 1], [34, 16, -1.6]] : [[26, 13, 1]];
  const marks = front => { // the marks of the seal: the ones behind the lantern first, the ones in front after it
    for (const [rx, ry, dir] of rings) for (let i = 0; i < 8; i++) {
      const an = a.rot * dir + i * Math.PI / 4, near = Math.sin(an) > 0; if (near !== front) continue;
      c.fillStyle = near ? 'rgba(210,245,255,0.9)' : rgba(blue, 0.4);
      c.fillRect(Math.round(cx + Math.cos(an) * rx), Math.round(cy + Math.sin(an) * ry), near ? 2 : 1, 1);
    }
  };
  c.fillStyle = rgba(blue, 0.1);
  for (const [rx, ry] of rings) for (let i = 0; i < 48; i++) { const an = i / 48 * Math.PI * 2; c.fillRect(Math.round(cx + Math.cos(an) * rx), Math.round(cy + Math.sin(an) * ry), 1, 1); }
  marks(false);
  glow(c, cx, 18, marked ? 16 : 12, blue, marked ? 0.24 : 0.14);
  c.fillStyle = rgba(blue, marked ? 0.2 : 0.1); c.fillRect(44, 10, 9, 14); // the lantern: a steady blue flame behind glass
  c.fillStyle = '#3d6f86'; c.fillRect(44, 8, 9, 2); c.fillRect(48, 6, 1, 2); c.fillRect(44, 10, 1, 14); c.fillRect(52, 10, 1, 14);
  c.fillStyle = '#2b5468'; c.fillRect(43, 24, 11, 2);
  pixFlame(c, cx, 23, 9 + Math.round(Math.sin(t * 0.07) * 0.6), t * 0.5, ['#1d6f90', '#4cc9f0', '#e8fbff']);
  const gl = (t % 120) / 20; if (gl < 1) { c.fillStyle = 'rgba(232,251,255,0.9)'; c.fillRect(45, 10 + Math.round(gl * 12), 1, 1); } // a glint down the glass
  marks(true);
}
function drawLock(c) { // the fire that cannot be chosen any more: dimmed, with a small padlock on it
  c.fillStyle = 'rgba(6,5,12,0.5)'; c.fillRect(0, 0, ART_W, ART_H);
  const x = 44, y = 18;
  c.fillStyle = '#9a94a6'; c.fillRect(x + 1, y - 5, 1, 5); c.fillRect(x + 7, y - 5, 1, 5); c.fillRect(x + 2, y - 6, 5, 1);
  c.fillStyle = '#c9c2d2'; c.fillRect(x, y, 9, 7); c.fillStyle = '#4a4458'; c.fillRect(x + 4, y + 2, 1, 3);
}

// ---- the seal over the screen, once a fire is chosen ----
function seedSeal(s, W, H) {
  if (s.k === 'share') for (let i = 0; i < 110; i++) { // sparks off to the four corners
    const tx = i % 4 < 2 ? 0 : W, ty = i % 2 ? 0 : H, ang = Math.atan2(ty - s.y, tx - s.x) + rnd(-0.6, 0.6), v = rnd(1.5, 5.5);
    s.parts.push({ x: s.x, y: s.y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, life: ri(30, 56) });
  }
  if (s.k === 'devour') for (let i = 0; i < 80; i++) { // the dark at the edges, pulled in
    const e = ri(0, 3), x = e === 0 ? 0 : e === 1 ? W : rnd(0, W), y = e === 2 ? 0 : e === 3 ? H : rnd(0, H);
    s.parts.push({ sx: x, sy: y, d: rnd(0, 18) });
  }
}
function drawSeal(s) {
  const cv = byId('choice-fx'), c = cv.getContext('2d'), W = cv.width, H = cv.height, t = s.t, p = t / s.dur, col = FIRE_RGB[s.k];
  c.clearRect(0, 0, W, H);
  if (s.k === 'share') {
    for (const q of s.parts) {
      if (q.life <= 0) continue;
      q.life--; q.x += q.vx; q.y += q.vy; q.vx *= 0.985; q.vy = q.vy * 0.985 - 0.015;
      const al = Math.min(1, q.life / 20);
      c.fillStyle = rgba(col, al * 0.35); c.fillRect(Math.round(q.x - q.vx), Math.round(q.y - q.vy), 1, 1);
      c.fillStyle = rgba(col, al); c.fillRect(Math.round(q.x), Math.round(q.y), 2, 2);
      c.fillStyle = rgba([255, 246, 216], al * 0.8); c.fillRect(Math.round(q.x), Math.round(q.y), 1, 1);
    }
    if (p > 0.55) { c.fillStyle = rgba(col, 0.22 * (1 - (p - 0.55) / 0.45)); c.fillRect(0, 0, W, H); } // a warm flash
  } else if (s.k === 'devour') {
    for (const q of s.parts) {
      const k = clamp((t - q.d) / 34, 0, 1), e = k * k * k; if (k <= 0 || k >= 1) continue;
      c.fillStyle = rgba(k > 0.7 ? col : [90, 20, 40], 0.4 + k * 0.6);
      c.fillRect(Math.round(q.sx + (s.x - q.sx) * e), Math.round(q.sy + (s.y - q.sy) * e), 2, 1);
    }
    const r = s.rad * 0.5 * (p < 0.7 ? p / 0.7 : 1 - (p - 0.7) / 0.3); // the core grows as the card goes in, then collapses
    for (const [rr, cc] of [[r, col], [r * 0.55, [255, 214, 222]]]) {
      c.fillStyle = rgba(cc, 1);
      for (let dy = -Math.floor(rr); dy <= rr; dy++) { const w = Math.sqrt(Math.max(0, rr * rr - dy * dy)); c.fillRect(Math.round(s.x - w), Math.round(s.y + dy), Math.round(w * 2), 1); }
    }
    if (p > 0.82) { c.fillStyle = `rgba(0,0,0,${(0.55 * (p - 0.82) / 0.18).toFixed(3)})`; c.fillRect(0, 0, W, H); } // and the dark closes over
  } else { // a ring of blue light closes round the card from the top, its marks flash, then a clear blue glow
    const R = s.rad + 6, q = clamp(t / (s.dur * 0.55), 0, 1), e = q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2;
    const steps = Math.ceil(2 * Math.PI * R / 1.5);
    c.fillStyle = rgba(col, 0.95);
    for (let i = 0; i <= steps * e / 2; i++) {
      for (const sg of [1, -1]) { const an = -Math.PI / 2 + sg * i / steps * 2 * Math.PI; c.fillRect(Math.round(s.x + Math.cos(an) * R), Math.round(s.y + Math.sin(an) * R * 0.85), 1, 1); }
    }
    if (q >= 1) {
      const f = (t - s.dur * 0.55) / (s.dur * 0.45);
      for (let i = 0; i < 12; i++) {
        const an = i / 12 * 2 * Math.PI;
        c.fillStyle = rgba(i % 2 ? col : [232, 251, 255], 1 - f);
        c.fillRect(Math.round(s.x + Math.cos(an) * (R + 3)) - 1, Math.round(s.y + Math.sin(an) * (R + 3) * 0.85) - 1, 3, 3);
      }
      c.fillStyle = rgba(col, 0.18 * (1 - f)); c.fillRect(0, 0, W, H);
    }
  }
}
function clearSealFx() { const cv = byId('choice-fx'); if (cv) cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); }
