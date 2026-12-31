import { describe, expect, it } from 'vitest';
import {
  addDebugCoins,
  addDebugCookies,
  deletePet,
  growUp,
  instantHatch,
  isDebugEnabled,
  resetPurchases,
} from '../src/engine/debug';
import { createEngine, createEgg, resetGame, tick } from '../src/engine/engine';
import { buyOutfit, buyRoomItem } from '../src/engine/shop';
import { setCoatSection } from '../src/engine/pet';
import type { Config } from '../src/engine/types';
import { pet } from './helpers';

const config: Config = {
  startingCoins: 1,
  starterFurniture: ['rug'],
  egg: { tapCountRange: [3, 6] },
  baby: { feedCountRange: [2, 4] },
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
    expect(pet(state).stage).toBe('hatchling');
    expect(pet(state).eggTapsDone).toBe(pet(state).eggTapTarget);
  });

  it('does not rewind a pet that already hatched', () => {
    const state = createEngine(config, null);
    instantHatch(state);
    tick(state, 1);
    instantHatch(state);
    expect(pet(state).stage).toBe('hatchling');
  });

  it('grows the pet up immediately with a default name', () => {
    const state = createEngine(config, null);
    growUp(state, config);
    expect(pet(state).stage).toBe('grown');
    expect(pet(state).name).not.toBe('');
    expect(config.pets.list[0].defaultNames.map((name) => name.toLowerCase())).toContain(
      pet(state).name,
    );
    expect(pet(state).babyPromptDue).toBe(false);
  });

  it('grows a hatchling up and keeps an existing name', () => {
    const state = createEngine(config, null);
    instantHatch(state);
    pet(state).name = 'Luna';
    growUp(state, config);
    expect(pet(state).stage).toBe('grown');
    expect(pet(state).name).toBe('Luna');
  });

  it('resets purchases without refunding coins', () => {
    const state = createEngine(config, null);
    state.coins = 10;
    buyRoomItem(state, config, 'sofa');
    buyOutfit(state, pet(state), config, 'sunglasses');
    pet(state).equippedOutfits.push('sunglasses');
    const coinsBefore = state.coins;

    resetPurchases(state, config);

    expect(state.ownedItems).toEqual([]);
    expect(pet(state).equippedOutfits).toEqual([]);
    expect(state.placedFurniture).toEqual(config.starterFurniture);
    expect(state.coins).toBe(coinsBefore);
  });

  it('removes the Makeup Mirror from owned and placed items on purchase reset', () => {
    const mirrorConfig: Config = {
      ...config,
      catalog: [
        ...config.catalog,
        {
          id: 'makeup-mirror',
          kind: 'room',
          price: 7,
          position: { x: 160, y: 64 },
          width: 1.75,
          interaction: 'mirror',
        },
      ],
    };
    const state = createEngine(mirrorConfig, null);
    state.coins = 7;
    expect(buyRoomItem(state, mirrorConfig, 'makeup-mirror')).toBe(true);
    expect(state.ownedItems).toContain('makeup-mirror');
    expect(state.placedFurniture).toContain('makeup-mirror');

    resetPurchases(state, mirrorConfig);

    expect(state.ownedItems).not.toContain('makeup-mirror');
    expect(state.placedFurniture).not.toContain('makeup-mirror');
    expect(state.placedFurniture).toEqual(mirrorConfig.starterFurniture);
  });

  it('resets purchases without touching coat section choices', () => {
    const state = createEngine(config, null);
    state.coins = 10;
    buyRoomItem(state, config, 'sofa');
    buyOutfit(state, pet(state), config, 'sunglasses');
    expect(setCoatSection(state, config, pet(state).id, 'fur', 'tuxedo')).toBe(true);
    expect(setCoatSection(state, config, pet(state).id, 'belly', 'ginger')).toBe(true);
    expect(setCoatSection(state, config, pet(state).id, 'markings', 'smoke')).toBe(true);
    const coatBefore = { ...pet(state).coat };

    resetPurchases(state, config);

    expect(pet(state).coat).toEqual(coatBefore);
    expect(pet(state).coat).toMatchObject({
      fur: 'tuxedo',
      belly: 'ginger',
      markings: 'smoke',
    });
    expect(state.ownedItems).toEqual([]);
    expect(state.placedFurniture).toEqual(config.starterFurniture);
  });

  it('resets the whole game to a fresh egg', () => {
    const state = createEngine(config, null);
    state.coins = 10;
    pet(state).stage = 'grown';
    pet(state).name = 'Luna';
    state.ownedItems.push('sofa');
    state.placedFurniture.push('sofa');
    pet(state).equippedOutfits.push('sunglasses');

    resetGame(state, config);

    expect(pet(state).stage).toBe('egg');
    expect(state.coins).toBe(config.startingCoins);
    expect(pet(state).name).toBe('');
    expect(state.ownedItems).toEqual([]);
    expect(pet(state).equippedOutfits).toEqual([]);
    expect(state.placedFurniture).toEqual(config.starterFurniture);
    expect(pet(state).eggTapsDone).toBe(0);
  });

  it('deletes the last pet when more than one pet exists', () => {
    const state = createEngine(config, null);
    instantHatch(state);
    growUp(state, config);
    state.pets.push(createEgg(state, config, 'kitten'));
    expect(state.pets).toHaveLength(2);

    const deleted = deletePet(state);

    expect(deleted).toBe(true);
    expect(state.pets).toHaveLength(1);
    expect(state.pets[0].stage).toBe('grown');
  });

  it('does not delete the last remaining pet', () => {
    const state = createEngine(config, null);

    const deleted = deletePet(state);

    expect(deleted).toBe(false);
    expect(state.pets).toHaveLength(1);
  });
});
