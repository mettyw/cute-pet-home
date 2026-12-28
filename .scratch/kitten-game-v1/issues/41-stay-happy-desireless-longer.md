# 41: After fulfilling a desire, let the pet stay happy and desireless for longer

**What to build:** When a pet's desire is fulfilled (a snack craving fed, or an item desire satisfied), the pet currently goes super-happy for `superHappySeconds` (6s) and then reverts to neutral plus a cooldown before a new desire can appear. Make the pet stay happy and desireless for a noticeably longer period after fulfillment: extend the happy/super-happy duration and/or lengthen the desireless cooldown so the player enjoys the satisfied pet before the next craving arises.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] After a desire is fulfilled, the pet stays happy/super-happy longer than today
- [x] After a desire is fulfilled, the desireless cooldown before a new desire can appear is longer than today
- [x] The pet does not immediately get a new desire right after being satisfied
- [x] Config values (`superHappySeconds`, `veryHappySeconds`, `snackCravingCooldownSeconds`, `itemDesireCooldownSeconds`, or new dedicated values) tuned so the satisfied period feels meaningfully longer
- [x] Engine tests cover the extended happy/desireless period after desire fulfillment
- [x] Build and existing test suite pass with no regressions

## Comments

Done on branch `ticket/41-desireless-longer`. Raised `superHappySeconds` 6→10s and both cooldowns (`snackCravingCooldownSeconds`, `itemDesireCooldownSeconds`) 20→50s in `public/config/game.json` and all test configs. Added engine tests covering snack and item fulfillment: pet stays super-happy for the full window, no new desire appears before the cooldown elapses, and a new desire eventually appears afterwards. `tsc --noEmit`, `vitest run` (171 tests), and Playwright e2e (25 tests on port 5294) all pass.
