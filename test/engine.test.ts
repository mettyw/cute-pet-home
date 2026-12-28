import { describe, expect, it } from 'vitest';
import {
  createEngine,
  giveBottle,
  randomIntBetween,
  setPaused,
  tapEgg,
  tick,
  toSave,
} from '../src/engine/engine';
import { loadSave, persistSave } from '../src/engine/storage';
import { activePet, pickDefaultName, resolvePet } from '../src/engine/pet';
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
    startingPetId: 'kitten',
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
    { id: 'sofa', kind: 'room', price: 2, position: { x: 74, y: 66 }, interaction: 'nap' },
    { id: 'trampoline', kind: 'room', price: 3, position: { x: 40, y: 78 }, interaction: 'bounce' },
    { id: 'sunglasses', kind: 'outfit', price: 1, position: { x: 0, y: 0 }, interaction: null, category: 'sunglasses' },
    { id: 'shoes', kind: 'outfit', price: 1, position: { x: 0, y: 0 }, interaction: null, category: 'shoes' },
  ],
  roomPrompts: [],
};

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
    expect(state.stage).toBe('egg');
    expect(state.coins).toBe(config.startingCoins);
  });

  it('places the configured starter furniture', () => {
    const state = createEngine(config, null);
    expect(state.placedFurniture).toEqual(config.starterFurniture);
  });

  it('draws the tap target within the configured range', () => {
    for (let i = 0; i < 50; i++) {
      const state = createEngine(config, null);
      expect(state.eggTapTarget).toBeGreaterThanOrEqual(6);
      expect(state.eggTapTarget).toBeLessThanOrEqual(12);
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
    expect(state.eggTapTarget).toBe(3);
  });
});

describe('egg hatching', () => {
  it('hatches only after the drawn number of taps, never on a timer', () => {
    const state = createEngine(config, null);
    state.eggTapTarget = 2;
    tick(state, 1000);
    expect(state.stage).toBe('egg');
    tapEgg(state, 0);
    tick(state, 1000);
    expect(state.stage).toBe('egg');
    tapEgg(state, 1);
    expect(state.stage).toBe('hatchling');
  });

  it('does not advance while paused', () => {
    const state = createEngine(config, null);
    setPaused(state, true);
    tick(state, 100);
    expect(state.stage).toBe('egg');
  });

  it('stops counting taps once hatched', () => {
    const state = createEngine(config, null);
    state.eggTapTarget = 1;
    tapEgg(state, 0);
    expect(state.stage).toBe('hatchling');
    tapEgg(state, 5);
    expect(state.eggTapsDone).toBe(1);
  });
});

describe('egg taps', () => {
  it('counts deliberate taps up to the target', () => {
    const state = createEngine(config, null);
    state.eggTapTarget = 3;
    tapEgg(state, 0);
    tapEgg(state, 1);
    tapEgg(state, 2);
    expect(state.eggTapsDone).toBe(3);
  });

  it('never counts past the target', () => {
    const state = createEngine(config, null);
    state.eggTapTarget = 2;
    for (let i = 0; i < 10; i++) tapEgg(state, i);
    expect(state.eggTapsDone).toBe(2);
  });

  it('ignores taps outside the egg stage', () => {
    const state = createEngine(config, null);
    state.eggTapTarget = 1;
    tapEgg(state, 0);
    tapEgg(state, 5);
    expect(state.eggTapsDone).toBe(1);
  });

  it('ignores rapid tapping between deliberate taps', () => {
    const state = createEngine(config, null);
    state.eggTapTarget = 6;
    // Ten frantic taps within the same second count as one deliberate tap.
    for (let i = 0; i < 10; i++) tapEgg(state, 0.1 * i);
    expect(state.eggTapsDone).toBe(1);
    // A tap after the interval passes counts again.
    tapEgg(state, 1.5);
    expect(state.eggTapsDone).toBe(2);
  });

  it('round-trips the last tap time through a save', () => {
    const state = createEngine(config, null);
    tapEgg(state, 3);
    const restored = createEngine(config, toSave(state));
    expect(restored.lastTapAtSeconds).toBe(3);
  });
});

describe('save round-trip', () => {
  it('persists and restores engine state', () => {
    const state = createEngine(config, null);
    state.eggTapTarget = 3;
    tapEgg(state, 0);
    tapEgg(state, 1);
    tick(state, 10);

    const save = toSave(state);
    const restored = createEngine(config, save);
    expect(restored).toMatchObject({
      stage: 'egg',
      coins: state.coins,
      eggTapsDone: 2,
      eggTapTarget: 3,
      placedFurniture: state.placedFurniture,
    });
  });

  it('does not redraw random values when restoring', () => {
    const state = createEngine(config, null);
    const save = toSave(state);
    const restored = createEngine(config, save);
    expect(restored.eggTapTarget).toBe(state.eggTapTarget);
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
    const state = createEngine(config, null);
    const v1 = { ...toSave(state), version: 1 } as Record<string, unknown>;
    delete v1.cookies;
    storage.setItem('kitten-game-save', JSON.stringify(v1));

    const loaded = loadSave(storage, config);
    expect(loaded).not.toBeNull();
    expect(loaded?.version).toBe(3);
    expect(loaded?.cookies).toBe(0);
    expect(loaded?.coins).toBe(state.coins);
  });

  it('persists the cookie inventory across a save round-trip', () => {
    const state = createEngine(config, null);
    state.cookies = 7;
    const restored = createEngine(config, toSave(state));
    expect(restored.cookies).toBe(7);
  });
});

