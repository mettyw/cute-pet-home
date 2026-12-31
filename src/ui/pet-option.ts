import { displayPetName, petDefinition } from '../engine/pet';
import type { Config, PetState } from '../engine/types';
import type { Language } from '../i18n';
import { applyPetSprite } from './pet-coat';
import type { PetViews } from './room';

export interface PetOptionOptions {
  /** Prefix for the option's test hooks, e.g. `exchange` or `whistle`. */
  testIdPrefix: 'exchange' | 'whistle';
  pet: PetState;
  config: Config;
  petViews: PetViews;
  language: Language;
  /** Visible Pet name; defaults to the Pet's display name. */
  name?: string;
  /** Explicit accessible name; defaults to the visible name and species. */
  ariaLabel?: string;
  onClick: () => void;
}

/** Builds a full-width picture button for a Pet chooser list. */
export function createPetOption(options: PetOptionOptions): HTMLButtonElement {
  const { pet, config, petViews, language, onClick } = options;
  const species = petDefinition(config, pet).displayName[language];
  const name = options.name ?? displayPetName(pet.name);

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pet-option';
  button.dataset.testid = `${options.testIdPrefix}-pet`;
  button.dataset.pet = pet.definitionId;
  button.dataset.petId = pet.id;
  if (options.ariaLabel) button.setAttribute('aria-label', options.ariaLabel);

  const petView = petViews[pet.definitionId];
  if (petView) {
    const avatar = document.createElement('span');
    avatar.className = 'pet pet-option-avatar';
    avatar.dataset.testid = `${options.testIdPrefix}-pet-avatar`;
    avatar.dataset.pet = pet.definitionId;
    avatar.dataset.petId = pet.id;
    avatar.dataset.expression = 'neutral';
    avatar.setAttribute('aria-hidden', 'true');
    applyPetSprite(avatar, pet.coat, petView, petView.spriteSvg);
    button.appendChild(avatar);
  }

  const info = document.createElement('span');
  info.className = 'pet-option-info';
  const nameLabel = document.createElement('span');
  nameLabel.className = 'pet-option-name';
  nameLabel.textContent = name;
  const speciesLabel = document.createElement('span');
  speciesLabel.className = 'pet-option-species';
  speciesLabel.textContent = species;
  info.append(nameLabel, speciesLabel);
  button.appendChild(info);

  button.addEventListener('click', onClick);
  return button;
}
