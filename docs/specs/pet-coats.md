# Spec: Pet coats

**Status:** current

> Consolidates the Coat, Palette, and Pattern rules from the living game spec and the
> pet-coats feature spec. Implements ADR-0002 (config-driven content), ADR-0003 (layered
> SVG assets), ADR-0006 (versioned save migration), ADR-0007 (i18n), ADR-0010 (one of each
> Pet), and ADR-0013 (random starting Pet).

## Coat

A **Coat** is an individual Pet's look: a **Palette** plus a **Pattern**. A Palette is a
named set of species-appropriate colors for the coat roles; a Pattern is a named set of
markings authored on the animal's base art, including `plain` (no markings).

## Draw

A Coat is drawn independently and uniformly from the Pet Definition's allowed palettes and
patterns when the Pet is created (fresh save's starter, bought egg, or reset). The draw
happens locally on the device at the moment the Pet is created and is stored in that save.
Reloading never redraws it.

## Palettes

Each Pet Definition declares its own allowed palettes, so only animal-appropriate color
themes are reachable:

- Kitten: cream, ginger, smoke, tuxedo (no blue)
- Capybara: golden, tawny, cocoa, ash
- Reindeer: fawn (default), chestnut, pale, walnut

The first palette in a definition's list is that animal's default palette. Defaults exist
only for deterministic fallback, not as a preference weight; draws are uniform over the
lists.

## Patterns

Each Pet Definition declares its own allowed patterns, including `plain` (the default
pattern, listed first):

- Kitten: plain, tabby, socks, calico
- Capybara: plain, mottled, dark-legs
- Reindeer: plain, dappled, saddle, dark-legs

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

## Rendering

The rendered Pet roots carry `data-pet`, `data-palette`, and `data-pattern` and receive
the active palette's seven role colors as `--pet-*` CSS custom properties. Unknown
palette/pattern values fall back to the species default palette and `plain`.

## Persistence

The save version is 6. Each saved Pet carries its coat. v4 → v5 migration draws one random
coat per saved Pet; v5 → v6 converts positions. Reloads never redraw the coat.

## Out of scope

- Player-facing coat picker, reroll, color editor, or display of palette/pattern names.
- Tinting the egg shell or shop egg preview with the Pet's Coat.
- Shared global palette pool or cross-species palettes.
- Heredity, breeding, or passing coats from parents to offspring.
- Seasonal, event, purchasable, unlockable, or achievement-based palettes/patterns.
- New Pets, new species-specific gameplay, or species-specific coat rules.
- Cloud sync, accounts, cross-device Coat identity, or save export/import.
