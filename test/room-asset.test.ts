import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ROOM_MAX_X, ROOM_MAX_Y, ROOM_MIN_X, ROOM_MIN_Y } from '../src/engine/pet';

const TILE_WIDTH = 1200;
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

function attr(tag: string, name: string): string | null {
  return tag.match(new RegExp(`${name}="([^"]+)"`))?.[1] ?? null;
}

function horizontalLines(stroke: string): string[] {
  return [...roomSvg.matchAll(/<line\b[^>]*\/>/g)]
    .map((match) => match[0])
    .filter((line) => attr(line, 'stroke') === stroke);
}

function expectsPeriodicDashes(lines: string[]): void {
  expect(lines.length).toBeGreaterThan(0);
  for (const line of lines) {
    expect(Number(attr(line, 'x1'))).toBe(0);
    expect(Number(attr(line, 'x2'))).toBe(TILE_WIDTH);
    expect(Number(attr(line, 'y1'))).toBe(Number(attr(line, 'y2')));
    const dashArray = attr(line, 'stroke-dasharray');
    expect(dashArray, line).toBeTruthy();
    const period = dashArray!
      .trim()
      .split(/\s+/)
      .map(Number)
      .reduce((sum, part) => sum + part, 0);
    expect(period, line).toBeGreaterThan(0);
    expect(TILE_WIDTH % period, `${line} dash period ${period}`).toBeCloseTo(0, 6);
  }
}

describe('room background asset', () => {
  it('is one 1200×600 tile with wall, baseboard and floor bands', () => {
    expect(roomSvg).toContain('viewBox="0 0 1200 600"');
    const floor = floorRect();
    expect(floor.x).toBe(0);
    expect(floor.width).toBe(TILE_WIDTH);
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
    expect(ROOM_MAX_Y).toBeLessThan(100);
  });

  it('defines default walkable bounds around the hatch center for one viewport', () => {
    // Default bounds are center-relative cqw offsets symmetric around 0 and
    // narrower than one full viewport by the Pet's half-width inset.
    expect(ROOM_MIN_X).toBeLessThan(0);
    expect(ROOM_MAX_X).toBeGreaterThan(0);
    expect(ROOM_MIN_X).toBeCloseTo(-ROOM_MAX_X, 5);
    expect(ROOM_MAX_X - ROOM_MIN_X).toBeLessThan(100);
  });

  it('keeps every repeating wall/floor motif periodic across the 1200 tile seam', () => {
    const pattern = roomSvg.match(/<pattern id="dots"[\s\S]*?<\/pattern>/)?.[0] ?? '';
    const patternWidth = Number(attr(pattern, 'width'));
    expect(patternWidth).toBeGreaterThan(0);
    expect(TILE_WIDTH % patternWidth).toBe(0);

    // Baseboard trim uses horizontal strokes only; no stroked rect paints a
    // vertical edge at x=0 or x=1200.
    expect(roomSvg).not.toMatch(/<rect\b[^>]*\bstroke=/);
    const trimLines = horizontalLines('#e9cdd8');
    expect(trimLines.length).toBeGreaterThanOrEqual(3);
    for (const line of trimLines) {
      expect(Number(attr(line, 'x1'))).toBe(0);
      expect(Number(attr(line, 'x2'))).toBe(TILE_WIDTH);
      expect(Number(attr(line, 'y1'))).toBe(Number(attr(line, 'y2')));
    }
    expectsPeriodicDashes(trimLines.filter((line) => attr(line, 'stroke-dasharray')));

    // Floor plank marks are horizontal dashed lines whose dash period divides
    // the tile width, staggered with dash offsets.
    const plankLines = horizontalLines('#d9a9bb');
    expect(plankLines.length).toBeGreaterThanOrEqual(4);
    expectsPeriodicDashes(plankLines);
    const offsets = new Set(plankLines.map((line) => attr(line, 'stroke-dashoffset') ?? '0'));
    expect(offsets.size).toBeGreaterThan(1);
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
