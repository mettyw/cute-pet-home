import { isInteractableRoomItem } from './catalog';
import {
  allocatePetId,
  drawCoat,
  fallbackPet,
  isValidPetId,
  petIdCounterValue,
  pickStartingPet,
  resolveCoat,
  resolvePet,
  resolvePetName,
} from './pet';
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
export const START_POSITION = { x: 0, y: 60 };

export function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function randomIntBetween(min: number, max: number): number {
  return Math.floor(randomBetween(min, max + 1));
}

// Moods, reactions and the tap clock belong to a single session and start
// fresh every time the game loads.
export function freshPetSession(config: Config): Pick<PetState, PetSessionFields> {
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

/**
 * A Pet in its egg, with a freshly drawn coat and tap and baby ranges. Allocates
 * the next unique Pet ID and advances the state's counter.
 */
export function createEgg(
  state: Pick<EngineState, 'pets' | 'nextPetId'>,
  config: Config,
  definitionId: string,
): PetState {
  const [minTaps, maxTaps] = config.egg.tapCountRange;
  const [minFeeds, maxFeeds] = config.baby.feedCountRange;
  const definition = resolvePet(config, definitionId);

  return {
    id: allocatePetId(state),
    definitionId: definition.id,
    name: '',
    coat: drawCoat(definition),
    stage: 'egg',
    position: { ...START_POSITION },
    eggTapsDone: 0,
    eggTapTarget: randomIntBetween(minTaps, maxTaps),
    babyFeedTarget: randomIntBetween(minFeeds, maxFeeds),
    babyFeedsDone: 0,
    babyPromptDue: false,
    ownedOutfits: [],
    equippedOutfits: [],
    ...freshPetSession(config),
  };
}

function restorePet(config: Config, saved: SavedPet, petId: string): PetState {
  const definition = resolvePet(config, saved.definitionId);
  const pet: PetState = {
    id: petId,
    definitionId: definition.id,
    name: resolvePetName(config, definition.id, saved.name),
    coat: resolveCoat(definition, saved.coat),
    stage: saved.stage,
    position: { ...saved.position },
    eggTapsDone: saved.eggTapsDone,
    eggTapTarget: saved.eggTapTarget,
    babyFeedTarget: saved.babyFeedTarget,
    babyFeedsDone: saved.babyFeedsDone,
    babyPromptDue: saved.babyPromptDue,
    ownedOutfits: [...saved.ownedOutfits],
    equippedOutfits: [...saved.equippedOutfits],
    ...freshPetSession(config),
  };
  if (pet.stage === 'egg') {
    // Older saves may have drawn a tap target above the current range; clamp
    // so every remaining tap still reveals a crack.
    const [minTaps, maxTaps] = config.egg.tapCountRange;
    pet.eggTapTarget = Math.min(Math.max(pet.eggTapTarget, minTaps), maxTaps);
    pet.eggTapsDone = Math.min(pet.eggTapsDone, pet.eggTapTarget);
  } else if (pet.stage === 'hatchling') {
    // Older saves could still carry a part-way Baby Stage timer. With no timer,
    // a Hatchling is ready to grow as soon as all its feeds are done.
    settleHatchling(pet);
  } else {
    pet.babyPromptDue = false;
  }
  return pet;
}

function petToSave(pet: PetState): SavedPet {
  return {
    id: pet.id,
    definitionId: pet.definitionId,
    name: pet.name,
    coat: { ...pet.coat },
    stage: pet.stage,
    position: { ...pet.position },
    eggTapsDone: pet.eggTapsDone,
    eggTapTarget: pet.eggTapTarget,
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
    const savedPets = Array.isArray(save.pets) ? save.pets : [];
    // Preserve valid unique Pet IDs in order; missing, malformed, or duplicate
    // ids are repaired with freshly allocated ids. Every entry is kept, even
    // when several share a Pet Definition.
    const assignedIds: (string | null)[] = new Array(savedPets.length).fill(null);
    const usedIds = new Set<string>();
    let maxCounter = 0;
    for (let index = 0; index < savedPets.length; index++) {
      const candidate = (savedPets[index] as { id?: unknown } | null)?.id;
      if (!isValidPetId(candidate) || usedIds.has(candidate)) continue;
      assignedIds[index] = candidate;
      usedIds.add(candidate);
      const counter = petIdCounterValue(candidate);
      if (counter !== null && counter > maxCounter) maxCounter = counter;
    }
    const savedCounter =
      Number.isSafeInteger(save.nextPetId) && save.nextPetId > 0 ? save.nextPetId : 1;
    const state: EngineState = {
      pets: [],
      nextPetId: Math.max(savedCounter, maxCounter + 1),
      coins: save.coins,
      cookies: save.cookies,
      ownedItems: [...save.ownedItems],
      placedFurniture: withRequiredRoomItems(config, [...save.placedFurniture], save.ownedItems),
      completedPrompts: [...save.completedPrompts],
      interactedItems: [...save.interactedItems],
      paused: false,
      minigame: null,
    };
    for (let index = 0; index < savedPets.length; index++) {
      const saved = savedPets[index];
      const petId = assignedIds[index] ?? allocatePetId(state);
      state.pets.push(restorePet(config, saved, petId));
    }
    if (state.pets.length === 0) {
      state.pets.push(createEgg(state, config, fallbackPet(config).id));
    }
    return state;
  }

  const state: EngineState = {
    pets: [],
    nextPetId: 1,
    coins: config.startingCoins,
    cookies: config.cookies.startingCookies,
    ownedItems: [],
    placedFurniture: withRequiredRoomItems(config, [...config.starterFurniture], []),
    completedPrompts: [],
    interactedItems: [],
    paused: false,
    minigame: null,
  };
  state.pets.push(createEgg(state, config, pickStartingPet(config).id));
  return state;
}

export function toSave(state: EngineState): SaveState {
  return {
    version: 9,
    pets: state.pets.map(petToSave),
    nextPetId: state.nextPetId,
    coins: state.coins,
    cookies: state.cookies,
    ownedItems: [...state.ownedItems],
    placedFurniture: [...state.placedFurniture],
    completedPrompts: [...state.completedPrompts],
    interactedItems: [...state.interactedItems],
  };
}

/** Resets the game to a fresh save with a newly drawn starting Pet. */
export function resetGame(state: EngineState, config: Config): void {
  Object.assign(state, createEngine(config, null));
}

export function setPaused(state: EngineState, paused: boolean): void {
  state.paused = paused;
}

export function tick(state: EngineState, _seconds: number): void {
  if (state.paused) return;

  for (const pet of state.pets) {
    if (pet.stage === 'egg') {
      // The egg hatches only after the drawn number of deliberate taps; there is
      // no timer, so time alone never hatches it.
      if (pet.eggTapsDone >= pet.eggTapTarget) {
        startHatchling(pet);
      }
    }
  }
}

// Baby Stage growth is purely feed-driven: the prompt stays due and the
// Hatchling grows up as soon as the drawn number of feeds is complete.
function settleHatchling(pet: PetState): void {
  if (pet.babyFeedsDone >= pet.babyFeedTarget) {
    pet.stage = 'grown';
    pet.babyPromptDue = false;
    return;
  }
  pet.stage = 'hatchling';
  pet.babyPromptDue = true;
}

export function startHatchling(pet: PetState): void {
  pet.stage = 'hatchling';
  settleHatchling(pet);
}

export function giveBottle(pet: PetState): void {
  if (pet.stage !== 'hatchling' || !pet.babyPromptDue) return;
  pet.babyFeedsDone += 1;
  settleHatchling(pet);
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
    startHatchling(pet);
  }
}
