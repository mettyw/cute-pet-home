import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { normalizePetName } from '../src/engine/pet';
import {
  calculateRoomLayout,
  hatchAnchorFootprint,
  type FootprintBox,
} from '../src/engine/room-layout';
import type { Config } from '../src/engine/types';

const config = JSON.parse(
  readFileSync(new URL('../public/config/game.json', import.meta.url), 'utf-8'),
) as Config;
const makeupMirrorSvg = readFileSync(
  new URL('../public/assets/items/makeup-mirror.svg', import.meta.url),
  'utf-8',
);
const whistleSvg = readFileSync(
  new URL('../public/assets/icons/whistle.svg', import.meta.url),
  'utf-8',
);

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
      'exchange',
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
        expect(normalizePetName(name), `${pet.id} default name ${name}`).not.toBe('');
      }
      expect(pet.assets.sprite).toBeTruthy();
      expect(pet.assets.hatchling).toBeTruthy();
      expect(pet.assets.egg).toBeTruthy();
      expect(pet.assets.palettes).toBeTruthy();
    }
  });

  it('sells every configured pet as a priced egg so any non-starter can be bought', () => {
    for (const pet of config.pets.list) {
      expect(pet.eggPrice).toBeGreaterThan(0);
    }
    expect(config.pets.list.length).toBeGreaterThan(1);
  });

  it('declares lowercase-kebab palette and pattern ID lists with the defaults first for every pet', () => {
    for (const pet of config.pets.list) {
      for (const key of ['palettes', 'patterns'] as const) {
        const ids = pet[key];
        expect(Array.isArray(ids), `${pet.id}.${key}`).toBe(true);
        expect(ids.length, `${pet.id}.${key}`).toBeGreaterThan(1);
        for (const id of ids) {
          expect(typeof id, `${pet.id}.${key}`).toBe('string');
          expect(id, `${pet.id}.${key}`).toMatch(/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/);
        }
        expect(new Set(ids).size, `${pet.id}.${key}`).toBe(ids.length);
      }
      expect(pet.patterns).toContain('plain');
      // The first palette is the species default; the default pattern is listed first too.
      expect(pet.patterns[0], `${pet.id}.patterns default`).toBe('plain');
    }
  });

  it('sets the thank-you coin bonus and keeps pets and coat options inside Exchange Code capacity', () => {
    expect(Number.isInteger(config.exchange.thankYouCoins)).toBe(true);
    expect(config.exchange.thankYouCoins).toBe(3);
    expect(config.pets.list.length).toBeLessThanOrEqual(100);
    for (const pet of config.pets.list) {
      expect(pet.palettes.length, `${pet.id}.palettes`).toBeLessThanOrEqual(8);
      expect(pet.patterns.length, `${pet.id}.patterns`).toBeLessThanOrEqual(8);
    }
  });

  it('ships two one-coin accessories in each outfit category', () => {
    const additions: Record<string, { ids: string[]; category: string }> = {
      sunglasses: {
        ids: ['sunglasses-star', 'sunglasses-heart'],
        category: 'sunglasses',
      },
      hats: {
        ids: ['hat-beret', 'hat-crown'],
        category: 'hat',
      },
      scarfs: {
        ids: ['scarf-striped', 'scarf-bow'],
        category: 'scarf',
      },
      shoes: {
        ids: ['shoes-boots', 'shoes-sandals'],
        category: 'shoes',
      },
    };

    for (const group of Object.values(additions)) {
      for (const id of group.ids) {
        expect(config.catalog.find((item) => item.id === id)).toMatchObject({
          kind: 'outfit',
          price: 1,
          category: group.category,
          interaction: null,
        });
      }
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

  it('ships the Makeup Mirror as a 7-coin permanent dialog room item', () => {
    const mirror = config.catalog.find((item) => item.id === 'makeup-mirror');
    expect(mirror).toMatchObject({
      id: 'makeup-mirror',
      kind: 'room',
      price: 7,
      interaction: 'mirror',
    });
    expect(config.starterFurniture).not.toContain('makeup-mirror');
    expect(Number.isFinite(mirror!.position.x)).toBe(true);
    expect(Number.isFinite(mirror!.position.y)).toBe(true);
    expect(mirror!.width).toBeGreaterThan(0);
  });

  it('places the Makeup Mirror left of the Hatch Center, clear of anchor and other placements, and matches its SVG aspect ratio', () => {
    const mirror = config.catalog.find((item) => item.id === 'makeup-mirror')!;
    const wardrobe = config.catalog.find((item) => item.id === 'wardrobe')!;
    const viewBox = makeupMirrorSvg.match(/viewBox="0 0 ([\d.]+) ([\d.]+)"/);
    expect(viewBox).not.toBeNull();
    const viewBoxWidth = Number(viewBox![1]);
    const viewBoxHeight = Number(viewBox![2]);
    expect(mirror.position.x).toBeLessThan(0);
    expect(mirror.position.x).toBeGreaterThan(
      config.catalog.find((item) => item.id === 'trampoline')!.position.x,
    );
    expect(mirror.position.x).toBeGreaterThan(
      config.catalog.find((item) => item.id === 'swing')!.position.x,
    );
    expect(wardrobe.position.x).toBeGreaterThan(0);

    const overlaps = (a: FootprintBox, b: FootprintBox): boolean =>
      Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1e-6 &&
      Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1e-6;
    const placed = [
      ...config.starterFurniture,
      ...config.catalog.filter((item) => item.kind === 'room').map((item) => item.id),
    ];
    for (const [petSizeCqw, roomHeightCqw] of [
      [27.5, 207.3],
      [22, 94.6],
    ] as const) {
      const layout = calculateRoomLayout(config, placed, petSizeCqw, roomHeightCqw);
      const anchor = hatchAnchorFootprint(petSizeCqw, roomHeightCqw);
      const placedMirror = layout.items.find((item) => item.id === 'makeup-mirror')!;
      // Already disjoint from the starter furniture, anchor, and other defined placements,
      // so collision resolution leaves every defined placement in place.
      for (const item of layout.items) {
        if (config.catalog.some((entry) => entry.id === item.id)) {
          expect(item.x, `${item.id} should not shift at reference size`).toBeCloseTo(
            config.catalog.find((entry) => entry.id === item.id)!.position.x,
            6,
          );
        }
        expect(overlaps(item.footprint, anchor), `${item.id} overlaps hatch anchor`).toBe(false);
      }
      expect(placedMirror.x).toBeCloseTo(mirror.position.x, 6);
      expect(placedMirror.footprint.right).toBeLessThan(0);
      expect(placedMirror.footprint.right).toBeLessThan(anchor.left);
      expect(placedMirror.heightCqw / placedMirror.widthCqw).toBeCloseTo(
        viewBoxHeight / viewBoxWidth,
        6,
      );
      for (let i = 0; i < layout.items.length; i++) {
        for (let j = i + 1; j < layout.items.length; j++) {
          expect(
            overlaps(layout.items[i].footprint, layout.items[j].footprint),
            `${layout.items[i].id} overlaps ${layout.items[j].id}`,
          ).toBe(false);
        }
      }
    }
  });
});

describe('Makeup Mirror room item asset', () => {
  it('follows the low-detail Room Items art contract', () => {
    expect(makeupMirrorSvg).toMatch(/^<svg\b[^>]*viewBox="0 0 120 160"/);
    expect(makeupMirrorSvg).not.toContain('<text');
    expect(makeupMirrorSvg).not.toContain('<image');
    expect(makeupMirrorSvg).not.toMatch(/#000(?![0-9a-f])/i);
    const gradients = makeupMirrorSvg.match(/<(?:linear|radial)Gradient\b/g) ?? [];
    expect(gradients.length).toBeGreaterThanOrEqual(1);
    expect(gradients.length).toBeLessThanOrEqual(2);
    const shadow = [...makeupMirrorSvg.matchAll(/<ellipse\b[^>]*\/>/g)]
      .map((match) => match[0])
      .find((tag) => tag.includes('#e8a8c0'));
    expect(shadow).toBeTruthy();
    const shadowOpacity = Number(shadow!.match(/opacity="([\d.]+)"/)?.[1]);
    expect(shadowOpacity).toBeGreaterThanOrEqual(0.25);
    expect(shadowOpacity).toBeLessThanOrEqual(0.35);
  });
});

describe('Whistle icon asset', () => {
  it('uses a recognizable non-pink blue classic whistle palette', () => {
    expect(whistleSvg).toMatch(/^<svg\b[^>]*viewBox="0 0 64 64"/);
    expect(whistleSvg).toMatch(/id="whistle-[^"]+"/);
    expect(whistleSvg).toMatch(/#(?:d6f0ff|a8dcff|7fc8f5|5aa9e6)/i);
    expect(whistleSvg).not.toContain('<text');
    expect(whistleSvg).not.toContain('<image');
    expect(whistleSvg).not.toMatch(/#000(?![0-9a-f])/i);
    for (const pinkHex of [
      '#ff8fab',
      '#ffb3c6',
      '#f06e93',
      '#e0526f',
      '#ffd6e4',
      '#ff9fb8',
      '#ffe4ec',
      '#fff5f7',
      '#e8a8c0',
      '#ff8fb3',
      '#ff8fa8',
    ]) {
      expect(whistleSvg.toLowerCase()).not.toContain(pinkHex);
    }
  });
});
