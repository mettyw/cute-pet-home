# Spec: Prepare the codebase for multiple pets

**Status:** implemented

> This spec prepares the game for additional **Pets**. The kitten remains the only
> shipped **Pet** and the starting **Pet**; no new pet artwork or pet-selection UI is
> part of this work. Every ticket that changes behaviour must name the spec section it
> changes and ship the spec update in the same commit (see
> `docs/agents/issue-tracker.md`).

## Problem Statement

The game currently assumes the **Pet** is always a kitten. The sprite, hatchling, egg,
default names, UI labels, test ids, CSS class names, and asset tests are all hard-coded
to the kitten. Adding a second **Pet** later would require touching engine, save,
rendering, styling, localization, and tests in many places, and the layout constraints
that keep outfits and animations aligned are only documented for the kitten.

The developer wants the codebase prepared so that adding a new **Pet** is a content
change — a new pet definition in config plus its SVG assets — while every **Pet** keeps
the same layout constraints (sprite box, anchors, expression groups, outfit overlay
positions) so existing outfits, animations, and interactions continue to work.

## Solution

Introduce **Pet** definitions as config-driven content. The config lists the available
**Pets**, each with its id, localized display name, default names, and asset references
for its **Grown Pet** sprite, **Hatchling**, and **Starter Egg**. The game starts with a
configured starting **Pet** (the kitten) and stores the active pet id in the save.

All pet-facing code becomes species-agnostic: engine state carries the active pet id,
the UI renders whichever pet is active, and generic UI strings, test ids, and CSS class
names use "pet" vocabulary instead of "kitten". The kitten's own localized name stays
"Kätzchen"/"Kitten" where the pet is named, while generic labels use neutral pet terms.

The shared layout constraints (sprite box, required SVG classes, anchor boxes, outfit
overlay positions) are documented once and enforced by an asset contract test that
iterates over every configured **Pet**, so a future pet's artwork is validated against
the same constraints automatically.

## User Stories

