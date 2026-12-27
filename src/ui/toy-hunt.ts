import { findToy } from '../engine/minigame';
import type { EngineState } from '../engine/types';
import { getToyName, translate, type Language } from '../i18n';

export function renderToyHunt(
  root: HTMLElement,
  state: EngineState,
  onFound: () => void,
  onLeave: () => void,
  language: Language,
): void {
  const round = state.minigame;
  if (!round || round.kind !== 'toy-hunt') return;

  root.innerHTML = '';

  const wrap = document.createElement('div');
  wrap.className = 'minigame';

  const title = document.createElement('h2');
  title.textContent = translate(language, 'huntTitle');
  wrap.appendChild(title);

  const clues = document.createElement('div');
  clues.className = 'hunt-clues';
  clues.dataset.testid = 'hunt-clues';
  for (const toy of round.toys) {
    const clue = document.createElement('img');
    clue.src = `assets/toys/${toy.id}.svg`;
    clue.alt = getToyName(language, toy.id);
    clue.className = 'clue';
    clue.dataset.testid = `clue-${toy.id}`;
    if (round.found.includes(toy.id)) clue.dataset.state = 'found';
    clues.appendChild(clue);
  }
  wrap.appendChild(clues);

  const scene = document.createElement('div');
  scene.className = 'hunt-scene';
  scene.dataset.testid = 'hunt-scene';

  for (const toy of round.toys) {
    const el = document.createElement('button');
    el.className = 'hunt-toy';
    el.dataset.testid = `hunt-toy-${toy.id}`;
    el.style.left = `${toy.x}%`;
    el.style.top = `${toy.y}%`;
    el.setAttribute('aria-label', `${translate(language, 'huntTitle')}: ${getToyName(language, toy.id)}`);
    const img = document.createElement('img');
    img.src = `assets/toys/${toy.id}.svg`;
    img.alt = '';
    el.appendChild(img);
    if (round.found.includes(toy.id)) el.dataset.state = 'found';
    el.addEventListener('click', () => {
      findToy(state, toy.id);
      onFound();
    });
    scene.appendChild(el);
  }

  wrap.appendChild(scene);

  const leave = document.createElement('button');
  leave.className = 'leave-button';
  leave.textContent = translate(language, 'backToRoom');
  leave.dataset.testid = 'leave-minigame';
  leave.addEventListener('click', onLeave);
  wrap.appendChild(leave);

  root.appendChild(wrap);
}
