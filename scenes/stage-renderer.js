function loadGameImage(path) {
  const image = new Image();
  image.src = path;
  return image;
}

const stageArtwork = Object.fromEntries(expeditionStages.map(stage => [stage.id, loadGameImage(stage.image)]));
const weaponArtwork = Object.fromEntries(Object.keys(weapons).map(id => [id, loadGameImage('./assets/weapons/' + id + '.png')]));
const survivorArtwork = loadGameImage('./assets/player/survivor.png');
const enemyArtwork = {
  ...Object.fromEntries(expeditionStages.map(stage => [stage.id, loadGameImage(stage.portrait)])),
  normal: loadGameImage('./assets/mob/amaconda-normal.png'),
  striped: loadGameImage('./assets/mob/amaconda-striped.png'),
};
const dropArtwork = Object.fromEntries(Object.keys(dropLabels).map(type => [
  type, loadGameImage('./assets/drops/' + type + '.png'),
]));

function drawSprite(context, image, x, y, size, face, color) {
  if (image.complete && image.naturalWidth) {
    context.save();
    context.translate(x, y);
    context.scale(face, 1);
    context.drawImage(image, -size / 2, -size / 2, size, size);
    context.restore();
    return;
  }

  context.fillStyle = color;
  context.beginPath();
  context.arc(x, y, size / 4, 0, 2 * Math.PI);
  context.fill();
}

function drawArena(ctx, run) {
  const { stage, boss, elapsed } = run;
  const art = stageArtwork[stage.id];
  ctx.fillStyle = '#171f37';
  ctx.fillRect(0, 0, 960, 540);
  if (art.complete && art.naturalWidth) ctx.drawImage(art, 0, 0, 960, 540);
  const time = elapsed + (boss?.time ?? 0);
  ctx.save();
  ctx.fillStyle = boss ? '#140d2238' : '#080e2018';
  ctx.fillRect(0, 0, 960, 540);
  // Small motes and rain stay behind the telegraphs.
  const rain = stage.index === 2;
  for (let i = 0; i < (rain ? 80 : 34); i++) {
    const x = (i * 173 + time * (rain ? 72 : 12)) % 960;
    const y = (i * 229 + time * (rain ? 360 : 8)) % 540;
    ctx.globalAlpha = .24 + .18 * Math.sin(time * 2 + i);
    ctx.fillStyle = rain ? '#c7dcff' : '#ffdf8a';
    ctx.fillRect(x, y, rain ? 1 : 2, rain ? 9 : 2);
  }
  ctx.restore();
}

function drawHazard(ctx, h, color, time) {
  const warning = h.age < 0;
  const fraction = warning ? 1 + h.age / h.warning : 1;
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.strokeStyle = warning ? '#ff876e' : color;
  ctx.fillStyle = warning ? '#ff483338' : color + '82';
  ctx.lineWidth = 3;
  if (warning) ctx.setLineDash([9, 5]);
  else {
    ctx.shadowBlur = 11;
    ctx.shadowColor = color;
  }
  if (h.shape === 'beam' || h.shape === 'hand') {
    ctx.rotate(h.angle);
    ctx.fillRect(-1100, -h.radius, 2200, 2 * h.radius);
    ctx.strokeRect(-1100, -h.radius, 2200, 2 * h.radius);
    ctx.fillStyle = warning ? '#ff795d66' : '#fff5ca';
    ctx.fillRect(-1100, -3 * fraction, 2200, 6 * fraction);
    if (h.spin) {
      ctx.beginPath();
      ctx.arc(0, 0, 40, 0, Math.PI * 2);
      ctx.stroke();
      ctx.font = 'bold 46px system-ui';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff1ba';
      ctx.fillText('↻', 0, 15);
    }
  } else if (h.shape === 'orb' && warning) {
    ctx.rotate(h.angle);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(230, 0);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = warning ? '#ff553c55' : '#fff6bb';
    ctx.beginPath();
    ctx.arc(0, 0, h.radius * (warning ? fraction : .46), 0, Math.PI * 2);
    ctx.fill();
  }
  drawSpecialAttack(ctx, h, time, color);
  ctx.restore();
}

