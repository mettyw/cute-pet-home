# Spec: Pet coats — unique random colors and patterns per Pet

**Status:** implemented

> Every **Pet** gets its own **Coat**: a species-appropriate color palette plus a pattern drawn from its species' base art, randomized on the device and stored with the Pet. This follows ADR-0002 (config-driven content), ADR-0003 (layered SVG assets), ADR-0006 (versioned save migration), ADR-0007 (i18n — no player-facing text is added), ADR-0010 (one of each **Pet**), and ADR-0013 (random starting **Pet**). Every ticket that changes behaviour must name the spec section it changes and ship the spec update in the same commit (see `docs/agents/issue-tracker.md`). The main game spec is `.scratch/kitten-game-v1/spec.md`; the sections it changes are listed under **Spec delta** below.

## Problem Statement

Every **Pet** of a given **Pet Definition** currently looks identical. The kitten always has the same cream-ginger fur, the capybara the same brown coat, and the reindeer the same tan fur, on every device and in every save. Two players' kittens cannot be told apart, and a player's **Room** looks like the stock art rather than a home for individual animals. The player wants each **Pet** to have its own color, with different patterns derived from the animal's base image. The look should be random on the device, but the colors must suit the animal — there must never be a blue cat.

## Solution

Give every **Pet** its own **Coat**: a **Palette** (colors that fit the animal) plus a **Pattern** (markings authored on that animal's base sprite, including a plain option).

- **Each Pet is unique.** When a **Pet** enters the game on the device — as the fresh save's random **Starter Egg** or as a bought egg — a **Coat** is drawn at random from the palettes and patterns its **Pet Definition** allows. Two pets never share the same coat, and a fresh game or reset draws a new one.
- **It is random for the device and stays put.** The draw happens locally on the device at the moment the **Pet** is created and is stored in that save. Reloading never redraws it, and nothing is synced or shared.
- **The colors fit the animal.** Each **Pet Definition** declares its own allowed palettes, so only animal-appropriate color themes are reachable: warm cream, ginger, smoke grey, and tuxedo tones for the kitten; tans and browns for the capybara; fawn, chestnut, pale cream, and dark brown for the reindeer. There is no shared global palette pool, so a blue cat simply cannot be drawn.
- **Patterns are built on the base image.** Each species' base **Grown Pet** sprite and **Hatchling** sprite carry named, clipped marking layers (for example tabby stripes, white socks and bib, calico patches; mottled capybara patches and dark legs; reindeer dapples and pale saddle), plus a plain option. Any allowed pattern works with any allowed palette, because the pattern takes its color from the palette's marking role. Patterns paint over the fur and under the face features, expressions, and outfits, and move with the animated parts.
- **The coat follows the Pet everywhere.** The **Hatchling**, the **Grown Pet** in the **Room**, the close-up in the **Closet**, and the pet in the Cookie Jump **Minigame** all show the same coat. The egg keeps its species-standard shell and the shop egg preview stays unchanged, so the color is revealed when the **Hatchling** emerges.
- **Existing saves keep everything and gain a coat.** A version 4 save passes through the combined migration chain to version 6: the v4 → v5 step gives each existing **Pet** a random coat once, and the v5 → v6 room-layout step converts saved Pet positions to center-relative cqw. Names, stages, outfits, converted positions, coins, and room state are preserved. A save already at version 5 keeps its stored Coats and migrates its positions to v6.

## User Stories

1. As a player, I want every **Pet** to have its own color palette, so that my Pet does not look like an identical copy of every other player's Pet.
2. As a player, I want every **Pet** to have its own pattern, so that my Pet looks individual instead of like stock art.
3. As a player, I want the palette and pattern to be drawn randomly on my device when a **Pet** enters the game, so that each new **Pet** is a small surprise.
4. As a player, I want my **Pet**'s coat to stay exactly the same after I reload the game, so that it remains the same individual **Pet**.
5. As a player, I want resetting the game to draw a fresh coat for the new starter **Pet**, so that starting over feels new.
6. As a player, I want only animal-appropriate colors to be possible, so that I never see a blue cat or another mismatched animal.
7. As a player, I want the kitten, capybara, and reindeer to each draw from their own color themes, so that every species looks natural and distinct.
8. As a player, I want several palettes to be possible for each animal, so that two saves on two devices do not look identical.
9. As a player, I want several patterns to be possible for each animal, including a plain look, so that coats feel varied without being noisy.
10. As a player, I want any allowed pattern to look right with any allowed palette, so that a random draw never produces a broken combination.
11. As a player, I want the **Hatchling** to already show the **Pet**'s palette and pattern, so that it feels like the same **Pet** from the first feed.
12. As a player, I want the **Grown Pet** to keep the **Hatchling**'s coat as it grows up, so that nothing about its look changes unexpectedly.
13. As a player, I want the **Closet** close-up to show the same coat as the **Room**, so that I see my **Pet** consistently while dressing it.
14. As a player, I want the Cookie Jump **Minigame** pet to match my **Pet**'s coat, so that it is recognisably my **Pet**.
15. As a player, I want the egg shell and shop egg preview to keep their species-standard look, so that the hatched coat is a surprise and the shop art stays recognizable (the coat is revealed from the **Hatchling** stage).
16. As a player, I want outfits such as sunglasses, hats, scarves, and shoes to sit over the coat exactly as before, so that dressing my **Pet** is unaffected.
17. As a player, I want expressions, blinking, ear twitches, tail wag, walk cycle, and the **Super-happy** hop to keep working with every coat and pattern, so that my **Pet** stays alive.
18. As a player, I want the eyes, blush, mouth, sparkles, nose, and paw pads to stay cute and readable under every coat, so that my **Pet**'s expressions and identity never get lost.
19. As a player, I want patterns to stay inside the animal's head, body, tail, and paws and never cover the eyes or outfit areas, so that the art always looks clean.
20. As a player, I want every allowed palette to follow the soft, cozy anime-kawaii style with darker-shaded outlines, so that random never produces an ugly or harsh **Pet**.
21. As a player with an existing save, I want each of my existing **Pets** to receive a random coat once on update, so that they also look individual without restarting.
22. As a player with an existing save, I want my **Pets**' names, stages, outfits, positions, coins, and room items to survive the update, so that I lose nothing.
23. As a player, I want my existing **Pet**'s new coat to be permanent after the update, so that it does not change again on later reloads.
24. As a player, I want each **Pet** in my **Room** to keep its own coat independently, so that two pets never look like copies and dressing one does not affect the other.
25. As a player, I want the coat to be purely cosmetic, with no effect on care, coins, **Desires**, prompts, or growth, so that gameplay stays unchanged.
26. As a player, I want the two different animals in my **Room** to never share a palette or pattern identity, so that they are easy to tell apart at a glance.
27. As a player, I want the game to keep working offline with no new accounts or services, so that coats remain a local, private detail.
28. As a player, I want my **Pet**'s coat stored as a small part of the local save, so that save size stays tiny.
29. As a developer, I want each **Pet Definition** to declare its allowed palette and pattern IDs, so that adding or reordering looks is a content change, not an engine change.
30. As a developer, I want the draw restricted to the animal's own declared palettes and patterns, so that the "no blue cat" rule is enforced by construction rather than by code branches.
31. As a developer, I want the coat draw to live in the headless engine like the other random draws (starting **Pet**, default name, egg taps, feeds), so that it is testable without the DOM and deterministic under a mocked random source.
32. As a developer, I want the coat stored per **Pet** in the save with a version bump and migration, so that old saves load safely and keep the coat.
33. As a developer, I want missing, malformed, or unknown saved palette or pattern IDs to fall back deterministically to the species defaults, so that config edits or corrupt saves never break rendering.
34. As a developer, I want palette color values and pattern artwork kept in the art/asset layer, not in the JSON config, so that artwork stays with artwork and config stays content IDs (ADR-0002, ADR-0003).
35. As a developer, I want one base sprite per species plus one **Hatchling** per species, with shared palette roles and pattern layers, so that variants do not multiply SVG files or duplicate the asset contract across dozens of files.
36. As a developer, I want the engine and game rules to stay species-agnostic, so that a future animal gets coats by adding its own palettes, patterns, and art only.
37. As a developer, I want the existing sprite structure, anchors, expression groups, outfit overlay coverage, and gradient ID uniqueness contract to keep passing, so that coats cannot break animations or outfits.
38. As an artist, I want palettes authored as a fixed set of color roles (fur light/mid/dark, belly light/dark, marking, outline), so that every palette colors the whole sprite consistently.
39. As an artist, I want patterns authored as clipped layers inside the base sprite so that they follow the head, tail, and paw animations automatically.
40. As an artist, I want pattern and palette IDs scoped per animal, so that different species can use the same word without colliding.
41. As an artist, I want the species' structural colors (eyes, blush, mouth, sparkles, nose, pads) fixed outside the palette, so that each animal stays recognizable.
42. As a developer, I want the asset contract test to verify every configured palette has all roles and every configured non-plain pattern has its layer in both the **Grown Pet** and **Hatchling** art, so that config and art cannot drift apart.
43. As a developer, I want the config shape test to require non-empty, duplicate-free palette and pattern lists (including `plain`) for every **Pet Definition**, so that a misconfigured animal fails fast.
44. As a developer, I want the browser e2e test to confirm the drawn coat is visible in the **Room**, **Closet**, and **Hatchling**, survives reload, and differs on a fresh draw, so that the rendering wiring is covered end to end.
45. As a developer, I want standalone image rendering of a pet sprite to still display a complete animal in its default palette, so that any image-based use cannot render an unpainted sprite.
46. As a developer, I want no new translation keys or player-facing controls, so that localization and dialog layout stay untouched.
47. As a developer, I want the new **Coat** term and the palette/pattern authoring contract documented, so that future pets and artists follow the same rules.
48. As a developer, I want existing tests that pin random sequences, save shapes, or the **Hatchling** image element updated deliberately, so that the suite stays deterministic and green.

## Implementation Decisions

### Domain term: Coat

Introduce **Coat** as the domain term for an individual **Pet**'s look: a **Palette** plus a **Pattern**. A **Palette** is a named set of species-appropriate colors for the coat roles; a **Pattern** is a named set of markings authored on the animal's base art, including `plain` (no markings). Add the term to the project glossary. Avoid "skin", "variant", "skin color", or "color scheme" in code and docs; palette and pattern are the two parts of a coat.

### Config and content

- Extend each **Pet Definition** with two lists of IDs: allowed palettes and allowed patterns. Palette and pattern IDs are lowercase kebab-case strings (letters, digits, and single hyphens, starting with a letter; for example `dark-legs`) scoped to the **Pet Definition** (two animals may reuse a name without colliding).
- The lists are content: no color values, markup, or coordinates live in config. Config only names which palette and pattern options the animal allows.
- Every shipped **Pet Definition** ships at least two palettes and at least two patterns, and every definition includes `plain`. Shipped animals get three to four of each to make the randomness visible.
- The first palette in a definition's list is that animal's default palette; `plain` is the default pattern and is listed first in the patterns list. Defaults exist only for deterministic fallback, not as a preference weight; draws are uniform over the lists.
- Species-appropriate palettes are declared per animal, not from a global pool: the kitten's palettes are warm creams, gingers, smoke greys, and tuxedo tones (no blue); the capybara's are warm tans, tawny browns, and cocoa; the reindeer's are fawn (default), chestnut, pale cream, and dark brown. The art style guide records the rule that every palette must fit the animal; the config/asset contract guarantees only declared animal palettes are reachable.
- Palette color values and pattern artwork are art data in the asset layer, referenced by ID from config; the palette definition asset path is referenced through the **Pet Definition**'s `assets.palettes` (no hard-coded pet asset paths), so adding a look means adding config IDs and the matching art, with no engine change.

### Draw, uniqueness, and fallback

- A **Coat** is `{ palette, pattern }`, stored on the **Pet** itself alongside its id, name, and outfits.
- The palette and the pattern are drawn **independently and uniformly** from the **Pet Definition**'s lists using the engine's existing device-local random source (`Math.random()`, mocked in tests like every other engine draw).
- The draw happens when the **Pet** is created: the fresh save's random starter in the egg stage, a bought egg, or the fresh starter after a reset. Because the **Pet** exists from the egg stage, its coat is already stored while it is still an egg, though the egg art itself stays species-standard.
- Once drawn, the coat is immutable. Loading, renaming, growing up, equipping outfits, reloading, and changing settings never redraw it.
- **Uniqueness** is by construction: palette and pattern IDs are scoped to a **Pet Definition**, and each **Pet Definition** exists at most once in a save (ADR-0010), so no two **Pet**s in a save can share the same species/palette/pattern identity. No global uniqueness across devices or saves is claimed or required; every device draws independently.
- **Deterministic fallback.** When restoring a saved **Pet**, if either the saved palette or the saved pattern is missing, not a string, or not in the resolved **Pet Definition**'s allowed list, replace only that invalid half with the species default (first palette; `plain`). Keep the other half when valid. Fallback never draws a new random value, so restoring is reproducible.

### Persistence and migration

- The final save version is 6 (combining the Coat migration with the room-layout center-relative position migration). Each saved **Pet** carries its coat.
- The v4 → v5 step gives each saved **Pet** a random coat drawn once from the **Pet Definition** it resolves to (the existing unknown/missing-pet-id fallback applies first), and the drawn coat is persisted. All other saved fields, pets, coins, cookies, items, furniture, and prompts stay unchanged.
- The v5 → v6 step converts each Pet's stored fixed-canvas x position to the center-relative cqw offset `(x - 50) * 3` and leaves y, Coats, pets, and items unchanged; a save already at v5 (e.g. from the Coat feature before the room-layout merge) keeps its Coats and gets only this position conversion.
- Older versions continue through the existing chain (v1 → v2 → v3 → v4 → v5 → v6), so any save older than v4 also ends up with one random coat per **Pet** at the v4 → v5 step and center-relative positions at v5 → v6.
- Saves with an unknown/future version are still rejected and start a fresh game, per ADR-0006.
- Save round-tripping preserves the coat; a restored **Pet** never redraws a coat that is already valid.

### Art and rendering mechanism

- **Palette roles.** Each species' **Grown Pet** sprite and **Hatchling** SVG stop hard-coding coat colors and instead reference a shared set of palette roles: fur light, fur mid, fur dark (the fur gradient stops), belly/cream light, belly/cream dark, marking (pattern fill), and outline (fur strokes and whisker lines). Structural colors remain fixed outside the palette per species: eye iris and highlights, brow/mouth line color, blush pink (including the exact super-happy blush markup required by the contract), mouth/tongue, sparkles, nose, ear inner, and paw pads. This preserves species identity and expression readability.
- **Palette application.** Each species has one palette definition asset (art data) mapping each palette ID to all role colors. The renderer applies the active palette's roles as CSS custom properties on the **Pet**'s rendered root so the inlined SVG inherits them. This allows one inlined sprite per species to serve every palette, in the **Room**, the **Closet**, and the **Hatchling**, without per-palette SVG files.
- **Pattern layers.** Each species' **Grown Pet** sprite and **Hatchling** SVG contain one named, clipped marking layer per allowed non-plain pattern ID (`plain` has no layer). Layers are wrapped in the appropriate animated parts (head, body, tail, paws/ears where relevant), are clipped to the species silhouette, and paint over the fur but beneath face features, the four expression groups, and outfit overlays. They use the palette's marking role as fill, so every palette works with every pattern. Pattern layer and clip-path IDs are prefixed per species/Pet so inlined SVGs never collide (extending ADR-0003's unique-ID rule).
- **Rendering state.** The rendered **Pet** roots in the **Room** (Grown Pet) and **Closet** (close-up pet) carry data attributes for the active palette and pattern (alongside the existing pet id attribute), and the palette custom properties; the stylesheet reveals only the matching pattern layer (`plain` reveals none).
- **Hatchling inlining.** The **Hatchling** is rendered as an inline SVG wrapper instead of an image element so it can inherit the palette custom properties and pattern selection. Its existing test hook, growth-layer position, pointer/drop behavior for feeding and dragging, sizing, and bob animation stay intact; the SVG's internal animation is preserved or moved into the shared stylesheet.
- **Cookie Jump.** The Cookie Jump pet must show the **Pet**'s coat rather than the raw base file. Render it with the active palette applied (for example an inline or data-URL SVG carrying the palette roles), showing a single neutral expression (`data-expression="neutral"`), sharing the inline sprite eye-blink scoping, and carrying an accessible name on its `role="img"` root, while keeping species-default palette fallbacks in the base SVGs so any standalone image rendering of a pet sprite still draws a complete animal in the default palette.
- **Eggs and outfits unchanged.** Egg SVGs, the shop egg preview, outfit SVGs and overlay positions, `--pet-size` sizing, anchor boxes, depth sorting, and animations stay as they are. Pattern layers must not affect the existing tail-tip-visibility, outfit-overlay coverage, eye/paw/head/body/ear anchor checks, or the super-happy fixed colors.
- **What the coat covers.** The coat applies to the **Hatchling** and **Grown Pet** wherever rendered (Room, Closet, Cookie Jump); the egg keeps its species-standard artwork. A **Pet**'s coat is stored from egg creation so it is stable through hatching and growth.

### Impact analysis

- **Engine and types.** `PetDefinition` gains allowed palette/pattern ID lists; `PetState`/`SavedPet` gain a coat. Pet creation (starter and bought egg) draws the coat; restore validates/falls back; save serialization persists it; reset draws fresh; the engine remains species-agnostic with no per-animal branches.
- **Storage and migration.** Save version is 6 with the combined chain: the v4 → v5 step draws one random coat per saved **Pet**, and the v5 → v6 step converts Pet positions to center-relative cqw; older migration chains pass through both, and rejection of unknown versions and corrupt-save behavior stay unchanged. Existing tests building v4/v5 save fixtures and asserting save shape use version 6 and cover both steps; new migration tests are added.
- **UI rendering.** The pet view loader also loads each Pet Definition's `assets.palettes` palette asset and **Hatchling** SVG text. The Room renderer applies coat state to the Grown Pet and Hatchling; the **Closet** renderer applies it to the close-up; the Cookie Jump minigame receives a palette-applied pet sprite. Stylesheet gains palette custom properties/pattern visibility and the inline Hatchling wrapping rules. Pet name rendering in the Closet dialog, the HUD, outfits, dialogs, settings, and i18n need no changes.
- **Pet artwork.** All three **Grown Pet** sprites are refactored to palette roles and gain pattern layers; all three **Hatchling** SVGs do the same; a palette definition asset is added (per species or combined, with the shared role schema). Existing gradients retain their globally unique IDs (tests reference them), and new pattern/clip IDs are prefixed. Egg SVGs are untouched. Outfits and room items are untouched.
- **Config and tests.** The shipped config gains palette/pattern lists for all three pets. Every hand-written **Config** fixture across the engine, pet, shop, prompts, debug, and minigame tests gains the new fields (and fixtures/snapshots of saved pets gain a coat). The config shape test and pet asset contract test are extended. The browser e2e suite needs its **Hatchling** assertions updated from the `img[src]` form to the inline-SVG form, and any test that feeds a fixed `Math.random` sequence or asserts exact draw order must account for the additional coat draws; the existing starter-draw pinning stays valid for the first draw. A focused e2e test covers coat visibility, persistence, and reset. Tests that use a custom test pet/hatchling SVG must still render without crashing when the custom art lacks coat layers (rendering is tolerant; the asset contract applies only to shipped configured pets).
- **Docs.** Glossary gains **Coat**; the pet asset contract gains palette roles, pattern layers, coat attributes, and **Hatchling** inline structure; the art style guide gains palette/pattern authoring rules and the animal-appropriate-palette checklist (including "no blue cat"); the Adding a Pet guide gains the palette/pattern config and art steps; the main game spec's persistence, graphics, configuration, and domain-language sections are updated.
- **Explicitly unaffected.** Economy, minigames' rules and rewards, **Desire** behavior, prompts, outfits and **Accessory Category** rules, room depth ordering, drag/autoscroll, settings and language selection, privacy (still fully local and offline), and all player-facing text.

### Documentation

Record the **Coat** definition in the glossary. Extend the pet asset contract with: the palette role set, palette definition requirements, pattern layer structure/clipping/layering, required data attributes and CSS custom properties on rendered pet roots, unique pattern/clip ID rule, inline **Hatchling** structure and animation, and default-palette fallback for standalone SVGs. Extend the art style guide with palette authoring constraints (roles, contrast, darker outlines, per-animal palettes, no blue cat) and pattern authoring constraints (clipped, under face/outfits, matching animated parts). Update the Adding a Pet guide so a new animal must declare palettes/patterns and author their art layers. No new ADR is required; the feature applies ADR-0002 (config IDs), ADR-0003 (layered SVG contract), and ADR-0006 (migration).

## Testing Decisions

- **Good tests test external behavior, not implementation details.** Engine tests call the public creation/persistence/migration entry points and assert the observable stored and restored coat. Asset tests validate the published sprite/palette contract (structure, anchors, roles, pattern layers), not private helper functions. Browser tests assert what the player sees through visible DOM state and attributes, not internal store shapes.
- **Seams (confirmed with the user):** engine + config/asset contract + one focused browser e2e test, using existing seams only — no new test harness or DOM-unit layer.
- **Seam 1 — core engine and save (existing).** The pure engine seam covers:
  - a fresh save's starter **Pet** gets a palette and a pattern from its **Pet Definition**'s allowed lists;
  - a bought egg's **Pet** gets its own coat; both starter and bought pets keep their own coats independently;
  - palette and pattern choices sample the whole allowed ranges uniformly and independently when the random source is mocked at the boundaries;
  - the coat round-trips through save/restore and is never redrawn when restoring;
  - reset draws a fresh starting **Pet** with a coat from its definition (and a new random draw);
  - deterministic fallback replaces only a missing/unknown palette or only a missing/unknown pattern while keeping the valid half;
  - migrating a version 4 save fills one coat per saved **Pet** once from the resolved definition, persists it, and leaves every other field, pet, outfit, coin, item, and prompt unchanged while the v5 → v6 step converts positions (and a version 5 save keeps its coats while converting positions); older chains (v1/v2/v3) still migrate through to v6;
  - unknown future versions are still rejected;
  - config-driven behavior: changing a test **Pet Definition**'s palette/pattern lists changes the draw domain;
  - existing draws (starting **Pet**, default names, egg taps, feeds) still produce values within their configured ranges.
  Prior art: the random-starting-**Pet** tests, save round-trip and migration tests, and `createEgg`/baby-range tests in the engine suite.
- **Seam 2 — config and pet asset contract (existing, extended).** The config shape test asserts every **Pet Definition** has non-empty, duplicate-free lowercase-kebab palette and pattern lists with at least two entries each, `plain` included and listed first as the default pattern, and a configured palette asset path (`assets.palettes`); it does not pin exact shipped ID tables. The pet asset contract test automatically iterates every configured **Pet** and additionally asserts: every configured palette ID is defined in the palette asset referenced by `assets.palettes` with all required roles as valid colors; every configured non-plain pattern ID has a marking layer in both the **Grown Pet** sprite and the **Hatchling** sprite; pattern/clip and gradient IDs are globally unique across pets; palette-controlled areas reference palette roles while structural colors (super-happy blush markup, sparkles, eyes) remain fixed; the existing viewBox, required classes, expression groups, anchors, tail-tip visibility, outfit coverage, egg crack structure, and Hatchling structure checks still pass. Prior art: the existing config shape test and the existing per-pet asset contract test that already loops over all configured pets.
- **Seam 3 — browser e2e (existing, one focused test).** A single focused browser test with a pinned random source drives the game and asserts the drawn coat is visible on the **Grown Pet** in the **Room** and in its **Closet** close-up (via the rendered coat attributes and applied palette colors/visible pattern layer), that the **Hatchling** shows the same coat, that the coat is unchanged after reload, and that a fresh draw with different randomness produces a different coat. It also checks the Cookie Jump pet carries the coat (or otherwise matches the pet). A companion browser test loads a malformed palette asset through the configured `assets.palettes` path and proves the pet still renders with SVG fallback colors and the plain pattern. Existing e2e tests are updated only where the **Hatchling** markup change, custom test assets, or random draw ordering requires it. Prior art: the existing hatch-and-grow test, the closet test, the reset-game settings test, and the random-starter e2e test.
- **No new engine-unit test for the renderer.** Rendering behavior is covered by the e2e seam and the asset contract; the renderer stays a thin adapter.

## Out of Scope

- Any player-facing coat picker, reroll, color editor, or display of palette/pattern names; the coat is purely a random saved look.
- Tinting the egg shell or the shop egg preview with the **Pet**'s coat; eggs stay species-standard and the coat appears from the **Hatchling** stage.
- A shared global palette pool or cross-species palettes; species-appropriate palettes are curated per **Pet Definition**.
- Heredity, breeding, or passing coats from parents to offspring.
- Seasonal, event, purchaseable, unlockable, or achievement-based palettes/patterns.
- New outfits or changes to outfit art, overlay positions, expressions, anchors, or animations.
- New **Pets**, new species-specific gameplay, or species-specific coat rules.
- Cloud sync, accounts, cross-device coat identity, or save export/import; the coat lives only in the local save.
- User-supplied colors, custom pattern drawing, or arbitrary markup.
- Backward migration (downgrading v6 saves) or any change to corrupt/unknown-save recovery beyond the existing rules.

## Further Notes

- Suggested starting look sets (art may refine names and exact colors, but palettes stay animal-appropriate):
  - **Kitten:** palettes cream, ginger, smoke, tuxedo (no blue); patterns plain, tabby stripes, white socks/bib, calico patches.
  - **Capybara:** palettes golden tan, tawny, cocoa, ash brown; patterns plain, mottled back patches, dark legs/muzzle.
  - **Reindeer:** palettes fawn (default), chestnut, pale cream, dark brown; patterns plain, dappled spots, pale saddle, dark legs.
- Every palette must pass the art style guide's palette rules (soft kawaii tones, darker-shade outlines rather than black, readable contrast between fur and markings). "No blue cat" is enforced by per-animal palette curation and the contract test that only configured palettes are reachable; the art review checklist covers hue suitability.
- The number of distinct looks per animal is palettes × patterns; because patterns take their color from the palette's marking role, every combination must be authored to look good and is automatically reachable.
- Existing e2e tests check the **Hatchling** `src` attribute and custom-asset hatchling paths; those assertions move to the inline **Hatchling** representation while keeping the `hatchling` test hook and behavior.
- Gradient IDs in the existing sprites (used by e2e assertions) should be preserved where possible; new palette/pattern structures must not create duplicate inlined IDs across pets.
- The save grows by a few small strings per **Pet**; no server, account, telemetry, or network change is involved.

## Spec delta

Sections of `.scratch/kitten-game-v1/spec.md` this feature changes:

- **Solution**: each **Pet** gets a random, device-local, species-appropriate **Coat** (palette + pattern) shown on its **Hatchling**, in the **Room**, and in the **Closet**.
- **User Stories**: append the coat stories above.
- **Implementation Decisions — Persistence**: final save version is 6; each **Pet** stores its coat; v4 → v5 migrates with one random coat per **Pet** drawn and persisted, v5 → v6 converts saved Pet positions to center-relative cqw; reloads never redraw the coat.
- **Implementation Decisions — Graphics and animation**: pet sprites and **Hatchlings** use palette roles and pattern layers from the asset layer; the renderer applies the palette as CSS custom properties and selects the pattern layer via data attributes; **Hatchling** renders inline; eggs stay species-standard; Cookie Jump shows the **Pet**'s coat or the default-palette fallback.
- **Implementation Decisions — Configuration**: **Pet Definition** gains allowed palette and pattern ID lists (no colors or artwork in config).
- **Implementation Decisions — Domain language**: add **Coat** (and Palette/Pattern) to the glossary vocabulary list.
- **Testing Decisions**: add the engine, config/asset-contract, and browser e2e coat coverage; note the touched existing fixtures and **Hatchling** assertions.
- **Out of Scope**: coat picker/reroll, egg tinting, inheritance, unlockable palettes, cross-device coat identity, and new species/palettes beyond the configured animals.
