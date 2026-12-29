import {
  sendablePets,
  type ExchangeCodeRejection,
  type RedeemThankYouRejection,
} from '../engine/exchange';
import { displayPetName, petDefinition } from '../engine/pet';
import type { Config, EngineState } from '../engine/types';
import {
  getExchangeArrivedNotice,
  getExchangeSentNotice,
  translate,
  type Language,
} from '../i18n';
import { renderDialogLayout } from './dialog-layout';
import { renderQrSvg } from './qr-code';

export type ExchangeViewError = RedeemThankYouRejection | ExchangeCodeRejection | 'already-owned';

export type ExchangeView =
  | { screen: 'menu' }
  | { screen: 'send-list'; notice: { petName: string; coins: number } | null }
  | {
      screen: 'send-code';
      petId: string;
      code: string;
      input: string;
      error: RedeemThankYouRejection | null;
    }
  | { screen: 'receive'; input: string; error: ExchangeViewError | null }
  | { screen: 'received'; petId: string; petName: string; code: string };

export interface ExchangeHandlers {
  onClose: () => void;
  onShowMenu: () => void;
  onShowSend: () => void;
  onShowReceive: () => void;
  onChoosePet: (petId: string) => void;
  onRedeem: (petId: string, exchangeCode: string, input: string) => void;
  onReceive: (input: string) => void;
  onDone: () => void;
}

function errorMessage(language: Language, error: ExchangeViewError): string {
  switch (error) {
    case 'unsupported-version':
      return translate(language, 'exchangeErrorUnsupportedVersion');
    case 'unknown-pet':
      return translate(language, 'exchangeErrorUnknownPet');
    case 'already-owned':
      return translate(language, 'exchangeErrorAlreadyOwned');
    case 'mismatch':
      return translate(language, 'exchangeErrorMismatch');
    case 'pet-missing':
      return translate(language, 'exchangeErrorPetMissing');
    case 'last-pet':
      return translate(language, 'exchangeErrorLastPet');
    case 'invalid-code':
    case 'invalid-coat':
      return translate(language, 'exchangeErrorInvalidCode');
  }
}

function actionButton(
  label: string,
  testId: string,
  className: string,
  onClick: () => void,
): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = className;
  button.dataset.testid = testId;
  button.textContent = label;
  button.addEventListener('click', onClick);
  return button;
}

function hint(text: string, small = false): HTMLParagraphElement {
  const element = document.createElement('p');
  element.className = small ? 'exchange-hint exchange-hint-small' : 'exchange-hint';
  element.textContent = text;
  return element;
}

function errorNotice(language: Language, error: ExchangeViewError): HTMLParagraphElement {
  const element = document.createElement('p');
  element.className = 'exchange-error';
  element.dataset.testid = 'exchange-error';
  element.setAttribute('role', 'alert');
  element.textContent = errorMessage(language, error);
  return element;
}

function qrBlock(code: string, testId: string, language: Language): HTMLDivElement {
  const block = document.createElement('div');
  block.className = 'exchange-qr';
  block.dataset.testid = testId;
  block.dataset.code = code;
  block.setAttribute('role', 'img');
  block.setAttribute('aria-label', translate(language, 'exchangeQrLabel'));
  block.innerHTML = renderQrSvg(code);
  return block;
}

function codeText(code: string, testId: string): HTMLParagraphElement {
  const element = document.createElement('p');
  element.className = 'exchange-code-text';
  element.dataset.testid = testId;
  element.textContent = code;
  return element;
}

function renderMenu(panel: HTMLElement, language: Language, handlers: ExchangeHandlers): void {
  const actions = document.createElement('div');
  actions.className = 'exchange-actions';
  actions.appendChild(
    actionButton(
      translate(language, 'exchangeSend'),
      'exchange-send-action',
      'exchange-button',
      handlers.onShowSend,
    ),
  );
  actions.appendChild(
    actionButton(
      translate(language, 'exchangeReceive'),
      'exchange-receive-action',
      'exchange-button',
      handlers.onShowReceive,
    ),
  );
  panel.appendChild(actions);
}

function renderSendList(
  panel: HTMLElement,
  state: EngineState,
  config: Config,
  view: Extract<ExchangeView, { screen: 'send-list' }>,
  handlers: ExchangeHandlers,
  language: Language,
): void {
  if (view.notice) {
    const notice = document.createElement('p');
    notice.className = 'exchange-notice';
    notice.dataset.testid = 'exchange-notice';
    notice.textContent = getExchangeSentNotice(
      language,
      displayPetName(view.notice.petName),
      view.notice.coins,
    );
    panel.appendChild(notice);
  }

  const eligible = sendablePets(state);
  if (eligible.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'exchange-empty';
    empty.dataset.testid = 'exchange-empty';
    empty.textContent = translate(language, 'exchangeNeedTwoPets');
    panel.appendChild(empty);
  } else {
    panel.appendChild(hint(translate(language, 'exchangeChoosePet')));
    const list = document.createElement('div');
    list.className = 'exchange-pet-list';
    for (const pet of eligible) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'exchange-pet';
      button.dataset.testid = 'exchange-pet';
      button.dataset.pet = pet.id;

      const name = document.createElement('span');
      name.className = 'exchange-pet-name';
      name.textContent = displayPetName(pet.name);
      const species = document.createElement('span');
      species.className = 'exchange-pet-species';
      species.textContent = petDefinition(config, pet).displayName[language];
      button.append(name, species);
      button.addEventListener('click', () => handlers.onChoosePet(pet.id));
      list.appendChild(button);
    }
    panel.appendChild(list);
    panel.appendChild(hint(translate(language, 'exchangeOnlyGrown'), true));
  }

  panel.appendChild(
    actionButton(
      translate(language, 'exchangeBackToMenu'),
      'exchange-menu',
      'exchange-secondary',
      handlers.onShowMenu,
    ),
  );
}

