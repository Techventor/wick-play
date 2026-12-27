'use strict';
// ---- 八音盒: the music ----
// Every place and every keeper has a tune of its own (tunes.js), and all of them are played by a small orchestra around the
// music box. What it plays follows the game: bass and drums come in when the shadows are close, the forest drips harder in the
// rain, the tower fills up as the wick climbs, the tide has a heartbeat. Every keeper who walks with the wick (分火) adds an
// instrument of their own; when the flame burns low (under a quarter), only the music box is left, thin and alone.
// Notes are scheduled a little ahead on the Web Audio clock, from the frame loop (Music.update).
const MUSIC_QUIET = ['loading', 'intro', 'rewind']; // the opening myth and the ash rewinding have sounds of their own
const MUSIC_RATE = 44100;

// ---- the instruments: short recordings the game makes for itself, once, the first time it runs ----
// a struck tone: a sine that fades (by recurrence, so that it costs next to nothing)
function ringTone(d, f, amp, decay) {
  const w = 2 * Math.PI * f / MUSIC_RATE; if (w > 2.6) return;
  const r = Math.exp(-1 / (decay * MUSIC_RATE)), a = 2 * r * Math.cos(w), b = r * r;
  let y1 = 0, y2 = -amp * Math.sin(w) / r;
  for (let i = 1; i < d.length; i++) { const y = a * y1 - b * y2; d[i] += y; y2 = y1; y1 = y; }
}
// a held tone that loops without a seam: every partial fits a whole number of times into the loop
function holdTone(d, parts) {
  for (const [f, amp] of parts) {
    const w = 2 * Math.PI * f / MUSIC_RATE; if (w > 2.6) continue;
    const a = 2 * Math.cos(w), ph = 6.283 * hash(Math.round(f * 2), 41); let y1 = amp * Math.sin(ph - w), y2 = amp * Math.sin(ph - 2 * w);
    for (let i = 0; i < d.length; i++) { const y = a * y1 - y2; d[i] += y; y2 = y1; y1 = y; }
  }
}
// the partials of a few voices a hair apart
const voicesOf = (f, apart, n, amp) => apart.flatMap(x => Array.from({ length: n }, (_, i) => [(i + 1) * (f + x), amp(i + 1, (i + 1) * f)]));
function puffTone(d, amp, decay, lo, hi) { // a puff of noise between two brightnesses (one-pole filters: 0 dark … 1 bright)
  let a = 0, b = 0;
  for (let i = 0; i < d.length; i++) { const e = amp * Math.min(1, i / 60) * Math.exp(-i / (decay * MUSIC_RATE)); if (e < 1e-5 && i > 200) break; a += hi * (Math.random() * 2 - 1 - a); b += lo * (a - b); d[i] += (a - b) * e; }
}
function skinTone(d, f0, f1, fall, amp, decay) { // a skin that is struck: the pitch drops as it sounds
  let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / MUSIC_RATE; ph += 2 * Math.PI * (f1 + (f0 - f1) * Math.exp(-t / fall)) / MUSIC_RATE; d[i] += Math.sin(ph) * amp * Math.min(1, i / 40) * Math.exp(-t / decay); }
}
// roots: the notes that are recorded (the others are played from the nearest one). hold: it sings as long as the note lasts,
// looping from there, and rises over `att` seconds; otherwise it is struck and fades by itself. vol: to make them equally loud.
// make fills the recording and returns the pitch it really has, if that is not quite the one asked for.
const INST = {
  box: { roots: [57, 69, 76, 83, 90], len: 2.2, vol: 0.67, make(d, f) { ringTone(d, f, 1, 0.75); ringTone(d, f * 2, 0.12, 0.45); ringTone(d, f * 3, 0.13, 0.2); ringTone(d, f * 6.27, 0.05 * Math.min(1, 700 / f), 0.04); } },
  harp: { roots: [40, 47, 54, 61, 68, 75], len: 2.4, vol: 1.5, make(d, f) { // a plucked string: a burst of noise going round and round, a little duller every time
    const N = Math.max(8, Math.round(MUSIC_RATE / f - 0.5)), damp = Math.pow(10, -3 / (f * 2.6)), skip = 6 * N, x = new Float32Array(d.length + skip), seed = []; let lp = 0;
    for (let i = 0; i < N; i++) { lp += clamp(f / 500, 0.18, 0.4) * (Math.random() * 2 - 1 - lp); seed.push(lp); } // a thick string is a duller one
    const dc = seed.reduce((a, b) => a + b, 0) / N;
    for (let i = 0; i < N; i++) x[i] = (seed[i] - dc) - 0.8 * (seed[(i + Math.round(N * 0.82)) % N] - dc); // plucked near one end
    for (let i = N + 1; i < x.length; i++) x[i] += damp * 0.5 * (x[i - N] + x[i - N - 1]);
    for (let i = 0; i < d.length; i++) d[i] = x[i + skip] * Math.min(1, i / 60); // the first few rounds are all noise: leave them out
    return MUSIC_RATE / (N + 0.5); } },
  kal: { roots: [55, 62, 69, 76, 83], len: 1.3, vol: 0.96, make(d, f) { ringTone(d, f, 1, 0.36); ringTone(d, f * 2, 0.07, 0.16); ringTone(d, f * 5.4, 0.08, 0.045); puffTone(d, 0.3, 0.006, 0.05, 0.3); } },
  glass: { roots: [64, 71, 78, 85], len: 2.6, vol: 0.7, soft: 0.006, make(d, f) { ringTone(d, f, 1, 1.0); ringTone(d, f * 2, 0.1, 0.6); ringTone(d, f * 2.76, 0.1, 0.3); ringTone(d, f * 5.4, 0.03, 0.1); } },
  bell: { roots: [48, 57, 66], len: 4, vol: 1.2, make(d, f) { for (const [r, a, t] of [[0.5, 0.3, 2.6], [1, 0.9, 1.9], [1.19, 0.3, 1.2], [1.5, 0.2, 1], [2, 0.42, 1], [2.66, 0.14, 0.5], [3.01, 0.1, 0.35], [4.1, 0.05, 0.16]]) ringTone(d, f * r, a, t); } },
  bass: { roots: [33, 40, 47], len: 1.5, vol: 1.5, make(d, f) { [1, 0.9, 0.62, 0.4, 0.24, 0.14, 0.08].forEach((a, i) => ringTone(d, f * (i + 1), a, 0.62 / (1 + i * 0.55))); puffTone(d, 0.4, 0.008, 0.02, 0.2); } }, // plenty of overtones: small speakers cannot give the low note itself
  // these sing
  flute: { roots: [67, 74, 81], len: 2.35, hold: 0.35, att: 0.06, rel: 0.16, vol: 0.48, make(d, f0) { // straight at first, then with a slow shake
    const f = Math.round(f0), n0 = Math.round(0.35 * MUSIC_RATE), shake = f * 0.0045 / 5; let a = 0, b = 0;
    for (let i = 0; i < d.length; i++) {
      const p = 2 * Math.PI * f * i / MUSIC_RATE + (i > n0 ? shake * Math.sin(2 * Math.PI * 5 * (i - n0) / MUSIC_RATE) : 0);
      a += 0.22 * (Math.random() * 2 - 1 - a); b += 0.05 * (a - b);
      d[i] = Math.sin(p) + 0.16 * Math.sin(2 * p) + 0.07 * Math.sin(3 * p) + (a - b) * 0.05;
    }
    return f; } },
  reed: { roots: [57, 64, 71, 78], len: 1, hold: 0, att: 0.025, rel: 0.09, vol: 0.74, make(d, f0) { const f = Math.round(f0); holdTone(d, voicesOf(f, [0, 2], 9, (k, hz) => (k % 2 ? 1 : 0.55) / k * Math.exp(-hz / 3800))); return f + 1; } },
  choir: { roots: [48, 55, 62, 69, 76], len: 2, hold: 0, att: 0.16, rel: 0.4, vol: 0.95, make(d, f0) { // a dark "oo", from five throats
    const f = Math.round(f0 * 2) / 2, mouth = hz => 0.35 + Math.exp(-Math.pow((hz - 420) / 260, 2)) + 0.5 * Math.exp(-Math.pow((hz - 850) / 220, 2));
    holdTone(d, voicesOf(f, [-1, -0.5, 0, 1], 10, (k, hz) => mouth(hz) / k)); return f; } },
  pad: { roots: [48, 55, 62, 69], len: 2, hold: 0, att: 0.4, rel: 0.7, vol: 0.78, make(d, f0) { const f = Math.round(f0 * 2) / 2; holdTone(d, voicesOf(f, [-1, 0, 0.5], 8, (k, hz) => Math.exp(-hz / 1100) / k)); return f; } },
  glasspad: { roots: [55, 62, 69, 76], len: 2, hold: 0, att: 0.5, rel: 0.9, vol: 0.68, make(d, f0) { const f = Math.round(f0 * 2) / 2; holdTone(d, [[f, 1], [f + 0.5, 0.7], [2 * f, 0.22], [2 * f + 1, 0.16], [3 * f, 0.05]]); return f; } },
  // the drums, by the letters the patterns use
  k: { len: 0.35, vol: 1.6, make(d) { skinTone(d, 170, 60, 0.03, 1, 0.1); skinTone(d, 340, 190, 0.01, 0.4, 0.035); puffTone(d, 0.4, 0.005, 0.08, 0.5); } },
  t: { len: 1, vol: 1.4, make(d) { skinTone(d, 190, 86, 0.045, 1, 0.22); skinTone(d, 250, 168, 0.03, 0.4, 0.11); puffTone(d, 0.9, 0.025, 0.03, 0.25); } }, // a big low drum
  s: { len: 0.14, vol: 0.67, make(d) { puffTone(d, 1, 0.028, 0.35, 0.95); } },                                         // matches shaken in their box
  b: { len: 0.3, vol: 0.85, make(d) { puffTone(d, 1, 0.06, 0.12, 0.38); skinTone(d, 230, 170, 0.02, 0.25, 0.04); } },    // a brush
  w: { len: 0.12, vol: 0.65, make(d) { ringTone(d, 1250, 1, 0.016); ringTone(d, 1870, 0.5, 0.01); } },                  // tick
  o: { len: 0.14, vol: 0.65, make(d) { ringTone(d, 830, 1, 0.02); ringTone(d, 1240, 0.45, 0.012); } },                 // tock
  c: { len: 1.4, vol: 0.16, make(d) { ringTone(d, 2960, 1, 0.4); ringTone(d, 4430, 0.6, 0.25); ringTone(d, 6210, 0.3, 0.12); } }, // a small triangle
  h: { len: 0.4, vol: 1.6, make(d) { skinTone(d, 130, 66, 0.03, 1, 0.08); skinTone(d, 220, 130, 0.02, 0.35, 0.04); } }                 // a heart
};

