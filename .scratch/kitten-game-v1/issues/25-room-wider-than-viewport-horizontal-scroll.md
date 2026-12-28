# 25: Room wider than the visible area with horizontal scrolling

**What to build:** Make the room graphic wider than the visible viewport so the player can scroll left and right to see the full room. The room content (wall, floor, furniture, pet, prompts) should be laid out across a wider canvas, and the viewport should allow horizontal panning (touch drag and/or scroll) while keeping the HUD and buttons accessible.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Room SVG / layout made wider than the visible viewport (content extends beyond one screen width)
- [ ] Horizontal scrolling/panning works (mouse wheel, touch drag, or scrollbar) to view the full room
- [ ] HUD and action buttons remain accessible and do not scroll with the room content
- [ ] Furniture, pet, and prompts stay positioned correctly within the wider room
- [ ] Pet wander bounds and movement updated to the wider room area
- [ ] Build and existing test suite pass with no regressions

## Comments

- Update: since this ticket was written, the room gained a top action row (Play, Shop, Closet, todo-list toggle at the right edge), a cookie jar at the bottom left, a snack desire bubble, and mobile content scaled 25% larger. The wider room must keep all of these accessible and positioned correctly, and the walkable bounds (`ROOM_MIN_X`/`ROOM_MAX_X` in `src/engine/pet.ts`) must be widened together with the room art.
