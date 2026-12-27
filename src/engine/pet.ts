import type { Config, EngineState } from './types';

export const ROOM_MIN_X = 10;
export const ROOM_MAX_X = 90;
export const ROOM_MIN_Y = 40;
export const ROOM_MAX_Y = 85;

export function pickDefaultName(config: Config): string {
  const names = config.pet.defaultNames;
  return names[Math.floor(Math.random() * names.length)];
}

export function petWanderTarget(state: EngineState): { x: number; y: number } {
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
  state.petPosition = {
    x: state.petPosition.x + (dx / distance) * step,
    y: state.petPosition.y + (dy / distance) * step,
  };
}

export function petReaction(state: EngineState, nowSeconds: number, duration: number): void {
  if (state.stage !== 'grown') return;
  state.petReactionUntil = nowSeconds + duration;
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

export function startPetInteraction(
  state: EngineState,
  config: Config,
  itemId: string,
  nowSeconds: number,
): boolean {
  if (state.stage !== 'grown') return false;
  if (!state.placedFurniture.includes(itemId)) return false;
  const item = config.catalog.find((entry) => entry.id === itemId);
  if (!item || !item.interaction) return false;
  state.petInteraction = { item: itemId, until: nowSeconds + config.pet.interactionSeconds };
  return true;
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
