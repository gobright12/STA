const supplies = {
  antidote: { name: '해독제', price: 5, description: '즉시 체력 34 회복' },
  boots: { name: '신발', price: 40, description: '레벨당 이동속도 +18' },
  vest: { name: '방검복', image: 'protective-vest', price: 50, description: '레벨당 최대 체력 +20' },
  flute: { name: '피리', price: 55, description: '주변 적 감속 · 강화 시 범위와 지속 시간 증가' },
};
const maxUpgradeLevel = 3;

function supplyPrice(campaign, id) {
  return supplies[id].price + 55 * (campaign.upgrades[id] ?? 0);
}

function buySupply(campaign, id) {
  const price = supplyPrice(campaign, id);
  if (campaign.money < price) return false;

  if (id === 'antidote') {
    if (campaign.hp >= maxHealth(campaign)) return false;
    heal(campaign, 34);
  } else {
    if (campaign.upgrades[id] >= maxUpgradeLevel) return false;
    campaign.upgrades[id] += 1;
    if (id === 'vest') heal(campaign, 20);
  }

  campaign.money -= price;
  return true;
}
