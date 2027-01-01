import { displayPetName } from '../engine/pet';
import { equipOutfit } from '../engine/shop';
import type { Config, EngineState, PetState } from '../engine/types';
import type { PetView } from './room';
import { getItemName, translate, type Language } from '../i18n';
import { renderCloseUpStage } from './close-up';
import { renderDialogLayout } from './dialog-layout';

type ClosetCategory = 'sunglasses' | 'hats' | 'scarfs' | 'shoes';

const CLOSET_CATEGORIES: ClosetCategory[] = ['sunglasses', 'hats', 'scarfs', 'shoes'];

function closetCategoryOf(itemId: string, category?: string): ClosetCategory | null {
  const key = category ?? itemId;
  if (key === 'sunglasses' || key.startsWith('sunglasses-')) return 'sunglasses';
  if (key === 'hat' || key === 'hats' || key.startsWith('hat-')) return 'hats';
  if (key === 'scarf' || key === 'scarfs' || key.startsWith('scarf-')) return 'scarfs';
  if (key === 'shoes' || key.startsWith('shoes-')) return 'shoes';
  return null;
}

function categoryLabel(language: Language, category: ClosetCategory): string {
  switch (category) {
    case 'sunglasses':
      return translate(language, 'categorySunglasses');
    case 'hats':
      return translate(language, 'categoryHats');
    case 'scarfs':
      return translate(language, 'categoryScarfs');
    case 'shoes':
      return translate(language, 'categoryShoes');
  }
}

export function renderCloset(
  root: HTMLElement,
  state: EngineState,
  config: Config,
  activeCategory: ClosetCategory,
  onCategoryChange: (category: ClosetCategory) => void,
  pet: PetState,
  petView: PetView,
  onBuy: (id: string) => void,
  onEquip: () => void,
  onLeave: () => void,
  onRenamePet: (pet: PetState) => void,
  language: Language,
): void {
  const petName = displayPetName(pet.name) || translate(language, 'yourPet');
  const { content } = renderDialogLayout(root, {
    language,
    title: petName,
    leaveTestId: 'leave-closet',
    onLeave,
    edit: {
      testId: 'edit-pet-name',
      onEdit: () => onRenamePet(pet),
    },
  });

  // Category rail: vertical column of category buttons to the left of the pet picture.
  const categoryRail = document.createElement('div');
  categoryRail.className = 'category-rail close-up-category-rail';
  categoryRail.dataset.testid = 'closet-category-rail';

  const categoryButtons = new Map<ClosetCategory, HTMLButtonElement>();

  for (const category of CLOSET_CATEGORIES) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'category-button';
    button.dataset.testid = `closet-category-${category}`;
    const label = categoryLabel(language, category);
    button.setAttribute('aria-label', label);
    button.title = label;

    const icon = document.createElement('img');
    icon.src = `assets/icons/closet-${category}.svg`;
    icon.alt = '';
    icon.setAttribute('aria-hidden', 'true');
    button.appendChild(icon);

    button.addEventListener('click', () => {
      activeCategory = category;
      onCategoryChange(category);
      refreshCategory();
    });
    categoryButtons.set(category, button);
    categoryRail.appendChild(button);
  }

  const stage = renderCloseUpStage({
    stageTestId: 'closet-stage',
    petTestId: 'closet-pet',
    language,
    pet,
    petView,
  });

  // Top group: category rail + pet picture, anchored at the top of the wardrobe.
  const topGroup = document.createElement('div');
  topGroup.className = 'closet-top-group';
  topGroup.dataset.testid = 'closet-top-group';
  topGroup.appendChild(categoryRail);
  topGroup.appendChild(stage);

  // Matrix item list: grid with vertical scroll on overflow.
  const list = document.createElement('div');
  list.className = 'closet-list';
  list.dataset.testid = 'closet-list';

  content.appendChild(topGroup);
  content.appendChild(list);

  function renderItemCard(item: { id: string; price: number }): HTMLDivElement {
    const card = document.createElement('div');
    card.className = 'catalog-card';
    card.dataset.testid = `closet-${item.id}`;

    const img = document.createElement('img');
    img.draggable = false;
    img.src = `assets/outfits/${item.id}.svg`;
    img.alt = getItemName(language, item.id);
    card.appendChild(img);

    const action = document.createElement('button');
    action.dataset.testid = `closet-action-${item.id}`;
    setupItemAction(action, item);
    card.appendChild(action);

    return card;
  }

  function setupItemAction(action: HTMLButtonElement, item: { id: string; price: number }): void {
    // Outfits are bought per Pet: this Pet's own wardrobe is what counts.
    const owned = pet.ownedOutfits.includes(item.id);
    const worn = pet.equippedOutfits.includes(item.id);

    if (!owned) {
      action.textContent = `${translate(language, 'buy')} 🪙 ${item.price}`;
      action.disabled = state.coins < item.price;
      action.addEventListener('click', () => onBuy(item.id));
    } else {
      action.textContent = worn ? translate(language, 'takeOff') : translate(language, 'wear');
      action.addEventListener('click', () => {
        equipOutfit(pet, config, item.id);
        onEquip();
      });
    }
  }

  function refreshCategory(): void {
    list.innerHTML = '';

    for (const button of categoryButtons.values()) {
      button.classList.toggle('active', button === categoryButtons.get(activeCategory));
    }

    const outfits = config.catalog.filter(
      (item) => item.kind === 'outfit' && closetCategoryOf(item.id, item.category) === activeCategory,
    );
    for (const item of outfits) {
      list.appendChild(renderItemCard(item));
    }
  }

  refreshCategory();
}
