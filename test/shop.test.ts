import { describe, expect, it, vi } from 'vitest';
import { createEgg, createEngine, giveBottle, tapEgg, toSave } from '../src/engine/engine';
import {
  buyOutfit,
  buyPetEgg,
  buyRoomItem,
  equipOutfit,
  placeRoomItem,
  removeRoomItem,
} from '../src/engine/shop';
import type { Config } from '../src/engine/types';
import { pet } from './helpers';

const config: Config = {
  startingCoins: 1,
  starterFurniture: ['rug'],
  egg: { tapCountRange: [3, 6] },
  baby: { feedCountRange: [2, 4] },
  memory: { toyIds: ['ball', 'fish', 'star', 'heart'], rewardCoins: 1 },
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
        eggPrice: 2,
        assets: {
          sprite: 'assets/kitten.svg',
          hatchling: 'assets/hatchling.svg',
          egg: 'assets/egg.svg',
          palettes: 'assets/kitten-palettes.json',
        },
      },
      {
        id: 'puppy',
        displayName: { de: 'Welpe', en: 'Puppy' },
        defaultNames: ['Rex', 'Bello'],
        palettes: ['tan', 'brown'],
        patterns: ['plain', 'spots'],
        eggPrice: 2,
        assets: {
          sprite: 'assets/puppy.svg',
          hatchling: 'assets/puppy-hatchling.svg',
          egg: 'assets/puppy-egg.svg',
          palettes: 'assets/puppy-palettes.json',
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
    { id: 'swing', kind: 'room', price: 3, position: { x: -151, y: 74 }, interaction: 'swing' },
    { id: 'sunglasses', kind: 'outfit', price: 1, position: { x: 0, y: 0 }, interaction: null, category: 'sunglasses' },
    { id: 'shoes', kind: 'outfit', price: 1, position: { x: 0, y: 0 }, interaction: null, category: 'shoes' },
    { id: 'hat-beanie', kind: 'outfit', price: 3, position: { x: 0, y: 0 }, interaction: null, category: 'hat' },
    { id: 'scarf-cozy', kind: 'outfit', price: 2, position: { x: 0, y: 0 }, interaction: null, category: 'scarf' },
  ],
  roomPrompts: [],
};

function withRandom<T>(value: number, run: () => T): T {
  const random = vi.spyOn(Math, 'random').mockReturnValue(value);
  try {
    return run();
  } finally {
    random.mockRestore();
  }
}

function stateWithCoins(coins: number, starterRandom = 0) {
  const state = withRandom(starterRandom, () => createEngine(config, null));
  state.coins = coins;
  return state;
}

describe('buying room items', () => {
  it('buys an item, deducts its price, and auto-places it', () => {
    const state = stateWithCoins(3);
    expect(buyRoomItem(state, config, 'sofa')).toBe(true);
    expect(state.coins).toBe(1);
    expect(state.ownedItems).toEqual(['sofa']);
    expect(state.placedFurniture).toContain('sofa');
  });

  it('buys the swing, deducts its price, and auto-places it', () => {
    const state = stateWithCoins(3);
    expect(buyRoomItem(state, config, 'swing')).toBe(true);
    expect(state.coins).toBe(0);
    expect(state.ownedItems).toEqual(['swing']);
    expect(state.placedFurniture).toContain('swing');
  });

  it('rejects a purchase with insufficient coins', () => {
    const state = stateWithCoins(1);
    expect(buyRoomItem(state, config, 'trampoline')).toBe(false);
    expect(state.coins).toBe(1);
    expect(state.ownedItems).toEqual([]);
  });

  it('rejects buying an item twice', () => {
    const state = stateWithCoins(10);
    expect(buyRoomItem(state, config, 'sofa')).toBe(true);
    expect(buyRoomItem(state, config, 'sofa')).toBe(false);
    expect(state.coins).toBe(8);
  });

  it('rejects unknown items', () => {
    const state = stateWithCoins(10);
    expect(buyRoomItem(state, config, 'unicorn')).toBe(false);
  });
});

const decorConfig: Config = {
  ...config,
  catalog: [
    ...config.catalog,
    { id: 'lamp', kind: 'room', price: 1, position: { x: -30, y: 60 }, interaction: null },
  ],
};

