import { displayPetName, grownPets, petDefinition } from '../engine/pet';
import type { Config, EngineState } from '../engine/types';
import { translate, type Language } from '../i18n';
import { renderDialogLayout } from './dialog-layout';
import { createPetOption } from './pet-option';
import type { PetViews } from './room';

export interface WhistleHandlers {
  onLeave: () => void;
  onCallPet: (petId: string) => void;
  onCallAllPets: () => void;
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
  list.className = 'pet-option-list';
  panel.appendChild(list);

  for (const pet of grownPets(state)) {
    const species = petDefinition(config, pet).displayName[language];
    const name = displayPetName(pet.name) || species;
    list.appendChild(
      createPetOption({
        testIdPrefix: 'whistle',
        pet,
        config,
        petViews,
        language,
        name,
        ariaLabel: `${name}, ${species}`,
        onClick: () => handlers.onCallPet(pet.id),
      }),
    );
  }

  const callAll = document.createElement('button');
  callAll.type = 'button';
  callAll.className = 'pet-option whistle-call-all';
  callAll.dataset.testid = 'whistle-call-all';
  callAll.textContent = translate(language, 'whistleCallAll');
  callAll.setAttribute('aria-label', translate(language, 'whistleCallAll'));
  callAll.setAttribute('title', translate(language, 'whistleCallAll'));
  callAll.addEventListener('click', () => {
    handlers.onCallAllPets();
  });
  panel.appendChild(callAll);
}
