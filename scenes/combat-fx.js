const tau = Math.PI * 2;

function light(ctx, x, y, radius, color) {
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, '#fffbd2');
  gradient.addColorStop(.28, color);
  gradient.addColorStop(1, color + '00');
  ctx.fillStyle = gradient;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

function drawImpact(ctx, effect, t) {
  ctx.translate(effect.x, effect.y);
  ctx.globalCompositeOperation = 'lighter';
  if (effect.type === 'sparks') {
    light(ctx, 0, 0, 19, effect.color);
    for (let i = 0; i < 7; i++) {
      ctx.rotate(tau / 7);
      ctx.fillStyle = i % 2 ? effect.color : '#fffbd8';
      ctx.fillRect(5 + t * (16 + i * 4), 0, 10 * (1 - t), 2);
    }
  } else if (effect.type === 'machete') {
    ctx.rotate(effect.angle + 3.6 * t);
    for (let i = 0; i < 3; i++) {
      const r = effect.radius * (1 - i * .14);
      ctx.fillStyle = ['#fff6c8', '#6aeaff9e', '#91faff64'][i];
      ctx.beginPath();
      ctx.arc(0, 0, r, -2.65, .9);
      ctx.quadraticCurveTo(r * .94, -r * .6, Math.cos(-2.65) * r, Math.sin(-2.65) * r);
      ctx.fill();
      ctx.rotate(-.48);
    }
  } else {
    ctx.scale(1, .78);
    const r = effect.radius * Math.sqrt(t);
    ctx.strokeStyle = '#ffb046';
    ctx.lineWidth = 9 * (1 - t);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, tau);
    ctx.stroke();
    for (let i = 0; i < 13; i++) {
      ctx.rotate(tau / 13);
      ctx.strokeStyle = i % 2 ? '#ff823a' : '#fff0ac';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(r * .6, i % 2 ? 7 : -5);
      ctx.lineTo(r + i % 4 * 6, 0);
      ctx.stroke();
    }
  }
}

function drawProjectile(ctx, run) {
  const { duration, life, windup, x, y, target } = run.strike;
  const bolt = run.campaign.weapon === 'crossbow';
  const t = Math.max(0, (duration - life - .025) / (windup - .025));
  const dx = target.x - x, dy = target.y - y;
  const arc = bolt ? 0 : 68;
  ctx.save();
  ctx.translate(x + dx * t, y + dy * t - arc * t * (1 - t));
  ctx.rotate(Math.atan2(dy - arc * (1 - 2 * t), dx));
  const color = bolt ? '#ffb239' : '#71eaff';
  light(ctx, 0, 0, 14, color);
  const trail = ctx.createLinearGradient(-60, 0, 0, 0);
  trail.addColorStop(0, color + '00');
  trail.addColorStop(1, color);
  ctx.fillStyle = trail;
  ctx.fillRect(-60, -2, 60, 4);
  if (bolt) {
    ctx.fillStyle = '#fff9d1';
    ctx.fillRect(-24, -1, 24, 2);
    ctx.beginPath();
    ctx.moveTo(6, 0);
    ctx.lineTo(-5, 5);
    ctx.lineTo(-5, -5);
    ctx.fill();
  } else segment(ctx, -1, 0, 1, 0, 6, '#a1eaff');
  ctx.restore();
}

function lightning(ctx, x, y, endX, endY, seed) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  const horizontal = Math.abs(endX - x) > Math.abs(endY - y);
  for (let i = 1; i < 18; i++) {
    const jitter = Math.sin(i * 8.7 + seed) * (i % 3 ? 7 : 15);
    ctx.lineTo(x + (endX - x) * i / 18 + (horizontal ? 0 : jitter),
      y + (endY - y) * i / 18 + (horizontal ? jitter : 0));
  }
  ctx.lineTo(endX, endY);
  ctx.strokeStyle = '#21aaffac';
  ctx.lineWidth = 9;
  ctx.stroke();
  ctx.strokeStyle = '#eeffff';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function clockDial(ctx, radius, time) {
  ctx.save();
  ctx.strokeStyle = '#ffd681';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, tau);
  ctx.stroke();
  ctx.rotate(time * .33);
  ctx.fillStyle = '#ffe8b7';
  for (let i = 0; i < 48; i++) {
    ctx.rotate(tau / 48);
    ctx.fillRect(radius - (i % 4 ? 5 : 12), -1, i % 4 ? 4 : 11, i % 4 ? 1 : 3);
  }
  ctx.restore();
}

