# 61: Autoscroll the room when a dragged Pet reaches the left or right screen edge

**What to build:** When the player drags a Pet into the left or right edge zone of the room viewport, pan the room in that direction continuously while the drag stays near the edge, keeping the dragged Pet under the pointer. Stop scrolling when the pointer leaves the edge zone or the drag ends. Works for mouse and touch.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Holding a dragged Pet within 48px of the left edge (or beyond it) autoscrolls the room left
- [x] Holding a dragged Pet within 48px of the right edge (or beyond it) autoscrolls the room right
- [x] Autoscroll starts on pointermove into the zone and on pointerdown when the drag begins inside it
- [x] Autoscroll speed ramps up from the inner boundary to 600px/s at and beyond the edge, even on slow frames
- [x] The dragged Pet stays under the pointer while the room pans and no longer lags behind the CSS left/top transition
- [x] Autoscroll stops when the pointer moves back out of the edge zone or the drag is released, cancelled, or interrupted by blur/page hidden
- [x] Only the drag's starting pointer controls it; trusted drags capture the pointer on `#room` and finish cleanly
- [x] Dropped Pet positions stay within the dynamic Room canvas bounds (`[left, right]` cqw, `0..100` height) while still allowing off-floor drops (e.g. sofa)
- [x] Mouse and touch e2e coverage, unit test, ADR-0014, spec, and layout docs updated
- [x] Typecheck, unit tests, build, and e2e tests pass

## Comments

Implementation note: `src/ui/pet-drag.ts` tracks the drag pointer id and runs an edge-autoscroll RAF loop while a Grown Pet is being dragged inside the 48px edge zone of `#room` (or beyond either edge), calling the `panRoomBy` handler supplied by `src/main.ts` (which clamps `panX` and re-applies the transform). Autoscroll starts on pointermove and on pointerdown inside the zone; the per-frame delta is capped at 0.25s so low frame rates still reach the 600px/s ceiling. Each autoscroll tick repositions the Pet from the updated `.room` bounds so it remains under the pointer and refreshes the drag-over highlight. Only the pointer that started a pointer drag can move or end it; additional pointerdowns during an active pointer drag are ignored, and pointer events from other pointers are ignored (a pointer drag can still take over from an HTML5 drag fallback, detaching its dragend listener). Trusted drags call `setPointerCapture` on `#room` (synthetic PointerEvents skip capture), and capture/autoscroll are cleaned up on pointerup, pointercancel, window blur, and hidden visibilitychange. Dragged Pets get `data-dragging="true"` so `.pet-wrap` disables the left/top CSS transition and follows the pointer directly during autoscroll. `dragPetTo` in `src/engine/pet.ts` clamps drops to the current dynamic Room canvas bounds (center-relative cqw `[left, right]` horizontally, `0..100` height vertically) so dropping outside the viewport cannot store an off-room position. E2E tests cover right/left-edge mouse autoscroll, phone touch autoscroll with release stop, moving back out of the zone, pointerdown/hold inside the zone without a move, and pointercancel; unit tests cover the drag clamp. See ADR-0014.

Spec section changed: User Stories (101) and Implementation Decisions → **Room**.
