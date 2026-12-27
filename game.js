const campaignKey = 'survive-the-amaconda-campaign-v2';
const legacyCampaignKey = 'survive-the-amaconda-campaign-v1';
const views = {
  home: document.querySelector('#home-view'),
  night: document.querySelector('#night-view'),
  shelter: document.querySelector('#shelter-view'),
  defeat: document.querySelector('#defeat-view'),
  practice: document.querySelector('#practice-view'),
};
const homeAction = document.querySelector('#home-action');
const canvas = document.querySelector('#arena');
const pauseAction = document.querySelector('#pause-action');
const pauseOverlay = document.querySelector('#pause-overlay');
const resumeAction = document.querySelector('#resume-action');
const fluteAction = document.querySelector('#flute-action');
const nightHud = {
  number: document.querySelector('#night-number'),
  heading: document.querySelector('#night-heading'),
  health: document.querySelector('#night-health'),
  healthText: document.querySelector('#night-health-text'),
  timer: document.querySelector('#night-timer'),
  cash: document.querySelector('#night-cash'),
  kills: document.querySelector('#night-kills'),
  level: document.querySelector('#night-level'),
  weapon: document.querySelector('#night-weapon'),
  label: document.querySelector('#timer-label'),
  boss: document.querySelector('#boss-label'),
  status: document.querySelector('#boss-status'),
  strip: document.querySelector('#boss-strip'),
  progress: document.querySelector('#boss-progress'),
  dash: document.querySelector('#dash-action'),
};
const shelterHeading = document.querySelector('#shelter-heading');
const shelterMoney = document.querySelector('#shelter-money');
const shelterHealth = document.querySelector('#shelter-health');
const dawnSummary = document.querySelector('#dawn-summary');
const supplyShop = document.querySelector('#supply-shop');
const weaponShop = document.querySelector('#weapon-shop');
const shopNotice = document.querySelector('#shop-notice');
const nextNight = document.querySelector('#next-night');
const retryAction = document.querySelector('#retry-action');
const directions = {
  KeyW: 'up', ArrowUp: 'up', KeyA: 'left', ArrowLeft: 'left',
  KeyS: 'down', ArrowDown: 'down', KeyD: 'right', ArrowRight: 'right',
};
const heldInputs = new Map();
const joystick = document.querySelector('#joystick');
const knob = joystick.querySelector('.stick-knob');
let stick = null;

const newGame = document.querySelector('#new-game');
const saveExit = document.querySelector('#save-exit');
let hasSave = false;
let checkpoint = null;
let persistent = true;
let campaign = readCampaign();
let night = null;
let activeView = 'home';

function readCampaign() {
  try {
    const saved = JSON.parse(localStorage.getItem(campaignKey));
    if (saved?.character && saved.armory && Array.isArray(saved.results) && saved.ownedWeapons?.includes(saved.weapon)
        && weapons[saved.weapon] && Number.isInteger(saved.stage) && saved.stage >= 0
        && saved.stage <= expeditionStages.length) {
      hasSave = true;
      if (saved.checkpoint?.campaign?.stage === saved.stage && saved.stage < expeditionStages.length &&
          Array.isArray(saved.checkpoint.enemies) && saved.checkpoint.player && saved.checkpoint.campaign.hp > 0) {
        checkpoint = saved.checkpoint;
      }
      delete saved.checkpoint;
      return saved;
    }

    const legacy = JSON.parse(localStorage.getItem(legacyCampaignKey));
    if (legacy?.ownedWeapons?.includes(legacy.weapon) && weapons[legacy.weapon]) {
      const migrated = createCampaign();
      migrated.stage = legacy.night > 1 ? 1 : 0;
      migrated.money = legacy.money;
      migrated.ownedWeapons = legacy.ownedWeapons;
      migrated.weapon = legacy.weapon;
      migrated.upgrades = legacy.upgrades;
      migrated.hp = Math.max(1, Math.min(legacy.hp, maxHealth(migrated)));
      migrated.character.xp = legacy.characterXp ?? 0;
      migrated.armory = Object.fromEntries(Object.entries(legacy.weaponXp ?? {}).map(([id, xp]) => [id, createProgress(xp)]));
      hasSave = true;
      return migrated;
    }
  } catch {
    // Some browsers disable storage for local files.
  }
  return createCampaign();
}