1. As a developer, I want the available **Pets** defined in the game config, so that adding a new **Pet** is a content edit rather than a code change.
2. As a developer, I want each **Pet** definition to reference its **Grown Pet** sprite, **Hatchling**, and **Starter Egg** assets, so that a new **Pet** can bring its own graphics.
3. As a developer, I want each **Pet** definition to carry its own default names, so that a new **Pet** gets species-appropriate suggested names.
4. As a developer, I want each **Pet** definition to carry its localized display name, so that UI text can name the active **Pet** correctly in German and English.
5. As a developer, I want a configured starting **Pet** (the kitten), so that a fresh save always begins with the kitten.
6. As a player, I want my existing save to keep my kitten after the update, so that I do not lose my **Pet** or progress.
7. As a player, I want a fresh save to start with the kitten as before, so that the current game experience is unchanged.
8. As a player, I want the **Room** and **Closet** to render the active **Pet**'s sprite, so that a future **Pet** looks right everywhere the **Pet** appears.
9. As a player, I want the **Hatchling** and **Starter Egg** to use the active **Pet**'s assets, so that a future **Pet**'s opening sequence uses its own graphics.
10. As a player, I want outfits to fit every **Pet** the same way, so that all **Cosmetics** work with all **Pets**.
11. As a player, I want expressions, walking, reactions, **Desire** bubbles, hearts, and eating animations to work for every **Pet**, so that behaviour is identical across **Pets**.
12. As a player, I want the **Pet**'s name prompt and rename prompt to use neutral pet wording, so that the text makes sense for any **Pet**.
13. As a player, I want the **Closet** title and alt text to use neutral pet wording, so that they make sense for any **Pet**.
14. As a player, I want the **Room** label and **Hatchling** alt text to use neutral pet wording, so that they make sense for any **Pet**.
15. As a player, I want the kitten's own name to still read "Kätzchen"/"Kitten" where the **Pet** is named, so that the current pet still feels like a kitten.
16. As a developer, I want the engine to be species-agnostic and carry only the active pet id, so that game rules do not branch on pet species.
17. As a developer, I want the save to store the active pet id with a version bump and migration, so that old saves upgrade safely per the versioned-save ADR.
18. As a developer, I want unknown or missing pet ids in a save to fall back to the starting **Pet**, so that a corrupt or future save never crashes the game.
19. As a developer, I want the debug menu's grow-up action to use the active **Pet**'s default names, so that debug flows stay consistent.
20. As a developer, I want the layout constraints documented once for all **Pets**, so that artists know the fixed anchors and boxes a new **Pet** sprite must respect.
21. As a developer, I want an asset contract test that validates every configured **Pet**'s SVG against the required classes, viewBox, and anchors, so that a new **Pet** cannot silently break animations or outfits.
22. As a developer, I want the config shape test to require the pets section and validate each pet definition, so that config drift is caught.
23. As a developer, I want pet-specific test ids and CSS class names renamed to generic pet names, so that the DOM and styles no longer encode "kitten".
24. As a developer, I want the drag controller and related modules named for pets rather than kittens, so that the code vocabulary matches the domain.
25. As a developer, I want the art style guide to describe pet sprites generally rather than only the kitten, so that future pet art follows the same rules.
26. As a developer, I want the glossary to define **Pet** species-neutrally and cover the pet definition concept, so that domain vocabulary stays consistent.
27. As a developer, I want existing engine, UI, and end-to-end tests updated to the generic pet vocabulary, so that the suite stays green and reflects the new contract.
28. As a developer, I want the kitten's existing behaviour and visuals to remain unchanged, so that this preparation is a refactor with no player-visible regression.
29. As a developer, I want the active **Pet**'s assets loaded at startup from config, so that no asset path is hard-coded in the host.
30. As a developer, I want the **Pet** definition to allow sharing assets (e.g. the same egg or hatchling) or overriding them per **Pet**, so that future pets can reuse or replace graphics as needed.
31. As a developer, I want the **Pet** definition to be extensible for future per-pet metadata without breaking existing saves, so that later features can build on it.
32. As a developer, I want the **Pet**'s sprite width and anchor constraints to remain shared constants, so that all **Pets** fit the same **Room** bounds and outfit overlays.
33. As a developer, I want the walkable floor bounds to remain shared across **Pets**, so that movement rules do not diverge per species.
34. As a developer, I want the **Closet** close-up to render the active **Pet**'s sprite with the same overlay positions, so that outfit fitting is consistent.
35. As a developer, I want the **Pet**'s default name to be picked from the active **Pet**'s name list, so that a future **Pet** does not receive kitten names.
36. As a developer, I want the **Pet**'s localized display name to be used in aria labels and titles where a species name is needed, so that accessibility text is accurate.
37. As a developer, I want the **Pet** definition to be validated at config load/test time, so that missing assets or names fail fast.
38. As a developer, I want the save migration to be covered by a test that an old v2 save loads as the kitten, so that the upgrade path is proven.
39. As a developer, I want a test that a save with an unknown pet id falls back to the starting **Pet**, so that robustness is proven.
40. As a developer, I want a test that changing the configured starting **Pet** changes a fresh save's active pet, so that the config-driven behaviour is proven.
41. As a developer, I want a test that the active **Pet**'s sprite is rendered in the **Room** and **Closet**, so that the UI wiring is proven.
42. As a developer, I want the asset contract test to run for every configured **Pet**, so that adding a pet automatically adds its asset validation.
43. As a developer, I want the existing kitten asset test to become the generic pet asset contract test, so that there is one seam for pet artwork validation.
44. As a developer, I want the existing e2e tests updated to the renamed test ids, so that browser coverage continues to pass.
45. As a developer, I want no new pet-selection UI in this change, so that the scope stays focused on preparation.
46. As a developer, I want no new pet artwork in this change, so that art can follow separately.
47. As a developer, I want the kitten to remain the only configured **Pet** for now, so that the shipped game is unchanged.
48. As a developer, I want the **Pet** definition to include the **Starter Egg** asset reference, so that a future **Pet** can have its own egg art.
49. As a developer, I want the **Pet** definition to include the **Hatchling** asset reference, so that a future **Pet** can have its own hatchling art.
50. As a developer, I want the **Pet** definition to include the **Grown Pet** sprite reference, so that a future **Pet** can have its own grown sprite.
51. As a developer, I want the **Pet** definition to include localized display names for German and English, so that i18n stays complete per the i18n ADR.
52. As a developer, I want the **Pet** definition to include default names, so that naming stays config-driven per the config ADR.
53. As a developer, I want the **Pet** definition to be referenced by id in the save, so that saves stay small and stable.
54. As a developer, I want the active pet id to be part of engine state, so that engine functions and UI renderers can resolve the active **Pet** definition.
55. As a developer, I want the engine to expose a helper to resolve the active **Pet** definition from config and state, so that UI and debug code share one lookup.
56. As a developer, I want the **Pet** definition lookup to fall back to the starting **Pet** when the id is unknown, so that every caller gets a valid definition.
57. As a developer, I want the **Pet**'s display name to be resolved through the i18n table, so that language switching updates pet names immediately.
58. As a developer, I want the **Pet**'s default names to be resolved from the active **Pet** definition, so that `pickDefaultName` is species-aware.
59. As a developer, I want the **Pet**'s asset paths to be resolved from the active **Pet** definition, so that the host fetches the right SVGs.
60. As a developer, I want the **Pet**'s sprite to be inlined into the DOM as before, so that CSS animations and expressions keep working.
61. As a developer, I want the **Pet**'s outfit overlays to remain separate SVGs positioned by shared CSS, so that the layered-SVG ADR is respected.
62. As a developer, I want the **Pet**'s expression groups to keep the same class names, so that CSS expression switching works for every **Pet**.
63. As a developer, I want the **Pet**'s required anchors to keep the same names, so that animations and outfit overlays work for every **Pet**.
64. As a developer, I want the **Pet**'s sprite viewBox to be validated, so that coordinate assumptions hold for every **Pet**.
65. As a developer, I want the **Pet**'s sprite width to remain a shared CSS constant, so that all **Pets** occupy the same footprint.
66. As a developer, I want the **Pet**'s walkable bounds to remain shared engine constants, so that all **Pets** move within the same floor area.
67. As a developer, I want the **Pet**'s interaction spots to remain shared, so that all **Pets** can use the same **Room Items**.
68. As a developer, I want the **Pet**'s **Desire** system to remain species-agnostic, so that all **Pets** can crave **Snacks** and **Room Items**.
69. As a developer, I want the **Pet**'s **Super-happy** state to remain species-agnostic, so that all **Pets** show hearts and sparkles.
70. As a developer, I want the **Pet**'s **Baby Stage** to remain species-agnostic, so that all **Pets** follow the same **Bottle Prompt** flow.
71. As a developer, I want the **Pet**'s **Starter Egg** flow to remain species-agnostic, so that all **Pets** hatch the same way.
72. As a developer, I want the **Pet**'s **Grown Pet** stage to remain species-agnostic, so that all **Pets** wander and interact the same way.
73. As a developer, I want the **Pet**'s **Closet** to remain species-agnostic, so that all **Pets** can wear the same **Cosmetics**.
74. As a developer, I want the **Pet**'s **Room** rendering to remain species-agnostic, so that all **Pets** appear in the same **Room**.
75. As a developer, I want the **Pet**'s **Debug Menu** actions to remain species-agnostic, so that debug tools work for all **Pets**.
76. As a developer, I want the **Pet**'s **Room Prompt** completion to remain species-agnostic, so that prompts work for all **Pets**.
77. As a developer, I want the **Pet**'s **Minigame** rewards to remain species-agnostic, so that **Coins** work for all **Pets**.
78. As a developer, I want the **Pet**'s **Snack** feeding to remain species-agnostic, so that all **Pets** can eat **Snacks**.
79. As a developer, I want the **Pet**'s **Accessory Category** rules to remain species-agnostic, so that all **Pets** follow the same outfit rules.
80. As a developer, I want the **Pet**'s **Room Item** interactions to remain species-agnostic, so that all **Pets** can play with **Room Items**.
81. As a developer, I want the **Pet**'s **Room Prompt** cards to remain species-agnostic, so that all **Pets** see the same prompts.
82. As a developer, I want the **Pet**'s **Wardrobe** name labels to remain species-agnostic, so that all **Pets** can be named and renamed.
83. As a developer, I want the **Pet**'s language switching to remain species-agnostic, so that all **Pets**' names translate.
84. As a developer, I want the **Pet**'s save/restore to remain species-agnostic, so that all **Pets** persist correctly.
85. As a developer, I want the **Pet**'s pause behaviour to remain species-agnostic, so that all **Pets** pause when the page is hidden.
86. As a developer, I want the **Pet**'s touch-drag panning to remain species-agnostic, so that all **Pets** work with the panning ADR.
87. As a developer, I want the **Pet**'s drag controller to be named generically, so that the code vocabulary matches the domain.
88. As a developer, I want the **Pet**'s CSS classes to be named generically, so that styles no longer encode "kitten".
89. As a developer, I want the **Pet**'s test ids to be named generically, so that tests no longer encode "kitten".
90. As a developer, I want the **Pet**'s i18n keys to be named generically, so that translations no longer encode "kitten".
91. As a developer, I want the **Pet**'s generic UI strings to use neutral pet wording, so that they read correctly for any **Pet**.
92. As a developer, I want the **Pet**'s species-specific display name to come from the pet definition, so that the kitten can still be called "Kätzchen"/"Kitten".
93. As a developer, I want the **Pet**'s default names to come from the pet definition, so that each **Pet** has its own name pool.
94. As a developer, I want the **Pet**'s asset references to come from the pet definition, so that each **Pet** has its own graphics.
95. As a developer, I want the **Pet**'s definition to be the single source of truth for pet content, so that adding a **Pet** is one config entry plus assets.
96. As a developer, I want the **Pet**'s definition to be validated by tests, so that incomplete definitions fail fast.
97. As a developer, I want the **Pet**'s definition to be documented in the layout scheme, so that artists know what to provide.
98. As a developer, I want the **Pet**'s definition to be documented in the art style guide, so that artists know the detail level.
99. As a developer, I want the **Pet**'s definition to be documented in the glossary, so that domain vocabulary stays consistent.
100. As a developer, I want the **Pet**'s definition to be documented in the config shape test, so that config drift is caught.

