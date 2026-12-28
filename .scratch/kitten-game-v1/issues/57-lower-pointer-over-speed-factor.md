# 57: Lower the pointer-over slowdown factor to 0.4

**What to build:** Change `pointerOverSpeedFactor` from 0.75 to 0.4 so a Pet moves 60% slower (not 25% slower) while the mouse pointer or a finger is over it. Update the living spec and tests accordingly.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] `public/config/game.json` sets `pet.pointerOverSpeedFactor` to 0.4
- [x] Test config fixtures and the config shape test use 0.4
- [x] Unit tests assert the pointer-over speed is 40% of the configured wander speed (60% slower)
- [x] E2E hover test asserts the hovered Pet moves at ~40% speed and non-hovered Pets stay at full speed
- [x] Living spec updated

## Comments

Implemented: `pointerOverSpeedFactor` is 0.4 in `public/config/game.json`; `effectiveWanderSpeed` in `src/engine/pet.ts` needed no code change (it multiplies by the configured factor). Updated all `Config` fixtures, the config shape test (`test/config.test.ts`), the engine speed test (`test/pet.test.ts`), and the hover e2e test (`test/e2e/game.spec.ts`). Typecheck, 252 unit tests, build, and 59 e2e tests pass.
- Spec delta (2026-12-28): update **Pet behavior** in `.scratch/kitten-game-v1/spec.md` (pointer-over slowdown is 60% / factor 0.4, not 25% / 0.75).
