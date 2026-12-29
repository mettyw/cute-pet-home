# Spec: Persistence and save

**Status:** current

> Consolidates the save, migration, and persistence rules from the living game spec and
> the pet-coats, capybara-pet, multi-pet-prep, and pet-exchange feature specs. Implements
> ADR-0006 (versioned local save with migration).

## Save format

Saves live in browser `localStorage` under `kitten-game-save`. Automatic save on every
state change; restore on load. No accounts, no server, no general export/import; the one cross-device transfer is a **Pet Exchange**, which changes only `pets` and `coins` through the normal save path.

`SaveState` (version 7):

```ts
interface SaveState {
  version: 7;
  pets: SavedPet[];        // one entry per Pet
  coins: number;
  cookies: number;
  ownedItems: string[];    // room items only; outfits are per-Pet
  placedFurniture: string[];
  completedPrompts: string[];
  interactedItems: string[];
}
```

Each `SavedPet` carries: `id`, `name` (a **Pet Name**), `coat` (palette + pattern),
`stage`, `position` (center-relative cqw x + Room-height percent y), egg/baby progress,
and `ownedOutfits` / `equippedOutfits`. Session-only fields (moods, tap clock, reactions)
start fresh on every load.

## Migration chain

Save version 7. Migration chain:

- v1 → v2: adds the cookie inventory (cookies: 0)
- v2 → v3: adds the active pet id (falls back to the first configured Pet)
- v3 → v4: per-Pet state (wraps single-pet fields into `pets[]`, moves outfits from
  `ownedItems` to the Pet's `ownedOutfits`)
- v4 → v5: draws one random Coat per saved Pet from the Pet Definition it resolves to
  (unknown/missing-pet-id fallback applies first) and persists it
- v5 → v6: converts each Pet's stored x from fixed-canvas room percent to the
  center-relative cqw offset `(x - 50) * 3`, leaving y, Coats, and all owned/placed items
  unchanged
- v6 → v7: normalises every non-empty **Pet Name** to 1–16 lowercase letters `a–z`
  (umlauts spelled out as `ae`/`oe`/`ue`/`ss`, other non-letters dropped, truncated to
  16) and falls back to the **Pet Definition**'s first default name (lowercase) when
  nothing remains, leaving empty names for unnamed eggs and **Hatchlings** and every
  other field unchanged

Older saves pass through the whole chain (v1 → v2 → v3 → v4 → v5 → v6 → v7). Unknown
future versions are rejected and a fresh game starts. Corrupt saves return null and start
fresh.

## Coat persistence

A restored Pet keeps its saved Coat and never redraws it. A missing, malformed, or
unknown palette or pattern is replaced on that axis only with the deterministic default
(the definition's first palette; `plain`), keeping the valid half with no random draw.
Save round-tripping preserves the Coat.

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
