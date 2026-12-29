import { describe, expect, it, vi } from 'vitest';
import {
  createEgg,
  createEngine,
  giveBottle,
  randomIntBetween,
  setPaused,
  tapEgg,
  tick,
  toSave,
} from '../src/engine/engine';
import { CURRENT_SAVE_VERSION, loadSave, persistSave } from '../src/engine/storage';
import { pickDefaultName, petDefinition, resolvePet } from '../src/engine/pet';
import { pet } from './helpers';
import type { Config } from '../src/engine/types';

const config: Config = {
  startingCoins: 1,
  starterFurniture: ['rug'],
  egg: {
    tapCountRange: [6, 12],
  },
  baby: {
    durationRangeSeconds: [90, 120],
    feedCountRange: [2, 5],
  },
  memory: {
    toyIds: ['ball', 'fish', 'star', 'heart'],
  },
  cookieJump: {
    scrollSpeed: 12,
    targetCookies: 5,
    jumpWindowSeconds: 0.6,
    jumpArcSeconds: 0.5,
    cookieSpacingY: 22,
    cookieXRange: [30, 70],
  },
  cannon: {
    gravity: 80,
    launchSpeed: 140,
    minAngle: 20,
    maxAngle: 80,
    minPower: 20,
    maxPower: 100,
    cannonPosition: { x: 10, y: 85 },
    targetXRange: [50, 85],
    targetYRange: [25, 55],
    targetRadius: 6,
  },
  cookies: { price: 1, bundleSize: 3, startingCookies: 3 },
  pets: {
    list: [
      {
        id: 'kitten',
        displayName: { de: 'Kätzchen', en: 'Kitten' },
        defaultNames: ['Mimi', 'Luna', 'Momo'],
        assets: {
          sprite: 'assets/kitten.svg',
          hatchling: 'assets/hatchling.svg',
          egg: 'assets/egg.svg',
        },
      },
    ],
  },
  pet: {
    wanderSpeed: 8,
    pointerOverSpeedFactor: 0.4,
    reactionSeconds: 1.5,
    interactionSeconds: 2,
    autonomousInteractionChance: 0.25,
    expressionCooldownSeconds: 4,
    happyChance: 0.35,
    veryHappySeconds: 2.5,
    superHappySeconds: 10,
    snackCravingChance: 0.5,
    snackCravingSeconds: 12,
    snackCravingCooldownSeconds: 50,
    itemDesireChance: 0.3,
    itemDesireSeconds: 12,
    itemDesireCooldownSeconds: 50,
    eatingSeconds: 1.6,
    heartsSeconds: 3,
  },
  catalog: [
    { id: 'sofa', kind: 'room', price: 2, position: { x: 86.04, y: 66 }, interaction: 'nap' },
    { id: 'trampoline', kind: 'room', price: 3, position: { x: -83.63, y: 78 }, interaction: 'bounce' },
    { id: 'sunglasses', kind: 'outfit', price: 1, position: { x: 0, y: 0 }, interaction: null, category: 'sunglasses' },
    { id: 'shoes', kind: 'outfit', price: 1, position: { x: 0, y: 0 }, interaction: null, category: 'shoes' },
  ],
  roomPrompts: [],
};

const twoPetConfig: Config = {
  ...config,
  pets: {
    list: [
      ...config.pets.list,
      {
        id: 'puppy',
        displayName: { de: 'Welpe', en: 'Puppy' },
        defaultNames: ['Rex', 'Bello'],
        assets: {
          sprite: 'assets/puppy.svg',
          hatchling: 'assets/puppy-hatchling.svg',
          egg: 'assets/puppy-egg.svg',
        },
      },
    ],
  },
};


/** A save as version 3 stored it: the single Pet in flat fields. */
function legacySave() {
  return {
    version: 3,
    petId: 'kitten',
    stage: 'grown',
    coins: 7,
    eggTapsDone: 6,
    eggTapTarget: 6,
    lastTapAtSeconds: 3,
    babyElapsedSeconds: 100,
    babyDurationSeconds: 100,
    babyFeedTarget: 2,
    babyFeedsDone: 2,
    babyPromptDue: false,
    petName: 'Luna',
    petPosition: { x: 40, y: 80 },
    cookies: 5,
    equippedOutfits: ['sunglasses'],
    ownedItems: ['sofa', 'sunglasses'],
    placedFurniture: ['rug', 'sofa'],
    completedPrompts: [],
    interactedItems: [],
  };
}

