import { grownPets } from '../engine/pet';
import type { EngineState, PetState } from '../engine/types';
import { translate, type Language } from '../i18n';

export function renderHud(
  root: HTMLElement,
  state: EngineState,
  onRenamePet: (pet: PetState) => void,
  onLanguageChange: (language: Language) => void,
  language: Language,
): void {
  root.innerHTML = '';

  const coins = document.createElement('div');
  coins.className = 'coins';
  coins.textContent = `🪙 ${state.coins}`;
  root.appendChild(coins);

  // Every Grown Pet's name sits centered in the HUD row, keeping the room's
  // lower area free for play. Tapping a name renames that Pet.
  const names = document.createElement('div');
  names.className = 'pet-names';
  for (const pet of grownPets(state)) {
    if (pet.name) {
      const nameLabel = document.createElement('button');
      nameLabel.className = 'pet-name';
      nameLabel.dataset.testid = 'pet-name';
      nameLabel.dataset.pet = pet.id;
      nameLabel.title = translate(language, 'renamePet');
      nameLabel.addEventListener('click', () => onRenamePet(pet));
      nameLabel.textContent = pet.name;
      names.appendChild(nameLabel);
    } else {
      const nameButton = document.createElement('button');
      nameButton.className = 'name-button';
      nameButton.textContent = translate(language, 'namePet');
      nameButton.dataset.testid = 'name-pet';
      nameButton.dataset.pet = pet.id;
      nameButton.addEventListener('click', () => onRenamePet(pet));
      names.appendChild(nameButton);
    }
  }
  if (names.childElementCount > 0) root.appendChild(names);

  // The language selector sits at the top right of the HUD row. Flag icons
  // keep it compact on phones; the language names remain available to
  // assistive tech.
  const languageSelector = document.createElement('div');
  languageSelector.className = 'language-selector';
  languageSelector.dataset.testid = 'language-selector';
  languageSelector.setAttribute('role', 'group');
  languageSelector.setAttribute('aria-label', translate(language, 'languageLabel'));

  for (const [value, key, flag] of [
    ['de', 'languageGerman', 'flag-de'],
    ['en', 'languageEnglish', 'flag-en'],
  ] as const) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'language-option';
    button.dataset.testid = `language-${value}`;
    button.title = translate(language, key);
    button.setAttribute('aria-label', translate(language, key));
    button.setAttribute('aria-pressed', String(language === value));
    button.innerHTML = `<img src="assets/icons/${flag}.svg" alt="" />`;
    button.addEventListener('click', () => onLanguageChange(value));
    languageSelector.appendChild(button);
  }
  root.appendChild(languageSelector);
}
