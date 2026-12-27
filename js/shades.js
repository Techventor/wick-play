'use strict';
// ---- the shadows (影) and 原初长夜 ----
// Dark things on dark ground: what makes them readable is the thin violet line round them (the letter v) and their eyes.
//   1 2 3 4  the body, from its dark heart to where light catches it    v  the line    Q  the eyes
const SHADE_INK = { 1: '#0d0917', 2: '#181129', 3: '#271d42', 4: '#43346e', v: '#6a58ad', Q: '#f3ecff', w: '#f4dfb8', x: '#c9a37e', W: '#fff8e2' };
const shade = (name, rows, o = {}) => SPR.add(name, rows, Object.assign({ line: 'v' }, o, { ink: Object.assign({}, SHADE_INK, o.ink) }));
shade('sh-blob', [
  '.....4.......',
  '....44...4...',
  '....334.44...',
  '...33444433..',
  '..3444443333.',
  '.34444333333.',
  '.344333333322',
  '3343333333322',
  '3333333333222',
  '3333333322222',
  '.33222222222.',
  '..22.222.22..'
]);
shade('sh-hopper', [
  '..4......4...',
  '..43....43...',
  '..33....33...',
  '..33344433...',
  '...3444433...',
  '..344443332..',
  '..344333332..',
  '..333333322..',
  '.3333333222..',
  '333322222233.',
  '332.222.2233.',
  '3322...22233.'
]);
shade('sh-hopper-air', [
  '4...........4',
  '43.........43',
  '.33..444..33.',
  '..3344444333.',
  '...3444433...',
  '..344443332..',
  '..333333322..',
  '...3333222...',
  '...33..222...',
  '..33.....22..',
  '..3.......2..'
]);
shade('sh-spiker', [
  '.....w...w......',
  '..w..xw.wx..w...',
  '..xw.xw.wx.wx...',
  'w.xwwxwwxwwxw.w.',
  'xwxwwxwwxwwxwwx.',
  '.xwwxwwxwwxwwx..',
  '..34444444433...',
  '.3444433333333..',
  '.34333333333333.',
  '3333333333333322',
  '.33222222222222.',
  '..22..22..22....'
]);
shade('sh-moth-up', [
  '44.........44',
  '4344.....4434',
  '33444...44433',
  '.33434.43433.',
  '..333444333..',
  '....34443....',
  '.....444.....',
  '.....343.....',
  '......3......'
]);
shade('sh-moth-down', [
  '....4...4....',
  '.....444.....',
  '....34443....',
  '..333444333..',
  '.33443443433.',
  '3344.343.4433',
  '334...3...433',
  '33.........33'
]);
shade('sh-pounce-up', [
  '44...4...4...44',
  '4344..4.4..4434',
  '33444.444.44433',
  '333444444444333',
  '.3333444443333.',
  '..33.44444.33..',
  '..3...444...3..',
  '......343......',
  '.......3.......'
]);
shade('sh-pounce-down', [
  '.....4...4.....',
  '......4.4......',
  '.....34443.....',
  '...3344444333..',
  '..334444444433.',
  '.33443444344333',
  '3344..343..4433',
  '33.....3.....33',
  '3.............3'
]);
shade('sh-bat-up', [
  '44..........44',
  '3444.4..4.4443',
  '33444444444433',
  '3.334444443.33',
  '...34444443...',
  '....344443....',
  '.....3333.....',
  '......33......'
]);
shade('sh-bat-down', [
  '.....4..4.....',
  '.....4444.....',
  '....344443....',
  '..3344444433..',
  '.334344443433.',
  '33.3.3333.3.33',
  '3.....33.....3'
]);
shade('sh-bat-hang', ['...33...', '..3333..', '.344443.', '.343343.', '.343343.', '.344443.', '.344443.', '.334433.', '..3443..', '..4..4..']);
shade('sh-shield', [
  '......4.......',
  '....IIII......',
  '..IIjJjIII....',
  '.IIjJJjjIIi...',
  '.IIjjjjjIIi...',
  'iiiiiiiiiiiii.',
  '..3444333322..',
  '..3443333322..',
  '..3433333322..',
  '.33333333322..',
  '.34333333222..',
  '.34333333222..',
  '.33332222222..',
  '..222222222...',
  '..22.....22...'
]);
SPR.add('sh-plate', ['.jJJj.', 'jJJjjI', 'JJjjjI', 'JjYyjI', 'JjyYjI', 'JjjjjI', 'jjjjII', 'jjjjII', 'IjjjII', 'IjjjIi', '.IjII.', '.IIIi.', '..ii..'], { line: 'v', ax: 3, ink: { v: '#22222e' } });
shade('sh-caster', [
  '......44......',
  '.....3444.....',
  '....344443....',
  '...34444333...',
  '..3444443333..',
  '..344111113...',
  '..341111111...',
  '..331111111...',
  '..333111113...',
  '.33344333332..',
  '.334433333322.',
  '.334433333322.',
  '3334333333332.',
  '33333333333322',
  '.3322.3322.22.'
]);
shade('sh-bomb', [
  '.......4......',
  '....33444.....',
  '..334444333...',
  '.33444433333..',
  '.34443333333..',
  '3344333333332.',
  '3333333333322.',
  '3333333333222.',
  '.33333333222..',
  '..332222222...',
  '...22..22.....'
], { ink: { 1: '#1c0a10', 2: '#33121c', 3: '#58202a', 4: '#96403a', v: '#a5524a' } });
SPR.add('sh-turret', [
  '...............',
  '.....MMMM......',
  '....MmmmMMN....',
  '...MmMMMMMNiii.',
  '...MmMMMMMNIiii',
  '...MMMMMMNNIiii',
  '....NNNNNNNiii.',
  '...wwwwwwww....',
  '..wWWWwwwwwx...',
  '.wWWwwwwwwwxx..',
  '.wWwwwwwwwwxX..',
  'wWwwwxwwwxwwxX.',
  'xwwxxxwxxxwxxX.',
  'xxXxxXxxXxxXXX.'
], { line: 'o', ax: 7 });
shade('sh-eel', [
  '...3444......',
  '..344444433..',
  '.34444443333.',
  '.344433333333',
  '.34433333333.',
  '..3433322....',
  '..343332.....',
  '.4343332.....',
  '..334333.....',
  '..3343332....',
  '...343332.4..',
  '...3343324...',
  '..43343332...',
  '..4334332....',
  '...343332....',
  '...343332....',
  '...3333322...',
  '...3333322...',
  '..33333322...',
  '..33333322...',
  '..33333322...'
], { ax: 6.5, ay: 0, ink: { 2: '#241a44', 3: '#3a2b68', 4: '#6d57b0', v: '#8c79d8' } });
SPR.add('jelly', [
  '.....aabb.....',
  '...aabbbbcc...',
  '..abbddbbbcc..',
  '.abbddbbbbbcc.',
  '.abbdbbbbbbbc.',
  'aabbbbbbbbbbcc',
  'aabbbbbbbbbbcc',
  'cbcbbcbbcbbcbc',
  '.c..c..c..c.c.'
], { line: 'e', ink: { a: '#59d4c0', b: '#3fb8a8', c: '#2a8f8c', d: '#d8fff6', e: '#14494e' } });
SPR.add('waxsoul', [
  '....wwww.....',
  '...wWWWwww...',
  '..wWWWwwwwx..',
  '..wWWwwwwwx..',
  '..wWwwwwwwx..',
  '..wwwwwwwxx..',
  '...wwwwwxx...',
  '....xwwx.....',
  '..wwWwwwwx...',
  '.wWWwwwwwwx..',
  '.wWwwwwwwwxx.',
  '.wWwwwwwwwxx.',
  '.wwwwwwwwxxx.',
  '..wwwwwwwxx..',
  '..wwxwwwxxx..',
  '..wx.wwx.xx..',
  '..x..wx..x...',
  '.....x.......'
], { line: 'X', ink: { X: '#94785e' } });
shade('warden', [
  '......4.4.4.......',
  '....44344434......',
  '...4444444333.....',
  '..444411111133....',
  '..444111111113....',
  '..344111111113....',
  '..334411111133....',
  '.44334444433333...',
  '4444333333333332..',
  '44443333333333322.',
  '34433333333333322.',
  '34433333333333322.',
  '33333333333333222.',
  '3333.33333322.222.',
  '333..33333322.222.',
  '.33..33322222..22.',
  '.4...333.2222..4..',
  '.....33...222.....',
  '....333...2222....'
], { ax: 8.5, ink: { 1: '#05040a', 2: '#0f0d1c', 3: '#1a1a34', 4: '#2f3560', v: '#3f7fae' } });
shade('warden-heap', [
  '......4..4........',
  '....44434444......',
  '..444444444333....',
  '.44441111111333...',
  '.44411111111133...',
  '444341111111333 2.',
  '44333344433333322.',
  '43333333333333322.',
  '33333333333333222.',
  '33322222222222222.',
  '.222.2222.222.22..'
], { ax: 8.5, ink: { 1: '#05040a', 2: '#0f0d1c', 3: '#1a1a34', 4: '#2f3560', v: '#3f7fae' } });
// their eyes; drawn over the body, so that they can narrow, blink and close
SPR.add('se-round', ['QQ.QQ', 'QQ.QQ', 'QQ.QQ'], { ax: 2.5, ay: 1.5, ink: SHADE_INK });
SPR.add('se-mean', ['Q...Q', 'QQ.QQ', 'QQ.QQ'], { ax: 2.5, ay: 1.5, ink: SHADE_INK });
SPR.add('se-slit', ['QQ.QQ'], { ax: 2.5, ay: 0.5, ink: SHADE_INK });
SPR.add('se-dot', ['Q..Q', 'Q..Q'], { ax: 2, ay: 1, ink: SHADE_INK });
SPR.add('se-daze', ['Q.QQ.Q', '.QQ.Q.', 'Q.QQ.Q'].map(r => r), { ax: 3, ay: 1.5, ink: SHADE_INK });

