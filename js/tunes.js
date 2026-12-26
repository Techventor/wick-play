'use strict';
// ---- the tunes: one for every place, one for every keeper of the fire ----
// They all grow out of the same four notes, the wick's own (E A B C in A minor: 5 1 2 3), which the music box plays alone on
// the title page. music.js plays them; here is only what there is to play.
//
// A tune is written on a grid of sixteenths. `bar`: sixteenths in a bar (16 = 4/4, 12 = 3/4 or 6/8), `bpm`: quarter notes a
// minute, `unit`: how many sixteenths one unit of a melody's length is.
//   sec: each section is [chords, melody]. One chord a bar, or two joined with a comma. A melody is note:length, '-' is a
//        rest, and the | are only for the eye.
//   form: the sections in the order they are played, then from the top. After the name: the instrument that sings
//        (box, flute, kal, glass, reed, choir, bell), then marks:
//        *  sung again an octave higher by the music box    ~  the bare middle: no bass, no drums
//        ^  only the melody                                 +  the second set of patterns
// Patterns have one character for every sixteenth. harp and bass: digits are notes of the chord, counted from below (the bass
// has 0 root, 1 fifth, 2 octave, a = a step towards the next root), C = the whole chord at once, '.' nothing. Drums: X loud,
// x plain, - soft. `beat` is what joins in when the shadows are close.
const TUNES = {
  // the music box, alone: the wick's own song
  title: { bpm: 100, bar: 12, unit: 2, root: 'A', scale: 'A C D E G',
    sec: {
      A: ['Am F C Em Am C G Am',
        'E5:2 A5:2 B5:2 | C6:3 B5:1 A5:2 | E5:2 A5:2 G5:2 | E5:6 | E5:2 A5:2 B5:2 | C6:3 D6:1 E6:2 | D6:2 C6:2 B5:2 | A5:6'],
      B: ['F G C E Am F G Am',
        'F5:2 A5:2 C6:2 | B5:3 A5:1 G5:2 | E5:2 G5:2 C6:2 | B5:6 | E5:2 A5:2 B5:2 | C6:3 B5:1 A5:2 | G5:2 E5:2 D5:2 | E5:4 -:2'],
      C: ['C G Am Em F C Dm E',
        'G5:2 E5:1 G5:1 C6:2 | B5:3 A5:1 G5:2 | A5:2 C6:2 E6:2 | D6:4 B5:2 | C6:3 A5:1 F5:2 | G5:3 E5:1 C5:2 | D5:2 F5:2 A5:2 | G#5:4 B5:2'],
      D: ['Am F C G Am Dm E Am',
        'A5:1 B5:1 C6:1 B5:1 A5:1 E5:1 | F5:1 A5:1 C6:1 A5:1 F5:1 C5:1 | G5:1 C6:1 E6:1 C6:1 G5:1 E5:1 | B5:4 G5:2 | A5:1 B5:1 C6:1 D6:1 E6:1 C6:1 | D6:1 C6:1 A5:1 F5:1 A5:1 D6:1 | B5:2 G#5:2 E5:2 | A5:6']
    },
    form: ['A box^', 'A box', 'B box', 'C box', 'D box', 'A box', 'C box', 'B box'],
    harp: ['0.......2...', '0...2...3...'], harpOn: 'box', harpOct: -12, stems: 'lead harp' },

  // 初火祭坛: the same song, slower, over ash that is still warm
  altar: { from: 'title', bpm: 80, form: ['A kal^', 'A box', 'C kal', 'B box', 'D box', 'C flute'],
    harp: ['0...2...4...', '0.2.4.5.4.2.'], harpOn: 'kal', pad: 1, stems: 'lead harp pad' },
  // before a choice, before and after a keeper falls, at the top of the tower: hardly any music, only enough to hold one's breath
  vigil: { from: 'title', bpm: 66, form: ['A box^', 'C kal', 'B box'], harp: ['0...........'], harpOn: 'glass', pad: 1, stems: 'lead harp pad' },
  // the endings that are not the last one
  epilogue: { from: 'title', bpm: 84, form: ['A box', 'C flute', 'D box', 'B glass'],
    harp: ['0.1.2.3.2.1.', '0.2.1.3.2.4.'], bass: ['0...........'], pad: 1, stems: 'lead harp pad bass' },

  // 第一章 灰烬小镇: a walk through dark streets with a small light
  town: { bpm: 100, bar: 16, unit: 1, root: 'D', scale: 'D F G A C',
    sec: {
      A: ['Dm Bb F C Dm Gm A7 Dm',
        'A4:4 D5:4 E5:4 F5:4 | F5:6 E5:2 D5:8 | C5:4 F5:4 G5:4 A5:4 | G5:6 F5:2 E5:8 | A4:4 D5:4 E5:4 F5:4 | G5:6 A5:2 Bb5:4 A5:4 | G5:4 E5:4 C#5:4 E5:4 | D5:12 -:4'],
      B: ['Dm Bb F C Bb C F A7',
        'A4:4 D5:4 E5:4 F5:4 | F5:6 E5:2 D5:4 F5:4 | A5:6 G5:2 F5:4 C5:4 | G5:6 A5:2 G5:4 E5:4 | D5:4 F5:4 Bb5:4 F5:4 | G5:6 F5:2 E5:4 G5:4 | F5:8 A5:4 C6:4 | A5:6 G5:2 E5:4 C#5:4'],
      C: ['Bb F Gm Dm Bb F Gm A7',
        'D6:6 C6:2 Bb5:4 F5:4 | C6:6 Bb5:2 A5:8 | Bb5:6 A5:2 G5:4 D5:4 | A5:12 F5:4 | Bb5:4 D6:4 F6:4 D6:4 | C6:6 A5:2 F5:8 | G5:6 A5:2 Bb5:4 G5:4 | A5:8 E5:4 C#5:4'],
      D: ['Dm C Bb A7 Gm Dm Gm A7',
        'D5:12 F5:4 | E5:12 C5:4 | D5:16 | C#5:12 A4:4 | Bb4:8 D5:8 | A4:8 F5:8 | G5:12 Bb5:4 | A5:12 -:4']
    },
    form: ['A box', 'B box', 'C flute', 'A box+', 'D glass~', 'B flute*+', 'C box+', 'D kal~'],
    harp: ['0.1.2.3.4.3.2.1.', '0..1..2.3..2..1.'],
    bass: ['0.......1.......', '0...2...1.....a.'],
    drum: { s: '..x...x...x...x.', b: '....x.......x..-', k: 'x.......x.......' },
    beat: { k: 'x..x....x..x....', b: '....X.......X..-', s: '-.x.-.x.-.x.-.x.', w: '..........x..x..' },
    swing: 0.1, pad: 0.7, stems: 'lead harp pad bass drum beat' },

  // 第二章 雨之森: drops on lotus leaves, and a flute somewhere behind the rain
  forest: { bpm: 92, bar: 16, unit: 1, root: 'E', scale: 'E G A B D',
    sec: {
      A: ['Em Em G D Am Em C D',
        'B4:6 D5:2 E5:8 | G5:4 E5:4 D5:4 B4:4 | D5:6 E5:2 G5:8 | A5:6 G5:2 E5:4 D5:4 | E5:6 G5:2 A5:8 | B5:4 A5:4 G5:4 E5:4 | G5:6 E5:2 D5:4 E5:4 | D5:12 -:4'],
      B: ['Em Em G D Am Em D Em',
        'B4:6 D5:2 E5:8 | G5:4 A5:4 B5:4 G5:4 | D6:6 B5:2 G5:8 | A5:6 B5:2 A5:4 F#5:4 | E5:6 G5:2 A5:4 C6:4 | B5:4 A5:4 G5:4 E5:4 | A5:4 G5:4 E5:4 D5:4 | E5:16'],
      C: ['C D Em Em C D G B7',
        'E6:6 D6:2 B5:4 G5:4 | A5:4 B5:4 D6:8 | B5:6 A5:2 G5:4 A5:4 | B5:12 -:4 | E5:4 G5:4 C6:4 G5:4 | A5:4 F#5:4 D5:4 A5:4 | B5:6 A5:2 G5:8 | F#5:8 D#5:8'],
      D: ['Em C Am Bm Em C Am B7', // the wick's four notes, on wood, in the rain
        'B4:4 E5:4 F#5:4 G5:4 | G5:6 F#5:2 E5:8 | A4:4 E5:4 G5:4 A5:4 | F#5:16 | B5:4 G5:4 E5:8 | E5:4 G5:4 B5:4 G5:4 | A5:6 G5:2 E5:8 | F#5:12 -:4']
    },
    form: ['A flute', 'B box', 'C flute', 'D kal~', 'A flute+', 'C box*+', 'B flute+', 'D box~'],
    harp: ['0..2..1.3..2..1.', '0.3.1.4.2.3.1.2.'], harpOn: 'kal',
    bass: ['0.....0...1.....', '0..0..1...0..1.a'],
    drum: { s: '-.-.x.-.-.-.x.-.', t: 'x.....-...-.....', w: '......-......-..' },
    beat: { t: 'X..x..x.x..x..x.', s: 'x.-.x.-.x.-.x.-x', b: '....x.......x...' },
    pad: 1, stems: 'lead harp pad bass drum beat' },

  // 第三章 镜湖: every line is answered by itself, played backwards
  lake: { bpm: 84, bar: 12, unit: 2, root: 'D', scale: 'D E F# A B',
    sec: {
      A: ['Dmaj7 Gmaj7 Bm7 A Dmaj7 Bm7 Gmaj7 F#m7',
        'F#5:2 A5:2 C#6:2 | B5:4 A5:2 | F#5:2 E5:2 D5:2 | A4:6 | A4:6 | D5:2 E5:2 F#5:2 | A5:2 B5:4 | C#6:2 A5:2 F#5:2'],
      B: ['Gmaj7 A F#m7 Bm Gmaj7 A Dmaj7 Dmaj7',
        'D6:3 C#6:1 B5:2 | C#6:3 B5:1 A5:2 | A5:3 B5:1 C#6:2 | B5:4 F#5:2 | G5:2 B5:2 D6:2 | E6:4 C#6:2 | D6:2 A5:2 F#5:2 | A5:6'],
      C: ['Bm G D A Bm Em F#7 Bm',
        'F#5:2 B5:2 C#6:2 | D6:3 C#6:1 B5:2 | F#5:2 B5:2 A5:2 | E5:6 | F#5:2 B5:2 C#6:2 | D6:3 C#6:1 B5:2 | C#6:2 A#5:2 F#5:2 | B5:6'],
      D: ['Em7 A Dmaj7 Bm7 Em7 A Dmaj7 Dmaj7',
        'G5:6 | A5:4 E5:2 | F#5:6 | D5:4 A5:2 | B5:6 | C#6:4 A5:2 | F#5:6 | -:6']
    },
    form: ['A glass', 'B box', 'A flute', 'C box', 'D glass~', 'B glass*', 'C flute+', 'D box~'],
    harp: ['0.1.2.3.4.5.', '5.4.3.2.1.0.'], mirror: true, harpOn: 'harp', // bar by bar, up and then the same way back
    bass: ['0...........', '0.....1.....'],
    drum: { c: 'x...........', s: '....-...-...' },
    beat: { k: 'x.....x.....', s: '-.x.-.x.-.x.', b: '........x...' },
    pad: 1, padOn: 'glasspad', echo: 6, stems: 'lead harp pad bass drum beat' },

  // 第四章 风之钟楼: a clock that will not stop ticking, and a tune that keeps climbing
  tower: { bpm: 112, bar: 16, unit: 1, root: 'G', scale: 'G Bb C D F',
    sec: {
      A: ['Gm F Eb F Gm F Eb D',
        'G5:9 A5:3 Bb5:4 | A5:9 G5:3 F5:4 | G5:9 Bb5:3 Eb6:4 | D6:6 C6:6 A5:4 | Bb5:9 C6:3 D6:4 | C6:9 Bb5:3 A5:4 | G5:6 F5:6 G5:4 | A5:12 F#5:4'],
      B: ['Cm Gm Cm D Eb F Gm Gm',
        'G5:6 C6:6 D6:4 | D6:9 C6:3 Bb5:4 | C6:6 D6:6 Eb6:4 | D6:9 C6:3 A5:4 | Bb5:6 Eb6:6 G6:4 | F6:9 Eb6:3 C6:4 | D6:12 Bb5:4 | G5:16'],
      C: ['Gm Eb Cm D Gm Eb Am7b5 D7',
        'D5:4 G5:4 A5:4 Bb5:4 | Bb5:6 A5:2 G5:8 | Eb5:4 G5:4 C6:4 G5:4 | A5:16 | D5:4 G5:4 A5:4 Bb5:4 | D6:6 C6:2 Bb5:8 | C6:4 A5:4 G5:4 A5:4 | F#5:12 -:4'],
      D: ['Eb F Dm Gm Eb F Gm D7',
        'Bb5:4 G5:4 Eb5:4 G5:4 | A5:4 F5:4 C5:4 F5:4 | F5:4 A5:4 D6:4 A5:4 | Bb5:12 G5:4 | Bb5:4 Eb6:4 Bb5:4 G5:4 | C6:4 F6:4 C6:4 A5:4 | D6:8 Bb5:8 | A5:8 C6:4 F#5:4']
    },
    form: ['A box', 'B flute', 'C box~', 'A flute+', 'D box+', 'B box*+', 'C glass~', 'D flute+'],
    harp: ['0..1..2..3..4.3.', '0.2.1.3.2.4.3.5.'],
    bass: ['0.......1.......', '0..0..0..0..1.a.'],
    clock: { w: 'x.......x.......', o: '....x.......x...' }, // tick, tock: always there
    drum: { s: '..-...-...-...-.', k: 'x.....x.....x...' },
    beat: { t: 'X..x..x..x..X.x.', b: '....x.......X...', s: 'x-x-x-x-x-x-x-x-' },
    chime: 4, pad: 0.8, stems: 'lead harp pad bass drum beat clock' },

  // 萤老板的灯铺: warm, a little crooked, open all night
  shop: { bpm: 106, bar: 16, unit: 1, root: 'F', scale: 'F G A C D',
    sec: {
      A: ['F Dm Gm C F Dm Gm,C F',
        'C5:4 F5:2 A5:2 C6:4 A5:4 | D6:4 C6:2 A5:2 F5:8 | G5:4 Bb5:2 D6:2 C6:4 Bb5:4 | G5:4 A5:2 G5:2 E5:4 C5:4 | C5:4 F5:2 A5:2 C6:4 A5:4 | D6:4 F6:4 D6:4 A5:4 | Bb5:4 G5:4 E5:4 G5:4 | F5:12 -:4'],
      B: ['Bb F Gm C Bb F G7 C',
        'D6:6 Bb5:2 F5:8 | C6:6 A5:2 F5:8 | Bb5:4 A5:4 G5:4 Bb5:4 | G5:12 E5:4 | D6:4 F6:4 D6:4 Bb5:4 | C6:4 A5:4 F5:8 | B5:4 D6:4 F6:4 D6:4 | C6:8 G5:4 E5:4']
    },
    form: ['A kal', 'A box', 'B flute', 'A kal*'],
    harp: ['....C.......C...', '..C...C...C...C.'], harpShort: true,
    bass: ['0.......1.......', '0...1...2...1.a.'],
    drum: { s: '..x...x...x...x.', w: '....x.......x.x.', k: 'x.......x.......' },
    beat: { k: 'x...x...x...x...', b: '....x.......x...' },
    swing: 0.18, stems: 'lead harp bass drum beat' },
  // 封蜡库: forty seconds, and everything is yours
  treasure: { from: 'shop', bpm: 136, form: ['A box', 'B flute+', 'A kal*+'], swing: 0.12, rush: 1 },

  // 残烛守灯人·赫尔: his round through the streets, too heavy and too fast
  hel: { bpm: 168, bar: 12, unit: 2, root: 'D', scale: 'D F G A C',
    sec: {
      A: ['Dm Dm Gm Gm A7 A7 Dm Dm Bb F Gm Dm Gm A7 Dm Dm',
        'A5:3 G5:1 F5:2 | D5:4 A4:2 | Bb5:3 A5:1 G5:2 | D5:4 G5:2 | C#6:3 B5:1 A5:2 | E5:4 G5:2 | F5:2 E5:2 D5:2 | A5:6 | D6:3 C6:1 Bb5:2 | A5:4 C6:2 | Bb5:3 A5:1 G5:2 | F5:4 A5:2 | G5:2 Bb5:2 D6:2 | C#6:4 E6:2 | D6:6 | -:6'],
      B: ['Dm C Bb A7 Dm C Bb A7 Gm Dm Gm Dm Bb Gm A7 A7',
        'D5:1 D5:1 F5:2 A5:2 | C5:1 C5:1 E5:2 G5:2 | Bb4:1 Bb4:1 D5:2 F5:2 | A4:1 A4:1 C#5:2 E5:2 | D5:1 F5:1 A5:2 D6:2 | C5:1 E5:1 G5:2 C6:2 | Bb4:1 D5:1 F5:2 Bb5:2 | A4:1 C#5:1 E5:2 A5:2 | Bb5:4 G5:2 | A5:4 F5:2 | G5:4 D5:2 | F5:6 | D5:2 F5:2 Bb5:2 | D6:2 Bb5:2 G5:2 | E5:2 G5:2 C#6:2 | E6:4 C#6:2']
    },
    form: ['A reed', 'B box', 'A box*+', 'B reed+'],
    harp: ['....C...C...', '0.1.2.3.2.1.'], harpShort: true,
    bass: ['0...........', '0.....1...a.'],
    drum: { k: 'x...........', b: '....-...-...' },
    beat: { t: 'X.......x...', b: '....x...x.-.', s: 'x.-.x.-.x.-.' },
    pad: 0.5, fight: true, stems: 'lead harp pad bass drum beat' },

  // 织雨人·缪拉: rain that never stops falling, running downhill
  myra: { bpm: 156, bar: 12, unit: 2, root: 'E', scale: 'E G A B D',
    sec: {
      A: ['Em Em C C Am Am B7 B7 Em D C G Am Am B7 Em',
        'B5:5 A5:1 | G5:3 E5:3 | G5:5 F#5:1 | E5:3 C5:3 | E5:3 A5:3 | C6:3 A5:3 | A5:3 F#5:3 | D#5:6 | E5:3 G5:3 | F#5:3 A5:3 | G5:3 C6:3 | B5:3 D6:3 | E6:5 D6:1 | C6:3 A5:3 | A5:3 F#5:3 | E5:6'],
      B: ['C C D D Em Em Bm Bm C C D D B7 B7 B7 B7',
        'E6:6 | D6:3 C6:3 | D6:6 | C6:3 A5:3 | B5:6 | G5:3 B5:3 | F#5:6 | F#5:3 D5:3 | E5:3 G5:3 | C6:3 E6:3 | F#6:6 | E6:3 D6:3 | D#6:6 | B5:6 | F#5:3 A5:3 | B5:6']
    },
    form: ['A flute', 'B box', 'A box*+', 'B flute+'],
    harp: ['0.1.2.3.2.1.', '012321234321'], harpOn: 'kal',
    bass: ['0.....1.....', '0..0..1..0.a'],
    drum: { t: 'x.....-.....', s: '..-..-..-..-' },
    beat: { t: 'X.....x..-x.', s: 'x.x.x.x.x.x.', b: '......x.....' },
    pad: 0.9, fight: true, stems: 'lead harp pad bass drum beat' },

  // 铸镜师·维恩: glass, cut very fine
  wynn: { bpm: 138, bar: 16, unit: 1, root: 'B', scale: 'B D E F# A',
    sec: {
      A: ['Bm G Em F#7 Bm G Em F#7',
        'F#5:3 B5:3 D6:2 C#6:4 B5:4 | D6:3 B5:3 G5:2 A5:4 B5:4 | G5:3 B5:3 E6:2 D6:4 B5:4 | C#6:3 A#5:3 F#5:2 C#6:8 | D6:3 F#6:3 D6:2 B5:4 F#5:4 | B5:3 D6:3 B5:2 G5:4 D5:4 | E5:3 G5:3 B5:2 E6:8 | C#6:6 A#5:6 F#5:4'],
      B: ['G A Bm Bm G A F#7 F#7',
        'B5:8 D6:4 G6:4 | E6:8 C#6:4 A5:4 | D6:6 C#6:2 B5:8 | F#5:4 B5:4 D6:4 F#6:4 | G6:6 F#6:2 D6:8 | E6:6 C#6:2 A5:8 | C#6:4 E6:4 C#6:4 A#5:4 | F#5:16'],
      C: ['Bm A G F#7 Bm A G F#7',
        'F#5:4 B5:4 C#6:4 D6:4 | C#6:6 B5:2 A5:8 | B5:4 D6:4 B5:4 G5:4 | A#5:8 C#6:8 | D6:4 C#6:4 B5:4 F#5:4 | E5:8 A5:8 | G5:4 B5:4 D6:4 B5:4 | C#6:12 -:4']
    },
    form: ['A glass', 'B box', 'C glass~', 'A box*+', 'B glass+', 'C box+'],
    harp: ['0.1.2.3.4.3.2.1.', '0123432101234321'], harpOn: 'glass',
    bass: ['0.......1.......', '0..0..0...0.1.a.'],
    drum: { k: 'x.......x.......', s: '..x...x...x...x.' },
    beat: { k: 'X...x...X...x...', b: '....X.......X..-', s: 'x-x-x-x-x-x-x-x-', c: 'x...............' },
    pad: 0.7, fight: true, stems: 'lead harp pad bass drum beat' },

  // 原初长夜: the wick's four notes again, very low, with the night breathing between them
  night: { bpm: 88, bar: 16, unit: 1, root: 'A', scale: 'A C D E G',
    sec: {
      A: ['Am Am F F Dm Dm E E',
        'E4:8 A4:8 | B4:8 C5:8 | C5:12 A4:4 | A4:16 | F4:8 A4:8 | D5:8 C5:8 | B4:12 E4:4 | G#4:16'],
      B: ['F G Am Am F G E7 E7',
        'C6:4 A5:4 F5:4 A5:4 | B5:4 G5:4 D5:4 G5:4 | C6:2 B5:2 A5:4 E5:8 | A5:2 B5:2 C6:4 E6:8 | F6:8 C6:8 | D6:8 B5:4 G5:4 | E6:8 D6:4 B5:4 | G#5:8 B5:8'],
      C: ['Am F C E Am Dm E Am', // the eye of it: the music box, quite alone
        'E5:4 A5:4 B5:4 C6:4 | C6:6 B5:2 A5:8 | E5:4 G5:4 C6:4 G5:4 | B5:16 | E5:4 A5:4 B5:4 C6:4 | D6:6 C6:2 A5:8 | B5:4 C6:4 B5:4 G#5:4 | A5:16'],
      D: ['Dm Am Dm Am Bb F E7 E7',
        'A5:8 D6:4 F6:4 | E6:8 C6:4 A5:4 | F5:4 A5:4 D6:8 | C6:8 A5:8 | D6:6 Bb5:2 F5:8 | A5:4 C6:4 F6:8 | E6:4 D6:4 B5:4 G#5:4 | E5:16']
    },
    form: ['A choir', 'B box', 'D choir+', 'C box~', 'A bell+', 'B choir*+', 'D box+'],
    harp: ['0.0.1.0.2.0.1.0.', '0.1.0.2.0.3.2.1.'], harpOct: -12,
    bass: ['0...............', '0.....0...0...a.'],
    drum: { h: 'x..-............', t: 'x.........-.....' },
    beat: { t: 'x..-..x.x..-..xx', b: '........X.......', s: '-.x.-.x.-.x.-.x.' },
    chime: 2, pad: 1, fight: true, stems: 'lead harp pad bass drum beat' }
};
for (const k in TUNES) if (TUNES[k].from) TUNES[k] = Object.assign({}, TUNES[TUNES[k].from], TUNES[k]); // the same song in another dress

