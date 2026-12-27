'use strict';
// ---- where weapons come from ----
//   at the altar    three old things to choose from, before the first blessing
//   after a keeper  temper the weapon in his embers (R.wlv + 1), or take another one; the wick keeps what it has learned either way
//   on the way      one stand in every chapter (floor 2, or 3 when there was no room): ↓ takes what hangs on it and leaves the old one
// The screen shows every weapon at work, on a small stage on each card (stage.js).

// ---- the screen ----
let arms = [], armsMode = 'altar';
const lvPips = (n, up) => '<span class="lv">' + [1, 2, 3].map(i => `<i class="${i <= n ? 'on' : up && i === n + 1 ? 'next' : ''}"></i>`).join('') + '</span>';
const armKeys = () => (isTouch() ? ['攻', '长按', '▼ 攻'] : ['J', '长按', '↓ J']);
const movesHTML = (W, lv) => { const k = armKeys(); return `<dl class="moves"><div><dt>${k[0]}</dt><dd>${W.tap}</dd></div><div><dt>${k[1]}</dt><dd>${keyText(W.hold)}</dd></div><div><dt>${k[2]}</dt><dd>${W.down}</dd></div>` +
  `<div class="tell"><dt>要害</dt><dd>${W.crit}，伤害翻倍</dd></div>${W.up.slice(0, lv - 1).map(t => `<div class="up"><dt>火候</dt><dd>${t}</dd></div>`).join('')}</dl>`; };
function dealArms(mode) {
  const R = G.run, others = WEAPON_IDS.filter(id => id !== R.weapon).sort(() => Math.random() - 0.5);
  if (mode === 'altar') { // the very first time: the three that are easiest to understand
    const ids = Meta.data.run_count > 0 || Meta.data.unlocked_endings.length ? WEAPON_IDS.slice().sort(() => Math.random() - 0.5).slice(0, 3) : ['hook', 'lantern', 'flame'];
    return ids.map(id => ({ id, lv: 1 }));
  }
  const lv = wlvOf(R), out = lv < 3 ? [{ id: R.weapon, lv: lv + 1, temper: true }] : [{ id: R.weapon, lv, keep: true }];
  return out.concat(others.slice(0, 2).map(id => ({ id, lv })));
}
function showArms(mode) {
  const R = G.run, S = STORY.weapons[mode]; armsMode = mode; arms = dealArms(mode);
  $('arms-eyebrow').textContent = mode === 'altar' ? chapterInfo(0).name : `${chapterInfo(R.chapter).name} · ${bossInfo(G.level.boss).name}`;
  $('arms-title').textContent = fmt(S.title); $('arms-sub').textContent = fmt(S.line);
  $('arms').innerHTML = arms.map((a, i) => {
    const W = WEAPONS[a.id], tag = a.temper ? '淬火' : a.keep ? '已经淬到头了' : mode === 'altar' ? '武器' : '换一样';
    return `<button class="card arm${a.temper ? ' temper' : ''}" data-i="${i}" style="--c:${W.color}"><canvas class="arm-cv" width="${STAGE.arm.w}" height="${STAGE.arm.h}" aria-hidden="true"></canvas>` +
      `<div class="card-top"><span class="seal">${W.g}</span><div><div class="card-name">${W.name}</div><div class="card-meta">${tag} ${lvPips(a.temper ? a.lv - 1 : a.lv, a.temper)}</div></div></div>` +
      (a.temper ? `<p class="card-note hot">伤害 ×${W_LV[a.lv - 2]} → ×${W_LV[a.lv - 1]}。${W.up[a.lv - 2]}</p>` : '') +
      movesHTML(W, a.temper ? 1 : a.lv) + `<p class="card-note line">${fmt(STORY.weapons.things[a.id])}</p><span class="card-key">按 ${i + 1} 选择</span></button>`;
  }).join('');
  Demo.close(); document.querySelectorAll('#arms .arm-cv').forEach((c, i) => Demo.open(c, arms[i].id, arms[i].lv));
  openedAt = performance.now(); setState('arms');
}
function takeArms(i) {
  if (G.state !== 'arms' || !arms[i]) return;
  const R = G.run, a = arms[i], W = WEAPONS[a.id], was = R.weapon; Demo.close();
  R.weapon = a.id; R.wlv = Math.max(R.wlv, a.lv); hudKey = '';
  Sfx.play('perk'); wSound(a.temper ? 'tell' : 'ward');
  toast(a.temper ? `${W.name} 淬火：${W.up[a.lv - 2]}` : was === a.id ? `留着${W.name}` : `拿起了${W.name}`);
  if (armsMode === 'altar') showPerkChoice('start'); else openCandleChoice();
}

