// Tuning shared by Pet drag edge autoscroll (ADR-0014) and room tap-hold edge
// autoscroll (ADR-0015).
const EDGE_AUTOSCROLL_ZONE_RATIO = 0.08;
const EDGE_AUTOSCROLL_SPEED_PX_PER_SECOND = 600;
const EDGE_AUTOSCROLL_MAX_FRAME_SECONDS = 0.25;

export interface EdgeAutoscrollViewport {
  left: number;
  right: number;
  width: number;
}

/** Width of the edge zone on each side: the last 8% of the room viewport. */
function edgeAutoscrollZone(viewportWidth: number): number {
  return viewportWidth * EDGE_AUTOSCROLL_ZONE_RATIO;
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

export interface EdgeAutoscrollRunnerOptions {
  /** Current pan velocity in px/s at the pointer; 0 stops the loop. */
  velocity: () => number;
  /** Applies one frame's pan delta. */
  onPan: (deltaX: number) => void;
  /** While true, the loop stays scheduled but pans nothing and drops elapsed time. */
  isPaused?: () => boolean;
}

export interface EdgeAutoscrollRunner {
  /** Starts or resumes the loop; no-op while it is already running. */
  start: () => void;
  stop: () => void;
}

/** Runs a requestAnimationFrame loop that pans by an edge-autoscroll velocity. */
export function createEdgeAutoscrollRunner(
  options: EdgeAutoscrollRunnerOptions,
): EdgeAutoscrollRunner {
  let frame: number | null = null;
  let lastTime: number | null = null;

  function step(timestamp: number): void {
    frame = null;
    const velocity = options.velocity();
    if (velocity === 0) {
      lastTime = null;
      return;
    }
    if (options.isPaused?.()) {
      lastTime = timestamp;
      frame = requestAnimationFrame(step);
      return;
    }
    const elapsedSeconds = lastTime === null
      ? 0
      : Math.min(
          Math.max((timestamp - lastTime) / 1000, 0),
          EDGE_AUTOSCROLL_MAX_FRAME_SECONDS,
        );
    lastTime = timestamp;
    if (elapsedSeconds > 0) {
      options.onPan(velocity * elapsedSeconds);
    }
    frame = requestAnimationFrame(step);
  }

  return {
    start(): void {
      if (frame !== null) return;
      lastTime = performance.now();
      frame = requestAnimationFrame(step);
    },
    stop(): void {
      if (frame !== null) {
        cancelAnimationFrame(frame);
        frame = null;
      }
      lastTime = null;
    },
  };
}
