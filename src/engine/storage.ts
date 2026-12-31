import { drawCoat, fallbackPet, formatPetId, resolvePet, resolvePetName } from './pet';
import type { Config, SaveState } from './types';

export const STORAGE_KEY = 'kitten-game-save';
export const CURRENT_SAVE_VERSION = 9;

type UnknownSave = Record<string, unknown>;

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : [];
}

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
    // v3 added the active pet id; older saves keep the first configured pet.
    save = { ...save, version: 3, petId: fallbackPet(config).id };
  }

  if (save.version === 3) {
    save = { ...onePetToPets(save, config), version: 4 };
  }

  if (save.version === 4) {
    save = { ...coatPets(save, config), version: 5 };
  }

  if (save.version === 5) {
    // v6 moves Pet x positions from the fixed 3× canvas percent to a
    // center-relative cqw offset (0 = hatch center, 1 unit = 1% viewport width).
    save = { ...centerRelativePetPositions(save), version: 6 };
  }

  if (save.version === 6) {
    // v7 normalises Pet names to lowercase a–z (umlauts spelled out), falling
    // back to the definition's first default name when nothing remains.
    save = { ...namePets(save, config), version: 7 };
  }

  if (save.version === 7) {
    // v8 adds per-section coat palette choices; existing Pets keep their look
    // by starting every section on the saved base palette.
    save = { ...coatSections(save), version: 8 };
  }

  if (save.version === 8) {
    // v9 splits the overloaded Pet id: the old definition id moves to
    // definitionId and every entry gets a fresh unique Pet ID and counter.
    save = { ...petIdentities(save), version: 9 };
  }

  if (save.version !== CURRENT_SAVE_VERSION) return null;
  return save as unknown as SaveState;
}

// v9 moves each saved Pet's old definition id into definitionId and gives
// every entry (including hand-edited duplicates) a fresh unique Pet ID in
// acquisition order; the counter starts after the last allocated id.
function petIdentities(save: UnknownSave): UnknownSave {
  const pets = Array.isArray(save.pets) ? save.pets : [];
  let nextPetId = 1;
  const migratedPets = pets.map((entry) => {
    const pet = (typeof entry === 'object' && entry !== null ? entry : {}) as UnknownSave;
    const definitionId = typeof pet.id === 'string' ? pet.id : '';
    const id = formatPetId(nextPetId);
    nextPetId += 1;
    return { ...pet, id, definitionId };
  });
  return { ...save, pets: migratedPets, nextPetId };
}

// v8 copies each saved Pet's base palette into all three section choices so
// existing coats render unchanged; other fields stay untouched.
function coatSections(save: UnknownSave): UnknownSave {
  const pets = Array.isArray(save.pets) ? save.pets : [];
  return {
    ...save,
    pets: pets.map((entry) => {
      if (typeof entry !== 'object' || entry === null) return entry;
      const pet = entry as UnknownSave;
      const coat = pet.coat;
      if (typeof coat !== 'object' || coat === null) return pet;
      const basePalette = (coat as UnknownSave).palette;
      return {
        ...pet,
        coat: {
          ...(coat as UnknownSave),
          fur: basePalette,
          belly: basePalette,
          markings: basePalette,
        },
      };
    }),
  };
}

// v7 normalises non-empty Pet names; unnamed eggs and Hatchlings keep an
// empty name.
function namePets(save: UnknownSave, config: Config): UnknownSave {
  const pets = Array.isArray(save.pets) ? save.pets : [];
  return {
    ...save,
    pets: pets.map((entry) => {
      if (typeof entry !== 'object' || entry === null) return entry;
      const pet = entry as UnknownSave;
      const petId = typeof pet.id === 'string' ? pet.id : '';
      return { ...pet, name: resolvePetName(config, petId, pet.name) };
    }),
  };
}

// v5 gives every saved Pet its own Coat, drawn once from the definition its
// pet id resolves to.
function coatPets(save: UnknownSave, config: Config): UnknownSave {
  const pets = Array.isArray(save.pets) ? save.pets : [];
  return {
    ...save,
    pets: pets.map((entry) => {
      const pet = (typeof entry === 'object' && entry !== null ? entry : {}) as UnknownSave;
      const petId = typeof pet.id === 'string' ? pet.id : '';
      return { ...pet, coat: drawCoat(resolvePet(config, petId)) };
    }),
  };
}

// v6 converts saved Pet x positions to the center-relative cqw offset.
function centerRelativePetPositions(save: UnknownSave): UnknownSave {
  const pets = Array.isArray(save.pets) ? save.pets : [];
  return {
    ...save,
    pets: pets.map((pet) => {
      if (!pet || typeof pet !== 'object') return pet;
      const entry = pet as UnknownSave;
      const position = entry.position as { x?: unknown; y?: unknown } | undefined;
      if (!position || typeof position.x !== 'number') return entry;
      return {
        ...entry,
        position: { ...position, x: (position.x - 50) * 3 },
      };
    }),
  };
}

// v4 keeps every Pet's own state. The single pet of a v3 save becomes the
// first entry, and its outfits move from the shared item list to that pet.
function onePetToPets(save: UnknownSave, config: Config): UnknownSave {
  const ownedItems = stringList(save.ownedItems);
  const isOutfit = (id: string): boolean =>
    config.catalog.find((entry) => entry.id === id)?.kind === 'outfit';
  return {
    pets: [
      {
        id: save.petId,
        name: save.petName,
        stage: save.stage,
        position: save.petPosition,
        eggTapsDone: save.eggTapsDone,
        eggTapTarget: save.eggTapTarget,
        babyFeedTarget: save.babyFeedTarget,
        babyFeedsDone: save.babyFeedsDone,
        babyPromptDue: save.babyPromptDue,
        ownedOutfits: ownedItems.filter(isOutfit),
        equippedOutfits: stringList(save.equippedOutfits),
      },
    ],
    coins: save.coins,
    cookies: save.cookies,
    ownedItems: ownedItems.filter((id) => !isOutfit(id)),
    placedFurniture: save.placedFurniture,
    completedPrompts: save.completedPrompts,
    interactedItems: save.interactedItems,
  };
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
