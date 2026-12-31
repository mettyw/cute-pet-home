# ADR-0020: Pet ID identity and multiple Pets per Pet Definition

## Status

Accepted

## Context

ADR-0010 originally allowed at most one **Pet** per **Pet Definition**, and the save used
the **Pet Definition** id itself as each **Pet**'s identity. Several players' **Pets**
therefore could not share an animal kind: the shop hid an owned species, **Pet Exchange**
rejected a code for an owned **Pet Definition**, and loading a save dropped duplicate
entries. Per-**Pet** state (names, **Coats**, **Coat Sections**, outfits, stages,
progress, positions, moods, and UI targeting) already needs individual identity, and
duplicate **Pets** of one animal must keep all of it independent.

## Decision

- **Separate Pet ID from Pet Definition id.** Every **Pet** carries a unique, stable
  **Pet ID** (`id`) plus its `definitionId` (the **Pet Definition** id). Species content
  (assets, display names, default names, palettes, patterns, **Coat** resolution,
  **Exchange Code** index, and the species `data-pet` attribute) resolves through
  `definitionId`; all individual-**Pet** state, operations, UI session state, and
  `data-pet-id` attributes target the **Pet ID**.
- **Monotonic id allocation.** The save persists a `nextPetId` counter (and the engine
  state mirrors it). Every creation path — fresh starter, bought egg, received **Pet** —
  allocates the next id and advances the counter. Within a save, ids are never reused
  after a **Pet** leaves via **Pet Exchange** or debug deletion; a reset discards the
  save and starts a fresh save with a clean counter starting at 1.
- **Save version 9 with duplicate-preserving migration.** The v8 → v9 migration moves
  each saved **Pet**'s old `id` (**Pet Definition** id) into `definitionId`, allocates a
  fresh unique **Pet ID** for every entry in acquisition order, and sets `nextPetId`
  after the last allocated id; all other fields are preserved and duplicate definitions
  in a saved list are kept, never deduplicated. Older saves chain through v1–v8 to v9.
  Restoring a v9 save preserves every **Pet** and its independent state; missing, empty,
  malformed, or duplicate **Pet IDs** are repaired with fresh ids and the counter is
  raised above every restored id; an unknown or missing `definitionId` falls back to the
  first configured **Pet Definition** per entry.
- **Any number of Pets per Pet Definition.** Buying the same priced egg again while a
  grown copy exists succeeds once no egg or **Hatchling** is waiting; **Pet Exchange**
  receives a valid code even when the definition is already owned in egg, **Hatchling**,
  or **Grown Pet** stage. The one-growing-**Pet**-at-a-time purchase rule and the
  last-**Pet** send guard remain.
- **Reusable self-contained Exchange Codes.** The **Exchange Code** format/version and
  capacity limits are unchanged and carry the **Pet Definition**, **Coat**, and **Pet
  Name**, not a **Pet ID**. The same code or link may therefore be received repeatedly,
  each time creating a new independent **Pet** with a new **Pet ID**; the send chooser,
  eligibility, and thank-you redemption are keyed by the exact **Pet ID**, so redeeming
  removes only the chosen individual and leaves same-definition siblings and their
  outfits intact. The false already-owned receive rejection is removed.

## Consequences

- **ADR-0010** is amended: purchasable eggs and the one-growing-**Pet**-at-a-time rule
  remain, while the one-of-each-**Pet** rule and ownership hiding are removed.
- **ADR-0013** is amended: every priced egg is always sold, including the starter's
  species and additional copies, without hiding owned animals.
- **ADR-0016** is amended: the already-owned receive guard is removed; the code format,
  thank-you handshake, and remaining guards are unchanged.
- The save schema grows version 9 (`definitionId`, **Pet IDs**, `nextPetId`); existing
  saves migrate losslessly and duplicates survive reloads. Duplicate **Pet Names** are
  allowed, and two same-definition **Pets** with the same **Coat** and name encode to the
  same reusable **Exchange Code**.
- Render roots keep `data-pet` for species content/tests and add `data-pet-id` for exact
  duplicate targeting; per-**Pet** session maps and dialog targets use the **Pet ID**.
