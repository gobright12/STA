// Serialize only simulation data. RAF, canvas, callbacks and held inputs belong to the live view.
const savedRunFields = [
  'campaign', 'player', 'elapsed', 'hazards', 'clearTime', 'guardDelay', 'dashDelay',
  'dashTime', 'dashVector', 'stride', 'walk', 'rerolls', 'spawnDelay', 'attackDelay',
  'fluteDelay', 'pulseDelay', 'regenDelay', 'kills', 'spawned', 'nextRush', 'rushLeft',
  'rushDelay', 'enemies', 'drops', 'effects',
];

class StageRun {
  constructor(canvas, stage, campaign, onUpdate, onFinish, onLevel) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.stage = stage;
    this.campaign = structuredClone(campaign);
    this.startingMoney = campaign.money;
    this.onUpdate = onUpdate;
    this.onFinish = onFinish;
    this.onLevel = onLevel;
    this.player = { x: 480, y: 370, face: 1, hurt: 0 };
    this.elapsed = 0;
    this.boss = null;
    this.hazards = [];
    this.clearTime = null;
    this.sets = activeSets(campaign.upgrades);
    this.guardDelay = 0;
    this.dashDelay = 0;
    this.dashTime = 0;
    this.velocity = { x: 0, y: 0 };
    this.stride = 0;
    this.walk = 0;
    this.strike = null;
    this.rerolls = 3;
    this.spawnDelay = .35;
    this.attackDelay = 0;
    this.fluteDelay = 0;
    this.pulseDelay = 4;
    this.regenDelay = 5;
    this.kills = 0;
    this.spawned = 0;
    this.nextRush = 60;
    this.rushLeft = 0;
    this.rushDelay = 0;
    this.enemies = [];
    this.drops = [];
    this.effects = [];
    this.axes = { x: 0, y: 0 };
    this.paused = false;
    this.finished = false;
    this.frame = 0;
    this.lastFrame = null;
    this.tick = this.tick.bind(this);
    this.refreshStats();
  }

  snapshot() {
    const state = Object.fromEntries(savedRunFields.map(key => [key, this[key]]));
    state.bossIndex = this.enemies.indexOf(this.boss);
    if (this.clearTime !== null) state.defeatedBoss = this.boss;
    if (this.strike) {
      const { target, ...motion } = this.strike;
      state.motion = { ...motion, targetIndex: this.enemies.indexOf(target) };
    }
    return structuredClone(state);
  }

  restore(snapshot) {
    const state = structuredClone(snapshot);
    for (const key of savedRunFields) this[key] = state[key];
    this.boss = this.enemies[state.bossIndex] ?? state.defeatedBoss ?? null;
    if (state.motion) {
      const { targetIndex, ...motion } = state.motion;
      this.strike = { ...motion, target: this.enemies[targetIndex] ?? null };
    }
    this.refreshStats();
  }

  get progress() {
    return Math.min(1, this.elapsed / this.stage.duration);
  }

  refreshStats() {
    this.characterMods = effectModifiers(this.campaign.character, 'character');
    this.weaponMods = effectModifiers(armoryProgress(this.campaign), 'weapon');
    this.healthLimit = maxHealth(this.campaign);
  }

  start() {
    this.render();
    this.frame = requestAnimationFrame(this.tick);
  }

  setPaused(paused) {
    if (this.finished || this.paused === paused) return;
    this.paused = paused;
    this.lastFrame = null;
    cancelAnimationFrame(this.frame);
    if (!paused) this.frame = requestAnimationFrame(this.tick);
  }

  tick(timestamp) {
    const dt = this.lastFrame === null ? 0 : Math.min(.05, (timestamp - this.lastFrame) / 1000);
    this.lastFrame = timestamp;
    this.update(dt);
    this.render();

    if (this.campaign.hp <= 0) {
      this.finish(false);
      return;
    }

    const pending = pendingLevel(this.campaign);
    if (pending) {
      this.setPaused(true);
      this.onLevel(this, pending);
      return;
    }

    if (this.clearTime !== null && this.clearTime <= 0) {
      this.finish(true);
      return;
    }
    this.frame = requestAnimationFrame(this.tick);
  }

  finish(survived) {
    this.finished = true;
    this.onFinish(survived, this);
  }

  update(dt) {
    this.effects = this.effects.filter(effect => (effect.life -= dt) > 0);
    if (this.clearTime !== null) {
      this.clearTime -= dt;
      return;
    }
    this.elapsed = Math.min(this.stage.duration, this.elapsed + dt);
    if (this.progress === 1 && !this.boss) awakenBoss(this);
    this.guardDelay = Math.max(0, this.guardDelay - dt);
    this.dashDelay = Math.max(0, this.dashDelay - dt);
    this.spawnDelay -= dt;
    this.attackDelay = Math.max(0, this.attackDelay - dt);
    this.fluteDelay = Math.max(0, this.fluteDelay - dt);
    this.player.hurt = Math.max(0, this.player.hurt - dt);
    this.movePlayer(dt);
    if (this.progress < 1) {
      if (this.spawnDelay <= 0) this.spawnWave();
      this.updateRush(dt);
    }
    this.moveEnemies(dt);
    this.attack(dt);
    this.characterEffects(dt);
    this.removeDefeated();
    if (this.clearTime !== null) return;
    if (this.boss) updateBoss(this, dt);
    this.takeContactDamage();
    if (this.campaign.hp > 0) this.gatherDrops(dt);
  }

  updateRush(dt) {
    if (this.elapsed >= this.nextRush) {
      this.rushLeft = 3 + this.nextRush / 60 + this.stage.index;
      this.rushDelay = .8;
      this.nextRush += 60;
      sound.play('warning');
    }
    if (!this.rushLeft) return;
    this.rushDelay -= dt;
    if (this.rushDelay > 0) return;
    const type = this.rushLeft % 3 ? 'normal' : 'striped';
    if (this.enemies.length < 48 + this.stage.index * 8) {
      const enemy = spawnAmaconda(type, this.stage.arena, this.player, this.stage.index, this.progress);
      enemy.speed *= 1.24;
      this.enemies.push(enemy);
    }
    this.rushLeft--;
    this.rushDelay = .37;
  }

  spawnWave() {
    const { stage, progress } = this;
    const [early, late] = stage.spawn;
    this.spawnDelay = early + (late - early) * progress;
    this.spawned += 1;
    const count = stage.wave && this.spawned % stage.wave === 0 ? 2 : 1;
    const limit = 48 + stage.index * 8;
    const stripeChance = stage.striped[0] + (stage.striped[1] - stage.striped[0]) * progress;

    for (let i = 0; i < count && this.enemies.length < limit; i++) {
      const type = this.elapsed > 12 && Math.random() < stripeChance ? 'striped' : 'normal';
      this.enemies.push(spawnAmaconda(type, stage.arena, this.player, stage.index, progress));
    }
  }

  dash() {
    if (this.dashDelay > 0 || this.paused || this.finished || this.clearTime !== null) return;
    const { x, y } = this.axes;
    const length = Math.hypot(x, y);
    this.dashVector = length ? { x: x / length, y: y / length } : { x: this.player.face, y: 0 };
    this.dashTime = .16;
    this.dashDelay = 2.4;
    this.player.hurt = Math.max(.30, this.player.hurt);
    sound.play('dash');
    if (this.sets.includes('echo')) this.slowNearby(155, 2);
  }

  movePlayer(dt) {
    const { x, y } = this.axes;
    const speed = 211 + 18 * this.campaign.upgrades.boots + (this.characterMods.speed ?? 0);
    const length = Math.max(1, Math.hypot(x, y));
    const { left, right, top, bottom } = this.stage.arena;
    const dash = Math.min(dt, this.dashTime);
    this.dashTime -= dash;
    const response = 1 - Math.exp(-27 * dt);
    const v = this.velocity;
    v.x += (x * speed / length - v.x) * response;
    v.y += (y * speed / length - v.y) * response;
    const dx = v.x * (dt - dash) + (dash ? this.dashVector.x * 820 * dash : 0);
    const dy = v.y * (dt - dash) + (dash ? this.dashVector.y * 820 * dash : 0);
    const p = this.player;
    if (dash) this.addEffect('trail', .14, { x: p.x, y: p.y, face: p.face });
    const oldX = p.x, oldY = p.y;
    p.x = Math.min(right, Math.max(left, p.x + dx));
    p.y = Math.min(bottom, Math.max(top, p.y + dy));
    if (Math.abs(x) > .01) p.face = Math.sign(x);
    const moved = Math.hypot(p.x - oldX, p.y - oldY);
    this.walk += (Math.min(1, moved / (dt * 170 || 1)) - this.walk) * response;
    if (!dash) this.stride += moved * .086;
  }

  moveEnemies(dt) {
    for (const enemy of this.enemies) {
      const dx = this.player.x - enemy.x;
      const dy = this.player.y - enemy.y;
      const distance = Math.hypot(dx, dy);
      const reduction = Math.max(enemy.flute > 0 ? .54 : 0,
        enemy.frost > 0 ? Math.min(.70, this.weaponMods.slow) : 0);
      const giant = enemy === this.boss;
      const advance = Math.min(Math.max(0, distance - (giant ? 46 : 0)),
        enemy.speed * dt * (1 - reduction * (giant ? .5 : 1)));
      const scale = advance / (distance || 1);
      enemy.x += dx * scale;
      enemy.y += dy * scale;
      if (!giant) advanceSpine(enemy, dx, dy, advance);
      if (giant) {
        const { left, right, top, bottom } = this.stage.arena;
        enemy.x = Math.max(left + 45, Math.min(right - 45, enemy.x));
        enemy.y = Math.max(top + 40, Math.min(bottom - 36, enemy.y));
      }
      if (Math.abs(dx) > 4) enemy.face = Math.sign(dx);
      if (enemy.burn > 0) enemy.hp -= enemy.burnDamage * Math.min(dt, enemy.burn);
      enemy.burn = Math.max(0, enemy.burn - dt);
      enemy.frost = Math.max(0, enemy.frost - dt);
      enemy.flute = Math.max(0, enemy.flute - dt);
      enemy.flash = Math.max(0, enemy.flash - dt);
    }

    for (let i = 0; i < this.enemies.length; i++) {
      const first = this.enemies[i];
      for (let j = i + 1; j < this.enemies.length; j++) {
        const second = this.enemies[j];
        if (first === this.boss || second === this.boss) continue;
        const dx = first.x - second.x;
        const dy = first.y - second.y;
        const distance = Math.hypot(dx, dy);
        if (distance >= 31 || distance < .001) continue;
        const offset = Math.min(31 - distance, 75 * dt) / (2 * distance);
        first.x += dx * offset;
        first.y += dy * offset;
        second.x -= dx * offset;
        second.y -= dy * offset;
      }
    }
  }

  attack(dt) {
    const swing = this.strike;
    if (swing) {
      swing.life -= dt;
      if (swing.life <= 0) this.strike = null;
    }
    const impact = swing && !swing.hit && swing.life <= swing.duration - swing.windup;
    if (!impact && this.attackDelay > 0) return;
    const weapon = weapons[this.campaign.weapon];
    const mods = this.weaponMods;
    const range = weapon.range * (1 + (mods.range ?? 0));
    const targets = [];
    let nearest;
    let nearestDistance = Infinity;

    for (const enemy of this.enemies) {
      const distance = Math.hypot(this.player.x - enemy.x, this.player.y - enemy.y);
      if (enemy.hp <= 0 || distance > range + (enemy === this.boss ? 40 : 0)) continue;
      targets.push(enemy);
      if (distance < nearestDistance) {
        nearest = enemy;
        nearestDistance = distance;
      }
    }
    if (!impact) {
      if (!nearest) return;
      const id = this.campaign.weapon;
      const angle = Math.atan2(nearest.y - this.player.y, nearest.x - this.player.x);
      const duration = { machete: .32, 'spiked-club': .48, crossbow: .32, slingshot: .25 }[id];
      const windup = weapon.sweep ? duration * .24 : .045 + nearestDistance / 2750;
      this.strike = { angle, duration, life: duration, windup, hit: false,
        x: this.player.x, y: this.player.y - 8, target: weapon.sweep ? null : nearest };
      this.attackDelay = weapon.cooldown / (1 + (mods.rate ?? 0));
      sound.play(weapon.sweep ? 'swing' : 'shot');
      return;
    }
    swing.hit = true;
    if (!weapon.sweep) nearest = swing.target;
    if (!nearest || nearest.hp <= 0) return;
    const hits = weapon.sweep ? targets : [nearest];
    const damage = weapon.damage + (mods.damage ?? 0);
    for (const target of hits) {
      target.hp -= damage;
      target.flash = .12;
      this.addEffect('sparks', .24, { x: target.x, y: target.y, color: weapon.color ?? '#ffe398' });
      if (target === this.boss) this.addEffect('text', .58, {
        x: target.x, y: target.y - 55, text: damage, color: '#ffdd84',
      });
      if (mods.burn) {
        target.burn = 3;
        target.burnDamage = mods.burn;
      }
      if (mods.slow) target.frost = mods.slowTime;
    }

    if (weapon.sweep) {
      this.addEffect(this.campaign.weapon, .28, {
        x: this.player.x, y: this.player.y, angle: swing.angle, radius: range,
      });
    }
    if (mods.splash) {
      for (const enemy of this.enemies) {
        if (enemy.hp > 0 && hits.some(hit => hit !== enemy && Math.hypot(hit.x - enemy.x, hit.y - enemy.y) <= 53)) {
          enemy.hp -= mods.splash;
        }
      }
      this.addEffect('ring', .22, { x: nearest.x, y: nearest.y, radius: 53, color: '#fca079' });
    }
    if (mods.chain) this.chainLightning(nearest, mods);
  }

  chainLightning(source, mods) {
    const struck = new Set([source]);
    for (let jump = 0; jump < 2 + (mods.jumps ?? 0); jump++) {
      let next;
      let range = 128;
      for (const candidate of this.enemies) {
        if (candidate.hp <= 0 || struck.has(candidate)) continue;
        const distance = Math.hypot(candidate.x - source.x, candidate.y - source.y);
        if (distance < range) {
          next = candidate;
          range = distance;
        }
      }
      if (!next) break;
      next.hp -= mods.chain;
      next.flash = .14;
      struck.add(next);
      this.addEffect('tracer', .20, { x: source.x, y: source.y, toX: next.x, toY: next.y, color: '#aeeeff' });
      source = next;
    }
  }

  characterEffects(dt) {
    this.pulseDelay -= dt;
    this.regenDelay -= dt;
    if (this.pulseDelay <= 0) {
      const { auraDamage, auraRadius = 0 } = this.characterMods;
      if (auraDamage) this.areaDamage(auraDamage, 112 + auraRadius, '#a5e2ba');
      this.pulseDelay = 4;
    }
    if (this.regenDelay <= 0) {
      const { regen } = this.characterMods;
      if (regen) heal(this.campaign, regen);
      this.regenDelay = 5;
    }
  }

  areaDamage(damage, radius, color) {
    const { x, y } = this.player;
    for (const enemy of this.enemies) {
      if (Math.hypot(x - enemy.x, y - enemy.y) > radius + (enemy === this.boss ? 40 : 0)) continue;
      enemy.hp -= damage;
      enemy.flash = .12;
    }
    this.addEffect('ring', .5, { x, y, radius, color });
  }

  removeDefeated() {
    const { left, right, top, bottom } = this.stage.arena;
    this.enemies = this.enemies.filter(enemy => {
      if (enemy.hp > 0) return true;
      this.kills += 1;
      if (enemy === this.boss) {
        this.clearTime = 1.6;
        this.hazards = [];
        this.campaign.money += 60 * (this.stage.index + 1);
        this.addEffect('ring', 1, { x: enemy.x, y: enemy.y, radius: 300, color: this.stage.boss.color });
        sound.music('');
        sound.play('clear');
        return false;
      }
      if (this.weaponMods.drain) heal(this.campaign, this.weaponMods.drain);
      for (const drop of scatterDrops(enemy, this.kills)) {
        drop.x = Math.min(right, Math.max(left, drop.x));
        drop.y = Math.min(bottom, Math.max(top, drop.y));
        drop.life = 40;
        this.drops.push(drop);
      }
      return false;
    });
  }

  takeContactDamage() {
    if (this.player.hurt > 0) return;
    const enemy = this.enemies.find(candidate => (
      Math.hypot(candidate.x - this.player.x, candidate.y - this.player.y) < candidate.stats.radius + 14
    ));
    if (enemy) this.hurt(enemy.stats.damage + this.stage.index * 2);
  }

  hurt(amount) {
    if (this.player.hurt > 0 || !this.campaign.hp) return;
    if (this.sets.includes('guard') && this.guardDelay <= 0) {
      this.guardDelay = 18;
      this.player.hurt = .8;
      sound.play('bell');
      this.addEffect('text', .75, { x: this.player.x, y: this.player.y - 34, text: '방어!', color: '#99ffff' });
      return;
    }
    sound.play('hurt');
    const defense = Math.min(.65, this.characterMods.armor ?? 0);
    const damage = Math.max(1, Math.round(amount * (1 - defense)));
    this.campaign.hp = Math.max(0, this.campaign.hp - damage);
    this.player.hurt = .9;
    this.addEffect('text', .75, { x: this.player.x, y: this.player.y - 34, text: '-' + damage, color: '#ff9b87' });
  }

  gatherDrops(dt) {
    this.drops = this.drops.filter(drop => {
      drop.life -= dt;
      if (drop.life <= 0) return false;
      const dx = this.player.x - drop.x;
      const dy = this.player.y - drop.y;
      const distance = Math.hypot(dx, dy);
      if (!drop.pulled && distance > 56 + (this.characterMods.pickup ?? 0)) return true;
      drop.pulled = true;
      if (distance > 25) {
        const scale = Math.min(1, 510 * dt / distance);
        drop.x += dx * scale;
        drop.y += dy * scale;
        return true;
      }

      sound.play('loot');
      const text = collectDrop(this.campaign, drop, this.characterMods);
      const color = drop.type === 'venom-sac' ? '#ffdf88' : '#b4f5c1';
      this.addEffect('text', .85, { x: drop.x, y: drop.y - (drop.type === 'venom-sac' ? 49 : 27), text, color });
      return false;
    });
  }

  playFlute() {
    const level = this.campaign.upgrades.flute;
    if (!level || this.fluteDelay > 0 || this.paused || this.finished || this.clearTime !== null) return;
    sound.play('flute');
    const radius = 131 + 28 * level;
    this.slowNearby(radius, 2.25 + level);
    if (this.sets.includes('resonator')) this.areaDamage(90, radius, '#ffdf88');
    this.fluteDelay = 12;
  }

  slowNearby(radius, duration) {
    for (const enemy of this.enemies) {
      if (Math.hypot(this.player.x - enemy.x, this.player.y - enemy.y) <= radius) enemy.flute = Math.max(enemy.flute, duration);
    }
    this.addEffect('ring', .65, { x: this.player.x, y: this.player.y, radius, color: '#c7a8ff' });
  }

  applyLevel(pending, choice) {
    const previousMax = this.healthLimit;
    chooseLevelEffect(pending.progress, pending.kind, choice);
    this.refreshStats();
    if (this.healthLimit > previousMax) heal(this.campaign, this.healthLimit - previousMax);
    if (choice.id === 'treatment') heal(this.campaign, 28);
    if (choice.id === 'resupply') this.campaign.money += 8;
    if (choice.id === 'blast') {
      this.areaDamage(50, 190, '#ffe1ae');
      this.removeDefeated();
    }
  }

  addEffect(type, duration, details) {
    this.effects.push({ type, duration, life: duration, ...details });
  }

  render() {
    drawStageRun(this.context, this);
    this.onUpdate(this);
  }
}
