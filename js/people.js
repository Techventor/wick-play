'use strict';
// ---- the people: the old match, the townsfolk, the keepers of the fire ----
// Drawn like the wick (sprites.js): rows of letters, all of them facing right. The digits are the clothes and hair of
// whoever is drawn, so that one picture can dress several people:
//   1 2 3 4  first cloth, dark to light    5 6 7  second cloth    8 9 0  hair
const inkSkin = (key, ink) => ({ key, ink, of: (ch, col) => ink[ch] || col });
const LINE = { line: 'o' };

// ---- the townsfolk ----
SPR.add('p-man', [
  '....33333.....',
  '..3333333222..',
  '..3332222222..',
  '..22222222222.',
  '..991111111111',
  '..98SSSSSSSs..',
  '..98SSSSSSSs..',
  '..98SSSSSSSs..',
  '..98SSSSSSSSs.',
  '...8sSSSSSSs..',
  '...8zsSSSSs...',
  '....zzssss....',
  '...6.zzzz.6...',
  '..6677447776..',
  '.667744447776.',
  '.662774477266.',
  '.662777777266.',
  '.562777777265.',
  '..52777777255.',
  '..52677776255.',
  '...1nnYnnnn...',
  '...122211222..',
  '...122211222..',
  '...12221.222..',
  '...12221.222..',
  '...1222..222..',
  '...nNNN..nNNN.',
  '...nNNMN.nNNMN'
], LINE);
SPR.add('p-woman', [
  '..099.........',
  '.09998........',
  '.8999800000...',
  '..88099999990.',
  '..09999999999.',
  '..99999999999.',
  '..9999SSS9999.',
  '..998SSSSSS99.',
  '..98SSSSSSSS9.',
  '..98SSSSSSSs..',
  '..98sSSSSSSs..',
  '...8zsSSSSs...',
  '.....zzss.....',
  '...33JJJJ32...',
  '..3333JJ3332..',
  '..3337777322..',
  '..2337777322..',
  '..2337777321..',
  '...256667511..',
  '...356666532..',
  '..33777776322.',
  '..33777776332.',
  '.333777776332.',
  '.3337777763322',
  '.3337777766322',
  '33337777766322',
  '23337777766321',
  '.222255555211.',
  '...nNN..nNN...'
], LINE);
SPR.add('p-elder', [
  '....SSSS......',
  '...SSSSSSs....',
  '..SSSSSSSSs...',
  '..0SSSSSSSs...',
  '.00SSSSSSSSs..',
  '.900SSSSSSSs..',
  '.900SSSSSSSSs.',
  '.990S0000000s.',
  '..90000SS0000.',
  '...9000000009.',
  '...3900000093.',
  '..333900000933',
  '..3333900093322',
  '.33333390933322',
  '.33343337333322',
  '.33343333333322',
  '.33343333333322',
  '.25566666666552',
  '.23343376333321',
  '.23343367333321',
  '..2343336333321',
  '..2343333333321',
  '..23433333433211',
  '..23433333433211',
  '..2343333433221.',
  '..1222222222211.',
  '....nNN..nNN....'
], LINE);
SPR.add('p-lady', [
  '....000000....',
  '..0099999990..',
  '.009999999999.',
  '.099999999999.',
  '.09999SSS9999.',
  '.0998SSSSSS99.',
  '.998SSSSSSSS9.',
  '.998SSSSSSSs..',
  '.998sSSSSSSs..',
  '.0998zsSSSs...',
  '.0998.zsss....',
  '..998677776...',
  '..08677777766.',
  '..098666666665',
  '..998366663335',
  '..09833443332.',
  '...983344332..',
  '...08334433...',
  '...993555552..',
  '...8334443322.',
  '...3334443332.',
  '..33344433332.',
  '..333444333322',
  '.3333444333322',
  '.3334444433322',
  '.33334444333322',
  '.2333344433332',
  '..22222222221.',
  '....nN..nN....'
], LINE);
SPR.add('p-youth', [
  '...0..0.......',
  '..00090000....',
  '.0999999999...',
  '.99999999999..',
  '.999999999999.',
  '..99S9SS9S99..',
  '..98SSSSSSSs..',
  '..98SSSSSSSs..',
  '..98SSSSSSSSs.',
  '...8sSSSSSSs..',
  '....zsSSSSs...',
  '...4444444....',
  '..344433343...',
  '..633336643...',
  '..66777763....',
  '.6667777766...',
  '.6567777765...',
  '.5567777765...',
  '.5566777665...',
  '..566666665...',
  '..555555555...',
  '...122.122....',
  '...122.122....',
  '...122.122....',
  '...122.122....',
  '...nNN.nNN....',
  '...nNNNnNNN...'
], LINE);
SPR.add('p-girl', [
  '...000000...',
  '..09999990..',
  '.0999999999.',
  '4099999999904',
  '9.999SS9999.9',
  '09.8SSSSSS8.09',
  '99.SSSSSSSs.99',
  '98.SSSSSSSs.98',
  '.8.sSSSSSSs.8.',
  '....zSSSSz....',
  '.....zss......',
  '....33443.....',
  '...3344433....',
  '...3344433....',
  '..334444433...',
  '..334444433...',
  '.33344444333..',
  '..222222222...',
  '....ss.ss.....',
  '....JJ.JJ.....',
  '....nN.nN.....'
], LINE);
SPR.add('p-boy', [
  '....3333....',
  '..33333322..',
  '..33332222..',
  '..222222222.',
  '..9111111111',
  '..9SSSSSSs..',
  '..8SSSSSSs..',
  '..8SSSSSSSs.',
  '..8sSSSSSs..',
  '...zsSSSs...',
  '....zzs.....',
  '...66777....',
  '..6627726...',
  '..6627726...',
  '..5627726...',
  '...122221...',
  '...122221...',
  '...12.122...',
  '...ss..ss...',
  '...nN..nN...',
  '...nNN.nNN..'
], LINE);
SPR.add('p-granny', [
  '.....3333.......',
  '...33444333.....',
  '..3444433333....',
  '..34433333332...',
  '..34333SSS332...',
  '..3432SSSSSS3...',
  '..3320SSSSSSs...',
  '..3320SSSSSSs...',
  '..2330sSSSSSSs..',
  '..2333zsSSSSs...',
  '...23337zss.....',
  '...66774774.....',
  '..667777477766..',
  '..6677774777766.',
  '..66677747777665',
  '..66676747677665',
  '..5666764766SS65',
  '..5566665566sSs5',
  '...55555555555n..',
  '..1222222222222..',
  '..12222222222222.',
  '.112222222222222.',
  '.1111111111111NNN'
], LINE);
SPR.add('p-sitter', [
  '....00000.......',
  '..009999990.....',
  '..0999999999....',
  '..9999999999....',
  '..99999S9999....',
  '..8999SSSSSs....',
  '..898SSSSSSs....',
  '...88SSSSSSs....',
  '...88zsSSSs.....',
  '...667zzzs......',
  '..6677777111....',
  '..667777122221..',
  '..667776122222..',
  '..566777712222..',
  '..5566777sS222..',
  '..5556666sS222..',
  '...1555551.222..',
  '..11222221.122..',
  '..1122222.1122..',
  '..1111111.nNNNN.'
], LINE);
// faces, drawn over the head: the eyes of the townsfolk are two dots and a blush
SPR.add('f-open', ['e..e', 'e..e', '....', 'b...'], { ax: 2, ay: 1 });
SPR.add('f-shut', ['.....', 'ee.ee', '.....', '.....'], { ax: 2.5, ay: 1 });
SPR.add('f-happy', ['.....', 'ee.ee', '.....', 'b.ZZ.'], { ax: 2.5, ay: 1 });
// an arm, straight out from the shoulder; it is turned to hang, reach or wave
SPR.add('p-arm', ['.oooooo.', 'o6667sSo', 'o5666sso', '.oooooo.'], { ax: 1.5, ay: 2 });
SPR.add('p-arm-small', ['.oooo.', 'o67sSo', '.oooo.'], { ax: 1, ay: 1.5 });

// who stands about the town: picture, clothes and hair, and where the face, the shoulder and the arm go
// (face: from the middle of the feet; arm: the shoulder; sleeve: the cloth of the arm, dark to light)
const CLOTH = {
  blue: ['#26325a', '#3d5688', '#5f83b8', '#93b6da'], green: ['#24463a', '#3d6e4c', '#649a5c', '#a3c878'], red: ['#5e2032', '#9a3440', '#cf5a50', '#f0957a'],
  plum: ['#3a2448', '#5f3c70', '#8d5f98', '#bd92bf'], ochre: ['#5c3a1e', '#936027', '#cd9238', '#f0c468'], grey: ['#34353f', '#555866', '#7f8494', '#b0b6c2'],
  teal: ['#173f46', '#2b6a6e', '#4c9a94', '#8bcbb9'], brown: ['#3c2622', '#64402f', '#916245', '#bd9067'], cream: ['#7d6650', '#b59a78', '#e0cba2', '#f8ecd0'], rose: ['#6a2c48', '#a84a68', '#d97a8c', '#f5b0b0']
};
const HAIR = { black: ['#1d1826', '#352c42', '#57496a'], brown: ['#38221c', '#5f3a28', '#90603c'], red: ['#612419', '#a0442a', '#d8763e'], fair: ['#8a5f28', '#c99a44', '#f2d27c'], grey: ['#6d6a78', '#9c9aa8', '#d2d2dc'], white: ['#a8a4b4', '#d6d4de', '#fbfaf5'] };
const dress = (a, b, h) => ({ 1: CLOTH[a][0], 2: CLOTH[a][1], 3: CLOTH[a][2], 4: CLOTH[a][3], 5: CLOTH[b][1], 6: CLOTH[b][2], 7: CLOTH[b][3], 8: HAIR[h][0], 9: HAIR[h][1], 0: HAIR[h][2] });
const FOLK = {
  man: { art: 'p-man', face: [2, -21], arm: [4, -13], sleeve: 'b', wear: [['brown', 'cream', 'brown'], ['blue', 'ochre', 'black'], ['green', 'cream', 'red']] },
  woman: { art: 'p-woman', face: [2, -20], arm: [3, -13], sleeve: 'a', wear: [['blue', 'cream', 'brown'], ['rose', 'cream', 'black'], ['teal', 'cream', 'red']] },
  elder: { art: 'p-elder', face: [2, -22], arm: [4, -13], sleeve: 'a', stick: true, wear: [['plum', 'ochre', 'white'], ['grey', 'red', 'white'], ['green', 'ochre', 'grey']] },
  lady: { art: 'p-lady', face: [2, -21], arm: [4, -14], sleeve: 'b', reach: true, wear: [['red', 'cream', 'fair'], ['teal', 'ochre', 'black'], ['plum', 'rose', 'red']] },
  youth: { art: 'p-youth', face: [2, -20], arm: [3, -12], sleeve: 'b', reach: true, wear: [['red', 'blue', 'red'], ['ochre', 'green', 'brown'], ['teal', 'plum', 'fair']] },
  girl: { art: 'p-girl', face: [1, -14], arm: [3, -8], sleeve: 'a', small: true, wear: [['red', 'cream', 'fair'], ['ochre', 'cream', 'brown'], ['blue', 'cream', 'red']] },
  boy: { art: 'p-boy', face: [1.5, -14], arm: [3, -8], sleeve: 'b', small: true, wear: [['blue', 'cream', 'brown'], ['green', 'red', 'black'], ['brown', 'ochre', 'fair']] },
  granny: { art: 'p-granny', face: [2, -17], arm: null, sleeve: 'b', wear: [['red', 'plum', 'white'], ['teal', 'brown', 'grey'], ['ochre', 'blue', 'white']] },
  sitter: { art: 'p-sitter', face: [1.5, -14], arm: null, sleeve: 'b', wear: [['brown', 'green', 'black'], ['grey', 'red', 'brown'], ['blue', 'cream', 'fair']] }
};
for (const [id, f] of Object.entries(FOLK)) f.skins = f.wear.map((w, i) => { const ink = dress(...w); return Object.assign(inkSkin(`${id}${i}`, ink), { arm: inkSkin(`${id}${i}arm`, f.sleeve === 'a' ? { 5: ink[2], 6: ink[3], 7: ink[4] } : {}) }); });
const FOLK_KINDS = [['man', 'woman', 'elder'], ['lady', 'youth'], ['girl', 'boy'], ['granny', 'sitter']]; // by the kind of statue (level.js)

