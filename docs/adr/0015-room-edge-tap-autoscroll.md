# ADR-0015: Room edge tap autoscroll

## Status

Accepted

## Context

The room is wider than the viewport and is panned by dragging the room background
(ADR-0009). Carrying the view across the room with repeated swipes is tedious on a
phone, and holding a pointer at the room edge already autoscrolls while a Pet is
dragged there (ADR-0014).

## Decision

While no Pet drag or bottle/snack drag is active, tapping and holding the room
background in the last 8% of the left or right edge of `#room` — or at/beyond the edge —
autoscrolls (pans) the room in that direction continuously while the pointer is held.
The edge zone is the outer 8% of the room viewport width on each side; the shared speed
ramp from 0 at the inner boundary to 600px/s at and beyond the edge applies to both room
edge tap autoscroll and Pet drag edge autoscroll.

Only a background press (not an interactive element: buttons, pets, room items, bottle,
snack box, egg, hatchling, prompt cards, bubbles) starts it, and only when the `.room`
layer is rendered (dialogs and minigames do not pan) and no Pet, bottle, or snack drag is
active. Only the pointer that started the pan controls it; other pointers are ignored and
trusted pointerdowns capture the pointer on `#room`. Capture is held for the whole pan
gesture and released on pointerup, pointercancel, window blur, or hidden
visibilitychange; autoscroll itself also stops when the pointer leaves the edge zone.

Moving the pointer out of the edge zone ends the autoscroll while the pointer is held
and continues as a direct drag pan from that point (rebased so there is no jump); moving
back into the edge zone resumes edge autoscroll. A background drag that starts outside
the edge zones remains a direct 1:1 pan even when the pointer crosses an edge zone.
Autoscroll uses `requestAnimationFrame` with each frame's elapsed time capped at 0.25s,
matching the Pet drag edge autoscroll (ADR-0014).

This amends ADR-0009: background panning gains a tap-hold edge autoscroll in addition
to direct drag panning. It also amends ADR-0014: the shared edge zone becomes the last
8% of the room viewport width instead of 48px.

## Considered Options

- Panning on hover near an edge without pressing: rejected (ADR-0014) because it would
  move the room while using fixed UI or walking a Pet.
- Replacing background drag with edge-only scrolling: rejected because direct drag
  panning is precise and already established (ADR-0009).
- A separate fixed-width 48px tap zone: rejected in favor of one shared edge zone
  defined as the last 8% of the viewport width on each side.

## Consequences

- The room pan controller tracks the pointer id and pointer capture, and stops its RAF
  loop on every release path (release, cancel, blur, hidden page, leaving the zone).
- The 8% edge zone, 600px/s ramp, 0.25s frame cap and the `requestAnimationFrame` runner
  live together in `src/ui/edge-autoscroll.ts` and are shared by `src/ui/pet-drag.ts` and
  `src/main.ts`.
- Interactive elements inside the edge zone keep their own behaviour and never scroll
  the room.
