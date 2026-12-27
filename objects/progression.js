// Each recipe consumes capped ingredients. Their modifiers remain in the resulting build.
const characterEffects = {
  fleet: { name: '날랜 발', description: '이동속도 +13', mods: { speed: 13 } },
  vigor: { name: '강인함', description: '최대 체력 +15', mods: { hp: 15 } },
  armor: { name: '경량 장갑', description: '받는 피해 감소 +6%p', mods: { armor: .06 } },
  study: { name: '현장 학습', description: '두 종류의 경험치 획득 +15%p', mods: { xp: .15 } },
  pulse: { name: '충격파', description: '4초마다 주변에 피해 +9', mods: { auraDamage: 9 } },
  magnet: { name: '회수 갈고리', description: '드롭을 끌어오는 범위 +16', mods: { pickup: 16 } },
  recovery: { name: '야전 회복', description: '5초마다 체력 +2', mods: { regen: 2 } },
  rations: { name: '비상식량', description: '고기 회복량 +5', mods: { meat: 5 } },
  scout: { name: '정찰 방패', tier: 1, needs: ['fleet', 'armor'], description: '이동속도 +10 · 받는 피해 감소 +5%p', mods: { speed: 10, armor: .05 } },
  heart: { name: '고동치는 심장', tier: 1, needs: ['vigor', 'pulse'], description: '최대 체력 +12 · 충격파 피해 +11', mods: { hp: 12, auraDamage: 11 } },
  salvage: { name: '폐허의 감각', tier: 1, needs: ['study', 'magnet'], description: '경험치 +10%p · 회수 범위 +14', mods: { xp: .10, pickup: 14 } },
  medic: { name: '구급 행낭', tier: 1, needs: ['recovery', 'rations'], description: '5초마다 체력 +3 · 고기 회복량 +5', mods: { regen: 3, meat: 5 } },
  warden: { name: '밤의 파수꾼', tier: 2, needs: ['scout', 'heart', 'recovery'], description: '받는 피해 감소 +7%p · 충격파 피해 +15 · 범위 +24', mods: { armor: .07, auraDamage: 15, auraRadius: 24 } },
  guide: { name: '귀환의 길잡이', tier: 2, needs: ['scout', 'salvage', 'rations'], description: '이동속도 +15 · 회수 범위 +22 · 고기 회복량 +8', mods: { speed: 15, pickup: 22, meat: 8 } },
  lantern: { name: '새벽의 등불', tier: 3, needs: ['warden', 'salvage'], description: '충격파 피해 +22 · 범위 +30 · 5초마다 체력 +4', mods: { auraDamage: 22, auraRadius: 30, regen: 4 } },
  lifeline: { name: '생존자의 맹세', tier: 3, needs: ['guide', 'heart'], description: '최대 체력 +25 · 충격파 피해 +18 · 경험치 +15%p', mods: { hp: 25, auraDamage: 18, xp: .15 } },
  atlas: { name: '도시의 수호자', tier: 3, needs: ['scout', 'heart', 'salvage', 'medic'], description: '최대 체력 +20 · 충격파 피해 +20 · 범위 +22', mods: { hp: 20, auraDamage: 20, auraRadius: 22 } },
};

