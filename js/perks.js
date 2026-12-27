'use strict';
// ---- blessings, relics, routes between floors ----
// 烛火 = common, 灯魂 = rare, 星火 = legendary; 合璧 = two ways of burning joined (it only turns up once the wick holds two cards of each)
const RARITY = { 1: { name: '烛火', cls: 'r1' }, 2: { name: '灯魂', cls: 'r2' }, 3: { name: '星火', cls: 'r3' }, 4: { name: '合璧', cls: 'r4' } };

function defaultStats() {
  return { jumps: 1, jumpVel: 6.6, speed: 1.75, fire: 0, fireDmg: 1, fireCd: 26, fireBounce: false, pierce: false,
    chain: 0, dash: false, dashCd: 60, ember: false, magnet: 0, shield: 0, quake: 0, wallJump: false, glide: false,
    coinMult: 1, enemySpeed: 1, leech: 0, revive: 0, thorns: false, luck: 0, spikeImmune: false, invuln: 80,
    pound: false, headbutt: false, boomer: false, burn: false, frost: false, leverage: false, blade: false,
    firefly: 0, orbit: 0, light: 0, honey: false, interest: false, lifeline: false, tiny: false, regen: false,
    dustGlide: false, stompBoss: 2, shieldBlast: false, lampWish: false, rainProof: false, mirrorDash: false,
    stompUp: 0, dashLen: 13, dashes: 1, fall: 1, waxPile: 0, box: 0, lampKeep: false, comboHeal: 0, orbitBig: false, bounty: false, starfall: false,
    reach: 1, might: 1, haste: 1, critMult: 2, fury: 0, // the weapon (weapons.js): how far, how hard, how fast, what a telling blow is worth, how often a blow tells by itself
    // what the cards add to a blow, a dash, a landing, a wound (gifts.js)
    heat: 0, streakWait: 0, seal: false, bloom: false, firework: false, lowFire: 0, fullBlade: false, exec: 0, hammer: false, heavyUp: 0, landWave: 0,
    ram: false, dashPush: false, gustEnd: false, decoy: false, draw: false, echo: false, whirl: false, airMight: 0, hover: false,
    rage: false, aura: 0, rich: false, spill: false, arsenal: false, scald: false, pillar: false, focus: false, lit: 0,
    meteor: false, comet: false, skyfall: false, dashGuard: false, skyGlow: false, goldBody: false, coinShot: false, swarm: false,
    fireWhirl: false, town: false, blink: false, swallow: false };
}
const addMax = (R, n, fill) => { R.maxBonus += n; deriveFromChoices(R); if (fill) R.flame_hp = R.flame_max; };

