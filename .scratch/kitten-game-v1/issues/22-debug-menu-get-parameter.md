# 22: Debug menu triggered by HTTP GET parameter

**What to build:** Add a debug menu to the game that is only shown when an HTTP GET parameter is present (e.g. `?debug`). The menu provides developer cheat actions: add 5 coins, reset the whole game, instantly hatch the egg, and reset purchases (owned items / placed furniture / equipped outfits). The menu must not appear in normal play and must not affect the save unless a debug action is used.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Debug menu appears only when the debug GET parameter is present in the URL
- [x] "Add 5 coins" action increases the coin balance by 5 and persists
- [x] "Reset game" action clears the save and restarts from a fresh egg
- [x] "Instant hatch" action advances the egg stage directly to hatchling
- [x] "Purchase reset" action clears owned items, placed furniture, and equipped outfits (refunding nothing)
- [x] Debug menu is hidden when the parameter is absent; no UI trace in normal play
- [x] Engine tests cover each debug action's effect on state
- [x] Build and existing test suite pass with no regressions

## Comments

Implemented: `src/engine/debug.ts` (`isDebugEnabled`, `addDebugCoins`, `instantHatch`, `resetPurchases`, `resetGame`) and `src/ui/debug.ts` rendered into a `#debug` container only when `?debug` is present (the container is removed otherwise). Actions persist through the normal save path; reset game also clears transient UI state (wander target, catalog/closet views). Engine tests in `test/debug.test.ts`; e2e tests cover visibility, coin add, instant hatch, reset game and purchase reset.

- Update: added a "Grow up immediately" debug action that advances the pet straight to the grown stage with a default name.