// what a shadow is painted in: struck, frozen, hidden (守火), an elite's gold line
const ICE_SKIN = { key: 'ice', of: (ch, col) => (ch === 'v' ? '#e6fbff' : mixHex(col, '#7cc4ea', 0.62)) }, VEIL_SKIN = { key: 'veil', of: (ch, col) => (ch === 'v' ? '#4CC9F0' : col) };
const GOLD_SKINS = ['#c98f2a', '#f2b93b', '#ffe08a'].map((c, i) => ({ key: 'gold' + i, of: (ch, col) => (ch === 'v' || ch === 'o' ? c : '34'.includes(ch) ? mixHex(col, '#a8702a', ch === '4' ? 0.42 : 0.18) : col) }));
// 照虚: the light is inside it now, and shows through like a flame through paper; as it gathers itself again the dark comes back in blinks
const THIN_SKIN = { key: 'thin', of: (ch, col) => (ch === 'v' || ch === 'o' ? '#d9ff8a' : mixHex(col, ch === '4' ? '#f4ffc8' : '#b9e06a', ({ 4: 0.72, 3: 0.55, 2: 0.4 })[ch] || 0.45)) };
// the tiers (tiers.js): a 浓影's line is amber, a 深影's blood red; 霸体 flickers bright
const BLOOD_SKINS = ['#b3263a', '#e0405a', '#ff8f9c'].map((c, i) => ({ key: 'blood' + i, of: (ch, col) => (ch === 'v' || ch === 'o' ? c : '34'.includes(ch) ? mixHex(col, '#8a1f3a', ch === '4' ? 0.5 : 0.28) : col) }));
const ARMOUR_SKIN = { key: 'armour', of: (ch, col) => (ch === 'v' || ch === 'o' ? '#fff6d8' : mixHex(col, '#ffd98a', ch === '4' ? 0.5 : 0.22)) };
const tierSkin = e => (e.armT > 0 && (G.frame >> 2) % 2 ? ARMOUR_SKIN : (e.tier > 2 ? BLOOD_SKINS : GOLD_SKINS)[[0, 1, 2, 1][(G.frame >> 3) % 4]]);
const thinShows = e => e.thinT > 0 && (e.thinT > 60 || (e.thinT >> 2) % 2 === 0);
const shadeSkin = (e, fl) => (fl ? FLASH_SKIN : e.frozenT > 0 ? ICE_SKIN : thinShows(e) ? THIN_SKIN : e.veiled ? VEIL_SKIN : e.tier > 1 && !e.boss ? tierSkin(e) : null);
// how it stands: x, y (its box, on the screen) → the middle of its feet, and how far its movement stretches it
function shadeStance(e, x, y) {
  const s = e.squish || 0, air = !e.onGround && !e.fly, vy = clamp(e.vy || 0, -5, 5), low = e.act === 'tell' || e.act === 'wind' ? 0.28 : e.act === 'pant' ? 0.1 + Math.sin(e.t * 0.35) * 0.06 : 0; // crouching to leap; winded
  return { cx: x + e.w / 2, foot: y + e.h + 1, sx: 1 - (air ? Math.abs(vy) * 0.03 : 0) + low * 0.7, sy: 1 + (air ? Math.abs(vy) * 0.04 : 0) - s * 0.03 - low, flip: e.dir < 0, face: e.dir < 0 ? -1 : 1, dazed: e.stunT > 0 || e.frozenT > 0 };
}
function shadeEyes(e, kind, x, y, col) { // they blink; struck silly, they cross
  const S = e.stunT > 0 && !(e.frozenT > 0) ? 'se-slit' : (e.t + Math.floor(e.x)) % 150 < 6 && !(e.frozenT > 0) ? 'se-slit' : kind;
  if (e.act === 'tell' || e.act === 'wind') { SPR.draw(ctx, 'se-mean', x, y, { flip: e.dir < 0, skin: (e.t >> 2) % 2 ? (e.art ? ARTS[e.art].eyes : '#ffb347') : '#fff6d8' }); return; } // about to leap, or to do something else (tiers.js ARTS): they flare up
  SPR.draw(ctx, S, x, y, { flip: e.dir < 0, skin: e.frozenT > 0 ? '#ffffff' : col || (raging(e) ? '#ff5a3c' : e.tier > 2 ? '#ff9aa4' : e.tier > 1 ? '#ffd98a' : null) });
}
// smoke coming off the top of a shadow
function shadeSmoke(e, x, y, w, n, c = '#3a2c62') { for (let i = 0; i < n; i++) { const k = (e.t * 0.025 + i / n + (e.x * 0.01 % 1)) % 1, a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * (1 - k) * 0.8; const s = k < 0.5 ? 2 : 1; R(x - w / 2 + ((i * 0.618) % 1) * w + Math.sin(e.t * 0.06 + i * 2) * 1.5 * k, y - k * 9, s, s, c); ctx.globalAlpha = a0; } }