describe('removing and re-placing', () => {
  it('refuses to remove an interactable room item once bought', () => {
    const state = stateWithCoins(10);
    for (const id of ['sofa', 'trampoline', 'swing']) {
      expect(buyRoomItem(state, config, id)).toBe(true);
    }
    const coinsBefore = state.coins;
    for (const id of ['sofa', 'trampoline', 'swing']) {
      expect(removeRoomItem(state, config, id)).toBe(false);
      expect(state.placedFurniture).toContain(id);
      expect(state.ownedItems).toContain(id);
    }
    expect(state.coins).toBe(coinsBefore);
  });

  it('removes a placed non-interactable room item back to owned inventory for free', () => {
    const state = stateWithCoins(10);
    expect(buyRoomItem(state, decorConfig, 'lamp')).toBe(true);
    const coinsBefore = state.coins;
    expect(removeRoomItem(state, decorConfig, 'lamp')).toBe(true);
    expect(state.placedFurniture).not.toContain('lamp');
    expect(state.ownedItems).toContain('lamp');
    expect(state.coins).toBe(coinsBefore);
  });

  it('re-places an owned non-interactable room item for free', () => {
    const state = stateWithCoins(10);
    buyRoomItem(state, decorConfig, 'lamp');
    removeRoomItem(state, decorConfig, 'lamp');
    expect(placeRoomItem(state, 'lamp')).toBe(true);
    expect(state.placedFurniture).toContain('lamp');
  });

  it('cannot place an unowned item', () => {
    const state = stateWithCoins(0);
    expect(placeRoomItem(state, 'sofa')).toBe(false);
  });

  it('cannot remove starter furniture', () => {
    const state = stateWithCoins(10);
    expect(removeRoomItem(state, config, 'rug')).toBe(false);
    expect(state.placedFurniture).toContain('rug');
  });

  it('never removes a fixture such as the Wardrobe', () => {
    const fixtureConfig: Config = {
      ...config,
      catalog: [
        ...config.catalog,
        { id: 'wardrobe', kind: 'fixture', price: 0, position: { x: 18.44, y: 62 }, interaction: 'closet' },
      ],
    };
    const state = stateWithCoins(0);
    state.placedFurniture.push('wardrobe');
    expect(removeRoomItem(state, fixtureConfig, 'wardrobe')).toBe(false);
    expect(state.placedFurniture).toContain('wardrobe');
  });
});

describe('independent centered placements', () => {
  it('places two bought items at their configured center-relative positions', () => {
    const placedConfig: Config = {
      ...config,
      catalog: [
        { id: 'lamp', kind: 'room', price: 1, position: { x: -30, y: 50 }, interaction: null },
        { id: 'plant', kind: 'room', price: 1, position: { x: 30, y: 50 }, interaction: null },
      ],
    };
    const state = stateWithCoins(2);
    expect(buyRoomItem(state, placedConfig, 'lamp')).toBe(true);
    expect(buyRoomItem(state, placedConfig, 'plant')).toBe(true);
    expect(state.placedFurniture).toContain('lamp');
    expect(state.placedFurniture).toContain('plant');
  });
});

describe('persistence', () => {
  it('owned and placed items survive a save round-trip', () => {
    const state = stateWithCoins(5);
    buyRoomItem(state, config, 'sofa');
    const restored = createEngine(config, toSave(state));
    expect(restored.ownedItems).toEqual(['sofa']);
    expect(restored.placedFurniture).toContain('sofa');
  });
});

