const weapons = {
  machete: { name: '마체테', type: '근거리', damage: 31, range: 76, cooldown: .56, price: 0, sweep: true },
  'spiked-club': { name: '가시 곤봉', type: '근거리', damage: 58, range: 91, cooldown: .95, price: 70, sweep: true },
  crossbow: { name: '석궁', type: '원거리', damage: 56, range: 290, cooldown: .84, price: 90, color: '#f5c27c' },
  slingshot: { name: '새총', type: '원거리', damage: 17, range: 215, cooldown: .37, price: 0, color: '#a8dbf6' },
};

function weaponLevel(campaign, id = campaign.weapon) {
  return armoryProgress(campaign, id).level;
}

function weaponDamage(campaign, id = campaign.weapon) {
  return weapons[id].damage + (effectModifiers(armoryProgress(campaign, id), 'weapon').damage ?? 0);
}
