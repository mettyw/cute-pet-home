import type { EngineState } from '../engine/types';
import { translate, type Language } from '../i18n';

export function renderHud(
  root: HTMLElement,
  state: EngineState,
  onRenamePet: () => void,
  onLanguageChange: (language: Language) => void,
  language: Language,
): void {
  root.innerHTML = '';

  const coins = document.createElement('div');
  coins.className = 'coins';
  coins.textContent = `🪙 ${state.coins}`;
  root.appendChild(coins);

  // The pet's name sits centered in the HUD row, keeping the room's lower
  // area free for play. Tapping it renames the pet.
  if (state.stage === 'grown') {
    if (state.petName) {
      const nameLabel = document.createElement('button');
      nameLabel.className = 'pet-name';
      nameLabel.dataset.testid = 'pet-name';
      nameLabel.title = translate(language, 'renameKitten');
      nameLabel.addEventListener('click', onRenamePet);
      nameLabel.textContent = state.petName;
      root.appendChild(nameLabel);
    } else {
      const nameButton = document.createElement('button');
      nameButton.className = 'name-button';
      nameButton.textContent = translate(language, 'nameKitten');
      nameButton.dataset.testid = 'name-kitten';
      nameButton.addEventListener('click', onRenamePet);
      root.appendChild(nameButton);
    }
  }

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
    button.dataset.language = value;
    button.title = translate(language, key);
    button.setAttribute('aria-label', translate(language, key));
    button.setAttribute('aria-pressed', String(language === value));
    button.innerHTML = `<img src="assets/icons/${flag}.svg" alt="" />`;
    button.addEventListener('click', () => onLanguageChange(value));
    languageSelector.appendChild(button);
  }
  root.appendChild(languageSelector);
}