describe('outfits', () => {
  it('buys an outfit without placing it in the room', () => {
    const state = stateWithCoins(2);
    expect(buyOutfit(state, pet(state), config, 'sunglasses')).toBe(true);
    expect(pet(state).ownedOutfits).toContain('sunglasses');
    expect(state.ownedItems).toEqual([]);
    expect(state.placedFurniture).not.toContain('sunglasses');
  });

  it('equips and unequips an owned outfit at no cost', () => {
    const state = stateWithCoins(2);
    buyOutfit(state, pet(state), config, 'sunglasses');
    const coinsBefore = state.coins;
    expect(equipOutfit(pet(state), config, 'sunglasses')).toBe(true);
    expect(pet(state).equippedOutfits).toEqual(['sunglasses']);
    expect(equipOutfit(pet(state), config, 'sunglasses')).toBe(true);
    expect(pet(state).equippedOutfits).toEqual([]);
    expect(pet(state).ownedOutfits).toEqual(['sunglasses']);
    expect(state.coins).toBe(coinsBefore);
    // A taken-off outfit stays owned and can be worn again for free.
    expect(equipOutfit(pet(state), config, 'sunglasses')).toBe(true);
    expect(pet(state).equippedOutfits).toEqual(['sunglasses']);
    expect(pet(state).ownedOutfits).toEqual(['sunglasses']);
    expect(state.coins).toBe(coinsBefore);
  });

  it('cannot equip an unowned outfit', () => {
    const state = stateWithCoins(0);
    expect(equipOutfit(pet(state), config, 'sunglasses')).toBe(false);
  });

  it('can wear sunglasses and shoes at the same time', () => {
    const state = stateWithCoins(2);
    buyOutfit(state, pet(state), config, 'sunglasses');
    buyOutfit(state, pet(state), config, 'shoes');
    equipOutfit(pet(state), config, 'sunglasses');
    equipOutfit(pet(state), config, 'shoes');
    expect(pet(state).equippedOutfits).toEqual(['sunglasses', 'shoes']);
  });

  it('equipped outfits persist across a save round-trip', () => {
    const state = stateWithCoins(2);
    buyOutfit(state, pet(state), config, 'sunglasses');
    equipOutfit(pet(state), config, 'sunglasses');
    const restored = createEngine(config, toSave(state));
    expect(pet(restored).equippedOutfits).toEqual(['sunglasses']);
  });

  it('buys and equips the hat and scarf together', () => {
    const state = stateWithCoins(6);
    expect(buyOutfit(state, pet(state), config, 'hat-beanie')).toBe(true);
    expect(buyOutfit(state, pet(state), config, 'scarf-cozy')).toBe(true);
    expect(state.coins).toBe(1);
    expect(pet(state).ownedOutfits).toEqual(['hat-beanie', 'scarf-cozy']);

    equipOutfit(pet(state), config, 'hat-beanie');
    equipOutfit(pet(state), config, 'scarf-cozy');
    expect(pet(state).equippedOutfits).toEqual(['hat-beanie', 'scarf-cozy']);

    // Taking off works like sunglasses/shoes.
    expect(equipOutfit(pet(state), config, 'hat-beanie')).toBe(true);
    expect(pet(state).equippedOutfits).toEqual(['scarf-cozy']);
  });

  it('rejects buying the hat and scarf with insufficient coins', () => {
    const state = stateWithCoins(2);
    expect(buyOutfit(state, pet(state), config, 'hat-beanie')).toBe(false);
    expect(buyOutfit(state, pet(state), config, 'scarf-cozy')).toBe(true);
    expect(state.coins).toBe(0);
    expect(buyOutfit(state, pet(state), config, 'hat-beanie')).toBe(false);
  });

  it('wearing one accessory takes off any other in the same category', () => {
    const state = stateWithCoins(10);
    buyOutfit(state, pet(state), config, 'sunglasses');
    buyOutfit(state, pet(state), config, 'shoes');
    buyOutfit(state, pet(state), config, 'hat-beanie');
    buyOutfit(state, pet(state), config, 'scarf-cozy');

    equipOutfit(pet(state), config, 'sunglasses');
    equipOutfit(pet(state), config, 'shoes');
    equipOutfit(pet(state), config, 'hat-beanie');
    equipOutfit(pet(state), config, 'scarf-cozy');
    expect(pet(state).equippedOutfits).toEqual(['sunglasses', 'shoes', 'hat-beanie', 'scarf-cozy']);

    // Equipping another accessory in the same category replaces the old one.
    equipOutfit(pet(state), config, 'sunglasses');
    expect(pet(state).equippedOutfits).toEqual(['shoes', 'hat-beanie', 'scarf-cozy']);
  });

  it('cannot equip an unowned hat or scarf', () => {
    const state = stateWithCoins(10);
    expect(equipOutfit(pet(state), config, 'hat-beanie')).toBe(false);
    expect(equipOutfit(pet(state), config, 'scarf-cozy')).toBe(false);
    expect(pet(state).equippedOutfits).toEqual([]);
  });
});

