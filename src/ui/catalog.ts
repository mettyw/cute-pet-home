import type { Config, EngineState } from '../engine/types';
import { getItemName, translate, type Language } from '../i18n';

export function renderCatalog(
  root: HTMLElement,
  state: EngineState,
  config: Config,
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

  const grid = document.createElement('div');
  grid.className = 'catalog-grid';
  grid.dataset.testid = 'catalog-grid';

  for (const item of config.catalog.filter((item) => item.kind === 'room')) {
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

    const owned = state.ownedItems.includes(item.id);
    const placed = state.placedFurniture.includes(item.id);

    const action = document.createElement('button');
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
    action.dataset.testid = `catalog-action-${item.id}`;
    card.appendChild(action);

    grid.appendChild(card);
  }

  // Cookies are a consumable: always purchasable again while coins last.
  const cookieCard = document.createElement('div');
  cookieCard.className = 'catalog-card';
  cookieCard.dataset.testid = 'catalog-cookies';

  const cookieImg = document.createElement('img');
  cookieImg.draggable = false;
  cookieImg.src = 'assets/snack-box.svg';
  cookieImg.alt = translate(language, 'cookies');
  cookieCard.appendChild(cookieImg);

  const cookiePrice = document.createElement('div');
  cookiePrice.className = 'catalog-price';
  cookiePrice.textContent = `🪙 ${config.cookies.price}`;
  cookieCard.appendChild(cookiePrice);

  const cookieCount = document.createElement('div');
  cookieCount.className = 'catalog-count';
  cookieCount.dataset.testid = 'catalog-cookies-count';
  cookieCount.textContent = `${translate(language, 'cookies')}: ${state.cookies}`;
  cookieCard.appendChild(cookieCount);

  const cookieAction = document.createElement('button');
  cookieAction.textContent = `${translate(language, 'buyCookies')} (${config.cookies.bundleSize})`;
  cookieAction.disabled = state.coins < config.cookies.price;
  cookieAction.dataset.testid = 'catalog-action-cookies';
  cookieAction.addEventListener('click', onBuyCookies);
  cookieCard.appendChild(cookieAction);

  grid.appendChild(cookieCard);

  wrap.appendChild(grid);

  const leave = document.createElement('button');
  leave.className = 'leave-button';
  leave.textContent = translate(language, 'backToRoom');
  leave.dataset.testid = 'leave-catalog';
  leave.addEventListener('click', onLeave);
  wrap.appendChild(leave);

  root.appendChild(wrap);
}
