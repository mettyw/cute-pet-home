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
  if (state.stage !== 'egg') return;
  state.eggTapsDone = state.eggTapTarget;
  state.stage = 'hatchling';
}

export function growUp(state: EngineState, config: Config): void {
  if (state.stage === 'grown') return;
  state.stage = 'grown';
  state.babyPromptDue = false;
  state.babyElapsedSeconds = state.babyDurationSeconds;
  state.babyFeedsDone = state.babyFeedTarget;
  if (!state.petName) {
    state.petName = pickDefaultName(config, state);
  }
}

export function resetPurchases(state: EngineState, config: Config): void {
  state.ownedItems = [];
  state.equippedOutfits = [];
  state.placedFurniture = [...config.starterFurniture];
}

export function resetGame(state: EngineState, config: Config): void {
  Object.assign(state, createEngine(config, null));
}