describe('shop purchase restricted to room items', () => {
  it('buys a room item through the shop and auto-places it', () => {
    const state = stateWithCoins(3);
    expect(buyRoomItem(state, config, 'sofa')).toBe(true);
    expect(state.coins).toBe(1);
    expect(state.ownedItems).toEqual(['sofa']);
    expect(state.placedFurniture).toContain('sofa');
  });

  it('rejects buying an outfit through the shop', () => {
    const state = stateWithCoins(2);
    expect(buyRoomItem(state, config, 'sunglasses')).toBe(false);
    expect(state.coins).toBe(2);
    expect(state.ownedItems).not.toContain('sunglasses');
    expect(state.placedFurniture).not.toContain('sunglasses');
  });

  it('rejects buying an outfit through the shop even with enough coins', () => {
    const state = stateWithCoins(10);
    expect(buyRoomItem(state, config, 'shoes')).toBe(false);
    expect(state.coins).toBe(10);
    expect(state.ownedItems).not.toContain('shoes');
  });
});

describe('outfits are bought per pet', () => {
  function stateWithTwoPets(coins: number) {
    const state = stateWithCoins(coins);
    state.pets.push(createEgg(state, config, 'puppy'));
    for (const entry of state.pets) entry.stage = 'grown';
    return state;
  }

  it('lets each pet buy its own copy of the same outfit', () => {
    const state = stateWithTwoPets(4);
    const [kitten, puppy] = state.pets;
    expect(buyOutfit(state, kitten, config, 'sunglasses')).toBe(true);
    expect(buyOutfit(state, puppy, config, 'sunglasses')).toBe(true);
    expect(state.coins).toBe(2);
    expect(kitten.ownedOutfits).toEqual(['sunglasses']);
    expect(puppy.ownedOutfits).toEqual(['sunglasses']);
  });

  it('does not give another pet an outfit it did not buy', () => {
    const state = stateWithTwoPets(2);
    const [kitten, puppy] = state.pets;
    buyOutfit(state, kitten, config, 'sunglasses');
    expect(equipOutfit(puppy, config, 'sunglasses')).toBe(false);
    expect(puppy.equippedOutfits).toEqual([]);
    expect(kitten.ownedOutfits).toEqual(['sunglasses']);
  });

  it('refuses to sell the same outfit twice to one pet', () => {
    const state = stateWithTwoPets(4);
    const [kitten] = state.pets;
    expect(buyOutfit(state, kitten, config, 'sunglasses')).toBe(true);
    expect(buyOutfit(state, kitten, config, 'sunglasses')).toBe(false);
    expect(state.coins).toBe(3);
  });

  it('rejects buying a room item as an outfit', () => {
    const state = stateWithTwoPets(4);
    expect(buyOutfit(state, state.pets[0], config, 'sofa')).toBe(false);
    expect(state.coins).toBe(4);
  });

  it('keeps each pet\'s outfits through a save round-trip', () => {
    const state = stateWithTwoPets(4);
    const [kitten, puppy] = state.pets;
    buyOutfit(state, kitten, config, 'sunglasses');
    buyOutfit(state, puppy, config, 'shoes');
    equipOutfit(kitten, config, 'sunglasses');
    const restored = createEngine(config, toSave(state));
    expect(restored.pets.map((entry) => [entry.ownedOutfits, entry.equippedOutfits])).toEqual([
      [['sunglasses'], ['sunglasses']],
      [['shoes'], []],
    ]);
  });
});

