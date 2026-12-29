# 01: Add the reindeer Pet

**What to build:** Add the reindeer as a third **Pet Definition** with its **Grown Pet** sprite, **Hatchling**, and egg. Its egg is sold in the shop's *Eggs* category for 5 **Coins**. The reindeer hatches, grows up, and lives in the **Room** with the kitten and capybara under the existing species-agnostic rules, and every existing outfit fits it. Add browser coverage for buying, hatching, growing up, and dressing the reindeer, and update existing tests that pin the configured pet list or assume the capybara is the only purchasable egg.

**Spec:** `.scratch/reindeer-pet/spec.md` — **Solution**, **Implementation Decisions**, **Testing Decisions**. Spec delta in `.scratch/kitten-game-v1/spec.md`: **Solution**, **User Stories**, **Out of Scope**.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] The reindeer **Pet Definition** exists with id `reindeer`, localized display names (`Rentier` / `Reindeer`), default names, `eggPrice: 5`, and sprite/hatchling/egg asset paths
- [ ] The **Grown Pet** sprite, **Hatchling**, and egg SVGs follow `docs/art-style-guide.md` and `docs/layout-scheme.md` and pass the asset contract for the new pet
- [ ] The sprite uses `rd-`-prefixed gradient ids so inlined **Pet** sprites never collide
- [ ] The reindeer egg is listed in the shop's *Eggs* category, can be bought for 5 **Coins**, and obeys the existing duplicate / one-growing-**Pet** / affordability rules
- [ ] The bought reindeer egg hatches and grows into a `data-pet="reindeer"` **Grown Pet** that coexists with the kitten and capybara and survives reload
- [ ] A browser e2e test covers buying the reindeer egg, hatching and growing the reindeer, its own sprite and name chip, its own closet/outfit, and reload persistence
- [ ] Existing e2e tests that pin the pet list or assume the capybara is the only purchasable egg are updated for the reindeer
- [ ] The main game spec sections listed under **Spec delta** are updated in the same commit
- [ ] `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass

## Comments
