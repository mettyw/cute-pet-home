import { growingPet } from '../engine/pet';
import type { CatalogItem, Config, EngineState } from '../engine/types';
import { getItemName, getPetEggName, translate, type Language } from '../i18n';
import type { PetViews } from './room';

export type ShopCategory = 'room' | 'snacks' | 'eggs';

const SHOP_CATEGORIES: ShopCategory[] = ['room', 'snacks', 'eggs'];

function categoryLabel(language: Language, category: ShopCategory): string {
  switch (category) {
    case 'room':
      return translate(language, 'categoryRoomItems');
    case 'snacks':
      return translate(language, 'categorySnacks');
    case 'eggs':
      return translate(language, 'categoryEggs');
  }
}

export function renderCatalog(
  root: HTMLElement,
  state: EngineState,
  config: Config,
  petViews: PetViews,
  activeCategoryProp: ShopCategory,
  onCategoryChange: (category: ShopCategory) => void,
  onBuy: (id: string) => void,
  onRemove: (id: string) => void,
  onPlace: (id: string) => void,
  onBuyCookies: () => void,
  onBuyEgg: (petId: string) => void,
  onLeave: () => void,
  language: Language,
): void {
  root.innerHTML = '';

  const wrap = document.createElement('div');
  wrap.className = 'minigame';

  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'minigame-button dialog-back-button';
  back.innerHTML = '<img src="assets/icons/arrow-left.svg" alt="" />';
  back.title = translate(language, 'backToRoom');
  back.setAttribute('aria-label', translate(language, 'backToRoom'));
  back.dataset.testid = 'leave-catalog';
  back.addEventListener('click', onLeave);
  wrap.appendChild(back);

  const title = document.createElement('h2');
  title.textContent = translate(language, 'shop');
  wrap.appendChild(title);

  // Vertical category rail: vertical swipe/scroll switches the active category.
  const rail = document.createElement('div');
  rail.className = 'category-rail';
  rail.dataset.testid = 'catalog-category-rail';

  let activeCategory = activeCategoryProp;

  const categoryButtons = new Map<ShopCategory, HTMLButtonElement>();

  for (const category of SHOP_CATEGORIES) {
    const button = document.createElement('button');
    button.className = 'category-button';
    button.dataset.testid = `catalog-category-${category}`;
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
  list.className = 'catalog-list';
  list.dataset.testid = 'catalog-list';

  function renderItemCard(item: CatalogItem): HTMLDivElement {
    const card = document.createElement('div');
    card.className = 'catalog-card';
    card.dataset.testid = `catalog-${item.id}`;

    const img = document.createElement('img');
    img.draggable = false;
    img.src = `assets/items/${item.id}.svg`;
    img.alt = getItemName(language, item.id);
    card.appendChild(img);

    const price = document.createElement('div');
    price.className = 'catalog-price';
    price.textContent = `🪙 ${item.price}`;
    card.appendChild(price);

    const action = document.createElement('button');
    action.dataset.testid = `catalog-action-${item.id}`;
    setupItemAction(action, item);
    card.appendChild(action);

    return card;
  }

  function setupItemAction(action: HTMLButtonElement, item: CatalogItem): void {
    const owned = state.ownedItems.includes(item.id);
    const placed = state.placedFurniture.includes(item.id);

    if (!owned) {
      action.textContent = translate(language, 'buy');
      action.disabled = state.coins < item.price;
      action.addEventListener('click', () => onBuy(item.id));
    } else if (placed) {
      action.textContent = translate(language, 'remove');
      action.addEventListener('click', () => onRemove(item.id));
    } else {
      action.textContent = translate(language, 'place');
      action.addEventListener('click', () => onPlace(item.id));
    }
  }

  function refreshCategory(): void {
    list.innerHTML = '';

    for (const button of categoryButtons.values()) {
      button.classList.toggle('active', button === categoryButtons.get(activeCategory));
    }

    if (activeCategory === 'eggs') {
      renderEggs();
    } else if (activeCategory === 'snacks') {
      renderSnacks();
    } else {
      for (const item of config.catalog.filter((entry) => entry.kind === 'room')) {
        list.appendChild(renderItemCard(item));
      }
    }
  }

  function renderEggs(): void {
    const owned = new Set(state.pets.map((pet) => pet.id));
    const busy = growingPet(state) !== undefined;
    const forSale = config.pets.list.filter(
      (definition) => definition.eggPrice !== undefined && !owned.has(definition.id),
    );
    if (forSale.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'catalog-empty';
      empty.dataset.testid = 'catalog-eggs-empty';
      empty.textContent = translate(language, 'allPetsOwned');
      list.appendChild(empty);
      return;
    }
    for (const definition of forSale) {
      const price = definition.eggPrice!;
      const card = document.createElement('div');
      card.className = 'catalog-card';
      card.dataset.testid = `catalog-egg-${definition.id}`;

      const img = document.createElement('img');
      img.draggable = false;
      img.src = petViews[definition.id]?.egg ?? definition.assets.egg;
      img.alt = getPetEggName(language, definition.displayName[language]);
      card.appendChild(img);

      const name = document.createElement('div');
      name.className = 'catalog-name';
      name.textContent = definition.displayName[language];
      card.appendChild(name);

      const priceLabel = document.createElement('div');
      priceLabel.className = 'catalog-price';
      priceLabel.textContent = `🪙 ${price}`;
      card.appendChild(priceLabel);

      const action = document.createElement('button');
      action.dataset.testid = `catalog-action-egg-${definition.id}`;
      action.textContent = translate(language, 'buy');
      // One growing Pet at a time: an egg cannot be bought while another egg or Hatchling waits.
      action.disabled = busy || state.coins < price;
      action.addEventListener('click', () => onBuyEgg(definition.id));
      card.appendChild(action);

      if (busy) {
        const hint = document.createElement('div');
        hint.className = 'catalog-hint';
        hint.dataset.testid = `catalog-egg-busy-${definition.id}`;
        hint.textContent = translate(language, 'oneEggAtATime');
        card.appendChild(hint);
      }

      list.appendChild(card);
    }
  }

  function renderSnacks(): void {
    const card = document.createElement('div');
    card.className = 'catalog-card';
    card.dataset.testid = 'catalog-cookies';

    const img = document.createElement('img');
    img.draggable = false;
    img.src = 'assets/snack-box.svg';
    img.alt = translate(language, 'cookies');
    card.appendChild(img);

    const price = document.createElement('div');
    price.className = 'catalog-price';
    price.textContent = `🪙 ${config.cookies.price}`;
    card.appendChild(price);

    const cookieCount = document.createElement('div');
    cookieCount.className = 'catalog-count';
    cookieCount.dataset.testid = 'catalog-cookies-count';
    cookieCount.textContent = `${translate(language, 'cookies')}: ${state.cookies}`;
    card.appendChild(cookieCount);

    const cookieAction = document.createElement('button');
    cookieAction.textContent = `${translate(language, 'buyCookies')} (${config.cookies.bundleSize})`;
    cookieAction.disabled = state.coins < config.cookies.price;
    cookieAction.dataset.testid = 'catalog-action-cookies';
    cookieAction.addEventListener('click', onBuyCookies);
    card.appendChild(cookieAction);

    list.appendChild(card);
  }

  refreshCategory();

  wrap.appendChild(list);

  root.appendChild(wrap);
}