// ---- a stand on the way ----
// L.stand: { x, y (its foot), id, t, told }. Swapping keeps the level: what the wick has learned is in its own hands.
SPR.add('stand', [
  '.oo..........oo.',
  'oMNo........oMNo',
  '.oNMooooooooMNo.',
  '..oNMmmmmmmMNo..',
  '...oooooooooo...',
  '......oNNo......',
  '......oNno......',
  '......oNno......',
  '......oNno......',
  '......oNno......',
  '......oNno......',
  '......oNno......',
  '......oNno......',
  '....oooNnooo....',
  '..ooMNNNNNnnoo..',
  '.oWwxoooooxwwXo.',
  'oWWwwxxxxxxwwxXo'
]);
function placeStand(L) {
  const R = G.run; if (!R || !R.weapon || L.boss || L.summit || L.floor < 2 || R.standCh === L.ch || ['tide', 'treasure'].includes(L.kind)) return;
  const own = s => ['waxsoul', 'kshade', 'warden', 'pouncer', 'heap'].includes(s.type); // these have a place of their own: the stand keeps away from them
  const busy = (tx, ty) => L.spawns.some(s => own(s) && Math.abs(s.tx - tx) < 7 && Math.abs(s.ty - ty) < 7) || [...L.lamps, ...L.statues, ...L.heals, ...L.shrines, ...L.marks].some(o => o && Math.abs((o.x || 0) - tx * T) < 34 && !(L.vertical && Math.abs((o.y || 0) - ty * T) > 64)) || (L.toy && tx * T > L.toy.x0 - 40 && tx * T < L.toy.x1 + 40 && !(L.vertical && Math.abs(L.toy.y - ty * T) > 90)) || (L.candle && Math.abs(L.candle.x - tx * T) < 90 && !(L.vertical && Math.abs(L.candle.y - ty * T) > 64));
  const free = (tx, ty) => { for (let dx = -1; dx <= (L.vertical ? 1 : 2); dx++) { const f = L.get(tx + dx, ty); if (!(SOLID_T[f] === 1 || (L.vertical && f === 6)) || f === 5 || f === 8 || FROZEN[f]) return false; for (let k = 1; k <= 3; k++) if (L.get(tx + dx, ty - k)) return false; } return !busy(tx, ty); };
  const spots = [];
  if (L.vertical) { for (let ty = Math.round(L.h * 0.2); ty < L.h * 0.88; ty++) for (let tx = 3; tx < TOWER_W - 5; tx++) if (free(tx, ty)) spots.push([tx, ty]); }
  else for (let tx = Math.round(L.w * 0.2); tx < L.w * 0.7; tx++) if (free(tx, GY)) spots.push([tx, GY]);
  if (!spots.length) return;
  const [tx, ty] = pick(spots); R.standCh = L.ch;
  L.stand = { x: tx * T + 8, y: ty * T, id: pick(WEAPON_IDS.filter(id => id !== R.weapon)), t: 0, told: 0 };
  L.spawns = L.spawns.filter(s => own(s) || Math.abs(s.tx * T - L.stand.x) > 56 || Math.abs(s.ty * T - ty * T) > 60); // time to read what it is
}
const nearStand = p => { const s = G.level.stand; return s && !G.unlit && Math.abs(p.cx - s.x) < 15 && Math.abs(p.y + p.h - s.y) < 20 ? s : null; };
// ↓ beside a stand: this one hangs there now, and that one is in the wick's hand (Player.update asks before anything else ↓ does)
function useStand(p) {
  const s = nearStand(p); if (!s || !p.onGround || p.atk || !Input.pressed.down) return false;
  const R = G.run, id = s.id; s.id = R.weapon; R.weapon = id; s.t = 0; s.told = 0; p.holdT = 0; p.chain = 0; hudKey = '';
  Sfx.play('mark', s.x); wSound('ward', 0.8); ring(s.x, s.y - 22, 26, WEAPONS[id].color); Particles.burst(s.x, s.y - 22, 14, WEAPONS[id].color, 1.8, 24);
  floatText(p.cx, p.y - 14, WEAPONS[id].name, WEAPONS[id].color); G.armsHint = 0; return true;
}
function updateStand(p) {
  const s = G.level.stand; if (!s) return; s.t++;
  if (nearStand(p) && !s.told) { s.told = 1; const W = WEAPONS[s.id]; whisper(`${isTouch() ? '▼' : '↓'} 换成${W.name}。${W.tap}`, { at: { x: s.x, y: s.y - 44 }, kind: 'hint', life: 260 }); }
  else if (s.told && Math.abs(p.cx - s.x) > 70) s.told = 0;
}
function drawStand(L, camX) {
  const s = L.stand; if (!s || s.x - camX < -40 || s.x - camX > VW + 40) return;
  SPR.draw(ctx, 'stand', s.x - camX, s.y);
}
// what hangs on it shines by itself: drawn after the dark
function drawStandGlow(L, camX) {
  const s = L.stand; if (!s || s.x - camX < -40 || s.x - camX > VW + 40) return;
  const x = s.x - camX, bob = Math.round(Math.sin(G.frame * 0.06)), F = flamePalette(flameNow()), W = WEAPONS[s.id];
  ctx.globalAlpha = 0.16 + 0.06 * Math.sin(G.frame * 0.08); for (const r of [15, 11, 7]) for (let i = -r; i <= r; i++) { const w = Math.round(Math.sqrt(r * r - i * i)); R(x - w, s.y - 25 + bob + i, w * 2, 1, W.color); } ctx.globalAlpha = 1;
  drawArmIcon(s.id, x, s.y - 25 + bob, F, wlvOf(G.run));
  if (G.player && nearStand(G.player)) { const y = s.y - 44 + Math.round(Math.sin(G.frame * 0.18)); for (let i = 0; i < 4; i++) R(x - 3 + i, y + i, 7 - i * 2, 1, '#fff6d8'); R(x, y - 4, 1, 4, '#fff6d8'); }
}
// a weapon by itself, hanging in the air
function drawArmIcon(id, x, y, F, lv) {
  if (id === 'hook') SPR.turn(ctx, 'w-hook', x - 4, y + 4, -0.9, { skin: weaponSkin(lv) });
  else if (id === 'shears') SPR.turn(ctx, 'w-shears', x - 4, y + 4, -0.8, { skin: weaponSkin(lv) });
  else if (id === 'flame') drawFlame(ctx, x, y + 9, 15, 9, 0, F, 1);
  else drawHeld(ctx, id, x, id === 'lens' ? y : y - 6, id === 'lens' ? 0 : Math.PI / 2, { face: 1, lv, F, len: 0 });
}

