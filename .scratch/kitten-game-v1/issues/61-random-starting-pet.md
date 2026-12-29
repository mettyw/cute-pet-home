# 61: Random starting Pet from all available pets

**What to build:** Make a fresh save choose its starting **Pet** at random from all configured **Pets** instead of the fixed kitten, and make every pet egg purchasable so the pets not drawn as starter (including the kitten) can still be obtained.

**Spec:** `.scratch/kitten-game-v1/spec.md` — **Solution**, **User Stories**, **Implementation Decisions** (*Economy*, *Persistence*), **Testing Decisions**, **Out of Scope**.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] A fresh save draws its starting **Pet** uniformly at random from all configured **Pets**
- [x] `pets.startingPetId` is removed from config and the `Config` type
- [x] Every configured **Pet Definition** has an `eggPrice`; the shop sells all unowned pet eggs (including the kitten) and hides the owned starter
- [x] The drawn starting **Pet** is stored in the save and not redrawn on reload; v2 migration and unknown/missing pet ids fall back to the first configured **Pet**
- [x] Engine tests cover the random draw, persistence, and deterministic fallback; config tests cover all pets being priced
- [x] A browser e2e test covers a random non-kitten starter showing its egg and hiding its shop egg while offering the kitten egg
- [x] The main game spec sections above are updated in the same commit
- [x] `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass

## Comments

- 2026-12-29: Implemented. Added `pickStartingPet`/`fallbackPet` in `src/engine/pet.ts`, removed `startingPetId` from `public/config/game.json` and `PetsConfig`, gave the kitten `eggPrice: 5`, and updated fresh-save, migration, and fallback paths. Updated config, engine, shop, pet, and e2e tests; e2e helpers pin only the first draw to the kitten unless a test passes `starterRandom`, and the new e2e test verifies a capybara starter with kitten and reindeer eggs for sale. Added ADR-0013 and updated the glossary, adding-a-pet guide, and main spec. Spec sections changed: **Solution**, **User Stories** (101–102), **Implementation Decisions** (*Economy*, *Persistence*), **Testing Decisions**, **Out of Scope**.
- 2026-12-29: Code-review fixes. Aligned `adding-a-pet.md` and ADR-0013 on every shipped pet needing `eggPrice` while keeping the optional-field rule from ADR-0010; made the two-pet `pet.test.ts` fixture start deterministically from a kitten-only config; extracted the shared e2e first-draw pinning script so `starterRandom` pins only the starting-pet draw; scoped the shop test random mock to engine creation so range draws still sample real randomness.