describe('active pet', () => {
  const twoPetConfig: Config = {
    ...config,
    pets: {
      startingPetId: 'kitten',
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

  it('starts a fresh save with the configured starting pet', () => {
    const state = createEngine(config, null);
    expect(state.petId).toBe('kitten');
    expect(activePet(config, state).id).toBe('kitten');
  });

  it('changes a fresh save when the configured starting pet changes', () => {
    const puppyStart: Config = { ...twoPetConfig, pets: { ...twoPetConfig.pets, startingPetId: 'puppy' } };
    const state = createEngine(puppyStart, null);
    expect(state.petId).toBe('puppy');
    expect(activePet(puppyStart, state).id).toBe('puppy');
  });

  it('migrates a v2 save to the starting pet', () => {
    const storage = makeStorage();
    const state = createEngine(config, null);
    const v2 = { ...toSave(state), version: 2 } as Record<string, unknown>;
    delete v2.petId;
    storage.setItem('kitten-game-save', JSON.stringify(v2));

    const loaded = loadSave(storage, config);
    expect(loaded).not.toBeNull();
    expect(loaded?.version).toBe(3);
    expect(loaded?.petId).toBe('kitten');
  });

  it('falls back to the starting pet for an unknown pet id on load', () => {
    const storage = makeStorage();
    const state = createEngine(config, null);
    storage.setItem(
      'kitten-game-save',
      JSON.stringify({ ...toSave(state), petId: 'dragon' }),
    );

    const loaded = loadSave(storage, config);
    expect(loaded).not.toBeNull();
    const restored = createEngine(config, loaded);
    expect(restored.petId).toBe('kitten');
    expect(activePet(config, restored).id).toBe('kitten');
  });

  it('resolves an unknown pet id to the starting pet definition', () => {
    expect(resolvePet(twoPetConfig, 'dragon').id).toBe('kitten');
    expect(resolvePet(twoPetConfig, 'puppy').id).toBe('puppy');
  });

  it('picks default names from the active pet definition', () => {
    const state = createEngine(twoPetConfig, null);
    state.petId = 'puppy';
    for (let i = 0; i < 20; i++) {
      expect(['Rex', 'Bello']).toContain(pickDefaultName(twoPetConfig, state));
    }
  });

  it('round-trips the active pet id through a save', () => {
    const state = createEngine(twoPetConfig, null);
    state.petId = 'puppy';
    const restored = createEngine(twoPetConfig, toSave(state));
    expect(restored.petId).toBe('puppy');
  });
});

describe('baby stage', () => {
  function hatchedState() {
    const state = createEngine(config, null);
    state.eggTapTarget = 1;
    tapEgg(state, 0);
    return state;
  }

  it('draws baby duration and feed count within configured ranges', () => {
    for (let i = 0; i < 50; i++) {
      const state = createEngine(config, null);
      expect(state.babyDurationSeconds).toBeGreaterThanOrEqual(90);
      expect(state.babyDurationSeconds).toBeLessThanOrEqual(120);
      expect(state.babyFeedTarget).toBeGreaterThanOrEqual(2);
      expect(state.babyFeedTarget).toBeLessThanOrEqual(5);
    }
  });

  it('shows a bottle prompt partway through the stage', () => {
    const state = hatchedState();
    state.babyDurationSeconds = 100;
    state.babyFeedTarget = 2;
    tick(state, 34);
    expect(state.babyPromptDue).toBe(true);
  });

  it('pauses growth while a prompt is pending', () => {
    const state = hatchedState();
    state.babyDurationSeconds = 100;
    state.babyFeedTarget = 2;
    tick(state, 34);
    expect(state.babyPromptDue).toBe(true);
    const elapsedAtPause = state.babyElapsedSeconds;
    tick(state, 50);
    expect(state.babyElapsedSeconds).toBe(elapsedAtPause);
    expect(state.stage).toBe('hatchling');
  });

  it('resumes growth after feeding and never resets progress', () => {
    const state = hatchedState();
    state.babyDurationSeconds = 100;
    state.babyFeedTarget = 2;
    tick(state, 34);
    giveBottle(state);
    expect(state.babyPromptDue).toBe(false);
    expect(state.babyFeedsDone).toBe(1);
    tick(state, 20);
    expect(state.babyElapsedSeconds).toBeGreaterThan(34);
  });

  it('grows up only after both time and all feeds are complete', () => {
    const state = hatchedState();
    state.babyDurationSeconds = 100;
    state.babyFeedTarget = 2;
    tick(state, 100);
    // First prompt appears; feed it.
    expect(state.babyPromptDue).toBe(true);
    giveBottle(state);
    // Second prompt appears at the next due point; feed it.
    tick(state, 0);
    expect(state.babyPromptDue).toBe(true);
    giveBottle(state);
    expect(state.stage).toBe('grown');
  });

  it('does not grow up on time alone when feeds are missing', () => {
    const state = hatchedState();
    state.babyDurationSeconds = 100;
    state.babyFeedTarget = 2;
    tick(state, 100);
    expect(state.stage).toBe('hatchling');
  });

  it('ignores the bottle outside the hatchling stage or without a prompt', () => {
    const state = hatchedState();
    giveBottle(state);
    expect(state.babyFeedsDone).toBe(0);
  });

  it('pauses baby timers while the page is hidden', () => {
    const state = hatchedState();
    setPaused(state, true);
    tick(state, 500);
    expect(state.babyElapsedSeconds).toBe(0);
  });

  it('round-trips baby progress through a save', () => {
    const state = hatchedState();
    state.babyDurationSeconds = 100;
    state.babyFeedTarget = 3;
    tick(state, 30);
    giveBottle(state);
    const restored = createEngine(config, toSave(state));
    expect(restored.babyFeedsDone).toBe(1);
    expect(restored.babyElapsedSeconds).toBe(state.babyElapsedSeconds);
    expect(restored.babyFeedTarget).toBe(3);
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
