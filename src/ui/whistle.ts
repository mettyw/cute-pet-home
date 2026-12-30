import { displayPetName, grownPets, petDefinition } from '../engine/pet';
import type { Config, EngineState } from '../engine/types';
import { translate, type Language } from '../i18n';
import { renderDialogLayout } from './dialog-layout';
import { applyPetSprite } from './pet-coat';
import type { PetViews } from './room';

export interface WhistleHandlers {
  onLeave: () => void;
  onCallPet: (petId: string) => void;
}

export function renderWhistle(
  root: HTMLElement,
  state: EngineState,
  config: Config,
  petViews: PetViews,
  handlers: WhistleHandlers,
  language: Language,
): void {
  const { content } = renderDialogLayout(root, {
    language,
    title: translate(language, 'whistleTitle'),
    leaveTestId: 'leave-whistle',
    onLeave: handlers.onLeave,
  });

  const panel = document.createElement('div');
  panel.className = 'whistle-content';
  content.appendChild(panel);

  const list = document.createElement('div');
  list.className = 'whistle-pet-list';
  panel.appendChild(list);

  for (const pet of grownPets(state)) {
    const species = petDefinition(config, pet).displayName[language];
    const name = displayPetName(pet.name) || species;
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'whistle-pet';
    button.dataset.testid = 'whistle-pet';
    button.dataset.pet = pet.id;
    button.setAttribute('aria-label', `${name}, ${species}`);

    const petView = petViews[pet.id];
    if (petView) {
      const avatar = document.createElement('span');
      avatar.className = 'pet whistle-pet-avatar';
      avatar.dataset.testid = 'whistle-pet-avatar';
      avatar.dataset.pet = pet.id;
      avatar.dataset.expression = 'neutral';
      avatar.setAttribute('aria-hidden', 'true');
      applyPetSprite(avatar, pet.coat, petView, petView.spriteSvg);
      button.appendChild(avatar);
    }

    const info = document.createElement('span');
    info.className = 'whistle-pet-info';
    const nameLabel = document.createElement('span');
    nameLabel.className = 'whistle-pet-name';
    nameLabel.textContent = name;
    const speciesLabel = document.createElement('span');
    speciesLabel.className = 'whistle-pet-species';
    speciesLabel.textContent = species;
    info.append(nameLabel, speciesLabel);
    button.appendChild(info);

    button.addEventListener('click', () => handlers.onCallPet(pet.id));
    list.appendChild(button);
  }
}