// the same people seen from far off (the opening): the legs are drawn as they walk
const TINY = {
  man: ['.333.', '33333', '.9SS.', '.sSS.', '43332', '43332', 'S332s', '.555.'], woman: ['.990.', '998SS', '98sSS', '98333', '.4333', 'S433s', '.4332', '43332', '43332'],
  elder: ['.000..', '00SS..', '.sSS.M', '.000.M', '43332M', '4333SM', '43332M', '43332M', '43332M'], child: ['.990', '99SS', '.sSS', '4333', 'S33s', '.55.'],
  carrier: ['.MMMN.', 'MmMmMN', '.9SS..', '.sSS..', '43332.', 'S3332.', '.3332.', '.5555.'], granny: ['.333..', '3300S.', '33sSS.', '.333..', '43332.', '4666S.', '46662.', '43332.']
};
for (const [id, rows] of Object.entries(TINY)) SPR.add('t-' + id, rows, { ax: 2.5 });
const TINY_SKINS = [['man', 'blue', 'brown', 'brown'], ['woman', 'red', 'cream', 'black'], ['child', 'ochre', 'blue', 'red'], ['elder', 'plum', 'grey', 'white'], ['carrier', 'green', 'brown', 'black'], ['granny', 'teal', 'cream', 'grey'], ['woman', 'ochre', 'cream', 'fair'], ['child', 'rose', 'plum', 'brown'], ['man', 'grey', 'red', 'black'], ['woman', 'blue', 'cream', 'red'], ['elder', 'brown', 'grey', 'grey'], ['child', 'green', 'ochre', 'fair']].map(([kind, a, b, h], i) => ({ kind, skin: inkSkin('tiny' + i, dress(a, b, h)) }));
// x, y: between the feet; step: which foot is forward (null: standing); wax: 0–1, how far they have turned
function drawTiny(q, x, y, i, dir, step, wax = 0) {
  const T = TINY_SKINS[i % TINY_SKINS.length], X = Math.round(x), leg = wax > 0.5 ? '#c9b896' : '#3a2c34', a0 = q.globalAlpha, body = (skin, a) => { q.globalAlpha = a0 * a; SPR.draw(q, 't-' + T.kind, X, y - 1, { flip: dir < 0, skin }); q.globalAlpha = a0; };
  q.fillStyle = leg; if (step == null) { q.fillRect(X - 1, y - 2, 1, 2); q.fillRect(X + 1, y - 2, 1, 2); } else { q.fillRect(X - 1 - (step ? 1 : 0), y - 2, 1, step ? 1 : 2); q.fillRect(X + 1 + (step ? 1 : 0), y - 2, 1, step ? 2 : 1); }
  if (wax < 1) body(T.skin, 1); if (wax > 0) body(WAX_SKIN, wax);
}
// forehead to the ground (孤焰新王)
SPR.add('p-bow', [
  '.....33333.........',
  '...334444333.......',
  '..34444433333......',
  '.3444433333333.990.',
  '.344333333333399990',
  '.333333333332299SS9',
  '2333333333222.9SSSs',
  '55222222222233.sSs.',
  'nn5552222.33333SSSS'
], LINE);
// one of the townsfolk in an ending. pose: 'cheer' (both arms up), 'kneel' (on their knees, arms up), 'bow', 'wax' (asleep in it), 'stand'
function drawFolk(q, x, y, who, v, pose, face = 1, t = 0) {
  const f = FOLK[who], skin = f.skins[v], flip = face < 0, down = pose === 'kneel' ? 7 : 0;
  if (pose === 'bow') { SPR.draw(q, 'p-bow', x, y, { flip, skin }); return; }
  if (pose === 'wax') { SPR.draw(q, f.art, x, y, { flip, skin: WAX_SKIN }); SPR.draw(q, 'f-shut', x + f.face[0] * face, y + f.face[1], { flip, skin: '#8a7a64' }); return; }
  const up = (s, a) => { if (f.arm) SPR.turn(q, f.small ? 'p-arm-small' : 'p-arm', x + (s > 0 ? f.arm[0] : f.arm[0] - 7) * face, y + down + f.arm[1], a, { flip: face < 0, skin: skin.arm }); }, raise = pose === 'cheer' || pose === 'kneel';
  q.save(); q.beginPath(); q.rect(x - 40, y - 60, 80, 60); q.clip();
  if (raise) up(-1, -2.25 + Math.sin(t) * 0.12); SPR.draw(q, f.art, x, y + down, { flip, skin }); SPR.draw(q, pose === 'cheer' ? 'f-happy' : pose === 'kneel' ? 'f-shut' : 'f-open', x + f.face[0] * face, y + down + f.face[1], { flip }); if (raise) up(1, -0.86 - Math.sin(t) * 0.12);
  q.restore();
}

// ---- 老火柴: a used-up match in a patched cloak; his head is what is left of the red ----
SPR.add('match', [
  '.....33333.....',
  '...333443322...',
  '..33444433222..',
  '..344443332221.',
  '.33444333322221',
  '.33343333322221',
  '.23333333222211',
  '..2233322222111',
  '...22222222111.',
  '...mMMMMMMMn...',
  '...mMMMMMMMN...',
  '...mMMMMMMMN...',
  '...mMMMMMMMMN..',
  '...mM0000M00N..',
  '...0000000000..',
  '....90000000...',
  '...5690000965..',
  '..566790009665.',
  '..5677669766655',
  '.55676666666655',
  '.55676666666655',
  '.55676YY6666655',
  '.55676yY6666655',
  '..5576666666655',
  '..555666566655.',
  '...55655655.5..',
  '....5.mMN.5....',
  '......mMN......',
  '......mMN......',
  '......MNn......'
], { line: 'o', ax: 7.5, ink: { 1: '#5a1c22', 2: '#8e2c28', 3: '#c94a38', 4: '#f08a62', 5: '#33384c', 6: '#4f5872', 7: '#76829c', 9: '#c4bcb0', 0: '#f4efe2' } });
SPR.add('match-hand', ['.oo.', 'oMmo', 'oNMo', '.oo.'], { ax: 2, ay: 2 });
SPR.add('match-eyes', ['00..00', 'e...e.'], { ax: 3, ay: 1, ink: { 0: '#f4efe2' } });
SPR.add('match-shut', ['00..00', 'ee..ee'], { ax: 3, ay: 1, ink: { 0: '#f4efe2', e: '#7a4f38' } });

