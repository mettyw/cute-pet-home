import { equipOutfit } from '../engine/shop';
import type { Config, EngineState, PetState } from '../engine/types';
import type { PetView } from './room';
import { getClosetTitle, getItemName, translate, type Language } from '../i18n';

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
  onLeave: () => void,
  language: Language,
): void {
  root.innerHTML = '';

  const wrap = document.createElement('div');
  wrap.className = 'minigame closet';

  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'minigame-button dialog-back-button';
  back.innerHTML = '<img src="assets/icons/arrow-left.svg" alt="" />';
  back.title = translate(language, 'backToRoom');
  back.setAttribute('aria-label', translate(language, 'backToRoom'));
  back.dataset.testid = 'leave-closet';
  back.addEventListener('click', onLeave);
  wrap.appendChild(back);

  const title = document.createElement('h2');
  title.textContent = getClosetTitle(language, pet.name || translate(language, 'yourPet'));
  wrap.appendChild(title);

  const stage = document.createElement('div');
  stage.className = 'closet-stage';
  stage.dataset.testid = 'closet-stage';

  const petBody = document.createElement('div');
  petBody.className = 'closet-pet';
  petBody.dataset.testid = 'closet-pet';
  petBody.dataset.expression = pet.expression;
  petBody.setAttribute('role', 'img');
  petBody.setAttribute(
    'aria-label',
    `${pet.name || petView.displayName[language]} – ${translate(language, 'closetPetAlt')}`,
  );
  petBody.innerHTML = petView.spriteSvg;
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

  wrap.appendChild(stage);

  // Vertical category rail: vertical swipe/scroll switches the active category.
  const rail = document.createElement('div');
  rail.className = 'category-rail';
  rail.dataset.testid = 'closet-category-rail';

  const categoryButtons = new Map<ClosetCategory, HTMLButtonElement>();

  for (const category of CLOSET_CATEGORIES) {
    const button = document.createElement('button');
    button.className = 'category-button';
    button.dataset.testid = `closet-category-${category}`;
    button.textContent = categoryLabel(language, category);
    button.addEventListener('click', () => {
      activeCategory = category;
      onCategoryChange(category);
      refreshCategory();
    });
    categoryButtons.set(category, button);
    rail.appendChild(button);
  }

  wrap.appendChild(rail);

  // Horizontal item list: overflow-x scroll, touch-friendly on phones.
  const list = document.createElement('div');
  list.className = 'closet-list';
  list.dataset.testid = 'closet-list';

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
        onLeave();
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

  wrap.appendChild(list);

  root.appendChild(wrap);
}
