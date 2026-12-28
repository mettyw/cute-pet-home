import { resolvePet } from './pet';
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
      petId: resolvePet(config, save.petId).id,
      stage: save.stage,
      coins: save.coins,
      eggTapsDone: save.eggTapsDone,
      eggTapTarget: save.eggTapTarget,
      lastTapAtSeconds: save.lastTapAtSeconds,
      babyElapsedSeconds: save.babyElapsedSeconds,
      babyDurationSeconds: save.babyDurationSeconds,
      babyFeedTarget: save.babyFeedTarget,
      babyFeedsDone: save.babyFeedsDone,
      babyPromptDue: save.babyPromptDue,
      petName: save.petName,
      petPosition: { ...save.petPosition },
      petReactionUntil: 0,
      petExpression: 'neutral',
      petExpressionUntil: 0,
      petExpressionNextChangeAt: config.pet.expressionCooldownSeconds,
      petInteraction: null,
      petDesire: null,
      petDesireUntil: 0,
      petDesireNextAt: Math.min(
        config.pet.snackCravingCooldownSeconds,
        config.pet.itemDesireCooldownSeconds,
      ),
      petEating: false,
      petEatingUntil: 0,
      petHearts: false,
      petHeartsUntil: 0,
      cookies: save.cookies,
      equippedOutfits: [...save.equippedOutfits],
      ownedItems: [...save.ownedItems],
      placedFurniture: [...save.placedFurniture],
      completedPrompts: [...save.completedPrompts],
      interactedItems: [...save.interactedItems],
      paused: false,
      minigame: null,
    };
  }

  const [minTaps, maxTaps] = config.egg.tapCountRange;
  const [minBaby, maxBaby] = config.baby.durationRangeSeconds;
  const [minFeeds, maxFeeds] = config.baby.feedCountRange;

  return {
    petId: resolvePet(config, config.pets.startingPetId).id,
    stage: 'egg',
    coins: config.startingCoins,
    eggTapsDone: 0,
    eggTapTarget: randomIntBetween(minTaps, maxTaps),
    lastTapAtSeconds: -MIN_TAP_INTERVAL_SECONDS,
    babyElapsedSeconds: 0,
    babyDurationSeconds: randomBetween(minBaby, maxBaby),
    babyFeedTarget: randomIntBetween(minFeeds, maxFeeds),
    babyFeedsDone: 0,
    babyPromptDue: false,
    petName: '',
    petPosition: { x: 50, y: 60 },
    petReactionUntil: 0,
    petExpression: 'neutral',
    petExpressionUntil: 0,
    petExpressionNextChangeAt: config.pet.expressionCooldownSeconds,
    petInteraction: null,
    petDesire: null,
    petDesireUntil: 0,
    petDesireNextAt: Math.min(
      config.pet.snackCravingCooldownSeconds,
      config.pet.itemDesireCooldownSeconds,
    ),
    petEating: false,
    petEatingUntil: 0,
    petHearts: false,
    petHeartsUntil: 0,
    cookies: config.cookies.startingCookies,
    equippedOutfits: [],
    ownedItems: [],
    placedFurniture: [...config.starterFurniture],
    completedPrompts: [],
    interactedItems: [],
    paused: false,
    minigame: null,
  };
}

export function toSave(state: EngineState): SaveState {
  return {
    version: 3,
    petId: state.petId,
    stage: state.stage,
    coins: state.coins,
    eggTapsDone: state.eggTapsDone,
    eggTapTarget: state.eggTapTarget,
    lastTapAtSeconds: state.lastTapAtSeconds,
    babyElapsedSeconds: state.babyElapsedSeconds,
    babyDurationSeconds: state.babyDurationSeconds,
    babyFeedTarget: state.babyFeedTarget,
    babyFeedsDone: state.babyFeedsDone,
    babyPromptDue: state.babyPromptDue,
    petName: state.petName,
    petPosition: { ...state.petPosition },
    cookies: state.cookies,
    equippedOutfits: [...state.equippedOutfits],
    ownedItems: [...state.ownedItems],
    placedFurniture: [...state.placedFurniture],
    completedPrompts: [...state.completedPrompts],
    interactedItems: [...state.interactedItems],
  };
}

export function setPaused(state: EngineState, paused: boolean): void {
  state.paused = paused;
}

export function tick(state: EngineState, seconds: number): void {
  if (state.paused) return;

  if (state.stage === 'egg') {
    // The egg hatches only after the drawn number of deliberate taps; there is
    // no timer, so time alone never hatches it.
    if (state.eggTapsDone >= state.eggTapTarget) {
      state.stage = 'hatchling';
    }
    return;
  }

  if (state.stage === 'hatchling') {
    // Growth pauses while a bottle prompt is pending; nothing is ever lost.
    if (state.babyPromptDue) return;
    state.babyElapsedSeconds = Math.min(
      state.babyElapsedSeconds + seconds,
      state.babyDurationSeconds,
    );
    maybeShowBottlePrompt(state);
    if (
      state.babyElapsedSeconds >= state.babyDurationSeconds &&
      state.babyFeedsDone >= state.babyFeedTarget
    ) {
      state.stage = 'grown';
    }
  }
}

function maybeShowBottlePrompt(state: EngineState): void {
  if (state.babyPromptDue) return;
  if (state.babyFeedsDone >= state.babyFeedTarget) return;
  const feedsDue = state.babyFeedsDone + 1;
  const dueAt = (state.babyDurationSeconds * feedsDue) / (state.babyFeedTarget + 1);
  if (state.babyElapsedSeconds >= dueAt) {
    state.babyPromptDue = true;
  }
}

export function giveBottle(state: EngineState): void {
  if (state.stage !== 'hatchling' || !state.babyPromptDue) return;
  state.babyFeedsDone += 1;
  state.babyPromptDue = false;
  if (
    state.babyElapsedSeconds >= state.babyDurationSeconds &&
    state.babyFeedsDone >= state.babyFeedTarget
  ) {
    state.stage = 'grown';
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
  if (state.eggTapsDone >= state.eggTapTarget) {
    state.stage = 'hatchling';
  }
}
