# 56: Slow pet wandering by 15% and slow another 25% while the pointer is over a pet

**What to build:** Pets wander 15% slower than the current configured speed (8 room-%/s → 6.8), and while the mouse pointer or a finger is over a Pet, that Pet moves another 25% slower (factor 0.75) so it is easier to catch. Update the living specs accordingly.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] `public/config/game.json` and `Config` add a config-driven pointer-over slowdown factor (0.75) and reduce `wanderSpeed` to 6.8 (15% slower than 8)
- [x] `effectiveWanderSpeed(config, pointerOver)` applies the slowdown while a pointer is over the Pet
- [x] The host tracks mouse and touch pointer position and slows only the Pet under the pointer, including while it walks beneath a stationary mouse
- [x] Unit tests cover the effective speeds and config tuning
- [x] E2E test asserts a pet moves ~25% slower while the mouse is over it and returns to full speed after the pointer leaves
- [x] Living spec updated

## Comments

Implemented: `wanderSpeed` is 6.8 and `pointerOverSpeedFactor` is 0.75 in `public/config/game.json` / `Config`; `effectiveWanderSpeed(config, pointerOver)` in `src/engine/pet.ts` multiplies the configured speed by the pointer-over factor; `src/main.ts` tracks active pointer positions (mouse/pen hover and touch contact) and hit-tests the topmost element each frame to slow every Pet under a pointer. Config fixtures and the config shape test include the new factor; `test/pet.test.ts` covers both speeds; `test/e2e/game.spec.ts` measures free vs hovered vs free-again speed across two pets (only the hovered Pet slows) and verifies a Pet returns to full speed after a finger drops it.
- Spec delta (2026-12-28): update **Pet behavior** and **Configuration** in `.scratch/kitten-game-v1/spec.md`, add user story 74, and note the pointer-over slowdown under **Testing Decisions**.
