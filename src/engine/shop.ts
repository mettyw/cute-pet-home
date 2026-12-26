import type { CatalogItem, Config, EngineState } from './types';

export function catalogItem(config: Config, id: string): CatalogItem | undefined {
  return config.catalog.find((item) => item.id === id);
}

export function buyItem(state: EngineState, config: Config, id: string): boolean {
  const item = catalogItem(config, id);
  if (!item || item.kind !== 'room') return false;
  if (state.ownedItems.includes(id)) return false;
  if (state.coins < item.price) return false;

  state.coins -= item.price;
  state.ownedItems.push(id);
  // Room items auto-place at their fixed configured position on purchase.
  state.placedFurniture.push(id);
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
