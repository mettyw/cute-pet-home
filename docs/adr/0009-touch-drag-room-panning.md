# ADR-0009: Pointer-drag horizontal room panning

## Status

Accepted; amended by ADR-0014 (Pet drag edge autoscroll) and ADR-0015 (Room edge tap autoscroll)

## Context

The room is wider than the viewport (ticket 25) so the player can pan left and right to
see the full room. Mouse wheel and scrollbars would conflict with the room's drag-and-drop
interactions and the phone-first layout.

## Decision

The room layer is wider than the viewport and is translated horizontally within a
clipping `#room` container. Panning is started only by a pointer drag (mouse, touch, or
pen) on the room background; interactive elements (buttons, pets, bottle, snack box, egg,
hatchling, placed items, prompt cards, bubbles) never start a background pan. Two
exceptions pan the room via edge autoscroll: an active Pet drag held in the edge zone
(ADR-0014) and a tap-and-hold on the room background in the edge zone (ADR-0015). Mouse
wheel and scrollbars are not used. The HUD and action buttons stay fixed outside the pan
layer.

The room view sets `touch-action: none` on `#room` (scoped with `#room:has(> .room)`)
so the browser does not claim the touch gesture for native scrolling. Without it the
browser fires `pointercancel` after the first `pointermove` and the pan stops after a
few pixels. The scope keeps the shop and closet dialogs — which render into `#room`
too — touch-scrollable.

## Consequences

- Panning works with mouse, touch, and pen pointer drags; there is no wheel pan.
- The pan offset is re-applied after every render because `renderRoom` recreates the
  room layer.
- The walkable bounds in `src/engine/pet.ts` must be widened together with the room art.
- Any new touch-scrollable UI rendered into `#room` while `.room` is present is affected
  by `touch-action: none` (the browser intersects the effective `touch-action` of the hit
  element and its ancestors, so nesting does not escape it). Render such UI into a
  different container, or replace `.room`.
