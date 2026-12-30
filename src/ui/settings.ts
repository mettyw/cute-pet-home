import { translate, type Language } from '../i18n';
import { renderDialogLayout } from './dialog-layout';

export interface SettingsHandlers {
  onClose: () => void;
  onLanguageChange: (language: Language) => void;
  onSendPet: () => void;
  onReceivePet: () => void;
  onResetGame: () => void;
}

export function renderSettings(
  root: HTMLElement,
  language: Language,
  handlers: SettingsHandlers,
): void {
  root.classList.add('settings-overlay');
  root.dataset.testid = 'settings-overlay';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', translate(language, 'settings'));

  const { content } = renderDialogLayout(root, {
    language,
    title: translate(language, 'settings'),
    leaveTestId: 'leave-settings',
    onLeave: handlers.onClose,
  });

  const panel = document.createElement('div');
  panel.className = 'settings-content';

  const languageSection = document.createElement('section');
  languageSection.className = 'settings-section';
  const languageHeading = document.createElement('h3');
  languageHeading.className = 'settings-label';
  languageHeading.textContent = translate(language, 'languageLabel');
  languageSection.appendChild(languageHeading);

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
    button.addEventListener('click', () => handlers.onLanguageChange(value));
    languageSelector.appendChild(button);
  }
  languageSection.appendChild(languageSelector);
  panel.appendChild(languageSection);

  const exchangeActions = document.createElement('div');
  exchangeActions.className = 'settings-exchange-actions';
  for (const [labelKey, testId, onClick] of [
    ['exchangeSend', 'exchange-send-action', handlers.onSendPet],
    ['exchangeReceive', 'exchange-receive-action', handlers.onReceivePet],
  ] as const) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'settings-exchange-button';
    button.dataset.testid = testId;
    button.textContent = translate(language, labelKey);
    button.addEventListener('click', onClick);
    exchangeActions.appendChild(button);
  }
  panel.appendChild(exchangeActions);

  const resetButton = document.createElement('button');
  resetButton.type = 'button';
  resetButton.className = 'settings-reset-button';
  resetButton.dataset.testid = 'reset-game';
  resetButton.textContent = translate(language, 'resetGame');
  resetButton.addEventListener('click', () => {
    if (window.confirm(translate(language, 'resetGameConfirm'))) {
      handlers.onResetGame();
    }
  });
  panel.appendChild(resetButton);

  content.appendChild(panel);
}

export function clearSettings(root: HTMLElement): void {
  root.innerHTML = '';
  root.classList.remove('settings-overlay');
  delete root.dataset.testid;
  root.removeAttribute('role');
  root.removeAttribute('aria-modal');
  root.removeAttribute('aria-label');
}
