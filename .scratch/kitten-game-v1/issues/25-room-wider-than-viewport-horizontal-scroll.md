# 25: Room wider than the visible area with horizontal scrolling

**What to build:** Make the room graphic wider than the visible viewport so the player can pan left and right to see the full room. The room content (wall, floor, furniture, pet, prompts) should be laid out across a wider canvas, and the viewport should allow horizontal panning by touch drag only — no mouse wheel, no scrollbar — while keeping the HUD and buttons accessible. The default room width shall be triple the current size.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Room SVG / layout made wider than the visible viewport (default room width is triple the current size)
- [x] Horizontal panning works via touch drag only (no mouse wheel, no scrollbar) to view the full room
- [x] HUD and action buttons remain accessible and do not scroll with the room content
- [x] Furniture, pet, and prompts stay positioned correctly within the wider room
- [x] Pet wander bounds and movement updated to the wider room area
- [x] Build and existing test suite pass with no regressions

## Comments

- Update: since this ticket was written, the room gained a top action row (Play, Shop, Closet, todo-list toggle at the right edge), a cookie jar at the bottom left, a snack desire bubble, and mobile content scaled 25% larger. The wider room must keep all of these accessible and positioned correctly, and the walkable bounds (`ROOM_MIN_X`/`ROOM_MAX_X` in `src/engine/pet.ts`) must be widened together with the room art.

- Update: panning is touch-drag only — no mouse wheel, no scrollbar. The default room width shall be triple the current size.

Implemented: room.svg widened to viewBox 1200×600 (3× width); `.room` is a 300%-wide pan layer inside the fixed `#room` viewport, translated via touch-drag only (no wheel listener, no scrollbar); HUD, action row, tasks button, prompt cards, cookie jar and bottle stay fixed to the viewport; sprite/furniture sizes use `cqw` so they stay viewport-relative; walkable bounds widened to X 5–95; viewport starts centered on the room; `docs/layout-scheme.md` updated; asset test updated for the 1200-wide room; e2e tests for touch-drag panning and no-wheel/no-scrollbar.

- Update: panning now works with mouse drag as well as touch/pen (still no mouse wheel, no scrollbar). The `.room` pan layer is appended first and the fixed UI (cookie jar, bottle, prompt cards, buttons) paints above it; the cookie jar stays pinned bottom-left while the room pans.
- Fix (2026-12-28): touch panning was far too slow on mobile — the browser claimed the touch gesture for native scrolling and fired `pointercancel` after the first `pointermove`, so the pan stopped after ~20px. `#room` now sets `touch-action: none` scoped with `#room:has(> .room)` so the shop and closet dialogs (which render into `#room` too) keep their touch-scrollable lists. Added an e2e test that drives real touch events and asserts the room translates by the full drag distance. Spec **Room** section, `docs/layout-scheme.md`, and ADR-0009 updated.