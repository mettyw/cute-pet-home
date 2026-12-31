import { displayPetName } from '../engine/pet';
import type { PetState } from '../engine/types';
import { getItemName, translate, type Language } from '../i18n';
import { applyPetSprite } from './pet-coat';
import type { PetView } from './room';

export interface CloseUpStageOptions {
  stageTestId: string;
  petTestId: string;
  language: Language;
  pet: PetState;
  petView: PetView;
}

/** Renders the shared close-up Pet stage used by the Closet and Makeup Mirror dialogs. */
export function renderCloseUpStage(options: CloseUpStageOptions): HTMLElement {
  const { stageTestId, petTestId, language, pet, petView } = options;
  const stage = document.createElement('div');
  stage.className = 'closet-stage';
  stage.dataset.testid = stageTestId;

  const petBody = document.createElement('div');
  petBody.className = 'closet-pet';
  petBody.dataset.testid = petTestId;
  petBody.dataset.pet = pet.definitionId;
  petBody.dataset.petId = pet.id;
  petBody.dataset.expression = pet.expression;
  petBody.setAttribute('role', 'img');
  petBody.setAttribute(
    'aria-label',
    `${displayPetName(pet.name) || petView.displayName[language]} – ${translate(language, 'closetPetAlt')}`,
  );
  applyPetSprite(petBody, pet.coat, petView, petView.spriteSvg);
  stage.appendChild(petBody);

  for (const outfitId of pet.equippedOutfits) {
    const overlay = document.createElement('img');
    overlay.draggable = false;
    overlay.src = `assets/outfits/${outfitId}.svg`;
    overlay.alt = getItemName(language, outfitId);
    overlay.className = `closet-overlay closet-overlay-${outfitId}`;
    overlay.dataset.testid = `wearing-${outfitId}`;
    stage.appendChild(overlay);
  }

  return stage;
}
