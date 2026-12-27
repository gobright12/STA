const mobTypes = {
  normal: { health: 30, speed: 76, damage: 9, radius: 19, size: 59, cash: 2 },
  striped: { health: 50, speed: 103, damage: 14, radius: 23, size: 69, cash: 4 },
};

function spawnAmaconda(type, arena, player, stageIndex, progress) {
  const side = Math.floor(Math.random() * 4);
  const y = arena.top + (arena.bottom - arena.top) * Math.random();
  const x = arena.left + (arena.right - arena.left) * Math.random();
  const points = [
    { x: arena.left - 22, y },
    { x: arena.right + 22, y },
    { x, y: arena.top - 20 },
    { x, y: arena.bottom + 20 },
  ];
  const start = points[side];
  const oppositeSide = [1, 0, 3, 2][side];
  const point = Math.hypot(start.x - player.x, start.y - player.y) < 145 ? points[oppositeSide] : start;
  const stats = mobTypes[type];

  return {
    ...point,
    type,
    stats,
    hp: stats.health + stageIndex * 15 + Math.round(progress * (12 + stageIndex * 9)),
    speed: stats.speed + stageIndex * 9 + progress * (13 + stageIndex * 8),
    face: point.x < player.x ? 1 : -1,
    frost: 0,
    flute: 0,
    burn: 0,
    burnDamage: 0,
    flash: 0,
  };
}

// A chain of distance-constrained joints remembers the route taken by the head.
// Sample it at a fixed spacing so the body cannot stretch when the player turns.
function advanceSpine(enemy, dx, dy, distance) {
  const gap = enemy.stats.size * .061;
  if (!enemy.spine) {
    const length = Math.hypot(dx, dy) || 1;
    enemy.spine = Array.from({ length: 16 }, (_, i) => ({
      x: enemy.x - dx / length * gap * (i + 1),
      y: enemy.y - dy / length * gap * (i + 1),
    }));
    enemy.wave = enemy.x * .13 + enemy.y * .21;
  }
  enemy.wave += distance * .13;
  let lead = enemy;
  for (const joint of enemy.spine) {
    const x = joint.x - lead.x, y = joint.y - lead.y;
    const length = Math.hypot(x, y) || 1;
    joint.x = lead.x + gap * x / length;
    joint.y = lead.y + gap * y / length;
    lead = joint;
  }
}
