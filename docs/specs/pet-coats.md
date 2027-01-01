# Spec: Pet coats

**Status:** current

> Consolidates the Coat, Palette, Pattern, and Coat Section rules from the living game
> spec and the pet-coats and makeup-mirror feature specs. Implements ADR-0002
> (config-driven content), ADR-0003 (layered SVG assets), ADR-0006 (versioned save
> migration), ADR-0007 (i18n), ADR-0010 (purchasable pet eggs, one growing Pet at a
> time), ADR-0013 (random starting Pet), ADR-0019 (per-section coat palettes and reused
> Exchange Code colour digits), and ADR-0020 (unique Pet ID identity and multiple Pets
> per Pet Definition).

## Coat

A **Coat** is an individual Pet's look: its drawn **Palette** and **Pattern** plus a
chosen **Palette** ID for each **Coat Section** (**Fur**, **Belly**, **Markings**). A
Palette is a named set of species-appropriate colors for the coat roles; a Pattern is a
named set of markings authored on the animal's base art, including `plain` (no markings).

## Draw

The base Palette and Pattern are drawn independently and uniformly from the Pet
Definition's allowed lists when the Pet is created (fresh save's starter, bought egg, or
reset); all three section choices start equal to the drawn Palette. The draw happens
locally on the device at the moment the Pet is created and is stored in that save.
Reloading never redraws it.

## Palettes

Each Pet Definition declares its own allowed palettes, so only animal-appropriate color
themes are reachable:

- Kitten: cream, ginger, smoke, tuxedo (no blue)
- Capybara: golden, tawny, cocoa, ash
- Reindeer: fawn (default), chestnut, pale, walnut
- Sloth: honey (default), cocoa, moss, mist
- Turtle: meadow (default), pond, sand, pebble
- Zebra: snow (default), savanna, dusk, dun

The first palette in a definition's list is that animal's default palette. Defaults exist
only for deterministic fallback, not as a preference weight; draws are uniform over the
lists.

## Patterns

Each Pet Definition declares its own allowed patterns, including `plain` (the default
pattern, listed first):

- Kitten: plain, tabby, socks, calico
- Capybara: plain, mottled, dark-legs
- Reindeer: plain, dappled, saddle, dark-legs
- Sloth: plain, patches, mossy, socks
- Turtle: plain, speckles, bands, socks
- Zebra: plain, stripes, socks, dorsal

## Coat Sections

Each Coat carries three section palette choices, each a Palette ID from the Pet
Definition's `palettes` list:

| Coat Section | Key | Palette roles controlled |
|---|---|---|
| Fur | `fur` | `furLight`, `furMid`, `furDark`, `outline` |
| Belly | `belly` | `bellyLight`, `bellyDark` |
| Markings | `markings` | `marking` |

The mapping is fixed and covers every palette role exactly once. Every section offers the
species' configured Palettes in config order as its fixed color choices; no new colors,
palette option lists, or asset formats are added. Setting a section color is a pure
engine operation that validates the section and palette against the Pet Definition,
updates only that Pet's chosen section, and rejects unknown sections or palettes without
changing state. It costs no Coins, requires no mirror-ownership state in the engine, is
repeatable, and treats choosing the currently selected color as a valid no-op. It leaves
the base palette, pattern, other sections, outfits, and every other Pet untouched.

## Makeup Mirror color selection

A Grown Pet's Coat Section colors are chosen for free in the Makeup Mirror dialog. Each
visible section shows its current color as a patch using the representative role
(`furMid` for Fur, `bellyDark` for Belly, `marking` for Markings) from its current section
palette; Markings is omitted for the `plain` Pattern, while Fur and Belly always remain.
Selecting a section shows the Pet Definition's configured `palettes` in config order as
free color options for that section, each rendered as a patch in that palette's
representative role for the section. Palette IDs are internal and never shown as
player-facing names. Choosing an option applies that palette to that section of that Pet
through `setCoatSection`, saves immediately, and refreshes the close-up Pet, section
patch, and selected option; Coins, ownership, the base Palette, Pattern, other sections,
and other Pets stay unchanged. The active section is host session state (defaulting to
the first visible section) and is never saved. Patch colors come from the species palette
definition asset and fall back safely when a role is missing or invalid.

