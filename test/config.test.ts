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
    expect(config.baby).toHaveProperty('feedCountRange');
    expect(config.baby).not.toHaveProperty('durationRangeSeconds');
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

  it('uses the shipped egg tap and baby feed ranges without a baby duration', () => {
    expect(config.egg.tapCountRange).toEqual([3, 6]);
    expect(config.baby.feedCountRange).toEqual([2, 4]);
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

  it('declares non-empty, duplicate-free palette and pattern ID lists with plain for every pet', () => {
    for (const pet of config.pets.list) {
      for (const key of ['palettes', 'patterns'] as const) {
        const ids = pet[key];
        expect(Array.isArray(ids), `${pet.id}.${key}`).toBe(true);
        expect(ids.length, `${pet.id}.${key}`).toBeGreaterThan(1);
        for (const id of ids) {
          expect(typeof id, `${pet.id}.${key}`).toBe('string');
          expect(id, `${pet.id}.${key}`).toMatch(/^[a-z][a-z0-9-]*$/);
        }
        expect(new Set(ids).size, `${pet.id}.${key}`).toBe(ids.length);
      }
      expect(pet.patterns).toContain('plain');
    }
  });

  it('ships the species-appropriate palette and pattern IDs', () => {
    const expected: Record<string, { palettes: string[]; patterns: string[] }> = {
      kitten: {
        palettes: ['cream', 'ginger', 'smoke', 'tuxedo'],
        patterns: ['plain', 'tabby', 'socks', 'calico'],
      },
      capybara: {
        palettes: ['golden', 'tawny', 'cocoa', 'ash'],
        patterns: ['plain', 'mottled', 'dark-legs'],
      },
      reindeer: {
        palettes: ['chestnut', 'fawn', 'pale', 'walnut'],
        patterns: ['plain', 'dappled', 'saddle', 'dark-legs'],
      },
    };
    for (const [petId, lists] of Object.entries(expected)) {
      const pet = config.pets.list.find((entry) => entry.id === petId);
      expect(pet, petId).toMatchObject(lists);
    }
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
