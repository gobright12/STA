const effectDialog = document.querySelector('#level-dialog');
const levelHeading = document.querySelector('#level-heading');
const effectButtons = document.querySelector('#level-choices');
const levelGuide = document.querySelector('#level-guide');
const shelterGrowth = document.querySelector('#shelter-growth');
const reroll = document.querySelector('#reroll');
let offeredLevel = null;

function growthCatalog(kind, progress, title) {
  const catalog = effectCatalogs[kind];
  const section = document.createElement('section');
  const heading = document.createElement('h3');
  heading.textContent = title;
  const owned = document.createElement('p');
  const abilities = Object.entries(progress.effects).map(([id, rank]) =>
    catalog[id].name + ' ' + rank + '/' + effectCap + (progress.spent.includes(id) ? ' (계승)' : ''));
  owned.textContent = abilities.length ? abilities.join(' · ') : '보유 능력 없음';

  const recipes = document.createElement('ul');
  for (const [id, effect] of Object.entries(catalog)) {
    if (!effect.needs) continue;
    const row = document.createElement('li');
    const name = document.createElement('strong');
    name.textContent = effect.tier + '단계 · ' + effect.name;
    const materials = effect.needs.map(key => {
      const status = progress.spent.includes(key) ? '계승됨' : (progress.effects[key] ?? 0) + '/' + effectCap;
      return catalog[key].name + ' (' + status + ')';
    });
    const ready = effect.needs.every(key => !progress.spent.includes(key) && progress.effects[key] === effectCap);
    if (ready) row.className = 'ready';
    row.append(name, document.createTextNode(' — ' + (progress.effects[id] ? '해금 완료' : materials.join(' + '))));
    const detail = document.createElement('small');
    detail.textContent = (ready ? '진화 가능 · ' : '') + effect.description;
    row.append(detail);
    recipes.append(row);
  }
  section.append(heading, owned, recipes);
  return section;
}

function showLevelChoice(current, pending, redraw = false, previous = null) {
  if (!redraw) {
    sound.music('');
    sound.play('level');
  }
  heldInputs.clear();
  updateMovement();
  const weapon = current.campaign.weapon;
  const title = pending.kind === 'character' ? '캐릭터' : weapons[weapon].name;
  const catalog = effectCatalogs[pending.kind];
  let choices = previous ?? levelChoices(pending.progress, pending.kind);
  const sameCards = () => choices.every(card => offeredLevel.choices.some(previous => previous.id === card.id));
  if (redraw) {
    for (let i = 0; i < 24 && sameCards(); i++) choices = levelChoices(pending.progress, pending.kind);
    if (sameCards()) {
      reroll.disabled = true;
      reroll.textContent = '다른 선택지가 없습니다';
      return;
    }
    current.rerolls--;
    sound.play('buy');
  }
  reroll.disabled = !current.rerolls;
  reroll.textContent = '다시 뽑기 · 이번 밤 ' + current.rerolls + '회 남음';
  offeredLevel = { pending, choices };
  saveNight();
  levelHeading.textContent = title + ' Lv. ' + (pending.progress.level + 1);
  effectButtons.replaceChildren(...choices.map((effect, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.choice = index;
    const status = document.createElement('small');
    status.textContent = (index + 1) + ' · ' + (effect.tier ? effect.tier + '단계 진화' : effect.rank ? '기본 능력' : '즉시 보상');
    const name = document.createElement('strong');
    name.textContent = effect.name + (effect.rank ? ' ' + effect.rank + '/' + effectCap : '');
    const description = document.createElement('span');
    description.textContent = effect.description;
    button.append(status, name, description);
    const path = document.createElement('small');
    if (effect.tier) button.dataset.tier = effect.tier;
    if (effect.needs && effect.rank === 1) {
      path.textContent = '계승 · ' + effect.needs.map(id => catalog[id].name).join(' + ');
    } else {
      const routes = Object.values(catalog).filter(recipe => recipe.needs?.includes(effect.id)
        && !recipe.needs.some(key => pending.progress.spent.includes(key)));
      if (routes.length) path.textContent = '→ ' + routes.map(recipe => recipe.name).join(' / ');
    }
    if (path.textContent) button.append(path);
    return button;
  }));
  levelGuide.replaceChildren(growthCatalog(pending.kind, pending.progress, title));
  effectDialog.querySelector('details').open = false;
  if (!effectDialog.open) effectDialog.showModal();
  effectButtons.firstElementChild.focus();
}

function selectLevel(index) {
  if (!offeredLevel || !night || !offeredLevel.choices[index]) return;
  const { pending, choices } = offeredLevel;
  offeredLevel = null;
  sound.play(choices[index].tier ? 'evolve' : 'buy');
  night.applyLevel(pending, choices[index]);
  const next = pendingLevel(night.campaign);
  if (next) {
    showLevelChoice(night, next);
    return;
  }
  effectDialog.close();
  saveNight();
  night.render();
  setPause(document.hidden);
}

effectDialog.addEventListener('cancel', event => event.preventDefault());
effectButtons.addEventListener('click', event => {
  const button = event.target.closest('[data-choice]');
  if (button) selectLevel(Number(button.dataset.choice));
});

reroll.addEventListener('click', () => {
  if (offeredLevel && night?.rerolls) showLevelChoice(night, offeredLevel.pending, true);
});
