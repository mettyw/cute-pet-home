import type { Config, EngineState, PetDefinition } from './types';

// Walkable floor bounds derived from public/assets/room.svg (viewBox 0 0 400 600).
// The floor rect runs y=374–600 px → 62.33–100% room Y, full width x=0–400 px → 0–100%.
// The bounds are for the kitten sprite's CENTER (the wrapper is anchored with
// translate(-50%, -50%) and is 22% of the room wide), so they are inset by the
// sprite's half-extent: the kitten stays fully on the floor artwork and on-screen.
export const ROOM_MIN_X = 12;
export const ROOM_MAX_X = 88;
export const ROOM_MIN_Y = 70;
export const ROOM_MAX_Y = 92;

export function resolvePet(config: Config, petId: string): PetDefinition {
  return (
    config.pets.list.find((pet) => pet.id === petId) ??
    config.pets.list.find((pet) => pet.id === config.pets.startingPetId) ??
    config.pets.list[0]
  );
}

export function activePet(config: Config, state: EngineState): PetDefinition {
  return resolvePet(config, state.petId);
}

export function pickDefaultName(config: Config, state: EngineState): string {
  const names = activePet(config, state).defaultNames;
  return names[Math.floor(Math.random() * names.length)];
}

export function setPetPosition(
  state: EngineState,
  x: number,
  y: number,
): void {
  state.petPosition = {
    x: Math.min(Math.max(x, ROOM_MIN_X), ROOM_MAX_X),
    y: Math.min(Math.max(y, ROOM_MIN_Y), ROOM_MAX_Y),
  };
}

// Dragging is a direct player action: the pet goes exactly where it is dropped,
// even outside the walkable floor (e.g. onto the sofa). The floor bounds apply
// again as soon as the pet starts wandering (movePetToward clamps).
export function dragPetTo(state: EngineState, x: number, y: number): void {
  state.petPosition = { x, y };
}

export function petWanderTarget(): { x: number; y: number } {
  const x = ROOM_MIN_X + Math.random() * (ROOM_MAX_X - ROOM_MIN_X);
  const y = ROOM_MIN_Y + Math.random() * (ROOM_MAX_Y - ROOM_MIN_Y);
  return { x, y };
}

export function movePetToward(
  state: EngineState,
  target: { x: number; y: number },
  seconds: number,
  speed: number,
): void {
  const dx = target.x - state.petPosition.x;
  const dy = target.y - state.petPosition.y;
  const distance = Math.hypot(dx, dy);
  if (distance === 0) return;
  const step = Math.min(distance, speed * seconds);
  const nextX = state.petPosition.x + (dx / distance) * step;
  const nextY = state.petPosition.y + (dy / distance) * step;
  // Clamp to the walkable floor area so the kitten never wanders onto the wall,
  // including when recovering from a stale save with an out-of-bounds position.
  setPetPosition(state, nextX, nextY);
}

export function petReaction(state: EngineState, config: Config, nowSeconds: number): void {
  if (state.stage !== 'grown') return;
  state.petReactionUntil = nowSeconds + config.pet.reactionSeconds;
  showVeryHappy(state, config, nowSeconds);
}

export function showVeryHappy(state: EngineState, config: Config, nowSeconds: number): void {
  if (state.stage !== 'grown') return;
  // A pet with an active desire stays neutral until the desire is satisfied.
  if (state.petDesire) return;
  state.petExpression = 'very-happy';
  state.petExpressionUntil = nowSeconds + config.pet.veryHappySeconds;
}

export function showSuperHappy(state: EngineState, config: Config, nowSeconds: number): void {
  if (state.stage !== 'grown') return;
  // A pet with an active desire stays neutral until the desire is satisfied.
  if (state.petDesire) return;
  state.petExpression = 'super-happy';
  state.petExpressionUntil = nowSeconds + config.pet.superHappySeconds;
}

function itemDesireCandidates(state: EngineState, config: Config): string[] {
  return state.placedFurniture.filter((id) => {
    if (!state.ownedItems.includes(id)) return false;
    const item = config.catalog.find((entry) => entry.id === id);
    return Boolean(item && item.interaction);
  });
}

export function updatePetDesire(
  state: EngineState,
  config: Config,
  nowSeconds: number,
): void {
  if (state.stage !== 'grown') return;
  if (state.petDesire) {
    if (nowSeconds >= state.petDesireUntil) {
      state.petDesire = null;
      state.petDesireNextAt = nowSeconds + config.pet.snackCravingCooldownSeconds;
    }
    return;
  }
  if (nowSeconds < state.petDesireNextAt) return;
  // No new desire while the pet is already busy interacting with an item.
  if (state.petInteraction) return;
  const candidates = itemDesireCandidates(state, config);
  const roll = Math.random();
  if (roll < config.pet.snackCravingChance) {
    state.petDesire = { kind: 'snack' };
    state.petDesireUntil = nowSeconds + config.pet.snackCravingSeconds;
  } else if (
    candidates.length > 0 &&
    roll < config.pet.snackCravingChance + config.pet.itemDesireChance
  ) {
    const itemId = candidates[Math.floor(Math.random() * candidates.length)];
    state.petDesire = { kind: 'item', itemId };
    state.petDesireUntil = nowSeconds + config.pet.itemDesireSeconds;
  } else {
    state.petDesireNextAt = nowSeconds + config.pet.snackCravingCooldownSeconds;
    return;
  }
  // A pet with a desire is always neutral until the desire is satisfied.
  state.petExpression = 'neutral';
  state.petExpressionUntil = 0;
}

