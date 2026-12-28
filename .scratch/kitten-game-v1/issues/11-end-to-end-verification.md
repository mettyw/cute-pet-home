# 11: End-to-end verification

**What to build:** A full playthrough of the game in a real browser, verified end to end: a fresh save hatches the egg, feeds the Hatchling, reaches the Grown Pet, plays both minigames, buys and removes a Room Item, equips a Closet outfit, completes a Room Prompt, and everything survives a reload. Both the portrait phone layout and the desktop layout are checked.

**Blocked by:** 01, 02, 03, 04, 05, 06, 07, 08, 09, 10 (all feature tickets).

**Status:** done

- [x] Browser end-to-end test: fresh save → tap egg → hatch → feed all Bottle Prompts → grown kitten wanders
- [x] Browser end-to-end test: complete each minigame once; the coin balance increases by one per completion
- [x] Browser end-to-end test: buy a Room Item, see it auto-placed, remove it, reload and confirm ownership persisted
- [x] Browser end-to-end test: buy and equip sunglasses in the Closet; the kitten wears them in the Room after reload
- [x] Browser end-to-end test: complete a Room Prompt and see the celebration
- [x] Manual/visual check: portrait phone layout and desktop layout both look right; no console errors
- [x] The full automated suite (engine + browser) passes from one command

## Comments

- Implemented via `npm run test:all` (engine suite + browser suite in one command). The playthrough test shortens the stage timers through a route-intercepted config so the whole story runs in seconds; the engine suite covers the shipped ranges.
- The suite caught a real bug, fixed here: the frame loop saved on a new Bottle Prompt but never re-rendered, so the prompt bubble never appeared on its own — a child would never see the "feed me" cue. The loop now re-renders on stage change and prompt change.
- The toy-hunt test dispatches clicks directly on the toy buttons because toys can spawn overlapping (#29 tracks fixing the placement itself).
- Save seeding uses one-shot init scripts: the game writes its save on startup and on unload, so storage changes made from inside the live page are overwritten immediately.
