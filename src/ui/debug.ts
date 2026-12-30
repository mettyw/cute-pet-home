import { addDebugCoins, addDebugCookies, deletePet, growUp, instantHatch, resetPurchases } from '../engine/debug';
import type { Config, EngineState } from '../engine/types';
import { translate, type Language, type TranslationKey } from '../i18n';

export interface DebugMenuHandlers {
  onChange: () => void;
  onResetGame: () => void;
  onDeletePet: () => void;
  onHide: () => void;
}

export function renderDebugMenu(
  root: HTMLElement,
  state: EngineState,
  config: Config,
  handlers: DebugMenuHandlers,
  language: Language,
): void {
  root.innerHTML = '';

  const panel = document.createElement('div');
  panel.className = 'debug-menu';
  panel.dataset.testid = 'debug-menu';

  const title = document.createElement('h3');
  title.textContent = translate(language, 'debugTitle');
  panel.appendChild(title);

  const actions: [string, TranslationKey, () => void][] = [
    ['debug-add-coins', 'debugAddCoins', () => {
      addDebugCoins(state);
      handlers.onChange();
    }],
    ['debug-add-cookies', 'debugAddCookies', () => {
      addDebugCookies(state);
      handlers.onChange();
    }],
    ['debug-instant-hatch', 'debugInstantHatch', () => {
      instantHatch(state);
      handlers.onChange();
    }],
    ['debug-grow-up', 'debugGrowUp', () => {
      growUp(state, config);
      handlers.onChange();
    }],
    ['debug-reset-purchases', 'debugResetPurchases', () => {
      resetPurchases(state, config);
      handlers.onChange();
    }],
    ['debug-delete-pet', 'debugDeletePet', () => {
      const deleted = deletePet(state);
      if (deleted) handlers.onChange();
    }],
    ['debug-reset-game', 'debugResetGame', handlers.onResetGame],
  ];

  for (const [testid, key, action] of actions) {
    const button = document.createElement('button');
    button.dataset.testid = testid;
    button.textContent = translate(language, key);
    button.addEventListener('click', action);
    panel.appendChild(button);
  }

  const hide = document.createElement('button');
  hide.dataset.testid = 'debug-hide';
  hide.textContent = translate(language, 'debugHide');
  hide.addEventListener('click', handlers.onHide);
  panel.appendChild(hide);

  root.appendChild(panel);
}
