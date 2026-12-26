'use strict';
// ---- the dialog box, whispers above heads, chapter title cards ----
// The dialog box only appears in four places: the prologue, before and after a boss, the candle choice, the ending.
// Everything else the world says is a whisper that rises and fades without pausing the game.
const byId = id => document.getElementById(id);
const reduceMotion = (() => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } })();

// who is speaking, painted beside their words (faces.js): an eye for how they feel, from what they say and where
const FACE_COLOR = { match: '#ff9a6a', hel: '#ffd75e', myra: '#9adcdf', wynn: '#d6e8f6', echo: '#9fc6d8', arno: '#e8b860', arno_statue: '#e0cba2', night: '#c3b2ff' };
function moodOf(who, text) {
  if (who === 'arno_statue') return 'shut';
  if (who === 'match') return text.startsWith('……') || G.npc && G.npc.state === 'dying' ? 'soft' : 'calm';
  if (G.enemies.some(e => e.boss && !e.dead)) return text.startsWith('……') ? 'sad' : 'stern';
  return text.startsWith('……') ? 'sad' : /[？?]/.test(text) ? 'wide' : G.remnant || who === 'arno' ? 'soft' : 'calm';
}

const Dialog = {
  seq: [], i: -1, full: '', shown: 0, typing: false, wait: 0, onDone: null, active: false, t: 0, face: null, mood: 'calm',
  init() {
    byId('dialog').addEventListener('click', e => { e.stopPropagation(); this.advance(); });
    byId('dialog-skip').addEventListener('click', e => { e.stopPropagation(); this.skip(); });
  },
  // seq: [{ who, text }] lines and { act } beats; acts run code in main.js and may take a few frames
  play(seq, onDone) { this.seq = seq; this.i = -1; this.onDone = onDone; this.active = true; this.wait = 0; this.next(); },
  show(on) { const el = byId('dialog'); if (el.hidden === !on) return; el.hidden = !on; fit(); },
  next() {
    this.i++;
    if (this.i >= this.seq.length) { this.finish(); return; }
    const it = this.seq[this.i];
    // a beat keeps the box up, dimmed, so the stage does not jump while something happens on it
    if (it.act) { byId('dialog').classList.add('busy'); byId('dialog').classList.remove('done'); this.wait = runAction(it.act, false) || 0; if (!this.wait) this.next(); return; }
    const who = (it.who && STORY.speakers[it.who]) || '';
    this.show(true); byId('dialog').classList.remove('busy'); byId('dialog').classList.toggle('narrator', !who);
    byId('dialog-who').textContent = who; this.portrait(who ? it.who : null, it.mood || (who && moodOf(it.who, it.text)));
    this.full = fmt(it.text); this.shown = reduceMotion ? this.full.length : 0; this.typing = !reduceMotion;
    byId('dialog-line').textContent = this.full.slice(0, this.shown);
    byId('dialog').classList.toggle('done', !this.typing);
  },
  portrait(who, mood) {
    const el = byId('dialog-face'), box = byId('dialog'), has = !!who && (who === 'echo' || who === 'night' || !!FACE_LAYOUT[who === 'arno_statue' ? 'arno' : who]); this.mood = mood || 'calm';
    if (box.classList.contains('faced') !== has) { box.classList.toggle('faced', has); fit(); }
    if (has && this.face !== who) { this.t = 0; box.style.setProperty('--who', FACE_COLOR[who] || ''); el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); }
    this.face = has ? who : null; this.paint();
  },
  paint() { if (this.face) drawFace(byId('dialog-face').getContext('2d'), this.face, reduceMotion ? 30 : this.t, { talk: this.typing && !reduceMotion, mood: this.mood, form: this.nightForm() }); },
  nightForm() { const e = G.enemies.find(q => q.type === 'night' && !q.dead); return e ? e.form : null; }, // once it is beaten: the wick's own shape in the dark
  tick() {
    if (!this.active) return;
    this.t++; if (!reduceMotion && !byId('dialog').hidden && this.t % 2 === 0) this.paint();
    if (this.wait > 0) { if (--this.wait === 0) this.next(); return; }
    if (!this.typing) return;
    this.shown += 0.6;
    if (this.shown >= this.full.length) { this.shown = this.full.length; this.typing = false; byId('dialog').classList.add('done'); }
    byId('dialog-line').textContent = this.full.slice(0, Math.floor(this.shown));
  },
  advance() {
    if (!this.active || this.wait > 0) return;
    if (this.typing) { this.typing = false; this.shown = this.full.length; byId('dialog-line').textContent = this.full; byId('dialog').classList.add('done'); return; }
    this.next();
  },
  // skipping still plays every beat, instantly, so the world ends up in the same state
  skip() {
    if (!this.active) return;
    for (let k = Math.max(0, this.i); k < this.seq.length; k++) if (this.seq[k].act) runAction(this.seq[k].act, true);
    this.wait = 0; this.finish();
  },
  finish() { this.active = false; this.show(false); const cb = this.onDone; this.onDone = null; if (cb) cb(); },
  cancel() { this.active = false; this.onDone = null; this.seq = []; this.wait = 0; this.show(false); }
};