function saveCampaign(snapshot = null) {
  checkpoint = snapshot;
  hasSave = true;
  try {
    localStorage.setItem(campaignKey, JSON.stringify({ ...campaign, checkpoint }));
    persistent = true;
  } catch {
    persistent = false;
  }
}

function saveNight() {
  if (!night || night.practice || night.finished || night.campaign.hp <= 0) return;
  const snapshot = night.snapshot();
  if (offeredLevel) snapshot.choices = offeredLevel.choices;
  saveCampaign(snapshot);
}

window.addEventListener('pagehide', saveNight);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) saveNight();
});

function showView(view, focus) {
  activeView = view;
  sound.music(view === 'shelter' || view === 'home' ? view : '');
  if (view === 'home') renderLineup();
  for (const [name, element] of Object.entries(views)) element.hidden = name !== view;
  window.scrollTo(0, 0);
  focus?.focus({ preventScroll: true });
}

function showHome() {
  updateHomeAction();
  showView('home', hasSave ? homeAction : newGame);
}

function updateHomeAction() {
  homeAction.disabled = !hasSave;
  homeAction.className = hasSave ? 'action-primary' : 'action-secondary';
  newGame.className = hasSave ? 'action-secondary' : 'action-primary';
  const stage = expeditionStages[campaign.stage];
  let info = stage ? stage.title + ' · 쉘터' : '캠페인 완료 · 기록 보기';
  if (checkpoint) {
    info = stage.title + ' · ' + (checkpoint.bossIndex >= 0 ? '보스전' :
      '보스까지 ' + timeString(Math.ceil(stage.duration - checkpoint.elapsed)));
  }
  document.querySelector('#save-info').textContent = hasSave
    ? info + (persistent ? '' : ' · 현재 탭에서만 저장됨') : '저장된 진행 상황이 없습니다';
}

function setText(element, text) {
  const value = String(text);
  if (element.textContent !== value) element.textContent = value;
}

function bossCard(stage) {
  const card = document.createElement('article');
  const image = new Image();
  image.src = stage.portrait;
  image.alt = '';
  const copy = document.createElement('div');
  const label = document.createElement('small');
  label.textContent = (campaign.stage > stage.index ? '완료' : stage.label) + ' · ' + stage.title;
  const title = document.createElement('h3');
  title.textContent = stage.boss.name;
  const hint = document.createElement('p');
  hint.textContent = stage.description;
  copy.append(label, title, hint);
  card.style.setProperty('--accent', stage.boss.color);
  card.style.backgroundImage = 'linear-gradient(90deg,#10162080,#101620ed 36%),url("' + stage.image + '")';
  card.append(image, copy);
  return card;
}

function renderLineup() {
  document.querySelector('#boss-lineup').replaceChildren(...expeditionStages.map(stage => {
    const card = bossCard(stage);
    const button = document.createElement('button');
    button.className = 'action-secondary';
    button.textContent = '보스 연습전';
    button.setAttribute('aria-label', stage.boss.name + ' 연습전');
    button.addEventListener('click', () => startNight(stage));
    card.lastElementChild.append(button);
    return card;
  }));
}

function timeString(seconds) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
}

function updateNightHud(current) {
  const state = current.campaign;
  const limit = current.healthLimit;
  if (nightHud.health.max !== limit) nightHud.health.max = limit;
  if (nightHud.health.value !== state.hp) nightHud.health.value = state.hp;
  const remaining = Math.ceil(current.stage.duration - current.elapsed);
  const { boss, stage } = current;

  setText(nightHud.healthText, '체력 ' + state.hp + ' / ' + limit);
  setText(nightHud.label, boss ? '보스전' : '보스까지');
  setText(nightHud.timer, timeString(boss ? Math.floor(boss.time) : remaining));
  setText(nightHud.cash, state.money);
  setText(nightHud.kills, current.kills);
  const weapon = armoryProgress(state);
  setText(nightHud.level, '생존자 Lv. ' + characterLevel(state) + ' · XP ' + state.character.xp + '/' + nextLevelXp('character', state.character.level));
  setText(nightHud.weapon, weapons[state.weapon].name + ' Lv. ' + weapon.level + ' · XP ' + weapon.xp + '/' + nextLevelXp('weapon', weapon.level));
  setText(nightHud.status, boss ? (boss.enraged ? '광폭화 · ' : '') + Math.max(0, Math.ceil(boss.hp)) + ' HP'
    : remaining <= 10 ? '출현 임박' : stage.boss.power);
  const percent = boss ? Math.max(0, boss.hp / stage.boss.hp) : current.progress;
  const value = Math.round(percent * 1000) / 10;
  if (nightHud.progress.value !== value) nightHud.progress.value = value;
  if (boss && !nightHud.strip.classList.contains('active')) {
    nightHud.strip.classList.add('active');
    nightHud.progress.setAttribute('aria-label', '보스 체력');
  }
  if (!current.paused && current.clearTime === null) sound.music(boss ? 'boss' : stage.id);
  const secondsPlayed = current.elapsed + (boss?.time ?? 0);
  if (!current.practice && secondsPlayed >= current.nextSave) {
    current.nextSave = secondsPlayed + 5;
    saveNight();
  }
  nightHud.dash.disabled = current.dashDelay > 0;
  setText(nightHud.dash, current.dashDelay > 0 ? '회피 ' + current.dashDelay.toFixed(1) + '초' : '회피');
  fluteAction.hidden = state.upgrades.flute === 0;
  const fluteCooling = current.fluteDelay > 0;
  fluteAction.disabled = fluteCooling;
  setText(fluteAction, fluteCooling ? '피리 대기 ' + Math.ceil(current.fluteDelay) + '초' : '피리 불기');
}

