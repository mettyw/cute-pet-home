import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ROOM_MAX_X, ROOM_MAX_Y, ROOM_MIN_X, ROOM_MIN_Y } from '../src/engine/pet';

const roomSvg = readFileSync(new URL('../public/assets/room.svg', import.meta.url), 'utf-8');

function floorRect(): { x: number; y: number; width: number; height: number } {
  const match = roomSvg.match(
    /<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" fill="url\(#floor\)"\/>/,
  );
  if (!match) throw new Error('floor rect not found in room.svg');
  return {
    x: Number(match[1]),
    y: Number(match[2]),
    width: Number(match[3]),
    height: Number(match[4]),
  };
}

describe('room background asset', () => {
  it('is three times wider than the original room', () => {
    expect(roomSvg).toContain('viewBox="0 0 1200 600"');
    const floor = floorRect();
    expect(floor.x).toBe(0);
    expect(floor.width).toBe(1200);
    expect(roomSvg).toMatch(/<rect width="1200" height="600" fill="url\(#wall\)"\/>/);
    expect(roomSvg).toMatch(/<rect x="0" y="340" width="1200" height="34" fill="#f6e3ea"\/>/);
  });

  it('shows only the wall pattern on the wall (no decorative clouds)', () => {
    expect(roomSvg).not.toMatch(/<ellipse/);
  });

  it('reduces the wall and increases the floor', () => {
    const floor = floorRect();
    // Old floor: y=434, height=166. The boundary moved up and the floor grew.
    expect(floor.y).toBeLessThan(434);
    expect(floor.height).toBeGreaterThan(166);
  });

  it('keeps the walkable pet bounds on the floor artwork', () => {
    const floor = floorRect();
    const floorTopPercent = (floor.y / 600) * 100;
    expect(ROOM_MIN_Y).toBeGreaterThan(floorTopPercent);
    expect(ROOM_MAX_Y).toBeLessThanOrEqual(100);
  });

  it('defines default walkable bounds around the hatch center for one viewport', () => {
    // Default bounds are center-relative cqw offsets symmetric around 0 and
    // narrower than one full viewport by the Pet's half-width inset.
    expect(ROOM_MIN_X).toBeLessThan(0);
    expect(ROOM_MAX_X).toBeGreaterThan(0);
    expect(ROOM_MIN_X).toBeCloseTo(-ROOM_MAX_X, 5);
    expect(ROOM_MAX_X - ROOM_MIN_X).toBeGreaterThan(0);
    expect(ROOM_MAX_X - ROOM_MIN_X).toBeLessThan(100);
  });

  it('mutes the non-interactable decoration colors', () => {
    // Old vibrant decoration colors: shadow #eb9fbe, planks #e8a8c0,
    // baseboard fill #fbdce8 and stroke #f5bfd2.
    expect(roomSvg).not.toContain('#eb9fbe');
    expect(roomSvg).not.toContain('#e8a8c0');
    expect(roomSvg).not.toContain('#fbdce8');
    expect(roomSvg).not.toContain('#f5bfd2');

    const pattern = roomSvg.match(/<pattern id="dots"[\s\S]*?<\/pattern>/)?.[0] ?? '';
    const opacities = [...pattern.matchAll(/opacity="([0-9.]+)"/g)].map((m) => Number(m[1]));
    expect(opacities.length).toBeGreaterThan(0);
    for (const opacity of opacities) {
      expect(opacity).toBeLessThanOrEqual(0.3);
    }
  });
});
