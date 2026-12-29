import { translate, type Language } from '../i18n';

export function createDialogBackButton(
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
