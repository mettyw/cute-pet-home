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
