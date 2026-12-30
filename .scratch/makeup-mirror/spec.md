# Spec: Makeup mirror — user-selectable coat colors

**Status:** implemented

> A purchasable **Makeup Mirror** lets the player recolor a **Grown Pet**'s **Coat**
> sections for free in a **Closet**-style close-up dialog. The **Coat** keeps its drawn
> **Palette** and **Pattern** but gains per-section **Palette** choices stored in save
> version 8 and carried by the **Pet Exchange** code. This follows ADR-0002
> (config-driven content), ADR-0003 (layered SVG assets), ADR-0006 (versioned save
> migration), ADR-0007 (i18n), ADR-0011 (Wardrobe and Closet), and ADR-0016 (Pet
> Exchange). Every ticket that changes behaviour must name the spec section it changes
> and ship the spec update in the same commit (see `docs/agents/issue-tracker.md`). The
> main game spec is `.scratch/kitten-game-v1/spec.md`; the sections it changes are
> listed under **Spec delta** below.

## Problem Statement

A **Pet**'s **Coat** is decided at random when the **Pet** is created and is immutable
after that. A player cannot change the color of a **Pet**'s fur, belly, or markings, so
the only way to get a different look is to hope for a luckier draw when hatching another
**Pet** or resetting the game. Players want to give their **Pet** their own look without
spending **Coins** on each color choice, and without adding another always-present room
fixture. The **Exchange Code** even reserves three color digits for a future fixed-choice
color picker, but no picker exists yet.

## Solution

Add a **Makeup Mirror** **Room Item** to the shop for 7 **Coins**. Once bought, it is
permanently placed in the **Room**. Dropping a **Grown Pet** on the **Makeup Mirror**
opens a dialog with the same close-up stage as the **Closet**. Instead of outfit
categories and purchasable items, the dialog shows one category per colorable **Coat
Section** — **Fur**, **Belly**, and **Markings** — each with the section's current color
shown as a patch on its category button. Selecting a category shows the fixed color
options for that section as swatches; choosing one applies immediately to that **Pet**'s
**Coat**, costs no **Coins**, and is saved. The top-left back button returns to the
**Room**. The **Makeup Mirror** has no pet play or autonomous interaction: pets never
want it or use it on their own. The **Coat** now stores the chosen section colors (save
version 8), renders them everywhere the **Pet** appears, and carries them through the
**Pet Exchange** using the three previously reserved color digits.

## User Stories

