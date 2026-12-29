# 01: Add the reindeer Pet

**What to build:** Add the reindeer as a third **Pet Definition** with its **Grown Pet** sprite, **Hatchling**, and egg. Its egg is sold in the shop's *Eggs* category for 5 **Coins**. The reindeer hatches, grows up, and lives in the **Room** with the kitten and capybara under the existing species-agnostic rules, and every existing outfit fits it. Add browser coverage for buying, hatching, growing up, and dressing the reindeer, and update existing tests that pin the configured pet list or assume the capybara is the only purchasable egg.

**Spec:** `.scratch/reindeer-pet/spec.md` — **Solution**, **Implementation Decisions**, **Testing Decisions**. Spec delta in `.scratch/kitten-game-v1/spec.md`: **Solution**, **User Stories**, **Out of Scope**.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] The reindeer **Pet Definition** exists with id `reindeer`, localized display names (`Rentier` / `Reindeer`), default names, `eggPrice: 5`, and sprite/hatchling/egg asset paths
- [x] The **Grown Pet** sprite, **Hatchling**, and egg SVGs follow `docs/art-style-guide.md` and `docs/pet-assets.md` and pass the asset contract for the new pet
- [x] The sprite uses `rd-`-prefixed gradient ids so inlined **Pet** sprites never collide
- [x] The reindeer egg is listed in the shop's *Eggs* category, can be bought for 5 **Coins**, and obeys the existing duplicate / one-growing-**Pet** / affordability rules
- [x] The bought reindeer egg hatches and grows into a `data-pet="reindeer"` **Grown Pet** that coexists with the kitten and capybara and survives reload
- [x] A browser e2e test covers buying the reindeer egg, hatching and growing the reindeer, its own sprite and name chip, its own closet/outfit, and reload persistence
- [x] Existing e2e tests that pin the pet list or assume the capybara is the only purchasable egg are updated for the reindeer
- [x] The main game spec sections listed under **Spec delta** are updated in the same commit
- [x] `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass

## Comments

- 2026-12-29: Implemented. Added the `reindeer` Pet Definition (`Rentier` / `Reindeer`, default names Maple/Snowy/Pine/Clover/Juniper/Cocoa, `eggPrice: 5`, and sprite/hatchling/egg asset paths) plus `reindeer.svg`, `reindeer-hatchling.svg`, and `reindeer-egg.svg` with `rd-`-prefixed gradient ids. Updated `.scratch/kitten-game-v1/spec.md` **Solution**, **User Stories** (stories 75–100), and **Out of Scope**. Updated the e2e tests that pinned the pet list or assumed the capybara was the only egg, and added an e2e test covering buying the reindeer egg for 5 Coins, hatching/feeding/growing it, its own sprite and name chip beside the kitten and capybara, its own Closet outfit purchase/equip, and reload persistence. Also refreshed the stale `.pet-wrap` `cqw` assertion in `test/pet-asset.test.ts` to match `var(--pet-size)` after ticket 52. Verified `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass.
- 2026-12-29: Code-review fixes. Redesigned the reindeer tail path and cream tip puff to follow the shared tail box like `kitten.svg`, so the tip clears the head and stays visible near (100,52); added a `pet-asset.test.ts` contract assertion that the tail tip clears the head and body. Marked `.scratch/reindeer-pet/spec.md` as `implemented`. Strengthened the reindeer e2e test to park the reindeer with `pet.wanderSpeed = 0`, verify the persisted save position, capture its name, and assert the name, outfit, and saved position survive reload; the test now derives the reindeer egg/hatchling asset paths from its Pet Definition. Refreshed the `.pet-wrap` cookie-size test title/comment to describe the `--pet-size` mechanism on mobile and desktop.
- 2026-12-29: Second code-review fixes. Updated the reindeer e2e test to capture the hatch naming prompt, assert its message and default name, accept a chosen name, and verify the HUD chip, saved name, and reload persistence reflect it. Replaced stale `docs/layout-scheme.md` asset references with `docs/pet-assets.md`, documented the tail-tip visibility contract in `docs/pet-assets.md`, and restored the munching-cookie test title to match `main`.
