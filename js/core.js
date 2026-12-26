'use strict';
// ---- constants & helpers ----
const T = 16, VW = 480, VH = 270, ROWS = 17, GRAV = 0.32;
const HIT = 20; // flame lost per hit; damage to the wick is counted in hits
const G = { state: 'loading', run: null, level: null, player: null, enemies: [], pickups: [], shots: [], hazards: [], flames: [],
  fx: [], texts: [], bumps: [], platforms: [], maces: [], crumbles: [], vents: [], firefly: null, tide: null,
  embers: [], fireflies: [], heat: new Map(), melts: [], statues: [], posts: [], lanterns: [], allies: [], trail: [], rain: null, mirrors: [],
  wind: null, bells: [], flood: null, thrown: [], timeStop: 0, slowT: 0, slowNext: 0, hush: 0, lampsAwake: false,
  npc: null, remnant: null, mural: 0, memQueue: [],
  wave: null, rewind: null, flameShift: null, unlit: false, lightGrow: 1, eclipse: 0, lampBonus: false, eliteReward: false, tideClean: false,
  camX: 0, camY: 0, camYMax: 0, shake: 0, freeze: 0, frame: 0, candleReady: true, timer: 0, levelMult: 1, night: false, dawnReveal: false };

const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const aabb = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
const dist2 = (a, b) => { const dx = (a.x + a.w / 2) - (b.x + b.w / 2), dy = (a.y + a.h / 2) - (b.y + b.h / 2); return dx * dx + dy * dy; };
const hash = (x, y) => { let h = (x * 374761393 + y * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
const hexRGB = h => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
const rgbHex = c => '#' + c.map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
const mixHex = (a, b, k) => { const x = hexRGB(a), y = hexRGB(b); return rgbHex(x.map((v, i) => v + (y[i] - v) * k)); };

const Store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage blocked */ } }
};

// ---- input ----
const Input = {
  down: {}, pressed: {},
  map: { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyK: 'jump', ArrowDown: 'down', KeyS: 'down',
    KeyJ: 'fire', KeyX: 'fire', KeyL: 'dash', ShiftLeft: 'dash', ShiftRight: 'dash' },
  set(act, v) { if (v && !this.down[act]) this.pressed[act] = true; this.down[act] = v; },
  held: false, // the game stood still this step (hit stop): what was pressed waits for the next one, or a quick second blow would be lost
  endStep() { if (this.held) this.held = false; else this.pressed = {}; },
  clear() { this.down = {}; this.pressed = {}; }
};
window.addEventListener('keydown', e => {
  const act = Input.map[e.code];
  if (act && G.state === 'play') { e.preventDefault(); Input.set(act, true); }
  if (e.target.id !== 'cine-sound') Sfx.init();
});
window.addEventListener('keyup', e => { const act = Input.map[e.code]; if (act) Input.set(act, false); });
window.addEventListener('blur', () => Input.clear());

// Unlock from a real user gesture, including touch release on mobile browsers.
const unlockAudio = e => { if (e.target.id !== 'cine-sound') Sfx.init(); };
window.addEventListener('pointerdown', unlockAudio, true);
// The published page runs inside a frame. The opening and the talks cancel a click's own effect, and with it the keyboard would never come here.
window.addEventListener('pointerdown', () => window.focus(), true);
window.addEventListener('touchend', unlockAudio, { capture: true, passive: true });

// ---- particles, floating text, effects ----
const Particles = {
  list: [],
  burst(x, y, n, color, spd = 2, life = 30, grav = 0.08) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = Math.random() * spd;
      this.list.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - spd * 0.3, life: life * (0.6 + Math.random() * 0.4), max: life, color, grav, size: Math.random() < 0.5 ? 2 : 3 });
    }
    if (this.list.length > 600) this.list.splice(0, this.list.length - 600);
  },
  update() { for (const p of this.list) { p.x += p.vx; p.y += p.vy; p.vy += p.grav; p.vx *= 0.97; p.life--; } this.list = this.list.filter(p => p.life > 0); },
  draw(ctx, cx, glow = false) { // glowing ones are drawn again after the dark, so they keep their colour out in it
    for (const p of this.list) if (!p.glow == !glow) { ctx.globalAlpha = Math.max(0, p.life / p.max); ctx.fillStyle = p.color; ctx.fillRect(Math.round(p.x - cx), Math.round(p.y), p.size, p.size); }
    ctx.globalAlpha = 1;
  }
};
function floatText(x, y, text, color = '#f3e6c8') { G.texts.push({ x, y, text, color, life: 50 }); }
function ring(x, y, r, color) { G.fx.push({ kind: 'ring', x, y, r, color, life: 18, max: 18 }); }
function zapLine(x1, y1, x2, y2) { G.fx.push({ kind: 'zap', x: (x1 + x2) / 2, y: (y1 + y2) / 2, x1, y1, x2, y2, life: 10, max: 10, glow: true, light: 40 }); }
function toast(msg, wait) { // wait: let the message already on screen finish first, instead of replacing it
  const el = document.getElementById('toast');
  if (wait && !el.hidden) { toast.queue.push(msg); return; }
  el.textContent = msg; el.hidden = false;
  clearTimeout(toast.t);
  toast.t = setTimeout(() => {
    el.hidden = true;
    if (toast.queue.length) toast.t = setTimeout(() => toast(toast.queue.shift(), true), 160); // a waiting message stays queued until it shows
  }, Math.max(1800, msg.length * 95)); // a long one stays long enough to read
}
toast.queue = [];
