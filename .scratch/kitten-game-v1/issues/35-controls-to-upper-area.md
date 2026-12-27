# 35: Move buttons and task panels to the upper area; name label joins the coin row

**What to build:** The action buttons (Play, Seek, Shop, Closet) and the room-prompt cards all sit at the bottom of the room, right where the main interaction area is (the floor, where the pet walks and drag-and-drop happens). Move every button and display to the upper part of the screen, and move the pet name label into the top row next to the coin display so the room's lower area is reserved purely for play.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] The Play, Seek, Shop, and Closet buttons sit in the upper part of the room (above the room's vertical center), clear of the walkable floor area
- [ ] The room-prompt cards sit in the upper part of the room, clear of the walkable floor area
- [ ] The pet name label (and the "Name your kitten" button) render in the top row next to the coins, not inside the room
- [ ] Tapping the name label still renames the pet; the rename flow is unchanged
- [ ] The bottle (drag source for feeding) stays in the room as a game piece; it is not a button or display
- [ ] No control overlaps the window or other furniture at phone or desktop sizes
- [ ] Build and existing test suite pass with no regressions

## Comments