function withRandom<T>(value: number, run: () => T): T {
  const random = vi.spyOn(Math, 'random').mockReturnValue(value);
  try {
    return run();
  } finally {
    random.mockRestore();
  }
}

function makeStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (k: string) => map.get(k) ?? null,
    key: (i: number) => [...map.keys()][i] ?? null,
    removeItem: (k: string) => void map.delete(k),
    setItem: (k: string, v: string) => void map.set(k, v),
  } as Storage;
}

describe('fresh save', () => {
  it('starts in the egg stage with the configured starting coins', () => {
    const state = createEngine(config, null);
    expect(pet(state).stage).toBe('egg');
    expect(state.coins).toBe(config.startingCoins);
  });

  it('places the configured starter furniture', () => {
    const state = createEngine(config, null);
    expect(state.placedFurniture).toEqual(config.starterFurniture);
  });

  it('always places fixtures, even in a save that predates them', () => {
    const withFixture: Config = {
      ...config,
      starterFurniture: ['rug', 'wardrobe'],
      catalog: [
        { id: 'wardrobe', kind: 'fixture', price: 0, position: { x: 18.44, y: 62 }, interaction: 'closet' },
        ...config.catalog,
      ],
    };
    const legacy = createEngine(withFixture, null);
    const save = toSave(legacy);
    save.placedFurniture = ['rug'];
    const restored = createEngine(withFixture, save);
    expect(restored.placedFurniture).toEqual(['rug', 'wardrobe']);
  });

  it('places owned interactable room items that a save did not list as placed', () => {
    const state = createEngine(config, null);
    const save = toSave(state);
    save.ownedItems = ['sofa', 'trampoline'];
    save.placedFurniture = ['rug'];
    const restored = createEngine(config, save);
    expect(restored.ownedItems).toEqual(['sofa', 'trampoline']);
    expect(restored.placedFurniture).toEqual(['rug', 'sofa', 'trampoline']);
  });

  it('keeps owned non-interactable room items unplaced when a save had them removed', () => {
    const withDecoration: Config = {
      ...config,
      catalog: [
        ...config.catalog,
        { id: 'lamp', kind: 'room', price: 1, position: { x: -30, y: 50 }, interaction: null },
      ],
    };
    const state = createEngine(withDecoration, null);
    const save = toSave(state);
    save.ownedItems = ['sofa', 'lamp'];
    save.placedFurniture = ['rug'];
    const restored = createEngine(withDecoration, save);
    expect(restored.ownedItems).toEqual(['sofa', 'lamp']);
    expect(restored.placedFurniture).toEqual(['rug', 'sofa']);
  });

  it('draws the tap target within the configured range', () => {
    for (let i = 0; i < 50; i++) {
      const state = createEngine(config, null);
      expect(pet(state).eggTapTarget).toBeGreaterThanOrEqual(6);
      expect(pet(state).eggTapTarget).toBeLessThanOrEqual(12);
    }
  });
});

describe('config-driven values', () => {
  it('uses a different config when provided', () => {
    const otherConfig: Config = {
      ...config,
      startingCoins: 5,
      starterFurniture: ['hammock'],
      egg: { tapCountRange: [3, 3] },
    };    const state = createEngine(otherConfig, null);
    expect(state.coins).toBe(5);
    expect(state.placedFurniture).toEqual(['hammock']);
    expect(pet(state).eggTapTarget).toBe(3);
  });
});