## Implementation Decisions

- **Pet definitions in config.** The game config gains a `pets` section with `startingPetId` and a `list` of pet definitions, each with a stable `id`, localized `displayName` (`de`/`en`), a `defaultNames` list, and `assets` references (`sprite`, `hatchling`, `egg`) for the **Grown Pet** sprite, **Hatchling**, and **Starter Egg**. The starting pet id is the kitten, and the kitten is the only configured pet for now. The old `pet.defaultNames` field is removed; default names live on the pet definition.
- **Shared layout constraints.** All **Pets** share the same layout constraints: `viewBox="0 0 120 120"`, sprite box width (27.5% of the room width on mobile, 22% at desktop widths via the `min-width: 720px` media query in `src/style.css`), center anchoring, required SVG class names (`.tail`, `.paw-l`, `.paw-r`, `.ear-l`, `.ear-r`, `.eye`, `.face.face-neutral`, `.face.face-happy`, `.face.face-very-happy`, `.face.face-super-happy`), the super-happy sparkle/blush elements, anchor boxes for eyes, paws, tail, head, and body, and outfit overlay positions. These remain shared constants and shared CSS; they are documented once in the layout scheme and enforced by the asset contract test for every configured pet.
- **Species-agnostic engine.** Engine state carries the active pet id (`petId`). Engine rules do not branch on pet species; the only pet-specific lookups are resolving the active pet definition (`resolvePet` / `activePet` in `src/engine/pet.ts`, for default names and asset references) and falling back to the starting pet when the id is unknown. `pickDefaultName` takes config and state and draws from the active pet's `defaultNames`. Walkable bounds, interaction spots, desires, expressions, and stage rules remain shared.
- **Save schema and migration.** The save gains a `petId` field and bumps its version from 2 to 3. The migration from v2 fills `petId` with the configured starting pet (the kitten); `loadSave` takes the config so the migration can read it. Unknown or missing pet ids fall back to the starting pet on load. New saves start with the configured starting pet.
- **Asset loading.** The host resolves the active pet definition at startup and loads its `assets.sprite` (inlined into the DOM as before), and passes a resolved pet view (sprite SVG, `egg`, `hatchling`, `displayName`) to the **Room** so the **Starter Egg** and **Hatchling** use the active pet's `egg` and `hatchling` paths. The cookie-jump minigame also uses the active pet's `assets.sprite` for its jumper image. Outfit overlays remain separate SVGs positioned by shared CSS.
- **Generic pet vocabulary.** Pet-facing test ids (`pet`, `name-pet`, `pet-hearts`, `pet-cookie`), CSS class names (`.pet-wrap`, `.pet`, `.closet-pet`, `.pet-overlay*`, `.pet-hearts`, `.pet-heart*`, `.pet-cookie`), the drag controller module (`src/ui/pet-drag.ts` with `PetDragHandlers`, `PetDragController`, `createPetDragController`), and i18n keys (`yourPet`, `pet`, `namePet`, `renamePet`, `renamePrompt`, `closetPetAlt`, `petRoom`, `hatchling`) are renamed from kitten-specific to generic pet names. Generic UI strings use neutral pet wording in both languages; the species display name comes from the active **Pet Definition**'s `displayName` (e.g. "Kätzchen"/"Kitten" for the kitten) where the species is named. Storage keys (`kitten-game-save`, `kitten-game-language`) stay unchanged.
- **Localization.** Pet display names live in the **Pet Definition**'s localized `displayName` (`de`/`en`), so language switching updates them immediately. Generic UI strings use pet-neutral keys in both German and English (`yourPet`, `pet`, `namePet`, `renamePet`, `renamePrompt`, `closetPetAlt`, `petRoom`, `hatchling`); the species name comes from the active pet definition's `displayName` ("Kätzchen"/"Kitten" for the kitten).
- **Debug menu.** The grow-up action picks a default name from the active pet's default names.
- **Documentation.** The glossary's **Grown Pet** definition becomes species-neutral and the pet definition concept is added; the layout scheme and art style guide describe pet sprites generally rather than only the kitten.
- **No new content.** No new pet artwork, no pet-selection UI, and no pet switching are included. The kitten remains the only shipped pet and the starting pet.

