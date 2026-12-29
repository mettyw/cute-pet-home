import type { Coat, Config, EngineState, PetDefinition, PetState } from './types';

// Walkable floor bounds derived from public/assets/room.svg (viewBox 0 0 1200 600).
// The floor rect runs y=374–600 px → 62.33–100% room Y, full width x=0–1200 px → 0–100%.
// The bounds are for the pet sprite's CENTER (the wrapper is anchored with
// translate(-50%, -50%) and is 22% of the room wide), so they are inset by the
// sprite's half-extent: the pet stays fully on the floor artwork and on-screen.
export const ROOM_MIN_X = 5;
export const ROOM_MAX_X = 95;
export const ROOM_MIN_Y = 70;
export const ROOM_MAX_Y = 92;

/** The Pet that hatches from the free Starter Egg: a random configured Pet. */
export function pickStartingPet(config: Config): PetDefinition {
  return config.pets.list[Math.floor(Math.random() * config.pets.list.length)];
}

/** The first configured Pet, used when a saved Pet id is missing or unknown. */
export function fallbackPet(config: Config): PetDefinition {
  return config.pets.list[0];
}

export function resolvePet(config: Config, petId: string): PetDefinition {
  return config.pets.list.find((pet) => pet.id === petId) ?? fallbackPet(config);
}

/** The Pet Definition a Pet belongs to. */
export function petDefinition(config: Config, pet: PetState): PetDefinition {
  return resolvePet(config, pet.id);
}

const DEFAULT_PATTERN = 'plain';

/** Draws a Coat uniformly and independently from the Pet Definition's allowed lists. */
export function drawCoat(definition: PetDefinition): Coat {
  return {
    palette: definition.palettes[Math.floor(Math.random() * definition.palettes.length)],
    pattern: definition.patterns[Math.floor(Math.random() * definition.patterns.length)],
  };
}

/**
 * Resolves a saved Coat one axis at a time against the allowed palette and
 * pattern IDs, replacing only a missing, malformed, or unknown half with the
 * deterministic default (first palette; `plain`). Never draws randomly.
 * Shared by engine restore and the UI renderer so both apply the same rule.
 */
export function resolveCoatParts(
  saved: unknown,
  palettes: readonly string[],
  patterns: readonly string[],
  defaultPalette?: string,
): Coat {
  const paletteIds = Array.isArray(palettes) ? palettes : [];
  const patternIds = Array.isArray(patterns) ? patterns : [];
  const coat = (typeof saved === 'object' && saved !== null ? saved : {}) as {
    palette?: unknown;
    pattern?: unknown;
  };
  return {
    palette:
      typeof coat.palette === 'string' && paletteIds.includes(coat.palette)
        ? coat.palette
        : (defaultPalette ?? paletteIds[0] ?? ''),
    pattern:
      typeof coat.pattern === 'string' && patternIds.includes(coat.pattern)
        ? coat.pattern
        : DEFAULT_PATTERN,
  };
}

/** Restores a saved Coat against the Pet Definition's allowed lists. */
export function resolveCoat(definition: PetDefinition, saved: unknown): Coat {
  return resolveCoatParts(saved, definition.palettes, definition.patterns);
}

/** Every Grown Pet, in the order the Pets were acquired. */
export function grownPets(state: EngineState): PetState[] {
  return state.pets.filter((pet) => pet.stage === 'grown');
}

/** The Pet with the given id, if it exists in the game. */
export function petById(state: EngineState, petId: string): PetState | undefined {
  return state.pets.find((pet) => pet.id === petId);
}

/** The Pet that is still an egg or a Hatchling; at most one Pet grows up at a time. */
export function growingPet(state: EngineState): PetState | undefined {
  return state.pets.find((pet) => pet.stage !== 'grown');
}

export function pickDefaultName(config: Config, pet: PetState): string {
  const names = petDefinition(config, pet).defaultNames;
  return names[Math.floor(Math.random() * names.length)];
}

/** Gives a nameless Pet its configured default name. */
export function ensureDefaultName(config: Config, pet: PetState): void {
  if (!pet.name) pet.name = pickDefaultName(config, pet);
}