1. As a player, I want to see a **Makeup Mirror** for sale in the shop's Room Items for 7 **Coins**, so that I know what it is and what it costs.
2. As a player with fewer than 7 **Coins**, I want the **Makeup Mirror**'s Buy action disabled, so that I cannot buy it before I can afford it.
3. As a player with at least 7 **Coins**, I want buying the **Makeup Mirror** to deduct exactly 7 **Coins** and place it in my **Room** immediately, so that I get what I paid for without an extra placement step.
4. As a player, I want the **Makeup Mirror** to stay in my **Room** permanently once bought, with no Remove or Place action, so that it behaves like other interaction **Room Items**.
5. As a player, I want the shop to show the owned **Makeup Mirror** as already in the **Room** with a disabled action, so that I cannot buy it twice.
6. As a player, I want the **Makeup Mirror** and its purchase to survive a reload, so that my purchase is never lost.
7. As a player with an older save, I want the **Makeup Mirror** not to appear unless I bought it, and an older save that owns it but does not list it as placed to have it placed again, so that saves stay consistent.
8. As a player, I want the **Makeup Mirror** to occupy its place in the dynamic **Room** layout, pan with the **Room**, sort by floor depth, and block a wandering **Pet** from stepping through it, so that it feels like a real piece of furniture.
9. As a player, I want the **Makeup Mirror** to highlight when I drag a **Pet** over it, so that I know I can drop the **Pet** on it.
10. As a player, I want dropping a **Grown Pet** on the **Makeup Mirror** to open its makeup dialog, so that I can recolor that **Pet**.
11. As a player, I want dropping a **Pet** on the **Makeup Mirror** to open the dialog without starting a play interaction, hearts, desire satisfaction, or a play expression, so that the mirror does not pretend to be a toy.
12. As a player, I want pets never to develop a **Desire** for the **Makeup Mirror** and never to walk to it on their own, so that it has no auto-interaction.
13. As a player, I want the makeup dialog to show the same close-up of my **Pet** as the **Closet**, including its current **Coat** and its equipped outfits, so that I recognize my **Pet** and see every color change clearly.
14. As a player, I want the top-left back button in the makeup dialog to return me to the **Room**, so that I can leave at any time and keep my changes.
15. As a player on a touch device, I want tapping the makeup dialog's back button to return to the **Room** cleanly without a ghost tap opening another dialog, so that touch navigation stays safe.
16. As a player, I want the **Makeup Mirror** item name and dialog text to be localized in German and English, so that the game stays playable in both languages.
17. As a player, I want the dialog to show one category for each colorable **Coat Section** — **Fur**, **Belly**, and **Markings** — so that I know which part of my **Pet** I am changing.
18. As a player, I want each section category button to show the section's current color as a patch, so that I can see the current color before opening it.
19. As a player, I want a category's color patch to update immediately after I pick a new color, so that the rail always matches my **Pet**.
20. As a player, I want selecting a section category to replace the **Closet**'s item cards with that section's color options, so that the dialog is used for recoloring rather than shopping.
21. As a player, I want each section to offer the fixed color options valid for my **Pet**'s species (the **Pet Definition**'s **Palettes**), so that every color stays animal-appropriate, with no blue cat.
22. As a player, I want the color options shown as visual color patches/swatches, so that I can choose by color without reading technical **Palette** names.
23. As a player, I want every color option to be free and to show no price or Buy action, so that I can recolor my **Pet** without spending **Coins**.
24. As a player, I want choosing a color option to apply immediately to the close-up **Pet**, so that I get instant visual feedback.
25. As a player, I want choosing a **Fur** color to update the fur highlight, midtone, shade, and fur outline together, so that the fur looks finished and its outline stays harmonious.
26. As a player, I want choosing a **Belly** color to update the belly/cream light and dark tones together, so that the belly, muzzle, ear highlights, and tail tip stay harmonious.
27. As a player, I want choosing a **Markings** color to update the markings painted by my **Pet**'s **Pattern**, so that my patterned **Pet**'s markings match my chosen color.
28. As a player whose **Pet** has the `plain` **Pattern**, I want the **Markings** category omitted, so that I am not offered a color that would have no visible effect.
29. As a player, I want choosing a color for one **Coat Section** to leave the other sections and my **Pet**'s **Pattern** unchanged, so that I can customize one part at a time.
30. As a player, I want the currently selected color option to be visibly marked, so that I know which option my **Pet** is using.
31. As a player, I want choosing the already-selected color option to be a harmless no-op, so that repeated taps never cause errors or changes.
32. As a player, I want to change sections and pick colors as many times as I like, so that I can experiment without penalties.
33. As a player, I want my chosen section colors to stay after closing the dialog and after reloading, so that my customization is permanent.
34. As a player, I want my customized colors to show on my **Pet** in the **Room**, in its **Closet** close-up, and in the Cookie Jump **Minigame**, so that my **Pet** looks consistent everywhere.
35. As a player with several **Pets**, I want the makeup dialog to edit only the **Pet** I dropped on the mirror, leaving every other **Pet**'s colors unchanged, so that each **Pet** keeps its own look.
36. As a player, I want choosing a color to never change my **Coin** balance, so that the mirror customization is genuinely free.
37. As a player, I want the dialog to open predictably on a sensible section or remember the last selected section during the session, so that the category rail is predictable like the **Closet**'s.
38. As a player, I want my customized colors to travel with my **Pet** in a **Pet Exchange**, so that the received **Pet** looks the same on the other device.
39. As a player receiving an **Exchange Code** created before this feature, I want it to decode to the same uncustomized **Palette** look as before, so that old codes keep working.
40. As a player, I want an **Exchange Code** whose decoded section color is not allowed by my **Pet Definition** to be rejected without changing my state, just like any other invalid **Coat**.
41. As a player with an existing version 7 save, I want it to migrate so that every **Pet**'s sections start at its drawn **Palette**, leaving its **Pattern**, outfits, **Coins**, items, cookies, and prompts unchanged, so that nothing visibly changes until I customize.
42. As a player starting a new or reset game, I want my **Pet**'s sections to start at its randomly drawn **Palette**, so that customization is opt-in.
43. As a player, I want missing, malformed, or unknown section color data in a save to fall back deterministically to the **Pet**'s resolved base **Palette** without redrawing anything, so that saves always load reliably.
44. As a developer, I want the color-change rule to stay species-agnostic and driven by the **Pet Definition**'s **Palettes**, so that adding a **Pet** automatically gets makeup-mirror color options with no engine change.
45. As a player, I want the **Makeup Mirror** to add no new **Room Prompt**, reward, or task pressure, so that the game stays pressure-free.
46. As a player on a phone, I want the makeup dialog to use the same vertical category rail and horizontal option list as the **Closet**, so that it is touch-friendly and familiar.
47. As a player using a keyboard or assistive technology, I want section categories and color options to be real operable buttons with accessible labels and visible active and selected states, so that I can use the dialog without relying on color alone.
48. As a player using the debug purchase reset, I want the **Makeup Mirror** removed like other bought room items while my free color customization stays on my **Pet**, so that the debug reset is predictable.
49. As a player, I want the **Makeup Mirror** artwork to follow the game's cozy kawaii style and the **Room Items**' lower detail level, so that the **Room** stays cohesive.
50. As a developer, I want the **Closet** and **Makeup Mirror** close-up stages to share one implementation, so that both dialogs render the **Pet** and its outfit overlays identically as the **Coat** rules evolve.
51. As a player, I want the **Makeup Mirror** dialog to show the type of animal below the title, so that I can tell which kind of pet I am coloring.