// ---- the keepers ----
// Each one is a head and a body, so that they can bow, look up and doze; arms, poles, sleeves and hair are drawn as they move.
const KEEPER_INK = {
  hel: { 1: '#1f1a30', 2: '#352d4e', 3: '#524675', 4: '#7f6fa6', 5: '#5a2230', 6: '#93383c', 7: '#cf6a4c', 8: '#7d7888', 9: '#b3aebc', 0: '#f1eee8', S: '#f3d7a8', s: '#dcb383', z: '#ad805c', Z: '#7d5746' },
  myra: { 1: '#17415a', 2: '#28708a', 3: '#4fa3b4', 4: '#9adcdf', 5: '#3f7c98', 6: '#86c2d8', 7: '#e2f6fa', 8: '#121a2c', 9: '#20324a', 0: '#41668a', S: '#f3f6f0', s: '#d3e2e2', z: '#9bb6c0', Z: '#6c8a9a' },
  wynn: { 1: '#1f2740', 2: '#34466a', 3: '#52709a', 4: '#8fb0d0', 5: '#4a2f28', 6: '#7f5638', 7: '#b58654', 8: '#76849a', 9: '#aebccc', 0: '#eef4fa' },
  arno: { 1: '#2f2440', 2: '#4d3b62', 3: '#715a8a', 4: '#a08ab8', 5: '#6a4420', 6: '#a8722e', 7: '#e0b058', 8: '#8d8a9c', 9: '#c0becb', 0: '#f6f4ee' }
};
const KEEPER = Object.fromEntries(Object.entries(KEEPER_INK).map(([k, ink]) => [k, inkSkin('kp-' + k, ink)]));
SPR.add('hel-head', [
  '....2222222.....',
  '...24333332.....',
  '...24333322.....',
  '...24333322.....',
  '...23333221.....',
  '...yYuYYYyy.....',
  '...22222221.....',
  '.44333333333332.',
  '..222222222222..',
  '...99SSSSSss....',
  '...98SSSSSSs....',
  '...98SSSSSSss...',
  '...98SSSSSSSs...',
  '....8sSSSSSsz...',
  '....s00000000...',
  '....z00sss000...',
  '.....zssssz.....'
], { line: 'o', ax: 7 });
SPR.add('hel-body', [
  '.....7666667......',
  '....776666677.....',
  '..33377666673322..',
  '.3443333333333222.',
  '.34433333333333222',
  '344333333333333222',
  '344333333333333222',
  '343333333333332221',
  '333333333333332221',
  '222222222222222211',
  '..23322u2223221...',
  '..2332222223221...',
  '..23322u2223221...',
  '..2332222223221...',
  '.23332222233222...',
  '.233322u2223322...',
  '.2333222222333221.',
  '.2333211222333221.',
  '23332211.122333221',
  '23332211.112333221',
  '2333211...12333221',
  '222211.....1222211'
], { line: 'o', ax: 9 });
SPR.add('hel-kneel', [
  '.....7666667......',
  '....776666677.....',
  '..33377666673322..',
  '.3443333333333222.',
  '344333333333333222',
  '344333333333333222',
  '333333333333332221',
  '222222222222222211',
  '..23322u22232211..',
  '.2333222222333221.',
  '.23332222233333221',
  '233322222233333322',
  '222222222222222221'
], { line: 'o', ax: 9 });
SPR.add('k-boot', ['.nn...', '.nN...', 'nNNNN.', 'nnnnnn'], { line: 'o', ax: 3, ay: 4 });
SPR.add('k-hand', ['.oo.', 'oSso', 'oszo', '.oo.'], { ax: 2, ay: 2 });
SPR.add('k-lantern', [
  '...ooo...',
  '..oY.Yo..',
  '..oyYyo..',
  '.oyYYuyo.',
  'oyyyyyyyo',
  '.oUuuUYo.',
  '.oUUuuYo.',
  '.oUUuuYo.',
  '.oUUuuYo.',
  '.oUuuUYo.',
  'oyYYYYyyo',
  '.ooooooo.'
], { ax: 4.5, ay: 1 });
SPR.add('myra-head', [
  '.....000000......',
  '...0099999900....',
  '..009999999990...',
  '.00999999999999..',
  '.09979979979979..',
  '.0999999999999 9.',
  '.099999SSSS9999..',
  '.09998SSSSSS999..',
  '.0998SSSSSSSS99..',
  '.0998SSSSSSSs99..',
  '.0998SSSSSSSs89..',
  '.0998sSSSSSSs89..',
  '.09988zsSSSs889..',
  '..0988.zss..89...'
], { line: 'o', ax: 9 });
SPR.add('myra-body', [
  '......3SS3......',
  '....334444332...',
  '...33444444332..',
  '...33444444332..',
  '...23344443322..',
  '....233443322...',
  '....677777766...',
  '....334444332...',
  '...33344443332..',
  '...33444444332..',
  '..3334444443332.',
  '..3344444444332.',
  '..3344455444332.',
  '.33344566544332.',
  '.334456666544332',
  '3344566776654432',
  '3445667777665443'
], { line: 'o', ax: 8 });
SPR.add('myra-kneel', [
  '......3SS3........',
  '....334444332.....',
  '...33444444332....',
  '...33444444332....',
  '...23344443322....',
  '....677777766.....',
  '..33344444433332..',
  '.3334444444443332.',
  '333444455444443332',
  '334445566655544433',
  '222333445555444332'
], { line: 'o', ax: 8 });
SPR.add('wynn-head', [
  '......0..0.....',
  '...000990990...',
  '..09999999999..',
  '.0999999999999.',
  '.99999909S99S9.',
  '.99990SSSSSSS..',
  '.9998SSSSSSSs..',
  '.n98zSSSSSSSs..',
  '.nn.zsSSSSSSSs.',
  '.....sSSSSSSs..',
  '......zsSSSs...',
  '.......zss.....'
], { line: 'o', ax: 9 });
SPR.add('wynn-body', [
  '....33JJ332...',
  '..33337733332.',
  '.3343366633322',
  '.3343677763322',
  '.2343677763322',
  '.2336677766321',
  '..23677776632.',
  '..22555555522.',
  '...2677776621.',
  '...2677776621.',
  '...267777662..',
  '...267777662..',
  '...267776662..',
  '...256666652..',
  '...1125 5211..',
  '...112..112...',
  '...112..112...',
  '...112..112...'
], { line: 'o', ax: 7 });
SPR.add('wynn-kneel', [
  '....33JJ332.....',
  '..33337733332...',
  '.3343366633322..',
  '.3343677763322..',
  '.2343677763322..',
  '.23366777663222.',
  '..225555555222..',
  '..2222222222222.',
  '.12222222222222n',
  '.1111111111111nN'
], { line: 'o', ax: 7 });
SPR.add('k-mirror', [
  '..iIIIi..',
  '.IJJJJjI.',
  'iJgJJjjji',
  'IJJJjjjjI',
  'IJJjjjIjI',
  'IJjjjIIjI',
  'ijjjIIjji',
  '.IjIIjjI.',
  '..iIIIi..',
  '...nM....',
  '...nM....',
  '...nN....'
], { line: 'o', ax: 4.5, ay: 10 });
SPR.add('arno-head', [
  '.....0000......',
  '...00999990....',
  '..0999999999...',
  '..099SSSSS99...',
  '..09SSSSSSSs...',
  '..09SSSSSSSs...',
  '..08SSSSSSSs...',
  '..08SSSSSSSSs..',
  '..0800000000...',
  '...000SSS000...',
  '...900000009...',
  '....9000009....',
  '.....90009.....'
], { line: 'o', ax: 7.5 });
SPR.add('arno-sit', [
  '......33366333......',
  '....33366666333.....',
  '...3336666663333....',
  '..333336666333332...',
  '..344333333333322...',
  '.3443333333333322...',
  '.3443333uY33333222..',
  '.344333uYYy3333222..',
  '.2343333yy33332221..',
  '.2343333333333 221..',
  '.2234333333333221...',
  '..223333333333221...',
  '.33333333333333332..',
  '3344433333333444332.',
  '34444433333344444332',
  '23333322222233333322',
  '.112222211112222211.'
], { line: 'o', ax: 9.5 });
SPR.add('arno-stand', [
  '......33366333......',
  '....33366666333.....',
  '...3336666663333....',
  '..333336666333332...',
  '..344333333333322...',
  '.3443333333333322...',
  '.3443333uY33333222..',
  '.344333uYYy3333222..',
  '.2343333yy33332221..',
  '.2343333333333 221..',
  '..56666666666665....',
  '..23433333333321....',
  '..23433337333321....',
  '..23433336333321....',
  '..234333333333211...',
  '.2334333333333321...',
  '.2334333333343321...',
  '.23343333333433211..',
  '.23343333333433211..',
  '.22333333333332221..',
  '..11122222222111....',
  '....nNN...nNN.......'
], { line: 'o', ax: 9.5 });
SPR.add('k-mallet', [
  '..............NMMMN',
  '..............NmMMN',
  'nNNNNNNNNNNNNNNmMMN',
  'nMMMMMMMMMMMMMNmMMN',
  '..............NmMMN',
  '..............NnnnN'
], { line: 'o', ax: 6, ay: 3 });

SPR.add('hel-eyes', ['00..00', '.e..e.', '.e..e.'], { ax: 3, ay: 2, ink: { 0: '#f1eee8' } });
SPR.add('hel-shut', ['00..00', '......', 'ee..ee'], { ax: 3, ay: 2, ink: { 0: '#f1eee8', e: '#5b3c34' } });
SPR.add('k-glasses', ['.ii..ii.', 'iJeiiJei', 'iJJiiJJi', '.ii..ii.'], { ax: 4, ay: 2 });
SPR.add('k-glasses-shut', ['.ii..ii.', 'iJJiiJJi', 'ieeiieei', '.ii..ii.'], { ax: 4, ay: 2 });
SPR.add('umbrella', [
  '.................MM................',
  '............33334444333............',
  '........33333444444433333322.......',
  '.....333333344444443333333322222...',
  '...33333333444444433333333332222222',
  '..333333334444444433333333333222222',
  '.33333333344444443333333333332222222',
  '333333333444444433uu3333333333222222',
  '3322333322344443322uu3333223332221122',
  '.1....33....4433....333....322...11.'
].map(r => r.slice(0, 36)), { line: 'o', ax: 17.5, ay: 4, ink: { 1: '#35233f', 2: '#573a5e', 3: '#80567f', 4: '#b184a4' } });
SPR.add('umbrella-shut', ['..n..', '..N..', '.232.', '.232.', '.2331', '.2331', '.2331', '.2331', '..231', '..21.', '..M..', '..M..', '..M..', '..M..', '.MM..'], { line: 'o', ax: 2.5, ay: 13, ink: { 1: '#35233f', 2: '#573a5e', 3: '#80567f' } });
SPR.add('dew-bottle', ['.nN.', '.jJ.', 'jJgj', 'bCCb', 'bCgb', 'bCCb', '.bb.'], { line: 'o', ax: 2, ay: 2, ink: { b: '#4a8fb4', C: '#9fe0f2', j: '#a3c4d8', J: '#e6f7ff' } });

// ---- how they are put together ----
const mixSkin = (skin, to, k) => { const q = Math.round(clamp(k, 0, 1) * 8); return q ? { key: `${skin.key}>${to}${q}`, of: (ch, col) => mixHex(skin.of(ch, col), to, q / 8) } : skin; };
const LAYER = document.createElement('canvas'); LAYER.width = 160; LAYER.height = 140; const LAYER_Q = LAYER.getContext('2d');
// everything fn(q, x, y) draws, laid down as one picture, so that a ghost can be seen through evenly
function drawThrough(q, x, y, alpha, fn) {
  LAYER_Q.clearRect(0, 0, 160, 140); fn(LAYER_Q, 80, 100);
  const a0 = q.globalAlpha; q.globalAlpha = a0 * alpha; q.drawImage(LAYER, Math.round(x) - 80, Math.round(y) - 100); q.globalAlpha = a0;
}
// a sleeve from the shoulder to the wrist (or a leg, or a lock of hair): w thick, with its line and a lit edge
function drawLimb(q, x0, y0, x1, y1, w, c, hi, line = INK.o) {
  const h = w >> 1; pixelLine(q, x0 - h - 1, y0 - h - 1, x1 - h - 1, y1 - h - 1, line, w + 2); pixelLine(q, x0 - h, y0 - h, x1 - h, y1 - h, c, w); if (hi) pixelLine(q, x0 - h, y0 - h, x1 - h, y1 - h, hi, 1);
}
const inkOf = (skin, base, ch) => (skin.of ? skin.of(ch, base[ch] || INK[ch]) : skin);
// a lock of hair, row by row: w wide at the root and drawn out to a point, swaying more the further down it is. c: [dark, middle, light]
function drawTress(q, x, y, len, w, sway, ph, c, line, side = 1) {
  const at = r => { const k = r / len; return [Math.round(x + (sway * k * k + Math.sin(ph - k * 3.4) * k * 1.8) * side), Math.max(1, Math.round(w * (1 - Math.pow(k, 1.8) * 0.85)))]; };
  for (let r = 0; r <= len; r++) { const [cx, wide] = at(r); q.fillStyle = line; q.fillRect(cx - (wide >> 1) - 1, Math.round(y) + r, wide + 2, r === len ? 1 : 2); }
  for (let r = 0; r < len; r++) { const [cx, wide] = at(r), l = cx - (wide >> 1); q.fillStyle = c[1]; q.fillRect(l, Math.round(y) + r, wide, 1); if (wide > 2) { q.fillStyle = c[2]; q.fillRect(side > 0 ? l : l + wide - 1, Math.round(y) + r, 1, 1); q.fillStyle = c[0]; q.fillRect(side > 0 ? l + wide - 1 : l, Math.round(y) + r, 1, 1); } }
}
// legs that walk: ph counts up while they move
function drawBoots(q, x, y, face, ph, apart, skin) {
  const c = ph == null ? 0 : Math.cos(ph), s0 = ph == null ? 0 : Math.sin(ph), go = ph == null ? 0 : 1;
  SPR.draw(q, 'k-boot', x + face * (-apart + c * 3 * go), y - Math.max(0, s0) * 2 * go, { flip: face < 0, skin }); SPR.draw(q, 'k-boot', x + face * (apart - c * 3 * go), y - Math.max(0, -s0) * 2 * go, { flip: face < 0, skin });
}
// a shadow in the shape of a keeper (吞火): all of him dark, with a thin light round him and eyes of the fire that ate him
const KEEPER_SHADE = rampSkin('kshade', ['#5a4a92', '#100b1c', '#191229', '#251b3c', '#35295a']);
const DOZE = t => Math.round(Math.sin(t * 0.045) * 0.6 + 0.4); // breathing: 0 or 1

