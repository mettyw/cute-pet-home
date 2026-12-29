import { translate, type Language } from '../i18n';

export interface DialogLayoutOptions {
  language: Language;
  title: string;
  leaveTestId: string;
  onLeave: () => void;
}

export interface DialogLayout {
  screen: HTMLElement;
  content: HTMLElement;
}

function createDialogBackButton(
  language: Language,
  testId: string,
  onLeave: () => void,
): HTMLButtonElement {
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'minigame-button dialog-back-button';
  back.innerHTML = '<img src="assets/icons/arrow-left.svg" alt="" />';
  back.title = translate(language, 'backToRoom');
  back.setAttribute('aria-label', translate(language, 'backToRoom'));
  back.dataset.testid = testId;
  back.addEventListener('click', onLeave);
  return back;
}

function createDialogDecorations(): HTMLElement {
  const decorations = document.createElement('div');
  decorations.className = 'dialog-decorations';
  decorations.dataset.testid = 'dialog-decorations';
  decorations.setAttribute('aria-hidden', 'true');
  for (const glyph of ['✦', '✧']) {
    const sparkle = document.createElement('span');
    sparkle.className = 'dialog-sparkle';
    sparkle.textContent = glyph;
    decorations.appendChild(sparkle);
  }
  return decorations;
}

export function renderDialogLayout(
  root: HTMLElement,
  options: DialogLayoutOptions,
): DialogLayout {
  root.innerHTML = '';

  const screen = document.createElement('div');
  screen.className = 'dialog-screen';

  const header = document.createElement('header');
  header.className = 'dialog-header';
  header.appendChild(
    createDialogBackButton(options.language, options.leaveTestId, options.onLeave),
  );

  const title = document.createElement('h2');
  title.className = 'dialog-title';
  title.textContent = options.title;
  header.appendChild(title);

  header.appendChild(createDialogDecorations());
  screen.appendChild(header);

  const content = document.createElement('div');
  content.className = 'dialog-content';
  screen.appendChild(content);

  root.appendChild(screen);
  return { screen, content };
}
