import { displayPetName, petDefinition } from '../engine/pet';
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
    subtitle: {
      text: petDefinition(config, pet).displayName[language],
      testId: 'closet-pet-type',
    },
    leaveTestId: 'leave-closet',
    onLeave,
    edit: {
      testId: 'edit-pet-name',
      onEdit: () => onRenamePet(pet),
    },
  });

  const stage = renderCloseUpStage({
    stageTestId: 'closet-stage',
    petTestId: 'closet-pet',
    language,
    pet,
    petView,
  });

  const rail = document.createElement('div');
  rail.className = 'category-rail close-up-category-rail';
  rail.dataset.testid = 'closet-category-rail';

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
    rail.appendChild(button);
  }

  // Matrix item list: table with vertical scroll on overflow.
  const listWrap = document.createElement('div');
  listWrap.className = 'closet-list';
  listWrap.dataset.testid = 'closet-list';

  const list = document.createElement('table');
  listWrap.appendChild(list);

  const closeUpRow = document.createElement('div');
  closeUpRow.className = 'close-up-layout';
  closeUpRow.appendChild(rail);
  closeUpRow.appendChild(stage);
  content.appendChild(closeUpRow);
  content.appendChild(listWrap);

  function renderItemCard(item: { id: string; price: number }): HTMLTableRowElement {
    const row = document.createElement('tr');
    row.className = 'catalog-card';
    row.dataset.testid = `closet-${item.id}`;

    const imgCell = document.createElement('td');
    const img = document.createElement('img');
    img.draggable = false;
    img.src = `assets/outfits/${item.id}.svg`;
    img.alt = getItemName(language, item.id);
    imgCell.appendChild(img);
    row.appendChild(imgCell);

    const actionCell = document.createElement('td');
    const action = document.createElement('button');
    action.dataset.testid = `closet-action-${item.id}`;
    setupItemAction(action, item);
    actionCell.appendChild(action);
    row.appendChild(actionCell);

    return row;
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