describe('egg hatching', () => {
  it('hatches only after the drawn number of taps, never on a timer', () => {
    const state = createEngine(config, null);
    pet(state).eggTapTarget = 2;
    tick(state, 1000);
    expect(pet(state).stage).toBe('egg');
    tapEgg(pet(state), 0);
    tick(state, 1000);
    expect(pet(state).stage).toBe('egg');
    tapEgg(pet(state), 1);
    expect(pet(state).stage).toBe('hatchling');
  });

  it('does not advance while paused', () => {
    const state = createEngine(config, null);
    setPaused(state, true);
    tick(state, 100);
    expect(pet(state).stage).toBe('egg');
  });

  it('stops counting taps once hatched', () => {
    const state = createEngine(config, null);
    pet(state).eggTapTarget = 1;
    tapEgg(pet(state), 0);
    expect(pet(state).stage).toBe('hatchling');
    tapEgg(pet(state), 5);
    expect(pet(state).eggTapsDone).toBe(1);
  });
});

describe('egg taps', () => {
  it('counts deliberate taps up to the target', () => {
    const state = createEngine(config, null);
    pet(state).eggTapTarget = 3;
    tapEgg(pet(state), 0);
    tapEgg(pet(state), 1);
    tapEgg(pet(state), 2);
    expect(pet(state).eggTapsDone).toBe(3);
  });

  it('never counts past the target', () => {
    const state = createEngine(config, null);
    pet(state).eggTapTarget = 2;
    for (let i = 0; i < 10; i++) tapEgg(pet(state), i);
    expect(pet(state).eggTapsDone).toBe(2);
  });

  it('ignores taps outside the egg stage', () => {
    const state = createEngine(config, null);
    pet(state).eggTapTarget = 1;
    tapEgg(pet(state), 0);
    tapEgg(pet(state), 5);
    expect(pet(state).eggTapsDone).toBe(1);
  });

  it('ignores rapid tapping between deliberate taps', () => {
    const state = createEngine(config, null);
    pet(state).eggTapTarget = 6;
    // Ten frantic taps within the same second count as one deliberate tap.
    for (let i = 0; i < 10; i++) tapEgg(pet(state), 0.1 * i);
    expect(pet(state).eggTapsDone).toBe(1);
    // A tap after the interval passes counts again.
    tapEgg(pet(state), 1.5);
    expect(pet(state).eggTapsDone).toBe(2);
  });

  it('lets an egg be tapped right after the game was reloaded', () => {
    const state = createEngine(config, null);
    tapEgg(pet(state), 300);
    const restored = createEngine(config, toSave(state));
    const tapsBefore = pet(restored).eggTapsDone;
    tapEgg(pet(restored), 0.5);
    expect(pet(restored).eggTapsDone).toBe(tapsBefore + 1);
  });
});

describe('save round-trip', () => {
  it('persists and restores engine state', () => {
    const state = createEngine(config, null);
    pet(state).eggTapTarget = 3;
    tapEgg(pet(state), 0);
    tapEgg(pet(state), 1);
    tick(state, 10);

    const save = toSave(state);
    const restored = createEngine(config, save);
    expect(restored).toMatchObject({
      coins: state.coins,
      placedFurniture: state.placedFurniture,
    });
    expect(pet(restored)).toMatchObject({ stage: 'egg', eggTapsDone: 2, eggTapTarget: 3 });
  });

  it('does not redraw random values when restoring', () => {
    const state = createEngine(config, null);
    const save = toSave(state);
    const restored = createEngine(config, save);
    expect(pet(restored).eggTapTarget).toBe(pet(state).eggTapTarget);
  });
});

describe('storage', () => {
  it('round-trips a save through storage', () => {
    const storage = makeStorage();
    const state = createEngine(config, null);
    persistSave(storage, toSave(state));
    const loaded = loadSave(storage, config);
    expect(loaded).not.toBeNull();
    expect(loaded?.coins).toBe(state.coins);
  });

  it('returns null for a missing or corrupt save', () => {
    const storage = makeStorage();
    expect(loadSave(storage, config)).toBeNull();
    storage.setItem('kitten-game-save', 'not json');
    expect(loadSave(storage, config)).toBeNull();
  });

  it('rejects saves with an unknown version', () => {
    const storage = makeStorage();
    storage.setItem('kitten-game-save', JSON.stringify({ version: 99 }));
    expect(loadSave(storage, config)).toBeNull();
  });

  it('migrates a v1 save to the current version with default cookies', () => {
    const storage = makeStorage();
    const v1 = { ...legacySave(), version: 1 } as Record<string, unknown>;
    delete v1.cookies;
    storage.setItem('kitten-game-save', JSON.stringify(v1));

    const loaded = loadSave(storage, config);
    expect(loaded).not.toBeNull();
    expect(loaded?.version).toBe(CURRENT_SAVE_VERSION);
    expect(loaded?.cookies).toBe(0);
    expect(loaded?.coins).toBe(7);
    expect(loaded?.pets[0].name).toBe('Luna');
    expect(loaded?.pets[0].stage).toBe('grown');
    // The full migration chain ends in center-relative v5 Pet positions.
    expect(loaded?.pets[0].position).toEqual({ x: -30, y: 80 });
  });

  it('persists the cookie inventory across a save round-trip', () => {
    const state = createEngine(config, null);
    state.cookies = 7;
    const restored = createEngine(config, toSave(state));
    expect(restored.cookies).toBe(7);
  });
});