function drawEffect(context, effect) {
  const progress = 1 - effect.life / effect.duration;
  context.save();
  context.globalAlpha = 1 - progress;
  if (effect.type === 'sparks' || effect.type === 'machete' || effect.type === 'spiked-club') {
    drawImpact(context, effect, progress);
  } else if (effect.type === 'trail') {
    context.globalAlpha *= .24;
    drawSprite(context, survivorArtwork, effect.x, effect.y - 8, 71, effect.face, '#ccc');
  } else if (effect.type === 'text') {
    context.font = 'bold 16px system-ui, sans-serif';
    context.textAlign = 'center';
    context.lineWidth = 4;
    context.strokeStyle = '#181925';
    context.fillStyle = effect.color;
    const y = effect.y - 30 * progress;
    context.strokeText(effect.text, effect.x, y);
    context.fillText(effect.text, effect.x, y);
  } else if (effect.type === 'tracer') {
    context.strokeStyle = effect.color;
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(effect.x, effect.y);
    context.lineTo(effect.toX, effect.toY);
    context.stroke();
  } else {
    context.strokeStyle = effect.color;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(effect.x, effect.y, effect.radius * (.42 + progress * .58), 0, 2 * Math.PI);
    context.stroke();
  }
  context.restore();
}

function drawStageRun(context, run) {
  drawArena(context, run);
  const time = run.elapsed + (run.boss?.time ?? 0);

  for (const drop of run.drops) {
    context.fillStyle = drop.type === 'venom-sac' ? '#b775ec54' : '#b9f1b43e';
    context.beginPath();
    context.arc(drop.x, drop.y, 12, 0, 2 * Math.PI);
    context.fill();
    drawSprite(context, dropArtwork[drop.type], drop.x, drop.y + 2 * Math.sin(time * 4 + drop.x), 27, 1, '#f7ca82');
  }

  for (const h of run.hazards) drawHazard(context, h, run.stage.boss.color, time);
  for (const enemy of run.enemies) {
    const giant = run.boss === enemy;

    context.fillStyle = '#11152388';
    context.beginPath();
    context.ellipse(enemy.x, enemy.y + (giant ? 35 : 13), enemy.stats.radius, giant ? 16 : 7, 0, 0, 2 * Math.PI);
    context.fill();
    context.globalAlpha = enemy.flash > 0 ? .73 : 1;
    if (giant) drawBoss(context, run);
    else drawSnake(context, enemy, time);
    context.globalAlpha = 1;
    if (enemy.frost > 0 || enemy.flute > 0 || enemy.burn > 0) {
      context.strokeStyle = enemy.frost > 0 ? '#aeeeff' : enemy.flute > 0 ? '#c7a8ff' : '#ff9759';
      context.beginPath();
      context.ellipse(enemy.x, enemy.y + 10, enemy.stats.radius, 8, 0, 0, 2 * Math.PI);
      context.stroke();
    }
  }

  const player = run.player;
  context.fillStyle = '#111523a6';
  context.beginPath();
  context.ellipse(player.x, player.y + 15, 20, 8, 0, 0, 2 * Math.PI);
  context.fill();
  context.globalAlpha = player.hurt > 0 && Math.floor(player.hurt * 14) % 2 === 0 ? .58 : 1;
  drawSurvivor(context, run, time);
  if (run.sets.includes('guard') && run.guardDelay <= 0) {
    context.strokeStyle = '#98f5ffbd';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(player.x, player.y - 6, 40, 0, Math.PI * 2);
    context.stroke();
  }
  context.globalAlpha = 1;

  if (run.strike?.target && !run.strike.hit) drawProjectile(context, run);
  for (const effect of run.effects) drawEffect(context, effect);
  if (player.hurt > .68 && run.guardDelay < 17) {
    context.fillStyle = '#ff404024';
    context.fillRect(0, 0, 960, 540);
  }
  const banner = run.clearTime !== null ? run.stage.boss.name + ' 격파!' :
    run.boss ? (run.boss.time < 1.6 ? run.stage.boss.name + ' 출현' : '') :
    run.elapsed > run.stage.duration - 5 ? '위험  ·  보스 접근 중' :
    run.rushLeft ? '경계  ·  아마콘다 무리 접근' :
    run.elapsed < 3 ? run.stage.label + '  ·  ' + run.stage.title : '';
  if (banner) {
    context.save();
    context.textAlign = 'center';
    context.font = 'bold 27px system-ui';
    context.fillStyle = '#101424df';
    context.beginPath();
    context.roundRect(270, 19, 420, 57, 16);
    context.fill();
    context.fillStyle = '#ffe2a0';
    context.fillText(banner, 480, 57);
    context.restore();
  }
}
