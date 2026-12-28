# 39: Remove the window visible in the back of the room

**What to build:** Remove the window that is visible in the back of the room. The window is a starter furniture item (`assets/items/window.svg`) listed in `starterFurniture` in `config/game.json`, so it appears in the room from the start. Remove it from the starter furniture so it no longer shows in the room. The window item itself can remain as an asset; it just should not be pre-placed.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Remove "window" from `starterFurniture` in `config/game.json` so it no longer appears in the room
- [x] The window asset (`assets/items/window.svg`) can remain; it is simply not pre-placed
- [x] Room renders without the window in the back; all other starter furniture (rug) still appears
- [x] Build and existing test suite pass with no regressions

## Comments

Done. Removed "window" from `starterFurniture` in `public/config/game.json` (rug remains). Updated test config literals in `test/engine.test.ts`, `test/shop.test.ts`, `test/debug.test.ts` to `['rug']`. Updated `test/e2e/game.spec.ts`: fresh-save and layout furniture counts changed from 2 to 1, and the window-overlap block replaced with an assertion that no `img[src$="window.svg"]` is present. The window asset remains as a catalog item (it is not in the catalog, only was pre-placed), so nothing purchasable changed. Verified: `npx tsc --noEmit` clean, `npx vitest run` 171 passed, `E2E_PORT=5295 npx playwright test` 25 passed.
