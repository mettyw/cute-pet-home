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
      'pets',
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
    expect(config.pet).toHaveProperty('wanderSpeed');
    expect(config.pet).toHaveProperty('pointerOverSpeedFactor');
    expect(config.pet).toHaveProperty('snackCravingChance');
    expect(config.pet).toHaveProperty('itemDesireChance');
    expect(config.cannon).toHaveProperty('gravity');
    expect(config.cannon).toHaveProperty('launchSpeed');
  });

  it('tunes pet wandering 15% slower than 8 and 60% slower under a pointer', () => {
    expect(config.pet.wanderSpeed).toBeCloseTo(8 * 0.85);
    expect(config.pet.pointerOverSpeedFactor).toBeCloseTo(0.4);
  });

  it('has a pets section with valid pet definitions', () => {
    expect(Array.isArray(config.pets.list)).toBe(true);
    expect(config.pets.list.length).toBeGreaterThan(0);

    const ids = new Set<string>();
    for (const pet of config.pets.list) {
      expect(pet.id).toBeTruthy();
      expect(ids.has(pet.id)).toBe(false);
      ids.add(pet.id);
      expect(pet.displayName.de).toBeTruthy();
      expect(pet.displayName.en).toBeTruthy();
      expect(Array.isArray(pet.defaultNames)).toBe(true);
      expect(pet.defaultNames.length).toBeGreaterThan(0);
      for (const name of pet.defaultNames) {
        expect(name).toBeTruthy();
      }
      expect(pet.assets.sprite).toBeTruthy();
      expect(pet.assets.hatchling).toBeTruthy();
      expect(pet.assets.egg).toBeTruthy();
    }
  });

  it('sells every configured pet as a priced egg so any non-starter can be bought', () => {
    for (const pet of config.pets.list) {
      expect(pet.eggPrice).toBeGreaterThan(0);
    }
    expect(config.pets.list.length).toBeGreaterThan(1);
  });

  it('has valid catalog entries and room prompts', () => {
    expect(Array.isArray(config.catalog)).toBe(true);
    for (const item of config.catalog) {
      expect(item.id).toBeTruthy();
      expect(['room', 'outfit', 'fixture']).toContain(item.kind);
      if (item.kind === 'fixture') {
        // Fixtures are always present and never for sale.
        expect(item.price).toBe(0);
        expect(config.starterFurniture).toContain(item.id);
      } else {
        expect(item.price).toBeGreaterThan(0);
      }
      expect(item.position).toHaveProperty('x');
      expect(item.position).toHaveProperty('y');
    }
    const placed = config.catalog.filter((item) => item.kind !== 'outfit');
    for (const item of placed) {
      // Center-relative placements: signed cqw horizontal offset from the hatch
      // center, Room-height percent vertical placement.
      expect(Number.isFinite(item.position.x)).toBe(true);
      expect(Number.isFinite(item.position.y)).toBe(true);
      expect(item.position.y).toBeGreaterThan(0);
      expect(item.position.y).toBeLessThanOrEqual(100);
    }
    expect(placed.some((item) => item.position.x < 0)).toBe(true);
    expect(placed.some((item) => item.position.x > 0)).toBe(true);
    const wardrobe = config.catalog.find((item) => item.id === 'wardrobe');
    expect(wardrobe).toMatchObject({ kind: 'fixture', interaction: 'closet' });
    for (const prompt of config.roomPrompts) {
      expect(prompt.id).toBeTruthy();
      expect(Array.isArray(prompt.requiresOwned)).toBe(true);
    }
  });

  it('sizes every interactable catalog item as a positive multiple of pet size', () => {
    for (const item of config.catalog) {
      if (item.kind !== 'room' && item.kind !== 'fixture') continue;
      if (!item.interaction) continue;
      expect(item.width).toBeGreaterThan(0);
    }
  });
});
