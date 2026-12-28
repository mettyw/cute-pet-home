import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ROOM_MIN_Y } from '../src/engine/pet';

const roomSvg = readFileSync(new URL('../public/assets/room.svg', import.meta.url), 'utf-8');

function floorRect(): { y: number; height: number } {
  const match = roomSvg.match(
    /<rect x="0" y="(\d+)" width="400" height="(\d+)" fill="url\(#floor\)"\/>/,
  );
  if (!match) throw new Error('floor rect not found in room.svg');
  return { y: Number(match[1]), height: Number(match[2]) };
}

describe('room background asset', () => {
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
