'use strict';
// All time values in this table are milliseconds in effects.mp3: start, length, minimum interval.
// The silent gaps isolate the neighbouring cues even on decoders that keep MP3 encoder padding.
const CUES = {
  jump:          [   80,  232,  100],
  djump:         [  388,  412,  100],
  land:          [  876,  212,  140],
  landWood:      [ 1164,  172,  140],
  landIce:       [ 1412,  292,  140],
  dash:          [ 1780,  342,  105],
  fire:          [ 2198,  302,   88],
  hit:           [ 2576,  182,   82],
  stomp:         [ 2834,  352,  100],
  hurt:          [ 3262,  902,  230],
  boing:         [ 4240,  392,  108],
  boom:          [ 4708, 1572,  220],
  boss:          [ 6356, 2292,  350],
  block:         [ 8724,  482,  100],
  shield:        [ 9282,  782,  100],
  zap:           [10140,  322,  117],
  coin:          [10538,  272,   72],
  clink:         [10886,  362,  115],
  mark:          [11324,  252,  100],
  heal:          [11652, 1422,  185],
  perk:          [13150, 1452,  218],
  purify:        [14678, 1052,  125],
  lamp:          [15806,  562,  204],
  crumble:       [16444,  822,  195],
  shatter:       [17342, 1212,  210],
  turn:          [18630, 1252,  375],
  melt:          [19958,  782,  225],
  hiss:          [20816,  472,  450],
  whisper:       [21364,  812,  465],
  page:          [22252,  642,  130],
  match:         [22970,  882,  390],
  ignite:        [23928, 1382,  235],
  ashes:         [25386, 1912,  360],
  ember:         [27374,  552,  280],
  wave:          [28002, 2442,  350],
  seal_share:    [30520, 4542,  390],
  seal_devour:   [35138, 1912,  390],
  seal_keep:     [37126, 2782,  390],
  rewind:        [39984, 2572,  500],
  snuff:         [42632, 1392,  230],
  bell:          [44100, 2292,  285],
  greatBell:     [46468, 8302, 1200],
  drip:          [54846,  352,  331],
  wind:          [55274, 1552,  780],
  stop:          [56902,  712,  320],
  resume:        [57690, 1052,  330],
  drone:         [58818, 5702, 2800],
  scatter:       [64596, 4702,  650],
  dissolve:      [69374, 2552,  660],
  splash:        [72002, 1382,  360],
  threat:        [73460,  632,  260],
  glide:         [74168,  712,  880],
};
// Exact lengths between the matching overlaps, independent of MP3 padding and device sample rate.
const BED_SECONDS = { embers: 9.69, rain: 13.73, lake: 14.04, tower: 10.50, morning: 12.72 };
const MIX_DEFAULTS = { effects: 80, music: 70, ambience: 70 };
const VARIED = new Set(['jump', 'land', 'landWood', 'landIce', 'coin', 'hit', 'fire', 'stomp', 'melt', 'hiss', 'page', 'crumble']);
const FOREGROUND = new Set(['hurt', 'shield', 'rewind', 'stop', 'resume', 'greatBell', 'threat', 'boss', 'ignite']);

