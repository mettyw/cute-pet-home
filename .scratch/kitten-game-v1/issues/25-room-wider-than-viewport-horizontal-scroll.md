# 25: Room wider than the visible area with horizontal scrolling

**What to build:** Make the room graphic wider than the visible viewport so the player can pan left and right to see the full room. The room content (wall, floor, furniture, pet, prompts) should be laid out across a wider canvas, and the viewport should allow horizontal panning by touch drag only — no mouse wheel, no scrollbar — while keeping the HUD and buttons accessible. The default room width shall be triple the current size.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Room SVG / layout made wider than the visible viewport (default room width is triple the current size)
- [ ] Horizontal panning works via touch drag only (no mouse wheel, no scrollbar) to view the full room
- [ ] HUD and action buttons remain accessible and do not scroll with the room content
- [ ] Furniture, pet, and prompts stay positioned correctly within the wider room
- [ ] Pet wander bounds and movement updated to the wider room area
- [ ] Build and existing test suite pass with no regressions

## Comments

- Update: since this ticket was written, the room gained a top action row (Play, Shop, Closet, todo-list toggle at the right edge), a cookie jar at the bottom left, a snack desire bubble, and mobile content scaled 25% larger. The wider room must keep all of these accessible and positioned correctly, and the walkable bounds (`ROOM_MIN_X`/`ROOM_MAX_X` in `src/engine/pet.ts`) must be widened together with the room art.

- Update: panning is touch-drag only — no mouse wheel, no scrollbar. The default room width shall be triple the current size.

- Status note (2026-12-28): work is in progress in worktree `.worktrees/25` (branch `ticket/25-room-wider`) with uncommitted changes to `public/assets/room.svg`, `src/engine/pet.ts`, `src/main.ts`, `src/style.css`, `src/ui/room.ts`, `docs/layout-scheme.md`, and tests. Spec section to update: **Room** (wider room + touch-drag panning) and `docs/layout-scheme.md` bounds. See ADR-0009.
