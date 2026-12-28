# Adding a Pet

How to add another **Pet** to the game. The codebase is already species-agnostic: a new
**Pet** is a **Pet Definition** in config plus its SVG assets. Read `GLOSSARY.md`,
`docs/art-style-guide.md`, and `docs/layout-scheme.md` before starting.

## Todos

1. **Add the Pet Definition to config.** In `public/config/game.json`, append an entry to
   `pets.list` with a stable `id`, `displayName` (`de` and `en`), `defaultNames`, and
   `assets.sprite`, `assets.hatchling`, `assets.egg`, and optionally `eggPrice` (the
   egg's price in the shop; omit it for a pet that is not for sale). Do not change the
   `Config` type — `PetDefinition` already covers it.
   - Done when `npm test` passes the config shape test (`test/config.test.ts`).

2. **Create the Grown Pet sprite.** Add the SVG under `public/assets/` following
   `docs/art-style-guide.md` and the shared constraints in `docs/layout-scheme.md`:
   `viewBox="0 0 120 120"`, required classes (`.tail`, `.paw-l`, `.paw-r`, `.ear-l`,
   `.ear-r`, `.eye`, `.face.face-neutral`, `.face.face-happy`, `.face.face-very-happy`,
   `.face.face-super-happy`), the anchor boxes and sizes for eyes, paws, tail, head,
   body, and ears, the happy/very-happy/super-happy eye lines, the super-happy
   sparkles/blush, and the tail on the right side. Keep the anchors identical to the
   kitten so every outfit overlay fits.
   - Done when `test/pet-asset.test.ts` passes for the new pet (it iterates over every
     configured pet automatically, including the outfit-overlay coverage check).

3. **Create or reuse the Hatchling and Starter Egg.** Point `assets.hatchling` and
   `assets.egg` at new SVGs or reuse the existing ones. A new hatchling keeps the
   `viewBox="0 0 120 120"`, `.hatch` group, and `.eye` groups; a new egg keeps
   `viewBox="0 0 100 120"`, `.egg-body`, and `.cracks.cracks-1` … `.cracks-6`.
   - Done when the egg and hatchling render for the new pet in the Room and the asset
     contract test passes for both.

4. **Decide how the player gets the pet.** Set `eggPrice` so the pet's egg is sold in
   the shop's Eggs category for that many Coins, or leave it unset for a pet that is only
   reachable as `pets.startingPetId`. Buying an egg follows ADR-0010: each pet exists at
   most once, and only one pet at a time may be in the egg or Baby Stage. Every
   configured pet's sprite is loaded at startup in `src/main.ts` (`loadPetViews` →
   `PetView`) and rendered by id in the Room, Closet, and HUD.
   - Done when the chosen path is implemented and covered by a test.

5. **Update tests that pin the pet list.** Tests that pin the configured pet list or the
   starting pet's assets must be updated when a pet is added.
   - Done when `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e`
     all pass.

6. **Update docs if the new pet is a reference example.** Add it to
   `docs/layout-scheme.md` / `docs/art-style-guide.md` only if it should be cited as an
   example; the shared constraints are already documented.

## Guidelines

- Use the glossary's vocabulary: **Pet**, **Pet Definition**, **Grown Pet**,
  **Hatchling**, **Starter Egg**.
- Respect ADR-0002 (config-driven content), ADR-0003 (layered SVG assets), ADR-0004
  (room-percentage coordinates), ADR-0006 (versioned save migration), and ADR-0007
  (i18n key table).
- Resolve each **Pet**'s assets through its **Pet Definition** (`resolvePet` /
  `petDefinition`); never hard-code a pet asset path.
- Keep the engine species-agnostic: no per-pet branching in game rules. Walkable bounds,
  interaction spots, desires, expressions, and stage rules are shared.
- Keep the shared layout constraints: all **Pets** use the same sprite box, anchors, and
  outfit overlay positions. Do not add per-pet anchors or outfit scaling. The asset
  contract test checks anchor sizes, ear boxes, eye lines, super-happy face anchors,
  hatchling/egg structure, and that every outfit overlay covers its anchor on every
  configured pet.
- Use generic pet vocabulary for test ids, CSS classes, and i18n keys; the species name
  lives in the **Pet Definition**'s `displayName`.
- The save stores one entry per **Pet** (`state.pets[]`); unknown or missing ids fall
  back to the starting **Pet**. Adding a pet to existing saves does not require a save
  version bump.
- Do not add new pet-specific gameplay (stats, diets, growth timings) unless the spec
  asks for it.