// ---- the parts ----
const STEMS = ['lead', 'harp', 'pad', 'bass', 'drum', 'beat', 'clock', 'mates', 'drops', 'pulse'];
const STEM_VOL = { lead: 0.082, harp: 0.062, pad: 0.045, bass: 0.075, drum: 0.13, beat: 0.105, clock: 0.095, mates: 0.06, drops: 0.052, pulse: 0.1 };
const STEM_WET = { lead: 0.34, harp: 0.3, pad: 0.3, bass: 0.05, drum: 0.12, beat: 0.12, clock: 0.3, mates: 0.34, drops: 0.5, pulse: 0.04 }; // how much of it the room gives back
const STEM_PAN = { harp: -0.28, drum: 0.16, clock: 0.3, mates: 0.24, drops: -0.1 };
const DRUM_LOUD = { X: 1, x: 0.7, '-': 0.32 };
const PLACE_TUNE = ['altar', 'town', 'forest', 'lake', 'tower'];
// one instrument for each keeper who can walk with the wick, in whatever tune is playing
const MUSIC_TRACKS = {
  // 赫尔: slow steps under the tune, like a lamplighter on his round
  lamplighter(m, d, B, s, t) {
    const beat = d.S.bar === 12 ? 4 : 8, v = B.v[Math.floor(s * B.v.length / d.S.bar)];
    if (s === 0) m.note(d, 'mates', 'reed', v[0] - 12, t, 0.34, 0.75);
    else if (s % beat === 0) for (const n of v.slice(1, 3)) m.note(d, 'mates', 'reed', n, t, 0.16, 0.42);
  },
  // 缪拉: drops of rain between the notes, high and quick, now and then one missing
  rain_weaver(m, d, B, s, t) {
    if ((s % 4 !== 2 && s % 8 !== 5) || hash(d.count, 31) < 0.28) return;
    m.note(d, 'mates', 'kal', chordNote(B.v[0], Math.floor(hash(d.count, 7) * 4)) + 24, t + 0.015, 0.3, 0.5);
  },
  // 维恩: a glassy chord, broken upwards, at the start of every bar
  mirror_smith(m, d, B, s, t) {
    if (!s) for (let i = 0; i < 4; i++) m.note(d, 'mates', 'glass', chordNote(B.v[0], i) + 12, t + i * 0.055, 1.4, 0.4 - i * 0.05);
  }
};

