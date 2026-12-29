import { displayPetName, grownPets } from '../engine/pet';
import type { EngineState, PetState } from '../engine/types';
import { translate, type Language } from '../i18n';

export function renderHud(
  root: HTMLElement,
  state: EngineState,
  onRenamePet: (pet: PetState) => void,
  onOpenSettings: () => void,
  language: Language,
): void {
  root.innerHTML = '';

  // Coins and cookies sit together at the left of the HUD row.
  const counters = document.createElement('div');
  counters.className = 'hud-counters';
  root.appendChild(counters);

  const coins = document.createElement('div');
  coins.className = 'coins';
  coins.textContent = `🪙 ${state.coins}`;
  counters.appendChild(coins);

  const cookies = document.createElement('div');
  cookies.className = 'cookies';
  cookies.dataset.testid = 'cookie-indicator';
  cookies.setAttribute('role', 'img');
  cookies.textContent = `🍪 ${state.cookies}`;
  cookies.setAttribute('aria-label', `${translate(language, 'cookies')}: ${state.cookies}`);
  counters.appendChild(cookies);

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
      nameLabel.textContent = displayPetName(pet.name);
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

  // The hamburger settings icon is anchored at the right of the HUD row.
  const settingsButton = document.createElement('button');
  settingsButton.type = 'button';
  settingsButton.className = 'settings-button';
  settingsButton.dataset.testid = 'open-settings';
  settingsButton.title = translate(language, 'settings');
  settingsButton.setAttribute('aria-label', translate(language, 'settings'));
  settingsButton.setAttribute('aria-haspopup', 'dialog');
  settingsButton.innerHTML = '<img src="assets/icons/settings.svg" alt="" />';
  settingsButton.addEventListener('click', onOpenSettings);
  root.appendChild(settingsButton);
}
