# 21: Room graphic: less wall, more floor; muted decoration colors

**What to build:** Adapt `assets/room.svg` so the room feels more grounded: reduce the wall area and increase the floor area, and tone down the colors of the non-interactable room decoration so they cannot be mistaken for interactable room items. The interactable furniture (bed, rug, window, toy, sofa, trampoline) lives in separate `assets/items/*.svg` files and must stay clearly distinct from the background decoration. Also remove the decorative items on the wall background (the cloud shapes) so the wall shows only the wall pattern.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Wall area reduced and floor area increased in `assets/room.svg` (the floor/wall boundary moved up so more of the room is floor)
- [x] Non-interactable decoration colors made less vibrant/muted (shadow path, plank lines, baseboard, dots pattern, window light)
- [x] Decorative items on the wall background removed so the wall shows only the wall pattern (no clouds)
- [x] Interactable furniture items remain visually distinct from the background decoration
- [x] Room still renders correctly at all stages (egg, hatchling, grown) with furniture positioned as before
- [x] Build and existing test suite pass with no regressions

## Comments

- Implemented in `744d24f` (reviewed directly by the coordinator): floor boundary moved up to y=374 px (floor 374–600, baseboard 340–374, wall 0–340); decoration colors muted (dots pattern opacity 0.22–0.3, baseboard #f6e3ea/#e9cdd8, floor shadow #e3b3c6, plank lines #d9a9bb at 0.35); wall clouds removed so the wall shows only the pattern. Walkable bounds updated (`ROOM_MIN_Y` 78 → 70), `docs/layout-scheme.md` and the e2e floor-bound assertion updated. New `test/room-asset.test.ts` guards the floor size, muted colors, and cloud-free wall. 106 engine + 16 e2e green.
