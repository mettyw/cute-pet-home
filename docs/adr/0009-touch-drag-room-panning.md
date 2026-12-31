# ADR-0009: Pointer-drag horizontal room panning

## Status

Accepted; amended by ADR-0015 (dynamic Room canvas, pan range, and walkable bounds),
ADR-0014 (Pet drag edge autoscroll), and ADR-0017 (Room edge tap autoscroll).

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
Two exceptions pan the room via edge autoscroll: an active Pet drag held in the edge
zone (ADR-0014) and a tap-and-hold on the room background in that edge zone
(ADR-0017). Mouse wheel and scrollbars are not used. The HUD and
action buttons stay fixed outside the pan layer.

The room view sets `touch-action: none` on `#room` (scoped with `#room:has(> .room)`)
so the browser does not claim the touch gesture for native scrolling. Without it the
browser fires `pointercancel` after the first `pointermove` and the pan stops after a
few pixels. The scope keeps the shop and closet dialogs — which render into `#room`
too — touch-scrollable.

## Amendments by ADR-0015, ADR-0014, and ADR-0017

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
active Pet drag held in the edge zone (or beyond) autoscrolls the Room toward that
edge while the dragged Pet stays under the pointer, and stops when the pointer leaves
the zone or the drag ends. Trusted drags capture the pointer on `#room` so scroll and
release keep flowing outside the viewport.

ADR-0017 adds a second pan exception and widens the shared edge zone: the edge zone is
the last 8% of the room viewport width on each side (or beyond), and tapping and holding
the room background in it autoscrolls the Room with the same speed ramp while the
pointer stays in the zone. Leaving the zone stops the autoscroll and continues as a
direct drag pan; release, cancel, blur, and hidden page stop it.

Amended by ticket 78 (reverse touch pan direction): touch pointer drags pan the room
content with the finger — swiping left moves the layer left (content follows the swipe
left, view advances right; `translateX` becomes more negative), swiping right moves the
layer right (view moves back left; `translateX` becomes less negative). Mouse and pen
pointer drags keep the existing direction (dragging right translates the layer left).
The sign flip applies only to `pointerType === 'touch'` in `movePan` (`src/main.ts`);
edge autoscroll directions, interactive-element exclusions, pointer capture/release,
`touch-action: none`, pan preservation across re-renders/resizes, and all other Room
behaviour are unchanged.

## Consequences

- Panning works with mouse, touch, and pen pointer drags; there is no wheel pan.
- The pan offset is re-applied after every render because `renderRoom` recreates the
  room layer.
- The walkable bounds in `src/engine/pet.ts` follow the dynamic canvas (ADR-0015)
  instead of being widened together with the room art.
- Edge autoscroll shares the dynamic pan range and centers on the dragged Pet (ADR-0014).
- The 8% edge zone and speed ramp are shared by Pet drag and room tap-hold autoscroll
  (ADR-0017).
- Any new touch-scrollable UI rendered into `#room` while `.room` is present is affected
  by `touch-action: none` (the browser intersects the effective `touch-action` of the hit
  element and its ancestors, so nesting does not escape it). Render such UI into a
  different container, or replace `.room`.