export function setPetPosition(pet: PetState, x: number, y: number): void {
  pet.position = {
    x: Math.min(Math.max(x, ROOM_MIN_X), ROOM_MAX_X),
    y: Math.min(Math.max(y, ROOM_MIN_Y), ROOM_MAX_Y),
  };
}

// Dragging is a direct player action: the pet goes where it is dropped, even
// outside the walkable floor (e.g. onto the sofa), but is clamped to room
// bounds [0, 100] so dropping the pointer outside the viewport cannot store an
// off-room position. The floor bounds apply again as soon as the pet starts
// wandering (movePetToward clamps).
export function dragPetTo(pet: PetState, x: number, y: number): void {
  pet.position = {
    x: Math.min(Math.max(x, 0), 100),
    y: Math.min(Math.max(y, 0), 100),
  };
}

export function petWanderTarget(): { x: number; y: number } {
  const x = ROOM_MIN_X + Math.random() * (ROOM_MAX_X - ROOM_MIN_X);
  const y = ROOM_MIN_Y + Math.random() * (ROOM_MAX_Y - ROOM_MIN_Y);
  return { x, y };
}

export function effectiveWanderSpeed(config: Config, pointerOver: boolean): number {
  return pointerOver
    ? config.pet.wanderSpeed * config.pet.pointerOverSpeedFactor
    : config.pet.wanderSpeed;
}

export function movePetToward(
  pet: PetState,
  target: { x: number; y: number },
  seconds: number,
  speed: number,
): void {
  const dx = target.x - pet.position.x;
  const dy = target.y - pet.position.y;
  const distance = Math.hypot(dx, dy);
  if (distance === 0) return;
  const step = Math.min(distance, speed * seconds);
  const nextX = pet.position.x + (dx / distance) * step;
  const nextY = pet.position.y + (dy / distance) * step;
  // Clamp to the walkable floor area so the pet never wanders onto the wall,
  // including when recovering from a stale save with an out-of-bounds position.
  setPetPosition(pet, nextX, nextY);
}

export function petReaction(pet: PetState, config: Config, nowSeconds: number): void {
  if (pet.stage !== 'grown') return;
  pet.reactionUntil = nowSeconds + config.pet.reactionSeconds;
  showVeryHappy(pet, config, nowSeconds);
}

export function showVeryHappy(pet: PetState, config: Config, nowSeconds: number): void {
  if (pet.stage !== 'grown') return;
  // A pet with an active desire stays neutral until the desire is satisfied.
  if (pet.desire) return;
  pet.expression = 'very-happy';
  pet.expressionUntil = nowSeconds + config.pet.veryHappySeconds;
}

export function showSuperHappy(pet: PetState, config: Config, nowSeconds: number): void {
  if (pet.stage !== 'grown') return;
  // A pet with an active desire stays neutral until the desire is satisfied.
  if (pet.desire) return;
  pet.expression = 'super-happy';
  pet.expressionUntil = nowSeconds + config.pet.superHappySeconds;
}

function itemDesireCandidates(state: EngineState, config: Config): string[] {
  return state.placedFurniture.filter((id) => {
    if (!state.ownedItems.includes(id)) return false;
    const item = config.catalog.find((entry) => entry.id === id);
    return Boolean(item && item.kind === 'room' && item.interaction);
  });
}