// ---- words about it: a few hints in the first chapter, one at a time, and the chip on the HUD ----
function tickArmsHint(p) {
  const R = G.run; if (!R.weapon || R.chapter < 1 || (R.armsTold || 0) > 2) return;
  G.armsHint = (G.armsHint || 0) + 1; if (G.armsHint < 200) return;
  const next = R.armsTold || 0, due = next === 0 ? true : next === 1 ? (p.landed || 0) >= 2 : (p.landed || 0) >= 5 || G.armsHint > 900;
  if (!due) return;
  R.armsTold = next + 1; G.armsHint = 0; const t = STORY.tutorial[['strike', 'gather', 'below'][next]];
  whisper(fmt(isTouch() ? t.touch : t.keys), { follow: p, kind: 'hint', life: 260 });
}
const armChip = R => { const W = weaponOf(R); return W ? `<span class="arm-chip" style="--c:${W.color}" title="${W.name}：${W.tap}">${W.name}${lvPips(wlvOf(R))}</span>` : ''; };
const vigorCostHTML = id => { const c = VIGOR.cost[id], k = armKeys(); return `<p class="card-note">气力：${k[0]} ${c.a1} · ${k[1]} ${c.hold} · ${k[2]} ${c.down}</p>`; }; // what 气力 each way of striking takes (vigor.js)
const armPauseHTML = R => { const W = weaponOf(R); return W ? `<div class="arm-now" style="--c:${W.color}"><span class="seal">${W.g}</span><div><b>${W.name}</b> ${lvPips(wlvOf(R))}${movesHTML(W, wlvOf(R))}${vigorCostHTML(R.weapon)}</div></div>` : ''; };