// 赫尔. x, y: the middle of his feet. o: { skin, bow (how far his head is bent), walk, eyes: 'open'|'shut'|colour, kneel, hands: [front, back] (from his feet, facing right) }
function drawHelFigure(q, x, y, face, o = {}) {
  const skin = o.skin || KEEPER.hel, K = KEEPER_INK.hel, flip = face < 0, bow = o.bow || 0, kneel = o.kneel, br = o.still ? 0 : DOZE(G.frame + (o.seed || 0)), up = kneel ? 11 : 24;
  const c = ch => inkOf(skin, K, ch), at = ([dx, dy]) => [x + dx * face, y + dy], line = c('o');
  if (o.hands && o.hands[1]) { const [hx, hy] = at(o.hands[1]), [sx, sy] = at([-6, -(up - 5)]); drawLimb(q, sx, sy, hx, hy, 4, c('2'), null, line); SPR.draw(q, 'k-hand', hx, hy, { skin, flip }); }
  if (!kneel) drawBoots(q, x, y, face, o.walk, 4, skin === KEEPER.hel ? null : skin);
  SPR.draw(q, kneel ? 'hel-kneel' : 'hel-body', x, y - (kneel ? 0 : 3), { flip, skin });
  const hx = x + face * (-1 + Math.min(3, bow)), hy = y - up + br + bow;
  SPR.draw(q, 'hel-head', hx, hy, { flip, skin });
  if (o.eyes !== 'none') SPR.draw(q, o.eyes === 'shut' ? 'hel-shut' : 'hel-eyes', hx + face * 2, hy - 8 + 1, { flip, skin: o.eyes && o.eyes[0] === '#' ? o.eyes : skin === FLASH_SKIN ? skin : null });
}
// 赫尔's front arm goes over whatever he carries
function drawHelArm(q, x, y, face, hand, skin = KEEPER.hel, up = 19) {
  const K = KEEPER_INK.hel, c = ch => inkOf(skin, K, ch); drawLimb(q, x + face * 5, y - up, x + face * hand[0], y + hand[1], 4, c('3'), c('4'), c('o')); SPR.draw(q, 'k-hand', x + face * hand[0], y + hand[1], { skin, flip: face < 0 });
}
const LAMP_OUT = { key: 'lampout', of: (ch, col) => (ch === 'U' ? '#4d4458' : ch === 'u' ? '#3a3346' : 'yY'.includes(ch) ? mixHex(col, '#3a3040', 0.6) : col) }, LAMP_DARK = { key: 'lampdark', of: (ch, col) => (ch === 'U' ? '#b48cff' : ch === 'u' ? '#7a4fc0' : 'yY'.includes(ch) ? '#3a2f58' : col) };

// 缪拉. x, y: where her hem is. o: { skin, eyes: 'shut'|colour, arms: how far they are lifted (null: at rest), kneel, hold (the bottle), rain (threads from her fingers) }
function drawMyraFigure(q, x, y, face, o = {}) {
  const skin = o.skin || KEEPER.myra, K = KEEPER_INK.myra, flip = face < 0, t = G.frame + (o.seed || 0), kneel = o.kneel, up = kneel ? 10 : 16, c = ch => inkOf(skin, K, ch), line = c('o');
  const hy = y - up + (o.still ? 0 : DOZE(t)) + (o.bow || 0), hx = x + face * (o.bow ? 1 : 0);
  // her hair, down to the ground and never dry: locks that sway one after another
  const H = [c('8'), c('9'), c('0')], long = kneel ? 13 : 21, blow = -(o.drift || 0) * 5;
  drawTress(q, hx - 4 * face, hy - 6, long + 2, 7, -3 + blow, t * 0.05, H, line, face); drawTress(q, hx + 4 * face, hy - 5, long - 5, 4, 2 + blow, t * 0.05 + 2, H, line, face); drawTress(q, hx - 7 * face, hy - 6, long - 3, 4, -4 + blow, t * 0.05 + 0.9, H, line, face);

  const arm = side => { // long sleeves; what falls from them is rain
    const lift = o.arms == null ? 0 : o.arms, sx = x + side * 4, sy = y - (kneel ? 7 : 13), ex = o.arms == null ? x + side * (o.hold && side === face ? 8 : 6) : x + side * 13, ey = o.arms == null ? y - (kneel ? 3 : 7) : y - 14 + lift;
    drawLimb(q, sx, sy, ex, ey, 3, c('3'), c('4'), line); if (o.arms != null) { drawLimb(q, x + side * 9, y - 12 + lift * 0.6, x + side * 11, y - 6 + lift, 3, c('2'), c('3'), line); }
    SPR.draw(q, 'k-hand', ex + side, ey, { skin, flip });
    if (o.rain) for (let k = 0; k < 3; k++) { const l = 7 + ((t >> 2) + k * 3) % 7; q.fillStyle = k === 1 ? '#d8f0fa' : '#8fc4dc'; q.fillRect(Math.round(ex + side * (k * 2 - 1)), Math.round(ey + 3), 1, l); }
  };
  arm(-face);
  SPR.draw(q, kneel ? 'myra-kneel' : 'myra-body', x, y, { flip, skin });
  if (!o.still && skin !== FLASH_SKIN) for (let i = 0; i < 7; i++) { const k = (t * 0.06 + i * 0.37) % 1; q.fillStyle = i % 2 ? c('6') : c('4'); q.fillRect(Math.round(x + (i - 3) * (kneel ? 2.8 : 2.4)), Math.round(y + k * 6 - 1), 1, k > 0.6 ? 1 : 2); } // the hem runs off as rain
  SPR.draw(q, 'myra-head', hx, hy, { flip, skin });
  const eye = o.eyes || 'shut'; if (skin !== FLASH_SKIN) SPR.draw(q, eye === 'shut' ? 'f-shut' : 'f-open', hx + face, hy - 5, { flip, skin: eye === 'shut' ? c('Z') : eye });
  if (!o.dry && skin !== FLASH_SKIN) { const k = (t % 90) / 90; q.fillStyle = '#8fdcf6'; q.fillRect(Math.round(hx + face * 3), Math.round(hy - 5 + k * 5), 1, k < 0.2 ? 1 : 2); } // a tear, always
  arm(face);
  if (o.hold) SPR.draw(q, 'dew-bottle', x + face * 10, y - 8, {});
}

// 维恩. x, y: the middle of his feet. pose: 'stand', 'reach' (a hand held out), 'raise' (the mirror up), 'kneel'
function drawWynnBody(q, x, y, face, o = {}) {
  const skin = o.skin || KEEPER.wynn, K = KEEPER_INK.wynn, flip = face < 0, t = G.frame + (o.seed || 0), pose = o.pose || 'stand', kneel = pose === 'kneel', up = kneel ? 9 : 20, c = ch => inkOf(skin, K, ch), line = c('o');
  const hy = y - up + (o.still ? 0 : DOZE(t)) + (o.bow || 0), hx = x + face * (o.bow ? 1 : 0), own = skin === KEEPER.wynn ? null : skin;
  const mirror = (mx, my, a) => { const mk = own && own !== FLASH_SKIN && !o.shade ? null : own; if (a) SPR.turn(q, 'k-mirror', mx, my, a, { flip, skin: mk }); else SPR.draw(q, 'k-mirror', mx, my, { flip, skin: mk }); if (!o.still && !o.shade && (t >> 3) % 9 === 0) { q.fillStyle = '#ffffff'; q.fillRect(Math.round(mx - 1), Math.round(my - 7), 2, 2); } };
  const back = pose === 'reach' ? [-9, -9] : [-7, -9];
  drawLimb(q, x - face * 5, y - up + 6, x + face * back[0], y + (kneel ? -4 : back[1]), 3, c('2'), null, line); SPR.draw(q, 'k-hand', x + face * back[0], y + (kneel ? -4 : back[1]), { skin, flip });
  if (pose === 'reach') mirror(x + face * back[0], y + back[1] + 2, Math.PI);
  if (!kneel) drawBoots(q, x, y, face, o.walk, 3, own);
  SPR.draw(q, kneel ? 'wynn-kneel' : 'wynn-body', x, y - (kneel ? 0 : 3), { flip, skin });
  // the tail of silver hair, tied with a leather string
  drawTress(q, hx - face * 8, hy - 5, 11, 4, -3 - (o.drift || 0) * 4, t * 0.05, [c('8'), c('9'), c('0')], line, face);
  SPR.draw(q, 'wynn-head', hx, hy, { flip, skin });
  if (o.shade) SPR.draw(q, 'f-open', hx + face * 0.5, hy - 5, { flip, skin: o.eyes }); else if (skin !== FLASH_SKIN) SPR.draw(q, o.eyes === 'shut' ? 'k-glasses-shut' : 'k-glasses', hx + face * 0.5, hy - 5, { flip });
  const hand = pose === 'reach' ? [14, -17] : pose === 'raise' ? [8, -29] : kneel ? [7, -5] : [9, -13];
  if (pose === 'raise' || pose === 'stand') mirror(x + face * hand[0], y + hand[1]);
  if (kneel) SPR.turn(q, 'k-mirror', x + face * 9, y - 5, 1.31, { flip, skin: own && own !== FLASH_SKIN ? own : null });
  drawLimb(q, x + face * 4, y - up + 6, x + face * hand[0], y + hand[1], 3, c('3'), c('4'), line); SPR.draw(q, 'k-hand', x + face * hand[0], y + hand[1], { skin, flip });
  if (o.crack) { const mx = Math.round(x + face * 15), my = Math.round(y - 6); pixelLine(q, mx - 3, my - 3, mx, my, '#26303e'); pixelLine(q, mx, my, mx + 2, my - 2, '#26303e'); pixelLine(q, mx, my, mx + 1, my + 3, '#26303e'); }
}

