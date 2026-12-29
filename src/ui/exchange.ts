import {
  exchangeLinkUrl,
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
  type TranslationKey,
} from '../i18n';
import { renderDialogLayout } from './dialog-layout';
import { renderQrSvg } from './qr-code';
import { startQrScanner, type ScannerErrorReason } from './qr-scanner';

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
  | { screen: 'received'; petName: string; code: string };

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

let activeScanner: { stop(): void } | null = null;
let resetExchangeScannerUi: (() => void) | null = null;

/** Stops any running camera scanner and resets its controls. */
export function stopExchangeScanner(): void {
  const session = activeScanner;
  const resetUi = resetExchangeScannerUi;
  activeScanner = null;
  resetExchangeScannerUi = null;
  session?.stop();
  resetUi?.();
}

function scannerErrorMessageKey(reason: ScannerErrorReason): TranslationKey {
  switch (reason) {
    case 'unavailable':
      return 'exchangeScannerUnavailable';
    case 'denied':
      return 'exchangeScannerDenied';
    case 'no-camera':
      return 'exchangeScannerNoCamera';
    case 'failed':
      return 'exchangeScannerFailed';
  }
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

function qrBlock(
  code: string,
  testId: string,
  language: Language,
  content: string = code,
): HTMLDivElement {
  const block = document.createElement('div');
  block.className = 'exchange-qr';
  block.dataset.testid = testId;
  block.dataset.code = code;
  if (content !== code) block.dataset.url = content;
  block.setAttribute('role', 'img');
  block.setAttribute('aria-label', translate(language, 'exchangeQrLabel'));
  block.innerHTML = renderQrSvg(content);
  return block;
}

function codeText(code: string, testId: string): HTMLParagraphElement {
  const element = document.createElement('p');
  element.className = 'exchange-code-text';
  element.dataset.testid = testId;
  element.textContent = code;
  return element;
}

interface CodeEntryFormOptions {
  inputId: string;
  inputTestId: string;
  labelKey: TranslationKey;
  confirmTestId: string;
  confirmKey: TranslationKey;
  value: string;
  language: Language;
  onValueChange: (value: string) => void;
  onSubmit: (value: string) => void;
}

function codeEntryForm(options: CodeEntryFormOptions): HTMLFormElement {
  const form = document.createElement('form');
  form.className = 'exchange-form';
  // Manual code entry stays available in the DOM but is not offered in the UI yet.
  form.hidden = true;

  const input = document.createElement('input');
  input.type = 'text';
  input.id = options.inputId;
  input.className = 'exchange-input';
  input.dataset.testid = options.inputTestId;
  input.value = options.value;
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('autocapitalize', 'characters');
  input.setAttribute('aria-label', translate(options.language, options.labelKey));
  input.addEventListener('input', () => options.onValueChange(input.value));

  const label = document.createElement('label');
  label.className = 'exchange-label';
  label.htmlFor = options.inputId;
  label.textContent = translate(options.language, options.labelKey);

  const confirm = document.createElement('button');
  confirm.type = 'submit';
  confirm.className = 'exchange-button';
  confirm.dataset.testid = options.confirmTestId;
  confirm.textContent = translate(options.language, options.confirmKey);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    options.onSubmit(input.value);
  });
  form.append(label, input, confirm);
  return form;
}

function backToMenuButton(
  language: Language,
  handlers: ExchangeHandlers,
): HTMLButtonElement {
  return actionButton(
    translate(language, 'exchangeBackToMenu'),
    'exchange-menu',
    'exchange-secondary',
    handlers.onShowMenu,
  );
}

