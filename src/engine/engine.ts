import { isInteractableRoomItem } from './catalog';
import { fallbackPet, pickStartingPet, resolvePet } from './pet';
import type {
  Config,
  EngineState,
  PetSessionFields,
  PetState,
  SaveState,
  SavedPet,
} from './types';

export const MIN_TAP_INTERVAL_SECONDS = 1;

/** Where a Pet sits in the Room until it starts wandering (center-relative cqw x). */
const START_POSITION = { x: 0, y: 60 };

export function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function randomIntBetween(min: number, max: number): number {
  return Math.floor(randomBetween(min, max + 1));
}

// Moods, reactions and the tap clock belong to a single session and start
// fresh every time the game loads.
function freshPetSession(config: Config): Pick<PetState, PetSessionFields> {
  return {
    lastTapAtSeconds: -MIN_TAP_INTERVAL_SECONDS,
    reactionUntil: 0,
    expression: 'neutral',
    expressionUntil: 0,
    expressionNextChangeAt: config.pet.expressionCooldownSeconds,
    interaction: null,
    desire: null,
    desireUntil: 0,
    desireNextAt: Math.min(
      config.pet.snackCravingCooldownSeconds,
      config.pet.itemDesireCooldownSeconds,
    ),
    eating: false,
    eatingUntil: 0,
    hearts: false,
    heartsUntil: 0,
  };
}

/** A Pet in its egg, with freshly drawn tap and baby ranges. */
export function createEgg(config: Config, petId: string): PetState {
  const [minTaps, maxTaps] = config.egg.tapCountRange;
  const [minBaby, maxBaby] = config.baby.durationRangeSeconds;
  const [minFeeds, maxFeeds] = config.baby.feedCountRange;

  return {
    id: resolvePet(config, petId).id,
    name: '',
    stage: 'egg',
    position: { ...START_POSITION },
    eggTapsDone: 0,
    eggTapTarget: randomIntBetween(minTaps, maxTaps),
    babyElapsedSeconds: 0,
    babyDurationSeconds: randomBetween(minBaby, maxBaby),
    babyFeedTarget: randomIntBetween(minFeeds, maxFeeds),
    babyFeedsDone: 0,
    babyPromptDue: false,
    ownedOutfits: [],
    equippedOutfits: [],
    ...freshPetSession(config),
  };
}

function restorePet(config: Config, saved: SavedPet): PetState {
  return {
    ...saved,
    id: resolvePet(config, saved.id).id,
    position: { ...saved.position },
    ownedOutfits: [...saved.ownedOutfits],
    equippedOutfits: [...saved.equippedOutfits],
    ...freshPetSession(config),
  };
}

function petToSave(pet: PetState): SavedPet {
  return {
    id: pet.id,
    name: pet.name,
    stage: pet.stage,
    position: { ...pet.position },
    eggTapsDone: pet.eggTapsDone,
    eggTapTarget: pet.eggTapTarget,
    babyElapsedSeconds: pet.babyElapsedSeconds,
    babyDurationSeconds: pet.babyDurationSeconds,
    babyFeedTarget: pet.babyFeedTarget,
    babyFeedsDone: pet.babyFeedsDone,
    babyPromptDue: pet.babyPromptDue,
    ownedOutfits: [...pet.ownedOutfits],
    equippedOutfits: [...pet.equippedOutfits],
  };
}

/**
 * Fixtures (the Wardrobe) are always in the Room, even in saves made before
 * they existed, and owned interactable Room Items are permanent, so older saves
 * that owned one without listing it as placed get it placed again.
 */
function withRequiredRoomItems(config: Config, placed: string[], owned: string[]): string[] {
  const required = config.catalog
    .filter(
      (item) =>
        item.kind === 'fixture' ||
        (isInteractableRoomItem(item) && owned.includes(item.id)),
    )
    .map((item) => item.id);
  return [...placed, ...required.filter((id) => !placed.includes(id))];
}