const Music = {
  deck: null, on: false, heat: 0, beats: [], // (beats: when the last few quarter notes sound, on the audio clock: weapons.js, Beat)
  kit: new Map(), scores: {}, places: {}, room: null, queue: null,
  get out() { return this.deck && this.deck.out; },
  get name() { return this.deck && this.deck.name; },
  low() { const R = G.run; return !!R && !['title', 'save', 'mode', 'shop'].includes(G.state) && R.flame_hp < R.flame_max * 0.25; },
  // which keepers play along right now
  layers() {
    const R = G.run;
    if (!R || G.state === 'title' || G.state === 'save' || G.state === 'mode' || this.low()) return [];
    return R.companions.filter(k => MUSIC_TRACKS[k]);
  },
  // which tune belongs here
  song() {
    const R = G.run, st = G.state, L = G.level;
    if (!R || st === 'title' || st === 'save' || st === 'mode' || (st === 'book' && this.name === 'title')) return 'title';
    if (G.fin || st === 'ending') return 'epilogue';
    if (st === 'shop') return 'shop';
    if (st === 'choice') return 'vigil';
    const boss = this.boss();
    if (boss) return TUNES[boss.type] && (st !== 'talk' || this.name === boss.type) ? boss.type : 'vigil';
    if (L && (L.boss || L.summit)) return 'vigil';
    return R.kind === 'treasure' ? 'treasure' : PLACE_TUNE[R.chapter] || 'town';
  },
  boss: () => G.enemies.find(e => e.boss && !e.dead),
  // how much is going on around the wick: 0 a quiet street … 1 the thick of it
  tension() {
    const p = G.player, R = G.run, boss = this.boss(); if (!p || !R || G.state !== 'play') return 0;
    if (boss) return 0.8 + 0.1 * (boss.turns || 0);
    let n = 0; for (const e of G.enemies) if (!e.dead && !e.friendly && !e.harmless && !e.hidden && Math.abs(e.cx - p.cx) < 190 && Math.abs(e.y - p.y) < 110) n += e.elite ? 2 : 1;
    const h = (n ? 0.3 + 0.16 * n : 0) + (p.combo > 1 ? 0.25 : 0);
    return Math.min(1, Math.max(h, G.tide ? 0.45 : 0, R.kind === 'treasure' ? 0.6 : 0));
  },
  // the pace: the tide hurries it, and a boss with every third he loses; a flame burning low drags it
  pace() {
    const boss = this.boss();
    return (G.tide ? 1.1 : 1) * (boss ? 1 + 0.035 * (boss.turns || 0) : 1) * (this.low() && !boss ? 0.92 : 1);
  },
  update() {
    const c = Sfx.ctx, awake = !!c && c.state === 'running' && !Sfx.muted;
    if (awake) this.prepare();
    if (!awake || MUSIC_QUIET.includes(G.state) || G.fin?.id === 'dawn_zero') { if (this.on) this.stop(); return; }
    const name = this.song(), now = this.tension();
    this.heat += (now - this.heat) * (now > this.heat ? 0.05 : 0.008); // it comes in quickly, and goes slowly
    if (!this.on || this.name !== name) this.start(c, name);
    const d = this.deck;
    if (d.next < c.currentTime) d.next = c.currentTime + 0.05; // back from a hidden tab: no rush of missed notes
    this.mix(d);
    while (d.next < c.currentTime + 0.3) this.advance(d);
  },
  // one sixteenth: play it, and move on
  advance(d) {
    const step = 15 / (d.S.bpm * this.pace());
    if (d.step % 4 === 0) { this.beats.push(d.next); if (this.beats.length > 8) this.beats.shift(); }
    this.play(d, d.bars[d.bar], d.step, d.next, step);
    d.next += step; d.count++;
    if (++d.step < d.S.bar) return;
    d.step = 0; if (++d.bar >= d.bars.length) { d.bar = 0; d.pass++; }
    if (d.bars[d.bar].first) this.places[d.name] = d.bar; // coming back to this place later, it goes on from this section
  },
  start(c, name) {
    const S = TUNES[name], bars = this.scores[name] || (this.scores[name] = layOut(name)), to = Sfx.box?.context === c ? Sfx.box : c.destination; // offline tests have their own destination
    if (this.deck) this.drop(this.deck, S.fight ? 0.12 : 0.8);
    if (!this.room || this.room.context !== c) { this.room = c.createConvolver(); this.room.buffer = this.roomSound(c.sampleRate); this.room.connect(to); }
    const d = this.deck = { name, S, bars, bar: S.fight ? 0 : this.places[name] || 0, step: 0, pass: 0, count: 0, busy: 0, next: c.currentTime + (S.fight ? 0.06 : 0.3), out: c.createGain(), wet: c.createGain(), stem: {}, gain: {} };
    d.out.connect(to); d.wet.connect(this.room);
    for (const g of [d.out, d.wet]) { g.gain.setValueAtTime(0.0001, c.currentTime); g.gain.exponentialRampToValueAtTime(1, c.currentTime + (S.fight ? 0.05 : 0.7)); }
    for (const k of STEMS) {
      const s = d.stem[k] = c.createGain(), w = c.createGain(); s.gain.value = 0; w.gain.value = STEM_WET[k];
      let from = s; if (STEM_PAN[k] && c.createStereoPanner) { from = c.createStereoPanner(); from.pan.value = STEM_PAN[k]; s.connect(from); }
      from.connect(d.out); from.connect(w); w.connect(d.wet);
    }
    this.on = true; this.mix(d, true);
  },
  drop(d, time) {
    const c = d.out.context;
    for (const g of [d.out, d.wet]) { g.gain.cancelScheduledValues(c.currentTime); g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + time); }
    setTimeout(() => { d.out.disconnect(); d.wet.disconnect(); }, time * 1000 + 300);
  },
  stop() { if (this.deck) this.drop(this.deck, 0.4); this.on = false; this.deck = null; },
  // how loud every part is right now
  mix(d, now) {
    const S = d.S, R = G.run, L = G.level, h = this.heat, on = S.stems.split(' '), play = G.state === 'play';
    const up = d.name === 'tower' && L && L.vertical && G.player ? clamp(1 - G.player.y / (L.h * T), 0, 1) : null; // how far up the tower
    const g = { lead: 1, harp: 0.85 + 0.15 * h, pad: (S.pad || 0) * (0.8 + 0.2 * h), bass: 0.6 + 0.4 * h, drum: 0.45 + 0.55 * h, beat: clamp((h - 0.25) / 0.45, 0, 1), clock: 1, mates: 0, drops: 0, pulse: 0 };
    for (const k of STEMS) if (!on.includes(k)) g[k] = 0;
    if (S.fight) { g.drum = 1; g.bass = 1; g.beat = 0.75 + 0.25 * h; }
    if (up != null) { g.pad *= clamp(up * 3 - 0.3, 0, 1); g.harp *= 0.6 + 0.4 * up; g.bass *= 0.7 + 0.3 * up; g.beat = Math.max(g.beat, clamp((up - 0.55) * 2, 0, 0.7)); }
    if (R && R.kind === 'night' && play && !S.fight) { g.drum = 0; g.harp *= 0.6; g.lead *= 0.85; } // 无月之夜
    if (R && R.route === 'devour') { g.harp *= 0.75; g.bass *= 1.15; } // 吞火: hollow, and heavier
    if (!play && !['title', 'save', 'mode', 'shop', 'ending'].includes(G.state)) { g.beat = 0; g.drum *= 0.5; }
    if ((d.name === 'forest' || d.name === 'myra') && G.rain) g.drops = 0.25 + 0.75 * G.rain.k;
    if (this.layers().length) g.mates = 1;
    if (G.tide && G.player) g.pulse = clamp((300 - tideGap(G.tide, G.player)) / 200, 0.2, 1); // the closer it is, the louder its heart
    if (this.low()) { for (const k of STEMS) g[k] = 0; g.lead = 0.9; }
    if (G.hush > 0 && play) for (const k of STEMS) g[k] *= 0.25; // it steps back while a 顽影 plays its own notes
    for (const k of STEMS) {
      const v = Math.round(g[k] * 20) / 20 * STEM_VOL[k], P = d.stem[k].gain, was = d.gain[k] || 0; d.gain[k] = v;
      if (now) P.value = v; else Sfx.fade(P, v, v > was ? 0.12 : 0.5);
    }
  },
  play(d, B, s, t, step) {
    const S = d.S, part = Math.floor(s * B.v.length / S.bar), v = B.v[part], low = this.low(), on = k => d.gain[k] > 0;
    if (!s) d.busy = !S.fight && this.heat > 0.6 ? 1 : B.alt; // the livelier pattern when it gets hot, from the next bar on
    const of = pats => pats[d.busy % pats.length];
    if (S.swing) t += s % 4 === 2 ? S.swing * step * 2 : s % 2 ? S.swing * step : 0;
    if (B.lead[s]) this.sing(d, B, B.lead[s], s, t, step, low);
    if (low || B.alone) return;
    if (on('harp')) {
      const ch = (S.mirror ? S.harp[B.b % 2] : of(S.harp))[s], len = (S.harpShort ? 1.6 : 7) * step, oct = S.harpOct || 0, I = S.harpOn || 'harp';
      if (ch === 'C') for (const n of v) this.note(d, 'harp', I, n + oct, t, len, 0.5);
      else if (ch !== '.') this.note(d, 'harp', I, chordNote(v, +ch) + oct, t + 0.007 * hash(d.count, 17), len, (s % 4 ? 0.62 : 0.85) + 0.12 * hash(d.count, 3));
    }
    if (on('pad') && s % (S.bar / B.v.length) === 0) {
      const dark = G.run && G.run.route === 'devour', len = step * S.bar / B.v.length;
      for (const n of v) this.note(d, 'pad', S.padOn || 'pad', n, t, len, dark ? 0.55 : 0.8);
      if (dark) this.note(d, 'pad', 'choir', v[0] - 12, t, len, 0.8); // 吞火: a low voice under everything
    }
    for (const k of this.layers()) MUSIC_TRACKS[k](this, d, B, s, t);
    if (on('drops') && hash(d.count, 77) < 0.1 + 0.3 * d.gain.drops / STEM_VOL.drops) this.note(d, 'drops', 'kal', chordNote(v, Math.floor(hash(d.count, 5) * 6)) + 24, t + 0.02 * hash(d.count, 9), 0.25, 0.4 + 0.5 * hash(d.count, 11));
    if (on('clock')) for (const k in S.clock) this.hit(d, 'clock', k, S.clock[k][s], t);
    if (S.chime && s === 0 && B.b % S.chime === 0) this.note(d, S.clock ? 'clock' : 'drum', 'bell', 48 + B.ch[0].root, t, 3, S.clock ? 0.9 : 0.5);
    if (on('pulse') && (s === 0 || s === 3)) this.hit(d, 'pulse', 'h', s ? 'x' : 'X', t);
    if (B.bare && !(S.fight && this.heat > 0.9)) return;
    if (on('bass')) this.walk(d, B, of(S.bass), s, t, step, B.ch[part].root);
    if (on('drum')) for (const k in S.drum) this.hit(d, 'drum', k, S.drum[k][s], t);
    if (on('beat')) for (const k in S.beat) this.hit(d, 'beat', k, S.beat[k][s], t);
    if (on('beat') && B.b === B.of - 1 && s >= S.bar - 4) this.hit(d, 'beat', 'b', s === S.bar - 1 ? 'X' : '-', t); // a fill leads into the next section
  },
  walk(d, B, pat, s, t, step, pc) { // the bass
    const ch = pat[s]; if (ch === '.') return;
    const down = x => 36 + (x + 12) % 12, root = down(pc), to = down(d.bars[(d.bar + 1) % d.bars.length].ch[0].root); // 'a': a step towards the next root
    const n = ch === '0' ? root : ch === '1' ? (root > 41 ? root - 5 : root + 7) : ch === '2' ? root + 12 : to + (to > root ? -1 : 2);
    let len = 1; while (s + len < pat.length && pat[s + len] === '.') len++;
    this.note(d, 'bass', 'bass', n, t, Math.min(len * step * 0.92, 1.3), ch === 'a' ? 0.7 : 0.95);
  },
  hit(d, stem, k, ch, t) { const v = DRUM_LOUD[ch]; if (v) this.note(d, stem, k, 0, t, 9, v * (0.92 + 0.16 * hash(d.count, 13))); },
  // the melody. The second time round it is not quite the same: a grace note here, another voice there
  sing(d, B, note, s, t, step, low) {
    const S = d.S, on = low || d.name === 'title' ? 'box' : B.sing, dur = note.d * step, under = S.echo && G.player && G.player.gdir === -1; // inside the reflection the tune lies an octave lower, and its echo is louder
    const n = note.n + (on !== B.sing && note.n < 64 ? 12 : 0) - (under && on !== 'flute' ? 12 : 0);
    const loud = (0.88 + 0.12 * Math.sin(Math.PI * (B.b + s / S.bar) / B.of)) * (s === 0 ? 1 : s % 4 === 0 ? 0.9 : 0.8); // every phrase swells a little
    let at = t;
    if (!low && note.d >= 6 && (d.pass || B.alt) && hash(d.count, 21) < 0.4) { this.note(d, 'lead', on, this.neighbour(S, n), t, 0.09, loud * 0.55); at += 0.075; }
    this.note(d, 'lead', on, n, at, dur * (INST[on].hold == null ? 1.25 : 0.95), loud);
    if (low) return;
    const high = n + 12 > 91 ? n : n + 12;
    if (B.octave || (d.pass % 2 && on !== 'box' && !B.bare)) this.note(d, 'lead', 'box', high, at, dur, loud * 0.4);
    if (G.run && G.run.route === 'keep' && on !== 'glass' && d.name !== 'title') this.note(d, 'lead', 'glass', n, at + 0.012, dur, loud * 0.28); // 守火: a clear edge on every note
    if (S.echo) this.note(d, 'lead', 'glass', high, at + S.echo * step, dur, loud * (under ? 0.5 : 0.22)); // 镜湖 gives it back
  },
  // the game plays along, in tune: whatever bar is sounding, these are notes of its chord
  chord() { const d = this.deck; if (!this.on || !d) return null; const B = d.bars[d.bar]; return B.v[Math.min(B.v.length - 1, Math.floor(d.step * B.v.length / d.S.bar))]; },
  // the n-th stomp of a chain: one note higher every time
  chime(n) { const v = !Demo.on && this.chord(); if (v) this.note(this.deck, 'lead', 'box', chordNote(v, Math.min(n - 1, 7)) + 12, this.deck.out.context.currentTime, 0.6, 0.8); },
  // a lamp is lit: the whole chord, quickly from below
  strum() { const v = !Demo.on && this.chord(); if (v) for (let i = 0; i < 6; i++) this.note(this.deck, 'lead', 'harp', chordNote(v, i) + 12, this.deck.out.context.currentTime + i * 0.045, 1.6, 0.55 - i * 0.04); },
  // the four notes every tune here grows from (5 1 2 ♭3), in the minor that belongs to the tune now playing: the bells of 学钟 (toys.js)
  motif() {
    const S = this.deck ? this.deck.S : TUNES.town, r = pcOf(S.root), pcs = S.scale.split(' ').map(pcOf), m = 62 + ((pcs.includes((r + 3) % 12) ? r : r + 9) - 62 % 12 + 12) % 12;
    return [m - 5, m, m + 2, m + 3];
  },
  // a note that belongs to the game and not to the tune: it goes out with the effects, so it is heard with the music turned down
  solo(inst, midi, vel = 1, dur = 1.5) {
    const c = Sfx.ctx; if (!c || c.state !== 'running' || Sfx.muted || Demo.on) return;
    if (!this.own || this.own.context !== c) { this.own = c.createGain(); this.own.gain.value = 0.075; this.own.connect(Sfx.bus.effects); } // as loud as the shield's chime, the loudest of the effects
    this.note({ out: this.own, stem: { solo: this.own } }, 'solo', inst, midi, c.currentTime + 0.005, dur, vel);
  },
  neighbour(S, n) { const pcs = S.scale.split(' ').map(pcOf); for (let k = n + 1; k < n + 5; k++) if (pcs.includes(k % 12)) return k; return n + 2; }, // the next note of the scale above
  // one note of one instrument
  note(d, stem, inst, midi, t, dur, vel) {
    const c = d.out.context, I = INST[inst], sm = this.sample(inst, midi), src = c.createBufferSource(), g = c.createGain(), v = vel * I.vol, rises = I.hold != null || I.soft;
    g.gain.value = rises ? 0 : v; // set now, not only at t: the first sample can come a hair before the event, and would click
    src.buffer = sm.buffer; if (midi) src.playbackRate.value = freqOf(midi) / sm.f;
    if (I.hold != null) { // it sings: rises, holds, lets go
      const up = Math.min(I.att, dur * 0.5), end = t + Math.max(up, dur);
      src.loop = true; src.loopStart = I.hold; src.loopEnd = I.len;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + up); g.gain.setValueAtTime(v, end); g.gain.setTargetAtTime(0, end, I.rel / 3);
      src.start(t); src.stop(end + I.rel * 2.4);
    } else { // it is struck: it fades by itself, a little sooner if the note is short
      const end = t + Math.max(0.05, dur);
      if (I.soft) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + I.soft); }
      src.start(t); if (midi && dur < I.len) { g.gain.setTargetAtTime(0, end, 0.09); src.stop(end + 0.6); }
    }
    src.connect(g); g.connect(d.stem[stem]);
    src.onended = () => g.disconnect();
  },
  // the recording nearest to a note, made now if it is not there yet
  sample(inst, midi) {
    const I = INST[inst], root = I.roots ? I.roots.reduce((b, r) => (Math.abs(r - midi) < Math.abs(b - midi) ? r : b)) : 0, key = inst + root;
    let s = this.kit.get(key);
    if (!s) {
      const d = new Float32Array(Math.round(I.len * MUSIC_RATE)), f = root ? freqOf(root) : 0, real = I.make(d, f) || f;
      let peak = 0; for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
      const out = I.hold == null ? Math.round(0.02 * MUSIC_RATE) : 0; // no click at the end of a recording
      for (let i = 0; i < d.length; i++) d[i] *= (out && i > d.length - out ? (d.length - i) / out : 1) / (peak || 1);
      const buffer = new AudioBuffer({ length: d.length, numberOfChannels: 1, sampleRate: MUSIC_RATE }); buffer.copyToChannel(d, 0);
      s = { buffer, f: real }; this.kit.set(key, s);
    }
    return s;
  },
  // one recording a frame until they are all there, so that nothing stutters
  prepare() {
    if (!this.queue) this.queue = Object.keys(INST).flatMap(k => (INST[k].roots || [0]).map(r => [k, r]));
    const q = this.queue.shift(); if (q) this.sample(q[0], q[1]);
  },
  // the room it is played in: a second and a half of soft echo. Unlike the instruments, which are played at any speed, an echo
  // must be made at the rate of the player's own sound device (often 48000), or the browser throws it out
  roomSound(rate) {
    const n = Math.round(1.7 * rate), b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: rate }), q = MUSIC_RATE / rate;
    for (let ch = 0; ch < 2; ch++) {
      const d = new Float32Array(n); let lp = 0;
      for (let i = 0; i < n; i++) { const t = i / rate; lp += (1 - Math.pow(0.94 - 0.5 * Math.exp(-t / 0.5), q)) * (Math.random() * 2 - 1 - lp); d[i] = t < 0.012 ? 0 : lp * Math.exp(-t / 0.36); }
      b.copyToChannel(d, ch);
    }
    return b;
  }
};
