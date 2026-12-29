# 61: Autoscroll the room when a dragged Pet reaches the left or right screen edge

**What to build:** When the player drags a Pet into the left or right edge zone of the room viewport, pan the room in that direction continuously while the drag stays near the edge, keeping the dragged Pet under the pointer. Stop scrolling when the pointer leaves the edge zone or the drag ends. Works for mouse and touch.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Holding a dragged Pet within 48px of the left edge autoscrolls the room left
- [x] Holding a dragged Pet within 48px of the right edge autoscrolls the room right
- [x] Autoscroll speed ramps up toward the edge (up to 600px/s)
- [x] The dragged Pet stays under the pointer while the room pans and no longer lags behind the CSS left/top transition
- [x] Autoscroll stops when the pointer leaves the edge zone or the drag is released/cancelled
- [x] Mouse and touch e2e coverage plus spec and layout docs updated
- [x] Typecheck, unit tests, build, and e2e tests pass

## Comments

Implementation note: `src/ui/pet-drag.ts` tracks the drag pointer and runs an edge-autoscroll RAF loop while a Grown Pet is being dragged inside the 48px edge zone of `#room`, calling the `panRoomBy` handler supplied by `src/main.ts` (which clamps `panX` and re-applies the transform). Each autoscroll tick repositions the Pet from the updated `.room` bounds so it remains under the pointer and refreshes the drag-over highlight. Dragged Pets get `data-dragging="true"` so `.pet-wrap` disables the left/top CSS transition and follows the pointer directly during autoscroll. E2E tests cover right-edge mouse autoscroll, left-edge mouse autoscroll, and phone touch autoscroll, including release stopping the scroll.

Spec section changed: User Stories (101) and Implementation Decisions → **Room**.