// What a card does has to be seen in the next fight, with any weapon in hand: how is in gifts.js.
const PERKS = [
  // 飞焰 and what burns, freezes, seals
  { id: 'fire', w: 'flame', g: '火', name: '火种', r: 1, max: 1, req: s => !s.fire, desc: '每次出手，都甩出一枚火球（1 点火）。', apply: s => { s.fire = 1; } },
  { id: 'multi', w: 'flame', g: '散', name: '分火球', r: 2, max: 2, req: s => s.fire > 0, desc: '火球多射出 1 枚，呈扇形散开。', apply: s => { s.fire++; } },
  { id: 'rapid', w: 'flame', g: '疾', name: '速燃', r: 1, max: 2, desc: '越打越快：每打中一下，出手就再快一点，最多快三成五。停手 2 秒才凉下来。', apply: s => { s.heat += 0.35; } },
  { id: 'bounce', w: 'flame', g: '弹', name: '跳跳火', r: 1, max: 1, req: s => s.fire > 0, desc: '火球落地会弹起，弹到哪里，就在哪里留下一小团火。', apply: s => { s.fireBounce = true; } },
  { id: 'giant', w: 'flame', g: '巨', name: '巨焰', r: 3, max: 1, req: s => s.fire > 0, desc: '火球变大，穿透影继续飞，飞到头时炸开。', apply: s => { s.pierce = true; } },
  { id: 'glass', w: 'flame', g: '璃', name: '玻璃灯罩', r: 2, max: 1, req: (s, R) => R.flame_max > 40, desc: '武器和火球的伤害都变成一倍半，代价是火焰上限 -20。',
    apply: (s, R) => { s.might *= 1.5; addMax(R, -20); } },
  { id: 'chain', w: 'flame', g: '雷', name: '连锁电弧', r: 3, max: 2, desc: '每打中一下，就有一道电弧跳向附近 2 只影。', apply: s => { s.chain += 2; } },
  { id: 'boomer', w: 'flame', g: '回', name: '回旋火', r: 2, max: 1, req: s => s.fire > 0, desc: '火球飞出一段后折返，往返都能命中。', apply: s => { s.boomer = true; } },
  { id: 'burn', w: 'flame', g: '灼', name: '灼芯', r: 2, max: 1, desc: '打中的影会着火。着火的影倒下时炸开，把火传给旁边的影。', apply: s => { s.burn = true; } },
  { id: 'frost', w: 'flame', g: '寒', name: '冷焰', r: 1, max: 1, desc: '打中三下，影就冻成冰；再来一下，碎冰四处飞溅，打到谁就冻谁。', apply: s => { s.frost = true; } },
  { id: 'crit', w: 'flame', g: '爆', name: '灯花爆', r: 1, max: 2, desc: '出手多 18% 的机会正中要害。打中要害时爆开一朵灯花，烧到旁边的影。', apply: s => { s.fury += 0.18; s.bloom = true; } },
  { id: 'seal', w: 'flame shell', g: '漆', name: '火漆', r: 2, max: 1, desc: '每打中一下，就给影盖上一枚火漆。盖满四枚，一起炸开。', apply: s => { s.seal = true; } },
  { id: 'lowfire', w: 'flame', g: '返', name: '回光', r: 2, max: 1, desc: '火越少，打得越狠：不到六成开始变强，快熄灭时伤害翻一倍。', apply: s => { s.lowFire = 1; } },
  { id: 'fullblade', w: 'flame shell', g: '满', name: '满焰', r: 2, max: 1, desc: '火有八成以上时，每次出手都飞出一道月牙形的火刃，一路穿过去。', apply: s => { s.fullBlade = true; } },
  { id: 'firework', w: 'flame', g: '花', name: '烟花', r: 3, max: 1, desc: '打倒的影变成一支烟花，在头顶炸开，六点火星各追一只影。', apply: s => { s.firework = true; } },
  // 疾影, 乘风 and moving about
  { id: 'dash', w: 'dash', g: '影', name: '疾影冲刺', r: 2, max: 1, desc: '按 L 或 Shift 向前冲刺，冲刺途中无敌。', apply: s => { s.dash = true; } },
  { id: 'ember', w: 'dash', g: '烬', name: '余烬足迹', r: 2, max: 1, req: s => s.dash, desc: '冲刺路径上留下火焰，持续灼烧踩上来的影。', apply: s => { s.ember = true; } },
  { id: 'gust', w: 'dash', g: '迅', name: '风行', r: 1, max: 1, req: s => s.dash, desc: '冲刺冷却减半。冲刺停下的地方卷起一阵风，把身边的影掀上天。', apply: s => { s.dashCd = Math.round(s.dashCd / 2); s.gustEnd = true; } },
  { id: 'leverage', w: 'dash stomp', g: '借', name: '借力', r: 1, max: 1, req: s => s.dash, desc: '踩到影，或者打倒一只影，冲刺立刻又能用。', apply: s => { s.leverage = true; } },
  { id: 'blade', w: 'dash', g: '刃', name: '影刃', r: 2, max: 1, req: s => s.dash, desc: '冲刺穿过影，过一瞬，刀光才落下来：伤害 2.2，还把它砍飞。', apply: s => { s.blade = true; } },
  { id: 'draw', w: 'dash', g: '先', name: '先手', r: 2, max: 1, req: s => s.dash, desc: '冲刺之后的第一下一定打中要害，人也跟着扑上去。', apply: s => { s.draw = true; } },
  { id: 'decoy', w: 'dash shell', g: '替', name: '蜡替身', r: 2, max: 1, req: s => s.dash, desc: '冲刺时，原地留下一个蜡做的你。影都去扑它，然后它炸开。', apply: s => { s.decoy = true; } },
  { id: 'echo', w: 'dash', g: '重', name: '重影', r: 3, max: 1, desc: '每次出手，身后的影像都把这一下再打一遍（一半伤害）。', apply: s => { s.echo = true; } },
  { id: 'djump', w: 'air', g: '跃', name: '二段跳', r: 2, max: 2, desc: '空中可以再跳一次。再拿一次就是三段跳。', apply: s => { s.jumps++; } },
  { id: 'spring', w: 'air stomp', g: '簧', name: '弹簧靴', r: 1, max: 2, desc: '跳得更高。从高处落地，会把周围的影震到空中。', apply: s => { s.jumpVel += 0.5; s.landWave++; } },
  { id: 'swift', w: 'dash', g: '轻', name: '轻羽', r: 1, max: 2, desc: '跑得更快。跑上一小段之后的第一下，会把影撞飞出去。', apply: s => { s.speed += 0.3; s.ram = true; } },
  { id: 'wall', w: 'air', g: '壁', name: '蹬墙跳', r: 2, max: 1, desc: '贴墙时可以再次起跳，还能沿墙缓缓滑下。', apply: s => { s.wallJump = true; } },
  { id: 'glide', w: 'air', g: '羽', name: '滑翔斗篷', r: 1, max: 1, desc: '下落时按住跳跃键缓慢滑翔。', apply: s => { s.glide = true; } },
  { id: 'whirl', w: 'air', g: '旋', name: '旋风', r: 2, max: 1, desc: '每打中 4 下，卷起一阵旋风。它一路往前走，把影卷上天。', apply: s => { s.whirl = true; } },
  { id: 'longwind', w: 'air', g: '长', name: '长风', r: 1, max: 2, desc: '武器挥得更远、更大：范围多三成。', apply: s => { s.reach *= 1.3; } },
  { id: 'pound', w: 'stomp', g: '坠', name: '坠星踏', r: 2, max: 1, desc: '空中按 ↓ 急速下坠，落地砸裂地面，把周围的影震飞，还能从上方砸开封蜡匣。', apply: s => { s.pound = true; } },
  { id: 'headbutt', w: 'stomp', g: '铁', name: '铁头', r: 1, max: 1, desc: '砖块一撞就碎，武器也敲得碎。碎砖飞出去砸影，每块还给 1 烛泪。', apply: s => { s.headbutt = true; } },
  { id: 'tiny', w: 'dash', g: '缩', name: '缩芯', r: 1, max: 1, desc: '身体变小一圈，更难被打中，出手也更快。', apply: s => { s.tiny = true; s.haste *= 1.15; } },
  // 蜡壳, 烛泪
  { id: 'magnet', w: 'tears', g: '吸', name: '烛泪磁石', r: 1, max: 2, desc: '远处的烛泪自己飞过来，路上碰到影，就把它烫伤。', apply: s => { s.magnet += 90; s.scald = true; } },
  { id: 'shield', w: 'shell', g: '盾', name: '烛芯护罩', r: 2, max: 2, desc: '每层开始时获得 1 层护盾，抵挡一次伤害。', apply: (s, R) => { s.shield++; R.shield = s.shield; } },
  { id: 'regen', w: 'shell', g: '复', name: '蜡壳再生', r: 3, max: 1, desc: '没有护盾时，每 20 秒自动长出 1 层护盾。', apply: s => { s.regen = true; } },
  { id: 'heart', w: 'shell', g: '心', name: '蜡心', r: 1, max: 4, desc: '火焰上限 +20，并把火点满。', apply: (s, R) => addMax(R, 20, true) },
  { id: 'honey', w: 'shell', g: '蜜', name: '蜜蜡', r: 1, max: 1, desc: '火种回复更多，也更容易掉。捡起火种时火光炸开，烧到身边的影。', apply: s => { s.honey = true; } },
  { id: 'quake', w: 'stomp', g: '震', name: '震地踩踏', r: 2, max: 2, desc: '踩到影时，震波把周围的影掀到空中。', apply: s => { s.quake += 52; } },
  { id: 'thorns', w: 'shell', g: '棘', name: '荆棘蜡衣', r: 2, max: 1, desc: '被打中时（护盾挡下也算），蜡刺向四周炸开：伤害 3，把影弹开。', apply: s => { s.thorns = true; } },
  { id: 'rage', w: 'shell', g: '怒', name: '怒芯', r: 2, max: 1, desc: '被打中之后 4 秒，浑身冒火：出手更快，伤害变成一点六倍。', apply: s => { s.rage = true; } },
  { id: 'leech', w: 'glow', g: '噬', name: '噬光', r: 2, max: 2, desc: '每打倒 8 只影，回复 15 点火。第二次拿取变为每 5 只。', apply: s => { s.leech = s.leech ? 5 : 8; } },
  { id: 'greed', w: 'tears', g: '贪', name: '贪婪契约', r: 2, max: 2, desc: '烛泪收益翻倍，但影的速度 +25%。', apply: s => { s.coinMult *= 2; s.enemySpeed += 0.25; } },
  { id: 'interest', w: 'tears', g: '存', name: '蜡封存罐', r: 1, max: 1, desc: '每通过一层，获得当前烛泪 15% 的利息（最多 30）。', apply: s => { s.interest = true; } },
  { id: 'spill', w: 'tears', g: '溅', name: '溅金', r: 1, max: 1, desc: '打中要害，或者用重击，就从影身上溅出烛泪来。', apply: s => { s.spill = true; } },
  { id: 'rich', w: 'tears', g: '千', name: '千金', r: 2, max: 1, desc: '身上每有 10 滴烛泪，伤害就多 5%，最多多六成。', apply: s => { s.rich = true; } },
  { id: 'arsenal', w: 'tears', g: '百', name: '百宝匣', r: 3, max: 1, desc: '每打中 6 下，另一件武器从匣子里跳出来，替你出一招。', apply: s => { s.arsenal = true; } },
  { id: 'phoenix', w: 'shell', g: '凤', name: '不灭之焰', r: 3, max: 1, desc: '火焰归零时，满屏大火，你以 40 点火复燃。用后消失。', apply: s => { s.revive = 1; } },
  { id: 'lifeline', w: 'shell tears', g: '续', name: '以火续命', r: 2, max: 1, desc: '火焰归零时，若有 40 烛泪，就花掉它们留下 15 点火。可以反复触发。', apply: s => { s.lifeline = true; } },
  { id: 'luck', w: 'tears', g: '运', name: '幸运灯花', r: 1, max: 2, desc: '之后更容易抽到灯魂和星火的祝福。', apply: s => { s.luck++; } },
  { id: 'boots', w: 'stomp', g: '鞘', name: '铁底鞋', r: 1, max: 1, desc: '碎蜡刺伤不到你。头上长刺的影，也照样能踩。', apply: s => { s.spikeImmune = true; } },
  // 萤火
  { id: 'eyes', w: 'glow', g: '眸', name: '明眸', r: 1, max: 2, desc: '光照得更远。站在你光里的影，受到的伤害多两成。', apply: s => { s.light += 40; s.lit += 0.2; } },
  { id: 'firefly', w: 'glow', g: '萤', name: '萤火伴生', r: 3, max: 2, desc: '一只被你净化过的萤火跟着你，自己会射追踪火花。你每次出手，它也跟着射一枚。', apply: s => { s.firefly++; } },
  { id: 'orbit', w: 'glow', g: '轮', name: '护身火轮', r: 2, max: 2, desc: '火球绕着你转，烫伤碰到的影，也挡下飞来的子弹。', apply: s => { s.orbit++; } },
  { id: 'focus', w: 'glow', g: '聚', name: '聚光', r: 2, max: 1, desc: '长按蓄力快一倍，放出来的那一招伤害多一半。', apply: s => { s.focus = true; } },
  { id: 'pillar', w: 'glow', g: '冲', name: '冲天烛', r: 3, max: 1, desc: '每打中 8 下，一根巨大的蜡烛从影的脚下冲出来，把它顶上天。', apply: s => { s.pillar = true; } },
  // 星火: always enough of them for a boss reward
  { id: 'sunheart', w: 'shell', g: '日', name: '烛心如日', r: 3, max: 1, desc: '火焰上限 +40 并点满。身边一圈烈日，影一靠近就烧起来。', apply: (s, R) => { addMax(R, 40, true); s.light += 40; s.aura = 46; } },
  { id: 'twinflame', w: 'flame', g: '双', name: '双生火', r: 3, max: 1, desc: '每次出手多甩出 2 枚火球，不用先学会；火球伤害 +1。', apply: s => { s.fire += 2; s.fireDmg += 1; } },
  { id: 'starstep', w: 'air', g: '踏', name: '踏星', r: 3, max: 1, desc: '多一段空中跳跃，跳得更高，还能滑翔。', apply: s => { s.jumps++; s.jumpVel += 0.4; s.glide = true; } },
  { id: 'lampwish', w: 'glow', g: '愿', name: '千灯之愿', r: 3, max: 1, desc: '每到访一座路灯，回复 15 点火，并多长出 1 层护盾。', apply: s => { s.lampWish = true; } },
  { id: 'goldwax', w: 'tears', g: '金', name: '金蜡契约', r: 3, max: 1, desc: '烛泪收益翻倍，每层结束还能拿到利息，没有任何代价。', apply: s => { s.coinMult *= 2; s.interest = true; } },
  // the rest of the seven ways (芯法, ways.js)
  { id: 'heavy', w: 'stomp', g: '沉', name: '重芯', r: 2, max: 1, desc: '重击和长按的那一招，伤害多三成半。踩影弹得更高，踩 Boss 的伤害 +1。', apply: s => { s.stompBoss++; s.stompUp += 0.6; s.heavyUp = 0.35; } },
  { id: 'hammer', w: 'stomp', g: '锤', name: '落锤', r: 2, max: 1, desc: '一套连招的最后一下砸裂地面，把附近的影震上天。', apply: s => { s.hammer = true; } },
  { id: 'exec', w: 'stomp', g: '断', name: '断芯', r: 2, max: 1, desc: '影只剩三成半的血时，一下就断。用烛剪时，五成就断。', apply: s => { s.exec = 0.35; } },
  { id: 'combo', w: 'stomp', g: '连', name: '连珠', r: 1, max: 2, desc: '连击断得更慢。每连中 10 下，回 5 点火。', apply: s => { s.streakWait += 60; s.comboHeal += 5; } },
  { id: 'starfall', w: 'stomp', g: '星', name: '坠星', r: 3, max: 1, desc: '每打灭一只影，就有一颗星砸向最近的另一只影，落地炸开。星打灭了影，还会再掉一颗。', apply: s => { s.starfall = true; } },
  { id: 'longdash', w: 'dash', g: '远', name: '长影', r: 1, max: 1, req: s => s.dash, desc: '冲得更远，还把路上的影一起撞飞。', apply: s => { s.dashLen = 18; s.dashPush = true; } },
  { id: 'twindash', w: 'dash', g: '叠', name: '双影', r: 3, max: 1, desc: '还不会冲刺就立刻学会；冲刺可以连用两次。', apply: s => { s.dash = true; s.dashes = 2; } },
  { id: 'smoke', w: 'air', g: '烟', name: '轻烟', r: 1, max: 1, desc: '在空中出手时，几乎不往下掉。空中打出的伤害多三成。', apply: s => { s.hover = true; s.airMight = 0.3; } },
  { id: 'feather', w: 'air', g: '焱', name: '火羽', r: 2, max: 1, req: s => s.glide, desc: '滑翔时洒下一片火雨，烧到下面的影。', apply: s => { s.dustGlide = true; } },
  { id: 'waxpile', w: 'shell', g: '积', name: '积蜡', r: 1, max: 1, desc: '每净化 6 只影，长出 1 层护盾，最多攒到 3 层。', apply: s => { s.waxPile = 6; } },
  { id: 'thickbox', w: 'tears', g: '匣', name: '厚匣', r: 1, max: 2, desc: '封蜡匣多掉 3 滴烛泪，也更容易掉火种；打开时炸开一圈，把影震飞。', apply: s => { s.box += 3; } },
  { id: 'bounty', w: 'tears', g: '赏', name: '悬赏', r: 2, max: 1, desc: '浓影和更深的影，掉的烛泪翻倍，还一定掉一颗火种。', apply: s => { s.bounty = true; } },
  { id: 'lampkeep', w: 'glow', g: '守', name: '守灯', r: 1, max: 1, desc: '走到一盏路灯下，强光定住满屏的影。亮着的灯回火快三倍。', apply: s => { s.lampKeep = true; } },
  { id: 'bigorbit', w: 'glow', g: '环', name: '大火轮', r: 2, max: 1, req: s => s.orbit > 0, desc: '火轮转得更大更快，伤害 +1。', apply: s => { s.orbitBig = true; } },
  // 合璧: never rolled like the others; each needs two cards of both its ways (duosReady)
  { id: 'meteor', w: 'flame stomp', g: '陨', name: '踏火流星', r: 4, max: 1, duo: true, desc: '每踩到一只影，向左右各射出一枚火球，不耗火。', apply: s => { s.meteor = true; } },
  { id: 'comet', w: 'flame dash', g: '彗', name: '彗尾', r: 4, max: 1, duo: true, desc: '冲刺时，身后甩出一扇 5 枚火球，不耗火。', apply: s => { s.comet = true; } },
  { id: 'coinshot', w: 'flame tears', g: '掷', name: '掷金', r: 4, max: 1, duo: true, desc: '每次出手都掷出一枚烧红的金烛泪（花 1 滴），在影之间弹来弹去。没打中，还能捡回来。', apply: s => { s.coinShot = true; } },
  { id: 'firedrake', w: 'flame air', g: '龙', name: '火龙卷', r: 4, max: 1, duo: true, desc: '每打中 4 下，卷起一条火龙卷：又高又久，自己去追影，卷进去的都烧着。', apply: s => { s.whirl = true; s.fireWhirl = true; } },
  { id: 'town', w: 'flame glow', g: '城', name: '满城灯火', r: 4, max: 1, duo: true, desc: '每打倒一只影，那里就立起一盏小灯，替你射火花。最多同时亮 4 盏。', apply: s => { s.town = true; } },
  { id: 'skyfall', w: 'stomp air', g: '落', name: '天降', r: 4, max: 1, duo: true, desc: '从越高的地方踩下去，震波越大，伤害越高；踩 Boss 也一样。', apply: s => { s.skyfall = true; } },
  { id: 'swarm', w: 'stomp glow', g: '阵', name: '萤阵', r: 4, max: 1, duo: true, desc: '连踩之后落地，连踩了几下，就放出几枚追踪萤火。', apply: s => { s.swarm = true; } },
  { id: 'blink', w: 'dash stomp', g: '瞬', name: '瞬踏', r: 4, max: 1, duo: true, desc: '冲刺会自己找上附近那只影的头顶，一脚踩下去；踩中了，冲刺立刻又能用。', apply: s => { s.blink = true; s.dash = true; } },
  { id: 'swallow', w: 'dash air', g: '燕', name: '燕回', r: 4, max: 1, duo: true, desc: '空中冲刺补上一次跳跃，空中跳跃补上一次冲刺，落地前最多来回三次；每冲一次，前后各甩出一道风刃。', apply: s => { s.swallow = true; s.dash = true; } },
  { id: 'bodycandle', w: 'dash shell', g: '身', name: '以身为烛', r: 4, max: 1, duo: true, desc: '冲刺撞碎飞来的东西；每撞碎 3 个，长出 1 层护盾，最多攒到 3 层。', apply: s => { s.dashGuard = true; } },
  { id: 'skyglow', w: 'air glow', g: '云', name: '萤云', r: 4, max: 1, duo: true, desc: '人在空中时，萤火聚过来，不停向附近的影射出火花。', apply: s => { s.skyGlow = true; } },
  { id: 'goldbody', w: 'shell tears', g: '镀', name: '金身', r: 4, max: 1, duo: true, desc: '被打中时，用 15 滴烛泪代替扣火；其中 9 滴散在地上，还能捡回来。烛泪不够时照旧。', apply: s => { s.goldBody = true; } },
  // story relics: found in the world, never rolled. Names and descriptions come from story.json.
  { id: 'kite', w: 'air', g: '筝', name: '', r: 3, max: 1, relic: true, desc: '', apply: s => { s.glide = true; } },
  { id: 'charred_wood', g: '焦', name: '', r: 3, max: 1, relic: true, desc: '', apply: (s, R) => { R.has_charred_wood = true; R.wood_cold = R.choices.includes('devour'); } },
  { id: 'dew', g: '露', name: '', r: 3, max: 1, relic: true, desc: '', apply: s => { s.rainProof = true; } },
  { id: 'mirror_shard', w: 'dash', g: '镜', name: '', r: 3, max: 1, relic: true, desc: '', apply: s => { s.mirrorDash = true; s.dash = true; } }
];
for (const p of PERKS) p.w = (p.w || '').split(' ').filter(Boolean); // the ways it counts for (none: 焦木, 冷露瓶)
const PERK_BY_ID = Object.fromEntries(PERKS.map(p => [p.id, p]));
// the altar's gift: three cards from three different ways, so the first choice is how to play
const STARTERS = ['fire', 'burn', 'frost', 'crit', 'rapid', 'dash', 'swift', 'djump', 'glide', 'whirl', 'longwind', 'magnet', 'thickbox', 'spill', 'shield', 'thorns', 'rage', 'quake', 'pound', 'hammer', 'orbit', 'firefly', 'focus'];
function initRelics() {
  for (const p of PERKS) if (p.relic && STORY.relics[p.id]) { p.name = STORY.relics[p.id].name; p.desc = STORY.relics[p.id].desc; }
}

