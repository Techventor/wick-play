'use strict';
// ---- RunState (reset every run), MetaState (kept across runs), route rules, story text ----
// Every line of dialogue lives in data/story.json; this file only knows how to read it.
let STORY = null;
async function loadStory() {
  const res = await fetch('data/story.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error('HTTP ' + res.status);
  STORY = await res.json();
  return STORY;
}

const META_KEY = 'wick.meta';
const Meta = {
  data: null,
  fresh() { return { run_count: 0, unlocked_endings: [], unlocked_lore_ids: [], lit_lamp_ids: [], dawn_cleared: false, ash_colors: [], book_seen: [], wood_missed: false, mode: null, hard_endings: [] }; },
  load() { this.data = Object.assign(this.fresh(), Store.get(META_KEY, null) || {}); return this.data; },
  save() { Store.set(META_KEY, this.data); },
  unlock(list, id) { const a = this.data[list]; if (a.includes(id)) return false; a.push(id); this.save(); return true; },
  clear() {
    try { for (const k of Object.keys(localStorage)) if (k.startsWith('wick.')) localStorage.removeItem(k); } catch (e) { /* storage blocked */ }
    this.data = this.fresh(); this.save();
  }
};

// The run is split into the documented RunState fields and gameplay bookkeeping.
function newRunState() {
  return {
    chapter: 0, flame_hp: 100, flame_max: 100, world_light: 0.5, choices: [], companions: [], relics: [], wax_tears: 0, has_charred_wood: false,
    floor: 0, kind: 'normal', stats: defaultStats(), perks: {}, order: [], shield: 0, maxBonus: 0, route: 'neutral',
    shopLv: 0, rerolls: 0, earned: 0, kills: 0, purified: 0, lampsLit: 0, leechCount: 0, loreRun: [], ended: false, wood_cold: false,
    // what this run cost: hits that took flame, hits a shield caught, flame lost to cold rain and to 吞火's own heat
    hits: 0, blocked: 0, rainLoss: 0, drainLoss: 0,
    melted: 0, umbraShown: 0, // wax figures 吞火 melted down (影势); the 影势 the HUD shows (main.js, tickUmbra)
    soulsDue: 0, shadesMet: [], // 吞火: 蜡魂 waiting for the next floor; the swallowed keepers whose shadow has asked already
    // cards: how many of each way (ways.js), screens in a row without a 星火, the card kept for next time, the way the road
    // promised for the blessing at its end, and the last chapter whose forks showed the lamp shop
    ways: {}, pity: 0, kept: null, lean: null, shopSeen: 0,
    mode: 'easy', // 简单 or 困难 (MODES), chosen as the run starts
    weapon: null, wlv: 1, // what J does, and how far it has been tempered (weapons.js)
    cries: {}, // how often each card has called out its own name (gifts.js cry)
    toys: null // which games the 顽影 of this chapter have left to play (toys.js)
  };
}

// ---- structure of a run ----
const FLOORS = 3; // normal floors per chapter; floor FLOORS + 1 is the boss
const LAST_CHAPTER_BUILT = 4; // the last chapter that can be played so far
const diffOf = (ch, floor) => Math.max(1, (ch - 1) * (FLOORS + 1) + floor);
const runDiff = () => (G.run ? diffOf(G.run.chapter || 1, G.run.floor || 1) : 1);

// ---- 简单 and 困难 ----
// The story, the roads and the endings are the same in both. What differs is how many shadows there are, which tiers they come in
// (tiers.js), how hard they hit, and how long the keepers rest.
// hit: what a blow costs (a fall costs the same in both). thick: the shadows' health. count: how many times as many shadows stand on the road, by chapter.
// heap: more sleepers in every 影堆. atOnce: how many shadows may be attacking at the same moment. boss: the keepers' health and
// the length of their rests. odds: rarer blessings, in steps of the lamp shop's upgrade. vigor: how fast 气力 comes back (vigor.js).
const MODES = {
  easy: { name: '简单', hit: 1, thick: 1, count: [1, 1, 1, 1], heap: 0, atOnce: 2, boss: { hp: 1, rest: 1 }, odds: 0, vigor: 1.25 },
  hard: { name: '困难', hit: 1.3, thick: 1.25, count: [1.9, 1.85, 2.1, 1.85], heap: 2, atOnce: 3, boss: { hp: 1.3, rest: 0.8 }, odds: 1, vigor: 1 }
};
const modeOf = R => MODES[R && R.mode] || MODES.easy;

// ---- the three fires ----
// Tunable numbers from the route table in docs/《灯芯》AI 开发提示词.md (keep the two in step).
// maxFlame, light, dmg, enemySpeed, drain stack once per choice of that fire; the rest apply once the fire was chosen at all.
// Each fire is best at one thing: 吞火 kills bosses fastest, 分火 gets hurt least, 守火 finds the best blessings.
const ROUTE_FX = {
  // 人多力量大: a smaller flame, but every companion shields one hit per floor, the lamp shop is cheaper, blessings rarer;
  // and every companion walking along brings one more seal box to each floor and leaves one 回火物 (allyHeal flame, once)
  share: { color: '#FFD166', maxFlame: -10, light: 0.15, priceMult: 0.8, rarityBonus: 1, allyBoxes: 1, allyHeal: 20 },
  // 一个人打得猛: a big flame and heavy blows, but it burns away by itself, heals less from shadows, and the shop costs more
  // and what it swallowed comes back: more kinds of shadow, harder blows (contact), and DEVOUR_WORLD below
  devour: { color: '#EF476F', maxFlame: 20, light: -0.2, dmg: 0.25, dmgCap: 0.6, enemySpeed: 0.15, contact: 0.1, drain: 0.3, drainFloor: 0.25, stompHeal: 0.5, priceMult: 1.25 },
  // 看得见别人看不见的: no rain or wind, finer control in the air, longer safety after a hit or a dash, hidden rooms;
  // and what the clear blue fire shows besides the way (level.js keepWorld): for every time it was chosen, one more stretch
  // of star bridge on each floor with tears and a seal box on it and a shadow hiding by it, and a larger share (veil, up to
  // veilCap) of the shadows only showing inside the wick's light (隐影). A 守密影 keeps each 青焰密室 (enemies.js WARDEN).
  keep: { color: '#4CC9F0', maxFlame: 0, light: 0, airControl: 1.35, invulnMult: 1.3, secretRooms: 1, stretches: 1, veil: 0.12, veilCap: 0.3 }
};
const STOMP_HEAL = 5; // flame back for purifying a shadow
const NEUTRAL_COLOR = '#ffb347';
const KEEPERS = ['lamplighter', 'rain_weaver', 'mirror_smith']; // whose remnant fire chapters 1-3 ask about
const BOSS_KEY = { hel: 'lamplighter', myra: 'rain_weaver', wynn: 'mirror_smith', night: 'primal_night' };
// Each chapter's keeper takes the form of the fire the wick has mostly burned when it walks in (第一章 has one form for everyone).
const BOSS_FORM = {
  2: { share: 'mist', devour: 'storm', keep: 'veil', neutral: 'mist' },
  3: { share: 'glimmer', devour: 'char', keep: 'flawless', neutral: 'glimmer' },
  4: { share: 'starless', devour: 'black_sun', keep: 'still', neutral: 'starless' } // 原初长夜 takes the shape the wick fed it
};
// the keepers whose remnant fire the wick swallowed (黑日 is made of them), in the order they were met
const devouredKeepers = R => (R ? R.choices.map((c, i) => (c === 'devour' ? KEEPERS[i] : null)).filter(Boolean) : []);
const bossForm = (ch, R) => (BOSS_FORM[ch] || {})[R ? dominantRoute(R.choices) : 'neutral'] || null;

// The answer at 赫尔's candle is the fire of the whole run: at 缪拉's and 维恩's candles the other two will not light
// (choice.js, makeChoice), so every later choice repeats the first one and its effects stack.
const runFire = R => (R && R.choices.length ? R.choices[0] : null);
function dominantRoute(choices) {
  if (choices.length === 0) return 'neutral';
  const count = { share: 0, devour: 0, keep: 0 };
  choices.forEach(c => count[c]++);
  const max = Math.max(count.share, count.devour, count.keep);
  // tie: walk back from the latest choice; the first one that has the top count wins
  for (let i = choices.length - 1; i >= 0; i--) if (count[choices[i]] === max) return choices[i];
  return 'neutral';
}
function resolveEnding(run) {
  const devoured = run.choices.includes('devour');
  if (run.has_charred_wood && !devoured) return 'dawn_zero'; // 第零次黎明
  const r = dominantRoute(run.choices);
  if (r === 'share') return 'starfire';
  if (r === 'devour') return 'lone_king';
  return 'daybreak';
}
// 半寸焦木: once two different normal endings were seen, the prologue hints at it (the ash heap, the old match, a warm spot
// in his ash) on every run until it is in hand. Nothing tells the player in words what to do.
const NORMAL_ENDINGS = ['starfire', 'lone_king', 'daybreak'];
const ENDING_FIRE = { starfire: 'share', lone_king: 'devour', daybreak: 'keep' };
const seenNormalEndings = meta => meta.unlocked_endings.filter(k => NORMAL_ENDINGS.includes(k));
const woodHintActive = (meta, run) => seenNormalEndings(meta).length >= 2 && !(run && run.has_charred_wood);
// Everything a choice changes is derived from run.choices, so that list is the single source of truth.
function deriveFromChoices(R) {
  const n = { share: 0, devour: 0, keep: 0 }, S = ROUTE_FX.share, D = ROUTE_FX.devour, K = ROUTE_FX.keep;
  R.choices.forEach(c => n[c]++);
  R.fires = n;
  R.flame_max = Math.max(20, 100 + R.maxBonus + n.devour * D.maxFlame + n.share * S.maxFlame);
  R.flame_hp = Math.min(R.flame_hp, R.flame_max);
  R.world_light = clamp(0.5 + n.share * S.light + n.devour * D.light, 0.1, 1.0);
  R.companions = R.choices.map((c, i) => (c === 'share' ? KEEPERS[i] : null)).filter(Boolean);
  R.route = dominantRoute(R.choices);
  // 吞火
  R.dmgMult = 1 + Math.min(D.dmgCap, n.devour * D.dmg);
  R.enemySpeedMult = 1 + n.devour * D.enemySpeed;
  R.contactMult = 1 + n.devour * D.contact; // a shadow bumping into the wick takes more flame (combat.js enemyContacts)
  R.drain = n.devour * D.drain; // flame per second, never below drainFloor of the flame, not in a lit lamp's light
  R.stompHeal = n.devour ? Math.round(STOMP_HEAL * D.stompHeal) : STOMP_HEAL;
  // 分火 and 吞火 both touch the shop
  R.priceMult = (n.share ? S.priceMult : 1) * (n.devour ? D.priceMult : 1);
  R.rarityBonus = n.share ? S.rarityBonus : 0;
  // 守火
  R.weatherProof = n.keep > 0;
  R.airControl = n.keep > 0 ? K.airControl : 1;
  R.invulnMult = n.keep > 0 ? K.invulnMult : 1;
  R.secretRooms = n.keep * K.secretRooms; // rewards in each floor's 青焰密室
  R.seeHidden = n.keep > 0;               // the clear blue flame shows the hidden platforms and murals
  R.starStretches = n.keep * K.stretches; // hidden stretches of star bridge on each floor
  R.veil = Math.min(K.veilCap, n.keep * K.veil); // the share of shadows only the wick's light shows (隐影)
}
const priceOfTears = (R, base) => Math.max(1, Math.round(base * (R.priceMult || 1)));
const shieldsPerFloor = R => R.stats.shield + R.companions.length + (wayLv(R, 'shell') ? 1 : 0); // every companion guards one hit per floor; so does 厚蜡 (ways.js)
// the companions walking with the wick: each keeper from the chapter after the one the wick met him in
const alliesWith = R => (R ? R.companions.filter(k => KEEPERS.indexOf(k) + 1 < (R.chapter || 0)) : []);
// what each one leaves on the way (分火, level.js shareWorld): 赫尔 a 街角小灯, 缪拉 a 温露, 维恩 a 暖镜
const ALLY_HEAL = { lamplighter: 'lamp', rain_weaver: 'dew', mirror_smith: 'mirror' };

// ---- 吞火: what the wick swallowed comes back ----
// pool: from chapter 2 on, 吞火 meets these shadows too (not the caster in the tower).
// sated: a shadow that ate a 蜡泊 (a wax figure melted down) is bigger, faster and takes two stomps; the first one spits the wax out.
// souls: when the wax figures melted in this run reach 8, 16, 24, that many 蜡魂 rise from 蜡泊 on the next floor; they ask, then
// haunt the wick and drop wax on it (3 fireballs or 2 stomps). learn: from the chapter after a keeper was swallowed, a share of the
// shadows has learned his craft (KEEPER_CRAFT), and his shadow waits on that chapter's second floor (KSHADE in enemies.js).
const DEVOUR_WORLD = {
  pool: ['bomber', 'shield', 'caster'],
  sated: { hp: 2, speed: 1.25, grow: 4 },
  souls: { at: [8, 16, 24], n: [2, 3, 4] },
  learn: 0.25, learnCap: 0.6
};
// 赫尔's shadows blow out the lamps the wick lit; 缪拉's carry a patch of her rain; 维恩's split off a reflection when hit
const KEEPER_CRAFT = { lamplighter: 'snuff', rain_weaver: 'cloud', mirror_smith: 'mirror' };
const craftsOf = R => devouredKeepers(R).filter(k => KEEPERS.indexOf(k) + 1 < (R.chapter || 0)).map(k => KEEPER_CRAFT[k]);
// the swallowed keeper whose shadow waits on this floor, if any: his next chapter, from the second floor, until it has spoken
const keeperShadeFor = (R, ch, floor) => (R && floor >= 2 ? devouredKeepers(R).find(k => KEEPERS.indexOf(k) + 2 === ch && !(R.shadesMet || []).includes(k)) || null : null);
const soulsAt = melted => { const i = DEVOUR_WORLD.souls.at.indexOf(melted); return i < 0 ? 0 : DEVOUR_WORLD.souls.n[i]; };

// ---- 影势: the shadows grow with the wick's fire ----
// Only the fire counts, not ordinary blessings: +2 for every candle answered, the fire cards of the shop's 火柜 (their
// `umbra`), and for 吞火 also +2 for every keeper swallowed and +1 for every eight wax figures melted.
// 影势 brings more shadows on a floor (level.js), more elites among them (main.js) and thicker shadows (enemies.js).
// The keepers are not shadows: their fights are tuned form by form and do not grow with it.
const UMBRA = { perChoice: 2, perKeeper: 2, perMelted: 8, count: 0.05, countCap: 0.6, elite: 0.02, eliteCap: 0.25, hpEvery: 6 };
function umbraOf(R) {
  if (!R) return 0;
  let n = UMBRA.perChoice * R.choices.length + UMBRA.perKeeper * devouredKeepers(R).length + Math.floor((R.melted || 0) / UMBRA.perMelted);
  for (const id in R.perks) { const P = PERK_BY_ID[id]; if (P && P.umbra) n += P.umbra * R.perks[id]; }
  return n;
}
const umbraHp = R => Math.floor(umbraOf(R) / UMBRA.hpEvery);
// ---- and every floor they grow a little more, whatever the fire ----
// diff runs from 1 (1-1) to 16 (原初长夜). Shadows also get faster (enemies.js) and more often elite from 1-3 on (main.js),
// and a floor has more of them the deeper it is (level.js).
const FLOOR_UP = { hit: 0.02, hp: 0.16 };
const floorThick = diff => 1 + FLOOR_UP.hp * (diff - 1);                 // a shadow is this much thicker than on the first floor: with the weapon as far along as it should be, it takes about one chain of blows all the way through
const floorHitMult = () => 1 + FLOOR_UP.hit * (runDiff() - 1);           // a blow costs 2% more flame every floor
const flameColor = R => (R && ROUTE_FX[R.route] ? ROUTE_FX[R.route].color : NEUTRAL_COLOR);

// ---- story text ----
const dawnWord = () => ((Meta.data && Meta.data.dawn_cleared) || G.dawnReveal ? STORY.dawn.word : STORY.dawn.hidden);
const fmt = (s, vars) => String(s == null ? '' : s).replace(/\{DAWN\}/g, dawnWord()).replace(/\{([a-z]+)\}/g, (m, k) => (vars && vars[k] != null ? vars[k] : m)); // vars: numbers and names a line leaves room for
const chapterInfo = ch => STORY.chapters.find(c => c.id === ch) || { name: '', subtitle: '' };
function matchLines(runs) {
  const v = STORY.prologue.match_lines.filter(m => m.min_runs <= runs).sort((a, b) => b.min_runs - a.min_runs)[0];
  return v ? v.lines : [];
}
const bossInfo = type => (STORY && STORY.bosses[BOSS_KEY[type] || type]) || { name: '', title: '' };
const formInfo = (type, form) => { const b = bossInfo(type); return (form && b.forms && b.forms[form]) || null; };
const bossTitle = (type, form) => { const b = bossInfo(type), f = formInfo(type, form); return `${f ? f.name : b.title}·${b.name}`; };
// a story line may carry "if": "companion:<keeper>", and is only spoken while that keeper walks with the wick;
// "missing" is spoken only while some keeper does not
function lineMet(cond, R) {
  if (!cond) return true;
  const [k, v] = cond.split(':');
  if (k === 'missing') return !!R && R.companions.length < KEEPERS.length;
  return k === 'companion' ? !!R && R.companions.includes(v) : false;
}
const loreById = id => STORY.lore.find(l => l.id === id);
// next memory fragment for a seal box: unseen this run first. Fragments with a source come from somewhere else:
// a relic, a picture in the scene, a defeated keeper, or the fire chosen at the candlestick.
function nextLore(ch) {
  const R = G.run, pool = STORY.lore.filter(l => l.chapter === ch && !l.source);
  const fresh = pool.filter(l => !R.loreRun.includes(l.id));
  const pickFrom = fresh.length ? fresh : pool;
  return pickFrom.length ? pick(pickFrom) : null;
}
function learnLore(l) {
  if (!l) return;
  if (G.run && !G.run.loreRun.includes(l.id)) G.run.loreRun.push(l.id);
  const notesBefore = bookNoteCount(Meta.data);
  if (Meta.unlock('unlocked_lore_ids', l.id) && bookNoteCount(Meta.data) > notesBefore) toast(fmt(STORY.book.toast), true);
}

// ---- 神话之书 ----
// What every page shows is worked out from MetaState alone (memory fragments, endings, dawn_cleared), like choices for a run.
// book_seen only remembers which lines were already looked at, to mark the new ones.
// An unlock is { lore: id or [ids] } or { ending: id, [ids] or 'any' } (any of them) or { dawn: true }; none means always.
function unlockMet(u, M) {
  if (!u) return true;
  if (u.lore) return [].concat(u.lore).some(id => M.unlocked_lore_ids.includes(id));
  if (u.ending) return u.ending === 'any' ? M.unlocked_endings.length > 0 : [].concat(u.ending).some(id => M.unlocked_endings.includes(id));
  if (u.dawn) return !!M.dawn_cleared;
  return false;
}
const STRIKES = ['none', 'half', 'full'];
const textKey = s => { let h = 5381; for (const c of s) h = ((h * 33) ^ c.codePointAt(0)) >>> 0; return h.toString(36); };
// strike: how much of the old saying is crossed out ('half' once the first truth is written beside it, 'full' when it is all known)
function bookPages(M) {
  return STORY.book.pages.map((pg, i) => {
    const open = unlockMet(pg.appear, M);
    const notes = open ? (pg.notes || []).filter(n => unlockMet(n.unlock, M)) : [];
    const strike = notes.reduce((s, n) => Math.max(s, STRIKES.indexOf(n.strike || (n.kind === 'question' ? 'none' : 'half'))), 0);
    const shown = notes.filter(n => !(n.kind === 'question' && strike === 2)); // a question goes once the page is answered
    // only what had to be found can be new: a page with an appear rule, and every note with an unlock rule
    const keys = shown.filter(n => n.unlock).map(n => `${pg.id}:${textKey(n.text)}`);
    if (open && pg.appear) keys.unshift(pg.id);
    return { id: pg.id, no: i + 1, part: pg.part, open, title: pg.title || '', myth: pg.myth || '', strike: STRIKES[strike],
      notes: shown.map(n => ({ text: n.text, kind: n.kind || 'truth', key: n.unlock ? `${pg.id}:${textKey(n.text)}` : null })), keys };
  });
}
const bookNoteCount = M => bookPages(M).reduce((a, p) => a + p.keys.length, 0);
const bookUnseen = M => { const seen = new Set(M.book_seen || []); return bookPages(M).flatMap(p => p.keys).filter(k => !seen.has(k)); };