describe('pet definitions', () => {
  it('starts a fresh save with the pet definition it resolves', () => {
    const state = createEngine(config, null);
    expect(pet(state).id).toBe('kitten');
    expect(petDefinition(config, pet(state)).id).toBe('kitten');
  });

  it('draws a fresh save\'s starting pet from all available pets', () => {
    const first = withRandom(0, () => createEngine(twoPetConfig, null));
    expect(pet(first).id).toBe('kitten');
    expect(petDefinition(twoPetConfig, pet(first)).id).toBe('kitten');

    const second = withRandom(0.99, () => createEngine(twoPetConfig, null));
    expect(pet(second).id).toBe('puppy');
    expect(petDefinition(twoPetConfig, pet(second)).id).toBe('puppy');
  });

  it('keeps the drawn starting pet across a reload', () => {
    const state = withRandom(0.99, () => createEngine(twoPetConfig, null));
    const restored = withRandom(0, () => createEngine(twoPetConfig, toSave(state)));
    expect(pet(restored).id).toBe('puppy');
  });

  it('migrates a v2 save to the first configured pet', () => {
    const storage = makeStorage();
    const v2 = { ...legacySave(), version: 2 } as Record<string, unknown>;
    delete v2.petId;
    storage.setItem('kitten-game-save', JSON.stringify(v2));

    const loaded = withRandom(0.99, () => loadSave(storage, twoPetConfig));
    expect(loaded).not.toBeNull();
    expect(loaded?.version).toBe(CURRENT_SAVE_VERSION);
    expect(loaded?.pets[0].id).toBe('kitten');
    expect(loaded?.pets[0].name).toBe('Luna');
  });

  it('falls back to the first configured pet for an unknown pet id on load', () => {
    const storage = makeStorage();
    const state = withRandom(0.99, () => createEngine(twoPetConfig, null));
    storage.setItem(
      'kitten-game-save',
      JSON.stringify({
        ...toSave(state),
        pets: [{ ...toSave(state).pets[0], id: 'dragon' }],
      }),
    );

    const loaded = loadSave(storage, twoPetConfig);
    expect(loaded).not.toBeNull();
    const restored = createEngine(twoPetConfig, loaded);
    expect(pet(restored).id).toBe('kitten');
  });

  it('keeps the fallback pet only once when an unknown id falls back to it', () => {
    const state = withRandom(0, () => createEngine(twoPetConfig, null));
    const save = toSave(state);
    const restored = createEngine(twoPetConfig, {
      ...save,
      pets: [save.pets[0], { ...save.pets[0], id: 'dragon' }],
    });
    expect(restored.pets.map((entry) => entry.id)).toEqual(['kitten']);
  });

  it('resolves an unknown pet id to the first configured pet definition', () => {
    expect(resolvePet(twoPetConfig, 'dragon').id).toBe('kitten');
    expect(resolvePet(twoPetConfig, 'puppy').id).toBe('puppy');
    const puppyFirst: Config = {
      ...twoPetConfig,
      pets: { list: [...twoPetConfig.pets.list].reverse() },
    };
    expect(resolvePet(puppyFirst, 'dragon').id).toBe('puppy');
  });

  it('picks default names from the active pet definition', () => {
    const state = createEngine(twoPetConfig, null);
    pet(state).id = 'puppy';
    for (let i = 0; i < 20; i++) {
      expect(['Rex', 'Bello']).toContain(pickDefaultName(twoPetConfig, pet(state)));
    }
  });

  it('round-trips the active pet id through a save', () => {
    const state = createEngine(twoPetConfig, null);
    pet(state).id = 'puppy';
    const restored = createEngine(twoPetConfig, toSave(state));
    expect(pet(restored).id).toBe('puppy');
  });
});