## Implementation Decisions

### Domain terms

- Update the glossary's **Coat** definition: a **Coat** is a **Pet**'s look made of its drawn **Palette**, its drawn **Pattern**, and a chosen **Palette** ID for each **Coat Section**. **Pattern** and the base **Palette** are still drawn once at **Pet** creation and never redrawn; the section choices start equal to the drawn **Palette** and may be changed for free through the **Makeup Mirror**. Remove the "immutable once drawn" rule and keep "Avoid: Skin, variant, skin color, color scheme".
- Add **Coat Section**: one of the independently recolorable parts of a **Coat** — **Fur**, **Belly**, or **Markings**. Each section controls a disjoint group of palette-role colors and offers the **Pet Definition**'s **Palettes** as its fixed color choices. Avoid "skin part" and "body part" (the roles do not split by anatomy such as head, tail, or paws).
- Add **Makeup Mirror**: a purchasable permanent **Room Item** (7 **Coins**) whose drop dialog shows a **Grown Pet** up close and edits its **Coat Section** colors for free. It is a drop dialog object (like the **Wardrobe** opens the **Closet**) with no pet play or autonomous interaction. Avoid "vanity" in player-facing text unless localized copy chooses it as the German/English item name.
- Clarify **Room Item** in the glossary: a **Room Item** with a non-null interaction — whether a pet-play interaction (sofa, trampoline, swing) or a drop-dialog interaction (the **Makeup Mirror**) — is permanent in the **Room** once bought and cannot be removed or re-placed. Only pet-play **Room Items** are **Desire** targets and autonomous play targets.

### Coat model and sections

- The **Coat** gains three section color choices — one per **Coat Section** — each storing a **Palette** ID from that **Pet Definition**'s `palettes` list. The drawn `palette` and `pattern` fields remain on the **Coat**. On creation (starter draw, bought egg, reset), all three section choices equal the drawn **Palette**; no visible look changes for existing random coats.
- The section-to-role mapping is fixed and covers every existing palette role exactly once, so no new pet art or palette asset format is needed:

| **Coat Section** | Candidate keys | Palette roles controlled | Category/option patch color |
|---|---|---|---|
| **Fur** | `fur` | `furLight`, `furMid`, `furDark`, `outline` | the chosen palette's `furMid` |
| **Belly** | `belly` | `bellyLight`, `bellyDark` | the chosen palette's `bellyDark` |
| **Markings** | `markings` | `marking` | the chosen palette's `marking` |

- **Fur** includes the `outline` role, so a **Fur** choice always supplies an outline that is a darker shade of that same palette's fur; outlines and fur never come from mismatched palettes.
- Color options for every section are the species' configured **Palettes** in config order. An option selects that palette's roles for the section. No colors, markup, hex values, or new option lists are added to the config; the options are derived from the **Pet Definition**'s palette IDs and the species' existing palette definition asset. The palette cap of 8 per definition continues to bound the choices to one base-8 digit.
- Every color option remains animal-appropriate by construction because it comes from the species' curated **Palettes**; no cross-species palette pool, arbitrary hex picker, or new color values are introduced. Palette IDs are internal and are not displayed as player-facing names.
- **Rendering:** when applying a **Coat** to any rendered **Pet** root (Room **Grown Pet**, **Hatchling**, **Closet** close-up, **Makeup Mirror** close-up, Cookie Jump **Pet**), each section's chosen palette supplies its controlled roles as the existing `--pet-*` CSS custom properties. Missing or invalid role values still leave the SVG fallback in place, as today. The rendered root keeps `data-pet`, `data-palette`, and `data-pattern`; `data-palette` stays the drawn/base palette and `data-pattern` the drawn pattern. The existing random coat draw, pattern layer visibility, and palette definition asset contract are unchanged.
- **Resolution and fallback:** restoring a **Coat** resolves the base palette first (unknown/missing → first palette). Each section choice is then validated against the **Pet Definition**'s palette list; a missing, malformed, or unknown section choice falls back to the resolved base palette (never a random draw). Unknown pattern still falls back to `plain`. Resolution is shared by engine restore and UI rendering so both apply the same rule.
- **Setting a color:** a pure engine operation sets one **Coat Section** of one **Pet** to a chosen **Palette** ID when that palette is in the **Pet Definition**'s list. It validates section and palette, updates only that **Pet**'s chosen section choice, leaves the **Pet**'s base palette, pattern, other sections, outfits, and every other **Pet** untouched, and rejects unknown sections or palettes without changing state. It costs no **Coins**, records no ownership or unlock state, is repeatable, and has no mirror-ownership requirement in the pure rule (the UI only opens it from a placed mirror, like outfit equipping is only reachable from the Closet).
- Choosing the option already in effect is a valid no-op. Customizing any section never changes the drawn **Pattern**; pattern selection stays out of scope.