const weaponEffects = {
  power: { name: '강타', description: '공격 피해 +8', mods: { damage: 8 } },
  reach: { name: '긴 사거리', description: '공격 범위 +12%', mods: { range: .12 } },
  tempo: { name: '속사', description: '초당 공격 횟수 +12%', mods: { rate: .12 } },
  chain: { name: '연쇄 번개', description: '인접한 적에게 튀는 번개 피해 +8 · 처음 해금 시 2회 연쇄', mods: { chain: 8 } },
  fire: { name: '불씨', description: '적에게 3초간 초당 화상 피해 +5', mods: { burn: 5 } },
  frost: { name: '서리', description: '적의 이동속도 감소 +15%p · 감속 지속 +1초', mods: { slow: .15, slowTime: 1 } },
  siphon: { name: '흡수', description: '처치마다 체력 +1', mods: { drain: 1 } },
  impact: { name: '파편', description: '맞은 적 주변에 피해 +5', mods: { splash: 5 } },
  storm: { name: '뇌전', tier: 1, needs: ['chain', 'tempo'], description: '번개 피해 +9 · 연쇄 +1', mods: { chain: 9, jumps: 1 } },
  forge: { name: '용광로', tier: 1, needs: ['fire', 'power'], description: '공격 피해 +7 · 초당 화상 피해 +6', mods: { damage: 7, burn: 6 } },
  glacier: { name: '빙하', tier: 1, needs: ['frost', 'reach'], description: '공격 범위 +10% · 이동속도 감소 +10%p · 감속 지속 +1초', mods: { range: .10, slow: .10, slowTime: 1 } },
  raider: { name: '포식자의 파편', tier: 1, needs: ['siphon', 'impact'], description: '처치마다 체력 +1 · 파편 피해 +8', mods: { drain: 1, splash: 8 } },
  tempest: { name: '극야 폭풍', tier: 2, needs: ['storm', 'glacier', 'power'], description: '번개 피해 +13 · 연쇄 +1 · 감속 지속 +1초', mods: { chain: 13, jumps: 1, slowTime: 1 } },
  furnace: { name: '분화구', tier: 2, needs: ['forge', 'raider', 'reach'], description: '초당 화상 피해 +10 · 파편 피해 +13', mods: { burn: 10, splash: 13 } },
  ionSun: { name: '백야의 낙뢰', tier: 3, needs: ['tempest', 'raider'], description: '번개 피해 +18 · 연쇄 +2 · 파편 피해 +14', mods: { chain: 18, jumps: 2, splash: 14 } },
  wildfire: { name: '재의 폭풍', tier: 3, needs: ['furnace', 'storm'], description: '초당 화상 피해 +15 · 번개 피해 +15 · 파편 피해 +9', mods: { burn: 15, chain: 15, splash: 9 } },
  calamity: { name: '사계 종말', tier: 3, needs: ['storm', 'forge', 'glacier', 'raider'], description: '번개 피해 +15 · 초당 화상 피해 +12 · 파편 피해 +10', mods: { chain: 15, burn: 12, splash: 10 } },
};

const effectCap = 2;
const effectCatalogs = { character: characterEffects, weapon: weaponEffects };
const overflowChoices = [
  { id: 'treatment', name: '응급 처치', description: '즉시 체력 28 회복' },
  { id: 'resupply', name: '비상 자금', description: '즉시 8 코인 획득' },
  { id: 'blast', name: '섬광 충격파', description: '즉시 주변 적에게 피해 50' },
];

function createProgress(xp = 0) {
  return { level: 1, xp, effects: {}, spent: [] };
}

function armoryProgress(campaign, id = campaign.weapon) {
  return campaign.armory[id] ?? createProgress();
}

function nextLevelXp(kind, level) {
  return kind === 'character' ? Math.min(186, 18 + 8 * (level - 1)) : Math.min(120, 12 + 5 * (level - 1));
}

function effectModifiers(progress, kind) {
  const mods = {};
  for (const [id, rank] of Object.entries(progress.effects)) {
    for (const [key, amount] of Object.entries(effectCatalogs[kind][id].mods)) {
      mods[key] = (mods[key] ?? 0) + amount * rank;
    }
  }
  return mods;
}

function pickAtRandom(cards) {
  return cards.splice(Math.floor(Math.random() * cards.length), 1)[0];
}

function levelChoices(progress, kind) {
  const catalog = effectCatalogs[kind];
  const evolutions = [];
  const eligible = [];

  for (const [id, effect] of Object.entries(catalog)) {
    const rank = progress.effects[id] ?? 0;
    if (rank >= effectCap || progress.spent.includes(id)) continue;
    const choice = { id, ...effect, rank: rank + 1 };
    if (rank || !effect.needs) eligible.push(choice);
    else if (effect.needs.every(key => progress.effects[key] === effectCap && !progress.spent.includes(key))) {
      evolutions.push(choice);
    }
  }

  const choices = [];
  if (evolutions.length) choices.push(pickAtRandom(evolutions));
  const upgrades = eligible.filter(card => card.rank > 1);
  if (upgrades.length) {
    const card = pickAtRandom(upgrades);
    choices.push(card);
    eligible.splice(eligible.indexOf(card), 1);
  }
  const remaining = [...evolutions, ...eligible];
  while (choices.length < 3 && remaining.length) choices.push(pickAtRandom(remaining));
  return choices.concat(overflowChoices.slice(0, 3 - choices.length));
}

function pendingLevel(campaign) {
  for (const [kind, progress] of [['character', campaign.character], ['weapon', armoryProgress(campaign)]]) {
    if (progress.xp >= nextLevelXp(kind, progress.level)) return { kind, progress };
  }
  return null;
}

function chooseLevelEffect(progress, kind, choice) {
  progress.xp -= nextLevelXp(kind, progress.level);
  progress.level += 1;
  const effect = effectCatalogs[kind][choice.id];
  if (!effect) return;
  if (!(choice.id in progress.effects) && effect.needs) progress.spent.push(...effect.needs);
  progress.effects[choice.id] = choice.rank;
}