export function feedSnack(state: EngineState, config: Config, nowSeconds: number): boolean {
  if (state.stage !== 'grown') return false;
  if (state.cookies <= 0) return false;
  state.cookies -= 1;
  state.petEating = true;
  state.petEatingUntil = nowSeconds + config.pet.eatingSeconds;
  if (state.petDesire?.kind === 'snack') {
    // A craving satisfied: the pet is super happy.
    state.petDesire = null;
    state.petDesireUntil = 0;
    state.petDesireNextAt = nowSeconds + config.pet.snackCravingCooldownSeconds;
    showSuperHappy(state, config, nowSeconds);
    showHearts(state, config, nowSeconds);
    return true;
  }
  // A snack without a craving is still eaten, but only makes the pet happy —
  // unless another desire is active, in which case the pet stays neutral.
  if (!state.petDesire) {
    state.petExpression = 'happy';
    state.petExpressionUntil = nowSeconds + config.pet.veryHappySeconds;
  }
  return true;
}

export function satisfyItemDesire(
  state: EngineState,
  config: Config,
  itemId: string,
  nowSeconds: number,
): boolean {
  if (state.stage !== 'grown') return false;
  if (state.petDesire?.kind !== 'item' || state.petDesire.itemId !== itemId) return false;
  state.petDesire = null;
  state.petDesireUntil = 0;
  state.petDesireNextAt = nowSeconds + config.pet.itemDesireCooldownSeconds;
  showSuperHappy(state, config, nowSeconds);
  showHearts(state, config, nowSeconds);
  return true;
}

export function showHearts(state: EngineState, config: Config, nowSeconds: number): void {
  if (state.stage !== 'grown') return;
  state.petHearts = true;
  state.petHeartsUntil = nowSeconds + config.pet.heartsSeconds;
}

export function updatePetExpression(
  state: EngineState,
  config: Config,
  nowSeconds: number,
): void {
  if (state.stage !== 'grown') return;
  if (state.petExpression === 'very-happy' || state.petExpression === 'super-happy') {
    if (nowSeconds < state.petExpressionUntil) return;
    state.petExpression = 'neutral';
    state.petExpressionUntil = 0;
    state.petExpressionNextChangeAt = nowSeconds + config.pet.expressionCooldownSeconds;
    return;
  }
  if (nowSeconds < state.petExpressionNextChangeAt) return;
  if (state.petDesire) {
    state.petExpression = 'neutral';
    state.petExpressionNextChangeAt = nowSeconds + config.pet.expressionCooldownSeconds;
    return;
  }
  state.petExpression = Math.random() < config.pet.happyChance ? 'happy' : 'neutral';
  state.petExpressionNextChangeAt = nowSeconds + config.pet.expressionCooldownSeconds;
}

export function endPetEatingIfDue(state: EngineState, nowSeconds: number): boolean {
  if (state.petEating && nowSeconds >= state.petEatingUntil) {
    state.petEating = false;
    return true;
  }
  return false;
}

export function endPetHeartsIfDue(state: EngineState, nowSeconds: number): boolean {
  if (state.petHearts && nowSeconds >= state.petHeartsUntil) {
    state.petHearts = false;
    return true;
  }
  return false;
}

export function isPetReacting(state: EngineState, nowSeconds: number): boolean {
  return state.stage === 'grown' && nowSeconds < state.petReactionUntil;
}

export function setPetName(state: EngineState, name: string): void {
  const trimmed = name.trim().slice(0, 20);
  if (trimmed.length > 0) {
    state.petName = trimmed;
  }
}

function interactionSpot(
  config: Config,
  itemId: string,
): { x: number; y: number } | null {
  const item = config.catalog.find((entry) => entry.id === itemId);
  if (!item || !item.interaction) return null;
  return { x: item.position.x, y: item.position.y - 8 };
}

// Where the kitten can actually walk to on the floor before playing with an
// item: the interaction spot clamped into the walkable bounds (the sofa spot
// sits above the floor, so the kitten approaches from the floor and then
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

export function startPetInteraction(
  state: EngineState,
  config: Config,
  itemId: string,
  nowSeconds: number,
  byPlayer = true,
): boolean {
  if (state.stage !== 'grown') return false;
  if (!state.ownedItems.includes(itemId)) return false;
  if (!state.placedFurniture.includes(itemId)) return false;
  const spot = interactionSpot(config, itemId);
  if (!spot) return false;
  state.petPosition = spot;
  state.petInteraction = { item: itemId, until: nowSeconds + config.pet.interactionSeconds };
  // Only a player-driven interaction fulfils a desire (and shows hearts);
  // the kitten's own autonomous play never does.
  if (byPlayer && satisfyItemDesire(state, config, itemId, nowSeconds)) {
    return true;
  }
  showVeryHappy(state, config, nowSeconds);
  return true;
}

function autonomousInteractionCandidates(state: EngineState, config: Config): string[] {
  return state.placedFurniture.filter((id) => {
    if (!state.ownedItems.includes(id)) return false;
    const item = config.catalog.find((entry) => entry.id === id);
    return Boolean(item && item.interaction);
  });
}

export function pickAutonomousInteraction(state: EngineState, config: Config): string | null {
  if (state.stage !== 'grown') return null;
  if (state.petInteraction) return null;
  const candidates = autonomousInteractionCandidates(state, config);
  if (candidates.length === 0) return null;
  if (Math.random() >= config.pet.autonomousInteractionChance) return null;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export function isPetInteracting(state: EngineState, nowSeconds: number): boolean {
  return state.petInteraction !== null && nowSeconds < state.petInteraction.until;
}

export function endPetInteractionIfDue(state: EngineState, nowSeconds: number): boolean {
  if (state.petInteraction && nowSeconds >= state.petInteraction.until) {
    state.petInteraction = null;
    return true;
  }
  return false;
}
