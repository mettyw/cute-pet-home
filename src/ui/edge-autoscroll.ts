// Tuning shared by Pet drag edge autoscroll (ADR-0014) and room tap-hold edge
// autoscroll (ADR-0015).
export const EDGE_AUTOSCROLL_ZONE_RATIO = 0.08;
export const EDGE_AUTOSCROLL_SPEED_PX_PER_SECOND = 600;
export const EDGE_AUTOSCROLL_MAX_FRAME_SECONDS = 0.25;

export interface EdgeAutoscrollViewport {
  left: number;
  right: number;
  width: number;
}

/** Width of the edge zone on each side: the last 8% of the room viewport. */
export function edgeAutoscrollZone(viewportWidth: number): number {
  return Math.min(viewportWidth * EDGE_AUTOSCROLL_ZONE_RATIO, viewportWidth / 2);
}

/**
 * Horizontal pan velocity in px/s for a pointer at `clientX`: negative near
 * the left edge, positive near the right edge, and 0 outside the edge zones.
 * The speed ramps from 0 at a zone's inner boundary to the maximum at and
 * beyond the edge.
 */
export function edgeAutoscrollVelocity(
  clientX: number,
  viewport: EdgeAutoscrollViewport,
): number {
  const zone = edgeAutoscrollZone(viewport.width);
  if (zone <= 0) return 0;
  const leftDistance = clientX - viewport.left;
  const rightDistance = viewport.right - clientX;
  if (leftDistance < zone) {
    const intensity = Math.min(Math.max(1 - leftDistance / zone, 0), 1);
    return -EDGE_AUTOSCROLL_SPEED_PX_PER_SECOND * intensity;
  }
  if (rightDistance < zone) {
    const intensity = Math.min(Math.max(1 - rightDistance / zone, 0), 1);
    return EDGE_AUTOSCROLL_SPEED_PX_PER_SECOND * intensity;
  }
  return 0;
}
