# 39: Remove the window visible in the back of the room

**What to build:** Remove the window that is visible in the back of the room. The window is a starter furniture item (`assets/items/window.svg`) listed in `starterFurniture` in `config/game.json`, so it appears in the room from the start. Remove it from the starter furniture so it no longer shows in the room. The window item itself can remain as an asset; it just should not be pre-placed.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Remove "window" from `starterFurniture` in `config/game.json` so it no longer appears in the room
- [ ] The window asset (`assets/items/window.svg`) can remain; it is simply not pre-placed
- [ ] Room renders without the window in the back; all other starter furniture (rug) still appears
- [ ] Build and existing test suite pass with no regressions

## Comments