const SHADE_ART = {
  blob(e, x, y, S, skin) { // the plain one: it waddles
    const w = Math.sin(e.t * 0.2) * (Math.abs(e.vx) > 0.05 ? 1 : 0.4), sy = S.sy * (1 + w * 0.06), sx = S.sx * (1 - w * 0.05);
    shadeSmoke(e, S.cx, S.foot - 12, 9, 3); SPR.draw(ctx, 'sh-blob', S.cx, S.foot, { flip: S.flip, skin, sx, sy }); shadeEyes(e, 'se-round', S.cx + S.face * 2, S.foot - Math.round(6 * sy));
  },
  hopper(e, x, y, S, skin) { // 影跳: ears up, then legs out
    const air = !e.onGround; SPR.draw(ctx, air ? 'sh-hopper-air' : 'sh-hopper', S.cx, S.foot + (air ? 1 : 0), { flip: S.flip, skin, sx: S.sx, sy: air ? S.sy : 1 - 0.05 * Math.abs(Math.sin(e.t * 0.1)) }); shadeEyes(e, 'se-mean', S.cx + S.face * 1.5, S.foot - (air ? 7 : 7));
  },
  spiker(e, x, y, S, skin) { // 棘影: wax thorns on its back, don't stomp it
    const st = Math.abs(e.vx) > 0.05 ? Math.round(Math.sin(e.t * 0.25)) : 0; SPR.draw(ctx, 'sh-spiker', S.cx, S.foot, { flip: S.flip, skin, lean: st }); shadeEyes(e, 'se-dot', S.cx + S.face * 4.5, S.foot - 5);
  },
  moth(e, x, y, S, skin) { const up = (e.t >> 2) % 2; SPR.draw(ctx, up ? 'sh-moth-up' : 'sh-moth-down', S.cx, S.foot - (up ? 0 : 1), { flip: S.flip, skin }); shadeEyes(e, 'se-dot', S.cx, S.foot - 6); shadeSmoke(e, S.cx, S.foot, 8, 2); },
  pouncer(e, x, y, S, skin) { // 扑灯影 (分火): a ragged moth whose eyes catch the light it is after
    const up = (e.t >> (e.state !== 'hunt' ? 1 : 2)) % 2; SPR.draw(ctx, up ? 'sh-pounce-up' : 'sh-pounce-down', S.cx, S.foot - (up ? 0 : 1), { flip: S.flip, skin }); shadeEyes(e, 'se-dot', S.cx, S.foot - 6, '#ffb347'); if (e.state === 'feed' && G.frame % 4 < 2) R(S.cx - 1, S.foot - 3, 2, 1, '#ffb347');
  },
  bat(e, x, y, S, skin) {
    if (e.state === 'hang') { SPR.draw(ctx, 'sh-bat-hang', S.cx, y + 11, { skin }); if ((e.t + Math.floor(e.x)) % 210 > 160) SPR.draw(ctx, 'se-dot', S.cx, y + 7, {}); return; }
    const up = (e.t >> 2) % 2; SPR.draw(ctx, up ? 'sh-bat-up' : 'sh-bat-down', S.cx, S.foot - (up ? 0 : 1), { flip: S.flip, skin }); shadeEyes(e, 'se-dot', S.cx, S.foot - 6);
  },
  shield(e, x, y, S, skin) { // 盾影: a pot for a helmet and a plate held out in front
    const st = Math.abs(e.vx) > 0.05 ? Math.round(Math.sin(e.t * 0.2)) : 0; SPR.draw(ctx, 'sh-shield', S.cx - S.face, S.foot, { flip: S.flip, skin }); shadeEyes(e, 'se-dot', S.cx + S.face * 2, S.foot - 9);
    const down = e.stunT > 0; SPR.draw(ctx, 'sh-plate', S.cx + S.face * (down ? 5 : 7), S.foot - (down ? -1 : 1) + st, { flip: S.flip, skin: skin === FLASH_SKIN || skin === ICE_SKIN ? skin : null, lean: down ? 3 : 0 });
  },
  caster(e, x, y, S, skin) { // 施法影: a hood with nothing in it, a violet flame over its hands
    const b = Math.sin(e.t * 0.06); SPR.draw(ctx, 'sh-caster', S.cx, S.foot, { flip: S.flip, skin, sy: 1 + b * 0.03 }); shadeEyes(e, 'se-slit', S.cx + S.face * 1.5, S.foot - 9, '#d9b8ff');
    if (!(e.frozenT > 0)) { drawFlame(ctx, S.cx + S.face * 9, S.foot - 8 + b * 1.5, 7 + b, 5, 0, ['#4b2f8c', '#b18cff', '#f0e6ff'], 1.3); for (let i = 0; i < 3; i++) { const a = e.t * 0.05 + i * 2.1; R(S.cx + Math.cos(a) * 11, S.foot - 9 + Math.sin(a) * 5, 1, 1, '#b18cff'); } }
  },
  bomber(e, x, y, S, skin) { // 炸影: a swollen red one, with its fuse alight
    const lit = e.fuse > 0, k = lit ? 1 + (e.fuse >> 2) % 2 * 0.12 : 1; SPR.draw(ctx, 'sh-bomb', S.cx, S.foot, { flip: S.flip, skin: lit && (e.fuse >> 2) % 2 === 0 ? '#ffd9a0' : skin, sx: k, sy: k }); if (!lit || (e.fuse >> 2) % 2) shadeEyes(e, lit ? 'se-round' : 'se-mean', S.cx + S.face * 2, S.foot - 5, '#ffd75e');
    pixelLine(ctx, S.cx, S.foot - 12, S.cx + S.face * 2, S.foot - 15, '#c9a37e'); if (!(e.frozenT > 0)) drawFlame(ctx, S.cx + S.face * 2, S.foot - 14, lit ? 8 : 4, lit ? 6 : 3, 0, EMBER, 0.7);
  },
  turret(e, x, y, S, skin) { // 蜡炮: a little cannon stuck in its own wax
    SPR.draw(ctx, 'sh-turret', S.cx, S.foot, { flip: S.flip, skin }); if (!skin) { drawFlame(ctx, S.cx - S.face * 3, S.foot - 12, 4, 3, 0, EMBER, 2.2); if (e.cd != null && e.cd < 26 && G.frame % 4 < 2) R(S.cx + S.face * 8 - 1, S.foot - 11, 2, 3, '#ff7a3d'); }
  },
  jelly(e, x, y, S) { // 发光水母, a friend: it glows, and it bounces
    const sq = e.squish > 0 ? (e.squish--, 1) : 0, b = Math.sin(e.t * 0.08) * 0.07; ctx.globalAlpha *= 0.9;
    for (let k = 0; k < 5; k++) { let px = S.cx - 6 + k * 3; for (let i = 0; i < 8; i++) R(px + Math.sin(e.t * 0.09 + k + i * 0.7) * (1 + i * 0.15), y + 8 + i, 1, 1, i < 5 ? '#7fe3d0' : '#3fb8a8'); }
    SPR.draw(ctx, 'jelly', S.cx, y + 11, { sx: 1 + b + sq * 0.18, sy: 1 - b - sq * 0.35 }); R(S.cx - 3, y + 5 + sq * 2, 1, 2, '#14494e'); R(S.cx + 2, y + 5 + sq * 2, 1, 2, '#14494e'); ctx.globalAlpha = 1;
  },
  eel(e, x, y, S, skin) { // 蜡鳗: up out of the wax, and down again
    const c = eelAt(e); if (c >= 90 && c < 120) for (let i = 0; i < 4; i++) { const k = (e.t * 0.05 + i * 0.25) % 1; R(x - 1 + i * 4, e.groundY - 1 - Math.sin(k * 3.1) * 5, 2, 2, G.biome.dirt2); } // the ground boils first
    if (e.hidden) return; const hh = e.groundY - y; ctx.save(); ctx.beginPath(); ctx.rect(x - 14, y - 8, e.w + 28, hh + 8); ctx.clip(); SPR.draw(ctx, 'sh-eel', S.cx - S.face, y - 1, { flip: S.flip, skin }); ctx.restore(); SPR.draw(ctx, 'se-mean', S.cx + S.face, y + 3, { flip: S.flip, skin: '#ff8a5a' });
  },
  heap(e, x, y, S, skin) { drawHeap(e, x, y, skin); }, // 影堆 (heaps.js)
  waxsoul(e, x, y, S, skin) { // 蜡魂: a townsperson 吞火 melted down, risen from its 蜡泊; while rising only the top shows
    const k = e.state === 'rise' ? Math.min(1, e.st / WAXSOUL.rise) : 1, hh = Math.round(20 * k), b = Math.sin(e.t * 0.07); ctx.globalAlpha *= e.state === 'haunt' ? 0.95 : 0.85;
    ctx.save(); ctx.beginPath(); ctx.rect(x - 20, S.foot - hh, 52, hh + (k < 1 ? 0 : 12)); ctx.clip();
    SPR.draw(ctx, 'waxsoul', S.cx, S.foot + (20 - hh), { flip: S.flip, skin: skin === FLASH_SKIN || skin === ICE_SKIN ? skin : null, sy: 1 + b * 0.03, lean: Math.round(b) }); const ey = S.foot + (20 - hh) - 15; R(S.cx + S.face - 2, ey, 2, 3, '#3a2630'); R(S.cx + S.face + 2, ey, 2, 3, '#3a2630'); R(S.cx + S.face, ey + 4, 2, 1 + (e.state === 'ask' ? (e.t >> 4) % 2 : 0), '#6b4a40'); // hollow eyes, a mouth
    ctx.restore();
    if (e.state === 'ask') { drawLimb(ctx, S.cx + S.face * 3, S.foot - 10, S.cx + S.face * 10, S.foot - 11 + Math.round(b), 2, '#f4dfb8', '#fff8e2', '#94785e'); } // a hand held out to the wick
    if (e.state === 'haunt' && e.st > 30 && e.st % WAXSOUL.drop > WAXSOUL.drop - 24) R(S.cx - 1, S.foot, 3, 2 + ((e.st >> 2) % 3), '#f4dfb8'); // a drop gathering
    ctx.globalAlpha = 1;
  }
};
// ---- what marks the higher tiers ----
// a pair of horns on a 浓影, a crown of them on a 深影: [how far ahead of the middle, how far over its feet, how wide apart]
SPR.add('horn', ['.v', 'v3', '43', '43'], { ax: 1, ay: 4, ink: SHADE_INK });
SPR.add('horn-long', ['..v', '.v3', '.43', '443', '443'], { ax: 1.5, ay: 5, ink: SHADE_INK });
const HORNS = { blob: [0, 11, 4], hopper: [0, 9, 3], spiker: [5, 7, 2], moth: [0, 8, 2], bat: [0, 8, 2], bomber: [-2, 10, 3], shield: [0, 13, 3], caster: [0, 15, 3], turret: [-3, 12, 2], eel: [0, 18, 3] };
function drawHorns(e, S) {
  const H = HORNS[e.type]; if (!H || (e.type === 'bat' && e.state === 'hang') || (e.type === 'eel' && eelAt(e) < 126)) return;
  const x = S.cx + S.face * H[0], y = S.foot - Math.round(H[1] * S.sy), skin = tierSkin(e), k = e.tier > 2 ? 'horn-long' : 'horn';
  SPR.draw(ctx, k, x - H[2], y, { skin }); SPR.draw(ctx, k, x + H[2], y, { flip: true, skin }); if (e.tier > 2) SPR.draw(ctx, 'horn', x, y - 1, { skin });
}
// 硬壳: the plate it holds up
function drawShell(e, S) { const k = clamp(e.shellT / 8, 0, 1); if (k > 0) SPR.draw(ctx, 'sh-plate', S.cx + S.face * (e.w / 2 + 1), S.foot - Math.round(k * 2), { flip: S.flip, sy: 0.4 + k * 0.6 }); }
// 潜行: only a dark patch on the ground is left of it; under the wick it boils before it bursts
function drawSunk(e, camX) {
  const x = Math.round(e.cx - camX), y = Math.round(e.y + e.h), w = e.marked ? 13 + (G.frame >> 1) % 3 : 10, c = e.marked ? '#6fd0ff' : '#6a58ad';
  R(x - w, y - 1, w * 2, 2, '#0d0917'); R(x - w + 2, y - 2, w * 2 - 4, 1, c); R(x - w - 2, y, w * 2 + 4, 1, c); if (e.marked) for (let i = -1; i <= 1; i++) { const h = 3 + ((G.frame >> 1) + i * 3) % 6; R(x + i * 7 - 1, y - 2 - h, 2, h, c); }
}
// a 深影's and a 夜影's health, small, over its head, and under it how near its 架势 is to breaking
function drawTierBar(e, camX) {
  const w = e.tier > 3 ? 30 : 18, x = Math.round(e.cx - camX - w / 2), y = Math.round(e.y - (e.tier > 3 ? 13 : 10)), hp = Math.max(0, e.hp / e.maxHp), po = e.brokenT > 0 ? 1 : clamp(e.poise / gritMax(e), 0, 1);
  R(x - 1, y - 1, w + 2, 6, 'rgba(8,5,16,.82)'); R(x, y, w, 2, '#3a1522'); R(x, y, Math.ceil(w * hp), 2, '#e0405a'); R(x, y + 3, w, 1, '#3a3015'); if (po > 0) R(x, y + 3, Math.ceil(w * po), 1, e.brokenT > 0 && (G.frame >> 2) % 2 ? '#ffffff' : '#ffd75e');
}
// 夜影: a hooded thing taller than the wick, with a crown of horns, hands like rakes, and nothing below but smoke
shade('dusk', robeRows(25, r => (r < 3 ? 2.6 + r * 1.2 : r < 8 ? 6.2 : r < 13 ? 6.2 + (r - 8) * 0.75 : 9.6 + Math.sin(r * 1.1) * 0.5), { face: [1.5, 5.5, 4, 3.4], folds: 7 }), { ink: { 1: '#040309', 2: '#120817', 3: '#26102a', 4: '#4c2142', v: '#c0324c' } });
SPR.add('dusk-crown', ['v.....v.....v', 'vv...vvv...vv', 'v3v..v4v..v3v', '.v3v.v4v.v3v.', '.v33vv4vv33v.', '..v3334333v..'], { ax: 6.5, ay: 6, ink: Object.assign({}, SHADE_INK, { v: '#c0324c', 3: '#26102a', 4: '#4c2142' }) });
SPR.add('dusk-hand', ['.vv.', 'v43v', 'v33v', 'v3v3', 'v.v.v', 'v.v.v'], { ax: 2, ay: 1, ink: Object.assign({}, SHADE_INK, { v: '#c0324c', 3: '#26102a', 4: '#4c2142' }) });
function drawDusk(e, x, y, fl) {
  const S = shadeStance(e, x, y), skin = fl ? FLASH_SKIN : e.frozenT > 0 ? ICE_SKIN : thinShows(e) ? THIN_SKIN : null, f = S.face, t = e.t, foot = S.foot, D = '#120817', V = '#c0324c';
  const up = e.state === 'sleep' ? 0.42 : e.state === 'rise' ? 0.42 + 0.58 * Math.min(1, e.st / DUSK.rise) : 1, wind = e.act === 'wind' || e.act === 'tell', go = e.act === 'go' || e.act === 'leap', pant = e.act === 'pant' || e.brokenT > 0;
  const sy = S.sy * up * (e.brokenT > 0 ? 0.78 : 1) * (1 + Math.sin(t * 0.05) * 0.02), lean = go && e.art === 'charge' ? 6 : wind ? -3 : pant ? 3 : e.vx ? 1 : 0, top = foot - Math.round(24 * sy);
  for (let i = 0; i < 5; i++) drawTress(ctx, S.cx - 8 + i * 4, foot - 3, (up < 1 ? 2 : 5) + ((i * 5) % 3) + Math.sin(t * 0.08 + i * 1.3) * 1.5, 5, Math.sin(t * 0.05 + i) * 2 - e.vx * 2.4, t * 0.07 + i, [D, D, '#26102a'], V);
  if (go) for (let i = 1; i < 4; i++) SPR.draw(ctx, 'dusk', S.cx - (Math.sign(e.vx) || f) * i * 8, foot, { flip: S.flip, skin: '#7a1f38', alpha: 0.3 - i * 0.07, sy, lean });
  SPR.draw(ctx, 'dusk', S.cx, foot, { flip: S.flip, skin, sx: S.sx, sy, lean });
  const hx = S.cx + lean * 0.8; if (up > 0.6) SPR.draw(ctx, 'dusk-crown', hx + f, top + 2, { flip: S.flip, skin });
  if (up === 1) { const reach = wind ? -7 : go ? 9 : pant ? 1 : 3 + Math.sin(t * 0.06) * 1.5, hy = foot - (wind ? 21 : go ? 13 : pant ? 5 : 11); SPR.draw(ctx, 'dusk-hand', S.cx + f * (9 + reach * 0.6), hy, { flip: S.flip, skin }); SPR.draw(ctx, 'dusk-hand', S.cx - f * (8 - reach * 0.4), hy + 2, { flip: !S.flip, skin }); }
  if (fl) return; const ey = foot - Math.round(18.5 * sy), ex = hx + f * 2, col = wind ? ((t >> 2) % 2 ? (e.art ? ARTS[e.art].eyes : '#ffb347') : '#ffffff') : raging(e) ? '#ff5a3c' : '#ffb0b8';
  if (e.state === 'sleep') { if ((t >> 5) % 4 === 0) SPR.draw(ctx, 'se-slit', ex, ey, { skin: '#6e2236' }); return; }
  if (wind) { ctx.globalAlpha *= 0.55; drawHoop(ctx, ex, ey, 6 + (t % 8), 1, col, 3); ctx.globalAlpha = 1; } SPR.draw(ctx, pant ? 'se-slit' : 'se-mean', ex, ey + (pant ? 1 : 0), { flip: S.flip, skin: col });
}
// 守密影 (守火): a thick, hunched shadow that has taken on the runes of its 青焰密室; asleep it is a curled heap on the floor
function drawWarden(e, x, y, fl) {
  const skin = shadeSkin(e, fl), S = shadeStance(e, x, y), C = ROUTE_FX.keep.color, EY = '#d8f7ff', f = S.face;
  const runes = (rx, ry) => { const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * (0.55 + 0.4 * Math.sin(e.t * 0.07)); for (const [dx, dy, w, h] of [[0, 0, 1, 4], [-1, 1, 3, 1], [4, 1, 3, 1], [5, 0, 1, 4], [4, 3, 1, 1]]) R(rx + dx, ry + dy, w, h, C); ctx.globalAlpha = a0; }; // marks like the ones cut into 青焰石, breathing
  if (e.state === 'sleep' || e.state === 'rise') {
    const k = e.state === 'rise' ? Math.min(1, e.st / WARDEN.rise) : 0, br = e.state === 'sleep' ? Math.sin(e.t / 28) * 0.05 : 0;
    if (k < 0.5) { SPR.draw(ctx, 'warden-heap', S.cx, S.foot, { flip: S.flip, skin, sy: 1 + br + k * 0.3 }); SPR.draw(ctx, 'se-slit', S.cx + f * 1.5, S.foot - 7, { skin: '#3f6a8e' }); }
    else { SPR.draw(ctx, 'warden', S.cx, S.foot, { flip: S.flip, skin, sy: 0.6 + k * 0.4 }); SPR.draw(ctx, 'se-round', S.cx + f * 1.5, S.foot - Math.round(15 * (0.6 + k * 0.4)), { skin: EY }); }
    if (!fl) runes(S.cx - 4, S.foot - 5); return;
  }
  const tell = e.state === 'tell', lunge = e.state === 'lunge', pant = e.state === 'pant', st = Math.abs(e.vx) > 0.1 && e.onGround ? Math.sin(e.t * 0.25) : 0;
  const sy = tell ? 0.8 : pant ? 0.88 + Math.sin(e.st * 0.3) * 0.05 : lunge ? 0.92 : 1 + st * 0.03, sx = tell ? 1.1 : lunge ? 1.14 : 1, lean = lunge ? 4 : tell ? -2 : pant ? 2 : 0;
  if (lunge) for (let i = 1; i < 4; i++) SPR.draw(ctx, 'warden', S.cx - f * i * 7, S.foot, { flip: S.flip, skin: '#24507a', alpha: 0.34 - i * 0.08, sx, sy, lean });
  SPR.draw(ctx, 'warden', S.cx, S.foot, { flip: S.flip, skin, sx, sy, lean });
  if (!fl) { const ey = S.foot - Math.round(14.5 * sy), ex = S.cx + f * (1.5 + lean * 0.8); if (tell) { ctx.globalAlpha = 0.5; drawHoop(ctx, ex, ey, 7 + (e.st % 6), 1, C, 3); ctx.globalAlpha = 1; } SPR.draw(ctx, pant ? 'se-slit' : tell || lunge ? 'se-mean' : 'se-round', ex, ey + (pant ? 1 : 0), { flip: S.flip, skin: tell ? '#ffffff' : EY }); runes(S.cx - 4 + f * lean * 0.4, S.foot - Math.round(9 * sy)); }
}

