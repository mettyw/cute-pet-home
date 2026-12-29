import type { EngineState } from '../engine/types';
import { translate, type Language } from '../i18n';

export function renderHud(
  root: HTMLElement,
  state: EngineState,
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