function scanControl(language: Language, onDetected: (raw: string) => void): HTMLElement {
  const container = document.createElement('div');
  container.className = 'exchange-scan-control';

  let scannerPanel: HTMLDivElement | null = null;

  const scanButton = actionButton(
    translate(language, 'exchangeScan'),
    'exchange-scan',
    'exchange-secondary',
    startScan,
  );

  function clearScannerPanel(): void {
    scannerPanel?.remove();
    scannerPanel = null;
    scanButton.hidden = false;
  }

  function startScan(): void {
    stopExchangeScanner();
    clearScannerPanel();

    const panel = document.createElement('div');
    panel.className = 'exchange-scanner';
    panel.dataset.testid = 'exchange-scanner';
    scannerPanel = panel;

    const video = document.createElement('video');
    video.className = 'exchange-scanner-video';
    video.dataset.testid = 'exchange-scanner-video';
    video.playsInline = true;
    video.muted = true;
    video.setAttribute('playsinline', '');
    video.setAttribute('aria-label', translate(language, 'exchangeScannerVideoLabel'));

    const scannerHint = hint(translate(language, 'exchangeScannerHint'));

    const scannerError = document.createElement('p');
    scannerError.className = 'exchange-error';
    scannerError.dataset.testid = 'exchange-scanner-error';
    scannerError.setAttribute('role', 'alert');
    scannerError.hidden = true;

    const stopButton = actionButton(
      translate(language, 'exchangeStopScan'),
      'exchange-scan-stop',
      'exchange-secondary',
      stopExchangeScanner,
    );

    panel.append(video, scannerHint, stopButton, scannerError);
    container.appendChild(panel);
    scanButton.hidden = true;

    const session = startQrScanner(video, {
      onDetected: (raw) => {
        if (activeScanner !== session) return;
        stopExchangeScanner();
        onDetected(raw);
      },
      onError: (reason) => {
        if (activeScanner !== session) return;
        activeScanner = null;
        resetExchangeScannerUi = null;
        video.remove();
        scannerHint.remove();
        stopButton.remove();
        scannerError.hidden = false;
        scannerError.textContent = translate(language, scannerErrorMessageKey(reason));
        scanButton.hidden = false;
      },
    });
    activeScanner = session;
    resetExchangeScannerUi = clearScannerPanel;
  }

  container.appendChild(scanButton);
  return container;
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

  const eligible = sendablePets(state, config);
  if (eligible.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'exchange-empty';
    empty.dataset.testid = 'exchange-empty';
    empty.textContent = translate(
      language,
      state.pets.length <= 1 ? 'exchangeNeedTwoPets' : 'exchangeOnlyGrown',
    );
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

  panel.appendChild(backToMenuButton(language, handlers));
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

  const exchangeLink = exchangeLinkUrl(window.location.href, view.code);
  panel.appendChild(qrBlock(view.code, 'exchange-qr', language, exchangeLink));
  panel.appendChild(codeText(view.code, 'exchange-code'));

  panel.appendChild(hint(translate(language, 'exchangeEnterThankYou')));
  panel.appendChild(
    codeEntryForm({
      inputId: 'exchange-thankyou-input',
      inputTestId: 'exchange-thankyou-input',
      labelKey: 'exchangeThankYouCode',
      confirmTestId: 'exchange-redeem',
      confirmKey: 'exchangeRedeem',
      value: view.input,
      language,
      onValueChange: (value) => {
        view.input = value;
      },
      onSubmit: (value) => handlers.onRedeem(view.petId, view.code, value),
    }),
  );

  panel.appendChild(
    scanControl(language, (raw) => handlers.onRedeem(view.petId, view.code, raw)),
  );

  if (view.error) panel.appendChild(errorNotice(language, view.error));
  panel.appendChild(backToMenuButton(language, handlers));
}

function renderReceive(
  panel: HTMLElement,
  view: Extract<ExchangeView, { screen: 'receive' }>,
  handlers: ExchangeHandlers,
  language: Language,
): void {
  panel.appendChild(hint(translate(language, 'exchangeEnterCode')));
  panel.appendChild(
    codeEntryForm({
      inputId: 'exchange-code-input',
      inputTestId: 'exchange-code-input',
      labelKey: 'exchangeExchangeCode',
      confirmTestId: 'exchange-receive',
      confirmKey: 'exchangeReceiveConfirm',
      value: view.input,
      language,
      onValueChange: (value) => {
        view.input = value;
      },
      onSubmit: handlers.onReceive,
    }),
  );

  panel.appendChild(scanControl(language, (raw) => handlers.onReceive(raw)));

  if (view.error) panel.appendChild(errorNotice(language, view.error));
  panel.appendChild(backToMenuButton(language, handlers));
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

const SCREEN_TITLES: Record<ExchangeView['screen'], TranslationKey> = {
  menu: 'exchangeTitle',
  'send-list': 'exchangeSend',
  'send-code': 'exchangeSend',
  receive: 'exchangeReceive',
  received: 'exchangeReceive',
};

export function renderExchange(
  root: HTMLElement,
  state: EngineState,
  config: Config,
  view: ExchangeView,
  handlers: ExchangeHandlers,
  language: Language,
): void {
  stopExchangeScanner();
  const { content } = renderDialogLayout(root, {
    language,
    title: translate(language, SCREEN_TITLES[view.screen]),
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
