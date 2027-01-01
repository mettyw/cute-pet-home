import { describe, expect, it } from 'vitest';
import { createEngine, toSave } from '../src/engine/engine';
import { buyRoomItem } from '../src/engine/shop';
import { checkPrompts, isPromptComplete, recordInteraction } from '../src/engine/prompts';
import type { Config } from '../src/engine/types';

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
  roomPrompts: [
    {
      id: 'try-trampoline',
      description: 'Bounce on the trampoline!',
      requiresOwned: ['trampoline'],
      requiresInteraction: 'trampoline',
    },
    {
      id: 'cozy-corner',
      description: 'Make a cozy corner with a sofa.',
      requiresOwned: ['sofa'],
      requiresInteraction: null,
    },
  ],
};

function stateWithCoins(coins: number) {
  const state = createEngine(config, null);
  state.coins = coins;
  return state;
}

describe('prompt completion', () => {
  it('completes an ownership prompt once the item is owned', () => {
    const state = stateWithCoins(5);
    buyRoomItem(state, config, 'sofa');
    const completed = checkPrompts(state, config);
    expect(completed).toEqual(['cozy-corner']);
    expect(state.completedPrompts).toContain('cozy-corner');
  });

  it('requires the interaction when the prompt asks for one', () => {
    const state = stateWithCoins(5);
    buyRoomItem(state, config, 'trampoline');
    expect(checkPrompts(state, config)).toEqual([]);
    recordInteraction(state, 'trampoline');
    expect(checkPrompts(state, config)).toEqual(['try-trampoline']);
  });

  it('never completes the same prompt twice', () => {
    const state = stateWithCoins(5);
    buyRoomItem(state, config, 'sofa');
    expect(checkPrompts(state, config)).toEqual(['cozy-corner']);
    expect(checkPrompts(state, config)).toEqual([]);
  });

  it('awards no coins for completing a prompt', () => {
    const state = stateWithCoins(5);
    buyRoomItem(state, config, 'sofa');
    const coinsBefore = state.coins;
    checkPrompts(state, config);
    expect(state.coins).toBe(coinsBefore);
  });

  it('records interactions idempotently', () => {
    const state = stateWithCoins(5);
    recordInteraction(state, 'trampoline');
    recordInteraction(state, 'trampoline');
    expect(state.interactedItems).toEqual(['trampoline']);
  });

  it('checks a single prompt directly', () => {
    const state = stateWithCoins(5);
    const prompt = config.roomPrompts[0];
    expect(isPromptComplete(state, prompt)).toBe(false);
    buyRoomItem(state, config, 'trampoline');
    recordInteraction(state, 'trampoline');
    expect(isPromptComplete(state, prompt)).toBe(true);
  });

  it('persists completed prompts through a save round-trip', () => {
    const state = stateWithCoins(5);
    buyRoomItem(state, config, 'sofa');
    checkPrompts(state, config);
    const restored = createEngine(config, toSave(state));
    expect(restored.completedPrompts).toEqual(['cozy-corner']);
  });
});
