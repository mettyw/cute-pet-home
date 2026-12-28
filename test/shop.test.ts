import { describe, expect, it } from 'vitest';
import { createEngine, toSave } from '../src/engine/engine';
import { buyItem, buyRoomItem, equipOutfit, placeRoomItem, removeRoomItem } from '../src/engine/shop';
import type { Config } from '../src/engine/types';

const config: Config = {
  startingCoins: 1,
  starterFurniture: ['rug'],
  egg: { tapCountRange: [6, 12] },
  baby: { durationRangeSeconds: [90, 120], feedCountRange: [2, 5] },
  memory: { toyIds: ['ball', 'fish', 'star', 'heart'] },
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
    { id: 'swing', kind: 'room', price: 3, position: { x: 60, y: 74 }, interaction: 'swing' },
    { id: 'sunglasses', kind: 'outfit', price: 1, position: { x: 0, y: 0 }, interaction: null, category: 'sunglasses' },
    { id: 'shoes', kind: 'outfit', price: 1, position: { x: 0, y: 0 }, interaction: null, category: 'shoes' },
    { id: 'hat-beanie', kind: 'outfit', price: 3, position: { x: 0, y: 0 }, interaction: null, category: 'hat' },
    { id: 'scarf-cozy', kind: 'outfit', price: 2, position: { x: 0, y: 0 }, interaction: null, category: 'scarf' },
  ],
  roomPrompts: [],
};

function stateWithCoins(coins: number) {
  const state = createEngine(config, null);
  state.coins = coins;
  return state;
}

describe('buying room items', () => {
  it('buys an item, deducts its price, and auto-places it', () => {
    const state = stateWithCoins(3);
    expect(buyItem(state, config, 'sofa')).toBe(true);
    expect(state.coins).toBe(1);
    expect(state.ownedItems).toEqual(['sofa']);
    expect(state.placedFurniture).toContain('sofa');
  });

  it('buys the swing, deducts its price, and auto-places it', () => {
    const state = stateWithCoins(3);
    expect(buyItem(state, config, 'swing')).toBe(true);
    expect(state.coins).toBe(0);
    expect(state.ownedItems).toEqual(['swing']);
    expect(state.placedFurniture).toContain('swing');
  });

  it('rejects a purchase with insufficient coins', () => {
    const state = stateWithCoins(1);
    expect(buyItem(state, config, 'trampoline')).toBe(false);
    expect(state.coins).toBe(1);
    expect(state.ownedItems).toEqual([]);
  });

  it('rejects buying an item twice', () => {
    const state = stateWithCoins(10);
    expect(buyItem(state, config, 'sofa')).toBe(true);
    expect(buyItem(state, config, 'sofa')).toBe(false);
    expect(state.coins).toBe(8);
  });

  it('rejects unknown items', () => {
    const state = stateWithCoins(10);
    expect(buyItem(state, config, 'unicorn')).toBe(false);
  });
});

describe('removing and re-placing', () => {
  it('removes a placed item back to owned inventory for free', () => {
    const state = stateWithCoins(10);
    buyItem(state, config, 'sofa');
    const coinsBefore = state.coins;
    expect(removeRoomItem(state, 'sofa')).toBe(true);
    expect(state.placedFurniture).not.toContain('sofa');
    expect(state.ownedItems).toContain('sofa');
    expect(state.coins).toBe(coinsBefore);
  });

  it('re-places an owned item for free', () => {
    const state = stateWithCoins(10);
    buyItem(state, config, 'sofa');
    removeRoomItem(state, 'sofa');
    expect(placeRoomItem(state, 'sofa')).toBe(true);
    expect(state.placedFurniture).toContain('sofa');
  });

  it('cannot place an unowned item', () => {
    const state = stateWithCoins(0);
    expect(placeRoomItem(state, 'sofa')).toBe(false);
  });

  it('cannot remove starter furniture', () => {
    const state = stateWithCoins(10);
    expect(removeRoomItem(state, 'rug')).toBe(true);
    expect(state.placedFurniture).not.toContain('rug');
  });
});

describe('overlapping positions', () => {
  it('allows two items at the same configured position', () => {
    const overlappingConfig: Config = {
      ...config,
      catalog: [
        { id: 'lamp', kind: 'room', price: 1, position: { x: 50, y: 50 }, interaction: null },
        { id: 'plant', kind: 'room', price: 1, position: { x: 50, y: 50 }, interaction: null },
      ],
    };
    const state = stateWithCoins(2);
    expect(buyItem(state, overlappingConfig, 'lamp')).toBe(true);
    expect(buyItem(state, overlappingConfig, 'plant')).toBe(true);
    expect(state.placedFurniture).toContain('lamp');
    expect(state.placedFurniture).toContain('plant');
  });
});