// ---- 老火柴 on the altar ----
function drawNpc(camX) {
  const m = G.npc; if (!m) return;
  const x = Math.round(m.x + 2 - camX), y = m.y, t = G.frame;
  if (m.state === 'gone') { for (const [dx, w, h, c] of [[-8, 18, 2, '#5c5866'], [-6, 13, 4, '#77727f'], [-3, 8, 6, '#928c99'], [-1, 4, 7, '#b0aab6']]) R(x + dx, y - h, w, 2, c); R(x - 5, y - 3, 2, 1, '#c9a36a'); R(x + 5, y - 2, 3, 1, '#7a4f38'); return; }
  const H = 32, face = G.player && G.player.cx > m.x + 2 ? 1 : -1, cut = m.state === 'ash' ? Math.round(clamp(m.t / 72, 0, 1) * H) : 0;
  const lean = m.state === 'lighting' ? Math.min(1, m.t / 18) * 5 : 0, br = cut ? 0 : DOZE(t), blink = t % 190 < 7, top = y - H + br;
  ctx.save(); if (cut) { ctx.beginPath(); ctx.rect(x - 30, y - H + cut, 60, H); ctx.clip(); }
  const hx = x + face * (9 + lean * 0.6), hy = y - 12 + br; // the hand on his stick
  pixelLine(ctx, hx - 1, hy - 3, hx - 1, y - 2, INK.o, 3); pixelLine(ctx, hx, hy - 2, hx, y - 2, '#7a4f38', 1); R(hx - 1, hy - 4, 3, 2, '#3a2a28');
  SPR.draw(ctx, 'match', x, y, { flip: face < 0, lean });
  SPR.draw(ctx, blink || cut ? 'match-shut' : 'match-eyes', x + face * (1 + Math.round(lean * 0.66)), y - 18, { flip: face < 0 });
  SPR.draw(ctx, 'match-hand', hx, hy, { flip: face < 0 });
  ctx.restore();
  if (m.flame && !cut) drawFlame(ctx, x + face * lean, top + 2, 9 + Math.sin(t * 0.3), 6, -face * lean * 0.4, ['#c8452a', '#ffb347', '#fff2c0'], 5);
  if (cut) for (let i = -7; i <= 7; i++) { const ey = y - H + cut + ((i * 5 + (t >> 2)) % 3); if (cut < 10 ? Math.abs(i) < 6 : cut < 26 || Math.abs(i) < 3) R(x + i, ey, 1, 1, (i + t) % 3 ? '#ff8a3d' : '#ffe2a0'); } // the edge he burns away at
}

// ---- the townsfolk, asleep in the wax ----
// 分火 wakes them: the wax cracks and flakes away, their colours come back, and they turn to look at the wick and wave.
// 吞火 melts them (slump).
const folkOf = s => { const list = FOLK_KINDS[s.kind] || FOLK_KINDS[0], n = Math.abs(Math.round(s.x / 7 + s.y / 5)); return { f: FOLK[list[n % list.length]], v: Math.floor(n / list.length) % 3 }; };
function drawFolkArm(q, f, x, y, face, a, skin) { const [ax, ay] = f.arm; SPR.turn(q, f.small ? 'p-arm-small' : 'p-arm', x + ax * face, y + ay, a, { flip: face < 0, skin }); }
function drawStatues(camX) {
  const p = G.player, t = G.frame;
  for (const s of G.level.statues) {
    const x = Math.round(s.x + 6 - camX), y = s.y; if (x < -40 || x > VW + 40) continue;
    if (s.eaten) { drawEatenWax(x - 6, y); continue; }
    const { f, v } = folkOf(s), w = s.wake || 0, k = clamp((w - 0.45) / 0.55, 0, 1), alive = w >= 1, near = alive && p && Math.abs(p.cx - s.x - 6) < 52, face = near && Math.abs(p.cx - s.x - 6) > 6 ? Math.sign(p.cx - s.x - 6) : s.flip ? -1 : 1;
    const grow = w > 0 && w < 1 ? 0.06 * Math.sin(Math.PI * w) : 0, br = alive ? Math.sin(t * 0.05 + s.x) * 0.018 : 0, sy = Math.max(0.12, (1 - s.slump * 0.75) * (1 + grow + br)), sx = 1 + s.slump * 0.45;
    if (s.slump < 0.95 || !s.slump) {
      const wave = near ? -0.72 + Math.sin(t * 0.22 + s.x) * 0.36 : alive && (t + s.x) % 260 < 46 ? -0.66 + Math.sin(t * 0.25) * 0.32 : f.reach ? 0.1 : null; // a wave for the wick, now and then one for nobody
      const arm = f.arm && s.slump < 0.3 && wave != null, layer = (skin, sk2, alpha) => {
        const a0 = ctx.globalAlpha; ctx.globalAlpha = a0 * alpha; SPR.draw(ctx, f.art, x, y, { flip: face < 0, skin, sx, sy }); if (arm) drawFolkArm(ctx, f, x, y, face, wave, sk2); ctx.globalAlpha = a0;
      };
      if (k > 0) layer(f.skins[v], f.skins[v].arm, 1);
      if (k < 1) layer(WAX_SKIN, WAX_SKIN, 1 - k);
      const fx = x + f.face[0] * face * sx, fy = y + f.face[1] * sy, blink = (t + s.x * 3) % 160 < 6;
      if (s.slump < 0.5) { if (k < 0.6) SPR.draw(ctx, 'f-shut', fx, fy, { flip: face < 0, skin: '#8a7a64' }); else SPR.draw(ctx, near ? 'f-happy' : blink || !alive ? 'f-shut' : 'f-open', fx, fy, { flip: face < 0 }); }
      if (w > 0 && k < 1) { const n = Math.ceil(w * 9); for (let i = 0; i < n; i++) { const cx = x - 6 + ((i * 7 + 3) % 12), cy = y - 4 - ((i * 11) % 22); R(cx, cy, 2, 1, '#5d5046'); R(cx + (i % 2 ? 2 : -1), cy + 1, 1, 1, '#5d5046'); } } // cracks spreading over the wax
      if (s.slump > 0) for (let i = 0; i < 4; i++) { const dx = -6 + i * 4, l = ((t >> 2) + i * 5) % 9; R(x + dx, Math.min(y - 5, y - 3 - 10 * sy + l), 2, 3, i % 2 ? '#dccfb2' : '#f4ead2'); } // running down
    }
    if (!alive || s.slump > 0) { const pw = 12 + s.slump * 14; R(x - pw / 2 - 1, y - 2, pw + 2, 2, '#94836d'); R(x - pw / 2, y - 3, pw, 2, '#bcab90'); R(x - pw / 2 + 2, y - 3, Math.max(2, pw * 0.4), 1, '#f4ead2'); } // the wax they stand in
  }
}
function drawEatenWax(x, y) { R(x - 4, y - 1, 20, 1, '#6e6352'); R(x, y - 2, 8, 1, '#6e6352'); } // a shadow ate it: only a stain left

// ---- 赫尔 · 残烛守灯人 ----
// how his pole is held (radians, on the screen)
function helPose(e) {
  const d = e.dir;
  if (bowed(e)) return -Math.PI / 2 - d * 0.12;
  if (e.state === 'windup') return -Math.PI / 2 - d * 1.0;
  if (e.state === 'sweep') { const k = clamp(e.st / 14, 0, 1); return (-Math.PI / 2 - d * 1.0) + d * k * (Math.PI / 2 + 1.25); }
  if (e.state === 'relight') return -Math.PI / 2 + d * 0.15;
  return -Math.PI / 2 + d * 0.35 + Math.sin(e.t / 30) * 0.05;
}
const HEL_RAGE = mixSkin(KEEPER.hel, '#ff6a3d', 0.13), EMBER = ['#8a2a1c', '#ff7a3d', '#ffe2a0'];
function drawHel(e, x, y, fl, camX) {
  const rage = e.turns > 0, d = e.dir, down = bowed(e), cx = x + e.w / 2, foot = y + e.h, skin = fl ? FLASH_SKIN : rage ? HEL_RAGE : KEEPER.hel;
  const bow = down ? 3 : e.state === 'panic' || e.state === 'relight' ? 3 : e.state === 'windup' ? 1 : 0, walk = Math.abs(e.vx) > 0.1 && !down ? e.t * 0.16 * Math.max(1, Math.abs(e.vx)) : null;
  if (e.state === 'windup') { const b = e.sweepBox(); ctx.globalAlpha = 0.12 + 0.1 * Math.sin(G.frame * 0.5); R(b.x - camX, b.y, b.w, b.h, '#ffd75e'); ctx.globalAlpha = 1; } // where the sweep will land
  const ang = helPose(e), hand = down ? [10, -10] : [10 + Math.cos(ang) * d * 2, -18 + bow * 0.6 + Math.sin(ang + Math.PI / 2) * d * 2], hx = cx + d * hand[0], hy = foot + hand[1], len = down ? 22 : 30;
  const lx = hx + Math.cos(ang) * len, ly = hy + Math.sin(ang) * len, tx = hx - Math.cos(ang) * 14, ty = Math.min(foot, hy - Math.sin(ang) * 14), low = [(hx - Math.cos(ang) * 9 - cx) * d, hy - Math.sin(ang) * 9 - foot];
  if (e.state === 'sweep') drawSlash(ctx, cx, foot - 18, d, -2.5, 0.3, 40, 10, clamp((e.st - 8) / 15, e.st < 8 ? 0 : 0.01, 1), ['#7a3a10', '#ffb347', '#fff2c0'], 1, GY * T);
  drawHelFigure(ctx, cx, foot, d, { skin, bow, walk, kneel: down, eyes: down ? 'shut' : rage ? '#ff8a3d' : null, hands: down ? null : [null, low], seed: 9 });
  if (rage) for (let i = 0; i < 4; i++) drawFlame(ctx, cx - 7 + i * 5, foot - 3, 5 + ((i * 3) % 4) + Math.sin(e.t * 0.3 + i) * 1.5, 4, -d * 2, EMBER, i * 2.1); // his coat has caught fire, and he has not noticed
  pixelLine(ctx, tx - 1, ty - 1, lx - 1, ly - 1, INK.o, 4); pixelLine(ctx, tx, ty, lx, ly, '#7a4f38', 2); pixelLine(ctx, tx, ty, lx, ly, '#ab7a4c', 1); // the pole
  const lit = (e.guard || e.state === 'relight') && !down, sway = e.state === 'sweep' ? -d * 0.9 * (1 - clamp(e.st / 16, 0, 1)) : Math.sin(e.t * 0.07) * 0.16 - clamp(e.vx * 0.35, -0.5, 0.5);
  R(lx - 1, ly - 1, 3, 3, '#6b4a2a'); SPR.turn(ctx, 'k-lantern', lx, ly + 1, sway, { skin: fl ? FLASH_SKIN : lit ? null : LAMP_OUT }); // the lantern, hanging from its tip
  drawHelArm(ctx, cx, foot, d, hand, skin, down ? 9 : 19 - bow * 0.5);
  e.lantern = { x: lx + camX, y: ly + 8, lit };
}
// 赫尔 on his feet again: the old umbrella closed like a cane, or open over the wick in the rain
function drawHelStanding(x, y, face, open, flash, walk = null) {
  const skin = flash ? FLASH_SKIN : KEEPER.hel;
  drawHelFigure(ctx, x, y, face, { skin, walk });
  if (open) {
    const ux = x + face * 14, uy = y - 47, hx = x + face * 10; pixelLine(ctx, hx - 1, y - 21, ux - 1, uy + 4, INK.o, 3); pixelLine(ctx, hx, y - 21, ux, uy + 4, '#ab7a4c', 1);
    SPR.draw(ctx, 'umbrella', ux, uy, { flip: face < 0, skin: flash ? FLASH_SKIN : null }); drawHelArm(ctx, x, y, face, [10, -20], skin);
  } else { SPR.draw(ctx, 'umbrella-shut', x + face * 10, y - 1, { flip: face < 0, skin: flash ? FLASH_SKIN : null }); drawHelArm(ctx, x, y, face, [10, -13], skin); }
}

