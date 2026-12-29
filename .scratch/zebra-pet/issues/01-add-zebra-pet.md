# 01: Add the zebra Pet

**What to build:** Add the zebra as a fourth **Pet Definition** with its **Grown Pet** sprite, **Hatchling**, egg, and palette definition asset. Its egg is sold in the shop's *Eggs* category for 5 **Coins**. The zebra hatches, grows up, and lives in the **Room** with the other **Pets** under the existing species-agnostic rules, every existing outfit fits it, and its **Coat** draws from zebra palettes (`snow`, `savanna`, `dusk`, `dun`) and patterns (`plain`, `stripes`, `socks`, `dorsal`). Add browser coverage for buying, hatching, growing up, and dressing the zebra, and update existing tests that pin the configured pet list or assume the reindeer egg is the last purchasable egg.

**Spec:** `.scratch/zebra-pet/spec.md` — **Solution**, **Implementation Decisions**, **Testing Decisions**. Spec delta in `.scratch/kitten-game-v1/spec.md`: **Solution**, **User Stories**, **Configuration**, **Out of Scope**.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] The zebra **Pet Definition** exists with id `zebra`, localized display names (`Zebra` / `Zebra`), default names, `eggPrice: 5`, palettes, patterns, and sprite/hatchling/egg/palette asset paths
- [x] The **Grown Pet** sprite, **Hatchling**, and egg SVGs follow `docs/art-style-guide.md` and `docs/pet-assets.md` and pass the asset contract for the new pet
- [x] The palette definition asset maps every configured palette to all seven roles with animal-appropriate colors and readable marking contrast
- [x] Every configured non-plain pattern has clipped, hidden marking layers in both the **Grown Pet** and **Hatchling**, with `zebra-`-prefixed pattern/clip ids and `zb-`-prefixed gradient ids
- [x] `src/style.css` reveals the new `stripes` and `dorsal` pattern layers
- [x] The zebra egg is listed in the shop's *Eggs* category, can be bought for 5 **Coins**, and obeys the existing duplicate / one-growing-**Pet** / affordability rules
- [x] The bought zebra egg hatches and grows into a `data-pet="zebra"` **Grown Pet** that coexists with the other **Pets** and survives reload
- [x] A browser e2e test covers buying the zebra egg, hatching and growing the zebra, its own sprite and name chip, its own closet/outfit, and reload persistence
- [x] Existing e2e tests that pin the pet list or assume the reindeer egg was the last purchasable egg are updated for the zebra
- [x] The main game spec sections listed under **Spec delta** are updated in the same commit
- [x] `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass

## Comments

- 2026-12-29: Implemented. Added the `zebra` Pet Definition (`Zebra` / `Zebra`, default names Ziggy/Zara/Zuri/Stella/Pepper/Domino, `eggPrice: 5`, palettes `snow`/`savanna`/`dusk`/`dun`, patterns `plain`/`stripes`/`socks`/`dorsal`, and sprite/hatchling/egg/palette asset paths) plus `zebra.svg`, `zebra-hatchling.svg`, `zebra-egg.svg`, and `zebra-palettes.json`. Added `stripes` and `dorsal` reveal selectors to `src/style.css`. Updated `.scratch/kitten-game-v1/spec.md` **Solution**, **User Stories** (story 111 and stories 153–178), **Configuration**, and **Out of Scope**, plus the art style guide palette examples and the pet asset contract pattern list. Updated e2e tests that pin the pet list or assumed the reindeer egg emptied the Eggs category, and added an e2e test covering buying the zebra egg, hatching/feeding/growing it, its own sprite and name chip beside the other Pets, its own Closet outfit purchase/equip, and reload persistence. Verified `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass.
- 2026-12-29: Code-review fix. Changed the zebra e2e test's chosen name from `Ziggy` (which is also one of the zebra's default names) to `Zebedee`, so the persistence assertion proves the accepted rename rather than a default. Re-ran typecheck and the zebra e2e test.
- 2026-12-29: Rebased onto `main` after the dynamic Room layout revision. Resolved the `kitten-game-v1/spec.md` conflict by keeping the new center-relative room wording and adding the zebra pet list, color-theme story, shipped-animals entry, and Out of Scope update. Adapted the zebra e2e test to the new room-layout conventions: center-relative cqw seed positions (`capybara` at `-20`, `reindeer` at `20`) and parking via `dragPetToCqw` plus `__roomTest.petRoomPosition`. Verified the full suite with `npm run test:all`.