export function createEngine(config: Config, save: SaveState | null): EngineState {
  if (save) {
    // An unknown pet id falls back to the first configured Pet; a Pet that then
    // appears twice is kept only once, because every Pet exists at most once.
    const pets = save.pets.map((saved) => restorePet(config, saved));
    const seen = new Set<string>();
    const uniquePets = pets.filter((pet) => {
      if (seen.has(pet.id)) return false;
      seen.add(pet.id);
      return true;
    });
    if (uniquePets.length === 0) uniquePets.push(createEgg(config, fallbackPet(config).id));
    return {
      pets: uniquePets,
      coins: save.coins,
      cookies: save.cookies,
      ownedItems: [...save.ownedItems],
      placedFurniture: withRequiredRoomItems(config, [...save.placedFurniture], save.ownedItems),
      completedPrompts: [...save.completedPrompts],
      interactedItems: [...save.interactedItems],
      paused: false,
      minigame: null,
    };
  }

  return {
    pets: [createEgg(config, pickStartingPet(config).id)],
    coins: config.startingCoins,
    cookies: config.cookies.startingCookies,
    ownedItems: [],
    placedFurniture: withRequiredRoomItems(config, [...config.starterFurniture], []),
    completedPrompts: [],
    interactedItems: [],
    paused: false,
    minigame: null,
  };
}

export function toSave(state: EngineState): SaveState {
  return {
    version: 5,
    pets: state.pets.map(petToSave),
    coins: state.coins,
    cookies: state.cookies,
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

  for (const pet of state.pets) {
    if (pet.stage === 'egg') {
      // The egg hatches only after the drawn number of deliberate taps; there is
      // no timer, so time alone never hatches it.
      if (pet.eggTapsDone >= pet.eggTapTarget) {
        pet.stage = 'hatchling';
      }
    } else if (pet.stage === 'hatchling') {
      growBaby(pet, seconds);
    }
  }
}

function growBaby(pet: PetState, seconds: number): void {
  // Growth pauses while a bottle prompt is pending; nothing is ever lost.
  if (pet.babyPromptDue) return;
  pet.babyElapsedSeconds = Math.min(
    pet.babyElapsedSeconds + seconds,
    pet.babyDurationSeconds,
  );
  maybeShowBottlePrompt(pet);
  if (
    pet.babyElapsedSeconds >= pet.babyDurationSeconds &&
    pet.babyFeedsDone >= pet.babyFeedTarget
  ) {
    pet.stage = 'grown';
  }
}

function maybeShowBottlePrompt(pet: PetState): void {
  if (pet.babyPromptDue) return;
  if (pet.babyFeedsDone >= pet.babyFeedTarget) return;
  const feedsDue = pet.babyFeedsDone + 1;
  const dueAt = (pet.babyDurationSeconds * feedsDue) / (pet.babyFeedTarget + 1);
  if (pet.babyElapsedSeconds >= dueAt) {
    pet.babyPromptDue = true;
  }
}

export function giveBottle(pet: PetState): void {
  if (pet.stage !== 'hatchling' || !pet.babyPromptDue) return;
  pet.babyFeedsDone += 1;
  pet.babyPromptDue = false;
  if (
    pet.babyElapsedSeconds >= pet.babyDurationSeconds &&
    pet.babyFeedsDone >= pet.babyFeedTarget
  ) {
    pet.stage = 'grown';
  }
}

export function tapEgg(pet: PetState, nowSeconds: number): void {
  if (pet.stage !== 'egg') return;
  if (pet.eggTapsDone >= pet.eggTapTarget) return;
  // A deliberate tap: only counts when enough time passed since the last one,
  // so rapid tapping cannot speed up hatching.
  if (nowSeconds - pet.lastTapAtSeconds < MIN_TAP_INTERVAL_SECONDS) return;
  pet.lastTapAtSeconds = nowSeconds;
  pet.eggTapsDone += 1;
  if (pet.eggTapsDone >= pet.eggTapTarget) {
    pet.stage = 'hatchling';
  }
}
