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

  // The language selector sits at the top right of the HUD row.
  const languageSelector = document.createElement('label');
  languageSelector.className = 'language-selector';
  languageSelector.dataset.testid = 'language-selector';
  // The visible text is just the dropdown so the selector stays compact on
  // phones; the label text remains available to assistive tech.
  languageSelector.setAttribute('aria-label', translate(language, 'languageLabel'));

  const languageSelect = document.createElement('select');
  languageSelect.dataset.testid = 'language-select';
  for (const [value, key] of [
    ['de', 'languageGerman'],
    ['en', 'languageEnglish'],
  ] as const) {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = translate(language, key);
    option.selected = language === value;
    languageSelect.appendChild(option);
  }
  languageSelect.addEventListener('change', () => {
    onLanguageChange(languageSelect.value === 'en' ? 'en' : 'de');
  });
  languageSelector.appendChild(languageSelect);
  root.appendChild(languageSelector);
}
