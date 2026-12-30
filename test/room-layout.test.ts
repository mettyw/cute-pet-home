import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  calculateRoomLayout,
  hatchAnchorFootprint,
  type FootprintBox,
} from '../src/engine/room-layout';
import type { Config } from '../src/engine/types';

const config = JSON.parse(
  readFileSync(new URL('../public/config/game.json', import.meta.url), 'utf-8'),
) as Config;

function overlaps(a: FootprintBox, b: FootprintBox): boolean {
  return (
    Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1e-6 &&
    Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1e-6
  );
}

describe('hatch anchor clearance', () => {
  it('keeps the starter Wardrobe clear of the egg at phone and desktop sizes', () => {
    for (const [petSizeCqw, roomHeightCqw] of [
      [27.5, 207.3],
      [22, 94.6],
    ] as const) {
      const layout = calculateRoomLayout(
        config,
        config.starterFurniture,
        petSizeCqw,
        roomHeightCqw,
      );
      const anchor = hatchAnchorFootprint(petSizeCqw, roomHeightCqw);
      const wardrobe = layout.items.find((item) => item.id === 'wardrobe')!;
      expect(overlaps(wardrobe.footprint, anchor)).toBe(false);
      expect(wardrobe.footprint.left).toBeGreaterThanOrEqual(anchor.right);
      expect(layout.width).toBeGreaterThan(100);
    }
  });

  it('keeps every placed subset clear of the hatch anchor and each other across viewports', () => {
    const placed = ['rug', 'wardrobe', 'sofa', 'trampoline', 'swing'];
    const viewports = [
      [27.5, 207.3],
      [27.5, 148.2],
      [27.5, 47.0],
      [22, 94.6],
      [22, 68.0],
    ] as const;
    for (let mask = 1; mask < 1 << placed.length; mask++) {
      const subset = placed.filter((_, index) => (mask & (1 << index)) !== 0);
      for (const [petSizeCqw, roomHeightCqw] of viewports) {
        const layout = calculateRoomLayout(config, subset, petSizeCqw, roomHeightCqw);
        const anchor = hatchAnchorFootprint(petSizeCqw, roomHeightCqw);
        const boxes = layout.items.map((item) => item.footprint);
        const context = `${subset.join(',')} at ${petSizeCqw} / ${roomHeightCqw}`;
        for (const box of boxes) {
          expect(overlaps(box, anchor), `item overlaps hatch anchor: ${context}`).toBe(false);
        }
        for (let i = 0; i < boxes.length; i++) {
          for (let j = i + 1; j < boxes.length; j++) {
            expect(overlaps(boxes[i], boxes[j]), `items ${i} and ${j} overlap: ${context}`).toBe(
              false,
            );
          }
        }
      }
    }
  });

  it('shifts an item colliding with the hatch anchor outward from the center', () => {
    const collidingConfig: Config = {
      ...config,
      catalog: config.catalog.map((entry) =>
        entry.id === 'wardrobe' ? { ...entry, position: { x: 0, y: 62 } } : entry,
      ),
    };
    const layout = calculateRoomLayout(collidingConfig, ['wardrobe'], 27.5, 207.3);
    const anchor = hatchAnchorFootprint(27.5, 207.3);
    const wardrobe = layout.items[0];
    expect(overlaps(wardrobe.footprint, anchor)).toBe(false);
    expect(wardrobe.x).toBeGreaterThan(0);
    expect(wardrobe.footprint.left).toBeCloseTo(anchor.right + 0.5, 6);
  });
});
