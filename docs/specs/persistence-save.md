# Spec: Persistence and save

**Status:** current

> Consolidates the save, migration, and persistence rules from the living game spec and
> the pet-coats, capybara-pet, multi-pet-prep, pet-exchange, and duplicate-pets feature
> specs. Implements ADR-0006 (versioned local save with migration) and ADR-0020
> (**Pet ID** identity, save v9, and multiple **Pets** per **Pet Definition**).

## Save format

Saves live in browser `localStorage` under `kitten-game-save`. Automatic save on every
state change; restore on load. No accounts, no server, no general export/import; the one cross-device transfer is a **Pet Exchange**, which changes only `pets` and `coins` through the normal save path.

`SaveState` (version 9):

```ts
interface SaveState {
  version: 9;
  pets: SavedPet[];        // one entry per Pet
  nextPetId: number;       // monotonic counter for the next unique Pet ID
  coins: number;
  cookies: number;
  ownedItems: string[];    // room items only; outfits are per-Pet
  placedFurniture: string[];
  completedPrompts: string[];
  interactedItems: string[];
}
```

Each `SavedPet` carries: `id` (the unique **Pet ID**), `definitionId` (the **Pet
Definition** id), `name` (a **Pet Name**), `coat` (base palette, pattern, and
Fur/Belly/Markings section palette IDs), `stage`, `position` (center-relative cqw x +
Room-height percent y), egg/baby progress, and `ownedOutfits` / `equippedOutfits`.
The **Pet ID** is distinct from the **Pet Definition** id, so several **Pets** of the
same definition can coexist with independent state. `nextPetId` advances on every
creation and never decreases or reuses an id after a **Pet** leaves. Session-only fields
(moods, tap clock, reactions) start fresh on every load.

## Migration chain

Save version 9. Migration chain:

- v1 → v2: adds the cookie inventory (cookies: 0)
- v2 → v3: adds the active pet id (falls back to the first configured Pet)
- v3 → v4: per-Pet state (wraps single-pet fields into `pets[]`, moves outfits from
  `ownedItems` to the Pet's `ownedOutfits`)
- v4 → v5: draws one random Coat per saved Pet from the Pet Definition it resolves to
  (unknown/missing-pet-id fallback applies first) and persists it, with all three section
  choices equal to the drawn palette
- v5 → v6: converts each Pet's stored x from fixed-canvas room percent to the
  center-relative cqw offset `(x - 50) * 3`, leaving y, Coats, and all owned/placed items
  unchanged
- v6 → v7: normalises every non-empty **Pet Name** to 1–16 lowercase letters `a–z`
  (umlauts spelled out as `ae`/`oe`/`ue`/`ss`, other non-letters dropped, truncated to
  16) and falls back to the **Pet Definition**'s first default name (lowercase) when
  nothing remains, leaving empty names for unnamed eggs and **Hatchlings** and every
  other field unchanged
- v7 → v8: copies each saved Pet's palette ID into its `fur`, `belly`, and `markings`
  section choices, leaving its base palette, pattern, name, stage, position, egg/baby
  progress, outfits, and every other save field unchanged
- v8 → v9: moves each saved Pet's old `id` (the **Pet Definition** id) into
  `definitionId`, allocates a fresh unique **Pet ID** for every entry in acquisition
  order, and sets `nextPetId` after the last allocated id; every other field is unchanged
  and duplicate definitions in a saved list are all preserved, never deduplicated

Older saves pass through the whole chain (v1 → v2 → v3 → v4 → v5 → v6 → v7 → v8 → v9).
Unknown future versions are rejected and a fresh game starts. Corrupt saves return null
and start fresh.

## Coat persistence

A restored Pet keeps its saved Coat and never redraws it. A missing, malformed, or
unknown base palette or pattern is replaced on that axis only with the deterministic
default (the definition's first palette; `plain`). Each section choice is validated
against the definition's palette list; a missing, malformed, or unknown section falls
back to the resolved base palette, keeping valid sections with no random draw. Save
round-tripping preserves the base palette, pattern, and section choices. Reset draws a
fresh starting Pet whose sections all equal its new drawn palette; the debug purchase
reset leaves coat section choices untouched.

## Position migration

v5 → v6 converts saved Pet x positions from fixed-canvas room percent to center-relative
cqw offsets. A restored non-interacting Pet whose position falls outside the current
dynamic Room bounds is clamped onto the walkable floor once the layout is known.

## Pet Name persistence

A **Pet Name** is 1–16 letters `a–z`, stored lowercase and rendered with its first letter
capitalised. Default names from config are display strings; when assigned they are
stored in normalised lowercase form. Renaming normalises input with the same rule (empty
input leaves the name unchanged). Restoring resolves a saved non-empty name with the same
normalisation and default fallback, so the stored name always satisfies the rule; an
empty name stays empty for an unnamed egg or **Hatchling**.


## Pet identity and restoration

Each **Pet** is identified by its unique **Pet ID** (`id`), while its `definitionId`
selects the **Pet Definition** used for assets, display name, default names, palettes,
patterns, **Coat** resolution, and the **Exchange Code** index. Restoring a save preserves
every entry in acquisition order, including multiple **Pets** of one definition, and
never deduplicates by definition. A missing, empty, malformed, or duplicate **Pet ID** is
replaced by a freshly allocated id, and the counter is raised above every restored id;
an unknown or missing `definitionId` falls back to the first configured **Pet Definition**
per entry.
