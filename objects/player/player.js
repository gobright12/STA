const baseHealth = 100;

function createCampaign() {
  return {
    stage: 0,
    money: 0,
    hp: baseHealth,
    character: createProgress(),
    armory: {},
    ownedWeapons: ['machete', 'slingshot'],
    weapon: 'machete',
    upgrades: { boots: 0, vest: 0, flute: 0 },
    results: [],
  };
}

function characterLevel(campaign) {
  return campaign.character.level;
}

function maxHealth(campaign) {
  return baseHealth + 20 * campaign.upgrades.vest + (effectModifiers(campaign.character, 'character').hp ?? 0);
}

function heal(campaign, amount) {
  campaign.hp = Math.min(maxHealth(campaign), campaign.hp + amount);
}