// Rarity weights. The lamp shop level (灯铺) and 幸运灯花 both push odds toward 灯魂 / 星火; 分火 counts as one more shop level.
// Every blessing screen without a 星火 makes the next one likelier (R.pity), and after PITY.sure of them one is certain.
const PITY = { step: 9, sure: 3 };
function rarityWeights(R) {
  const lv = (R.shopLv || 0) + (R.rarityBonus || 0) + modeOf(R).odds, luck = R.stats.luck;
  return { 1: Math.max(14, 50 - lv * 8 - luck * 6), 2: 35 + lv * 6 + luck * 6, 3: 15 + lv * 7 + luck * 6 + (R.pity || 0) * PITY.step };
}
// what the screen shows, in percent. minR: a screen that promised 灯魂 or better leaves the rarities below out
function rarityOdds(R, minR = 1) {
  const w = rarityWeights(R), on = [1, 2, 3].map(r => (r >= minR ? w[r] : 0)), t = on.reduce((a, b) => a + b);
  return on.map(v => Math.round(v / t * 100));
}
const SHOP_UPGRADE = [30, 55, 85, 120]; // cost to go from Lv n to n+1 (max Lv 4), before the fire's price change
const upgradeCost = R => priceOfTears(R, SHOP_UPGRADE[R.shopLv]);

