# ADR-0012: Room items sized from the Pet with a 120 cm child reference

## Status

Accepted; amended by ADR-0015 (center-relative placements and layout) and ADR-0018
(hatch-anchor clearance and revised placements).

## Context

Room furniture (sofa, trampoline, swing, wardrobe) was previously sized in fixed `cqw` viewport percents
(sofa `40cqw`, trampoline `37.5cqw`, swing `30cqw`, wardrobe `22cqw`). This made furniture size independent of
the pet, so items could look too large or too small relative to the pet depending on the viewport. The pet
itself is sized with `--pet-size` (`27.5cqw` mobile / `22cqw` desktop), but furniture ignored that unit.

Ticket 52 sizes interactable room objects from the pet, using a 120 cm child reference: the Grown Pet's
sprite width is the single reference unit, and each interactable's catalog `width` is a multiple of it.

## Decision

- Introduce a single CSS custom property `--pet-size` on `:root` (`27.5cqw` mobile, `22cqw` desktop at
  `min-width: 720px`), used by `.pet-wrap` in `src/style.css`.
- Catalog `width` for room items and fixtures becomes a multiple of the Grown Pet's sprite width
  (`--pet-size`); the shared layout resolves the rendered width in cqw from the current
  `--pet-size`, and `src/ui/room.ts` applies that resolved width.
- Catalog `width` values: sofa `2.33`, trampoline `2.3`, swing `2.4`, wardrobe `2.15`.
- Non-interactable fallbacks (rug, window) keep their fixed sizes in
  `DECORATION_PLACEMENTS` in `src/engine/room-layout.ts` (originally `FURNITURE_POSITIONS`
  in `src/ui/room.ts`; moved in ADR-0015).
- `CatalogItem.width` in `src/engine/types.ts` is documented as "a multiple of the Grown Pet's sprite width
  (`--pet-size`); defaults to 1× pet size".

## Consequences

- Furniture now scales with the pet: on mobile, sofa ≈ 64% of viewport width, trampoline ≈ 63%, swing ≈ 66%,
  wardrobe ≈ 59%.
- Fixed positions were re-spaced for the larger items at the time (trampoline
  `x≈12.5, y=78`; swing `x≈38, y=74`; sofa `x≈63.7, y=66`; wardrobe `x≈88, y≈68`);
  ADR-0015 replaced these fixed-canvas room percentages with center-relative placements.
- Existing interactions still line up: pet naps on sofa, bounces on trampoline, rides swing, dropping on
  Wardrobe opens Closet (play interaction spot is `position.x, position.y − 8` in center-relative
  coordinates).
- Tests updated: position/spot assertions, new config test for positive pet-relative widths, new e2e check
  that each interactable is at least ~2× pet sprite width, stays within the room, and has no horizontal
  overlap.
- Docs updated: spec.md (Room, Configuration, Graphics and animation), docs/layout-scheme.md
  ("Interactable object scale" section), docs/art-style-guide.md, this ADR.

## Amendment by ADR-0015

The pet-relative sizing decision stays unchanged (`width × --pet-size`). ADR-0015
replaced the fixed-canvas placement scheme:

- Catalog placements are center-relative cqw offsets from the Hatch Center plus a
  Room-height percent: wardrobe `50.0625, 62`; sofa `117.665, 66`; trampoline `-132, 78`;
  swing `-200, 74`; makeup-mirror `-75, 64`; fallback rug `-26, 88` (`40cqw`); fallback
  window `60, 12` (`18cqw`).
- Fallback sizes and placements live in `DECORATION_PLACEMENTS`
  (`src/engine/room-layout.ts`), not `FURNITURE_POSITIONS` (`src/ui/room.ts`).
- The layout calculation accounts for each object's rendered footprint (width and SVG
  aspect height) at the current pet size and viewport aspect, resolves any overlapping
  footprints outward, and keeps all placed objects non-overlapping; see
  `docs/adr/0015-dynamic-center-relative-room-layout.md` and `docs/layout-scheme.md`.
