import { equipOutfit } from '../engine/shop';
import type { Config, EngineState } from '../engine/types';
import { getClosetTitle, getItemName, translate, type Language } from '../i18n';

export function renderCloset(
  root: HTMLElement,
  state: EngineState,
  config: Config,
  kittenSvg: string,
  onBuy: (id: string) => void,
  onLeave: () => void,
  language: Language,
): void {
  root.innerHTML = '';

  const wrap = document.createElement('div');
  wrap.className = 'minigame closet';

  const title = document.createElement('h2');
  title.textContent = getClosetTitle(language, state.petName || translate(language, 'yourKitten'));
  wrap.appendChild(title);

  const stage = document.createElement('div');
  stage.className = 'closet-stage';
  stage.dataset.testid = 'closet-stage';

  const kitten = document.createElement('div');
  kitten.className = 'closet-kitten';
  kitten.dataset.expression = state.petExpression;
  kitten.setAttribute('role', 'img');
  kitten.setAttribute('aria-label', translate(language, 'closetKittenAlt'));
  kitten.innerHTML = kittenSvg;
  stage.appendChild(kitten);

  for (const outfitId of state.equippedOutfits) {
    const overlay = document.createElement('img');
    overlay.draggable = false;
    overlay.src = `assets/outfits/${outfitId}.svg`;
    overlay.alt = getItemName(language, outfitId);
    overlay.className = `closet-overlay closet-overlay-${outfitId}`;
    overlay.dataset.testid = `wearing-${outfitId}`;
    stage.appendChild(overlay);
  }

  wrap.appendChild(stage);

  const outfits = config.catalog.filter((item) => item.kind === 'outfit');
  const grid = document.createElement('div');
  grid.className = 'catalog-grid';
  grid.dataset.testid = 'closet-grid';

  for (const item of outfits) {
    const card = document.createElement('div');
    card.className = 'catalog-card';
    card.dataset.testid = `closet-${item.id}`;

    const img = document.createElement('img');
    img.draggable = false;
    img.src = `assets/outfits/${item.id}.svg`;
    img.alt = getItemName(language, item.id);
    card.appendChild(img);

    const owned = state.ownedItems.includes(item.id);
    const worn = state.equippedOutfits.includes(item.id);

    const action = document.createElement('button');
    if (!owned) {
      action.textContent = `${translate(language, 'buy')} 🪙 ${item.price}`;
      action.disabled = state.coins < item.price;
      action.addEventListener('click', () => onBuy(item.id));
    } else {
      action.textContent = worn ? translate(language, 'takeOff') : translate(language, 'wear');
      action.addEventListener('click', () => {
        equipOutfit(state, item.id);
        onLeave();
      });
    }
    action.dataset.testid = `closet-action-${item.id}`;
    card.appendChild(action);

    grid.appendChild(card);
  }

  wrap.appendChild(grid);

  const leave = document.createElement('button');
  leave.className = 'leave-button';
  leave.textContent = translate(language, 'backToRoom');
  leave.dataset.testid = 'leave-closet';
  leave.addEventListener('click', onLeave);
  wrap.appendChild(leave);

  root.appendChild(wrap);
}
