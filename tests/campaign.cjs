const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const scripts = [...fs.readFileSync('index.html', 'utf8').matchAll(/<script src="(.+?)"/g)]
  .map(match => match[1]).filter(path => path.startsWith('./objects/') ||
    /\/(backdrops|stages|stage-run)\.js$/.test(path));
const source = scripts.map(path => fs.readFileSync(path, 'utf8')).join('\n');
const scope = { structuredClone, assert, console, sound: { play() {}, music() {} } };
vm.runInNewContext(source + '\n' + '(' + testCampaign.toString() + ')()', scope);

function testCampaign() {
  for (const stage of expeditionStages) {
    const run = new StageRun({ getContext() {} }, stage, createCampaign());
    run.elapsed = 299.96;
    run.update(.02);
    assert.equal(run.boss, null);
    run.update(.03);
    assert.equal(run.boss.hp, stage.boss.hp);
    assert.equal(run.clearTime, null);
    assert.equal(run.enemies.filter(e => e === run.boss).length, 1);
    run.boss.hp /= 2;
    run.boss.delay = 0;
    run.update(.04);
    assert(run.boss.enraged);
    assert(run.hazards.length && run.hazards.every(h => h.age < 0));
    const resumed = new StageRun({ getContext() {} }, stage, createCampaign());
    resumed.restore(JSON.parse(JSON.stringify(run.snapshot())));
    assert(resumed.enemies.includes(resumed.boss));
    assert.equal(resumed.boss.hp, run.boss.hp);
    assert.equal(JSON.stringify(resumed.hazards), JSON.stringify(run.hazards));
    run.dash();
    run.hurt(99);
    assert.equal(run.campaign.hp, 100);
    run.boss.hp = 0;
    run.update(.04);
    const bonus = 60 * (stage.index + 1);
    assert.equal(run.campaign.money, bonus);
    assert(run.clearTime > 0);
    assert.equal(run.hazards.length, 0);
    run.update(.04);
    assert.equal(run.campaign.money, bonus);
  }

  for (const weapon of Object.keys(weapons)) {
    const stage = expeditionStages[0];
    const state = { ...createCampaign(), weapon };
    const run = new StageRun({ getContext() {} }, stage, state);
    const enemy = spawnAmaconda('striped', stage.arena, run.player, 0, 0);
    Object.assign(enemy, { x: run.player.x + 66, y: run.player.y, hp: 100 });
    run.enemies.push(enemy);
    run.update(.02);
    assert.equal(enemy.hp, 100);
    assert.equal(enemy.spine.length, 16);
    const resumed = new StageRun({ getContext() {} }, stage, state);
    resumed.restore(JSON.parse(JSON.stringify(run.snapshot())));
    if (!weapons[weapon].sweep) assert.equal(resumed.strike.target, resumed.enemies[0]);
    for (let frame = 0; frame < 10; frame++) resumed.update(.02);
    assert.equal(resumed.enemies[0].hp, 100 - weapons[weapon].damage);
  }

  // Steer a melee survivor on a loop, then circle the boss. Only spend earned coins.
  for (const seed of [1, 5, 18]) {
    let rand = seed;
    Math.random = () => (rand = rand * 16807 % 2147483647) / 2147483647;
    let state = createCampaign();
    for (const stage of expeditionStages) {
      const run = new StageRun({ getContext() {} }, stage, state);
      let time = 0;

      while (run.campaign.hp && time < 440 && run.clearTime === null) {
        const { player: p, boss } = run;
        const t = time * .76;
        let x = 480 + Math.cos(t) * 194;
        let y = 320 + Math.sin(t) * 125;
        if (boss) {
          const angle = Math.atan2(p.y - boss.y, p.x - boss.x);
          const radial = 103 + (run.weaponMods.range ?? 0) * 50;
          x = boss.x + Math.cos(angle + .7) * radial;
          y = boss.y + Math.sin(angle + .7) * radial;
        }
        run.axes = { x: x - p.x, y: y - p.y };
        if (!boss && !run.player.hurt && run.enemies.some(e => Math.hypot(e.x - p.x, e.y - p.y) < 45)) run.dash();
        if (boss && run.player.hurt === 0 && run.hazards.some(h => h.age > -.13 && h.age < 0)) run.dash();
        if (boss || run.enemies.length > 5) run.playFlute();
        run.update(.04);
        time += .04;
        let pending;
        while ((pending = pendingLevel(run.campaign))) {
          const cards = levelChoices(pending.progress, pending.kind);
          assert.equal(new Set(cards.map(card => card.id)).size, 3);
          const priority = ['power', 'study', 'reach', 'pulse', 'siphon', 'magnet', 'tempo', 'armor', 'fire', 'vigor'];
          const score = c => (c.tier ?? 0) * 20 - (priority.includes(c.id) ? priority.indexOf(c.id) : 12);
          run.applyLevel(pending, cards.sort((a, b) => score(b) - score(a))[0]);
        }
      }
      state = run.campaign;
      assert.equal(run.elapsed, 300);
      assert.equal(run.nextRush, 300);
      assert(state.hp > 0 && run.clearTime !== null && run.boss.hp <= 0);
      console.log('Cleared', seed, stage.id, Math.round(time), 'seconds', state.hp, 'HP');
      for (const id of ['antidote', 'vest', 'boots', 'flute']) while (buySupply(state, id)) {}
    }
  }
}
