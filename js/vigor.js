'use strict';
// ---- 气力: what a strike costs, and what gives it back ----
// Until now J could be pressed for ever. One gauge serves all six weapons: light blows up close cost little, ranged shots and
// big moves a lot, a pause brings it back, and playing well gives some back at once. Spent, J still does something, only weakly
// (a tired strike), and the wick is itself again once the gauge has climbed back far enough. A card's little stage costs nothing.
const VIGOR = {
  max: [100, 115, 130],   // by how far the weapon is tempered (wlvOf(run) - 1)
  wait: 24, back: 1.1,    // frames after paying for a move before it comes back, and how much every frame (× modeOf(run).vigor)
  busy: 0.2,              // spent, and still striking: only this much every frame (same multiplier)
  again: 0.35,            // spent, the wick is itself again at this share of the gauge
  tired: { dmg: 0.5, rec: 8 }, // a strike with nothing in it: half as hard, and slower to get over
  gain: { near: 2, strong: 10, fell: 12, stomp: 22, parry: 30, broke: 40 },
  cost: {
    hook:    { a1: 6,  a2: 6,  a3: 12, air: 8,  down: 8,  hold: 26 },
    lantern: { a1: 9,  a2: 10, air: 10, down: 18, hold: 32 },
    lens:    { a1: 6,  a2: 6,  a3: 14, down: 12, hold: 34 },
    chime:   { a1: 9,  down: 14, hold: 32 },   // struck on the beat: half (chimeRing gives the other half back)
    shears:  { a1: 10, a2: 10, down: 14, hold: 30 },
    flame:   { a1: 16, down: 16, hold: 40 }
  }
};
const vigorMax = R => VIGOR.max[wlvOf(R) - 1];
const vigorCost = (p, key) => { const c = VIGOR.cost[G.run.weapon]; return (c && c[key]) || 0; };
// takes what a move of the weapon in hand costs; false: there is not enough, or the wick is spent
function payVigor(p, key) {
  if (Demo.on) return true;
  const n = vigorCost(p, key);
  if (p.spent || p.vigor < n) return false;
  p.vigor -= n; p.vigorT = VIGOR.wait; return true;
}
function vigorUp(p, n) { if (p && !Demo.on) p.vigor = Math.min(vigorMax(G.run), p.vigor + n); } // never past the top
// startMove (weapons.js) asks here which key and move go out; null: nothing goes out
function vigorStroke(p, W, key, M) {
  if (Demo.on) return { key, M };
  if (M.pogo) { // thorns are crossed with it: it always works, and takes what there is
    const n = Math.min(vigorCost(p, key), p.vigor); if (n > 0) { p.vigor -= n; p.vigorT = VIGOR.wait; }
    return { key, M };
  }
  if (payVigor(p, key)) return { key, M };
  if (key === 'hold' || key === 'down') { vigorFizzle(p); return null; } // too big a move to make weakly: nothing comes, and nothing is lost by trying
  vigorSpent(p);
  p.sureT = p.ramT = 0; // nothing a dash or a run-up lent it goes into a tired strike
  const plain = !p.onGround && W.moves.air ? 'air' : 'a1', B = W.moves[plain];
  return { key: plain, M: Object.assign({}, B, { tired: true, dmg: B.dmg && B.dmg * VIGOR.tired.dmg, poise: B.poise && B.poise * VIGOR.tired.dmg,
    push: 0, lift: 0, stun: 0, rec: B.rec + VIGOR.tired.rec, th: B.th && B.th / 2 }) }; // (a thin arc: it shows)
}
function vigorSpent(p) {
  if (p.spent) return;
  p.spent = true;
  const R = G.run; if (!R.vigorTold) { R.vigorTold = true; whisper(fmt(STORY.vigor.spent), { follow: p, kind: 'umbra', life: 200 }); } // said once a run
}
// a long press, or ↓ + J, with not enough in it: a grey puff and a soft snuff at the wick, and the gauge shakes
function vigorFizzle(p) {
  p.vigorShake = 14; p.fizzles++; Sfx.play('snuff', p.cx, 0.35); Particles.burst(p.cx, p.cy - 6, 7, '#8e8894', 0.9, 24);
}
// what a blow of the wick's own gives back (weaponHit): up close a little, more if it is heavy or telling, once for every move
// (a thrown thing is no blow up close), and a shadow finished gives more
function vigorHit(p, o, strong, finished) {
  const a = p.atk, n = VIGOR.gain[strong ? 'strong' : 'near'];
  if (a && !o.far && !o.thrown && n > (a.gave || 0)) { vigorUp(p, n - (a.gave || 0)); a.gave = n; }
  if (finished) vigorUp(p, VIGOR.gain.fell);
}
// every frame, from updateWeapon
function tickVigor(p) {
  const R = G.run, max = vigorMax(R), k = modeOf(R).vigor;
  if (p.vigorT > 0) p.vigorT--;
  if (p.spent && p.atk) p.vigor += VIGOR.busy * k; else if (!p.vigorT) p.vigor += VIGOR.back * k;
  p.vigor = Math.min(max, p.vigor);
  if (p.spent && p.vigor >= VIGOR.again * max) { p.spent = false; ring(p.cx, p.cy, 14, '#ffe6b0'); Sfx.play('mark', p.cx, 0.35); } // itself again
  p.vigorFade = p.vigor < max ? 1 : Math.max(0, p.vigorFade - 0.05); // the bar at its feet: gone some 20 frames after it is full
  if (p.vigorShake > 0) p.vigorShake--;
}

// ---- showing it ----
// Under the wick's feet, in world coordinates (render), only while the gauge is not full; red while spent. In a reflection of
// the lake, where it hangs head down, the bar is on the other side.
function drawVigor(p, camX) {
  if (!(p.vigorFade > 0) || G.unlit || G.fin || p.fade >= 1 || !G.run.weapon) return;
  const w = Math.round(16 * clamp(p.vigor / vigorMax(G.run), 0, 1)), shake = p.vigorShake > 0 && !reduceMotion ? (p.vigorShake % 4 < 2 ? 1 : -1) : 0;
  const x = Math.round(p.cx - camX - 8) + shake, y = Math.round(p.gdir < 0 ? p.y - 5 : p.y + p.h + 3);
  ctx.globalAlpha = p.vigorFade; R(x - 1, y - 1, 18, 4, '#0d0b1a'); R(x, y, 16, 2, p.spent ? '#7a2430' : '#4a4170'); if (w > 0) R(x, y, w, 2, p.spent ? '#ff5440' : '#f5dfae'); ctx.globalAlpha = 1;
}
// the bar under the flame's in the HUD (updateHUD, every frame): the page is touched only when what it shows has changed
let vigorShown = '', vigorFizzled = 0;
function vigorHUD(p) {
  const R = G.run, on = !!(p && R.weapon && !G.unlit), pct = on ? Math.round(clamp(p.vigor / vigorMax(R), 0, 1) * 100) : 0;
  const key = on ? pct + (p.spent ? 's' : '') : '', box = byId('hud-vigor');
  if (key !== vigorShown) {
    vigorShown = key; box.hidden = !on;
    if (on) { box.firstElementChild.style.width = pct + '%'; box.classList.toggle('spent', p.spent); }
  }
  if (on && p.fizzles !== vigorFizzled) {
    vigorFizzled = p.fizzles;
    if (p.fizzles && box.animate && !reduceMotion) box.animate([{ transform: 'none' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }], 240);
  }
}
