import type { CatalogItem, Config, EngineState } from './types';

export function catalogItem(config: Config, id: string): CatalogItem | undefined {
  return config.catalog.find((item) => item.id === id);
}

export function buyItem(state: EngineState, config: Config, id: string): boolean {
  const item = catalogItem(config, id);
  if (!item) return false;
  if (state.ownedItems.includes(id)) return false;
  if (state.coins < item.price) return false;

  state.coins -= item.price;
  state.ownedItems.push(id);
  if (item.kind === 'room') {
    // Room items auto-place at their fixed configured position on purchase.
    state.placedFurniture.push(id);
  }
  return true;
}

export function buyRoomItem(state: EngineState, config: Config, id: string): boolean {
  const item = catalogItem(config, id);
  if (!item || item.kind !== 'room') return false;
  return buyItem(state, config, id);
}

export function buyCookies(state: EngineState, config: Config): boolean {
  if (state.coins < config.cookies.price) return false;
  state.coins -= config.cookies.price;
  state.cookies += config.cookies.bundleSize;
  return true;
}

export function equipOutfit(state: EngineState, id: string): boolean {
  if (!state.ownedItems.includes(id)) return false;
  if (state.equippedOutfits.includes(id)) {
    state.equippedOutfits = state.equippedOutfits.filter((entry) => entry !== id);
  } else {
    state.equippedOutfits.push(id);
  }
  return true;
}

export function removeRoomItem(state: EngineState, id: string): boolean {
  const index = state.placedFurniture.indexOf(id);
  if (index === -1) return false;
  state.placedFurniture.splice(index, 1);
  return true;
}

export function placeRoomItem(state: EngineState, id: string): boolean {
  if (!state.ownedItems.includes(id)) return false;
  if (state.placedFurniture.includes(id)) return false;
  state.placedFurniture.push(id);
  return true;
}