// ---- reading them ----
const midiOf = s => { const m = /^([A-G])([#b]?)(\d)$/.exec(s); return 12 * (+m[3] + 1) + 'C D EF G A B'.indexOf(m[1]) + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
const freqOf = n => 440 * Math.pow(2, (n - 69) / 12);
const pcOf = s => (midiOf(s + '4') + 12) % 12;
const CHORD_KIND = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], m7b5: [0, 3, 6, 10] };
const chordOf = s => { const m = /^([A-G][#b]?)(.*)$/.exec(s), r = pcOf(m[1]); return { name: s, root: r, pcs: CHORD_KIND[m[2]].map(i => (r + i) % 12) }; };
// the chord as four notes around `mid`, moved as little as possible from the one before
function voiceChord(ch, prev, mid = 62) {
  const up = pc => { let n = Math.floor(mid / 12) * 12 + pc; while (n < mid - 7) n += 12; while (n > mid + 6) n -= 12; return n; };
  let best = null, cost = 1e9;
  const base = ch.pcs.map(up).sort((a, b) => a - b);
  for (let inv = -1; inv <= 1; inv++) { // three shapes of it: which of its notes lies lowest
    const v = base.slice(); if (inv < 0) v.unshift(v.pop() - 12); if (inv > 0) v.push(v.shift() + 12);
    const three = v.slice(0, 4), c = prev ? three.reduce((a, n, i) => a + Math.abs(n - prev[Math.min(i, prev.length - 1)]), 0) : Math.abs(three[0] - mid + 4);
    if (c < cost) { cost = c; best = three; }
  }
  return best;
}
const chordNote = (v, i) => v[i % v.length] + 12 * Math.floor(i / v.length); // the i-th note of the chord, counted on upwards
// a tune laid out bar by bar in the order it is played
function layOut(name) {
  const S = TUNES[name], bars = []; let prev = null;
  for (const f of S.form) {
    const m = /^(\w) (\w+)(\W*)$/.exec(f), [chords, tune] = S.sec[m[1]], cs = chords.split(' ').map(b => b.split(',').map(chordOf));
    const lead = [], n = cs.length * S.bar;
    for (const tok of tune.split(/[\s|]+/).filter(Boolean)) { const [note, len] = tok.split(':'), d = +len * S.unit; lead.push(note === '-' ? null : { n: midiOf(note), d }); for (let k = 1; k < d; k++) lead.push(null); }
    if (lead.length !== n) throw Error(`${name} ${m[1]}: ${lead.length} sixteenths of melody for ${n}`);
    cs.forEach((c, b) => {
      const v = c.map(ch => (prev = voiceChord(ch, prev)));
      bars.push({ sec: m[1], first: b === 0, b, of: cs.length, ch: c, v, lead: lead.slice(b * S.bar, (b + 1) * S.bar), sing: m[2],
        octave: m[3].includes('*'), bare: m[3].includes('~'), alone: m[3].includes('^'), alt: m[3].includes('+') ? 1 : 0 });
    });
  }
  return bars;
}