### Makeup Mirror item

- Add a catalog **Room Item** with stable ID `makeup-mirror`, `kind: "room"`, `price: 7`, a dialog interaction ID `mirror` (distinct from pet-play interaction IDs such as `nap`, `bounce`, and `swing`), a center-relative position in the shipped config, and a `width` as a positive multiple of the **Grown Pet**'s sprite size. It is listed in the shop's Room Items, never in `starterFurniture`, and never sold or listed as an outfit. Its shipped placement is left of the **Hatch Center** at a negative, near-center `x` that balances the **Wardrobe** on the right (`-75, 64` cqw), and the other catalog placements are moved as needed so that starter furniture, mirror, and every other catalog item have defined footprints clear of the reserved hatch anchor and disjoint from each other at phone and desktop sizes.
- Add a low-detail **Room Item** SVG asset for `makeup-mirror` following the art style guide's Room Items row (1–2 gradients, 0–2 tiny sparkles, no hearts, stars, faces, or characters, soft ground shadow, darker-shade outline, no text). Give the layout an aspect-ratio entry for `makeup-mirror` matching its SVG viewBox so its footprint, depth line, and bottom border are accurate. Its placement and width must not overlap the starter furniture, the hatch anchor, or the other catalog placements at phone and desktop reference sizes; the existing dynamic layout still resolves any footprint collisions as for every placed object.
- Add localized item names in German and English (for example "Schminkspiegel" / "Makeup mirror"). No dedicated shop category is added; the item appears with the other Room Items.
- **Purchase:** reuse the ordinary room-item purchase flow — buying checks and deducts 7 **Coins**, adds the item to owned items, and auto-places it. The Buy action is disabled below 7 **Coins**. After purchase it is permanent: the shop shows the disabled "In the room" state with no Remove/Place action, and the engine refuses removal or duplicate purchase. An older save that owns it without listing it as placed has it placed again like other permanent interaction **Room Items**. The debug purchase reset removes it from owned and placed items like other bought items.
- **Layout participation:** because it is a placed catalog object with a non-null interaction, it participates in the dynamic **Room** layout, footprint collision resolution, floor-depth ordering, the item bottom-border walk barrier, the drag-over highlight, and edge/pan behavior automatically, exactly like today's **Wardrobe** and play items.
- **No pet play or auto-interaction:** split the catalog interaction helpers into "pet-play interaction" and "drop-dialog interaction" behavior. The **Wardrobe**'s `closet` stays a fixture dialog interaction; the **Makeup Mirror**'s `mirror` is a Room Item dialog interaction. Only pet-play interactions are **Desire** candidates, autonomous interaction candidates, play-interaction starts, or interaction-spot targets. The **Makeup Mirror** therefore never becomes a **Desire**, is never picked for autonomous interaction, has no play interaction spot, and cannot start a play interaction: dropping a **Pet** on it moves the **Pet** to the drop point and opens the makeup dialog without setting a play interaction, showing hearts, changing expression, or satisfying a **Desire**. Dropping it records the room interaction like the **Wardrobe** does, but no new **Room Prompt** targets the mirror and no celebration is added.
- **Drop target:** in the room drop handling, a dropped **Grown Pet** on the placed **Makeup Mirror** opens the **Makeup Mirror** dialog for that **Pet** before any play-interaction attempt, mirroring how a drop on the **Wardrobe** opens that **Pet**'s **Closet**. Only **Grown Pets** are draggable, so eggs and **Hatchlings** cannot open the dialog.

### Makeup Mirror dialog

