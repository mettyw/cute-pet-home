import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Config } from '../src/engine/types';

const config = JSON.parse(
  readFileSync(new URL('../public/config/game.json', import.meta.url), 'utf-8'),
) as Config;

describe('game config shape', () => {
  it('has every top-level section the Config type requires', () => {
    for (const key of [
      'startingCoins',
      'starterFurniture',
      'egg',
      'baby',
      'memory',
      'cannon',
      'cookies',
      'pet',
      'catalog',
      'roomPrompts',
    ]) {
      expect(config, `missing config section: ${key}`).toHaveProperty(key);
    }
  });

  it('has the required nested sections', () => {
    expect(config.egg).toHaveProperty('tapCountRange');
    expect(config.baby).toHaveProperty('durationRangeSeconds');
    expect(config.baby).toHaveProperty('feedCountRange');
    expect(config.memory).toHaveProperty('toyIds');
    expect(config.cookies).toHaveProperty('price');
    expect(config.cookies).toHaveProperty('bundleSize');
    expect(config.cookies).toHaveProperty('startingCookies');
    expect(config.pet).toHaveProperty('defaultNames');
    expect(config.pet).toHaveProperty('wanderSpeed');
    expect(config.pet).toHaveProperty('snackCravingChance');
    expect(config.pet).toHaveProperty('itemDesireChance');
    expect(config.cannon).toHaveProperty('gravity');
    expect(config.cannon).toHaveProperty('launchSpeed');
  });

  it('has valid catalog entries and room prompts', () => {
    expect(Array.isArray(config.catalog)).toBe(true);
    for (const item of config.catalog) {
      expect(item.id).toBeTruthy();
      expect(['room', 'outfit']).toContain(item.kind);
      expect(item.price).toBeGreaterThan(0);
      expect(item.position).toHaveProperty('x');
      expect(item.position).toHaveProperty('y');
    }
    for (const prompt of config.roomPrompts) {
      expect(prompt.id).toBeTruthy();
      expect(Array.isArray(prompt.requiresOwned)).toBe(true);
    }
  });
});
