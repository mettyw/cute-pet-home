# 21: Room graphic: less wall, more floor; muted decoration colors

**What to build:** Adapt `assets/room.svg` so the room feels more grounded: reduce the wall area and increase the floor area, and tone down the colors of the non-interactable room decoration so they cannot be mistaken for interactable room items. The interactable furniture (bed, rug, window, toy, sofa, trampoline) lives in separate `assets/items/*.svg` files and must stay clearly distinct from the background decoration. Also remove the decorative items on the wall background (the cloud shapes) so the wall shows only the wall pattern.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Wall area reduced and floor area increased in `assets/room.svg` (the floor/wall boundary moved up so more of the room is floor)
- [ ] Non-interactable decoration colors made less vibrant/muted (shadow path, plank lines, baseboard, dots pattern, window light)
- [ ] Decorative items on the wall background removed so the wall shows only the wall pattern (no clouds)
- [ ] Interactable furniture items remain visually distinct from the background decoration
- [ ] Room still renders correctly at all stages (egg, hatchling, grown) with furniture positioned as before
- [ ] Build and existing test suite pass with no regressions

## Comments