export function updatePetDesire(
  state: EngineState,
  pet: PetState,
  config: Config,
  nowSeconds: number,
): void {
  if (pet.stage !== 'grown') return;
  if (pet.desire) {
    if (nowSeconds >= pet.desireUntil) {
      pet.desire = null;
      pet.desireNextAt = nowSeconds + config.pet.snackCravingCooldownSeconds;
    }
    return;
  }
  if (nowSeconds < pet.desireNextAt) return;
  // No new desire while the pet is already busy interacting with an item.
  if (pet.interaction) return;
  const candidates = itemDesireCandidates(state, config);
  const roll = Math.random();
  if (roll < config.pet.snackCravingChance) {
    pet.desire = { kind: 'snack' };
    pet.desireUntil = nowSeconds + config.pet.snackCravingSeconds;
  } else if (
    candidates.length > 0 &&
    roll < config.pet.snackCravingChance + config.pet.itemDesireChance
  ) {
    const itemId = candidates[Math.floor(Math.random() * candidates.length)];
    pet.desire = { kind: 'item', itemId };
    pet.desireUntil = nowSeconds + config.pet.itemDesireSeconds;
  } else {
    pet.desireNextAt = nowSeconds + config.pet.snackCravingCooldownSeconds;
    return;
  }
  // A pet with a desire is always neutral until the desire is satisfied.
  pet.expression = 'neutral';
  pet.expressionUntil = 0;
}

export function feedSnack(
  state: EngineState,
  pet: PetState,
  config: Config,
  nowSeconds: number,
): boolean {
  if (pet.stage !== 'grown') return false;
  if (state.cookies <= 0) return false;
  state.cookies -= 1;
  pet.eating = true;
  pet.eatingUntil = nowSeconds + config.pet.eatingSeconds;
  if (pet.desire?.kind === 'snack') {
    // A craving satisfied: the pet is super happy.
    pet.desire = null;
    pet.desireUntil = 0;
    pet.desireNextAt = nowSeconds + config.pet.snackCravingCooldownSeconds;
    showSuperHappy(pet, config, nowSeconds);
    showHearts(pet, config, nowSeconds);
    return true;
  }
  // A snack without a craving is still eaten, but only makes the pet happy —
  // unless another desire is active, in which case the pet stays neutral.
  if (!pet.desire) {
    pet.expression = 'happy';
    pet.expressionUntil = nowSeconds + config.pet.veryHappySeconds;
  }
  return true;
}

/**
 * Feeds a Snack without choosing a Pet (tapping the snack box): the Grown Pet
 * that craves a Snack eats it, or otherwise the first Grown Pet.
 */
export function feedSnackFromBox(
  state: EngineState,
  config: Config,
  nowSeconds: number,
): boolean {
  const grown = grownPets(state);
  const fed = grown.find((pet) => pet.desire?.kind === 'snack') ?? grown[0];
  return fed ? feedSnack(state, fed, config, nowSeconds) : false;
}

export function satisfyItemDesire(
  pet: PetState,
  config: Config,
  itemId: string,
  nowSeconds: number,
): boolean {
  if (pet.stage !== 'grown') return false;
  if (pet.desire?.kind !== 'item' || pet.desire.itemId !== itemId) return false;
  pet.desire = null;
  pet.desireUntil = 0;
  pet.desireNextAt = nowSeconds + config.pet.itemDesireCooldownSeconds;
  showSuperHappy(pet, config, nowSeconds);
  showHearts(pet, config, nowSeconds);
  return true;
}

export function showHearts(pet: PetState, config: Config, nowSeconds: number): void {
  if (pet.stage !== 'grown') return;
  pet.hearts = true;
  pet.heartsUntil = nowSeconds + config.pet.heartsSeconds;
}

export function updatePetExpression(pet: PetState, config: Config, nowSeconds: number): void {
  if (pet.stage !== 'grown') return;
  if (pet.expression === 'very-happy' || pet.expression === 'super-happy') {
    if (nowSeconds < pet.expressionUntil) return;
    pet.expression = 'neutral';
    pet.expressionUntil = 0;
    pet.expressionNextChangeAt = nowSeconds + config.pet.expressionCooldownSeconds;
    return;
  }
  if (nowSeconds < pet.expressionNextChangeAt) return;
  if (pet.desire) {
    pet.expression = 'neutral';
    pet.expressionNextChangeAt = nowSeconds + config.pet.expressionCooldownSeconds;
    return;
  }
  pet.expression = Math.random() < config.pet.happyChance ? 'happy' : 'neutral';
  pet.expressionNextChangeAt = nowSeconds + config.pet.expressionCooldownSeconds;
}

