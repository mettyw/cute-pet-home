import { createEgg } from './engine';
import type { CatalogItem, Config, EngineState, PetState } from './types';

export function catalogItem(config: Config, id: string): CatalogItem | undefined {
  return config.catalog.find((item) => item.id === id);
}

function spendCoins(state: EngineState, price: number): boolean {
  if (state.coins < price) return false;
  state.coins -= price;
  return true;
}

/** Buys a room item from the shop; room items auto-place at their fixed position. */
export function buyRoomItem(state: EngineState, config: Config, id: string): boolean {
  const item = catalogItem(config, id);
  if (!item || item.kind !== 'room') return false;
  if (state.ownedItems.includes(id)) return false;
  if (!spendCoins(state, item.price)) return false;

  state.ownedItems.push(id);
  state.placedFurniture.push(id);
  return true;
}

/**
 * Buys a Pet's egg from the shop; the Pet joins the game in the egg stage.
 * Every Pet exists at most once, and only one Pet grows up at a time.
 */
export function buyPetEgg(state: EngineState, config: Config, petId: string): boolean {
  const definition = config.pets.list.find((pet) => pet.id === petId);
  // A Pet Definition without an egg price is not for sale.
  if (!definition?.eggPrice) return false;
  if (state.pets.some((pet) => pet.id === petId)) return false;
  if (state.pets.some((pet) => pet.stage !== 'grown')) return false;
  if (!spendCoins(state, definition.eggPrice)) return false;

  state.pets.push(createEgg(config, petId));
  return true;
}

export function buyCookies(state: EngineState, config: Config): boolean {
  if (!spendCoins(state, config.cookies.price)) return false;
  state.cookies += config.cookies.bundleSize;
  return true;
}

/** Buys an outfit for one Pet; another Pet needs its own copy. */
export function buyOutfit(state: EngineState, pet: PetState, config: Config, id: string): boolean {
  const item = catalogItem(config, id);
  if (!item || item.kind !== 'outfit') return false;
  if (pet.ownedOutfits.includes(id)) return false;
  if (!spendCoins(state, item.price)) return false;

  pet.ownedOutfits.push(id);
  return true;
}

/** Puts an owned outfit on a Pet or takes it off again, at no cost. */
export function equipOutfit(pet: PetState, config: Config, id: string): boolean {
  if (!pet.ownedOutfits.includes(id)) return false;
  if (pet.equippedOutfits.includes(id)) {
    pet.equippedOutfits = pet.equippedOutfits.filter((entry) => entry !== id);
    return true;
  }
  // Wearing an accessory takes off any other equipped accessory in the same
  // category (e.g. only one pair of sunglasses, one hat, one scarf at a time).
  const category = catalogItem(config, id)?.category;
  if (category) {
    pet.equippedOutfits = pet.equippedOutfits.filter(
      (entry) => catalogItem(config, entry)?.category !== category,
    );
  }
  pet.equippedOutfits.push(id);
  return true;
}

/**
 * Removes a placed non-interactable room item. Fixtures, starter furniture and
 * interactable room items are permanent and never removable.
 */
export function removeRoomItem(state: EngineState, config: Config, id: string): boolean {
  const item = catalogItem(config, id);
  if (!item || item.kind !== 'room') return false;
  if (config.starterFurniture.includes(id)) return false;
  if (item.interaction !== null) return false;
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
