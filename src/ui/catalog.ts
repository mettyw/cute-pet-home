import type { Config, EngineState } from '../engine/types';
import { getItemName, translate, type Language } from '../i18n';

type ShopCategory = 'room' | 'outfit' | 'snacks';

const SHOP_CATEGORIES: ShopCategory[] = ['room', 'outfit', 'snacks'];

function categoryLabel(language: Language, category: ShopCategory): string {
  switch (category) {
    case 'room':
      return translate(language, 'categoryRoomItems');
    case 'outfit':
      return translate(language, 'categoryOutfits');
    case 'snacks':
      return translate(language, 'categorySnacks');
  }
}

export function renderCatalog(
  root: HTMLElement,
  state: EngineState,
  config: Config,
  activeCategoryProp: ShopCategory,
  onCategoryChange: (category: ShopCategory) => void,
  onBuy: (id: string) => void,
  onRemove: (id: string) => void,
  onPlace: (id: string) => void,
  onBuyCookies: () => void,
  onLeave: () => void,
  language: Language,
): void {
  root.innerHTML = '';

  const wrap = document.createElement('div');
  wrap.className = 'minigame';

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

  interface CatalogItemLike {
    id: string;
    price: number;
  }

  function renderItemCard(item: CatalogItemLike & { kind: string }): HTMLDivElement {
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

  function setupItemAction(action: HTMLButtonElement, item: CatalogItemLike & { kind: string }): void {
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

    if (activeCategory === 'snacks') {
      renderSnacks();
    } else {
      for (const item of config.catalog.filter((entry) => entry.kind === activeCategory)) {
        list.appendChild(renderItemCard(item as CatalogItemLike & { kind: string }));
      }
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

  const leave = document.createElement('button');
  leave.className = 'leave-button';
  leave.textContent = translate(language, 'backToRoom');
  leave.dataset.testid = 'leave-catalog';
  leave.addEventListener('click', onLeave);
  wrap.appendChild(leave);

  root.appendChild(wrap);
}