const Sfx = {
  ctx: null, muted: Store.get('wick.muted', false), levels: { ...MIX_DEFAULTS },
  assets: new Map(), beds: new Map(), voices: new Set(), last: new Map(), takes: new Map(),
  targets: new WeakMap(), score: null, nextMix: 0,
  // Start fetching the two first files without holding up the opening or opening an audio device.
  prime(name) {
    if (this.assets.has(name)) return this.assets.get(name);
    const file = {};
    file.bytes = fetch('audio/' + name + '.mp3').then(r => {
      if (!r.ok) throw Error('HTTP ' + r.status);
      return r.arrayBuffer();
    }).catch(e => { console.warn('Wick audio:', name, e); return null; });
    this.assets.set(name, file);
    return file;
  },
  load(name) {
    const file = this.prime(name);
    if (!file.ready) {
      const c = this.ctx;
      file.ready = file.bytes.then(bytes => bytes && c.decodeAudioData(bytes))
        .catch(e => { console.warn('Wick audio:', name, e); return null; })
        .then(buffer => { file.bytes = null; file.buffer = buffer; return buffer; });
    }
    return file;
  },
  init() {
    if (this.muted || document.hidden) return;
    if (!this.ctx) {
      let c;
      try { c = new (window.AudioContext || window.webkitAudioContext)(); } catch (_) { return; }
      this.ctx = c;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -10; comp.knee.value = 6; comp.ratio.value = 8;
      comp.attack.value = 0.004; comp.release.value = 0.18;
      this.master = c.createGain(); this.master.gain.value = 0;
      comp.connect(this.master); this.master.connect(c.destination);
      // Soften repeated glass transients and music-box overtones without dulling the rain or the scores.
      const soften = (target, hz, db) => {
        const shelf = c.createBiquadFilter();
        shelf.type = 'highshelf'; shelf.frequency.value = hz; shelf.gain.value = db;
        shelf.connect(target); return shelf;
      };
      this.bus = {};
      for (const k of Object.keys(MIX_DEFAULTS)) {
        const b = this.bus[k] = c.createGain();
        b.gain.value = this.levels[k] / 100;
        b.connect(k === 'effects' ? soften(comp, 2800, -3.5) : comp);
      }
      this.box = c.createGain(); this.box.connect(soften(this.bus.music, 1700, -3));
      this.load('effects');
      c.onstatechange = () => this.syncButton();
      this.applyVolume();
    }
    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') this.ctx.resume().catch(() => {});
  },
  // Repeated frames with the same value must not restart an automation curve.
  fade(param, value, time = 0.08) {
    if (this.targets.get(param) === value) return;
    this.targets.set(param, value);
    param.setTargetAtTime(value, this.ctx.currentTime, time);
  },
  applyVolume() {
    if (!this.ctx) return;
    this.fade(this.master.gain, this.muted || document.hidden ? 0 : 0.82, 0.009);
    for (const k of Object.keys(this.bus)) this.fade(this.bus[k].gain, this.levels[k] / 100, 0.025);
  },
  syncButton() {
    const cine = document.getElementById('cine-sound');
    cine.textContent = this.muted || this.ctx?.state !== 'running' ? '开启声音' : '静音';
    document.getElementById('btn-mute').textContent = this.muted ? '静音：开' : '静音：关';
  },
  setMuted(value) {
    this.muted = value; Store.set('wick.muted', value);
    if (value) this.clearVoices();
    else this.init();
    this.applyVolume(); this.syncButton(); this.nextMix = 0;
  },
  configure(reset = false) {
    const stored = reset ? null : Store.get('wick.mix', null);
    for (const [k, fallback] of Object.entries(MIX_DEFAULTS)) {
      const input = document.getElementById('mix-' + k);
      this.levels[k] = Number.isFinite(stored?.[k]) ? clamp(stored[k], 0, 100) : fallback;
      input.value = this.levels[k]; input.nextElementSibling.textContent = input.value + '%';
      input.oninput = () => {
        this.levels[k] = +input.value; input.nextElementSibling.textContent = input.value + '%';
        Store.set('wick.mix', this.levels); this.applyVolume();
      };
    }
    if (reset) this.muted = false;
    this.applyVolume(); this.syncButton();
  },
  retire(v, time) {
    this.fade(v.gain.gain, 0, time);
    v.source.stop(this.ctx.currentTime + time * 6);
  },
  clearVoices() {
    for (const v of this.voices) this.retire(v, 0.014);
    this.voices.clear(); this.last.clear();
  },
  // x is in world coordinates. Sound variations do not consume the RNG used by the levels.
  play(name, x, volume = 1) {
    const c = this.ctx, cue = CUES[name];
    if (!cue || !c || this.muted || Demo.on || document.hidden || !this.levels.effects) return; // (Demo: the stages on the weapon cards are silent)
    const file = this.load('effects');
    if (!file.buffer) {
      // Never replay a burst of stale combat sounds after a slow download.
      if (FOREGROUND.has(name) || name === 'page') {
        const state = G.state, at = performance.now();
        file.ready.then(b => { if (b && G.state === state && performance.now() - at < 200) this.play(name, x, volume); });
      }
      return;
    }
    const [start, length, interval] = cue, now = c.currentTime;
    if (now - (this.last.get(name) ?? -Infinity) < interval / 1000) return;
    const dx = x == null ? 0 : (x - G.camX - VW / 2) / (VW / 2);
    if (Math.abs(dx) > 1.65) return;
    const same = [...this.voices].filter(v => v.name === name);
    if (same.length >= 2) return;
    if (this.voices.size >= 10) {
      if (!FOREGROUND.has(name)) return;
      const old = [...this.voices].find(v => !FOREGROUND.has(v.name));
      if (!old) return;
      this.retire(old, 0.008); this.voices.delete(old);
    }
    this.last.set(name, now);
    const source = c.createBufferSource(), gain = c.createGain();
    source.buffer = file.buffer;
    if (VARIED.has(name)) {
      const i = this.takes.get(name) || 0;
      source.playbackRate.value = [1, 0.96, 1.035, 0.983][i % 4]; this.takes.set(name, i + 1);
    }
    const distance = clamp(1.15 - Math.abs(dx) * 0.47, 0.25, 1);
    gain.gain.value = volume * distance * (same.length ? 0.63 : 1);
    source.connect(gain);
    if (dx && c.createStereoPanner) {
      const pan = c.createStereoPanner(); pan.pan.value = clamp(dx * 0.45, -0.65, 0.65);
      gain.connect(pan); pan.connect(this.bus.effects);
    } else gain.connect(this.bus.effects);
    const voice = { name, source, gain };
    this.voices.add(voice);
    source.onended = () => { this.voices.delete(voice); gain.disconnect(); source.disconnect(); };
    source.start(now, start / 1000, length / 1000);
  },
  // One bed per environment. Change gain, filtering and direction on the playing source,
  // even in the still interval before the next shower / gust.
  bed(name, level, cutoff = 10000, pan = 0) {
    let bed = this.beds.get(name);
    if (!bed) {
      const c = this.ctx, buffer = this.load(name).buffer;
      if (!buffer) return;
      const source = c.createBufferSource(), gain = c.createGain(), filter = c.createBiquadFilter();
      const stereo = c.createStereoPanner ? c.createStereoPanner() : null;
      source.buffer = buffer; source.loop = true;
      source.loopStart = 0.15; source.loopEnd = 0.15 + BED_SECONDS[name];
      filter.type = 'lowpass'; filter.frequency.value = cutoff; filter.Q.value = -3;
      gain.gain.value = 0; source.connect(filter); filter.connect(gain);
      if (stereo) { gain.connect(stereo); stereo.connect(this.bus.ambience); }
      else gain.connect(this.bus.ambience);
      source.start(0, source.loopStart);
      bed = { source, gain, filter, stereo }; this.beds.set(name, bed);
    }
    bed.wanted = true;
    this.fade(bed.gain.gain, level, 0.14);
    this.fade(bed.filter.frequency, cutoff, 0.1);
    if (bed.stereo) this.fade(bed.stereo.pan, pan, 0.22);
  },
  landscape() {
    const R = G.run, rain = G.rain, wind = G.wind;
    const title = !R || G.state === 'title';
    const volume = G.state === 'play' || G.state === 'title' ? 1 : G.state === 'pause' || G.state === 'book' ? 0.24 : 0.55;
    if (G.state === 'intro') {
      if (Intro.t < 720) this.bed('embers', 0.15);
      else if (Intro.t < SHOT[3]) this.bed('tower', 0.055, 1600);
      return;
    }
    if (G.state === 'rewind' || G.timeStop > 0) return;
    if (title && G.morning) { this.bed('morning', 0.12 * volume); return; }
    if (G.fin) {
      if (G.fin.id === 'dawn_zero' && (G.sunrise > 0 || G.state === 'ending')) this.bed('morning', 0.085);
      if (G.fin.id === 'lone_king') this.bed('embers', 0.15);
      if (G.fin.id === 'starfire') this.bed('embers', 0.085);
      return;
    }
    if (G.level?.summit) return; // the air is perfectly still at the frozen clock
    if (title || R.chapter <= 1) this.bed('tower', (title ? 0.046 : 0.069) * volume, 1900);
    const heat = title ? 0.75 : G.unlit ? 0.18 : R.flame_hp / R.flame_max;
    const glow = G.wood && !G.wood.taken ? G.wood.glow : 0;
    this.bed('embers', volume * (heat * (title || R.chapter <= 1 ? 0.16 : 0.071) + 0.245 * glow), 5500);
    if (rain) {
      const under = rain.covered;
      this.bed('rain', volume * rain.k * (under ? 0.105 : 0.205), under ? 1250 : rain.proof ? 4300 : 8200);
    }
    if (R?.chapter === 3) {
      const flipped = G.player?.gdir === -1;
      this.bed('lake', volume * (flipped ? 0.23 : 0.14), flipped ? 850 : 5400);
    }
    if (wind) {
      const lee = wind.lee || G.player?.riding;
      this.bed('tower', volume * (0.045 + wind.k * (lee ? 0.075 : 0.24)), lee ? 1050 : 5600, wind.dir * wind.k * 0.48);
    }
  },
  // Opening follows the frames, including a click to advance a caption. The epilogue
  // is a single performance: it ends in silence even if the player lingers on the last page.
  scoreFor(name, offset) {
    const c = this.ctx, now = c.currentTime;
    const s = this.score;
    if (s && s.name === name && (offset == null || Math.abs(now - s.origin - offset) < 0.36)) return;
    if (s) { this.retire(s, name ? 0.024 : 0.105); this.score = null; }
    if (!name) return;
    const buffer = this.load(name).buffer;
    if (!buffer || offset >= buffer.duration) return;
    const source = c.createBufferSource(), gain = c.createGain();
    source.buffer = buffer; gain.gain.value = 0; source.connect(gain); gain.connect(this.bus.music);
    this.fade(gain.gain, name === 'myth' ? 0.16 : 0.24, 0.08);
    this.score = { name, source, gain, origin: now - (offset || 0) };
    source.start(now, offset || 0);
  },
  update(force = false) {
    const c = this.ctx;
    if (!c || c.state !== 'running' || document.hidden || G.state === 'loading' || (!force && c.currentTime < this.nextMix)) return;
    this.nextMix = c.currentTime + 0.045;
    const intro = G.state === 'intro', dawn = G.fin?.id === 'dawn_zero';
    if (!intro) this.assets.delete('myth');
    if (dawn && !this.muted) this.load('dawn');
    if (!dawn) this.assets.delete('dawn');
    if (intro && !this.muted) this.scoreFor('myth', Intro.t / 60);
    else if (dawn && G.state === 'ending' && (!this.muted || this.score)) this.scoreFor('dawn');
    else this.scoreFor(null);
    const quiet = G.timeStop > 0 || dawn;
    const reading = ['talk', 'book', 'pause', 'choice'].includes(G.state);
    this.fade(this.box.gain, quiet ? 0 : reading ? 0.55 : 1, quiet ? 0.04 : 0.19);
    for (const b of this.beds.values()) b.wanted = false;
    if (!this.muted) this.landscape();
    for (const [name, b] of this.beds) if (!b.wanted) {
      this.retire(b, 0.15); this.beds.delete(name);
    }
  }
};
