import type { Config, EngineState, SaveState } from './types';

export const MIN_TAP_INTERVAL_SECONDS = 1;

export function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function randomIntBetween(min: number, max: number): number {
  return Math.floor(randomBetween(min, max + 1));
}

export function createEngine(config: Config, save: SaveState | null): EngineState {
  if (save) {
    return {
      stage: save.stage,
      coins: save.coins,
      eggElapsedSeconds: save.eggElapsedSeconds,
      eggTapsDone: save.eggTapsDone,
      eggDurationSeconds: save.eggDurationSeconds,
      eggTapTarget: save.eggTapTarget,
      lastTapAtSeconds: save.lastTapAtSeconds,
      placedFurniture: [...save.placedFurniture],
      paused: false,
      minigame: null,
    };
  }

  const [minDuration, maxDuration] = config.egg.durationRangeSeconds;
  const [minTaps, maxTaps] = config.egg.tapCountRange;

  return {
    stage: 'egg',
    coins: config.startingCoins,
    eggElapsedSeconds: 0,
    eggTapsDone: 0,
    eggDurationSeconds: randomBetween(minDuration, maxDuration),
    eggTapTarget: randomIntBetween(minTaps, maxTaps),
    lastTapAtSeconds: -MIN_TAP_INTERVAL_SECONDS,
    placedFurniture: [...config.starterFurniture],
    paused: false,
    minigame: null,
  };
}

export function toSave(state: EngineState): SaveState {
  return {
    version: 1,
    stage: state.stage,
    coins: state.coins,
    eggElapsedSeconds: state.eggElapsedSeconds,
    eggTapsDone: state.eggTapsDone,
    eggDurationSeconds: state.eggDurationSeconds,
    eggTapTarget: state.eggTapTarget,
    lastTapAtSeconds: state.lastTapAtSeconds,
    placedFurniture: [...state.placedFurniture],
  };
}

export function setPaused(state: EngineState, paused: boolean): void {
  state.paused = paused;
}

export function tick(state: EngineState, seconds: number): void {
  if (state.paused || state.stage !== 'egg') return;
  state.eggElapsedSeconds = Math.min(
    state.eggElapsedSeconds + seconds,
    state.eggDurationSeconds,
  );
  if (state.eggElapsedSeconds >= state.eggDurationSeconds) {
    state.stage = 'hatchling';
  }
}

export function tapEgg(state: EngineState, nowSeconds: number): void {
  if (state.stage !== 'egg') return;
  if (state.eggTapsDone >= state.eggTapTarget) return;
  // A deliberate tap: only counts when enough time passed since the last one,
  // so rapid tapping cannot speed up hatching.
  if (nowSeconds - state.lastTapAtSeconds < MIN_TAP_INTERVAL_SECONDS) return;
  state.lastTapAtSeconds = nowSeconds;
  state.eggTapsDone += 1;
}
