import { describe, expect, it } from 'vitest';
import { edgeAutoscrollVelocity } from '../src/ui/edge-autoscroll';

const viewport = { left: 100, right: 1100, width: 1000 };

describe('edgeAutoscrollVelocity', () => {
  it('returns 0 in the center and just outside the 8% edge zones', () => {
    expect(edgeAutoscrollVelocity(600, viewport)).toBe(0);
    // 8% of the 1000px viewport is an 80px zone on each side.
    expect(edgeAutoscrollVelocity(180, viewport)).toBe(0);
    expect(edgeAutoscrollVelocity(1020, viewport)).toBe(0);
  });

  it('ramps from 0 at the inner boundary to 600px/s at the edge', () => {
    // 40px from the left edge is halfway into the 80px zone.
    expect(edgeAutoscrollVelocity(140, viewport)).toBeCloseTo(-300, 5);
    expect(edgeAutoscrollVelocity(100, viewport)).toBeCloseTo(-600, 5);
    expect(edgeAutoscrollVelocity(1060, viewport)).toBeCloseTo(300, 5);
    expect(edgeAutoscrollVelocity(1100, viewport)).toBeCloseTo(600, 5);
  });

  it('keeps the maximum speed at and beyond either edge', () => {
    expect(edgeAutoscrollVelocity(50, viewport)).toBeCloseTo(-600, 5);
    expect(edgeAutoscrollVelocity(1150, viewport)).toBeCloseTo(600, 5);
  });

  it('scales the edge zone with the viewport width', () => {
    const phone = { left: 0, right: 100, width: 100 };
    // 8% of 100px is an 8px zone: 4px inside is half speed, 2px is 75%.
    expect(edgeAutoscrollVelocity(4, phone)).toBeCloseTo(-300, 5);
    expect(edgeAutoscrollVelocity(98, phone)).toBeCloseTo(450, 5);
    expect(edgeAutoscrollVelocity(50, phone)).toBe(0);
  });
});
