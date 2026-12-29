# ADR-0014: Pet drag edge autoscroll

Amended by ADR-0017: the shared edge zone is the last 8% of the room viewport width on
either side, and room background tap-and-hold also edge-autoscrolls.

The dynamic Room canvas can be wider than the viewport and is panned by dragging the
background (ADR-0009, ADR-0015), so a Pet cannot be carried across the whole room in one
drag. While a Pet
drag is active, holding the pointer within the last 8% of the room viewport width inside
either horizontal edge of `#room` — or at/beyond the edge — autoscrolls (pans) the room
in that direction,
ramping from 0 at the zone's inner boundary up to 600px/s at and beyond the edge. The
dragged Pet is repositioned from the updated `.room` bounds on every frame so it stays
under the pointer. Autoscroll starts on `pointermove` into the zone and also on
`pointerdown` when the drag begins inside it; it stops when the pointer moves back out
of the zone or the drag ends.

Only the pointer that started a pointer drag controls it: additional `pointerdown`s
during an active pointer drag are ignored, and `pointermove`/`pointerup`/`pointercancel`
from other pointers are ignored. A pointer drag still takes over from an HTML5 drag
fallback, detaching that fallback's `dragend` listener. Trusted drag starts call
`setPointerCapture` on `#room` (synthetic `PointerEvent`s skip capture because they are
not active pointers) so mouse and touch events continue outside the viewport; capture is
released when the drag finishes.
Window `blur` and `document` `visibilitychange` (hidden) finish the active drag at the
last known pointer coordinates so a lost pointer cannot leave autoscroll running.
Autoscroll uses `requestAnimationFrame` with each frame's elapsed time capped at 0.25s
(matching the game frame clamp) so low frame rates still reach the 600px/s ceiling while
preventing a large jump after a pause. Dropped positions are clamped to the current
dynamic Room canvas bounds — the center-relative cqw horizontal extent `[left, right]`
and Room-height percent `[0, 100]` — though dragging may still place the Pet outside the
walkable floor (e.g. on the sofa).

This amends ADR-0009: interactive elements still never start a background room pan, but
an active Pet drag now pans the room through edge autoscroll.

## Considered Options

- Panning when the pointer merely hovers near an edge without a drag: rejected because
  it would move the room while the player is only walking the Pet or using fixed UI.
- A horizontal scrollbar or mouse-wheel panning: rejected in ADR-0009; edge autoscroll
  keeps the pan gesture on the room surface and works the same with touch and mouse.

## Consequences

- The drag pointer must be tracked by pointer id, and pointers captured during a Pet
  drag must be released on every finish path (release, cancel, blur, hidden page).
- Edge autoscroll speed depends on the frame delta; the 0.25s frame cap preserves the
  top speed on slow devices while preventing a large jump after a pause. The 8% edge
  zone, 600px/s ceiling, and shared `requestAnimationFrame` runner live together in
  `src/ui/edge-autoscroll.ts`, shared with room edge tap autoscroll (ADR-0017).
