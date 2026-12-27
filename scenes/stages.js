const stageDuration = 5 * 60;
const expeditionStages = [
  {
    id: 'manhattan', left: 32, spawn: [1.88, .86], striped: [.10, .43],
    boss: { name: '뇌전의 엠파이어', power: '낙뢰', hp: 1650, color: '#82d9ff' },
  },
  {
    id: 'harbor', left: 66, spawn: [1.62, .77], striped: [.23, .52], wave: 11,
    boss: { name: '성화의 리버티', power: '화염', hp: 2800, color: '#ffad5c' },
  },
  {
    id: 'thames', left: 37, spawn: [1.47, .67], striped: [.34, .62], wave: 7,
    boss: { name: '자정의 빅벤', power: '시계', hp: 3850, color: '#ff94dd' },
  },
].map((stage, index) => ({
  ...artScenes.find(scene => scene.id === stage.id),
  ...stage,
  index,
  duration: stageDuration,
  portrait: './assets/mob/boss' + (index + 1) + '.png',
  arena: { left: stage.left, right: 960 - stage.left, top: 125, bottom: 510 },
}));
