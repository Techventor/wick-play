'use strict';
// ---- debug tools: on in this development build; the ` key turns them on and off ----
// F1-F4 jump to a chapter · F5 cycles preset choices · F6 gives 半寸焦木 · F7 clears the save · F8 jumps to this chapter's boss
// Shift + F8 flips 简单 and 困难 · F9 the next weapon · Shift + F9 tempers it
const Debug = {
  off: document.documentElement.hasAttribute('data-public'), // the page for players (tools/devserver.py --public) has none of this
  get on() { return !this.off && this.shown; }, set on(v) { this.shown = v; },
  shown: Store.get('wick.debug', true), preset: -1,
  PRESETS: [['share', 'share', 'share'], ['devour', 'devour', 'devour'], ['keep', 'keep', 'keep']], // the first candle sets the fire for the run
  PRESET_NAMES: ['全分火', '全吞火', '全守火'],
  toggle() { this.on = !this.on; Store.set('wick.debug', this.on); toast(this.on ? '调试模式：开' : '调试模式：关'); this.render(true); },
  render(force) {
    const el = byId('debug'), R = G.run;
    const show = this.on && !!R && !['title', 'loading', 'intro'].includes(G.state);
    if (el.hidden !== !show) el.hidden = !show;
    if (!show || (!force && G.frame % 10)) return;
    const L = G.level, w = G.rain;
    el.textContent = `chapter ${R.chapter} · floor ${R.floor} · ${modeOf(R).name}${L && L.form ? ` · ${L.form}` : ''}${w ? ` · rain ${w.phase}${w.covered ? ' (covered)' : ''}` : ''}\n` +
      `choices [${R.choices.join(', ')}] → ${R.route} · 影势 ${umbraOf(R)}${R.melted ? ` (melted ${R.melted})` : ''}\n` +
      `flame_hp ${Math.ceil(R.flame_hp)}/${R.flame_max} · world_light ${R.world_light.toFixed(2)}\n` +
      `run_count ${Meta.data.run_count} · relics [${R.relics.join(', ')}]${R.has_charred_wood ? ' · 焦木' : ''}`;
  },
  key(e) {
    if (this.off) return false;
    if (e.code === 'Backquote') { e.preventDefault(); this.toggle(); return true; }
    if (!this.on || !/^F[1-9]$/.test(e.code)) return false;
    e.preventDefault();
    if (!STORY) return true;
    const n = +e.code.slice(1);
    if (n <= 4) debugChapter(n);
    else if (n === 5) this.cyclePreset();
    else if (n === 6) debugGiveWood();
    else if (n === 7) { Meta.clear(); Sfx.configure(true); toast('存档已清空'); goTitle(); }
    else if (n === 8) { if (e.shiftKey) debugMode(); else debugBoss(); }
    else if (n === 9) debugWeapon(e.shiftKey);
    return true;
  },
  // only as many choices as there are candlesticks before this chapter (at least one), so 第二章 meets the matching boss form
  cyclePreset() {
    const R = ensureRun();
    this.preset = (this.preset + 1) % this.PRESETS.length;
    const from = flameNow();
    R.choices = this.PRESETS[this.preset].slice(0, clamp((R.chapter || 1) - 1, 1, 3)); deriveFromChoices(R);
    G.flameShift = { from, to: flameColor(R), t: 0, dur: 30 };
    if (G.player) buildAllies();
    toast(`choices：${this.PRESET_NAMES[this.preset]} [${R.choices.join(', ')}]`); this.render(true);
  }
};
function ensureRun() {
  if (!G.run || G.run.ended) { G.run = newRunState(); G.run.mode = Meta.data.mode || 'easy'; deriveFromChoices(G.run); }
  return G.run;
}
function debugChapter(n) {
  if (n > LAST_CHAPTER_BUILT && !CHUNK_TABLE[n]) { toast(`第 ${n} 章「${chapterInfo(n).name}」会在之后的阶段加入`); return; }
  ensureRun(); Dialog.cancel(); G.unlit = false; G.lightGrow = 1;
  enterChapter(n);
}
function debugBoss() {
  const R = ensureRun(); Dialog.cancel(); G.unlit = false; G.lightGrow = 1;
  R.chapter = clamp(R.chapter || 1, 1, LAST_CHAPTER_BUILT); R.floor = FLOORS + 1; R.kind = 'boss';
  startFloor();
}
function debugMode() {
  const R = G.run;
  if (!R || R.ended) { toast('先开始一局，再换难度'); return; }
  R.mode = R.mode === 'hard' ? 'easy' : 'hard'; // (what is on the floor already keeps its numbers: the next floor has the new ones)
  toast(`难度：${modeOf(R).name}`); Debug.render(true);
}
function debugWeapon(temper) {
  const R = ensureRun();
  if (temper) R.wlv = wlvOf(R) % 3 + 1; else R.weapon = WEAPON_IDS[(WEAPON_IDS.indexOf(R.weapon) + 1) % WEAPON_IDS.length];
  if (G.player) G.player.atk = null; hudKey = ''; toast(`${WEAPONS[R.weapon].name} · 火候 ${R.wlv}`);
}
function debugGiveWood() {
  const R = ensureRun();
  if (!R.relics.includes('charred_wood')) takePerk(R, PERK_BY_ID.charred_wood);
  toast(`获得遗物：${PERK_BY_ID.charred_wood.name}`); Debug.render(true);
}
