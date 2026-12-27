const dropLabels = {
  snakeskin: '허물',
  fang: '이빨',
  meat: '고기',
  'venom-sac': '독주머니',
};

function scatterDrops(enemy, kills) {
  const secondary = kills % 6 === 0 ? 'meat' : kills % 2 === 0 ? 'fang' : 'snakeskin';
  const xp = (secondary === 'meat' ? 2 : 5) + (enemy.type === 'striped' ? 2 : 0);
  return [
    { type: 'venom-sac', value: enemy.stats.cash, x: enemy.x, y: enemy.y },
    { type: secondary, value: xp, x: enemy.x + 15, y: enemy.y + 14 },
  ];
}

function collectDrop(campaign, drop, mods) {
  if (drop.type === 'venom-sac') {
    campaign.money += drop.value;
    return '+' + drop.value + ' 코인';
  }

  const xp = Math.max(1, Math.round(drop.value * (1 + (mods.xp ?? 0))));
  if (drop.type === 'fang') {
    const progress = campaign.armory[campaign.weapon] ??= createProgress();
    progress.xp += xp;
    return '무기 XP +' + xp;
  }

  campaign.character.xp += xp;
  if (drop.type === 'meat') heal(campaign, 12 + (mods.meat ?? 0));
  return (drop.type === 'meat' ? '회복 · ' : '') + '캐릭터 XP +' + xp;
}
