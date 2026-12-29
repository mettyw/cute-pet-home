# Adding a Pet

How to add another **Pet** to the game. The codebase is already species-agnostic: a new
**Pet** is a **Pet Definition** in config plus its SVG assets. Use `GLOSSARY.md` for
vocabulary, and read `docs/art-style-guide.md` and `docs/pet-assets.md` before starting.

## Todos

1. **Add the Pet Definition to config.** In `public/config/game.json`, append an entry to
   `pets.list` with a stable `id`, `displayName` (`de` and `en`), `defaultNames`,
   `assets.sprite`, `assets.hatchling`, `assets.egg`, and `eggPrice` (the egg's price in
   the shop in Coins; every shipped pet needs one so it stays purchasable when another
   pet is drawn as the random starter). Do not change the `Config` type —
   `PetDefinition` already covers it.
   - Done when `npm test -- test/config.test.ts` passes.

2. **Create the Grown Pet sprite.** Add the SVG under `public/assets/` following
   `docs/art-style-guide.md` and the sprite contract in `docs/pet-assets.md`
   (`viewBox`, expressions, anchors, and outfit overlay boxes).
   - Done when `npm test -- test/pet-asset.test.ts` passes (it covers every configured
     pet, including the outfit-overlay check).

3. **Create or reuse the Hatchling and Starter Egg.** Point `assets.hatchling` and
   `assets.egg` at new SVGs or reuse existing ones, following the hatchling and egg
   contract in `docs/pet-assets.md`.
   - Done when the egg and hatchling render for the new pet in the Room and the asset
     contract test passes for both.

4. **Set its egg price.** Set `eggPrice` so the pet's egg is sold in the shop's Eggs
   category for that many Coins. Every configured pet is eligible to be the random
   starting Pet on a fresh save, so every shipped pet needs an `eggPrice` to remain
   purchasable when it was not drawn. Buying an egg follows ADR-0010: each pet exists at
   most once, and only one pet at a time may be in the egg or Baby Stage. Every
   configured pet's sprite is loaded at startup in `src/main.ts` (`loadPetViews` →
   `PetView`) and rendered by id in the Room, Closet, and HUD.
   - Done when the pet appears in the Eggs category and is covered by a test.

5. **Update tests that pin the pet list.** Tests that pin the configured pet list, the
   first configured pet, or the starting pet's assets must be updated when a pet is added.
   - Done when `npm run test:all` passes.

6. **Update docs if the new pet is a reference example.** Add it to
   `docs/art-style-guide.md` only if it should be cited as an example; the shared
   constraints are already documented.

## Guidelines

- Use the glossary's vocabulary: **Pet**, **Pet Definition**, **Grown Pet**,
  **Hatchling**, **Starter Egg**.
- Respect ADR-0002 (config-driven content), ADR-0003 (layered SVG assets), ADR-0014
  (dynamic center-relative Room layout and coordinates; supersedes ADR-0004's
  fixed-canvas horizontal scheme), ADR-0006 (versioned save migration), and ADR-0007
  (i18n key table).
- Resolve each **Pet**'s assets through its **Pet Definition** (`resolvePet` /
  `petDefinition`); never hard-code a pet asset path.
- Keep the engine species-agnostic: no per-pet branching in game rules. Walkable bounds,
  interaction spots, desires, expressions, and stage rules are shared.
- Do not add per-pet anchors or outfit scaling; `docs/pet-assets.md` defines the shared
  contract tested by `test/pet-asset.test.ts`.
- Use generic pet vocabulary for test ids, CSS classes, and i18n keys; the species name
  lives in the **Pet Definition**'s `displayName`.
- A fresh save draws its starting **Pet** at random from `pets.list`. The save stores
  one entry per **Pet** (`state.pets[]`); unknown or missing ids fall back to the first
  configured **Pet** (the kitten). Adding a pet to existing saves does not require a
  save version bump.
- Do not add new pet-specific gameplay (stats, diets, growth timings) unless the spec
  asks for it.
