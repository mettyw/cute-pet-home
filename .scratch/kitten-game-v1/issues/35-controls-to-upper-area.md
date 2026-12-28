# 35: Move buttons and task panels to the upper area; name label joins the coin row

**What to build:** The action buttons (Play, Seek, Shop, Closet) and the room-prompt cards all sit at the bottom of the room, right where the main interaction area is (the floor, where the pet walks and drag-and-drop happens). Move every button and display to the upper part of the screen, and move the pet name label into the top row next to the coin display so the room's lower area is reserved purely for play.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] The Play, Seek, Shop, and Closet buttons sit in the upper part of the room (above the room's vertical center), clear of the walkable floor area
- [x] The room-prompt cards sit in the upper part of the room, clear of the walkable floor area
- [x] The pet name label (and the "Name your kitten" button) render in the top row next to the coins, not inside the room
- [x] Tapping the name label still renames the pet; the rename flow is unchanged
- [x] The bottle (drag source for feeding) stays in the room as a game piece; it is not a button or display
- [x] No control overlaps the window or other furniture at phone or desktop sizes
- [x] Build and existing test suite pass with no regressions

## Comments

- Implemented in `427ecc1` (ad-hoc ticket, implemented and reviewed directly by the coordinator): buttons stack upper-left (Play 4%, Seek 15%, Shop 26%, Closet 37% from top); prompt cards stack upper-right below the window; name label moved into the HUD row next to the coins (`renderHud` gains `onRenamePet`, `renderRoom` drops it).
- Review finding fixed during implementation: at phone width the nowrap prompt cards (290px) overlapped the Shop button and would have blocked taps. Cards now cap at 14rem with wrapping text; the e2e test asserts card↔button non-overlap at both phone and desktop sizes. Verified by measuring real element boxes at 390×844 and 1280×720.

- Update: the action buttons are now icon-only circles in a horizontal row along the room's top edge (Play, Shop, Closet), with title/aria-label for accessibility. The Seek button was removed by ticket 30.
