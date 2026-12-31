# Adding a Pet

How to add another **Pet** to the game. The codebase is already species-agnostic: a new
**Pet** is a **Pet Definition** in config plus its SVG assets. Use `GLOSSARY.md` for
vocabulary, and read `docs/art-style-guide.md` and `docs/pet-assets.md` before starting.

## Todos

1. **Add the Pet Definition to config.** In `public/config/game.json`, append an entry to
   `pets.list` with a stable `id`, `displayName` (`de` and `en`), `defaultNames`,
   `palettes` and `patterns` ID lists, `assets.sprite`, `assets.hatchling`,
   `assets.egg`, `assets.palettes`, and `eggPrice` (the egg's price in the shop in Coins;
   every shipped pet needs one so it stays purchasable when another pet is drawn as the
   random starter). Both lists are non-empty, duplicate-free lowercase kebab-case IDs
   (letters, digits, and single hyphens, starting with a letter; no colors or markup),
   with at least two palettes and at least two patterns including `plain`; the first
   palette is the species default and `plain` is the default pattern listed first. Do
   not change the `Config` type — `PetDefinition` already covers it. `defaultNames` are
   human-readable display strings (e.g. `Mimi`); when assigned, a name is stored as a
   normalised **Pet Name** — 1–16 lowercase letters `a–z` (umlauts spelled out, other
   non-letters dropped) — and rendered capitalised, so choose defaults that still read
   well after normalisation. Every default name must contain at least one letter so it
   normalises to a non-empty **Pet Name**; the config shape test enforces this.
   - Append the new definition at the end of `pets.list`: an **Exchange Code** identifies a
     **Pet** by its zero-based index in that list. The list holds at most 100 definitions,
     and each definition allows at most 8 palettes and 8 patterns (the **Exchange Code**
     format's capacity); the config shape test enforces these limits.
   - Done when `npm test -- test/config.test.ts` passes.

2. **Author the species palette definition asset.** Add
   `public/assets/<petId>-palettes.json` and point `assets.palettes` at it, mapping every
   configured palette ID to all seven coat roles (`furLight`, `furMid`, `furDark`,
   `bellyLight`, `bellyDark`, `marking`, `outline`) as valid hex colors, following the
   palette rules in `docs/art-style-guide.md` and the schema in `docs/pet-assets.md`.
   The first configured palette's colors are the species default look and match the SVG
   fallbacks.

3. **Create the Grown Pet sprite.** Add the SVG under `public/assets/` following
   `docs/art-style-guide.md` and the sprite contract in `docs/pet-assets.md`
   (`viewBox`, expressions, anchors, outfit overlay boxes, and coat art contract).
   Color coat areas through `var(--pet-<role>, <defaultPaletteColor>)` with the first
   palette's colors as fallbacks and keep structural colors fixed; add clipped, hidden
   marking layers for every configured non-plain pattern ID (palette `marking` role,
   inside the animated head/ear/tail/paw groups or on the static body, beneath face
   features/expression groups/outfit overlays, ids prefixed with the pet id), and leave
   `plain` without a layer.
   - **Species distinctiveness.** Each species keeps the shared anchor boxes but may vary
     ear shape and placement, head width, body shape, tail set and carriage, and any
     species-defining appendages (antlers, mane, horns, tusks, trunk) within those boxes.
     Species-defining features (the reindeer's antlers, the zebra's stripes and upright
     mane, the capybara's blunt snout and small ears, the kitten's pointed ears and
     whiskers) are part of the base art, not hidden behind a pattern layer — a `plain`
     coat must still read as that species. Do not copy a feature from one species onto
     another (cat whiskers on a reindeer, a mane on a kitten). Keep the shared eye anchors
     and expression groups, but vary brow shape, muzzle, nose, mouth line, and cheek
     structure per species so faces read differently at pet size.
   - Done when `npm test -- test/pet-asset.test.ts` passes (it covers every configured
     pet, including palettes, marking layers, outfit-overlay coverage, and unique ids).

4. **Create or reuse the Hatchling and Starter Egg.** Point `assets.hatchling` and
   `assets.egg` at new SVGs or reuse existing ones, following the hatchling and egg
   contract in `docs/pet-assets.md`. A new Hatchling uses the same palette roles with
   the default palette fallbacks and has clipped, hidden marking layers for every
   non-plain pattern inside `.hatch` beneath the eyes; the egg stays species-standard
   and is not coat-tinted.
   - Done when the egg and hatchling render for the new pet in the Room and the asset
     contract test passes for both.

5. **Set its egg price.** Set `eggPrice` so the pet's egg is sold in the shop's Eggs
   category for that many Coins. Every configured pet is eligible to be the random
   starting Pet on a fresh save, so every shipped pet needs an `eggPrice` to remain
   purchasable whether or not it was drawn and to allow additional copies. Buying an egg
   follows ADR-0010: any number of pets of one definition may exist, and only one pet at
   a time may be in the egg or Baby Stage. Every configured pet's sprite is loaded at
   startup in `src/main.ts` (`loadPetViews` → `PetView`) and rendered by `definitionId`
   in the Room and Closet.
   - Done when the pet appears in the Eggs category and is covered by a test.

6. **Update tests that pin the pet list.** Tests that pin the configured pet list, the
   first configured pet, or the starting pet's assets must be updated when a pet is added.
   - Done when `npm run test:all` passes.

7. **Update docs if the new pet is a reference example.** Add it to
   `docs/art-style-guide.md` only if it should be cited as an example; the shared
   constraints are already documented.

## Guidelines

- Use the glossary's vocabulary: **Pet**, **Pet Name**, **Pet Definition**, **Grown Pet**,
  **Hatchling**, **Starter Egg**, **Coat**, **Pet Exchange**.
- Respect ADR-0002 (config-driven content), ADR-0003 (layered SVG assets), ADR-0015
  (dynamic center-relative Room layout and coordinates; supersedes ADR-0004's
  fixed-canvas horizontal scheme), ADR-0006 (versioned save migration), and ADR-0007
  (i18n key table).
- Resolve each **Pet**'s assets through its **Pet Definition** (`resolvePet` /
  `petDefinition`); never hard-code a pet asset path. The palette definition asset path
  is `assets.palettes` (conventionally `assets/<petId>-palettes.json`), and the loader
  fetches that configured path.