// Practice uses a separate loadout and never enters the campaign settlement path.
function practiceLoadout(stage) {
  const state = createCampaign();
  state.stage = stage.index;
  state.upgrades = { boots: 2, vest: 2, flute: 2 };
  state.character.effects = { armor: 2, vigor: 2, recovery: 2 };
  state.character.level = 7;
  state.hp = maxHealth(state);
  state.armory.machete = {
    level: 9, xp: 0, spent: [], effects: { power: 2, reach: 2, tempo: 2, fire: 2 },
  };
  return state;
}

function startNight(practice = null, snapshot = null) {
  const stage = practice ?? expeditionStages[campaign.stage];
  if (activeView === 'night' || !stage) return;
  resetMovement();
  pauseOverlay.hidden = true;
  pauseAction.textContent = '일시정지';
  const loadout = practice ? practiceLoadout(stage) : campaign;
  night = new StageRun(canvas, stage, loadout, updateNightHud, finishNight, showLevelChoice);
  if (practice) night.elapsed = stage.duration;
  night.practice = Boolean(practice);
  if (snapshot) night.restore(snapshot);
  night.nextSave = night.elapsed + (night.boss?.time ?? 0) + 5;
  saveExit.hidden = night.practice;
  document.querySelector('#retreat').textContent = practice ? '연습 종료' : '쉘터로 철수';
  nightHud.number.textContent = practice ? '연습전 · 기록 미저장' : '스테이지 ' + (stage.index + 1) + ' / ' + expeditionStages.length + ' · 밤';
  nightHud.heading.textContent = stage.title;
  sound.play('start');
  nightHud.strip.classList.remove('active');
  nightHud.progress.setAttribute('aria-label', '보스 등장까지 진행도');
  nightHud.boss.textContent = stage.boss.name;
  document.querySelector('#boss-icon').src = stage.portrait;
  document.querySelector('#pause-hint').textContent = stage.description;
  canvas.setAttribute('aria-label', stage.title + ' 전투 구역');
  showView('night', canvas);
  if (practice) night.update(0);
  if (!practice && !snapshot) saveNight();
  if (snapshot && night.clearTime === null) {
    night.paused = true;
    night.render();
    const pending = pendingLevel(night.campaign);
    if (pending) showLevelChoice(night, pending, false, snapshot.choices);
    else setPause(true);
  } else night.start();
}

