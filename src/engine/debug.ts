import { createEngine } from './engine';
import { pickDefaultName } from './pet';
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
    pet.stage = 'hatchling';
    pet.babyPromptDue = pet.babyFeedsDone < pet.babyFeedTarget;
  }
}

export function growUp(state: EngineState, config: Config): void {
  for (const pet of state.pets) {
    if (pet.stage === 'grown') continue;
    pet.stage = 'grown';
    pet.babyPromptDue = false;
    pet.babyFeedsDone = pet.babyFeedTarget;
    if (!pet.name) {
      pet.name = pickDefaultName(config, pet);
    }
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

export function resetGame(state: EngineState, config: Config): void {
  Object.assign(state, createEngine(config, null));
}
