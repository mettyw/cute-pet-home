# ADR-0018: Reserve the hatch anchor in Room layout and frame the egg with the Wardrobe

## Status

Accepted

## Context

ADR-0015's dynamic center-relative Room layout resolved collisions among placed objects
but did not reserve space for the growth-stage egg/Hatchling anchored at the Hatch
Center. The starter Wardrobe at `18.4375, 62` therefore overlapped the egg on the
reference portrait phone and desktop layouts, hiding part of both.

The egg is centered on the Hatch Center while the Wardrobe is wider than the half-viewport
available to its right, so the egg and Wardrobe cannot both fit inside a centered
one-viewport canvas without overlapping. The layout revision must keep both visible and
separate while preserving the Hatch Center as the horizontal origin and keeping placed
objects non-overlapping across viewport aspects.

## Decision

- **Reserved hatch-anchor footprint.** `calculateRoomLayout` computes an immovable
  growth-stage footprint at the Hatch Center, mirroring the `.egg-wrap`/`.hatchling` CSS
  sizes: width `16/11 × pet size` (`40` cqw phone / `32` cqw desktop), height
  `18/11 × pet size` (`45` / `36` cqw), centered at `52%` Room height
  (`hatchAnchorFootprint` in `src/engine/room-layout.ts`). It is reserved in every Pet
  stage so placements do not jump on hatching or growth.
- **Outward clearance.** Before placed-object collision resolution, any placed footprint
  intersecting the hatch anchor shifts outward (left for negative `x`, right otherwise)
  to leave a `0.5` cqw gap. Subsequent item-item shifts only move outward, preserving the
  clearance. No placed object may intersect the anchor or another placed object.
- **Revised catalog placements.** The Wardrobe moves right to `50.0625, 62` (0.5 cqw
  clear of the wider mobile Hatchling footprint) and the sofa moves right to
  `117.665, 66` (keeping roughly its previous gap from the Wardrobe). Trampoline and swing
  placements are unchanged.
- **Opening framing.** Loading, resetting, and leaving the shop after buying an egg frame
  the growth-anchor and Wardrobe union span in the viewport, clamped to the canvas pan
  bounds; when the Makeup Mirror is placed its resolved footprint is included in the union
  so the egg, Wardrobe, and mirror are all at least partially visible at once. On the
  reference phone (390×844) the starter canvas spans `[-50, 81.625]` cqw (width `131.625`)
  and both the egg and Wardrobe are visible side by side (Hatch Center about `20.2%` from
  the left); the rug is reached by panning left. On desktop (1280×720) the starter canvas
  spans `[-50, 75.7125]` cqw (width `125.7125`) and the opening view clamps to its right
  edge (Hatch Center about `24.3%` from the left). Layout changes preserve the Hatch
  Center's screen position where the new pan bounds allow and clamp otherwise, as before.

## Consequences

- The fresh starter Room is wider than one viewport on phone and desktop, so background
  panning is available immediately; the rug starts off-screen at the phone opening view.
- `docs/specs/room-layout.md`, `docs/layout-scheme.md`, `docs/architecture.md`,
  `GLOSSARY.md`, ADR-0012/0015, unit tests, and e2e layout tests describe the reserved
  anchor, revised placements, and paired opening framing.