// ---- 缪拉 · 织雨人 ----
const MYRA_MIST = mixSkin(KEEPER.myra, '#aebccb', 0.4);
function drawMyra(e, x, y, fl, camX) {
  const rage = e.turns > 0; if (e.form === 'storm') { drawRainDragon(e, x, y, fl, camX, rage); return; }
  const veiled = e.form === 'veil' && e.guard, spent = e.state === 'rest' || bowed(e), cx = x + e.w / 2, foot = y + e.h + (spent ? 1 : 2), t = G.frame, mist = e.form === 'mist';
  if (mist) for (let i = 0; i < 6; i++) { const a = t * 0.012 + i * 1.047, r = 19 + Math.sin(t * 0.03 + i) * 4; ctx.globalAlpha = 0.1; ctx.fillStyle = '#d6e6f4'; ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * r, foot - 14 + Math.sin(a) * r * 0.55, 13, 8, 0, 0, 6.3); ctx.fill(); } // the fog she walks in
  ctx.globalAlpha = 1;
  const skin = fl ? FLASH_SKIN : mist ? MYRA_MIST : KEEPER.myra;
  drawThrough(ctx, cx, foot, veiled ? 0.55 + 0.08 * Math.sin(t * 0.1) : 1, (q, px, py) => drawMyraFigure(q, px, py, e.dir, spent ? { skin, kneel: true, bow: 2, seed: 5 } : { skin, eyes: rage ? '#7fe8ff' : 'shut', arms: Math.round(Math.sin(e.t / 12) * 2), rain: true, seed: 5, drift: clamp(e.vx * e.dir * 0.4, -1, 1) }));
  if (veiled) { ctx.globalAlpha = 0.5; for (let i = 0; i < 13; i++) { const k = (t * 1.6 + i * 23) % (e.h + 34); R(cx - 26 + i * 4 + (i % 2), foot - e.h - 20 + k, 1, 9, i % 3 ? '#9fc6d8' : '#e2f6fa'); R(cx - 26 + i * 4 + (i % 2), foot - e.h - 20 + ((k + 31) % (e.h + 34)), 1, 6, '#6d9fba'); } ctx.globalAlpha = 1; } // the curtain of rain she hides behind
  if (spent && t % 20 === 0) Particles.list.push({ x: e.cx + rnd(-6, 6), y: e.y + 6, vx: 0, vy: 0.6, life: 30, max: 30, color: '#bfe9ff', grav: 0.05, size: 1 });
}
// 缪拉 awake: wet hair, a tear that never quite falls, and the bottle of cold dew in her hand
function drawMyraStanding(x, y, face, flash) { drawMyraFigure(ctx, x, y - 1, face, { skin: flash ? FLASH_SKIN : KEEPER.myra, eyes: G.frame % 170 < 7 ? 'shut' : '#1c2c44', hold: !flash }); }
// 暴雨龙: a dragon of driving rain; its body is the trail its head leaves behind
SPR.add('dragon-head', [
  '..4..................',
  '..34....4............',
  '...33...34...........',
  '....23...33..........',
  '7....2333333333......',
  '.76.23344444433333...',
  '..76233444444444433..',
  '7..623344444JJ444443.',
  '.76.23334444JJ4444444',
  '..76.2333344444444443',
  '...6.223333444477777.',
  '.76..2223333667J7J7J.',
  '7..6..222336.........',
  '....6..2223667J7J....',
  '........2222667777...',
  '..........22222......'
], { line: 'o', ax: 9, ay: 9, ink: { 1: '#14283c', 2: '#25486a', 3: '#3f77a0', 4: '#7fbcd8', 6: '#9fd0e4', 7: '#e2f6fa' } });
const DRAGON_RAGE = mixSkin({ key: 'dragon', of: (ch, col) => col }, '#ff9bd0', 0.22);
function drawRainDragon(e, x, y, fl, camX, rage) {
  const d = e.dir, t = G.frame, c = fl ? ['#ffffff', '#ffffff', '#ffffff', '#ffffff'] : rage ? ['#33406e', '#6a7fb4', '#b9b4dc', '#f6e4f4'] : ['#25486a', '#3f77a0', '#7fbcd8', '#e2f6fa'];
  if (e.state === 'charge' && e.rearT && e.st - e.rearT < 50) { ctx.globalAlpha = 0.1 + 0.08 * Math.sin(t * 0.5); R(0, e.lane, VW, e.h, '#cfe6ff'); ctx.globalAlpha = 1; }
  if (e.state === 'dive' && e.st >= 40 && e.st < 64) { ctx.globalAlpha = 0.12 + 0.1 * Math.sin(t * 0.6); R(x, y + e.h, e.w, GY * T - y - e.h, '#cfe6ff'); ctx.globalAlpha = 1; }
  const ball = (bx, by, r, col) => { ctx.fillStyle = col; for (let i = -r; i <= r; i++) { const w = Math.round(Math.sqrt(Math.max(0, r * r - i * i))); if (w) ctx.fillRect(bx - w, by + i, w * 2, 1); } };
  const seg = i => { const s = e.hist[i]; return [Math.round(s.x - camX), Math.round(s.y + Math.sin(t * 0.13 - i * 0.7) * 1.5), Math.max(2, Math.round(9 - i * 0.5))]; };
  for (let i = e.hist.length - 1; i >= 1; i--) { const [sx, sy, r] = seg(i); ball(sx, sy, r + 1, INK.o); if (i % 2 === 0) { const h = r + 3; for (let k = 0; k < h; k++) R(sx - d * k * 0.6 - 1, sy - r - h + k + 2, 2 + (k >> 2), 1, k < 3 ? c[3] : c[2]); } } // the line, and a mane of spray
  for (let i = e.hist.length - 1; i >= 1; i--) { const [sx, sy, r] = seg(i); ball(sx, sy, r, c[0]); ball(sx, sy - 1, r - 1, c[1]); ball(sx - d, sy - Math.round(r * 0.4), Math.max(1, Math.round(r * 0.45)), c[2]); R(sx - r + 2, sy + Math.round(r * 0.55), Math.max(1, r * 2 - 4), 1, c[3]); if ((t + i * 5) % 24 < 8) R(sx, sy + r + ((t + i * 5) % 24), 1, 2, c[2]); }
  const hx = x + e.w / 2 + d * 3, hy = y + e.h / 2; SPR.draw(ctx, 'dragon-head', hx, hy, { flip: d < 0, skin: fl ? FLASH_SKIN : rage ? DRAGON_RAGE : null });
  if (!fl) { R(hx + d * 3 - (d < 0 ? 1 : 0), hy - 2, 2, 2, rage ? '#ff5fa8' : '#ffffff'); for (const k of [0, 1]) { let px = hx + d * 10, py = hy + 1 + k * 2; for (let i = 1; i < 6; i++) { const nx = hx + d * (10 - i * 2.5), ny = hy + 3 + k * 3 + i * 1.5 + Math.sin(t * 0.15 + i + k) * 1.5; pixelLine(ctx, px, py, nx, ny, c[3]); px = nx; py = ny; } } } // the eye, and two long whiskers
  if (e.state === 'rest' || bowed(e)) drawDizzy(ctx, hx, y - 8, 12);
}
// stars going round a head
function drawDizzy(q, x, y, r, n = 3) { for (let i = 0; i < n; i++) { const a = G.frame * 0.12 + i * 6.283 / n, px = Math.round(x + Math.cos(a) * r), py = Math.round(y + Math.sin(a) * r * 0.32); q.fillStyle = '#b06a1f'; q.fillRect(px - 1, py - 1, 3, 3); q.fillStyle = '#ffe68a'; q.fillRect(px, py - 1, 1, 3); q.fillRect(px - 1, py, 3, 1); } }