describe('baby stage', () => {
  function hatchedState() {
    const state = createEngine(config, null);
    pet(state).eggTapTarget = 1;
    tapEgg(pet(state), 0);
    return state;
  }

  it('draws baby duration and feed count within configured ranges', () => {
    for (let i = 0; i < 50; i++) {
      const state = createEngine(config, null);
      expect(pet(state).babyDurationSeconds).toBeGreaterThanOrEqual(90);
      expect(pet(state).babyDurationSeconds).toBeLessThanOrEqual(120);
      expect(pet(state).babyFeedTarget).toBeGreaterThanOrEqual(2);
      expect(pet(state).babyFeedTarget).toBeLessThanOrEqual(5);
    }
  });

  it('shows a bottle prompt partway through the stage', () => {
    const state = hatchedState();
    pet(state).babyDurationSeconds = 100;
    pet(state).babyFeedTarget = 2;
    tick(state, 34);
    expect(pet(state).babyPromptDue).toBe(true);
  });

  it('pauses growth while a prompt is pending', () => {
    const state = hatchedState();
    pet(state).babyDurationSeconds = 100;
    pet(state).babyFeedTarget = 2;
    tick(state, 34);
    expect(pet(state).babyPromptDue).toBe(true);
    const elapsedAtPause = pet(state).babyElapsedSeconds;
    tick(state, 50);
    expect(pet(state).babyElapsedSeconds).toBe(elapsedAtPause);
    expect(pet(state).stage).toBe('hatchling');
  });

  it('resumes growth after feeding and never resets progress', () => {
    const state = hatchedState();
    pet(state).babyDurationSeconds = 100;
    pet(state).babyFeedTarget = 2;
    tick(state, 34);
    giveBottle(pet(state));
    expect(pet(state).babyPromptDue).toBe(false);
    expect(pet(state).babyFeedsDone).toBe(1);
    tick(state, 20);
    expect(pet(state).babyElapsedSeconds).toBeGreaterThan(34);
  });

  it('grows up only after both time and all feeds are complete', () => {
    const state = hatchedState();
    pet(state).babyDurationSeconds = 100;
    pet(state).babyFeedTarget = 2;
    tick(state, 100);
    // First prompt appears; feed it.
    expect(pet(state).babyPromptDue).toBe(true);
    giveBottle(pet(state));
    // Second prompt appears at the next due point; feed it.
    tick(state, 0);
    expect(pet(state).babyPromptDue).toBe(true);
    giveBottle(pet(state));
    expect(pet(state).stage).toBe('grown');
  });

  it('does not grow up on time alone when feeds are missing', () => {
    const state = hatchedState();
    pet(state).babyDurationSeconds = 100;
    pet(state).babyFeedTarget = 2;
    tick(state, 100);
    expect(pet(state).stage).toBe('hatchling');
  });

  it('ignores the bottle outside the hatchling stage or without a prompt', () => {
    const state = hatchedState();
    giveBottle(pet(state));
    expect(pet(state).babyFeedsDone).toBe(0);
  });

  it('pauses baby timers while the page is hidden', () => {
    const state = hatchedState();
    setPaused(state, true);
    tick(state, 500);
    expect(pet(state).babyElapsedSeconds).toBe(0);
  });

  it('round-trips baby progress through a save', () => {
    const state = hatchedState();
    pet(state).babyDurationSeconds = 100;
    pet(state).babyFeedTarget = 3;
    tick(state, 30);
    giveBottle(pet(state));
    const restored = createEngine(config, toSave(state));
    expect(pet(restored).babyFeedsDone).toBe(1);
    expect(pet(restored).babyElapsedSeconds).toBe(pet(state).babyElapsedSeconds);
    expect(pet(restored).babyFeedTarget).toBe(3);
  });
});