function renderSendCode(
  panel: HTMLElement,
  view: Extract<ExchangeView, { screen: 'send-code' }>,
  handlers: ExchangeHandlers,
  language: Language,
): void {
  panel.appendChild(hint(translate(language, 'exchangeShowCode')));

  const codeLabel = document.createElement('h3');
  codeLabel.className = 'exchange-label';
  codeLabel.textContent = translate(language, 'exchangeExchangeCode');
  panel.appendChild(codeLabel);

  panel.appendChild(qrBlock(view.code, 'exchange-qr', language));
  panel.appendChild(codeText(view.code, 'exchange-code'));

  panel.appendChild(hint(translate(language, 'exchangeEnterThankYou')));

  const form = document.createElement('form');
  form.className = 'exchange-form';
  const input = document.createElement('input');
  input.type = 'text';
  input.id = 'exchange-thankyou-input';
  input.className = 'exchange-input';
  input.dataset.testid = 'exchange-thankyou-input';
  input.value = view.input;
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('autocapitalize', 'characters');
  input.setAttribute('aria-label', translate(language, 'exchangeThankYouCode'));

  const label = document.createElement('label');
  label.className = 'exchange-label';
  label.htmlFor = 'exchange-thankyou-input';
  label.textContent = translate(language, 'exchangeThankYouCode');

  const confirm = document.createElement('button');
  confirm.type = 'submit';
  confirm.className = 'exchange-button';
  confirm.dataset.testid = 'exchange-redeem';
  confirm.textContent = translate(language, 'exchangeRedeem');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    handlers.onRedeem(view.petId, view.code, input.value);
  });
  form.append(label, input, confirm);
  panel.appendChild(form);

  if (view.error) panel.appendChild(errorNotice(language, view.error));

  panel.appendChild(
    actionButton(
      translate(language, 'exchangeBackToMenu'),
      'exchange-menu',
      'exchange-secondary',
      handlers.onShowMenu,
    ),
  );
}

function renderReceive(
  panel: HTMLElement,
  view: Extract<ExchangeView, { screen: 'receive' }>,
  handlers: ExchangeHandlers,
  language: Language,
): void {
  panel.appendChild(hint(translate(language, 'exchangeEnterCode')));

  const form = document.createElement('form');
  form.className = 'exchange-form';
  const input = document.createElement('input');
  input.type = 'text';
  input.id = 'exchange-code-input';
  input.className = 'exchange-input';
  input.dataset.testid = 'exchange-code-input';
  input.value = view.input;
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('autocapitalize', 'characters');
  input.setAttribute('aria-label', translate(language, 'exchangeExchangeCode'));

  const label = document.createElement('label');
  label.className = 'exchange-label';
  label.htmlFor = 'exchange-code-input';
  label.textContent = translate(language, 'exchangeExchangeCode');

  const confirm = document.createElement('button');
  confirm.type = 'submit';
  confirm.className = 'exchange-button';
  confirm.dataset.testid = 'exchange-receive';
  confirm.textContent = translate(language, 'exchangeReceiveConfirm');

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    handlers.onReceive(input.value);
  });
  form.append(label, input, confirm);
  panel.appendChild(form);

  if (view.error) panel.appendChild(errorNotice(language, view.error));

  panel.appendChild(
    actionButton(
      translate(language, 'exchangeBackToMenu'),
      'exchange-menu',
      'exchange-secondary',
      handlers.onShowMenu,
    ),
  );
}

function renderReceived(
  panel: HTMLElement,
  view: Extract<ExchangeView, { screen: 'received' }>,
  handlers: ExchangeHandlers,
  language: Language,
): void {
  const arrived = document.createElement('p');
  arrived.className = 'exchange-notice';
  arrived.dataset.testid = 'exchange-arrived';
  arrived.textContent = getExchangeArrivedNotice(language, displayPetName(view.petName));
  panel.appendChild(arrived);

  panel.appendChild(hint(translate(language, 'exchangeShowThankYou')));

  const codeLabel = document.createElement('h3');
  codeLabel.className = 'exchange-label';
  codeLabel.textContent = translate(language, 'exchangeThankYouCode');
  panel.appendChild(codeLabel);

  panel.appendChild(qrBlock(view.code, 'exchange-thankyou-qr', language));
  panel.appendChild(codeText(view.code, 'exchange-thankyou-code'));

  panel.appendChild(
    actionButton(
      translate(language, 'exchangeDone'),
      'exchange-done',
      'exchange-button',
      handlers.onDone,
    ),
  );
}

export function renderExchange(
  root: HTMLElement,
  state: EngineState,
  config: Config,
  view: ExchangeView,
  handlers: ExchangeHandlers,
  language: Language,
): void {
  const titleKey =
    view.screen === 'menu'
      ? 'exchangeTitle'
      : view.screen === 'send-list' || view.screen === 'send-code'
        ? 'exchangeSend'
        : 'exchangeReceive';
  const { content } = renderDialogLayout(root, {
    language,
    title: translate(language, titleKey),
    leaveTestId: 'leave-exchange',
    onLeave: handlers.onClose,
  });

  const panel = document.createElement('div');
  panel.className = 'exchange-content';
  content.appendChild(panel);

  switch (view.screen) {
    case 'menu':
      renderMenu(panel, language, handlers);
      break;
    case 'send-list':
      renderSendList(panel, state, config, view, handlers, language);
      break;
    case 'send-code':
      renderSendCode(panel, view, handlers, language);
      break;
    case 'receive':
      renderReceive(panel, view, handlers, language);
      break;
    case 'received':
      renderReceived(panel, view, handlers, language);
      break;
  }
}