// ---- 维恩 · 铸镜师 ----
const GLIMMER_SKIN = rampSkin('glimmer', ['#5b86a8', '#8db8d2', '#b9d9ea', '#e0f2fb', '#ffffff']);
function drawWynn(e, x, y, fl, camX) {
  if (e.form === 'char') { drawCharShade(e, x, y, fl, camX); return; }
  if (e.form === 'flawless') { drawFlawless(e, x, y, fl, camX); return; }
  // 微光倒影: 维恩 drawn in reflected light, never quite solid until he holds still
  const broken = bowed(e), open = e.state === 'open', cx = x + e.w / 2, foot = y + e.h + 4, sx = e.shiver ? Math.round(rnd(-1, 1)) : 0, fig = (pose, skin) => (q, px, py) => drawWynnBody(q, px, py, e.dir, { pose, skin, eyes: broken ? 'shut' : null, bow: broken ? 2 : 0, drift: clamp(e.vx * e.dir * 0.4, -1, 1), seed: 3 });
  if (e.state === 'skim' && !e.shiver) e.hist.forEach((h, i) => { if (i % 2 === 0) drawThrough(ctx, h.x - camX + e.w / 2, h.y + e.h + 4, 0.3 - i * 0.04, fig('stand', GLIMMER_SKIN)); });
  drawThrough(ctx, cx + sx, foot, open || broken ? 0.97 : 0.62 + 0.16 * Math.sin(G.frame * 0.3), fig(broken ? 'kneel' : open ? 'reach' : e.state === 'flash' ? 'raise' : 'stand', fl ? FLASH_SKIN : GLIMMER_SKIN));
  if (open) drawFlame(ctx, cx + e.dir * 15, foot - 19, 6 + Math.sin(G.frame * 0.2), 4, 0, flamePalette(ROUTE_FX.share.color), 2); // a little warm light in the held-out hand
  if (e.state === 'shards' && e.st < 24) { const k = e.st / 24; SPR.turn(ctx, 'k-mirror', cx + e.dir * 9, foot - 24 - k * (foot - 30), e.st * 0.4, { skin: GLIMMER_SKIN }); } // the mirror flying up
  drawBeam(e.beam, camX, '#e8f7ff', '#cfe8f5', '#ffffff');
}
// 焦黑噬影: the wick itself, burnt black, with a fire that eats; it borrows the wick's kite when it glides
const CHAR_SKIN = { key: 'char', of: (ch, col) => ({ o: '#5a1626', q: '#5a1020', r: '#a32440', R: '#ef476f' }[ch] || ['#0a0608', '#120c10', '#1c1419', '#2a1e25', '#3d2b33'][letterLight(ch, col)]) }, CHAR_FIRE = ['#4a0f20', '#ef476f', '#ffc2d0'];
function drawCharShade(e, x, y, fl, camX) {
  const d = e.dir, sx = e.shiver ? Math.round(rnd(-1, 1)) : 0, tired = e.state === 'open' || bowed(e), cx = x + e.w / 2 + sx, foot = y + e.h, t = G.frame, skin = fl ? FLASH_SKIN : CHAR_SKIN, air = !e.onGround, fast = e.state === 'lunge' || e.state === 'dash';
  if (e.gliding) { // the kite it copied, black
    const kx = Math.round(cx), ky = Math.round(y - 22); pixelLine(ctx, kx, ky + 9, cx, foot - 18, '#6a2a38');
    for (let i = -9; i <= 9; i++) { const w = Math.round((9 - Math.abs(i)) * 0.95); R(kx - w - 1, ky + i, w * 2 + 2, 1, '#5a1626'); if (w) R(kx - w, ky + i, w * 2, 1, i < 0 ? '#1c1419' : '#120c10'); } R(kx, ky - 9, 1, 18, '#a32440'); R(kx - 8, ky, 16, 1, '#a32440');
  }
  if (fast) for (let i = 1; i < e.hist.length; i++) SPR.draw(ctx, 'wick', e.hist[i].x - camX + e.w / 2, e.hist[i].y + e.h - 2, { flip: d < 0, skin: '#7a1f38', alpha: 0.42 - i * 0.07 });
  const run = !air && Math.abs(e.vx) > 0.3, f = e.t * 0.3, s0 = Math.sin(f), c0 = Math.cos(f), lean = fast ? 3 : run ? 1 : tired ? 1 : 0, dy = tired ? DOZE(t * 3) + 1 : run ? -Math.abs(s0) * 1.5 : 0;
  const feet = run ? [[-1 + c0 * 4, -Math.max(0, s0) * 3], [1 - c0 * 4, -Math.max(0, -s0) * 3]] : air ? [[-4, -1], [4, 1]] : [[-3, 0], [3, 0]];
  for (const [fx, fy] of feet) SPR.draw(ctx, 'wick-foot', cx + fx * d, foot + fy, { flip: d < 0, skin });
  drawFlame(ctx, cx + lean * d, foot - 19 + dy, tired ? 4 : 11 + Math.sin(t * 0.5) * 1.5, tired ? 4 : 8, -clamp(e.vx * 1.5, -6, 6), CHAR_FIRE, 4);
  SPR.draw(ctx, 'wick', cx, foot - 2 + dy, { flip: d < 0, skin, lean });
  if (!fl) {
    for (const [i, [px, py]] of [[-5, -15], [2, -16], [-3, -9], [5, -10], [-1, -4]].entries()) { const g = 0.5 + 0.5 * Math.sin(t * 0.12 + i * 1.7), C = mixHex('#7a1f38', '#ff6a8a', g); R(cx + px * d, foot + py + dy, 1, 3, C); R(cx + (px + 1) * d, foot + py + 2 + dy, 1, 2, C); } // cracks, glowing
    SPR.draw(ctx, tired ? 'eyes-hurt' : 'eyes-fierce', cx + d * (1 + lean), foot - 10 + dy, { flip: d < 0, skin: tired ? '#a35468' : '#ff9ab0' });
    if (!tired) for (let i = -2; i <= 2; i++) R(cx + d * (1 + lean) + i, foot - 6 + dy + (i & 1), 1, 1, '#ff6a8a'); // teeth of light
  }
  if (tired) drawDizzy(ctx, cx, foot - 23, 10);
}
// 无瑕镜灵: an oval mirror without a single flaw, floating; once the four lamps burn it cracks and falls
SPR.add('great-mirror', [
  '.........YuuY.........',
  '........Yu..uY........',
  '......yYYuuuuYYy......',
  '....yYYjjjjjjjjYYy....',
  '...yYjjJJJJJJJJjjYy...',
  '..yYjJJJJJJJJJJJJjYy..',
  '..YjJJJJJJJJJJJJJJjY..',
  '.yYjJJJJJJJJJJJJJJjYy.',
  '.YjJJJJJJJJJJJJJJJJjY.',
  '.YjJJJJJJJJJJJJJJJJjY.',
  'uYjJJJJJJJJJJJJJJJJjYu',
  'uYjJJJJJJJJJJJJJJJjjYu',
  'YYjJJJJJJJJJJJJJJJjjYY',
  'uYjjJJJJJJJJJJJJJJjjYu',
  'uYjjJJJJJJJJJJJJJjjjYu',
  '.YjjJJJJJJJJJJJJJjjjY.',
  '.YjjjJJJJJJJJJJJjjjjY.',
  '.yYjjjJJJJJJJJJjjjjYy.',
  '..YjjjjJJJJJJJjjjjjY..',
  '..yYjjjjjJJjjjjjjjYy..',
  '...yYjjjjjjjjjjjjYy...',
  '....yYYjjjjjjjjYYy....',
  '......yYYuuuuYYy......',
  '........YyyyyY........',
  '..........YY..........'
], LINE);
const MIRROR_GLASS = { key: 'glass', of: (ch, col) => (ch === 'J' ? '#cfe8f6' : ch === 'j' ? '#94bdd6' : 'yYu'.includes(ch) ? { y: '#5f7d98', Y: '#a9c4d8', u: '#f2fbff' }[ch] : col) }, MIRROR_DARK = { key: 'glassdark', of: (ch, col) => (ch === 'J' ? '#3c4c62' : ch === 'j' ? '#2a3748' : 'yYu'.includes(ch) ? { y: '#4b6074', Y: '#7d95aa', u: '#c4d6e4' }[ch] : col) };
function drawFlawless(e, x, y, fl, camX) {
  const open = e.state === 'open' || bowed(e), cx = Math.round(x + e.w / 2), foot = y + e.h + 1, t = G.frame, cy = foot - 13;
  SPR.draw(ctx, 'great-mirror', cx, foot, { skin: fl ? FLASH_SKIN : open ? MIRROR_DARK : MIRROR_GLASS });
  if (fl) return;
  if (!open) { // a sheen sliding across it, and a calm face looking out: 维恩's, with every line smoothed away
    const k = ((t * 0.5) % 60) - 14; for (let i = -9; i <= 9; i++) { const sx = Math.round(cx - 8 + k - i * 0.5), w = Math.sqrt(Math.max(0, 1 - (i * i) / 90)) * 8; for (const o of [0, 1, 3]) if (Math.abs(sx + o - cx) < w) R(sx + o, cy + i, 1, 1, '#ffffff'); }
    ctx.globalAlpha = 0.85; R(cx - 4, cy - 2, 3, 1, '#4f7690'); R(cx + 2, cy - 2, 3, 1, '#4f7690'); R(cx, cy + 1, 1, 2, '#7fa6bf'); R(cx - 1, cy + 5, 3, 1, '#4f7690'); ctx.globalAlpha = 1;
  } else { // cracked from the middle out
    for (const [a, b, c2, d2] of [[-3, -4, -7, -8], [3, -3, 6, -9], [-4, 2, -8, 5], [3, 3, 7, 7], [0, 5, -1, 10], [4, 0, 8, -1]]) { pixelLine(ctx, cx, cy, cx + a, cy + b, '#e8f7ff'); pixelLine(ctx, cx + a, cy + b, cx + c2, cy + d2, '#a9c4d8'); }
    drawDizzy(ctx, cx, foot - 28, 10);
  }
  if (e.state === 'drift' && t % 6 === 0) Particles.list.push({ x: e.cx + rnd(-8, 8), y: e.y + e.h, vx: 0, vy: 0.3, life: 20, max: 20, color: '#e8f7ff', grav: 0, size: 1 });
}
// a thin line first, where the light will run; then the light itself (维恩's mirror, and the same light inside 黑日)
function drawBeam(b, camX, line, edge, core) {
  if (!b) return;
  const bx = Math.round(b.x0 - camX), bw = Math.round(b.x1 - b.x0);
  if (!b.live) { ctx.globalAlpha = 0.35 + 0.35 * Math.sin(G.frame * 0.6); R(bx, b.y + 3, bw, 1, line); }
  else { ctx.globalAlpha = 0.45; R(bx, b.y - 1, bw, 8, edge); ctx.globalAlpha = 0.9; R(bx, b.y, bw, 6, edge); R(bx, b.y + 2, bw, 2, core); for (let i = 0; i < bw; i += 14) R(bx + ((i + G.frame * 7) % bw), b.y + (i % 3 ? 1 : 4), 5, 1, core); }
  ctx.globalAlpha = 1;
}