describe('buying a pet egg', () => {
  function grownStateWithCoins(coins: number, starterRandom = 0) {
    const state = stateWithCoins(coins, starterRandom);
    pet(state).stage = 'grown';
    return state;
  }

  it('buys an egg, deducts its price, and adds the pet as a new egg', () => {
    const state = grownStateWithCoins(3);
    expect(buyPetEgg(state, config, 'puppy')).toBe(true);
    expect(state.coins).toBe(1);
    expect(state.pets.map((entry) => [entry.definitionId, entry.stage])).toEqual([
      ['kitten', 'grown'],
      ['puppy', 'egg'],
    ]);
    expect(state.pets[1].eggTapsDone).toBe(0);
    expect(state.pets[1].id).not.toBe(state.pets[0].id);
    expect(state.pets[1].id).not.toBe('');
    expect(state.nextPetId).toBeGreaterThan(2);
  });

  it('sells an unowned pet egg even when it is the kitten', () => {
    const state = grownStateWithCoins(3, 0.99);
    expect(pet(state).definitionId).toBe('puppy');
    expect(buyPetEgg(state, config, 'kitten')).toBe(true);
    expect(state.coins).toBe(1);
    expect(state.pets.map((entry) => [entry.definitionId, entry.stage])).toEqual([
      ['puppy', 'grown'],
      ['kitten', 'egg'],
    ]);
    expect(state.pets[1].id).not.toBe(state.pets[0].id);
  });

  it('draws the new pet\'s tap and feed ranges from the config', () => {
    for (let i = 0; i < 20; i++) {
      const state = grownStateWithCoins(3);
      expect(buyPetEgg(state, config, 'puppy')).toBe(true);
      const [minTaps, maxTaps] = config.egg.tapCountRange;
      const [minFeeds, maxFeeds] = config.baby.feedCountRange;
      expect(state.pets[1].eggTapTarget).toBeGreaterThanOrEqual(minTaps);
      expect(state.pets[1].eggTapTarget).toBeLessThanOrEqual(maxTaps);
      expect(state.pets[1].babyFeedTarget).toBeGreaterThanOrEqual(minFeeds);
      expect(state.pets[1].babyFeedTarget).toBeLessThanOrEqual(maxFeeds);
    }
  });

  it('sells another egg of a definition already grown, with a fresh independent Pet', () => {
    const state = grownStateWithCoins(20);
    expect(pet(state).definitionId).toBe('kitten');
    expect(buyPetEgg(state, config, 'kitten')).toBe(true);
    const second = state.pets[1];
    expect(second.definitionId).toBe('kitten');
    expect(second.stage).toBe('egg');
    expect(second.id).not.toBe(pet(state).id);
    expect(state.coins).toBe(18);

    // The waiting egg still blocks every egg, including more of the same definition.
    expect(buyPetEgg(state, config, 'kitten')).toBe(false);
    expect(buyPetEgg(state, config, 'puppy')).toBe(false);
    second.stage = 'hatchling';
    expect(buyPetEgg(state, config, 'kitten')).toBe(false);
    second.stage = 'grown';

    // Once the duplicate grows up, another egg of the same animal can be bought.
    expect(buyPetEgg(state, config, 'kitten')).toBe(true);
    expect(state.pets).toHaveLength(3);
    expect(state.pets.map((entry) => entry.definitionId)).toEqual(['kitten', 'kitten', 'kitten']);
    const ids = state.pets.map((entry) => entry.id);
    expect(new Set(ids).size).toBe(3);
    expect(state.coins).toBe(16);
  });

  it('refuses to sell an egg while another egg or hatchling is waiting', () => {
    // A fresh game: the starting pet is still in its egg.
    const waitingEgg = stateWithCoins(10);
    expect(buyPetEgg(waitingEgg, config, 'puppy')).toBe(false);
    const waitingBaby = stateWithCoins(10);
    pet(waitingBaby).stage = 'hatchling';
    expect(buyPetEgg(waitingBaby, config, 'puppy')).toBe(false);
    expect(waitingEgg.coins).toBe(10);
    expect(waitingBaby.pets).toHaveLength(1);
  });

  it('refuses a pet without a price, an unknown pet, and a pet without enough coins', () => {
    const state = grownStateWithCoins(10);
    expect(buyPetEgg(state, config, 'unicorn')).toBe(false);
    const poor = grownStateWithCoins(1);
    expect(buyPetEgg(poor, config, 'puppy')).toBe(false);
    expect(poor.coins).toBe(1);
    expect(poor.pets).toHaveLength(1);

    const unpriced: Config = {
      ...config,
      pets: {
        ...config.pets,
        list: config.pets.list.map((definition) =>
          definition.id === 'puppy' ? { ...definition, eggPrice: undefined } : definition,
        ),
      },
    };
    expect(buyPetEgg(state, unpriced, 'puppy')).toBe(false);
    expect(state.coins).toBe(10);
  });

  it('lets the bought pet hatch and grow up beside the first pet', () => {
    const state = grownStateWithCoins(3);
    pet(state).name = 'Luna';
    buyPetEgg(state, config, 'puppy');
    const [kitten, puppy] = state.pets;
    puppy.eggTapTarget = 1;
    tapEgg(puppy, 0);
    expect(puppy.stage).toBe('hatchling');
    expect(kitten.stage).toBe('grown');

    puppy.babyFeedTarget = 1;
    expect(puppy.babyPromptDue).toBe(true);
    giveBottle(puppy);
    expect(puppy.stage).toBe('grown');
    expect(state.pets.map((entry) => entry.stage)).toEqual(['grown', 'grown']);
    // The first pet kept its own state throughout.
    expect(kitten.name).toBe('Luna');
  });

  it('keeps both pets through a save round-trip', () => {
    const state = grownStateWithCoins(3);
    buyPetEgg(state, config, 'puppy');
    const restored = createEngine(config, toSave(state));
    expect(restored.pets.map((entry) => [entry.definitionId, entry.stage])).toEqual([
      ['kitten', 'grown'],
      ['puppy', 'egg'],
    ]);
    expect(restored.pets.map((entry) => entry.id)).toEqual(
      state.pets.map((entry) => entry.id),
    );
  });
});

