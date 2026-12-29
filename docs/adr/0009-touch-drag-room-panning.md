# ADR-0009: Pointer-drag horizontal room panning

## Status

Accepted; amended by ADR-0015 (dynamic Room canvas, pan range, and walkable bounds)
and ADR-0014 (Pet drag edge autoscroll).

## Context

The room is wider than the viewport (ticket 25) so the player can pan left and right to
see the full room. Mouse wheel and scrollbars would conflict with the room's drag-and-drop
interactions and the phone-first layout.

## Decision

The room layer can be wider than the viewport (ADR-0015: only as wide as the placed
objects require, never narrower than one viewport) and is translated horizontally
within a clipping `#room` container. Panning is started only by a pointer drag (mouse,
touch, or pen) on the room background; interactive elements (buttons, pets, bottle, snack
box, egg, hatchling, placed items, prompt cards, bubbles) never start a background pan.
The one exception is an active Pet drag: holding the pointer in the edge zone pans the
room via edge autoscroll (ADR-0014). Mouse wheel and scrollbars are not used. The HUD and
action buttons stay fixed outside the pan layer.

The room view sets `touch-action: none` on `#room` (scoped with `#room:has(> .room)`)
so the browser does not claim the touch gesture for native scrolling. Without it the
browser fires `pointercancel` after the first `pointermove` and the pan stops after a
few pixels. The scope keeps the shop and closet dialogs — which render into `#room`
too — touch-scrollable.

## Amendments by ADR-0015 and ADR-0014

The pointer-drag panning decision above remains. ADR-0015 replaces the fixed-width room
consequences:

- The Room layer is only wider than the viewport when placed objects require it; its
  width is dynamic, derived from the placed objects plus the 2 cqw edge margin and never
  narrower than one viewport. A one-viewport canvas has no panning.
- The pan range is the current canvas width minus the viewport width; the pan offset is
  preserved and clamped across re-renders and layout changes, and the Hatch Center keeps
  its place in the view.
- Walkable bounds are no longer widened together with the room art: they derive from the
  current canvas horizontal extent inset by the Grown Pet's half-width, with the
  vertical floor region unchanged.

ADR-0014 adds one pan exception while preserving the interactive-element exclusion: an
active Pet drag held in the 48px edge zone (or beyond) autoscrolls the Room toward that
edge while the dragged Pet stays under the pointer, and stops when the pointer leaves
the zone or the drag ends. Trusted drags capture the pointer on `#room` so scroll and
release keep flowing outside the viewport.

## Consequences

- Panning works with mouse, touch, and pen pointer drags; there is no wheel pan.
- The pan offset is re-applied after every render because `renderRoom` recreates the
  room layer.
- The walkable bounds in `src/engine/pet.ts` follow the dynamic canvas (ADR-0015)
  instead of being widened together with the room art.
- Edge autoscroll shares the dynamic pan range and centers on the dragged Pet (ADR-0014).
- Any new touch-scrollable UI rendered into `#room` while `.room` is present is affected
  by `touch-action: none` (the browser intersects the effective `touch-action` of the hit
  element and its ancestors, so nesting does not escape it). Render such UI into a
  different container, or replace `.room`.
