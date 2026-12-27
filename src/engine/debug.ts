import { createEngine } from './engine';
import type { Config, EngineState } from './types';

export const DEBUG_COIN_AMOUNT = 5;

export function isDebugEnabled(search: string): boolean {
  return new URLSearchParams(search).has('debug');
}

export function addDebugCoins(state: EngineState): void {
  state.coins += DEBUG_COIN_AMOUNT;
}

export function instantHatch(state: EngineState): void {
  if (state.stage !== 'egg') return;
  state.eggElapsedSeconds = state.eggDurationSeconds;
  state.stage = 'hatchling';
}

export function resetPurchases(state: EngineState, config: Config): void {
  state.ownedItems = [];
  state.equippedOutfits = [];
  state.placedFurniture = [...config.starterFurniture];
}

export function resetGame(state: EngineState, config: Config): void {
  Object.assign(state, createEngine(config, null));
}
