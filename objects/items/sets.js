// Equipment remains usable separately. Completing a pair grants a passive bonus.
const equipmentSets = {
  guard: { name: '기동 방패', needs: ['boots', 'vest'], description: '18초마다 피해 1회 무효화' },
  echo: { name: '메아리 걸음', needs: ['boots', 'flute'], description: '회피 시 주변 적을 2초간 감속' },
  resonator: { name: '공명 갑옷', needs: ['vest', 'flute'], description: '피리를 불면 범위 안에 피해 90' },
};

function activeSets(upgrades) {
  return Object.keys(equipmentSets).filter(id => equipmentSets[id].needs.every(key => upgrades[key] >= 2));
}
