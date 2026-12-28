import type { Config, EngineState, RoomPrompt } from './types';

export function isPromptComplete(state: EngineState, prompt: RoomPrompt): boolean {
  const ownedOk = prompt.requiresOwned.every((id) => state.ownedItems.includes(id));
  const interactionOk =
    prompt.requiresInteraction === null ||
    state.interactedItems.includes(prompt.requiresInteraction);
  return ownedOk && interactionOk;
}

export function checkPrompts(state: EngineState, config: Config): string[] {
  const newlyCompleted: string[] = [];
  for (const prompt of config.roomPrompts) {
    if (state.completedPrompts.includes(prompt.id)) continue;
    if (isPromptComplete(state, prompt)) {
      state.completedPrompts.push(prompt.id);
      newlyCompleted.push(prompt.id);
    }
  }
  return newlyCompleted;
}

export function recordInteraction(state: EngineState, itemId: string): void {
  if (!state.interactedItems.includes(itemId)) {
    state.interactedItems.push(itemId);
  }
}