// ---- the keepers after the fight, and as companions ----
// 残火: what each fire does with a beaten keeper: 分火 has him stand up again, 守火 lets him sleep, 吞火 leaves him grey
function drawRemnant(camX) {
  const r = G.remnant; if (!r) return;
  const x = Math.round(r.x - camX), y = r.y;
  if (({ hel: helRemnant, myra: myraRemnant, wynn: wynnRemnant, night: nightRemnant }[r.type] || helRemnant)(r, x, y)) return; // woken by 分火: no fire left floating
  // the remnant fire itself
  let fx = x + 1, fy = y - 50 + Math.sin(G.frame * 0.06) * 3, col = '#ffb347', a = 1;
  if (r.state === 'devour') { const k = clamp(r.t / 40, 0, 1), p = G.player; fx += (p.cx - camX - fx) * k; fy += (p.y - fy) * k; col = ROUTE_FX.devour.color; a = 1 - k; }
  if (r.state === 'share') { const k = clamp(r.t / 50, 0, 1); fy += 26 * k; col = ROUTE_FX.share.color; a = 1 - k * 0.6; }
  if (r.state === 'keep') col = ROUTE_FX.keep.color;
  if (a > 0.02) { ctx.globalAlpha = a; drawFlame(ctx, fx, fy + 5, 12, 8, 0, flamePalette(col), 6); ctx.globalAlpha = 1; }
  if (r.state === 'keep') { drawHoop(ctx, fx, fy - 1, 10 + Math.sin(G.frame * 0.08), 1, '#7fdcf0'); ctx.globalAlpha = 0.16; ctx.fillStyle = '#4CC9F0'; ctx.beginPath(); ctx.arc(fx, fy - 1, 10, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1; } // sealed in a bubble of clear blue fire
}
const warmHeart = (x, y) => { ctx.globalAlpha = 0.55 + 0.35 * Math.sin(G.frame * 0.1); R(x - 1, y, 3, 3, ROUTE_FX.share.color); R(x, y - 1, 1, 5, '#fff2c0'); ctx.globalAlpha = 1; };
const remnantSkin = (k, r) => (r.state === 'devour' ? mixSkin(KEEPER[k], '#5b5763', clamp(r.t / 60, 0, 1) * 0.8) : KEEPER[k]);
function helRemnant(r, x, y) {
  if (r.state === 'share' && r.t > 50) { drawHelStanding(x, y, 1, false, false); warmHeart(x + 2, y - 17); return true; } // standing again, an old umbrella in hand
  const asleep = r.state === 'keep' && r.t > 30;
  SPR.draw(ctx, 'k-lantern', x + 17, y - 12, { skin: LAMP_OUT }); // his lantern on the ground
  drawHelFigure(ctx, x, y, 1, { skin: remnantSkin('hel', r), kneel: true, bow: asleep ? 4 : 2, eyes: asleep || r.state === 'devour' ? 'shut' : null, still: r.state === 'devour' });
  if (asleep) drawSleep(x + 8, y - 34);
  return false;
}
// 缪拉 kneeling in the wet grass; woken, she stands with the cold-dew bottle; sealed, she sleeps; devoured, she goes grey
function myraRemnant(r, x, y) {
  if (r.state === 'share' && r.t > 50) { drawMyraStanding(x, y, 1, false); warmHeart(x + 1, y - 14); return true; }
  const asleep = r.state === 'keep' && r.t > 30;
  drawMyraFigure(ctx, x, y, 1, { skin: remnantSkin('myra', r), kneel: true, bow: asleep ? 3 : 2, still: r.state === 'devour', dry: r.state === 'devour' || asleep });
  if (asleep) drawSleep(x + 8, y - 26);
  return false;
}
// kneeling on the ice with a cracked mirror across his knees; woken, he stands with it; sealed, he sleeps; devoured, he goes grey
function wynnRemnant(r, x, y) {
  if (r.state === 'share' && r.t > 50) { drawWynnBody(ctx, x, y, 1, { pose: 'stand' }); warmHeart(x + 1, y - 16); return true; }
  const asleep = r.state === 'keep' && r.t > 30;
  drawWynnBody(ctx, x, y, 1, { pose: 'kneel', skin: remnantSkin('wynn', r), bow: asleep ? 3 : 1, eyes: asleep || r.state === 'devour' ? 'shut' : null, still: r.state === 'devour', crack: true });
  if (asleep) drawSleep(x + 8, y - 28);
  return false;
}
// quiet motes of blue going up from someone asleep in 守火's care
function drawSleep(x, y) { for (let i = 0; i < 5; i++) { const k = (G.frame * 0.006 + i / 5) % 1, px = x - 8 + Math.sin(i * 2.4) * 9 + Math.sin(k * 6 + i) * 2, py = y + 14 - k * 30; ctx.globalAlpha = Math.sin(k * Math.PI) * 0.85; R(px, py, 2, 2, '#4CC9F0'); R(px, py, 1, 1, '#e8fbff'); } ctx.globalAlpha = 1; }
// the keepers who walk with the wick
function drawAllies(camX) {
  for (const a of G.allies) {
    const x = Math.round(a.x - camX), y = Math.round(a.y), mv = a.x - (a.px == null ? a.x : a.px); a.px = a.x; if (x < -40 || x > VW + 40) continue;
    a.walk = Math.abs(mv) > 0.25 ? (a.walk || 0) + Math.min(0.34, Math.abs(mv) * 0.16) : null;
    const flash = a.flash > 0 && (a.flash >> 2) % 2 === 0;
    if (a.key === 'lamplighter') drawHelStanding(x, y, a.face, a.open, flash, a.walk);
    else if (a.key === 'rain_weaver') drawMyraStanding(x, y, a.face, flash);
    else if (a.key === 'mirror_smith') drawWynnBody(ctx, x, y, a.face, { skin: flash ? FLASH_SKIN : KEEPER.wynn, walk: a.walk });
    warmHeart(x, y - 17);
  }
}
// ---- 吞火: a swallowed keeper's shadow (enemies.js KSHADE): his own outline in shadow, his old tool, eyes of the fire that ate him ----
function drawKeeperShade(e, x, y, fl) {
  if (e.inv > 0 && (e.inv >> 2) % 2) return; // just stomped: it flickers
  const skin = fl ? FLASH_SKIN : KEEPER_SHADE, EYE = '#ff5f86', d = e.dir, cx = x + e.w / 2 + (e.state === 'cast' && e.st < KSHADE.warn && (e.st >> 1) % 2 ? 1 : 0), foot = y + e.h, t = e.t; // it shivers before the move
  for (let i = 0; i < 5; i++) { const k = (t * 0.02 + i * 0.2) % 1; ctx.globalAlpha = 0.5 * (1 - k); R(cx - 9 + i * 4 + Math.sin(t * 0.05 + i) * 2, foot - 6 - k * 30, 2, 3, '#2c2050'); } ctx.globalAlpha = 1; // it smokes
  if (e.form === 'lamplighter') { // 赫尔: hat, long coat, the pole with a lantern burning dark
    const hx = cx + d * 10, hy = foot - 18; drawHelFigure(ctx, cx, foot, d, { skin, eyes: EYE, walk: Math.abs(e.vx) > 0.1 ? t * 0.14 : null });
    pixelLine(ctx, hx - 1, hy - 26, hx - 1, foot - 2, '#5a4a92', 3); pixelLine(ctx, hx, hy - 25, hx, foot - 3, '#191229', 1); SPR.turn(ctx, 'k-lantern', hx + d * 2, hy - 26, Math.sin(t * 0.08) * 0.2, { skin: LAMP_DARK }); drawHelArm(ctx, cx, foot, d, [10, -18], skin);
  } else if (e.form === 'rain_weaver') drawMyraFigure(ctx, cx, foot, d, { skin, eyes: EYE, arms: Math.round(Math.sin(t / 12) * 2), rain: true, dry: true });
  else drawWynnBody(ctx, cx, foot + 2, d, { skin, eyes: EYE, shade: true, pose: e.state === 'cast' ? 'raise' : 'stand' });
}

// ---- 阿诺, the bell-ringer ----
// In wax, sitting against the wall with his mallet across his knees. On the 吞火 road he melts in the wick's light; in
// 第零次黎明 the wax cracks (wake < ARNO_SHELL), falls away, and he gets up.
SPR.add('arno-eyes', ['00..00', '.e..e.', '.e..e.'], { ax: 3, ay: 2, ink: { 0: '#f6f4ee' } });
function drawArnoSit(x, y, skin, m, eyes) {
  const sx = 1 + m * 0.5, sy = 1 - m * 0.85, br = skin === WAX_SKIN ? 0 : DOZE(G.frame);
  SPR.draw(ctx, 'arno-sit', x, y, { skin, sx, sy }); SPR.draw(ctx, 'arno-head', x + 1, y - Math.round(16 * sy) + br, { skin, sx, sy });
  if (m < 0.4) SPR.draw(ctx, eyes === 'open' ? 'arno-eyes' : 'f-shut', x + 1.5, y - Math.round(24 * sy) + br, { skin: skin === WAX_SKIN ? '#7d6e5a' : null });
  SPR.draw(ctx, 'k-mallet', x - 3, y - Math.round(8 * sy), { skin, sx, sy }); if (m < 0.4) for (const dx of [-5, 6]) SPR.draw(ctx, 'k-hand', x + dx, y - Math.round(8 * sy), { skin });
}
function drawArno(a, camX) {
  const x = Math.round(a.x + 8 - camX), y = a.y; if (x < -48 || x > VW + 40) return;
  const m = clamp(a.melt || 0, 0, 1), w = a.wake || 0;
  if (w >= ARNO_SHELL) { drawArnoAwake(x, y, (w - ARNO_SHELL) / (1 - ARNO_SHELL)); return; }
  if (m > 0) { const pw = Math.round(14 + m * 30); R(x - pw / 2 - 1, y - 3, pw + 2, 3, '#94836d'); R(x - pw / 2, y - 4, pw, 2, '#bcab90'); R(x - pw / 2 + 3, y - 4, pw * 0.4, 1, '#f4ead2'); } // the puddle grows as he goes
  if (m < 1) { drawArnoSit(x, y, WAX_SKIN, m, 'shut'); if (m > 0) for (let i = 0; i < 5; i++) { const l = ((G.frame >> 2) + i * 5) % 14; R(x - 9 + i * 4, y - 20 * (1 - m) + l, 2, 3, i % 2 ? '#dccfb2' : '#f4ead2'); } }
  if (w > 0) { // cracks running through the wax, and light coming out of them
    const k = w / ARNO_SHELL; ctx.globalAlpha = 0.95;
    for (const [x0, y0, x1, y1] of [[0, -31, -3, -23], [-3, -23, 2, -15], [2, -15, -4, -7], [5, -26, 8, -14], [-8, -14, -11, -4], [2, -15, 9, -9]]) { pixelLine(ctx, x + x0, y + y0, x + x0 + (x1 - x0) * k, y + y0 + (y1 - y0) * k, '#ffcf6a', 2); pixelLine(ctx, x + x0, y + y0, x + x0 + (x1 - x0) * k, y + y0 + (y1 - y0) * k, '#fffbe8'); }
    ctx.globalAlpha = 1;
  }
}
// awake: an old bell-ringer, his mallet in his hand, getting to his feet (k 0 → 1)
function drawArnoAwake(x, y, k) {
  if (k < 0.3) { drawArnoSit(x, y, KEEPER.arno, 0, k > 0.1 ? 'open' : 'shut'); return; }
  const up = clamp((k - 0.3) / 0.5, 0, 1), sy = 0.76 + 0.24 * up, br = DOZE(G.frame), skin = KEEPER.arno, K = KEEPER_INK.arno, by = Math.round(22 * sy), a = -Math.PI / 2 + (1 - up) * 1.1;
  drawLimb(ctx, x - 5, y - by + 6, x - 8, y - by + 14, 4, K[2], null); SPR.draw(ctx, 'k-hand', x - 8, y - by + 15, { skin });
  SPR.draw(ctx, 'arno-stand', x, y, { skin, sy }); SPR.draw(ctx, 'arno-head', x + 1, y - by + br, { skin });
  SPR.draw(ctx, G.frame % 180 < 7 ? 'f-shut' : 'arno-eyes', x + 1.5, y - by - 8 + br, {});
  SPR.turn(ctx, 'k-mallet', x + 11, y - by + 11, a, { skin }); drawLimb(ctx, x + 5, y - by + 6, x + 11, y - by + 11, 4, K[3], K[4]); SPR.draw(ctx, 'k-hand', x + 11, y - by + 12, { skin });
}
