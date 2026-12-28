# 02: Config-driven pet definitions with active pet in engine, save, and UI

**What to build:** The game config lists the available **Pets** — each with a stable id, localized display names (German and English), default names, and asset references for its **Grown Pet** sprite, **Hatchling**, and **Starter Egg** — plus the configured starting **Pet** (the kitten). Engine state and the save carry the active pet id; the save version is bumped and a migration fills the pet id with the starting **Pet** for older saves, while unknown or missing pet ids fall back to the starting **Pet**. The host loads the active **Pet**'s assets at startup instead of hard-coding kitten asset paths. The **Room** and **Closet** render the active **Pet**'s sprite, default names and the debug grow-up action use the active **Pet**'s name pool, and the kitten remains the only configured **Pet** and the starting **Pet**.

**Blocked by:** 01 (Rename kitten-specific vocabulary to generic pet vocabulary)

**Status:** done

- [x] The config has a pets section with each pet's id, localized display names, default names, and sprite/hatchling/egg asset references, plus a configured starting pet id
- [x] The kitten is the only configured pet and the starting pet
- [x] Engine state carries the active pet id and exposes a helper to resolve the active pet definition with fallback to the starting pet
- [x] The save stores the active pet id with a version bump; a v2 save migrates to the kitten; unknown or missing pet ids fall back to the starting pet
- [x] A fresh save starts with the configured starting pet
- [x] The host loads the active pet's sprite, hatchling, and egg assets from the pet definition at startup
- [x] The Room and Closet render the active pet's sprite and the Hatchling/Starter Egg use the active pet's assets
- [x] Default names and the debug grow-up action pick from the active pet's default names
- [x] The config shape test requires the pets section and validates each pet definition
- [x] Engine tests cover fresh-save starting pet, v2 migration to kitten, unknown-id fallback, default names from the active pet, and changing the configured starting pet
- [x] An end-to-end test proves the Room and Closet render the active pet's sprite and the default pet is still the kitten
- [x] Build, typecheck, and existing test suite pass with no regressions

## Comments

- Spec delta (2026-12-28): update **Pet definitions in config**, **Species-agnostic engine**, **Save schema and migration**, and **Asset loading** in `.scratch/multi-pet-prep/spec.md` if any detail changes during implementation.

- Implementation note (2026-12-28): Added `pets: { startingPetId, list }` to `public/config/game.json` and `Config` (`PetDefinition` with `id`, `displayName.de/en`, `defaultNames`, `assets.sprite/hatchling/egg`); removed `pet.defaultNames`. Engine state and save carry `petId`; save version bumped to 3 with v2 migration filling the starting pet; `loadSave(storage, config)` takes config. Added `resolvePet`/`activePet` helpers and made `pickDefaultName(config, state)` use the active pet's names. Host loads the active pet's sprite at startup and passes its assets to the Room for egg/hatchling; Room and Closet render the active pet sprite. Updated all Config fixtures, config shape test, engine tests (fresh save, v2 migration, unknown-id fallback, active-pet default names, changed starting pet), and added e2e tests for the default kitten, active pet sprite in Room/Closet, and active pet egg/hatchling assets. Typecheck, unit tests (188), build, and e2e tests (33) pass.
