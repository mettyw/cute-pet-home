import { startHatchling } from './engine';
import { ensureDefaultName } from './pet';
import type { Config, EngineState } from './types';

export const DEBUG_COIN_AMOUNT = 5;
export const DEBUG_COOKIE_AMOUNT = 3;

export function isDebugEnabled(search: string): boolean {
  return new URLSearchParams(search).has('debug');
}

export function addDebugCoins(state: EngineState): void {
  state.coins += DEBUG_COIN_AMOUNT;
}

export function addDebugCookies(state: EngineState): void {
  state.cookies += DEBUG_COOKIE_AMOUNT;
}

export function instantHatch(state: EngineState): void {
  for (const pet of state.pets) {
    if (pet.stage !== 'egg') continue;
    pet.eggTapsDone = pet.eggTapTarget;
    startHatchling(pet);
  }
}

export function growUp(state: EngineState, config: Config): void {
  for (const pet of state.pets) {
    if (pet.stage === 'grown') continue;
    pet.stage = 'grown';
    pet.babyPromptDue = false;
    pet.babyFeedsDone = pet.babyFeedTarget;
    ensureDefaultName(config, pet);
  }
}

export function resetPurchases(state: EngineState, config: Config): void {
  state.ownedItems = [];
  state.placedFurniture = [...config.starterFurniture];
  for (const pet of state.pets) {
    pet.ownedOutfits = [];
    pet.equippedOutfits = [];
  }
}

/** Removes the most recently acquired Pet, keeping at least one Pet. */
export function deletePet(state: EngineState): boolean {
  if (state.pets.length <= 1) return false;
  state.pets.pop();
  return true;
}