function finishNight(survived, completed) {
  resetMovement();
  night = null;
  if (completed.practice) {
    const stage = completed.stage;
    if (!survived) sound.play('defeat');
    const again = document.querySelector('#practice-again');
    again.onclick = () => startNight(stage);
    views.practice.style.setProperty('--defeat-art', 'url("' + stage.image + '")');
    document.querySelector('#practice-heading').textContent = stage.boss.name + (survived ? ' 격파!' : ' 도전 실패');
    document.querySelector('#practice-summary').textContent = '전투 ' + timeString(Math.ceil(completed.boss.time)) +
      ' · 보스 남은 체력 ' + Math.max(0, Math.ceil(completed.boss.hp)) + ' · 캠페인에는 반영되지 않습니다.';
    showView('practice', again);
    return;
  }
  if (survived) {
    const earned = completed.campaign.money - completed.startingMoney;
    campaign = completed.campaign;
    campaign.results.push({ stage: completed.stage.index, kills: completed.kills, earned, bossTime: Math.ceil(completed.boss.time) });
    campaign.stage += 1;
    saveCampaign();
    if (campaign.stage === expeditionStages.length) {
      openShelter();
    } else {
      openShelter(completed.stage.boss.name + ' 격파', '아마콘다 ' + completed.kills +
         '마리 처치 · 보스전 ' + timeString(Math.ceil(completed.boss.time)) + ' · 이번 밤에 ' + earned + ' 코인 획득');
    }
    return;
  }

  saveCampaign();
  sound.play('defeat');
  document.querySelector('#defeat-location').textContent = completed.stage.title + (completed.boss ?
    ' · ' + completed.stage.boss.name + ' 남은 체력 ' + Math.ceil(completed.boss.hp / completed.stage.boss.hp * 100) + '%' : '');
  views.defeat.style.setProperty('--defeat-art', 'url("' + completed.stage.image + '")');
  document.querySelector('#defeat-summary').textContent =
    '아마콘다 ' + completed.kills + '마리 처치 · 마지막 쉘터 상태에서 다시 도전할 수 있습니다.';
  showView('defeat', retryAction);
}

function openShelter(heading = '쉘터 보급', summary = '장비를 정비하고 다음 밤을 준비하세요.') {
  if (campaign.stage === expeditionStages.length) {
    heading = '세 도시의 새벽';
    const totals = campaign.results.reduce((sum, result) => ({
      kills: sum.kills + result.kills,
      coins: sum.coins + result.earned,
    }), { kills: 0, coins: 0 });
    summary = '캠페인 완료 · 총 처치 ' + totals.kills + '마리 · 획득 ' + totals.coins + ' 코인';
  }
  shelterHeading.textContent = heading;
  dawnSummary.textContent = summary;
  shopNotice.textContent = '';
  renderShelter();
  showView('shelter', nextNight);
}

function createShopCard(id, folder, name, details, action, disabled, artwork = id) {
  const card = document.createElement('article');
  card.className = 'shop-card';

  const image = document.createElement('img');
  image.alt = '';
  image.src = './assets/' + folder + '/' + artwork + '.png';

  const title = document.createElement('h3');
  title.textContent = name;
  const description = document.createElement('p');
  description.textContent = details;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'action-secondary';
  button.dataset.shopGroup = folder;
  button.dataset.shopId = id;
  button.textContent = action;
  button.setAttribute('aria-label', name + ' ' + action);
  button.disabled = disabled;
  card.append(image, title, description, button);
  return card;
}

function renderShelter() {
  shelterMoney.textContent = campaign.money + ' 코인';
  shelterHealth.textContent = '체력 ' + campaign.hp + ' / ' + maxHealth(campaign);
  const stage = expeditionStages[campaign.stage];
  const briefing = document.querySelector('#briefing');
  briefing.replaceChildren();
  if (stage) briefing.append(bossCard(stage));
  else {
    for (const result of campaign.results) {
      const card = bossCard(expeditionStages[result.stage]);
      card.querySelector('p').textContent = result.kills + '마리 처치 · ' + result.earned + ' 코인' +
        (result.bossTime ? ' · 보스전 ' + timeString(result.bossTime) : '');
      briefing.append(card);
    }
  }
  for (const el of views.shelter.querySelectorAll('.shop-section')) el.hidden = !stage;
  const sets = activeSets(campaign.upgrades);
  document.querySelector('#set-list').replaceChildren(...Object.entries(equipmentSets).map(([id, set]) => {
    const el = document.createElement('div');
    const title = document.createElement('strong');
    title.textContent = set.name + (sets.includes(id) ? ' · 발동 중' : '');
    el.classList.toggle('ready', sets.includes(id));
    const recipe = document.createElement('small');
    recipe.textContent = set.needs.map(key => supplies[key].name + ' Lv.2').join(' + ');
    el.append(title, recipe, document.createTextNode(set.description));
    return el;
  }));
  nextNight.textContent = stage ? (stage.index + 1) + '스테이지 · ' + stage.title : '새 캠페인 시작';
  shelterGrowth.replaceChildren(
    growthCatalog('character', campaign.character, '캐릭터'),
    growthCatalog('weapon', armoryProgress(campaign), weapons[campaign.weapon].name),
  );

  supplyShop.replaceChildren(...Object.entries(supplies).map(([id, item]) => {
    const level = campaign.upgrades[id] ?? 0;
    const price = supplyPrice(campaign, id);
    const maxed = level >= maxUpgradeLevel;
    const full = id === 'antidote' && campaign.hp >= maxHealth(campaign);
    const purchase = (level ? '강화' : '구매') + ' · ' + price + ' 코인';
    const action = maxed ? '최대 강화' : full ? '체력이 가득 참' : purchase;
    const description = (id === 'antidote' ? '' : 'Lv. ' + level + ' · ') + item.description;

    return createShopCard(id, 'items', item.name, description, action,
      maxed || full || campaign.money < price, item.image);
  }));

  weaponShop.replaceChildren(...Object.entries(weapons).map(([id, weapon]) => {
    const equipped = campaign.weapon === id;
    const owned = campaign.ownedWeapons.includes(id);
    const description = weapon.type + ' · 피해 ' + weaponDamage(campaign, id) +
      ' · Lv. ' + weaponLevel(campaign, id);
    const action = equipped ? '장착 중' : owned ? '장착' : '구매 후 장착 · ' + weapon.price + ' 코인';
    return createShopCard(id, 'weapons', weapon.name, description, action, equipped || (!owned && campaign.money < weapon.price));
  }));
}

