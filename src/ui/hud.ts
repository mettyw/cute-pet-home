import type { EngineState } from '../engine/types';
import { translate, type Language } from '../i18n';

export function renderHud(
  root: HTMLElement,
  state: EngineState,
  onRenamePet: () => void,
  language: Language,
): void {
  root.innerHTML = '';

  const coins = document.createElement('div');
  coins.className = 'coins';
  coins.textContent = `🪙 ${state.coins}`;
  root.appendChild(coins);

  // The pet's name lives in the HUD row next to the coins, keeping the room's
  // lower area free for play. Tapping it renames the pet.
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
}
