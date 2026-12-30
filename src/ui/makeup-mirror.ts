import { displayPetName } from '../engine/pet';
import type { PetState } from '../engine/types';
import { getMakeupMirrorTitle, translate, type Language } from '../i18n';
import { renderCloseUpStage } from './close-up';
import { renderDialogLayout } from './dialog-layout';
import type { PetView } from './room';

/** The Makeup Mirror close-up dialog for one dropped Grown Pet. */
export function renderMakeupMirror(
  root: HTMLElement,
  pet: PetState,
  petView: PetView,
  onLeave: () => void,
  language: Language,
): void {
  const { content } = renderDialogLayout(root, {
    language,
    title: getMakeupMirrorTitle(
      language,
      displayPetName(pet.name) || translate(language, 'yourPet'),
    ),
    leaveTestId: 'leave-mirror',
    onLeave,
  });

  content.appendChild(
    renderCloseUpStage({
      stageTestId: 'mirror-stage',
      petTestId: 'mirror-pet',
      language,
      pet,
      petView,
    }),
  );
}
