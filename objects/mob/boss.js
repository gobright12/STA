function awakenBoss(run) {
  const { stage, player } = run;
  const x = player.x < 480 ? 695 : 265;
  const boss = {
    type: stage.id, x, y: 235, face: x < player.x ? 1 : -1,
    stats: { damage: 19, radius: 47, size: 155 }, speed: 54 + stage.index * 6,
    hp: stage.boss.hp, flash: 0, burn: 0, frost: 0, flute: 0,
    enraged: false, delay: 1.65, turn: 0, time: 0,
  };
  run.boss = boss;
  run.enemies.push(boss);
  run.addEffect('ring', .9, { x, y: boss.y, radius: 135, color: stage.boss.color });
  sound.play('arrival');
}

// The renderer and collision test share the same world coordinates and timing.
function castBossAttack(run) {
  const { player, boss, stage, hazards } = run;
  const { x, y, enraged } = boss;
  const alternate = boss.turn++ % 2 === 1;
  const aim = Math.atan2(player.y - y, player.x - x);
  const damage = 20 + stage.index * 4 + (enraged ? 4 : 0);
  function cast(shape, warning, life, details) {
    hazards.push({ shape, age: -warning, warning, life, damage, x, y, ...details });
  }
  function volley(count, arc, speed) {
    for (let k = 0; k < count; k++) {
      const angle = aim + (k - (count - 1) / 2) * arc;
      cast('orb', .72, 5, { angle, speed, radius: 11 });
    }
  }
  if (stage.index === 0) {
    if (alternate) {
      for (let i = -1; i <= 1; i++) {
        cast('beam', .98, .24, { x: player.x + i * 142, y: 0, angle: Math.PI / 2, radius: 28 });
      }
      if (enraged) cast('beam', .98, .24, { x: 0, y: player.y, angle: 0, radius: 29 });
    } else {
      for (let k = -1; k <= 1; k++) {
        cast('bolt', .9 + .16 * Math.abs(k), .23, {
          x: player.x + 116 * k, y: player.y, radius: enraged ? 76 : 58,
        });
      }
    }
    boss.delay = enraged ? 2.05 : 2.85;
  } else if (stage.index === 1) {
    if (alternate) {
      for (let k = -1; k <= 1; k++) {
        cast('pool', 1, enraged ? 4.4 : 3, {
          x: player.x + 106 * k, y: player.y + 62 * k, radius: 56,
        });
      }
    } else volley(enraged ? 9 : 5, .35, enraged ? 218 : 178);
    boss.delay = enraged ? 2.25 : 2.9;
  } else {
    if (alternate) {
      const count = enraged ? 16 : 12;
      volley(count, Math.PI * 2 / count, 169);
    } else {
      for (let i = 0; i < (enraged ? 2 : 1); i++) {
        cast('hand', 1.1, 3.6, { angle: aim + i * Math.PI / 2, spin: enraged ? 1.02 : .87, radius: 14 });
      }
    }
    boss.delay = alternate ? 2.5 : 3.65;
  }
  sound.play('warning');
}

function updateBoss(run, dt) {
  const { boss, player, stage } = run;
  boss.time += dt;
  if (!boss.enraged && boss.hp <= stage.boss.hp / 2) {
    boss.enraged = true;
    run.addEffect('text', 1.35, { x: boss.x, y: boss.y - 78, color: '#ff998c', text: '광폭화' });
    sound.play('arrival');
  }
  boss.delay -= dt;
  if (boss.delay <= 0) castBossAttack(run);
  run.hazards = run.hazards.filter(h => {
    h.age += dt;
    if (h.age < 0) return true;
    if (h.age >= h.life) return false;
    if (h.age < dt) sound.play(['thunder', 'flame', 'bell'][stage.index]);
    if (h.shape === 'orb') {
      h.x += Math.cos(h.angle) * h.speed * dt;
      h.y += Math.sin(h.angle) * h.speed * dt;
      if (h.x < -15 || h.x > 975 || h.y < -15 || h.y > 555) return false;
    }
    if (h.spin) h.angle += h.spin * dt;
    const dx = player.x - h.x, dy = player.y - h.y;
    const distance = h.shape === 'beam' || h.shape === 'hand'
      ? Math.abs(dx * Math.sin(h.angle) - dy * Math.cos(h.angle))
      : Math.hypot(dx, dy);
    if (distance < h.radius + 6) {
      run.hurt(h.damage);
      if (h.shape === 'orb') return false;
    }
    return true;
  });
}
