# 02: Config-driven pet definitions with active pet in engine, save, and UI

**What to build:** The game config lists the available **Pets** — each with a stable id, localized display names (German and English), default names, and asset references for its **Grown Pet** sprite, **Hatchling**, and **Starter Egg** — plus the configured starting **Pet** (the kitten). Engine state and the save carry the active pet id; the save version is bumped and a migration fills the pet id with the starting **Pet** for older saves, while unknown or missing pet ids fall back to the starting **Pet**. The host loads the active **Pet**'s assets at startup instead of hard-coding kitten asset paths. The **Room** and **Closet** render the active **Pet**'s sprite, default names and the debug grow-up action use the active **Pet**'s name pool, and the kitten remains the only configured **Pet** and the starting **Pet**.

**Blocked by:** 01 (Rename kitten-specific vocabulary to generic pet vocabulary)

**Status:** ready-for-agent

- [ ] The config has a pets section with each pet's id, localized display names, default names, and sprite/hatchling/egg asset references, plus a configured starting pet id
- [ ] The kitten is the only configured pet and the starting pet
- [ ] Engine state carries the active pet id and exposes a helper to resolve the active pet definition with fallback to the starting pet
- [ ] The save stores the active pet id with a version bump; a v2 save migrates to the kitten; unknown or missing pet ids fall back to the starting pet
- [ ] A fresh save starts with the configured starting pet
- [ ] The host loads the active pet's sprite, hatchling, and egg assets from the pet definition at startup
- [ ] The Room and Closet render the active pet's sprite and the Hatchling/Starter Egg use the active pet's assets
- [ ] Default names and the debug grow-up action pick from the active pet's default names
- [ ] The config shape test requires the pets section and validates each pet definition
- [ ] Engine tests cover fresh-save starting pet, v2 migration to kitten, unknown-id fallback, default names from the active pet, and changing the configured starting pet
- [ ] An end-to-end test proves the Room and Closet render the active pet's sprite and the default pet is still the kitten
- [ ] Build, typecheck, and existing test suite pass with no regressions

## Comments

- Spec delta (2026-12-28): update **Pet definitions in config**, **Species-agnostic engine**, **Save schema and migration**, and **Asset loading** in `.scratch/multi-pet-prep/spec.md` if any detail changes during implementation.