function weighted(list, weight) {
  let x = Math.random() * list.reduce((a, o) => a + weight(o), 0);
  for (const o of list) { x -= weight(o); if (x <= 0) return o; }
  return list[list.length - 1];
}
const canTake = (p, R) => (R.perks[p.id] || 0) < p.max && (!p.req || p.req(R.stats, R)) && !p.relic;
// n cards. For each the rarity is rolled first, over everything there is, so the odds on the screen are the odds there are; then
// a card of that rarity, rather one of a way the wick already walks. onlyIds: from these alone. minR: this rarity or better.
// opts.way: the road promised this way: the first two cards are of it if it has one of the rarity they rolled, and one of the
// three is in any case; opts.skip: not these; opts.sure: the first one is a 星火. A 星火 that was rolled is always dealt, of
// another way if need be. The last card is one of the wick's own ways if that rarity has one, so there is nearly always
// something to go on with.
function rollPerks(R, n, onlyIds, minR = 1, opts = {}) {
  const out = [], w = rarityWeights(R), skip = opts.skip || [], own = Object.keys(WAYS).filter(k => R.ways[k] > 0);
  const near = p => 1 + 0.45 * Math.min(4, Math.max(0, ...p.w.map(k => R.ways[k] || 0)));
  let owed = !!opts.way; // the road's promise, not kept yet
  for (let i = 0; i < n; i++) {
    const pool = PERKS.filter(p => !p.duo && canTake(p, R) && !out.includes(p) && !skip.includes(p.id) && (!onlyIds || onlyIds.includes(p.id)));
    if (!pool.length) break;
    let from = pool.filter(p => p.r >= (opts.sure && i === 0 ? 3 : minR));
    if (!from.length) { const top = Math.max(...pool.map(p => p.r)); from = pool.filter(p => p.r === top); } // that rarity ran dry: the best there is
    const r = weighted([1, 2, 3].filter(t => from.some(p => p.r === t)), t => w[t]);
    let cards = from.filter(p => p.r === r);
    const want = opts.way && (i < 2 || owed) ? [opts.way] : i === n - 1 && !onlyIds ? own : [], fits = p => p.w.some(k => want.includes(k));
    if (cards.some(fits)) { cards = cards.filter(fits); owed = false; }
    else if (owed && i > 0 && r < 3 && from.some(fits)) { // still owed: the nearest rarity that has a card of the way, a better one first
      const t = [r + 1, r + 2, r - 1].find(k => from.some(p => p.r === k && fits(p)));
      cards = from.filter(p => p.r === t && fits(p)); owed = false;
    }
    out.push(weighted(cards, near));
  }
  return out;
}
// three gifts from three different ways
function rollStarters() {
  const out = [];
  while (out.length < 3) { const p = pick(STARTERS.map(id => PERK_BY_ID[id])); if (!out.some(q => q.w.some(k => p.w.includes(k)))) out.push(p); }
  return out;
}
// the 合璧 whose two ways the wick walks (two cards each) and which it does not have yet
const duosReady = (R, ways = R.ways) => PERKS.filter(p => p.duo && !R.perks[p.id] && p.w.every(k => ways[k] >= 2));
// a 合璧 is laid in the place of the plainest of the three cards (the last of them, if they are alike)
function layDuo(cards, duo) {
  let at = cards.length < 3 ? cards.length : cards.length - 1;
  if (cards.length >= 3) for (let i = at - 1; i >= 0; i--) if (cards[i].r < cards[at].r) at = i;
  cards[at] = duo; return cards;
}
function takePerk(R, p) {
  R.perks[p.id] = (R.perks[p.id] || 0) + 1; R.order.push(p.id); p.apply(R.stats, R);
  R.ways = countWays(R);
  if (p.relic && !R.relics.includes(p.id)) R.relics.push(p.id);
}

