import { displayPetName, petDefinition, setCoatSection } from '../engine/pet';
import type { CoatSection, Config, EngineState, PetState } from '../engine/types';
import {
  getMakeupMirrorTitle,
  getMirrorOptionLabel,
  getMirrorSectionLabel,
  translate,
  type Language,
} from '../i18n';
import { renderCloseUpStage } from './close-up';
import { renderDialogLayout } from './dialog-layout';
import { resolvePetCoat, sectionPatchColor, visibleCoatSections } from './pet-coat';
import type { PetView } from './room';

function applyPatchColor(element: HTMLElement, color: string | null): void {
  if (color) {
    element.style.backgroundColor = color;
    element.dataset.color = color;
  } else {
    element.style.backgroundColor = '';
    element.dataset.color = '';
  }
}

export interface MakeupMirrorOptions {
  state: EngineState;
  config: Config;
  activeSection: CoatSection;
  onSectionChange: (section: CoatSection) => void;
  pet: PetState;
  petView: PetView;
  onColorChange: () => void;
  onLeave: () => void;
  language: Language;
}

/** The Makeup Mirror close-up and Coat Section color editor for one dropped Grown Pet. */
export function renderMakeupMirror(root: HTMLElement, options: MakeupMirrorOptions): void {
  const {
    state,
    config,
    activeSection,
    onSectionChange,
    pet,
    petView,
    onColorChange,
    onLeave,
    language,
  } = options;

  // Restore focus to the rebuilt control with the same test id after the dialog
  // re-render so keyboard users stay on the option or category they used.
  const focusedTestId =
    document.activeElement instanceof HTMLElement && root.contains(document.activeElement)
      ? document.activeElement.dataset.testid ?? null
      : null;

  const { content } = renderDialogLayout(root, {
    language,
    title: getMakeupMirrorTitle(
      language,
      displayPetName(pet.name) || translate(language, 'yourPet'),
    ),
    subtitle: {
      text: petDefinition(config, pet).displayName[language],
      testId: 'mirror-pet-type',
    },
    leaveTestId: 'leave-mirror',
    onLeave,
  });

  const stage = renderCloseUpStage({
    stageTestId: 'mirror-stage',
    petTestId: 'mirror-pet',
    language,
    pet,
    petView,
  });

  const resolvedCoat = resolvePetCoat(pet.coat, petView);
  const visibleSections = visibleCoatSections(pet.coat, petView);
  let currentSection = visibleSections.includes(activeSection)
    ? activeSection
    : visibleSections[0];

  const rail = document.createElement('div');
  rail.className = 'category-rail close-up-category-rail';
  rail.dataset.testid = 'mirror-category-rail';

  const categoryButtons = new Map<CoatSection, HTMLButtonElement>();

  const list = document.createElement('div');
  list.className = 'closet-list mirror-list';
  list.dataset.testid = 'mirror-list';
  list.setAttribute('role', 'group');

  function refreshSection(): void {
    for (const [section, button] of categoryButtons) {
      const active = section === currentSection;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    }
    list.setAttribute('aria-label', getMirrorSectionLabel(language, currentSection));

    list.innerHTML = '';
    const paletteIds = petDefinition(config, pet).palettes;
    for (const [index, paletteId] of paletteIds.entries()) {
      const option = document.createElement('button');
      option.type = 'button';
      option.className = 'mirror-option';
      option.dataset.testid = `mirror-option-${currentSection}-${paletteId}`;
      option.setAttribute(
        'aria-label',
        getMirrorOptionLabel(language, currentSection, index + 1, paletteIds.length),
      );
      const color = sectionPatchColor(petView, paletteId, currentSection);
      option.dataset.color = color ?? '';
      option.setAttribute('aria-pressed', String(paletteId === resolvedCoat[currentSection]));
      option.classList.toggle('active', paletteId === resolvedCoat[currentSection]);

      const patch = document.createElement('span');
      patch.className = 'mirror-swatch mirror-option-patch';
      patch.setAttribute('aria-hidden', 'true');
      applyPatchColor(patch, color);
      option.appendChild(patch);

      option.addEventListener('click', () => {
        if (!setCoatSection(state, config, pet.id, currentSection, paletteId)) return;
        onColorChange();
      });

      list.appendChild(option);
    }
  }

  for (const section of visibleSections) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'category-button mirror-category-button';
    button.dataset.testid = `mirror-category-${section}`;
    const label = getMirrorSectionLabel(language, section);
    button.setAttribute('aria-label', label);
    button.title = label;

    const patch = document.createElement('span');
    patch.className = 'mirror-swatch mirror-category-patch';
    patch.dataset.testid = `mirror-category-patch-${section}`;
    patch.setAttribute('aria-hidden', 'true');
    applyPatchColor(patch, sectionPatchColor(petView, resolvedCoat[section], section));
    button.appendChild(patch);

    button.addEventListener('click', () => {
      currentSection = section;
      onSectionChange(section);
      refreshSection();
    });

    categoryButtons.set(section, button);
    rail.appendChild(button);
  }

  refreshSection();
  const closeUpRow = document.createElement('div');
  closeUpRow.className = 'close-up-layout';
  closeUpRow.appendChild(rail);
  closeUpRow.appendChild(stage);
  content.appendChild(closeUpRow);
  content.appendChild(list);

  if (focusedTestId) {
    const focusTarget = Array.from(
      root.querySelectorAll<HTMLElement>('[data-testid]'),
    ).find((element) => element.dataset.testid === focusedTestId);
    focusTarget?.focus();
  }
}
