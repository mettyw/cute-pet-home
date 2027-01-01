import { describe, expect, it, vi } from 'vitest';
import {
  createEgg,
  createEngine,
  giveBottle,
  randomIntBetween,
  resetGame,
  setPaused,
  tapEgg,
  tick,
  toSave,
} from '../src/engine/engine';
import { deletePet } from '../src/engine/debug';
import { buyPetEgg } from '../src/engine/shop';
import { CURRENT_SAVE_VERSION, loadSave, persistSave } from '../src/engine/storage';
import {
  feedSnack,
  movePetToward,
  petById,
  pickDefaultName,
  petDefinition,
  resolvePet,
  setCoatSection,
  setPetName,
} from '../src/engine/pet';
import { pet, petAllocator } from './helpers';
import type { Config, PetState, SaveState, SavedPet } from '../src/engine/types';

const config: Config = {
  startingCoins: 1,
  starterFurniture: ['rug'],
  egg: {
    tapCountRange: [3, 6],
  },
  baby: {
    feedCountRange: [2, 4],
  },
  memory: {
    toyIds: ['ball', 'fish', 'star', 'heart'],
    rewardCoins: 1,
  },
  cookieJump: {
    scrollSpeed: 12,
    targetCookies: 5,
    jumpWindowSeconds: 0.6,
    jumpArcSeconds: 0.5,
    cookieSpacingY: 22,
    cookieXRange: [30, 70],
    rewardCoins: 3,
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
    rewardCoins: 2,
  },
  cookies: { price: 1, bundleSize: 3, startingCookies: 3 },
  exchange: { thankYouCoins: 3 },
  pets: {
    list: [
      {
        id: 'kitten',
        displayName: { de: 'Kätzchen', en: 'Kitten' },
        defaultNames: ['Mimi', 'Luna', 'Momo'],
        palettes: ['cream', 'ginger', 'smoke', 'tuxedo'],
        patterns: ['plain', 'tabby', 'socks', 'calico'],
        assets: {
          sprite: 'assets/kitten.svg',
          hatchling: 'assets/hatchling.svg',
          egg: 'assets/egg.svg',
          palettes: 'assets/kitten-palettes.json',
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
        palettes: ['tan', 'brown'],
        patterns: ['plain', 'spots'],
        eggPrice: 5,
        assets: {
          sprite: 'assets/puppy.svg',
          hatchling: 'assets/puppy-hatchling.svg',
          egg: 'assets/puppy-egg.svg',
          palettes: 'assets/puppy-palettes.json',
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

function withRandomSequence<T>(values: number[], run: () => T): T {
  const random = vi.spyOn(Math, 'random');
  for (const value of values) random.mockReturnValueOnce(value);
  random.mockReturnValue(0.5);
  try {
    return run();
  } finally {
    random.mockRestore();
  }
}

function withoutRandom<T>(run: () => T): T {
  const random = vi.spyOn(Math, 'random').mockImplementation(() => {
    throw new Error('unexpected random draw');
  });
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
      expect(pet(state).eggTapTarget).toBeGreaterThanOrEqual(3);
      expect(pet(state).eggTapTarget).toBeLessThanOrEqual(6);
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

  it('writes save version 9', () => {
    const save = toSave(createEngine(config, null));
    expect(CURRENT_SAVE_VERSION).toBe(9);
    expect(save.version).toBe(9);
  });
});

describe('coats', () => {
  const kitten = config.pets.list[0];
  const puppy = twoPetConfig.pets.list[1];

  function restoreWithCoat(coat: unknown): PetState {
    const state = withRandomSequence([0, 0, 0, 0, 0], () => createEngine(config, null));
    const save = toSave(state);
    const restored = withoutRandom(() =>
      createEngine(config, {
        ...save,
        pets: [{ ...save.pets[0], coat } as unknown as SavedPet],
      }),
    );
    return pet(restored);
  }

  it('draws a starting Pet\'s coat from its definition\'s allowed lists', () => {
    for (let i = 0; i < 20; i++) {
      const state = createEngine(config, null);
      expect(kitten.palettes).toContain(pet(state).coat.palette);
      expect(kitten.patterns).toContain(pet(state).coat.pattern);
      expect(pet(state).coat.fur).toBe(pet(state).coat.palette);
      expect(pet(state).coat.belly).toBe(pet(state).coat.palette);
      expect(pet(state).coat.markings).toBe(pet(state).coat.palette);
    }
  });

  it('gives a bought egg a coat from its own definition without changing the starter', () => {
    const state = withRandomSequence([0, 0.3, 0.6, 0, 0], () => createEngine(twoPetConfig, null));
    pet(state).stage = 'grown';
    state.coins = 10;
    const starterCoat = { ...pet(state).coat };
    expect(buyPetEgg(state, twoPetConfig, 'puppy')).toBe(true);
    expect(puppy.palettes).toContain(pet(state, 1).coat.palette);
    expect(puppy.patterns).toContain(pet(state, 1).coat.pattern);
    expect(pet(state, 1).coat.fur).toBe(pet(state, 1).coat.palette);
    expect(pet(state, 1).coat.belly).toBe(pet(state, 1).coat.palette);
    expect(pet(state, 1).coat.markings).toBe(pet(state, 1).coat.palette);
    expect(pet(state).coat).toEqual(starterCoat);
  });

  it('samples every allowed palette and pattern independently under mocked random values', () => {
    for (const [paletteIndex, palette] of kitten.palettes.entries()) {
      for (const [patternIndex, pattern] of kitten.patterns.entries()) {
        const paletteRoll = (paletteIndex + 0.5) / kitten.palettes.length;
        const patternRoll = (patternIndex + 0.5) / kitten.patterns.length;
        const state = withRandomSequence([0, paletteRoll, patternRoll, 0, 0], () =>
          createEngine(config, null),
        );
        expect(pet(state).coat).toEqual({
          palette,
          pattern,
          fur: palette,
          belly: palette,
          markings: palette,
        });
      }
    }
  });

  it('maps the ends of the mocked random range to the first and last entries', () => {
    const first = withRandomSequence([0, 0, 0, 0, 0], () => createEngine(config, null));
    expect(pet(first).coat).toEqual({
      palette: kitten.palettes[0],
      pattern: kitten.patterns[0],
      fur: kitten.palettes[0],
      belly: kitten.palettes[0],
      markings: kitten.palettes[0],
    });
    const last = withRandomSequence([0, 0.999999, 0.999999, 0, 0], () =>
      createEngine(config, null),
    );
    expect(pet(last).coat).toEqual({
      palette: kitten.palettes[kitten.palettes.length - 1],
      pattern: kitten.patterns[kitten.patterns.length - 1],
      fur: kitten.palettes[kitten.palettes.length - 1],
      belly: kitten.palettes[kitten.palettes.length - 1],
      markings: kitten.palettes[kitten.palettes.length - 1],
    });
  });

  it('draws only from the lists of the Pet Definition being created', () => {
    const customConfig: Config = {
      ...twoPetConfig,
      pets: {
        list: twoPetConfig.pets.list.map((definition) =>
          definition.id === 'puppy'
            ? { ...definition, palettes: ['only-palette'], patterns: ['plain', 'custom-spots'] }
            : definition,
        ),
      },
    };
    const plain = withRandomSequence([0, 0], () => createEgg(petAllocator(), customConfig, 'puppy'));
    expect(plain.coat).toEqual({
      palette: 'only-palette',
      pattern: 'plain',
      fur: 'only-palette',
      belly: 'only-palette',
      markings: 'only-palette',
    });
    const spotted = withRandomSequence([0, 0.99], () => createEgg(petAllocator(), customConfig, 'puppy'));
    expect(spotted.coat).toEqual({
      palette: 'only-palette',
      pattern: 'custom-spots',
      fur: 'only-palette',
      belly: 'only-palette',
      markings: 'only-palette',
    });
  });

  it('round-trips the coat and its section choices through a save without redrawing', () => {
    const state = withRandomSequence([0, 0.26, 0.6, 0, 0], () => createEngine(config, null));
    expect(pet(state).coat).toEqual({
      palette: 'ginger',
      pattern: 'socks',
      fur: 'ginger',
      belly: 'ginger',
      markings: 'ginger',
    });
    expect(setCoatSection(state, config, pet(state).id, 'fur', 'cream')).toBe(true);
    expect(setCoatSection(state, config, pet(state).id, 'belly', 'smoke')).toBe(true);
    expect(setCoatSection(state, config, pet(state).id, 'markings', 'tuxedo')).toBe(true);
    const coat = { palette: 'ginger', pattern: 'socks', fur: 'cream', belly: 'smoke', markings: 'tuxedo' };
    expect(pet(state).coat).toEqual(coat);
    const save = toSave(state);
    expect(save.pets[0].coat).toEqual(coat);

    const restored = withoutRandom(() => createEngine(config, save));
    expect(pet(restored).coat).toEqual(coat);
  });

  it('round-trips each Pet\'s own coat independently', () => {
    const state = withRandomSequence([0, 0.3, 0.6, 0, 0], () => createEngine(twoPetConfig, null));
    pet(state).stage = 'grown';
    state.coins = 10;
    buyPetEgg(state, twoPetConfig, 'puppy');
    const coats = state.pets.map((entry) => ({ ...entry.coat }));
    expect(coats).toEqual([
      { palette: 'ginger', pattern: 'socks', fur: 'ginger', belly: 'ginger', markings: 'ginger' },
      {
        palette: expect.any(String),
        pattern: expect.any(String),
        fur: expect.any(String),
        belly: expect.any(String),
        markings: expect.any(String),
      },
    ]);
    const restored = withoutRandom(() => createEngine(twoPetConfig, toSave(state)));
    expect(restored.pets.map((entry) => entry.coat)).toEqual(coats);
  });

  it('draws a fresh starting Pet with a freshly drawn coat on reset', () => {
    const state = withRandomSequence([0, 0, 0, 0, 0], () => createEngine(config, null));
    expect(pet(state).coat).toEqual({
      palette: 'cream',
      pattern: 'plain',
      fur: 'cream',
      belly: 'cream',
      markings: 'cream',
    });

    withRandomSequence([0, 0.99, 0.99, 0, 0], () => resetGame(state, config));
    expect(pet(state).coat).toEqual({
      palette: 'tuxedo',
      pattern: 'calico',
      fur: 'tuxedo',
      belly: 'tuxedo',
      markings: 'tuxedo',
    });
  });

  it('keeps a valid saved coat and its section choices', () => {
    expect(
      restoreWithCoat({
        palette: 'smoke',
        pattern: 'tabby',
        fur: 'cream',
        belly: 'smoke',
        markings: 'tuxedo',
      }).coat,
    ).toEqual({
      palette: 'smoke',
      pattern: 'tabby',
      fur: 'cream',
      belly: 'smoke',
      markings: 'tuxedo',
    });
  });

  it('falls back only the invalid half of a saved coat to the deterministic default', () => {
    expect(restoreWithCoat({ palette: 'smoke', pattern: 'bogus' }).coat).toEqual({
      palette: 'smoke',
      pattern: 'plain',
      fur: 'smoke',
      belly: 'smoke',
      markings: 'smoke',
    });
    expect(restoreWithCoat({ palette: 'blue', pattern: 'calico' }).coat).toEqual({
      palette: 'cream',
      pattern: 'calico',
      fur: 'cream',
      belly: 'cream',
      markings: 'cream',
    });
  });

  it('falls back each missing, malformed, or unknown section to the resolved base palette', () => {
    expect(
      restoreWithCoat({
        palette: 'smoke',
        pattern: 'tabby',
        fur: 'ginger',
        belly: 'bogus',
        markings: 7,
      }).coat,
    ).toEqual({
      palette: 'smoke',
      pattern: 'tabby',
      fur: 'ginger',
      belly: 'smoke',
      markings: 'smoke',
    });
    expect(
      restoreWithCoat({
        palette: 'smoke',
        pattern: 'tabby',
        fur: null,
        belly: [],
        markings: { id: 'tuxedo' },
      }).coat,
    ).toEqual({
      palette: 'smoke',
      pattern: 'tabby',
      fur: 'smoke',
      belly: 'smoke',
      markings: 'smoke',
    });
    // Valid section choices stay even when the base palette falls back.
    expect(
      restoreWithCoat({
        palette: 'blue',
        pattern: 'tabby',
        fur: 'ginger',
        belly: 'smoke',
        markings: 'tuxedo',
      }).coat,
    ).toEqual({
      palette: 'cream',
      pattern: 'tabby',
      fur: 'ginger',
      belly: 'smoke',
      markings: 'tuxedo',
    });
    expect(restoreWithCoat({ palette: 'blue', pattern: 'tabby', fur: 'bogus' }).coat).toEqual({
      palette: 'cream',
      pattern: 'tabby',
      fur: 'cream',
      belly: 'cream',
      markings: 'cream',
    });
  });

  it('falls back both halves when the saved coat is missing or malformed', () => {
    for (const coat of [undefined, null, 'smoke', 42, [], { palette: 7, pattern: null }]) {
      expect(restoreWithCoat(coat).coat, JSON.stringify(coat)).toEqual({
        palette: 'cream',
        pattern: 'plain',
        fur: 'cream',
        belly: 'cream',
        markings: 'cream',
      });
    }
    const state = withRandomSequence([0, 0, 0, 0, 0], () => createEngine(config, null));
    const save = toSave(state);
    const { coat: _coat, ...withoutCoat } = save.pets[0];
    const restored = withoutRandom(() =>
      createEngine(config, { ...save, pets: [withoutCoat as SavedPet] }),
    );
    expect(pet(restored).coat).toEqual({
      palette: 'cream',
      pattern: 'plain',
      fur: 'cream',
      belly: 'cream',
      markings: 'cream',
    });
  });

  it('sets one Coat Section for one Pet only, free and repeatable', () => {
    const state = withRandomSequence([0, 0.3, 0.6, 0, 0], () => createEngine(twoPetConfig, null));
    pet(state).stage = 'grown';
    state.coins = 10;
    expect(buyPetEgg(state, twoPetConfig, 'puppy')).toBe(true);
    pet(state).ownedOutfits = ['sunglasses'];
    pet(state).equippedOutfits = ['sunglasses'];
    const starterCoat = { ...pet(state).coat };
    const puppyCoat = { ...pet(state, 1).coat };
    const coinsBefore = state.coins;

    expect(setCoatSection(state, twoPetConfig, pet(state).id, 'belly', 'cream')).toBe(true);
    expect(pet(state).coat).toEqual({ ...starterCoat, belly: 'cream' });
    expect(pet(state, 1).coat).toEqual(puppyCoat);
    expect(pet(state).ownedOutfits).toEqual(['sunglasses']);
    expect(pet(state).equippedOutfits).toEqual(['sunglasses']);
    expect(state.coins).toBe(coinsBefore);

    expect(setCoatSection(state, twoPetConfig, pet(state).id, 'belly', 'tuxedo')).toBe(true);
    expect(pet(state).coat).toEqual({ ...starterCoat, belly: 'tuxedo' });
    expect(state.coins).toBe(coinsBefore);
  });

  it('treats choosing a section color that is already selected as a valid no-op', () => {
    const state = withRandomSequence([0, 0.3, 0.6, 0, 0], () => createEngine(config, null));
    const before = JSON.stringify(toSave(state));
    expect(setCoatSection(state, config, pet(state).id, 'fur', pet(state).coat.fur)).toBe(true);
    expect(JSON.stringify(toSave(state))).toBe(before);
  });

  it('rejects unknown sections, palettes, and Pets without changing state', () => {
    const state = withRandomSequence([0, 0.3, 0.6, 0, 0], () => createEngine(twoPetConfig, null));
    pet(state).stage = 'grown';
    state.coins = 10;
    buyPetEgg(state, twoPetConfig, 'puppy');
    const before = JSON.stringify(toSave(state));

    expect(setCoatSection(state, twoPetConfig, pet(state).id, 'tail' as never, 'ginger')).toBe(false);
    expect(setCoatSection(state, twoPetConfig, pet(state).id, 'fur', 'blue')).toBe(false);
    expect(setCoatSection(state, twoPetConfig, pet(state, 1).id, 'fur', 'cream')).toBe(false);
    expect(setCoatSection(state, twoPetConfig, 'dragon', 'fur', 'cream')).toBe(false);
    expect(JSON.stringify(toSave(state))).toBe(before);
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
    for (const version of [10, 99]) {
      storage.setItem('kitten-game-save', JSON.stringify({ version }));
      expect(loadSave(storage, config), `version ${version}`).toBeNull();
    }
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
    expect(loaded?.pets[0].name).toBe('luna');
    expect(loaded?.pets[0].stage).toBe('grown');
    // The full migration chain ends in center-relative v6 Pet positions and v7 names.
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
    expect(pet(state).definitionId).toBe('kitten');
    expect(petDefinition(config, pet(state)).id).toBe('kitten');
  });

  it('draws a fresh save\'s starting pet from all available pets', () => {
    const first = withRandom(0, () => createEngine(twoPetConfig, null));
    expect(pet(first).definitionId).toBe('kitten');
    expect(petDefinition(twoPetConfig, pet(first)).id).toBe('kitten');

    const second = withRandom(0.99, () => createEngine(twoPetConfig, null));
    expect(pet(second).definitionId).toBe('puppy');
    expect(petDefinition(twoPetConfig, pet(second)).id).toBe('puppy');
  });

  it('keeps the drawn starting pet across a reload', () => {
    const state = withRandom(0.99, () => createEngine(twoPetConfig, null));
    const restored = withRandom(0, () => createEngine(twoPetConfig, toSave(state)));
    expect(pet(restored).definitionId).toBe('puppy');
    expect(pet(restored).id).toBe(pet(state).id);
  });

  it('migrates a v2 save to the first configured pet', () => {
    const storage = makeStorage();
    const v2 = { ...legacySave(), version: 2 } as Record<string, unknown>;
    delete v2.petId;
    storage.setItem('kitten-game-save', JSON.stringify(v2));

    const loaded = withRandom(0.99, () => loadSave(storage, twoPetConfig));
    expect(loaded).not.toBeNull();
    expect(loaded?.version).toBe(CURRENT_SAVE_VERSION);
    expect(loaded?.pets[0].definitionId).toBe('kitten');
    expect(typeof loaded?.pets[0].id).toBe('string');
    expect(loaded?.pets[0].name).toBe('luna');
  });

  it('falls back to the first configured definition for an unknown definitionId on load', () => {
    const storage = makeStorage();
    const state = withRandom(0.99, () => createEngine(twoPetConfig, null));
    const saved = toSave(state);
    storage.setItem(
      'kitten-game-save',
      JSON.stringify({
        ...saved,
        pets: [{ ...saved.pets[0], definitionId: 'dragon' }],
      }),
    );

    const loaded = loadSave(storage, twoPetConfig);
    expect(loaded).not.toBeNull();
    const restored = createEngine(twoPetConfig, loaded);
    expect(pet(restored).definitionId).toBe('kitten');
    expect(pet(restored).id).toBe(saved.pets[0].id);
  });

  it('keeps every fallback entry and its own Pet ID when unknown definitionIds fall back', () => {
    const state = withRandom(0, () => createEngine(twoPetConfig, null));
    const save = toSave(state);
    const restored = createEngine(twoPetConfig, {
      ...save,
      pets: [save.pets[0], { ...save.pets[0], id: 'pet-2', definitionId: 'dragon' }],
    });
    expect(restored.pets).toHaveLength(2);
    expect(restored.pets.map((entry) => entry.definitionId)).toEqual(['kitten', 'kitten']);
    expect(restored.pets.map((entry) => entry.id)).toEqual([save.pets[0].id, 'pet-2']);
  });

  it('resolves an unknown definition id to the first configured pet definition', () => {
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
    pet(state).definitionId = 'puppy';
    for (let i = 0; i < 20; i++) {
      expect(['Rex', 'Bello']).toContain(pickDefaultName(twoPetConfig, pet(state)));
    }
  });

  it('round-trips the active pet definition and Pet ID through a save', () => {
    const state = createEngine(twoPetConfig, null);
    pet(state).definitionId = 'puppy';
    const id = pet(state).id;
    const restored = createEngine(twoPetConfig, toSave(state));
    expect(pet(restored).definitionId).toBe('puppy');
    expect(pet(restored).id).toBe(id);
  });
});

describe('baby stage', () => {
  function hatchedState() {
    const state = createEngine(config, null);
    pet(state).eggTapTarget = 1;
    tapEgg(pet(state), 0);
    return state;
  }

  it('draws the feed target within the configured range', () => {
    for (let i = 0; i < 50; i++) {
      const state = createEngine(config, null);
      expect(pet(state).babyFeedTarget).toBeGreaterThanOrEqual(2);
      expect(pet(state).babyFeedTarget).toBeLessThanOrEqual(4);
    }
  });

  it('shows the bottle prompt as soon as the egg hatches', () => {
    const state = hatchedState();
    expect(pet(state).stage).toBe('hatchling');
    expect(pet(state).babyPromptDue).toBe(true);
  });

  it('grows up after the drawn number of feeds without any wait', () => {
    const state = hatchedState();
    pet(state).babyFeedTarget = 3;
    giveBottle(pet(state));
    expect(pet(state)).toMatchObject({
      stage: 'hatchling',
      babyFeedsDone: 1,
      babyPromptDue: true,
    });
    giveBottle(pet(state));
    expect(pet(state)).toMatchObject({
      stage: 'hatchling',
      babyFeedsDone: 2,
      babyPromptDue: true,
    });
    giveBottle(pet(state));
    expect(pet(state)).toMatchObject({
      stage: 'grown',
      babyFeedsDone: 3,
      babyPromptDue: false,
    });
  });

  it('does not grow up on time alone', () => {
    const state = hatchedState();
    pet(state).babyFeedTarget = 2;
    tick(state, 1000);
    expect(pet(state).stage).toBe('hatchling');
    expect(pet(state).babyFeedsDone).toBe(0);
  });

  it('ignores the bottle outside the hatchling stage or without a prompt', () => {
    const state = hatchedState();
    pet(state).babyPromptDue = false;
    giveBottle(pet(state));
    expect(pet(state).babyFeedsDone).toBe(0);
    pet(state).stage = 'grown';
    pet(state).babyPromptDue = true;
    giveBottle(pet(state));
    expect(pet(state).babyFeedsDone).toBe(0);
  });

  it('round-trips baby progress through a save without a duration', () => {
    const state = hatchedState();
    pet(state).babyFeedTarget = 3;
    giveBottle(pet(state));
    const save = toSave(state);
    expect(save.pets[0]).not.toHaveProperty('babyDurationSeconds');
    expect(save.pets[0]).not.toHaveProperty('babyElapsedSeconds');
    const restored = createEngine(config, save);
    expect(pet(restored)).toMatchObject({
      stage: 'hatchling',
      babyFeedsDone: 1,
      babyFeedTarget: 3,
      babyPromptDue: true,
    });
  });

  it('normalizes an old hatchling save that still carried a baby timer', () => {
    const state = hatchedState();
    pet(state).babyFeedTarget = 2;
    const save = toSave(state);
    Object.assign(save.pets[0], {
      babyElapsedSeconds: 92,
      babyDurationSeconds: 100,
      babyFeedsDone: 1,
      babyPromptDue: false,
    });
    const restored = createEngine(config, save);
    expect(pet(restored)).toMatchObject({
      stage: 'hatchling',
      babyFeedTarget: 2,
      babyFeedsDone: 1,
      babyPromptDue: true,
    });
    expect(pet(restored)).not.toHaveProperty('babyDurationSeconds');
    expect(pet(restored)).not.toHaveProperty('babyElapsedSeconds');
  });

  it('clamps an old mid-egg save to the current tap range', () => {
    const state = createEngine(config, null);
    const save = toSave(state);
    save.pets[0].eggTapTarget = 12;
    save.pets[0].eggTapsDone = 8;
    const restored = createEngine(config, save);
    expect(pet(restored)).toMatchObject({
      stage: 'egg',
      eggTapTarget: 6,
      eggTapsDone: 6,
    });
    tick(restored, 0);
    expect(pet(restored).stage).toBe('hatchling');
  });

  it('grows up an old hatchling save whose feeds were already complete', () => {
    const state = hatchedState();
    pet(state).babyFeedTarget = 2;
    const save = toSave(state);
    Object.assign(save.pets[0], {
      babyElapsedSeconds: 20,
      babyDurationSeconds: 100,
      babyFeedsDone: 2,
      babyPromptDue: false,
    });
    const restored = createEngine(config, save);
    expect(pet(restored).stage).toBe('grown');
    expect(pet(restored).babyPromptDue).toBe(false);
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
      definitionId: 'kitten',
      name: 'luna',
      stage: 'hatchling',
      position: { x: -30, y: 80 },
      babyFeedTarget: 3,
      babyFeedsDone: 1,
      babyPromptDue: true,
      ownedOutfits: ['sunglasses', 'shoes'],
      equippedOutfits: ['sunglasses'],
    });
    expect(pet(restored)).not.toHaveProperty('babyElapsedSeconds');
    expect(pet(restored)).not.toHaveProperty('babyDurationSeconds');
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
        { ...base.pets[0], id: 'kitten', stage: 'grown', name: 'Luna', position: { x: 50, y: 60 } },
        { ...base.pets[0], id: 'puppy', stage: 'grown', name: 'Rex', position: { x: 40, y: 80 } },
      ],
      ownedItems: ['sofa'],
      placedFurniture: ['rug', 'sofa'],
    };
    storage.setItem('kitten-game-save', JSON.stringify(v4));

    const loaded = loadSave(storage, twoPetConfig);
    expect(loaded).not.toBeNull();
    expect(loaded?.version).toBe(9);
    expect(loaded?.pets.map((entry) => [entry.definitionId, entry.name])).toEqual([
      ['kitten', 'luna'],
      ['puppy', 'rex'],
    ]);
    expect(new Set(loaded?.pets.map((entry) => entry.id)).size).toBe(2);
    expect(loaded?.pets.map((entry) => entry.position)).toEqual([
      { x: 0, y: 60 },
      { x: -30, y: 80 },
    ]);
    for (const entry of loaded!.pets) {
      expect(entry.coat).toEqual({
        palette: expect.any(String),
        pattern: expect.any(String),
        fur: entry.coat.palette,
        belly: entry.coat.palette,
        markings: entry.coat.palette,
      });
    }
    expect(loaded?.ownedItems).toEqual(['sofa']);
    expect(loaded?.placedFurniture).toEqual(['rug', 'sofa']);
  });

  it('round-trips several pets through a save', () => {
    const state = withRandom(0, () => createEngine(twoPetConfig, null));
    pet(state).name = 'luna';
    state.pets.push(createEgg(state, twoPetConfig, 'puppy'));
    pet(state, 1).name = '';
    pet(state, 1).expression = 'happy';

    const restored = createEngine(twoPetConfig, toSave(state));

    expect(restored.pets.map((entry) => [entry.definitionId, entry.name, entry.stage])).toEqual([
      ['kitten', 'luna', 'egg'],
      ['puppy', '', 'egg'],
    ]);
    expect(restored.pets.map((entry) => entry.id)).toEqual(
      state.pets.map((entry) => entry.id),
    );
    // Moods are session-only and start fresh.
    expect(restored.pets.map((entry) => entry.expression)).toEqual(['neutral', 'neutral']);
  });
});

describe('coat migration', () => {
  const kitten = config.pets.list[0];
  const puppy = twoPetConfig.pets.list[1];

  function v4Save() {
    return {
      version: 4,
      pets: [
        {
          id: 'kitten',
          name: 'Mimi',
          stage: 'hatchling',
          position: { x: 40, y: 80 },
          eggTapsDone: 4,
          eggTapTarget: 4,
          babyFeedTarget: 3,
          babyFeedsDone: 1,
          babyPromptDue: true,
          ownedOutfits: ['sunglasses'],
          equippedOutfits: ['sunglasses'],
        },
        {
          id: 'puppy',
          name: 'Rex',
          stage: 'grown',
          position: { x: 70, y: 82 },
          eggTapsDone: 2,
          eggTapTarget: 2,
          babyFeedTarget: 2,
          babyFeedsDone: 2,
          babyPromptDue: false,
          ownedOutfits: ['shoes'],
          equippedOutfits: [],
        },
      ],
      coins: 7,
      cookies: 4,
      ownedItems: ['sofa', 'sunglasses', 'shoes'],
      placedFurniture: ['rug', 'sofa'],
      completedPrompts: ['cozy-corner'],
      interactedItems: ['sofa'],
    };
  }

  it('migrates a v5 coat save through v6 positions and v7 names to v8 sections', () => {
    const storage = makeStorage();
    const v5 = {
      ...v4Save(),
      version: 5,
      pets: v4Save().pets.map((entry, index) => ({
        ...entry,
        coat: index === 0 ? { palette: 'smoke', pattern: 'tabby' } : { palette: 'brown', pattern: 'spots' },
      })),
    };
    storage.setItem('kitten-game-save', JSON.stringify(v5));

    const loaded = withoutRandom(() => loadSave(storage, twoPetConfig));
    expect(loaded).not.toBeNull();
    expect(loaded?.version).toBe(9);
    expect(loaded?.pets.map((entry) => entry.position)).toEqual([
      { x: -30, y: 80 },
      { x: 60, y: 82 },
    ]);
    expect(loaded?.pets.map((entry) => entry.coat)).toEqual([
      {
        palette: 'smoke',
        pattern: 'tabby',
        fur: 'smoke',
        belly: 'smoke',
        markings: 'smoke',
      },
      {
        palette: 'brown',
        pattern: 'spots',
        fur: 'brown',
        belly: 'brown',
        markings: 'brown',
      },
    ]);
    expect(loaded?.pets.map((entry) => entry.name)).toEqual(['mimi', 'rex']);
  });


  it('migrates a v7 save to v9 with sections and unique Pet IDs', () => {
    const storage = makeStorage();
    const state = withRandomSequence([0, 0.3, 0.6, 0, 0], () => createEngine(twoPetConfig, null));
    pet(state).stage = 'grown';
    pet(state).name = 'mimi';
    pet(state).position = { x: 12.5, y: 71 };
    state.pets.push(createEgg(state, twoPetConfig, 'puppy'));
    pet(state, 1).name = 'rex';
    pet(state, 1).position = { x: -8, y: 84 };
    state.coins = 9;
    state.cookies = 4;
    state.ownedItems = ['sofa', 'sunglasses'];
    state.placedFurniture = ['rug', 'sofa'];
    state.completedPrompts = ['cozy-corner'];
    state.interactedItems = ['sofa'];

    const current = JSON.parse(JSON.stringify(toSave(state))) as Record<string, unknown> & {
      pets: Array<Record<string, unknown>>;
    };
    const { nextPetId: _counter, ...v7Base } = current;
    const v7Pets = current.pets.map((entry) => {
      const { definitionId, ...rest } = entry;
      return {
        ...rest,
        id: definitionId,
        coat: {
          palette: (entry.coat as { palette: string }).palette,
          pattern: (entry.coat as { pattern: string }).pattern,
        },
      };
    });
    storage.setItem('kitten-game-save', JSON.stringify({ ...v7Base, version: 7, pets: v7Pets }));

    const loaded = withoutRandom(() => loadSave(storage, twoPetConfig));
    expect(loaded).not.toBeNull();
    expect(loaded?.version).toBe(9);
    expect(loaded?.pets.map((entry) => entry.definitionId)).toEqual(['kitten', 'puppy']);
    const ids = loaded!.pets.map((entry) => entry.id);
    expect(ids.every((id) => typeof id === 'string' && id.length > 0)).toBe(true);
    expect(new Set(ids).size).toBe(2);
    expect(loaded!.nextPetId).toBeGreaterThanOrEqual(3);
    expect(loaded?.pets[0].coat).toEqual({
      palette: 'ginger',
      pattern: 'socks',
      fur: 'ginger',
      belly: 'ginger',
      markings: 'ginger',
    });
    const puppyCoat = loaded!.pets[1].coat;
    expect(puppyCoat).toEqual({
      palette: puppyCoat.palette,
      pattern: puppyCoat.pattern,
      fur: puppyCoat.palette,
      belly: puppyCoat.palette,
      markings: puppyCoat.palette,
    });
    // Every other save field and every non-identity, non-coat Pet field is left unchanged.
    const { pets: _loadedPets, version: _loadedVersion, nextPetId: _loadedCounter, ...loadedRest } = loaded!;
    const { pets: _savedPets, version: _savedVersion, ...savedRest } = v7Base;
    expect(loadedRest).toEqual(savedRest);
    loaded!.pets.forEach((entry, index) => {
      const { coat: _loadedCoat, id: _loadedId, definitionId: _loadedDef, ...loadedPet } =
        entry as unknown as Record<string, unknown>;
      const { coat: _savedCoat, id: _savedId, ...savedPet } = v7Pets[index];
      expect(loadedPet).toEqual(savedPet);
      expect(entry.definitionId).toBe(v7Pets[index].id);
    });
  });

  it('migrates a v4 save through v5 coats and v6 positions and v7 names to v8 sections', () => {
    const storage = makeStorage();
    storage.setItem('kitten-game-save', JSON.stringify(v4Save()));

    // Kitten: palette ginger (index 1 of 4), pattern socks (index 2 of 4).
    // Puppy: palette brown (index 1 of 2), pattern spots (index 1 of 2).
    const loaded = withRandomSequence([0.3, 0.6, 0.75, 0.9], () =>
      loadSave(storage, twoPetConfig),
    );
    expect(loaded).not.toBeNull();
    expect(loaded!.version).toBe(9);
    expect(loaded!.pets.map((entry) => entry.coat)).toEqual([
      { palette: 'ginger', pattern: 'socks', fur: 'ginger', belly: 'ginger', markings: 'ginger' },
      { palette: 'brown', pattern: 'spots', fur: 'brown', belly: 'brown', markings: 'brown' },
    ]);
    expect(loaded).toMatchObject({
      coins: 7,
      cookies: 4,
      ownedItems: ['sofa', 'sunglasses', 'shoes'],
      placedFurniture: ['rug', 'sofa'],
      completedPrompts: ['cozy-corner'],
      interactedItems: ['sofa'],
    });
    expect(loaded!.pets[0]).toMatchObject({
      definitionId: 'kitten',
      name: 'mimi',
      stage: 'hatchling',
      position: { x: -30, y: 80 },
      eggTapsDone: 4,
      eggTapTarget: 4,
      babyFeedTarget: 3,
      babyFeedsDone: 1,
      babyPromptDue: true,
      ownedOutfits: ['sunglasses'],
      equippedOutfits: ['sunglasses'],
    });
    expect(loaded!.pets[1]).toMatchObject({
      definitionId: 'puppy',
      name: 'rex',
      stage: 'grown',
      position: { x: 60, y: 82 },
      eggTapsDone: 2,
      eggTapTarget: 2,
      babyFeedTarget: 2,
      babyFeedsDone: 2,
      babyPromptDue: false,
      ownedOutfits: ['shoes'],
      equippedOutfits: [],
    });
  });

  it('persists the migrated coat and never redraws it on later loads', () => {
    const storage = makeStorage();
    storage.setItem('kitten-game-save', JSON.stringify(v4Save()));
    const loaded = withRandomSequence([0.3, 0.6, 0.75, 0.9], () =>
      loadSave(storage, twoPetConfig),
    )!;

    const restored = withoutRandom(() => createEngine(twoPetConfig, loaded));
    const resaved = withoutRandom(() => toSave(restored));
    expect(resaved.version).toBe(9);
    const coats = resaved.pets.map((entry) => entry.coat);
    expect(coats).toEqual([
      { palette: 'ginger', pattern: 'socks', fur: 'ginger', belly: 'ginger', markings: 'ginger' },
      { palette: 'brown', pattern: 'spots', fur: 'brown', belly: 'brown', markings: 'brown' },
    ]);

    persistSave(storage, resaved);
    const reloaded = withoutRandom(() => loadSave(storage, twoPetConfig));
    expect(reloaded!.version).toBe(9);
    expect(reloaded!.pets.map((entry) => entry.coat)).toEqual(coats);
    const restoredAgain = withoutRandom(() => createEngine(twoPetConfig, reloaded));
    expect(restoredAgain.pets.map((entry) => entry.coat)).toEqual(coats);
  });

  it('resolves an unknown definition id before drawing the v4 migration coat', () => {
    const storage = makeStorage();
    const save = v4Save();
    save.pets = [{ ...save.pets[0], id: 'dragon' }];
    storage.setItem('kitten-game-save', JSON.stringify(save));

    const loaded = withRandomSequence([0.99, 0.99], () => loadSave(storage, twoPetConfig));
    expect(loaded?.pets[0].definitionId).toBe('dragon');
    expect(loaded?.pets[0].coat).toEqual({
      palette: kitten.palettes[kitten.palettes.length - 1],
      pattern: kitten.patterns[kitten.patterns.length - 1],
      fur: kitten.palettes[kitten.palettes.length - 1],
      belly: kitten.palettes[kitten.palettes.length - 1],
      markings: kitten.palettes[kitten.palettes.length - 1],
    });
    const restored = withoutRandom(() => createEngine(twoPetConfig, loaded));
    expect(pet(restored).definitionId).toBe('kitten');
    expect(pet(restored).id).toBe(loaded?.pets[0].id);
    expect(pet(restored).coat).toEqual(loaded?.pets[0].coat);
  });

  it('migrates v1, v2, and v3 saves through to v9 with a drawn coat, center-relative position, and lowercased name', () => {
    for (const version of [1, 2, 3]) {
      const storage = makeStorage();
      const legacy = { ...legacySave(), version } as Record<string, unknown>;
      if (version === 1) delete legacy.cookies;
      if (version <= 2) delete legacy.petId;
      storage.setItem('kitten-game-save', JSON.stringify(legacy));

      const loaded = withRandomSequence([0.3, 0.6], () =>
        loadSave(storage, twoPetConfig),
      );
      expect(loaded?.version, `v${version}`).toBe(9);
      expect(loaded?.pets[0].definitionId, `v${version}`).toBe('kitten');
      expect(typeof loaded?.pets[0].id, `v${version}`).toBe('string');
      expect(loaded?.nextPetId, `v${version}`).toBeGreaterThanOrEqual(2);
      expect(loaded?.pets[0].name, `v${version}`).toBe('luna');
      expect(loaded?.pets[0].coat, `v${version}`).toEqual({
        palette: 'ginger',
        pattern: 'socks',
        fur: 'ginger',
        belly: 'ginger',
        markings: 'ginger',
      });
      expect(loaded?.pets[0].position, `v${version}`).toEqual({ x: -30, y: 80 });
    }
  });
});

describe('name migration', () => {
  function v6Save() {
    return {
      version: 6,
      pets: [
        {
          id: 'kitten',
          name: 'Mümmel 2!',
          stage: 'grown',
          position: { x: 0, y: 60 },
          coat: { palette: 'cream', pattern: 'plain' },
          eggTapsDone: 2,
          eggTapTarget: 2,
          babyFeedTarget: 2,
          babyFeedsDone: 2,
          babyPromptDue: false,
          ownedOutfits: ['sunglasses'],
          equippedOutfits: ['sunglasses'],
        },
        {
          id: 'puppy',
          name: '123 !!',
          stage: 'hatchling',
          position: { x: -10, y: 75 },
          coat: { palette: 'brown', pattern: 'spots' },
          eggTapsDone: 1,
          eggTapTarget: 1,
          babyFeedTarget: 2,
          babyFeedsDone: 1,
          babyPromptDue: true,
          ownedOutfits: ['shoes'],
          equippedOutfits: [],
        },
      ],
      coins: 9,
      cookies: 4,
      ownedItems: ['sofa'],
      placedFurniture: ['rug', 'sofa'],
      completedPrompts: ['cozy-corner'],
      interactedItems: ['sofa'],
    };
  }

  it('migrates v6 Pet names to lowercase a-z and falls back to the first default name', () => {
    const storage = makeStorage();
    storage.setItem('kitten-game-save', JSON.stringify(v6Save()));

    const loaded = loadSave(storage, twoPetConfig);
    expect(loaded).not.toBeNull();
    expect(loaded?.version).toBe(9);
    expect(loaded?.pets.map((entry) => entry.name)).toEqual(['muemmel', 'rex']);
    expect(loaded?.pets.map((entry) => entry.definitionId)).toEqual(['kitten', 'puppy']);
    expect(new Set(loaded?.pets.map((entry) => entry.id)).size).toBe(2);
    expect(loaded?.nextPetId).toBeGreaterThanOrEqual(3);
    expect(loaded?.pets.map((entry) => entry.stage)).toEqual(['grown', 'hatchling']);
    expect(loaded?.pets.map((entry) => entry.position)).toEqual([
      { x: 0, y: 60 },
      { x: -10, y: 75 },
    ]);
    expect(loaded?.pets.map((entry) => entry.coat)).toEqual([
      { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
      { palette: 'brown', pattern: 'spots', fur: 'brown', belly: 'brown', markings: 'brown' },
    ]);
    expect(loaded?.pets.map((entry) => entry.ownedOutfits)).toEqual([['sunglasses'], ['shoes']]);
    expect(loaded?.pets.map((entry) => entry.equippedOutfits)).toEqual([['sunglasses'], []]);
    expect(loaded?.pets[1]).toMatchObject({
      babyFeedTarget: 2,
      babyFeedsDone: 1,
      babyPromptDue: true,
    });
    expect(loaded).toMatchObject({
      coins: 9,
      cookies: 4,
      ownedItems: ['sofa'],
      placedFurniture: ['rug', 'sofa'],
      completedPrompts: ['cozy-corner'],
      interactedItems: ['sofa'],
    });
  });

  it('leaves empty Pet names empty in the v6 -> v7 migration', () => {
    const storage = makeStorage();
    const save = v6Save();
    save.pets[0].name = '';
    save.pets[1].name = '';
    storage.setItem('kitten-game-save', JSON.stringify(save));

    const loaded = loadSave(storage, twoPetConfig);
    expect(loaded?.version).toBe(9);
    expect(loaded?.pets.map((entry) => entry.name)).toEqual(['', '']);
  });

  it('normalises a saved Pet name when restoring any save', () => {
    const state = withRandom(0, () => createEngine(twoPetConfig, null));
    const save = toSave(state);
    save.pets[0].stage = 'grown';
    save.pets[0].name = 'Mimi';
    save.pets.push({
      ...save.pets[0],
      id: 'pet-2',
      definitionId: 'puppy',
      name: '777',
      coat: { palette: 'brown', pattern: 'spots', fur: 'brown', belly: 'brown', markings: 'brown' },
      ownedOutfits: [],
      equippedOutfits: [],
    });

    const restored = createEngine(twoPetConfig, save);
    expect(restored.pets.map((entry) => entry.name)).toEqual(['mimi', 'rex']);
  });
});

describe('Pet ID identity and save version 9', () => {
  function savedPet(overrides: Record<string, unknown> = {}) {
    return {
      id: 'kitten',
      name: 'mimi',
      coat: {
        palette: 'ginger',
        pattern: 'tabby',
        fur: 'cream',
        belly: 'smoke',
        markings: 'tuxedo',
      },
      stage: 'grown',
      position: { x: 10, y: 75 },
      eggTapsDone: 2,
      eggTapTarget: 2,
      babyFeedTarget: 2,
      babyFeedsDone: 2,
      babyPromptDue: false,
      ownedOutfits: ['sunglasses'],
      equippedOutfits: ['sunglasses'],
      ...overrides,
    };
  }

  function v8Save(pets: Record<string, unknown>[]) {
    return {
      version: 8,
      pets,
      coins: 7,
      cookies: 4,
      ownedItems: ['sofa'],
      placedFurniture: ['rug', 'sofa'],
      completedPrompts: ['cozy-corner'],
      interactedItems: ['sofa'],
    };
  }

  it('writes save version 9 with Pet IDs, definitionIds, and nextPetId', () => {
    const state = createEngine(config, null);
    const save = toSave(state);
    expect(CURRENT_SAVE_VERSION).toBe(9);
    expect(save.version).toBe(9);
    expect(save.nextPetId).toBe(state.nextPetId);
    expect(save.pets[0]).toMatchObject({
      id: pet(state).id,
      definitionId: 'kitten',
    });
    expect(typeof save.pets[0].id).toBe('string');
    expect(save.pets[0].id).not.toBe('');
    expect(state.nextPetId).toBeGreaterThan(1);
  });

  it('starts a fresh save with one allocated Pet ID and advanced counter', () => {
    const state = createEngine(config, null);
    expect(state.pets).toHaveLength(1);
    expect(pet(state).definitionId).toBe('kitten');
    expect(typeof pet(state).id).toBe('string');
    expect(pet(state).id).not.toBe('');
    expect(state.nextPetId).toBe(2);
  });

  it('migrates a v8 save to v9 preserving every Pet entry and field', () => {
    const storage = makeStorage();
    const pets = [
      savedPet(),
      savedPet({
        id: 'puppy',
        name: 'rex',
        stage: 'hatchling',
        position: { x: -10, y: 82 },
        eggTapsDone: 1,
        eggTapTarget: 1,
        babyFeedsDone: 1,
        babyPromptDue: true,
        ownedOutfits: ['shoes'],
        equippedOutfits: [],
      }),
    ];
    storage.setItem('kitten-game-save', JSON.stringify(v8Save(pets)));

    const loaded = loadSave(storage, twoPetConfig)!;
    expect(loaded.version).toBe(9);
    expect(loaded.pets).toHaveLength(2);
    expect(loaded.pets.map((entry) => entry.definitionId)).toEqual(['kitten', 'puppy']);
    const ids = loaded.pets.map((entry) => entry.id);
    expect(ids.every((id) => typeof id === 'string' && id.length > 0)).toBe(true);
    expect(new Set(ids).size).toBe(2);
    expect(loaded.nextPetId).toBeGreaterThanOrEqual(3);
    expect(loaded.pets[0]).toMatchObject({
      definitionId: 'kitten',
      name: 'mimi',
      coat: pets[0].coat,
      stage: 'grown',
      position: { x: 10, y: 75 },
      eggTapsDone: 2,
      eggTapTarget: 2,
      babyFeedTarget: 2,
      babyFeedsDone: 2,
      babyPromptDue: false,
      ownedOutfits: ['sunglasses'],
      equippedOutfits: ['sunglasses'],
    });
    expect(loaded.pets[1]).toMatchObject({
      definitionId: 'puppy',
      name: 'rex',
      coat: pets[1].coat,
      stage: 'hatchling',
      position: { x: -10, y: 82 },
      eggTapsDone: 1,
      eggTapTarget: 1,
      babyFeedTarget: 2,
      babyFeedsDone: 1,
      babyPromptDue: true,
      ownedOutfits: ['shoes'],
      equippedOutfits: [],
    });
    expect({
      coins: loaded.coins,
      cookies: loaded.cookies,
      ownedItems: loaded.ownedItems,
      placedFurniture: loaded.placedFurniture,
      completedPrompts: loaded.completedPrompts,
      interactedItems: loaded.interactedItems,
    }).toEqual({
      coins: 7,
      cookies: 4,
      ownedItems: ['sofa'],
      placedFurniture: ['rug', 'sofa'],
      completedPrompts: ['cozy-corner'],
      interactedItems: ['sofa'],
    });
  });

  it('migrates a hand-edited v8 save with duplicate definitions without dropping entries', () => {
    const storage = makeStorage();
    const pets = [
      savedPet({ name: 'mimi' }),
      savedPet({ name: 'luna', position: { x: 20, y: 86 }, ownedOutfits: [], equippedOutfits: [] }),
      savedPet({ name: 'momo', stage: 'egg', position: { x: -15, y: 70 } }),
    ];
    storage.setItem('kitten-game-save', JSON.stringify(v8Save(pets)));

    const loaded = loadSave(storage, config)!;
    expect(loaded.version).toBe(9);
    expect(loaded.pets).toHaveLength(3);
    expect(loaded.pets.map((entry) => entry.name)).toEqual(['mimi', 'luna', 'momo']);
    expect(loaded.pets.map((entry) => entry.definitionId)).toEqual([
      'kitten',
      'kitten',
      'kitten',
    ]);
    expect(new Set(loaded.pets.map((entry) => entry.id)).size).toBe(3);

    const restored = createEngine(config, loaded);
    expect(restored.pets).toHaveLength(3);
    expect(restored.pets.map((entry) => entry.id)).toEqual(loaded.pets.map((entry) => entry.id));
    expect(restored.pets.map((entry) => entry.name)).toEqual(['mimi', 'luna', 'momo']);
    expect(restored.pets.map((entry) => entry.position)).toEqual([
      { x: 10, y: 75 },
      { x: 20, y: 86 },
      { x: -15, y: 70 },
    ]);
    expect(restored.pets.map((entry) => entry.stage)).toEqual(['grown', 'grown', 'egg']);
  });

  it('preserves duplicate definitions, Pet IDs, and independent state through a v9 round-trip', () => {
    const state = createEngine(config, null);
    const base = toSave(state);
    const save = {
      ...base,
      nextPetId: 8,
      pets: [
        {
          ...base.pets[0],
          id: 'pet-2',
          definitionId: 'kitten',
          name: 'mimi',
          stage: 'grown' as const,
          position: { x: 10, y: 75 },
        },
        {
          ...base.pets[0],
          id: 'pet-7',
          definitionId: 'kitten',
          name: 'luna',
          stage: 'egg' as const,
          position: { x: -25, y: 70 },
          eggTapsDone: 1,
          eggTapTarget: 4,
          ownedOutfits: [],
          equippedOutfits: [],
        },
      ],
    };

    const restored = createEngine(config, save);
    expect(restored.pets).toHaveLength(2);
    expect(restored.pets.map((entry) => entry.id)).toEqual(['pet-2', 'pet-7']);
    expect(restored.pets.map((entry) => entry.definitionId)).toEqual(['kitten', 'kitten']);
    expect(restored.pets.map((entry) => entry.name)).toEqual(['mimi', 'luna']);
    expect(restored.pets.map((entry) => entry.stage)).toEqual(['grown', 'egg']);
    expect(restored.pets.map((entry) => entry.position)).toEqual([
      { x: 10, y: 75 },
      { x: -25, y: 70 },
    ]);
    expect(restored.nextPetId).toBe(8);

    const resaved = toSave(restored);
    expect(resaved.version).toBe(9);
    expect(resaved.pets.map((entry) => entry.id)).toEqual(['pet-2', 'pet-7']);
    expect(resaved.pets.map((entry) => entry.definitionId)).toEqual(['kitten', 'kitten']);
    expect(resaved.nextPetId).toBe(8);
  });

  it('repairs missing, empty, malformed, and duplicate Pet IDs and raises the counter', () => {
    const state = createEngine(config, null);
    const base = toSave(state);
    const save = {
      ...base,
      nextPetId: 2,
      pets: [
        { ...base.pets[0], id: 'pet-9', definitionId: 'kitten', name: 'mimi' },
        { ...base.pets[0], id: 'pet-9', definitionId: 'kitten', name: 'luna' },
        { ...base.pets[0], id: '', definitionId: 'kitten', name: 'momo' },
        { ...base.pets[0], id: 42 as unknown as string, definitionId: 'kitten', name: 'mika' },
        { ...base.pets[0], id: undefined as unknown as string, definitionId: 'kitten', name: 'milo' },
      ],
    };

    const restored = createEngine(config, save);
    expect(restored.pets).toHaveLength(5);
    expect(restored.pets[0].id).toBe('pet-9');
    const ids = restored.pets.map((entry) => entry.id);
    expect(ids.every((id) => typeof id === 'string' && id.length > 0)).toBe(true);
    expect(new Set(ids).size).toBe(5);
    expect(restored.pets.map((entry) => entry.name)).toEqual([
      'mimi',
      'luna',
      'momo',
      'mika',
      'milo',
    ]);
    expect(restored.nextPetId).toBeGreaterThan(9);
  });

  it('falls back to the first configured definition for missing or unknown definitionIds per entry', () => {
    const state = createEngine(twoPetConfig, null);
    const base = toSave(state);
    const { definitionId: _missing, ...withoutDefinition } = base.pets[0];
    const save = {
      ...base,
      nextPetId: 4,
      pets: [
        { ...base.pets[0], id: 'pet-1', definitionId: 'dragon', name: 'mimi' },
        { ...withoutDefinition, id: 'pet-2', name: 'luna' },
        { ...base.pets[0], id: 'pet-3', definitionId: 'puppy', name: 'rex' },
      ],
    };

    const restored = createEngine(twoPetConfig, save as unknown as SaveState);
    expect(restored.pets).toHaveLength(3);
    expect(restored.pets.map((entry) => entry.definitionId)).toEqual([
      'kitten',
      'kitten',
      'puppy',
    ]);
    expect(restored.pets.map((entry) => entry.id)).toEqual(['pet-1', 'pet-2', 'pet-3']);
  });

  it('never reuses a Pet ID after debug delete and raises the counter above restored ids', () => {
    const state = withRandom(0, () => createEngine(twoPetConfig, null));
    pet(state).stage = 'grown';
    state.coins = 10;
    expect(buyPetEgg(state, twoPetConfig, 'puppy')).toBe(true);
    const firstId = pet(state).id;
    const secondId = state.pets[1].id;
    expect(secondId).not.toBe(firstId);

    expect(deletePet(state)).toBe(true);
    state.coins = 10;
    expect(buyPetEgg(state, twoPetConfig, 'puppy')).toBe(true);
    const thirdId = state.pets[1].id;
    expect(thirdId).not.toBe(secondId);
    expect(thirdId).not.toBe(firstId);
    expect(state.nextPetId).toBeGreaterThan(3);
  });

  it('resets to a fresh starter with a clean identity counter', () => {
    const state = withRandom(0, () => createEngine(twoPetConfig, null));
    pet(state).stage = 'grown';
    state.coins = 10;
    buyPetEgg(state, twoPetConfig, 'puppy');
    deletePet(state);
    buyPetEgg(state, twoPetConfig, 'puppy');

    withRandom(0, () => resetGame(state, twoPetConfig));
    const fresh = withRandom(0, () => createEngine(twoPetConfig, null));
    expect(state.pets).toHaveLength(1);
    expect(state.pets[0].id).toBe(fresh.pets[0].id);
    expect(state.nextPetId).toBe(fresh.nextPetId);
  });

  it('keeps per-Pet state and actions isolated between same-definition Pets by Pet ID', () => {
    const state = createEngine(config, null);
    const base = toSave(state);
    const save = {
      ...base,
      nextPetId: 5,
      coins: 6,
      pets: [
        {
          ...base.pets[0],
          id: 'pet-1',
          definitionId: 'kitten',
          name: 'mimi',
          stage: 'grown' as const,
          coat: { palette: 'ginger', pattern: 'tabby', fur: 'ginger', belly: 'ginger', markings: 'ginger' },
          position: { x: -10, y: 80 },
          ownedOutfits: ['sunglasses'],
          equippedOutfits: ['sunglasses'],
        },
        {
          ...base.pets[0],
          id: 'pet-2',
          definitionId: 'kitten',
          name: 'luna',
          stage: 'grown' as const,
          coat: { palette: 'smoke', pattern: 'calico', fur: 'smoke', belly: 'smoke', markings: 'smoke' },
          position: { x: 30, y: 85 },
          ownedOutfits: [],
          equippedOutfits: [],
        },
      ],
    };
    const restored = createEngine(config, save);
    const first = petById(restored, 'pet-1')!;
    const second = petById(restored, 'pet-2')!;
    expect(first).toBeDefined();
    expect(second).toBeDefined();
    expect(first).not.toBe(second);
    expect(petDefinition(config, first).id).toBe('kitten');
    expect(petDefinition(config, second).id).toBe('kitten');

    expect(setCoatSection(restored, config, 'pet-1', 'belly', 'cream')).toBe(true);
    expect(setCoatSection(restored, config, 'pet-2', 'belly', 'tuxedo')).toBe(true);
    expect(first.coat.belly).toBe('cream');
    expect(second.coat.belly).toBe('tuxedo');
    expect(first.coat.palette).toBe('ginger');
    expect(second.coat.palette).toBe('smoke');
    // Species/definition ids are not valid individual Pet targets.
    expect(setCoatSection(restored, config, 'kitten', 'fur', 'cream')).toBe(false);

    setPetName(first, 'Nori');
    expect(first.name).toBe('nori');
    expect(second.name).toBe('luna');

    expect(feedSnack(restored, first, config, 10)).toBe(true);
    expect(first.eating).toBe(true);
    expect(second.eating).toBe(false);
    expect(restored.cookies).toBe(config.cookies.startingCookies - 1);

    movePetToward(first, { x: 0, y: 80 }, 0.2, 10);
    expect(first.position.x).toBeCloseTo(-8, 5);
    expect(second.position).toEqual({ x: 30, y: 85 });
  });

  it('repairs duplicate Pet IDs while keeping acquisition order', () => {
    const state = createEngine(config, null);
    const base = toSave(state);
    const save = {
      ...base,
      nextPetId: 1,
      pets: [
        { ...base.pets[0], id: 'pet-4', definitionId: 'kitten', name: 'mimi' },
        { ...base.pets[0], id: 'pet-4', definitionId: 'kitten', name: 'luna' },
      ],
    };
    const restored = createEngine(config, save);
    expect(restored.pets.map((entry) => entry.name)).toEqual(['mimi', 'luna']);
    expect(restored.pets[0].id).toBe('pet-4');
    expect(restored.pets[1].id).not.toBe('pet-4');
    expect(restored.nextPetId).toBeGreaterThan(4);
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
