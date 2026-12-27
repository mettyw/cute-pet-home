# 22: Debug menu triggered by HTTP GET parameter

**What to build:** Add a debug menu to the game that is only shown when an HTTP GET parameter is present (e.g. `?debug`). The menu provides developer cheat actions: add 5 coins, reset the whole game, instantly hatch the egg, and reset purchases (owned items / placed furniture / equipped outfits). The menu must not appear in normal play and must not affect the save unless a debug action is used.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Debug menu appears only when the debug GET parameter is present in the URL
- [ ] "Add 5 coins" action increases the coin balance by 5 and persists
- [ ] "Reset game" action clears the save and restarts from a fresh egg
- [ ] "Instant hatch" action advances the egg stage directly to hatchling
- [ ] "Purchase reset" action clears owned items, placed furniture, and equipped outfits (refunding nothing)
- [ ] Debug menu is hidden when the parameter is absent; no UI trace in normal play
- [ ] Engine tests cover each debug action's effect on state
- [ ] Build and existing test suite pass with no regressions

## Comments