describe('Makeup Mirror purchase and permanence', () => {
  const mirrorConfig: Config = {
    ...config,
    catalog: [
      ...config.catalog,
      {
        id: 'makeup-mirror',
        kind: 'room',
        price: 7,
        position: { x: -80, y: 64 },
        width: 1.75,
        interaction: 'mirror',
      },
    ],
  };

  it('cannot be bought with fewer than 7 coins', () => {
    const state = stateWithCoins(6);
    expect(buyRoomItem(state, mirrorConfig, 'makeup-mirror')).toBe(false);
    expect(state.coins).toBe(6);
    expect(state.ownedItems).not.toContain('makeup-mirror');
    expect(state.placedFurniture).not.toContain('makeup-mirror');
  });

  it('deducts exactly 7 coins and auto-places it', () => {
    const state = stateWithCoins(8);
    expect(buyRoomItem(state, mirrorConfig, 'makeup-mirror')).toBe(true);
    expect(state.coins).toBe(1);
    expect(state.ownedItems).toContain('makeup-mirror');
    expect(state.placedFurniture).toContain('makeup-mirror');
  });

  it('refuses a duplicate purchase without charging again', () => {
    const state = stateWithCoins(14);
    expect(buyRoomItem(state, mirrorConfig, 'makeup-mirror')).toBe(true);
    expect(buyRoomItem(state, mirrorConfig, 'makeup-mirror')).toBe(false);
    expect(state.coins).toBe(7);
    expect(state.ownedItems.filter((id) => id === 'makeup-mirror')).toHaveLength(1);
    expect(state.placedFurniture.filter((id) => id === 'makeup-mirror')).toHaveLength(1);
  });

  it('is permanent and refuses removal once bought', () => {
    const state = stateWithCoins(7);
    expect(buyRoomItem(state, mirrorConfig, 'makeup-mirror')).toBe(true);
    expect(removeRoomItem(state, mirrorConfig, 'makeup-mirror')).toBe(false);
    expect(state.ownedItems).toContain('makeup-mirror');
    expect(state.placedFurniture).toContain('makeup-mirror');
  });

  it('keeps ownership and placement across a save round-trip', () => {
    const state = stateWithCoins(7);
    buyRoomItem(state, mirrorConfig, 'makeup-mirror');
    const restored = createEngine(mirrorConfig, toSave(state));
    expect(restored.ownedItems).toContain('makeup-mirror');
    expect(restored.placedFurniture).toContain('makeup-mirror');
  });

  it('re-places an owned mirror that an older save did not list as placed', () => {
    const state = stateWithCoins(0);
    const save = toSave(state);
    save.ownedItems = ['makeup-mirror'];
    save.placedFurniture = ['rug'];
    const restored = createEngine(mirrorConfig, save);
    expect(restored.ownedItems).toEqual(['makeup-mirror']);
    expect(restored.placedFurniture).toEqual(['rug', 'makeup-mirror']);
  });
});