## Palette roles

Each palette defines seven coat roles: `furLight`, `furMid`, `furDark`, `bellyLight`,
`bellyDark`, `marking`, and `outline`. Palette color values live in the art layer in each
species' palette definition asset (`public/assets/<petId>-palettes.json`), referenced from
the Pet Definition's `assets.palettes`.

## Pattern layers

Each configured non-plain Pattern has clipped, hidden marking layers in both the Grown Pet
sprite and the Hatchling SVG, painted only with the palette's `marking` role. `plain` has
no layer. Pattern layers stay inside the coat silhouette, beneath face features, the four
expression groups, and outfit overlays.

## Resolution and fallback

The base Palette resolves first: a missing, malformed, or unknown value falls back to the
Pet Definition's first palette. The Pattern falls back to `plain`. Each section choice is
then validated against the definition's palette list; a missing, malformed, or unknown
section falls back to the resolved base palette. Resolution never draws randomly and is
shared by engine restore and UI rendering, so both apply the same rule.

## Rendering

The rendered Pet roots carry `data-pet` (the **Pet Definition** id), `data-pet-id` (the
unique **Pet ID**), `data-palette` (the drawn/base palette), and `data-pattern` (the drawn
pattern). `data-pet` stays the definition id while `data-pet-id` identifies the individual
**Pet**. Each section applies its chosen palette's role colors
as the existing `--pet-*` CSS custom properties: **Fur** sets `furLight`, `furMid`,
`furDark`, and `outline`; **Belly** sets `bellyLight` and `bellyDark`; **Markings** sets
`marking`. Missing or invalid roles leave the SVG fallback colors in place.

## Persistence

The save version is 9. Each saved Pet carries its **Pet ID**, `definitionId`, and its
coat: base palette, pattern, and its three section palette choices. The migration chain is
v1 → v2 (cookies) → v3 (active pet id) → v4 (per-Pet state) → v5 (draws one random coat
per saved Pet; sections equal the drawn palette) → v6 (positions) → v7 (normalises Pet
names) → v8 (copies each saved Pet's palette ID into all three section choices, leaving
every other field unchanged) → v9 (moves the old definition id to `definitionId`,
allocates a unique **Pet ID** per entry, and adds `nextPetId`; coat fields are unchanged).
Reloads never redraw the coat; restoring resolves missing or invalid sections to the
resolved base palette. Reset draws a fresh Pet whose sections all equal its freshly drawn
palette; the debug purchase reset leaves section choices untouched.

## Capacity limits

The **Exchange Code** format carries a Coat within five base-8 colour digits: palette
index, pattern index, and the Fur, Belly, and Markings palette index offsets relative to
the base palette index modulo 8. The config shape test therefore caps `pets.list` at 100
**Pet Definitions** and each definition at 8 palettes and 8 patterns; the shipped animals
stay well inside those limits.

## Cross-device coats

A **Coat** crosses devices only through a **Pet Exchange**: the **Exchange Code** carries
the palette, pattern, and relative section palette indices of the sent **Grown Pet**, and
the receiving device decodes them against its own **Pet Definition**. Legacy codes whose
three section digits are `000` decode to the uncustomized look (all sections use the base
palette); a decoded section palette index outside the receiving definition's palette list
rejects as `invalid-coat` with no state change. There is no cloud sync, account, or
general save export/import.

## Out of scope

- Arbitrary coat color editing, free color wheels or hex input, reroll, new palette values
  or option lists beyond the Pet Definition's existing Palettes, pattern selection, or
  display of palette/pattern names; only the fixed-choice per-section Palette picker is
  in scope.
- Tinting the egg shell or shop egg preview with the Pet's Coat.
- Shared global palette pool or cross-species palettes.
- Heredity, breeding, or passing coats from parents to offspring.
- Seasonal, event, purchasable, unlockable, or achievement-based palettes/patterns.
- New Pets, new species-specific gameplay, or species-specific coat rules.
- Cloud sync, accounts, or general save export/import; a **Coat** moves between devices only as part of a **Pet Exchange**.