// ---- 原初长夜: the other half of the wick, in the shape the wick fed it ----
// its robes are large, so they are cut by rule: for every row a half width, and folds that catch the light from the left
function robeRows(n, half, o = {}) {
  const rows = [], W = Math.ceil(Math.max(...Array.from({ length: n }, (_, r) => half(r)))) * 2 + 1, cx = (W - 1) / 2;
  for (let r = 0; r < n; r++) {
    let s = ''; const hw = half(r);
    for (let x = 0; x < W; x++) {
      const u = (x - cx) / (hw + 0.01); if (Math.abs(u) > 1) { s += '.'; continue; }
      if (o.face) { const fx = (x - cx - o.face[0]) / o.face[2], fy = (r - o.face[1]) / o.face[3]; if (fx * fx + fy * fy < 1) { s += '1'; continue; } }
      const fold = Math.sin(u * (o.folds || 6) + r * 0.05) * 0.32, lit = -u * 0.75 + fold + 0.35 - r / n * (o.fade == null ? 0.7 : o.fade); s += lit > 0.75 ? '4' : lit > 0.2 ? '3' : lit > -0.45 ? '2' : '1';
    }
    rows.push(s);
  }
  return rows;
}
shade('night-robe', robeRows(33, r => (r < 5 ? 3.5 + Math.sqrt(r + 0.5) * 2.9 : r < 12 ? 10 : r < 18 ? 10 + (r - 12) * 1.05 : 16.4 + Math.sin(r * 0.9) * 0.6), { face: [1, 7.5, 7, 5.2], folds: 8 }), { ink: { 1: '#040309', 2: '#0d0a1a', 3: '#191430', 4: '#322a5a', v: '#6656a8' } });
shade('still-robe', robeRows(31, r => (r < 4 ? 2.6 + Math.sqrt(r + 0.4) * 2.1 : r < 10 ? 6.8 : r < 15 ? 6.8 + (r - 10) * 0.7 : 10.3 + (r - 15) * 0.16), { folds: 7, fade: 0.35 }), { ink: { 1: '#5d6880', 2: '#8b97ae', 3: '#bcc6d6', 4: '#eef3f8', v: '#e8f0fa' } });
function drawNight(e, x, y, fl, camX) {
  const rest = e.state === 'rest' || bowed(e), rage = e.turns > 0;
  if (e.form === 'black_sun') drawBlackSun(e, x, y, fl, camX, rest, rage); else if (e.form === 'still') drawStillNight(e, x, y, fl, rest, rage); else drawStarless(e, x, y, fl, camX, rest, rage);
}
// 无星之夜: a hooded cloak of night with nothing inside it, the last few stars it swallowed going out one by one
function drawStarless(e, x, y, fl, camX, rest, rage) {
  const cx = Math.round(x + e.w / 2), sag = rest ? 0.8 : 1 + Math.sin(e.t * 0.05) * 0.02, foot = y + e.h, t = G.frame, V = fl ? '#fff1d0' : '#6656a8', D = fl ? '#ffffff' : '#0d0a1a', f = e.dir > 0 ? 1 : -1;
  for (let i = e.hist.length - 1; i >= 2; i -= 2) { const h = e.hist[i]; ctx.globalAlpha = Math.max(0, 0.2 - i * 0.014); for (const [r, w] of [[-10, 8], [-6, 13], [0, 16], [6, 15], [10, 10]]) R(h.x - camX - w, h.y + r, w * 2, 6, '#0c0913'); } // smoke behind it
  ctx.globalAlpha = 1;
  if (e.state === 'snuff' && e.target) { // its arm, all the way down to the lamp it is putting out
    const pl = e.target, k = pl.lamp.hand, hx = Math.round(pl.x + pl.w / 2 - camX), hy = Math.round(pl.y - 10 - (1 - k) * 80), pts = [];
    for (let i = 0; i <= 14; i++) { const q = i / 14, mx = cx + (hx - cx) * 0.2, my = (foot + hy) / 2 + Math.sin(t * 0.1) * 6; pts.push([(1 - q) * (1 - q) * cx + 2 * (1 - q) * q * mx + q * q * hx, (1 - q) * (1 - q) * (foot - 8) + 2 * (1 - q) * q * my + q * q * (hy - 6)]); }
    for (const [w, c] of [[6, '#6656a8'], [4, '#0d0a1a']]) for (let i = 1; i < pts.length; i++) pixelLine(ctx, pts[i - 1][0] - w / 2, pts[i - 1][1] - w / 2, pts[i][0] - w / 2, pts[i][1] - w / 2, c, w);
    R(hx - 8, hy - 9, 16, 9, '#6656a8'); R(hx - 7, hy - 8, 14, 7, '#0d0a1a'); for (let i = 0; i < 4; i++) { const l = 6 + (i % 2) * 2; R(hx - 8 + i * 4, hy - 1, 4, l + 1, '#6656a8'); R(hx - 7 + i * 4, hy - 1, 2, l, '#0d0a1a'); } // the hand, fingers spread
  }
  for (let i = 0; i < 6; i++) drawTress(ctx, cx - 14 + i * 5.6, foot - 4, (rest ? 4 : 9) + ((i * 5) % 4) + Math.sin(t * 0.08 + i * 1.3) * 2, 6, Math.sin(t * 0.04 + i) * 3 - e.vx * 2, t * 0.07 + i, [D, D, '#191430'], V); // a hem that never stops moving
  SPR.draw(ctx, 'night-robe', cx, foot, { skin: fl ? FLASH_SKIN : null, sy: sag, sx: rest ? 1.05 : 1, flip: f < 0 });
  for (let i = 0; i < 6; i++) { const w = 6; R(cx - 14 + i * 5.6 - w / 2 + 0.5, foot - 3, w, 4, D); } // (the hem grows out of the cloak: no line between them)
  if (fl) return;
  for (let i = 0; i < 9; i++) { const k = (t * 0.012 + i * 0.137) % 1, sx = cx - 13 + ((i * 11) % 26), sy = foot - 5 - ((i * 7) % 15) * sag; ctx.globalAlpha = Math.max(0, Math.sin(k * Math.PI)); R(sx, sy, 1, 1, '#ffffff'); if (i % 3 === 0) { R(sx - 1, sy, 3, 1, '#a99ae0'); R(sx, sy - 1, 1, 3, '#a99ae0'); } } // stars it swallowed, going out
  ctx.globalAlpha = 1; const ey = foot - Math.round(26 * sag), eye = rage ? '#c9a2ff' : '#f3ecff';
  if (rest) { R(cx - 5 + f, ey + 1, 4, 1, eye); R(cx + 2 + f, ey + 1, 4, 1, eye); }
  else { const o = f * 1.5; for (const s of [-1, 1]) { R(cx + o + s * 3.5 - 1.5, ey - 1, 3, 3, eye); R(cx + o + s * 3.5 - (s < 0 ? 1.5 : -0.5), ey - 2, 1, 1, rage ? eye : '#1a1430'); } if (rage) for (let i = -3; i <= 3; i++) R(cx + o + i, ey + 5 + (i & 1), 1, 1, eye); }
}
// 黑日: a black disc in a crown of dark fire; the fires it swallowed circle it
const SWALLOWED_COLOR = { lamplighter: '#ffd75e', rain_weaver: '#9fc6d8', mirror_smith: '#e8f7ff' };
function drawBlackSun(e, x, y, fl, camX, rest, rage) {
  const sx = e.shiver ? Math.round(rnd(-1, 1)) : 0, cx = Math.round(x + e.w / 2 + sx), cy = Math.round(y + e.h / 2), r = Math.round(e.w / 2 - 2), t = G.frame;
  const crown = rest ? 0.35 : e.state === 'flare' ? 1.7 : rage ? 1.25 : 1, spin = t * (rage ? 0.03 : 0.018);
  for (const [c, w, L] of [['#5a1430', 5, 1], ['#ef476f', 3, 0.72], ['#ffc2d0', 1, 0.4]]) for (let i = 0; i < 18; i++) { // the crown of dark fire
    const a = spin + i / 18 * 6.2832, len = (7 + 5 * Math.sin(t * 0.17 + i * 1.9)) * crown * L; for (let d = 0; d < len; d++) { const b = a + d * 0.035, s = Math.max(1, Math.round(w * (1 - d / len))); R(cx + Math.cos(b) * (r + d - 1) - s / 2, cy + Math.sin(b) * (r + d - 1) - s / 2, s, s, c); }
  }
  const disc = (rad, c) => { for (let i = -rad; i <= rad; i++) { const w = Math.round(Math.sqrt(Math.max(0, rad * rad - i * i))); R(cx - w, cy + i, w * 2 + 1, 1, c); } };
  disc(r + 1, fl ? '#fff1d0' : '#a32440'); disc(r, fl ? '#ffffff' : '#3a0f1c'); disc(r - 2, fl ? '#ffffff' : '#12070c'); disc(r - 5, fl ? '#ffffff' : '#060305');
  if (fl) return;
  if (rest) { // burnt out: cracks of fire across the black, and smoke
    for (const [a, b, c, d] of [[-4, -3, -10, -8], [4, -4, 9, -9], [-3, 4, -9, 9], [4, 3, 11, 6], [0, 5, 2, 12]]) { pixelLine(ctx, cx, cy, cx + a, cy + b, '#ff9bb0'); pixelLine(ctx, cx + a, cy + b, cx + c, cy + d, '#ef476f'); }
    if (t % 8 === 0) Particles.list.push({ x: e.cx + rnd(-10, 10), y: e.y + 4, vx: rnd(-0.2, 0.2), vy: -rnd(0.3, 0.7), life: 30, max: 30, color: '#2a1a20', grav: 0, size: 2 });
  } else { // two burning eyes, and a grin once it is angry
    const k = e.dir > 0 ? 3 : -3, C = rage ? '#ffd0dc' : '#ff6a8a'; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) R(cx + k + s * (3 + i), cy - 4 + (rage ? -Math.floor(i / 2) : Math.floor(i / 3)), 1, i < 4 ? 3 : 2, C);
    if (rage) for (let i = -6; i <= 6; i++) R(cx + k + i, cy + 5 - Math.round(i * i * 0.07) + (i & 1), 1, 2, '#ff6a8a');
  }
  devouredKeepers(G.run).forEach((key, i, all) => { // the swallowed fires, circling
    const a = t * 0.04 + i / all.length * 6.2832; drawFlame(ctx, cx + Math.cos(a) * (r + 13), cy + Math.sin(a) * (r + 9) + 4, 8, 5, -Math.sin(a) * 3, flamePalette(SWALLOWED_COLOR[key]), i * 2);
  });
  drawBeam(e.beam, camX, '#ffd0dc', '#ff9bb0', '#fff0f3');
}
// 凝时之夜: a pale figure without a face, and behind it a clock with both hands on 第零刻
function drawStillNight(e, x, y, fl, rest, rage) {
  const cx = Math.round(x + e.w / 2), foot = y + e.h, stopped = G.timeStop > 0, sy = rest ? 0.78 : 1 + Math.sin(e.t * 0.045) * 0.015, hy = Math.round(foot - 22 * sy), t = G.frame, c = stopped ? '#ffffff' : rage ? '#cfd9ea' : '#8f9ab0';
  ctx.globalAlpha = rest ? 0.4 : 0.9; drawHoop(ctx, cx, hy, 21, 2, c); drawHoop(ctx, cx, hy, 17, 1, '#5d6880', 2);
  for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832, L = i % 3 ? 2 : 4; for (let d = 0; d < L; d++) R(cx + Math.cos(a) * (18 - d), hy + Math.sin(a) * (18 - d), i % 3 ? 1 : 2, 1, i % 3 ? '#a9b4c6' : '#ffffff'); }
  R(cx - 1, hy - 26, 3, 5, c); R(cx, hy - 28, 1, 2, '#ffffff'); R(cx - 1, hy - 17, 2, 6, '#eef3f8'); // both hands straight up: 第零刻
  ctx.globalAlpha = 1;
  if (!rest) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { // wings of clock hands, long and thin, hardly moving
    const a = 0.32 - i * 0.44 + Math.sin(t * 0.04 + i * 0.8) * 0.05, L = 29 - i * 4; for (let d = 6; d < L; d++) { const k = d / L, w = k < 0.72 ? 1 + (k < 0.4 ? 1 : 0) : Math.max(1, Math.round(4 * (1 - (k - 0.72) / 0.28))), px = cx + s * Math.cos(a) * d, py = foot - 16 * sy + Math.sin(a) * d; R(px - (w >> 1), py - (w >> 1), w, w, k > 0.72 ? '#ffffff' : i === 1 ? '#dfe7f1' : '#a9b5c8'); }
  }
  SPR.draw(ctx, 'still-robe', cx, foot, { skin: fl ? FLASH_SKIN : stopped ? '#ffffff' : null, sy, flip: e.dir < 0 });
  if (fl) return;
  const f = e.dir > 0 ? 1 : -1, fy = foot - Math.round(25 * sy); R(cx - 4 + f, fy, 3, rest ? 1 : 3, '#2d3846'); R(cx + 2 + f, fy, 3, rest ? 1 : 3, '#2d3846'); if (rage && !rest) { R(cx - 3 + f, fy + 1, 1, 1, '#8fdcff'); R(cx + 3 + f, fy + 1, 1, 1, '#8fdcff'); } // two hollows where eyes would be
  R(cx - 1, foot - Math.round(14 * sy), 3, 1, '#f2b93b'); R(cx, foot - Math.round(13 * sy), 1, 5, '#c98f2a'); // the key of a clock on its breast
  if (stopped && t % 10 === 0) Particles.list.push({ x: e.cx + rnd(-20, 20), y: hy + rnd(-20, 20), vx: 0, vy: 0, life: 20, max: 20, color: '#e8f7ff', grav: 0, size: 1 });
}
// what is left of the night once it is beaten: the wick's own shape in the dark, reaching toward it.
// In 孤焰新王 it flows into the wick ('merge'); in 破晓之芯 one stroke of blue fire parts them and it comes apart ('cut').
const NIGHT_WICK = { key: 'nightwick', of: (ch, col) => ({ o: '#8676cf', q: '#191430', r: '#271d42', R: '#43346e' }[ch] || ['#0a0712', '#100c1c', '#191430', '#241c40', '#3a2f62'][letterLight(ch, col)]) };
function nightRemnant(r, x, y) {
  const p = G.player, d = p && p.cx < r.x ? -1 : 1, bob = Math.sin(G.frame * 0.06) * 2, k = clamp(r.t / 60, 0, 1); let fy = y + bob + 8, a = 0.5 + 0.5 * k;
  if (r.state === 'merge' && p) { const m = clamp(r.t / 40, 0, 1); x += (p.cx - G.camX - x) * m; fy += (p.y + p.h - fy) * m; a = 1 - m; }
  if (r.state === 'cut') {
    const c = clamp(r.t / 14, 0, 1); a = 1 - clamp((r.t - 14) / 40, 0, 1);
    ctx.globalAlpha = 0.95 * (1 - clamp((r.t - 24) / 20, 0, 1)); for (const [w, col] of [[5, '#2f8fb0'], [3, '#7fdcf0'], [1, '#ffffff']]) pixelLine(ctx, x - 28 - (w >> 1), fy - 34 - (w >> 1), x - 28 + 56 * c - (w >> 1), fy - 34 + 40 * c - (w >> 1), col, w); ctx.globalAlpha = 1; // the stroke
  }
  if (a <= 0.02) return true;
  drawThrough(ctx, x, fy, a, (q, px, py) => {
    drawFlame(q, px, py - 19, 12, 8, d * 1.5, ['#4b3d80', '#191430', '#0a0712'], 3); for (const o of [-3, 3]) SPR.draw(q, 'wick-foot', px + o, py, { flip: d < 0, skin: NIGHT_WICK });
    SPR.draw(q, 'wick', px, py - 2, { flip: d < 0, skin: NIGHT_WICK }); SPR.draw(q, 'eyes-open', px + d, py - 10, { flip: d < 0, skin: '#e8dcff' });
    drawLimb(q, px + d * 5, py - 7, px + d * 11, py - 8, 2, '#191430', null, '#8676cf'); SPR.draw(q, 'wick-hand', px + d * 12, py - 8, { skin: NIGHT_WICK }); // a small arm, held out
  });
  return true;
}