describe('persistence', () => {
  it('owned and placed items survive a save round-trip', () => {
    const state = stateWithCoins(5);
    buyItem(state, config, 'sofa');
    removeRoomItem(state, 'sofa');
    const restored = createEngine(config, toSave(state));
    expect(restored.ownedItems).toEqual(['sofa']);
    expect(restored.placedFurniture).not.toContain('sofa');
  });
});

describe('outfits', () => {
  it('buys an outfit without placing it in the room', () => {
    const state = stateWithCoins(2);
    expect(buyItem(state, config, 'sunglasses')).toBe(true);
    expect(state.ownedItems).toContain('sunglasses');
    expect(state.placedFurniture).not.toContain('sunglasses');
  });

  it('equips and unequips an owned outfit at no cost', () => {
    const state = stateWithCoins(2);
    buyItem(state, config, 'sunglasses');
    const coinsBefore = state.coins;
    expect(equipOutfit(state, config, 'sunglasses')).toBe(true);
    expect(state.equippedOutfits).toEqual(['sunglasses']);
    expect(equipOutfit(state, config, 'sunglasses')).toBe(true);
    expect(state.equippedOutfits).toEqual([]);
    expect(state.coins).toBe(coinsBefore);
  });

  it('cannot equip an unowned outfit', () => {
    const state = stateWithCoins(0);
    expect(equipOutfit(state, config, 'sunglasses')).toBe(false);
  });

  it('can wear sunglasses and shoes at the same time', () => {
    const state = stateWithCoins(2);
    buyItem(state, config, 'sunglasses');
    buyItem(state, config, 'shoes');
    equipOutfit(state, config, 'sunglasses');
    equipOutfit(state, config, 'shoes');
    expect(state.equippedOutfits).toEqual(['sunglasses', 'shoes']);
  });

  it('equipped outfits persist across a save round-trip', () => {
    const state = stateWithCoins(2);
    buyItem(state, config, 'sunglasses');
    equipOutfit(state, config, 'sunglasses');
    const restored = createEngine(config, toSave(state));
    expect(restored.equippedOutfits).toEqual(['sunglasses']);
  });

  it('buys and equips the hat and scarf together', () => {
    const state = stateWithCoins(6);
    expect(buyItem(state, config, 'hat-beanie')).toBe(true);
    expect(buyItem(state, config, 'scarf-cozy')).toBe(true);
    expect(state.coins).toBe(1);
    expect(state.ownedItems).toEqual(['hat-beanie', 'scarf-cozy']);

    equipOutfit(state, config, 'hat-beanie');
    equipOutfit(state, config, 'scarf-cozy');
    expect(state.equippedOutfits).toEqual(['hat-beanie', 'scarf-cozy']);

    // Taking off works like sunglasses/shoes.
    expect(equipOutfit(state, config, 'hat-beanie')).toBe(true);
    expect(state.equippedOutfits).toEqual(['scarf-cozy']);
  });

  it('rejects buying the hat and scarf with insufficient coins', () => {
    const state = stateWithCoins(2);
    expect(buyItem(state, config, 'hat-beanie')).toBe(false);
    expect(buyItem(state, config, 'scarf-cozy')).toBe(true);
    expect(state.coins).toBe(0);
    expect(buyItem(state, config, 'hat-beanie')).toBe(false);
  });

  it('wearing one accessory takes off any other in the same category', () => {
    const state = stateWithCoins(10);
    buyItem(state, config, 'sunglasses');
    buyItem(state, config, 'shoes');
    buyItem(state, config, 'hat-beanie');
    buyItem(state, config, 'scarf-cozy');

    equipOutfit(state, config, 'sunglasses');
    equipOutfit(state, config, 'shoes');
    equipOutfit(state, config, 'hat-beanie');
    equipOutfit(state, config, 'scarf-cozy');
    expect(state.equippedOutfits).toEqual(['sunglasses', 'shoes', 'hat-beanie', 'scarf-cozy']);

    // Equipping another accessory in the same category replaces the old one.
    equipOutfit(state, config, 'sunglasses');
    expect(state.equippedOutfits).toEqual(['shoes', 'hat-beanie', 'scarf-cozy']);
  });

  it('cannot equip an unowned hat or scarf', () => {
    const state = stateWithCoins(10);
    expect(equipOutfit(state, config, 'hat-beanie')).toBe(false);
    expect(equipOutfit(state, config, 'scarf-cozy')).toBe(false);
    expect(state.equippedOutfits).toEqual([]);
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

  it('buyItem still buys an outfit for the closet path', () => {
    const state = stateWithCoins(2);
    expect(buyItem(state, config, 'sunglasses')).toBe(true);
    expect(state.ownedItems).toContain('sunglasses');
    expect(state.placedFurniture).not.toContain('sunglasses');
  });
});
