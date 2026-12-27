const scenePicker = document.querySelector('#scene-picker');
const sceneCopy = document.querySelector('.hero-copy');
const sceneArt = document.querySelector('#scene-art');
const sceneTitle = document.querySelector('#scene-title');
const sceneLabel = document.querySelector('#scene-label');
const sceneDescription = document.querySelector('#scene-description');
const titleText = [...sceneTitle.childNodes];

function showScene(scene, button) {
  sceneArt.src = scene.image;
  sceneArt.alt = scene.alt;
  sceneCopy.classList.toggle('is-location', !scene.isTitle);
  sceneLabel.hidden = !scene.label;
  sceneLabel.textContent = scene.label ?? '';
  sceneTitle.replaceChildren(...(scene.isTitle ? titleText : [scene.title]));
  sceneDescription.textContent = scene.description;

  scenePicker.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
  button.setAttribute('aria-pressed', 'true');
}

for (const scene of artScenes) {
  const button = document.createElement('button');
  const thumbnail = document.createElement('img');
  const label = document.createElement('span');

  button.type = 'button';
  button.setAttribute('aria-controls', 'scene-preview');
  button.setAttribute('aria-pressed', String(Boolean(scene.isTitle)));
  thumbnail.src = scene.image;
  thumbnail.alt = '';
  thumbnail.loading = 'lazy';
  label.textContent = scene.menuText ?? scene.title;

  button.append(thumbnail, label);
  button.addEventListener('click', () => showScene(scene, button));
  scenePicker.append(button);
}