// ---- 顽影: a small shadow that only wants to play (toys.js) ----
shade('kid', [
  '.4.........4.',
  '444.......444',
  '4334.444.4334',
  '.33444444433.',
  '..444444443..',
  '.44444443333.',
  '.44444433333.',
  '.44444433333.',
  '.34444333332.',
  '..333333332..',
  '.qrrrrrrrrq..',
  '..rrrrrrrr...',
  '..344433332..',
  '.34443333332.',
  '.34433333332.',
  '..333333322..'
], { ink: { 1: '#1d1538', 2: '#33275c', 3: '#4b3b82', 4: '#7560b8', v: '#b9a4f2', q: '#8a5a1c', r: '#f2a93b' } });
SPR.add('kid-eyes', ['WWW.WWW', 'WWe.WWe', 'WWe.WWe', 'b.....b'], { ax: 3.5, ay: 2 });
SPR.add('kid-laugh', ['.W...W.', 'W.W.W.W', '.......', 'b.WWW.b'], { ax: 3.5, ay: 2 });
SPR.add('kid-blink', ['.......', 'WWW.WWW', '.......', 'b.....b'], { ax: 3.5, ay: 2 });
function drawKid(q, camX) {
  const px = Math.round(q.x - camX); if (px < -30 || px > VW + 30) return;
  const c = TOYS[q.kind].color, t = G.frame, pose = q.pose, y = Math.round(q.y - q.hop), f = q.face, laugh = pose === 'giggle' || pose === 'cheer', run = pose === 'run';
  const breath = run || pose === 'cheer' ? 0 : Math.sin(t * 0.07) * 0.03, shake = pose === 'no' ? [0, 1, 0, -1][(t >> 2) % 4] : pose === 'giggle' ? (t >> 2) % 2 : 0, x = px + shake;
  const glow = q.state === 'over' && q.t > 70 ? Math.round(clamp((q.t - 70) / 130, 0, 1) * 8) / 8 : 0, skin = { key: 'kid' + c + glow, of: (ch, col) => { const own = ch === 'r' ? c : ch === 'q' ? mixHex(c, '#2a1430', 0.45) : col; return glow ? mixHex(own, '#e8ffb0', glow * 0.8) : own; } };
  const s0 = run ? Math.sin(t * 0.5) * 3 : 0; for (const [o, k] of [[-3, s0], [3, -s0]]) { R(x + o + k * f - 2, y - 3 - Math.max(0, k * 0.7), 4, 3, '#b9a4f2'); R(x + o + k * f - 1, y - 2 - Math.max(0, k * 0.7), 3, 2, '#4b3b82'); } // feet
  const arm = (sx, a, len = 6) => { const hx = x + sx + Math.cos(a) * len * Math.sign(sx), hy = y - 8 + Math.sin(a) * len; drawLimb(ctx, x + sx, y - 8, hx, hy, 2, skin.of('3', '#4b3b82'), null, skin.of('v', '#b9a4f2')); };
  if (pose === 'cheer') { arm(-5, -1.2 + Math.sin(t * 0.4) * 0.2); arm(5, -1.2 - Math.sin(t * 0.4) * 0.2); } else if (pose === 'wave') { arm(5 * f, -1.1 + Math.sin(t * 0.25) * 0.4); arm(-5 * f, 0.9, 4); } else if (pose === 'point') { arm(5 * f, -0.1, 8); arm(-5 * f, 0.9, 4); } else { arm(-5, 0.9 + s0 * 0.1, 4); arm(5, 0.9 - s0 * 0.1, 4); }
  SPR.draw(ctx, 'kid', x, y - 1, { flip: f < 0, skin, sy: 1 + breath, lean: run ? 2 : 0 });
  R(x - 7 * f + (f > 0 ? -2 : 0), y - 7 + Math.sin(t * 0.15) * 1.5, 3, 2, c); R(x - 9 * f + (f > 0 ? -2 : 0), y - 6 + Math.sin(t * 0.15 - 0.8) * 2, 3, 2, mixHex(c, '#ffffff', 0.3)); // one end of its ribbon, flying
  SPR.draw(ctx, laugh ? 'kid-laugh' : t % 150 < 6 ? 'kid-blink' : 'kid-eyes', x + f * 1.5, y - 10, { flip: f < 0 });
  if (q.state === 'over' && glow) for (let i = 0; i < 4; i++) { const a = t * 0.06 + i * 1.57; R(x + Math.cos(a) * 13, y - 9 + Math.sin(a) * 9, 2, 2, '#e8ffb0'); }
}
