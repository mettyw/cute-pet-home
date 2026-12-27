import type { SaveState } from './types';

export const STORAGE_KEY = 'kitten-game-save';

export function loadSave(storage: Storage): SaveState | null {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as SaveState;
    if (parsed.version !== 1) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function persistSave(storage: Storage, save: SaveState): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(save));
}