function flame(ctx, x, y, size, time) {
  light(ctx, x, y, size * 1.3, '#ff6915');
  for (let i = 0; i < 6; i++) {
    const t = (time * 2 + i / 6) % 1;
    ctx.fillStyle = i % 2 ? '#ff8a28' : '#ffe785';
    ctx.beginPath();
    ctx.ellipse(x + Math.sin(time * 12 + i) * size * .34, y - size * t * 2.2,
      size * .32 * (1 - t), size * .85 * (1 - t), Math.sin(i + time * 9) * .42, 0, tau);
    ctx.fill();
  }
}

function drawBoss(ctx, run) {
  const b = run.boss;
  const { color } = run.stage.boss;
  const time = b.time;
  const charge = run.hazards.find(h => h.age < 0);
  const windup = charge ? 1 + charge.age / charge.warning : 0;
  const recoil = Math.max(0, ...run.hazards.map(h => h.age >= 0 ? 1 - h.age * 4 : 0));
  const power = windup + recoil;
  ctx.save();
  ctx.translate(b.x, b.y);
  if (b.enraged || power > 0) {
    ctx.save();
    ctx.globalAlpha *= .44 + power * .35;
    ctx.scale(1, .42);
    ctx.translate(0, 65);
    ctx.strokeStyle = b.enraged ? '#ff6743' : color;
    ctx.lineWidth = 5;
    ctx.setLineDash([16, 6]);
    ctx.lineDashOffset = -time * 42;
    ctx.beginPath();
    ctx.arc(0, 0, 85 + 6 * Math.sin(7 * time), 0, tau);
    ctx.stroke();
    ctx.restore();
  }
  ctx.scale(-b.face, 1);
  ctx.translate(0, 34);
  ctx.rotate(.03 * Math.sin(4 * time) + .1 * windup - .15 * recoil);
  const size = b.stats.size;
  ctx.translate(0, -69 + 3 * Math.sin(time * 4) - windup * 7);
  drawSprite(ctx, enemyArtwork[b.type], 0, 0, size, 1, color);
  ctx.globalCompositeOperation = 'lighter';
  if (run.stage.index === 0) {
    light(ctx, -16, -72, 10 + 24 * power, color);
    if (power > 0) {
      lightning(ctx, -16, -72, -50, -6, time * 33);
      lightning(ctx, -16, -72, 49, -9, time * 37);
    }
  } else if (run.stage.index === 1) {
    flame(ctx, 51, -52, 12 + 15 * power, time);
  } else {
    ctx.translate(-17, -39);
    clockDial(ctx, 22 + windup * 18, time);
    ctx.rotate(time * (b.enraged ? 6 : 3));
    ctx.fillStyle = '#ffe492';
    ctx.fillRect(-2, -20, 4, 24);
  }
  ctx.restore();
}

function drawSpecialAttack(ctx, h, time, color) {
  if (h.age < 0) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.shadowBlur = 0;
  if (h.shape === 'bolt' || h.shape === 'beam') {
    const seed = Math.floor(time * 40);
    if (h.shape === 'bolt') {
      lightning(ctx, 0, 0, 20, -540, seed);
      lightning(ctx, -32, -9, 20, -210, seed + 2);
      light(ctx, 0, 0, h.radius, '#65bfff');
    } else lightning(ctx, -20, 0, 990, 0, seed);
  } else if (h.shape === 'pool') {
    for (let i = 0; i < 8; i++) {
      const angle = i * tau / 8;
      flame(ctx, Math.cos(angle) * 39, Math.sin(angle) * 39, 12, time + i * .17);
    }
  } else if (h.shape === 'orb') {
    ctx.rotate(h.angle);
    for (let i = 1; i <= 5; i++) {
      light(ctx, -i * 6, Math.sin(time * 18 + i) * 3, 13 - i * 2, color);
    }
  } else if (h.spin) {
    clockDial(ctx, 89, time);
    ctx.fillStyle = '#ffe6a4';
    for (let i = -10; i <= 10; i++) ctx.fillRect(i * 85, -5, 12, 10);
  }
  ctx.restore();
}
