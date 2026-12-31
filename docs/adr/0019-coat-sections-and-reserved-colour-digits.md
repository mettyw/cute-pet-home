# ADR-0019: Per-section Coat palettes, dialog Room Items, and reserved Exchange Code colour digits

## Status

Accepted

Amended 2026-12-31 by ADR-0020: the Coat section fields persist unchanged in save
version 9 and the migration chain continues v8 → v9.

## Context

A purchasable **Makeup Mirror** **Room Item** lets the player recolor a **Grown Pet**'s
**Coat Sections** for free. The **Coat** keeps its drawn base **Palette** and **Pattern**,
but every section (**Fur**, **Belly**, **Markings**) needs its own **Palette** choice from
the **Pet Definition**'s existing palette list, persisted in save version 8 and carried
across devices by the **Exchange Code**. Bumping the Exchange Code version would orphan
valid codes and waste the three reserved colour digits that version 1 set aside for
exactly this fixed-choice picker; the config caps of 100 **Pet Definitions** and 8
palettes/patterns per definition must remain sufficient.

The **Makeup Mirror** is also the first **Room Item** that opens a dialog on drop rather
than triggering a pet-play interaction. Pet-play Room Items (sofa, trampoline, swing) are
automatic play targets, **Desire** candidates, interaction spots, and interactive
animations; a drop-dialog object like the **Makeup Mirror** (and the **Wardrobe**
**Closet** fixture) must be classified separately so it stays permanent and
layout-participating without becoming a Desire or autonomous play target and without
triggering hearts or expression changes.

## Decision

- **Coat section model.** A `Coat` carries the drawn base `palette` and `pattern` plus
  one palette ID per Coat Section: `fur`, `belly`, and `markings`. New Pets (starter,
  bought egg, receive, reset) start all three sections equal to their drawn base
  palette. The section-to-role mapping is fixed and covers every existing palette role
  once: Fur controls `furLight`/`furMid`/`furDark`/`outline`, Belly controls
  `bellyLight`/`bellyDark`, and Markings controls `marking`. Section options are the Pet
  Definition's existing `palettes` in config order; no new config fields, color values,
  or asset formats are added.
- **Free pure set-section rule.** A pure engine operation (`setCoatSection`) validates
  the Coat Section and chosen palette against the Pet Definition, updates only that
  Pet's chosen section, rejects unknown sections or palettes without changing state, and
  treats choosing the current color as a valid no-op. It costs no Coins and requires no
  mirror-ownership state; the UI only reaches it from a placed Makeup Mirror.
- **Deterministic per-section resolution.** Resolution shares one rule between engine
  restore and UI rendering: the base palette falls back to the definition's first
  palette, the pattern to `plain`, and each missing/malformed/unknown section choice
  falls back to the resolved base palette — never a random draw.
- **Section rendering.** Rendered Pet roots apply each section's chosen palette roles as
  the existing `--pet-*` custom properties while keeping `data-palette` on the drawn base
  palette and `data-pattern` on the drawn pattern. Missing or invalid role colors leave
  the SVG fallback colors in place.
- **Save version 8.** v7 → v8 copies each saved Pet's base palette ID into its `fur`,
  `belly`, and `markings` choices, leaving every other field unchanged; older migration
  chains pass through, unknown future versions reject, corrupt saves return null, and
  restore never redraws a coat. Reset draws fresh sections equal to the new palette; the
  debug purchase reset does not touch section choices.
- **Reuse reserved Exchange Code colour digits.** Version 1's five base-8 colour digits
  keep the palette index and pattern index and now use the three previously reserved
  digits for the Fur, Belly, and Markings palette indices as offsets relative to the base
  palette index modulo 8 (`0` = same palette as base). Legacy codes with `000` decode
  unchanged. A decoded section palette index outside the receiving definition's palette
  list rejects as `invalid-coat` with no state change. Code version, length, checksum,
  name, pet index, thank-you flow, and the 100/8/8 capacity caps stay unchanged.
- **Dialog Room Item classification.** Room Items split into pet-play interactions
  (Desire candidates, autonomous play, play spots, interaction animations and hearts)
  and drop-dialog interactions (permanent Room Items like the Makeup Mirror that open a
  dialog on a Grown Pet drop, record the room interaction, and have no pet-play, Desire,
  or autonomous behavior). The Wardrobe's Closet remains a fixture dialog interaction.

## Considered Options

- **Separate per-section palette config lists** — rejected: would duplicate curated
  species palettes, allow off-palette colors, need new art review, and could exceed the
  8-palette code cap.
- **Bump the Exchange Code version for section choices** — rejected: version 1's three
  reserved colour digits exist for this picker, and a new version would orphan working
  codes for no format benefit.
- **Map sections to anatomy (head, body, paws)** — rejected: the palette roles do not
  split by anatomy; grouping `outline` with Fur keeps outlines a coherent shade of that
  fur, and grouping belly and marking roles keeps gradients and marking layers coherent.
- **Random fallback for invalid section choices** — rejected: restores must be
  deterministic and never redraw a saved look.
- **Treat the Makeup Mirror as a pet-play interaction** — rejected: it would become a
  Desire and autonomous play target, show hearts/expressions, and create play spots.

## Consequences

- Saved Pets carry three short palette ID strings each; existing saves migrate once at
  v7 → v8 with no visible look change.
- Older game versions may reject customized Exchange Codes (documented out of scope);
  the new version decodes all legacy zero-digit codes unchanged.
- The palette cap stays at 8 per Pet Definition, so every section choice fits one base-8
  digit and every option remains animal-appropriate by construction.
- Adding a new Pet automatically gains section color options from its configured
  palettes with no engine-specific or new palette-list work.
