// Coordinates for the character parts are in a 400 x 400 reference square.
// Each part has its own joint, and only the visible portion of the painting is sampled.
function spritePart(ctx, image, mask, pivotX, pivotY, scale, x, y, rotation = 0) {
  if (!image.naturalWidth) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.scale(scale, scale);
  ctx.translate(-pivotX, -pivotY);
  ctx.clip(mask);
  ctx.drawImage(image, 0, 0, 400, 400);
  ctx.restore();
}

const parts = {
  coat: new Path2D('M77 195 L125 159 L208 150 L260 188 L267 215 L256 248 L266 287 L249 308 L218 325 L180 331 L146 324 L148 295 L148 270 L84 277 Z'),
  hood: new Path2D('M75 0 H320 V183 L269 180 L257 199 Q235 243 193 218 L124 195 L75 182 Z'),
  boot: new Path2D('M142 344 L179 343 L210 369 V400 H134 Z'),
  normal: new Path2D('M177 310 Q178 241 261 247 Q329 240 338 301 Q355 345 290 370 Q263 375 210 352 Q175 345 177 310'),
  striped: new Path2D('M192 275 Q196 210 299 211 Q360 212 362 265 Q386 295 353 327 Q319 373 240 339 Q188 322 192 275'),
};

function segment(ctx, x, y, endX, endY, width, color, outline = '#211920') {
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(endX, endY);
  ctx.lineWidth = width + 2;
  ctx.strokeStyle = outline;
  ctx.stroke();
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function drawLeg(ctx, side, phase, effort, rise, dash) {
  const swing = Math.sin(phase) * effort;
  const lift = Math.max(0, Math.cos(phase)) * effort;
  const hip = side * 5;
  const ankle = hip + 10 * swing - lift * 3 - dash * (7 + side * 3);
  const height = 15 - lift * 7 - dash * 4;
  const knee = hip + swing * 5 + lift * 6;
  segment(ctx, hip, 3 - rise, knee, 9 - rise - lift * 4, 6.3, '#473632');
  segment(ctx, knee, 9 - rise - lift * 4, ankle, height + 1, 5, '#33272c');
  spritePart(ctx, survivorArtwork, parts.boot, 159, 354, .205, ankle, height, -.32 * swing + .44 * lift);
}

function drawArm(ctx, sx, sy, hx, hy, far) {
  const ex = (sx + hx) / 2 - 2;
  const ey = (sy + hy) / 2 + 3;
  segment(ctx, sx, sy, ex, ey, 7, far ? '#2d3533' : '#46504b');
  segment(ctx, ex, ey, hx, hy - 1, 6, far ? '#303634' : '#414b48');
  segment(ctx, hx, hy, hx + 1, hy, 5, '#e09a65');
}

function drawSurvivor(ctx, run, time) {
  const p = run.player;
  const id = run.campaign.weapon;
  const strike = run.strike;
  const t = strike ? 1 - strike.life / strike.duration : 1;
  const aim = strike?.angle ?? (p.face < 0 ? Math.PI : 0);
  const face = strike && Math.abs(Math.cos(aim)) > .15 ? Math.sign(Math.cos(aim)) : p.face;
  const angle = Math.atan2(Math.sin(aim), face * Math.cos(aim));
  const dash = Math.sin(Math.PI * run.dashTime / .16);
  const effort = run.walk ?? 0;
  const phase = run.stride;
  const step = Math.sin(phase) * effort;
  const rise = (Math.abs(Math.cos(phase)) * 3 - 1) * effort + Math.sin(time * 3) * .65;
  const recoil = strike ? Math.sin(Math.PI * Math.min(1, t * 3)) : 0;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(face, 1);
  drawLeg(ctx, 1, phase + Math.PI, effort, rise, dash);
  drawLeg(ctx, -1, phase, effort, rise, dash);
  ctx.translate(0, -rise);
  ctx.rotate(.09 * effort + dash * .32 - recoil * .1);
  drawArm(ctx, 8, -11, 12 + step * 7, 1 - Math.abs(step) * 3, true);
  spritePart(ctx, survivorArtwork, parts.coat, 198, 289, .198, 0, 0);
  spritePart(ctx, survivorArtwork, parts.hood, 199, 193, .198, 1 + step, -18, -.05 * step - dash * .15);

  // The grip follows the hand through a slice, overhead smash, recoil or a sling release.
  const arc = Math.sin(Math.PI * t);
  const handDistance = 13 + arc * 6 - recoil * 4;
  const hx = strike ? Math.cos(angle) * handDistance : 1 - step * 7;
  const hy = strike ? -7 + Math.sin(angle) * handDistance : 1 - Math.abs(step) * 2;
  let rotation = -.35 - step * .21;
  if (strike) {
    if (id === 'machete') rotation = angle - 1.45 + Math.min(1, t * 2.3) * 2.85 - .7 * t;
    if (id === 'spiked-club') rotation = angle - 1.68 + 2.15 * Math.sin(Math.min(1, t * 3) * Math.PI / 2) - .56 * t;
    if (id === 'crossbow') rotation = angle - .21 * recoil;
    if (id === 'slingshot') rotation = angle + .36 * Math.sin(t * Math.PI * 3) * (1 - t);
  }
  drawArm(ctx, -9, -11, hx, hy, false);
  ctx.translate(hx, hy);
  const weapon = weaponArtwork[id];
  if (id === 'slingshot') {
    ctx.rotate(rotation);
    const pull = strike ? 10 * (1 - Math.min(1, t * 5)) : 0;
    segment(ctx, 0, 1, 4, -8, 3.5, '#ac6742');
    for (const y of [-17, -3]) {
      segment(ctx, 4, -8, 12, y, 3, '#ce864b');
      segment(ctx, 12, y, 5 - pull, -10, 1, '#ffda85', '#563728');
    }
    segment(ctx, 4 - pull, -10, 5 - pull, -10, 3.5, '#85614a');
  } else if (weapon.naturalWidth) {
    ctx.rotate(rotation + (id === 'spiked-club' ? .94 : .79));
    const size = id === 'spiked-club' ? 39 : 35;
    ctx.drawImage(weapon, -size * .27, -size * .73, size, size);
  }
  ctx.restore();
}

function drawSnake(ctx, enemy, time) {
  if (!enemy.spine) return;
  const striped = enemy.type === 'striped';
  const size = enemy.stats.size;
  const points = [enemy];
  let parent = enemy;
  for (const [i, joint] of enemy.spine.entries()) {
    const angle = Math.atan2(joint.y - parent.y, joint.x - parent.x);
    const offset = Math.sin(enemy.wave - i * .48) * size * .135 * Math.min(1, (i + 1) / 4);
    points.push({ x: joint.x - Math.sin(angle) * offset, y: joint.y + Math.cos(angle) * offset });
    parent = joint;
  }
  ctx.save();
  ctx.lineCap = 'round';
  for (let layer = 0; layer < 3; layer++) {
    for (let i = points.length - 1; i > 0; i--) {
      const a = points[i], b = points[i - 1];
      const width = size * (.32 - .285 * Math.pow(i / 16, 2));
      const stripe = i % 5 < 2;
      const body = striped ? (stripe ? '#783347' : '#e77f26') : '#838146';
      const highlight = striped ? (stripe ? '#994056' : '#ffb539') : (stripe ? '#52542f' : '#a2a459');
      ctx.lineWidth = [width + 2.6, width, width * .54][layer];
      ctx.strokeStyle = ['#241c25', body, highlight][layer];
      const lift = layer === 2 ? width * -.14 : 0;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y + lift);
      ctx.lineTo(b.x, b.y + lift);
      ctx.stroke();
    }
  }
  const sway = Math.sin(enemy.wave) * 2;
  ctx.translate(enemy.x, enemy.y - 2 + sway);
  ctx.scale(enemy.face, 1);
  const tilt = Math.atan2(enemy.y - parent.y, Math.abs(enemy.x - parent.x)) * .42;
  ctx.rotate(tilt);
  const flick = Math.max(0, Math.sin(time * 7 + enemy.wave * .14));
  ctx.strokeStyle = '#fc87a7';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(6, 6);
  ctx.lineTo(11 + flick * 6, 10 - flick * 2);
  ctx.lineTo(14 + flick * 6, 7 - flick * 2);
  ctx.moveTo(11 + flick * 6, 10 - flick * 2);
  ctx.lineTo(13 + flick * 6, 13 - flick * 2);
  ctx.stroke();
  spritePart(ctx, enemyArtwork[enemy.type], parts[enemy.type], striped ? 278 : 260, striped ? 282 : 308,
    size / 322, 0, 0, Math.sin(enemy.wave) * .09);
  ctx.restore();
}
