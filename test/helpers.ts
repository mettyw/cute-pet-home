import type { EngineState, PetState } from '../src/engine/types';

/** The starting Pet of a state — the only Pet in single-pet scenarios. */
export function pet(state: EngineState, index = 0): PetState {
  return state.pets[index];
}