## Testing Decisions

- **Good tests test external behavior, not implementation details.** Tests drive the engine through its public intent functions and assert observable outcomes (active pet id, default names, save round-trip, migration), and drive the UI through the existing browser test ids and visible DOM, never internal fields or call order.
- **Primary seam: headless engine + config.** Existing engine tests cover: a fresh save uses the configured starting pet; a v2 save migrates to the kitten; a save with an unknown pet id falls back to the starting pet; default names come from the active pet definition; changing the configured starting pet changes a fresh save's active pet. The config shape test requires the pets section and validates each pet definition (id, localized names, default names, asset references).
- **Secondary seam: DOM/UI adapter via existing e2e test ids.** Browser tests assert the **Room** and **Closet** render the active pet's sprite and that the default pet is still the kitten, using the renamed generic pet test ids. Existing e2e tests are updated to the renamed test ids.
- **Asset contract seam.** The existing kitten asset test becomes a generic pet asset contract test (`test/pet-asset.test.ts`) that iterates over every configured pet and validates its sprite SVG against the shared layout constraints (required classes, viewBox, expression groups, super-happy sparkle/blush elements, anchors). Adding a pet automatically adds its asset validation.
- **Prior art.** The existing engine tests, config shape test, kitten asset test, and Playwright end-to-end tests are the prior art; this work extends them rather than introducing new test infrastructure.

## Out of Scope

- New pet artwork or additional configured pets beyond the kitten.
- Pet selection, pet switching, pet adoption, or a pet shop UI.
- Multiple simultaneous pets in the **Room**.
- Per-pet gameplay differences (stats, abilities, diets, growth timings).
- Per-pet outfit sets or outfit scaling beyond the shared layout constraints.
- Save export/import or cloud sync.
- Changes to minigames, economy, room items, or prompts beyond species-neutral naming.

## Further Notes

- This work respects ADR-0002 (config-driven content), ADR-0003 (layered SVG assets), ADR-0015 (dynamic center-relative Room layout and coordinates; supersedes ADR-0004's fixed-canvas horizontal scheme), ADR-0006 (versioned save migration), ADR-0007 (i18n key table), and ADR-0009 (touch-drag panning).
- The layout scheme documents the shared sprite width as 27.5% of the viewport width on mobile (`27.5cqw`) and 22% at desktop widths (`22cqw`, `min-width: 720px`), matching `.pet-wrap` in `src/style.css`; the walkable bounds are inset for the desktop width.
- The glossary defines **Grown Pet** species-neutrally and includes **Pet Definition** for the config-driven pet content.