export function endPetEatingIfDue(pet: PetState, nowSeconds: number): boolean {
  if (pet.eating && nowSeconds >= pet.eatingUntil) {
    pet.eating = false;
    return true;
  }
  return false;
}

export function endPetHeartsIfDue(pet: PetState, nowSeconds: number): boolean {
  if (pet.hearts && nowSeconds >= pet.heartsUntil) {
    pet.hearts = false;
    return true;
  }
  return false;
}

export function isPetReacting(pet: PetState, nowSeconds: number): boolean {
  return pet.stage === 'grown' && nowSeconds < pet.reactionUntil;
}

export function setPetName(pet: PetState, name: string): void {
  const trimmed = name.trim().slice(0, 20);
  if (trimmed.length > 0) {
    pet.name = trimmed;
  }
}

function interactionSpot(
  config: Config,
  itemId: string,
): { x: number; y: number } | null {
  const item = config.catalog.find((entry) => entry.id === itemId);
  if (!item || item.kind !== 'room' || !item.interaction) return null;
  return { x: item.position.x, y: item.position.y - 8 };
}

// Where a pet can actually walk to on the floor before playing with an
// item: the interaction spot clamped into the walkable bounds (the sofa spot
// sits above the floor, so the pet approaches from the floor and then
// snaps onto the item when the interaction starts).
export function interactionApproachSpot(
  config: Config,
  itemId: string,
): { x: number; y: number } | null {
  const spot = interactionSpot(config, itemId);
  if (!spot) return null;
  return {
    x: Math.min(Math.max(spot.x, ROOM_MIN_X), ROOM_MAX_X),
    y: Math.min(Math.max(spot.y, ROOM_MIN_Y), ROOM_MAX_Y),
  };
}

/** Whether a Pet other than the given one is playing with the room item. */
export function isItemInUseByOtherPet(
  state: EngineState,
  pet: PetState,
  itemId: string,
): boolean {
  return state.pets.some((other) => other !== pet && other.interaction?.item === itemId);
}

export function startPetInteraction(
  state: EngineState,
  pet: PetState,
  config: Config,
  itemId: string,
  nowSeconds: number,
  byPlayer = true,
): boolean {
  if (pet.stage !== 'grown') return false;
  if (!state.ownedItems.includes(itemId)) return false;
  if (!state.placedFurniture.includes(itemId)) return false;
  const spot = interactionSpot(config, itemId);
  if (!spot) return false;
  pet.position = spot;
  pet.interaction = { item: itemId, until: nowSeconds + config.pet.interactionSeconds };
  // Only a player-driven interaction fulfils a desire (and shows hearts);
  // the pet's own autonomous play never does.
  if (byPlayer && satisfyItemDesire(pet, config, itemId, nowSeconds)) {
    return true;
  }
  showVeryHappy(pet, config, nowSeconds);
  return true;
}

function autonomousInteractionCandidates(state: EngineState, pet: PetState, config: Config): string[] {
  return state.placedFurniture.filter((id) => {
    if (!state.ownedItems.includes(id)) return false;
    const item = config.catalog.find((entry) => entry.id === id);
    // Pets never crowd onto an item another Pet is playing with.
    return Boolean(item && item.kind === 'room' && item.interaction) &&
      !isItemInUseByOtherPet(state, pet, id);
  });
}

export function pickAutonomousInteraction(
  state: EngineState,
  pet: PetState,
  config: Config,
): string | null {
  if (pet.stage !== 'grown') return null;
  if (pet.interaction) return null;
  const candidates = autonomousInteractionCandidates(state, pet, config);
  if (candidates.length === 0) return null;
  if (Math.random() >= config.pet.autonomousInteractionChance) return null;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function isPetInteracting(pet: PetState, nowSeconds: number): boolean {
  return pet.interaction !== null && nowSeconds < pet.interaction.until;
}

export function endPetInteractionIfDue(pet: PetState, nowSeconds: number): boolean {
  if (pet.interaction && nowSeconds >= pet.interaction.until) {
    pet.interaction = null;
    return true;
  }
  return false;
}
