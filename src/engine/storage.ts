import type { Config, SaveState } from './types';

export const STORAGE_KEY = 'kitten-game-save';
export const CURRENT_SAVE_VERSION = 3;

type UnknownSave = Record<string, unknown>;

// Upgrades older saves to the current shape. Each step fills newly added
// fields with safe defaults so a stale save never crashes the game.
function migrateSave(raw: UnknownSave, config: Config): SaveState | null {
  const version = raw.version;
  if (typeof version !== 'number') return null;

  let save: UnknownSave = { ...raw };

  if (version === 1) {
    // v2 added the cookie inventory; older saves start with no cookies.
    save = { ...save, version: 2, cookies: 0 };
  }

  if (save.version === 2) {
    // v3 added the active pet id; older saves start with the configured pet.
    save = { ...save, version: 3, petId: config.pets.startingPetId };
  }

  if (save.version !== CURRENT_SAVE_VERSION) return null;
  return save as unknown as SaveState;
}

export function loadSave(storage: Storage, config: Config): SaveState | null {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as UnknownSave;
    return migrateSave(parsed, config);
  } catch {
    return null;
  }
}

export function persistSave(storage: Storage, save: SaveState): void {
  storage.setItem(STORAGE_KEY, JSON.stringify(save));
}