describe('pets in the save', () => {
  it('migrates a v3 save to one pet that keeps its name, progress, and outfits', () => {
    const storage = makeStorage();
    storage.setItem(
      'kitten-game-save',
      JSON.stringify({
        version: 3,
        petId: 'kitten',
        stage: 'hatchling',
        coins: 4,
        eggTapsDone: 6,
        eggTapTarget: 6,
        lastTapAtSeconds: 20,
        babyElapsedSeconds: 30,
        babyDurationSeconds: 100,
        babyFeedTarget: 3,
        babyFeedsDone: 1,
        babyPromptDue: false,
        petName: 'Luna',
        petPosition: { x: 40, y: 80 },
        cookies: 2,
        equippedOutfits: ['sunglasses'],
        ownedItems: ['sofa', 'sunglasses', 'shoes'],
        placedFurniture: ['rug', 'sofa'],
        completedPrompts: [],
        interactedItems: ['sofa'],
      }),
    );

    const restored = createEngine(config, loadSave(storage, config));

    expect(restored.pets).toHaveLength(1);
    expect(pet(restored)).toMatchObject({
      id: 'kitten',
      name: 'Luna',
      stage: 'hatchling',
      position: { x: -30, y: 80 },
      babyElapsedSeconds: 30,
      babyDurationSeconds: 100,
      babyFeedTarget: 3,
      babyFeedsDone: 1,
      ownedOutfits: ['sunglasses', 'shoes'],
      equippedOutfits: ['sunglasses'],
    });
    // Room items stay shared; only the outfits move to the pet.
    expect(restored.ownedItems).toEqual(['sofa']);
    expect(restored.placedFurniture).toEqual(['rug', 'sofa']);
    expect(restored.coins).toBe(4);
    expect(restored.cookies).toBe(2);
    expect(restored.interactedItems).toEqual(['sofa']);
  });

  it('migrates a v4 save to center-relative Pet positions without losing Pets or items', () => {
    const storage = makeStorage();
    const state = withRandom(0, () => createEngine(twoPetConfig, null));
    const base = toSave(state);
    const v4 = {
      ...base,
      version: 4,
      pets: [
        { ...base.pets[0], stage: 'grown', name: 'Luna', position: { x: 50, y: 60 } },
        { ...base.pets[0], id: 'puppy', stage: 'grown', name: 'Rex', position: { x: 40, y: 80 } },
      ],
      ownedItems: ['sofa'],
      placedFurniture: ['rug', 'sofa'],
    };
    storage.setItem('kitten-game-save', JSON.stringify(v4));

    const loaded = loadSave(storage, twoPetConfig);
    expect(loaded).not.toBeNull();
    expect(loaded?.version).toBe(5);
    expect(loaded?.pets.map((entry) => [entry.id, entry.name])).toEqual([
      ['kitten', 'Luna'],
      ['puppy', 'Rex'],
    ]);
    expect(loaded?.pets.map((entry) => entry.position)).toEqual([
      { x: 0, y: 60 },
      { x: -30, y: 80 },
    ]);
    expect(loaded?.ownedItems).toEqual(['sofa']);
    expect(loaded?.placedFurniture).toEqual(['rug', 'sofa']);
  });

  it('round-trips several pets through a save', () => {
    const state = withRandom(0, () => createEngine(twoPetConfig, null));
    pet(state).name = 'Luna';
    state.pets.push(createEgg(twoPetConfig, 'puppy'));
    pet(state, 1).name = '';
    pet(state, 1).expression = 'happy';

    const restored = createEngine(twoPetConfig, toSave(state));

    expect(restored.pets.map((entry) => [entry.id, entry.name, entry.stage])).toEqual([
      ['kitten', 'Luna', 'egg'],
      ['puppy', '', 'egg'],
    ]);
    // Moods are session-only and start fresh.
    expect(restored.pets.map((entry) => entry.expression)).toEqual(['neutral', 'neutral']);
  });
});

describe('randomIntBetween', () => {
  it('stays within bounds inclusive', () => {
    for (let i = 0; i < 100; i++) {
      const value = randomIntBetween(2, 5);
      expect(value).toBeGreaterThanOrEqual(2);
      expect(value).toBeLessThanOrEqual(5);
    }
  });
});
