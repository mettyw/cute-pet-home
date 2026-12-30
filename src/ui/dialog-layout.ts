import { translate, type Language, type TranslationKey } from '../i18n';

export interface DialogLayoutOptions {
  language: Language;
  title: string;
  /** Optional secondary line rendered below the title in the header. */
  subtitle?: { text: string; testId?: string };
  leaveTestId: string;
  onLeave: () => void;
  /** Accessible label and tooltip key for the top-left back button; defaults to `backToRoom`. */
  leaveLabelKey?: TranslationKey;
  /** Optional edit action rendered after the title in the header line. */
  edit?: { testId: string; onEdit: () => void };
}

export interface DialogLayout {
  content: HTMLElement;
}

function createHeaderIconButton(
  className: string,
  iconSrc: string,
  label: string,
  testId: string,
  onClick: () => void,
): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `minigame-button ${className}`;
  button.innerHTML = `<img src="${iconSrc}" alt="" />`;
  button.title = label;
  button.setAttribute('aria-label', label);
  button.dataset.testid = testId;
  button.addEventListener('click', onClick);
  return button;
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
    createHeaderIconButton(
      'dialog-back-button',
      'assets/icons/arrow-left.svg',
      translate(options.language, options.leaveLabelKey ?? 'backToRoom'),
      options.leaveTestId,
      options.onLeave,
    ),
  );

  const heading = document.createElement('div');
  heading.className = 'dialog-heading';

  const titleGroup = document.createElement('div');
  titleGroup.className = 'dialog-title-group';

  const title = document.createElement('h2');
  title.className = 'dialog-title';
  title.textContent = options.title;
  titleGroup.appendChild(title);

  if (options.subtitle) {
    const subtitle = document.createElement('p');
    subtitle.className = 'dialog-subtitle';
    if (options.subtitle.testId) subtitle.dataset.testid = options.subtitle.testId;
    subtitle.textContent = options.subtitle.text;
    titleGroup.appendChild(subtitle);
  }

  heading.appendChild(titleGroup);

  if (options.edit) {
    heading.appendChild(
      createHeaderIconButton(
        'dialog-edit-button',
        'assets/icons/edit.svg',
        translate(options.language, 'editPetName'),
        options.edit.testId,
        options.edit.onEdit,
      ),
    );
  }

  header.appendChild(heading);
  header.appendChild(createDialogDecorations());
  screen.appendChild(header);

  const content = document.createElement('div');
  content.className = 'dialog-content';
  screen.appendChild(content);

  root.appendChild(screen);
  return { content };
}