const duoTint = p => (p.duo ? ` style="--a:${WAYS[p.w[0]].color};--b:${WAYS[p.w[1]].color}"` : ''); // a 合璧 wears the colours of both its ways
function perkGlyphsHTML(R) {
  return Object.keys(R.perks).map(id => {
    const p = PERK_BY_ID[id], n = R.perks[id], wood = id === 'charred_wood' ? (R.wood_cold ? ' wood cold' : ' wood') : ''; // 焦木 glows warm, or has gone cold
    return `<span class="g ${RARITY[p.r].cls}${wood}" title="${p.name}：${p.desc}"${duoTint(p)}>${p.g}${n > 1 ? `<sup>${n}</sup>` : ''}</span>`;
  }).join('');
}

// ---- routes between floors ----
const ROUTES = {
  normal: { g: '径', name: '平常小巷', desc: '普通的一层。' },
  elite: { g: '锐', name: '浓影之路', desc: '影更多，一多半是浓影。通过后的祝福至少是灯魂。' },
  treasure: { g: '宝', name: '封蜡库', desc: '没有敌人，满地烛泪和封蜡匣，限时 40 秒。' },
  night: { g: '夜', name: '无月之夜', desc: '光照变小，但烛泪收益翻倍。' },
  tide: { g: '潮', name: '影潮追击', desc: '影潮从身后慢慢涨上来，咬到一口就退。路灯挡得住它，火球打得退它。通过后得 25 烛泪；一次没被咬到，祝福至少是灯魂。' },
  shop: { g: '铺', name: '萤老板的灯铺', desc: '用烛泪买祝福，或者给灯铺添油，让灯魂和星火更常出现。之后走一层普通的路。' }
};
// Three roads. Each one also says which way two of the blessings at its end belong to; one of the three is a way the wick
// already walks. The lamp shop is on one of a chapter's two forks at least.
function rollRoutes(diff, R) {
  const pool = ['normal', 'elite', 'treasure', 'night', 'tide', 'shop'].filter(r => diff >= 3 || (r !== 'tide' && r !== 'elite'));
  const out = [], ways = Object.keys(WAYS), top = ways.filter(k => R.ways[k] > 0 && R.ways[k] < 6).sort((a, b) => R.ways[b] - R.ways[a]).slice(0, 2);
  if (R.floor >= FLOORS && R.shopSeen !== R.chapter) out.push('shop');
  while (out.length < 3) { const r = pick(pool); if (!out.includes(r)) out.push(r); }
  if (out.includes('shop')) R.shopSeen = R.chapter;
  const mine = top.length ? pick(top) : null, rest = ways.filter(k => k !== mine).sort(() => Math.random() - 0.5);
  const lean = [mine || rest.pop(), rest.pop(), rest.pop()].sort(() => Math.random() - 0.5);
  return out.sort(() => Math.random() - 0.5).map((k, i) => ({ k, w: lean[i] }));
}
