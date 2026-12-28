import { describe, expect, it } from 'vitest';
import {
  addDebugCoins,
  addDebugCookies,
  growUp,
  instantHatch,
  isDebugEnabled,
  resetGame,
  resetPurchases,
} from '../src/engine/debug';
import { createEngine, tick } from '../src/engine/engine';
import { buyItem } from '../src/engine/shop';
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
    { id: 'sunglasses', kind: 'outfit', price: 1, position: { x: 0, y: 0 }, interaction: null, category: 'sunglasses' },
  ],
  roomPrompts: [],
};

describe('debug parameter detection', () => {
  it('is enabled only when the debug parameter is present', () => {
    expect(isDebugEnabled('?debug')).toBe(true);
    expect(isDebugEnabled('?foo=1&debug')).toBe(true);
    expect(isDebugEnabled('?debug=1')).toBe(true);
    expect(isDebugEnabled('')).toBe(false);
    expect(isDebugEnabled('?foo=1')).toBe(false);
    expect(isDebugEnabled('?debugging')).toBe(false);
  });
});

describe('debug actions', () => {
  it('adds five coins', () => {
    const state = createEngine(config, null);
    addDebugCoins(state);
    expect(state.coins).toBe(config.startingCoins + 5);
  });

  it('adds three cookies', () => {
    const state = createEngine(config, null);
    const before = state.cookies;
    addDebugCookies(state);
    expect(state.cookies).toBe(before + 3);
  });

  it('instantly hatches the egg', () => {
    const state = createEngine(config, null);
    instantHatch(state);
    expect(state.stage).toBe('hatchling');
    expect(state.eggTapsDone).toBe(state.eggTapTarget);
  });

  it('does not rewind a pet that already hatched', () => {
    const state = createEngine(config, null);
    instantHatch(state);
    tick(state, 1);
    instantHatch(state);
    expect(state.stage).toBe('hatchling');
  });

  it('grows the pet up immediately with a default name', () => {
    const state = createEngine(config, null);
    growUp(state, config);
    expect(state.stage).toBe('grown');
    expect(state.petName).not.toBe('');
    expect(config.pets.list[0].defaultNames).toContain(state.petName);
    expect(state.babyPromptDue).toBe(false);
  });

  it('grows a hatchling up and keeps an existing name', () => {
    const state = createEngine(config, null);
    instantHatch(state);
    state.petName = 'Luna';
    growUp(state, config);
    expect(state.stage).toBe('grown');
    expect(state.petName).toBe('Luna');
  });

  it('resets purchases without refunding coins', () => {
    const state = createEngine(config, null);
    state.coins = 10;
    buyItem(state, config, 'sofa');
    buyItem(state, config, 'sunglasses');
    state.equippedOutfits.push('sunglasses');
    const coinsBefore = state.coins;

    resetPurchases(state, config);

    expect(state.ownedItems).toEqual([]);
    expect(state.equippedOutfits).toEqual([]);
    expect(state.placedFurniture).toEqual(config.starterFurniture);
    expect(state.coins).toBe(coinsBefore);
  });

  it('resets the whole game to a fresh egg', () => {
    const state = createEngine(config, null);
    state.coins = 10;
    state.stage = 'grown';
    state.petName = 'Luna';
    state.ownedItems.push('sofa');
    state.placedFurniture.push('sofa');
    state.equippedOutfits.push('sunglasses');

    resetGame(state, config);

    expect(state.stage).toBe('egg');
    expect(state.coins).toBe(config.startingCoins);
    expect(state.petName).toBe('');
    expect(state.ownedItems).toEqual([]);
    expect(state.equippedOutfits).toEqual([]);
    expect(state.placedFurniture).toEqual(config.starterFurniture);
    expect(state.eggTapsDone).toBe(0);
  });
});