function equipWeapon(id) {
  const weapon = weapons[id];
  if (!campaign.ownedWeapons.includes(id)) {
    if (campaign.money < weapon.price) return false;
    campaign.money -= weapon.price;
    campaign.ownedWeapons.push(id);
  }
  campaign.weapon = id;
  return true;
}

views.shelter.addEventListener('click', event => {
  const button = event.target.closest('[data-shop-id]');
  if (!button || button.disabled) return;
  const { shopGroup, shopId: id } = button.dataset;
  const buyingSupply = shopGroup === 'items';
  const updated = buyingSupply ? buySupply(campaign, id) : equipWeapon(id);
  if (!updated) return;

  sound.play('buy');
  saveCampaign();
  renderShelter();
  shopNotice.textContent = buyingSupply ? supplies[id].name + ' · 보급 완료' : weapons[id].name + ' 장착 완료';
  const replacement = views.shelter.querySelector('[data-shop-id="' + id + '"]');
  (replacement.disabled ? nextNight : replacement).focus({ preventScroll: true });
});

function resetMovement() {
  heldInputs.clear();
  releaseStick();
}

function updateMovement() {
  if (!night || stick) return;
  const active = new Set(heldInputs.values());
  night.axes.x = Number(active.has('right')) - Number(active.has('left'));
  night.axes.y = Number(active.has('down')) - Number(active.has('up'));
}

function setPause(paused) {
  if (!night || activeView !== 'night' || effectDialog.open) return;
  if (night.clearTime !== null && paused) return;
  resetMovement();
  night.setPaused(paused);
  sound.music(paused || night.clearTime !== null ? '' : night.boss ? 'boss' : night.stage.id);
  if (paused) saveNight();
  pauseOverlay.hidden = !paused;
  pauseAction.textContent = paused ? '계속하기' : '일시정지';
  (paused ? resumeAction : canvas).focus({ preventScroll: true });
}

renderLineup();
function refreshSoundButtons() {
  for (const button of document.querySelectorAll('[data-audio], [data-music]')) {
    const music = button.hasAttribute('data-music');
    const enabled = music ? sound.musicEnabled : sound.enabled;
    button.textContent = (music ? '음악' : '효과음') + (enabled ? ' 켬' : ' 끔');
    button.setAttribute('aria-pressed', String(enabled));
  }
}
refreshSoundButtons();
document.addEventListener('click', event => {
  const toggle = event.target.closest('[data-audio], [data-music]');
  if (toggle) {
    sound.toggle(toggle.hasAttribute('data-music'));
    refreshSoundButtons();
  } else sound.unlock();
}, true);
document.addEventListener('keydown', sound.unlock, { once: true });

// Browsers may omit click for a second finger while the joystick is held.
function bindAction(button, action) {
  button.addEventListener('pointerdown', event => {
    if (!button.disabled && event.pointerType === 'touch') action();
  });
  button.addEventListener('click', event => {
    if (event.pointerType !== 'touch') action();
  });
}
bindAction(nightHud.dash, () => night?.dash());
bindAction(fluteAction, () => night?.playFlute());
views.night.addEventListener('click', event => {
  if (event.target.closest('button') && night && !night.paused) canvas.focus({ preventScroll: true });
});
saveExit.addEventListener('click', () => {
  if (!night?.paused || night.practice) return;
  saveNight();
  night = null;
  showHome();
});
document.querySelector('#retreat').addEventListener('click', () => {
  if (night?.paused && night.practice) {
    night = null;
    showHome();
    return;
  }
  if (!night?.paused || !window.confirm('이번 밤의 보상과 성장을 포기하고 쉘터로 돌아갈까요?')) return;
  night = null;
  saveCampaign();
  openShelter();
});