- Add a new dialog UI module for the **Makeup Mirror** using the shared dialog layout: a header with the top-left icon-only arrow-left back button (accessible `backToRoom` label, mirror-specific leave test ID `leave-mirror`, activated on click like other dialogs), a localized title that names the **Pet** (in the same style as the **Closet** title, e.g. the **Pet Name** plus "Schminkspiegel" / "makeup mirror"), a localized label naming the type of animal (the **Pet Definition**'s `displayName`, e.g. "Kätzchen" / "Kitten") directly below the title in the header with the back button, and the shared decorations. Back closes the dialog and returns to the **Room**; changes are already saved.
- Extract the **Closet**'s close-up stage rendering into one shared close-up component used by both the **Closet** and **Makeup Mirror** dialogs: same stage box, same pet sizing, same inline **Pet** sprite with coat attributes and palette custom properties, same expression, same equipped-outfit overlay elements and positions, and same accessible `role="img"` label. The makeup dialog shows the dropped **Pet**'s current **Coat** (including live section changes) and equipped outfits; it has no outfit purchase/equip controls.
- **Category rail:** use the **Closet**'s vertical category rail pattern. Each category represents one **Coat Section**, labeled through i18n (German and English labels for Fur, Belly, Markings, e.g. "Fell", "Bauch", "Muster" / "Fur", "Belly", "Markings"). Each category button shows its localized label and a color patch element filled with the section's current color (the representative role in the mapping table above, resolved from the **Pet**'s current section palette). The patch updates immediately whenever the section's color changes. The active category has the same active styling as the **Closet**.
- For a **Pet** whose **Pattern** has no marking layer (`plain`), omit the **Markings** category entirely so no dead color control is shown; Fur and Belly remain. The dialog session's active section behaves like the **Closet**'s active category (kept in host session state across dialog openings, defaulting to the first visible section; not persisted in the save).
- **Options:** selecting a category populates the horizontal scrollable list (same touch-friendly list pattern as the **Closet**) with one option button per **Palette** of the **Pet Definition**, in config order. Each option is a color patch/button showing that palette's representative role for the section; options carry no price, no coin icon, no Buy/Wear text, and no disabled state for affordability. The option matching the **Pet**'s current section palette is visibly marked as selected (e.g. active styling and `aria-pressed`).
- Selecting an option immediately applies that palette to that section of the dropped **Pet**'s **Coat** through the pure engine color operation, saves, and re-renders the dialog so the close-up **Pet**, the category patch, and the selected option all reflect the change. **Coins** are unchanged and no ownership state is written. The back button then returns to the **Room**, where the **Pet** shows the new colors (and its load/save persists them). Keyboard focus and screen-reader labels remain usable; the dialog uses real button elements and does not rely on color alone to indicate active/selected state.
- **Test hooks:** stable test IDs mirror the **Closet** pattern for the mirror dialog: a stage and close-up pet root, a category rail, category buttons per visible section, a color option list, option buttons per palette ID, the animal-type label (`mirror-pet-type`), and the `leave-mirror` back button. The placed room element and shop controls follow the automatic catalog ID convention for `makeup-mirror` (`placed-makeup-mirror`, `catalog-makeup-mirror`, `catalog-action-makeup-mirror`). Color patch elements expose the current color through inline styling and/or a data attribute so browser tests can assert the current section colors without reading internal state.
- **Host integration:** the host keeps runtime dialog state for the mirror (open flag, the **Pet** being edited, active section) alongside the **Closet** state; opening the mirror closes any other room dialog, rendering branches to the mirror dialog when open, and game reset / leaving clears the mirror state. Closing returns to the normal **Room** view. Language changes re-render existing dialogs as today.

### Persistence and migration

- Save version becomes 8. A saved **Pet**'s **Coat** carries the three section palette choices alongside its base palette and pattern.
- The migration chain gains v7 → v8: for every saved **Pet**, copy its saved palette ID into all three section choices, leaving its base palette, pattern, name, stage, position, egg/baby progress, outfits, and every other save field unchanged. Older chains (v1 → … → v7) pass through to v8. Unknown future versions are still rejected and corrupt saves still return null.
- Save round-tripping preserves the base palette, pattern, and section choices. Restoring never redraws the coat; missing/invalid section choices fall back to the resolved base palette per section as above. Reset draws a fresh starting **Pet** whose sections all equal its freshly drawn palette. The debug purchase reset does not touch coat section choices because color choices are free customization, not purchases, while it removes the bought mirror from owned/placed items.
- No change to saved outfits, coins, cookies, items, furniture, prompts, or interacted-item handling beyond the coat shape and version.

### Pet Exchange

- The **Exchange Code** stays version 1 and its five base-8 colour digits are repurposed within the existing schema: palette index, pattern index, then the three previously reserved digits encode the **Fur**, **Belly**, and **Markings** section choices in that order as offsets relative to the base palette index modulo 8 (digit 0 means "same palette as the base palette"). Encoding computes each offset from the chosen palette index and the base palette index; decoding recovers each section palette index from the base palette index plus the offset modulo 8.
- Legacy codes whose three reserved digits are `000` decode to the unchanged uncustomized coat (every section uses the base palette). The previous rejection of non-zero reserved digits is removed; instead, a decoded section palette index outside the **Pet Definition**'s palette list rejects the code as `invalid-coat` with no state change. All existing decode rejection reasons, checksum, pet index, name, and thank-you fields stay unchanged.
- Encoding a customized **Pet** carries its section choices; a received **Grown Pet** arrives with the decoded section choices and renders those colors everywhere. The capacity caps (100 **Pet Definitions**, ≤8 **Palettes** and ≤8 **Patterns** per definition) are unchanged and keep every section choice within one base-8 digit. Outfits still stay on the sending device; only the **Pet**'s **Coat** (now including section choices) travels.
- The **Pet Exchange** UI and wording need no new player-facing screens; they simply show/receive the **Pet** with its customized **Coat**. Codes created by older app versions with zero reserved digits remain valid.

### Configuration, assets, and docs

- Config adds only the `makeup-mirror` catalog entry (with price 7 and its dialog interaction) and adjusts other catalog placements as needed; no new `Config` sections or fields are needed. The Makeup Mirror sits left of the Hatch Center at a negative, near-center `x` balancing the Wardrobe on the right (`makeup-mirror` `-75, 64`; `trampoline` `-132, 78`; `swing` `-200, 74`; Wardrobe `50.0625, 62` and sofa `117.665, 66` unchanged), and the shipped positions keep every defined catalog/starter footprint clear of the reserved hatch anchor and disjoint at phone and desktop sizes. No pet palette/pattern lists or palette definition assets change, and no new pet art, outfit art, or pattern layers are added.
- Architecture/documentation updates: glossary (Coat, Coat Section, Makeup Mirror, Room Item clarification), the pet-coats domain spec (customizable section colors, save v8, exchange encoding), the pet-exchange spec (colour digit table/reserved digits now used, rejection rule), the economy/catalog spec (Makeup Mirror 7-coin permanent dialog room item), the room-layout spec (dialog room item participation), the pet-lifecycle spec (Coat is customizable and no longer immutable; mirror is not a play interaction), the persistence-save spec (version 8 + v7 → v8), the game-overview spec (mention customizable Coat sections and amend the out-of-scope "color editor" bullet to allow only this fixed-choice section picker), the architecture document (new dialog module, shared close-up component, coat-section engine rule, interaction classification), the spec index / living spec as required by the spec delta rule, and a new ADR recording the per-section coat model, dialog-interaction classification, and reuse of the reserved Exchange Code colour digits.
- i18n adds both-language strings for the Makeup Mirror item name, mirror dialog title, the three section labels, and any accessible labels needed for patches/options; the engine stays language-agnostic.

## Testing Decisions

- **Good tests test external behaviour, not implementation details.** Engine tests call the public intent operations and assert observable state, stored saves, returned code payloads, and rejections — not private helpers or internal packing arithmetic beyond round-trips and documented bounds. Asset/config tests assert published config/config-contract facts. Browser tests assert what the player sees and can do through visible DOM state, patches, attributes, coins, and localStorage persistence.
- **Seams (confirmed with the user):** existing seams only — the Vitest pure-engine/storage/config/asset-contract suites and the Playwright browser e2e suite. No new test harness and no new DOM-unit layer.
- **Seam 1 — existing Vitest engine, storage, exchange, shop, and coat-resolution suites.** Extend the pure-engine tests to cover:
  - a created **Pet**'s **Coat** has all three section choices equal to its drawn palette; restoring keeps valid choices and never redraws;
  - per-section deterministic fallback: a missing/malformed/unknown section choice falls back to the resolved base palette, while valid sections stay valid; an unknown base palette falls back to the first palette;
  - setting a section color accepts any palette ID from that **Pet Definition**'s list for the chosen section, updates only that **Pet**'s selected section and leaves base palette, pattern, other sections, outfits, other pets, and coins untouched; rejects unknown section IDs and unknown palette IDs with no state change; choosing the current color is a harmless no-op; the operation is repeatable and free;
  - save round-trip preserves section choices; v7 → v8 migration copies each saved palette into all three section choices for every saved **Pet**, leaves every other field, pet, outfit, coin, cookie, item, furniture, prompt, and interaction unchanged; older migration chains reach v8; unknown future versions still reject and corrupt saves return null; reset gives fresh sections equal to the new palette;
  - **Exchange Code** round-trips customized section choices at boundary palette indices (including palette index 0 and the last allowed index, and section choices before/after the base palette index); legacy uncustomized codes and hand-built zero-reserved codes decode to the old palette look; crafted codes whose decoded section index is outside the definition's palette list reject as `invalid-coat`; non-zero reserved digits round-trip rather than being rejected; a full send/receive carries customized colors to the receiver and the received **Grown Pet** persists them;
  - **Makeup Mirror** purchase: 6 coins cannot buy, 7 coins buys and deducts exactly 7 and auto-places it, duplicate purchase refused, removal refused as permanent, owned-but-unplaced older saves restore placement, debug purchase reset removes it while leaving coat section choices;
  - **No auto-interaction:** the mirror is never in **Desire** candidates, never returned by autonomous interaction selection (even with forced random values and owned/placed), `startPetInteraction` refuses it as a target, and the layout creates no play interaction spot for it;
  - coat-resolution UI tests: resolving and applying a customized **Coat** sets the fur sibling roles from the Fur choice, belly roles from the Belly choice, marking role from the Markings choice, keeps valid fallbacks per section, and leaves SVG fallback colors when roles are invalid.
  Prior art: existing coat draw/restore/fallback tests, save round-trip and migration tests, exchange codec/receive/redeem tests, shop purchase/permanence tests, pet interaction/desire tests, and the existing pet-coat UI resolution tests.
- **Seam 2 — existing config-shape and pet asset contract tests.** The config shape test asserts the shipped catalog contains the `makeup-mirror` Room Item with `kind: "room"`, price 7, a non-null dialog interaction, finite center-relative placement, and positive width, that the mirror is left of the Hatch Center at a negative near-center x, and that the defined starter/catalog footprints remain clear of the reserved hatch anchor and disjoint from each other at phone and desktop reference sizes; existing catalog/fixture/price and palette/pattern cap assertions remain. The pet asset contract test stays green with the unchanged role set, pattern layers, palette definition files, and unique IDs; no new pet/palette/pattern art contract is introduced. The room item's SVG is reviewed against the art style guide (including the Room Items detail row and required structure) and its layout aspect ratio is covered through the existing layout behavior tests.
- **Seam 3 — existing Playwright browser e2e suite.** Add focused tests covering:
  - the shop lists the Makeup Mirror as a Room Item for 7 coins; with fewer than 7 coins its Buy action is disabled; with 7 coins buying deducts 7, places `placed-makeup-mirror`, shows the disabled in-room shop state, survives reload, refuses removal, and has no Remove/Place action;
  - dragging a Grown Pet onto the placed mirror opens the makeup dialog (stage + close-up pet visible, with its equipped outfits overlaid) and does not set a play interaction, show hearts, or change expression/desire; the top-left `leave-mirror` back button returns to the Room, including a real touch tap test for the ghost-tap guard; the localized animal-type label appears below the title inside the header with the back button and updates with the Pet's species and the selected language;
  - the close-up and category rail show the current section colors as patches, choosing a section shows free color options with no prices/Buy labels, choosing an option updates the close-up coat (palette CSS custom properties/data attributes and patch color) immediately without changing coins, marks the option selected, updates the category patch, and leaves other sections/pets unchanged;
  - the change persists after reload and is visible on the **Pet** in the **Room** (and in its **Closet** close-up); a second **Pet** keeps its own colors; a `plain`-pattern **Pet** has no Markings category while a patterned **Pet** does;
  - the mirror never auto-triggers a pet play interaction in the browser (e.g. no interaction attribute/hearts on drop and no desire card for it).
  Existing e2e tests are updated only where save version/shape fixtures, exact shop listings, or config assertions require it; existing **Closet**/outfit flows must stay green to prove the shared close-up extraction preserves them. Prior art: existing shop purchase tests, `openCloset` drag helper, touch-tap back-button test, outfit/wardrobe e2e tests, and the pet coat visibility tests.

## Out of Scope

- Selecting or changing the **Pattern** (markings design) itself; only the colors of the three **Coat Sections** are selectable.
- A free color wheel, custom hex input, arbitrary colors, or new palette/color values; only the **Pet Definition**'s existing **Palettes** are offered as per-section options.
- Shared global or cross-species palettes, unlockable/achievable/coin-priced color options, or displaying palette/pattern names.
- Tinting the egg shell or the shop egg preview with the **Coat**; eggs stay species-standard.
- Changing the random **Coat** draw rules, fallback defaults, or existing palette definition assets/SVGs (other than adding the mirror item art).
- New pets, outfits, room items beyond the Makeup Mirror, minigames, or economy changes beyond the 7-coin price.
- Making the Makeup Mirror removable or re-placeable, adding a room prompt/reward for it, or giving it any pet play interaction, desire, or autonomous use.
- Older game versions decoding new customized **Exchange Codes** (they may reject them as invalid); the new version remains able to decode old codes.
- Cloud sync, accounts, general save export/import, or changing the Pet Exchange thank-you flow.
- Undoing/resetting colors to the original random draw beyond choosing options, or restoring an old look.
- Using the mirror from an egg or **Hatchling**; only **Grown Pets** can be dropped on it.

## Further Notes

- Reusing the species' existing **Palettes** as the fixed option list keeps every option animal-appropriate and art-curated, avoids a blue cat, bounds options to one base-8 digit for the **Exchange Code**, and makes adding a new **Pet** automatically gain mirror options with no engine or UI work.
- Grouping `outline` with the **Fur** section keeps outlines a darker shade of the chosen fur; grouping `bellyLight`/`bellyDark` and `marking` keeps gradients and marking layers coherent. Cross-section mixes are the player's choice and use only colors already approved for that species.
- The `plain` **Pattern** has no marking layer, so the **Markings** category is omitted rather than showing a color control with no visible effect.
- The **Makeup Mirror** artwork should be a standing mirror/vanity silhouette at low Room Item detail, with pale pink/gold frame, a soft blue glass gradient consistent with the art guide's blue accents, a couple of highlights/sparkles, a soft ground shadow, and no faces/hearts/stars or text. Its config placement puts it left of the Hatch Center at a negative, near-center x balancing the Wardrobe on the right, with the reserved width in pet-size units and every defined footprint clear of the hatch anchor and disjoint at phone and desktop sizes.
- Suggested test hooks: placed `placed-makeup-mirror`, shop `catalog-makeup-mirror` and `catalog-action-makeup-mirror`, dialog stage `mirror-stage`, close-up pet `mirror-pet`, rail `mirror-category-rail`, categories `mirror-category-fur` / `mirror-category-belly` / `mirror-category-markings`, option list `mirror-list`, options keyed by palette ID, back button `leave-mirror`. The close-up pet root carries the same coat data attributes and `--pet-*` custom properties as `.closet-pet`, so existing coat assertions can be reused.
- No new runtime dependencies, network calls, accounts, or telemetry are involved; the save grows by three short palette ID strings per **Pet**, and the Exchange Code length/format stays exactly as before.

## Spec delta

Sections of `.scratch/kitten-game-v1/spec.md` this feature changes:

- **Solution**: add the **Makeup Mirror** Room Item and free per-section **Coat** coloring.
- **User Stories**: append the makeup-mirror/coat-section stories above.
- **Implementation Decisions — Economy**: the Makeup Mirror is a 7-Coin permanent Room Item; prices gain a premium standout purchase.
- **Implementation Decisions — Room**: a permanent purchased dialog-opening Room Item (Makeup Mirror) participates in layout/depth/walking barriers and opens a dialog on **Grown Pet** drop with no auto/play interaction; fixtures and existing items unchanged.
- **Implementation Decisions — Pet behavior / Coat**: **Coat** gains three per-section palette choices (defaulting to the drawn palette), changed for free through the Makeup Mirror; rendering applies section palettes via the existing palette roles; fallback rules extended per section.
- **Implementation Decisions — Closet / Dialog screens**: the Makeup Mirror dialog reuses the shared dialog layout/back button and shared close-up stage; category rail shows section color patches; options are free color swatches; **Markings** hidden for `plain`.
- **Implementation Decisions — Configuration**: catalog gains `makeup-mirror` (room, price 7, dialog interaction `mirror`, left-of-Hatch-Center near-center placement/width), other catalog placements move as needed to keep defined footprints clear of the hatch anchor and disjoint at phone/desktop sizes; no new config sections; no palette/pattern list changes.
- **Implementation Decisions — Persistence**: save version 8 with v7 → v8 copying the saved palette into each Pet's three section choices; no redraw; older chains pass through; unknown future versions rejected.
- **Implementation Decisions — Pet Exchange**: the three reserved colour digits now encode relative per-section palette offsets; legacy zero-digit codes decode to the uncustomized look; out-of-range section choices reject as `invalid-coat`; capacity caps unchanged.
- **Implementation Decisions — Domain language**: update Coat, add Coat Section and Makeup Mirror, clarify Room Item interaction/permanence.
- **Testing Decisions**: extend the existing engine/storage/exchange/shop/coat-resolution Vitest tests, config-shape/asset-contract test, and Playwright e2e seam; no new test harness.
- **Out of Scope**: amend the old "no Coat picker/color editor" wording to allow only this fixed-choice per-section palette picker; keep arbitrary color editing, pattern picking, new palettes, and palette/pattern names out of scope.