// ---- whispers: translucent lines that rise over a head and fade in two or three seconds ----
const Whispers = { list: [] };
function whisper(text, opts = {}) {
  const box = byId('whispers'); if (!box || !text) return;
  const el = document.createElement('div'); el.className = 'whisper ' + (opts.kind || 'memory'); el.textContent = text;
  box.appendChild(el);
  const w = { el, follow: opts.follow || null, at: opts.at || null, screen: !!opts.screen, t: 0, life: opts.life || 180, rise: 0 };
  for (const o of Whispers.list) if ((o.follow && o.follow === w.follow) || (o.at && w.at && Math.abs(o.at.x - w.at.x) < 40)) o.life = Math.min(o.life, o.t + 20);
  Whispers.list.push(w);
  Sfx.play('whisper');
}
function updateWhispers() {
  if (!Whispers.list.length) return;
  const bw = byId('whispers').clientWidth || 1, half = Whispers.list.map(w => w.el.offsetWidth / 2); // read every size first, then write
  Whispers.list.forEach((w, i) => {
    w.t++; w.rise += 0.1;
    let x, y;
    if (w.follow) { x = w.follow.cx; y = w.follow.y - 6; } else if (w.at) { x = w.at.x; y = w.at.y; } else { x = G.camX + VW / 2; y = G.camY + VH * 0.42; }
    if (w.screen) { x += G.camX; y += G.camY; }
    const a = Math.min(1, w.t / 15, (w.life - w.t) / 45);
    const px = (x - G.camX) / VW * bw; // over the head, but never past the edge of the stage
    w.el.style.left = (half[i] * 2 + 8 < bw ? clamp(px, half[i] + 4, bw - half[i] - 4) : bw / 2).toFixed(1) + 'px';
    w.el.style.top = (clamp(y - G.camY - w.rise, 14, VH - 8) / VH * 100).toFixed(2) + '%';
    w.el.style.opacity = Math.max(0, a).toFixed(3);
    if (w.t >= w.life) { w.el.remove(); w.dead = true; }
  });
  if (Whispers.list.some(w => w.dead)) Whispers.list = Whispers.list.filter(w => !w.dead);
}
function clearWhispers() { for (const w of Whispers.list) w.el.remove(); Whispers.list = []; }

// ---- title cards ----
function banner(title, line) {
  const el = byId('banner');
  byId('banner-title').textContent = title; byId('banner-line').textContent = line || '';
  clearTimeout(banner.t); el.hidden = false; el.classList.remove('out'); void el.offsetWidth; el.classList.add('in');
  banner.t = setTimeout(() => { el.classList.add('out'); banner.t = setTimeout(() => { el.hidden = true; }, 700); }, 3600);
}
function hideBanner() { clearTimeout(banner.t); byId('banner').hidden = true; }