updateHomeAction();
homeAction.addEventListener('click', () => {
  if (checkpoint) startNight(null, checkpoint);
  else if (hasSave) openShelter();
});

function startNewCampaign() {
  if (hasSave && !window.confirm('저장된 진행 상황과 기록을 지우고 첫째 밤부터 다시 시작할까요?')) return;
  campaign = createCampaign();
  startNight();
}
newGame.addEventListener('click', startNewCampaign);
nextNight.addEventListener('click', () => {
  if (campaign.stage === expeditionStages.length) startNewCampaign();
  else startNight();
});
retryAction.addEventListener('click', () => startNight());
pauseAction.addEventListener('click', () => setPause(!night?.paused));
resumeAction.addEventListener('click', () => setPause(false));
document.querySelector('#defeat-shelter').addEventListener('click', () => openShelter());

for (const button of document.querySelectorAll('[data-home]')) button.addEventListener('click', showHome);

document.addEventListener('keydown', event => {
  if (activeView !== 'night' || !night || event.ctrlKey || event.altKey || event.metaKey) return;
  if (effectDialog.open) {
    const key = Number(event.key);
    if (!event.repeat && Number.isInteger(key) && key >= 1 && key <= 3) {
      event.preventDefault();
      selectLevel(key - 1);
    }
    return;
  }
  if (event.code === 'Escape' && !event.repeat) setPause(!night.paused);
  if (night.paused) return;
  if (event.code === 'Space' && event.target.tagName !== 'BUTTON') {
    event.preventDefault();
    if (!event.repeat) night.dash();
  }
  if (event.code === 'KeyF' && !event.repeat) night.playFlute();
  if (!directions[event.code]) return;
  event.preventDefault();
  heldInputs.set(event.code, directions[event.code]);
  updateMovement();
});
document.addEventListener('keyup', event => {
  if (heldInputs.delete(event.code)) updateMovement();
});
window.addEventListener('blur', () => setPause(true));
document.addEventListener('visibilitychange', () => {
  if (document.hidden) setPause(true);
});

function releaseStick() {
  if (stick) {
    const { target, id } = stick;
    stick = null;
    if (target.hasPointerCapture(id)) target.releasePointerCapture(id);
    knob.style.transform = '';
    joystick.classList.remove('active');
  }
  updateMovement();
}

function steer(event) {
  if (event.pointerId !== stick?.id || !night || night.paused) return;
  const dx = event.clientX - stick.x;
  const dy = event.clientY - stick.y;
  const distance = Math.hypot(dx, dy);
  const scale = distance < 5 ? 0 : 1 / Math.max(distance, stick.radius);
  night.axes.x = dx * scale;
  night.axes.y = dy * scale;
  if (stick.target === joystick) {
    const x = night.axes.x * stick.radius;
    const y = night.axes.y * stick.radius;
    knob.style.transform = 'translate(' + x + 'px, ' + y + 'px)';
  } else if (distance > 44) {
    stick.x = event.clientX - 44 * dx / distance;
    stick.y = event.clientY - 44 * dy / distance;
  }
}

for (const target of [joystick, canvas]) {
  target.addEventListener('pointerdown', event => {
    if (!night || night.paused || stick || event.button !== 0) return;
    // Touch gestures on the arena are reserved for page scrolling.
    if (target === canvas && event.pointerType === 'touch') return;
    event.preventDefault();
    const id = event.pointerId;
    target.setPointerCapture(id);
    if (target === joystick) {
      const rect = joystick.getBoundingClientRect();
      const radius = (joystick.clientWidth - knob.offsetWidth) / 2;
      stick = { target, id, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, radius };
      joystick.classList.add('active');
    } else {
      stick = { target, id, x: event.clientX, y: event.clientY, radius: 32 };
    }
    steer(event);
  });
  target.addEventListener('pointermove', steer);
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    target.addEventListener(name, event => {
      if (event.pointerId === stick?.id) releaseStick();
    });
  }
}