- Every configured palette ID needs all seven role colors in that species' palette
  asset and every configured non-plain pattern ID needs clipped, hidden marking layers
  in both the Grown Pet sprite and the Hatchling; `plain` has no marking layer. Palette
  artwork is animal-appropriate (no blue cat), with darker-shade outlines and readable
  marking contrast — see `docs/art-style-guide.md`.
- Reference palette roles through `var(--pet-<role>, <default palette color>)`, keep
  structural colors fixed, inherit/hide marking layers through `.coat-pattern`, and give
  every new SVG id (gradients, clips, pattern layers) a per-pet prefix so all inlined
  pet assets stay collision-free globally (existing grown gradient ids referenced by
  tests stay as-is); `test/pet-asset.test.ts` enforces the contract. Add a
  `[data-pattern='<patternId>'] .coat-pattern-<patternId> { display: inline; }` reveal
  selector to `src/style.css` for each new non-plain pattern ID.
- Keep the engine species-agnostic: no per-pet branching in game rules. Walkable bounds,
  interaction spots, desires, expressions, and stage rules are shared.
- Do not add per-pet anchors or outfit scaling; `docs/pet-assets.md` defines the shared
  contract tested by `test/pet-asset.test.ts`.
- Use generic pet vocabulary for test ids, CSS classes, and i18n keys; the species name
  lives in the **Pet Definition**'s `displayName`.
- A fresh save draws its starting **Pet** at random from `pets.list`. The save stores
  one entry per individual **Pet** (`state.pets[]`) with a unique **Pet ID** and its
  `definitionId`; unknown or missing definition ids fall back to the first configured
  **Pet** (the kitten). Adding a pet to existing saves does not require a save version
  bump.
- Do not add new pet-specific gameplay (stats, diets, growth timings) unless the spec
  asks for it.
