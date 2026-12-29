# ADR-0014: Dynamic center-relative Room layout and permanent interactable Room Items

## Status

Accepted

## Context

ADR-0004 fixed every room position as a percentage of one 1200×600 room canvas
(`public/assets/room.svg`, three viewport widths wide) and ADR-0009 panned that fixed
wider layer. On a portrait phone the initial view centred the middle third, leaving the
rug mostly off-screen to the left and the **Wardrobe** off-screen to the right. The
scrollable width was always the same whether only the starter furniture or every
**Room Item** was placed, so early play had empty panning space and buying an item did
not grow the Room around the hatch point. Room Items were placed at fixed canvas
percentages, the main game spec allowed multiple items to occupy the same position, and
placed objects could overlap.

Interactable **Room Items** could also be removed from the Room and re-placed from the
shop even though they are the furniture players collect. Wearable outfits must stay
removable from a **Pet** in its **Closet**.

This decision replaces the fixed-canvas horizontal room-percentage scheme of ADR-0004
and the fixed-width/pan-range/walkable-bounds consequences of ADR-0009. The vertical
room-height percentage convention of ADR-0004 remains. ADR-0002 (config-driven
placements), ADR-0006 (versioned save migration), and ADR-0012 (pet-relative item
sizes) continue to apply.

## Decision

- **Dynamic center-anchored canvas.** The hatch center (the egg/Hatchling horizontal
  center) is origin `0`. Horizontal coordinates are **cqw** (`1` unit = 1% of the
  `#room` viewport width; negative left, positive right). The shared layout lives in
  `src/engine/room-layout.ts` (`calculateRoomLayout`): with an edge margin of `2` cqw
  (`ROOM_EDGE_MARGIN_CQW`) and a minimum width of one viewport (`100` cqw,
  `MIN_ROOM_WIDTH_CQW`), `left = min(-50, minItemLeft - 2)`,
  `right = max(50, maxItemRight + 2)`, `width = right - left`, and
  `centerPercent = (0 - left) / width * 100`. The `.room` layer is `width%` wide, items
  and Pets render at `(x - left) / width * 100%`, and the canvas is recomputed from the
  currently placed set (starter-only, partial saves, debug reset, purchases) and is
  never narrower than the viewport. Pan range is
  `max(0, canvasWidth - viewportWidth)`.
- **Defined center-relative placements.** Every placed object has a placement relative
  to the hatch center. Catalog Room Items and the Wardrobe fixture carry
  `position: { x, y }` in `public/config/game.json`: `x` is the signed cqw offset from
  the hatch center and `y` is top-down Room-height percent. Fallback decorations (rug,
  window) use the same scheme in `DECORATION_PLACEMENTS` in
  `src/engine/room-layout.ts` with fixed cqw widths. Outfits ignore Room placement.
  Rendered positions derive from the placement and shared layout, so adding an item
  never moves an existing object or the hatch center. Current placements: wardrobe
  `18.44, 62` (width `2.15`); sofa `86.04, 66` (`2.33`); trampoline `-83.63, 78`
  (`2.3`); swing `-151, 74` (`2.4`); rug `-26, 88` (`40` cqw); window `60, 12`
  (`18` cqw). Catalog widths are multiples of `--pet-size` (ADR-0012), so rendered width
  is `width × petSizeCqw`.
- **Initial portrait framing.** On load, and after buying an egg when leaving the shop,
  the view centres on the hatch center. With only the starter rug and Wardrobe placed,
  the canvas is one viewport (`[-50, 50.0025]` cqw on mobile, where the Wardrobe's right
  edge plus the `2` cqw margin reaches `50.0025`; `[-50, 50]` cqw on desktop), the rug's
  center sits `24` cqw (about a quarter of the viewport width) from the left border, the
  Wardrobe's right edge sits `2` cqw inside the right border on the portrait phone
  view, the hatch center is centered, and no panning is possible.
- **Non-overlap contract.** No two placed objects may have intersecting rendered
  footprints for any subset of placed objects, in any purchase order, at phone and
  desktop pet sizes, or after a resize/orientation change. Placements are spaced using
  each object's rendered width plus margin, and the canvas expands outward instead of
  letting footprints collide. This replaces the earlier rule that multiple items may
  occupy the same position. The current placements (rug, Wardrobe, sofa, trampoline,
  swing) satisfy the contract at both pet-size breakpoints.
- **Dynamic walkable floor and interaction geometry.** The shared layout derives the
  **Grown Pet**'s horizontal bounds from the current canvas extent, inset by the Pet's
  half-width: `minX = left + petSizeCqw / 2`, `maxX = right - petSizeCqw / 2`; vertical
  bounds stay `ROOM_MIN_Y = 70` to `ROOM_MAX_Y = 92`. `ROOM_MIN_X` / `ROOM_MAX_X`
  (`-36.25` / `36.25`) remain the defaults for a one-viewport canvas at mobile pet
  size. `petWanderTarget`, `movePetToward`, `setPetPosition`, and
  `interactionApproachSpot` take the current bounds. Interaction spots for playable
  Room Items resolve from the catalog placement (`x = placement.x`,
  `y = placement.y - 8`) and are clamped to the bounds for approach. Rendering, drag
  targeting, autonomous play, item desires, and Room Prompts consume the same resolved
  layout.
- **Center-relative Pet coordinates and save v5.** `PetState.position.x` is a
  center-relative cqw offset (`0` = hatch center, positive right) and `position.y`
  stays Room-height percent, so growing or shrinking the canvas never moves a Pet.
  `SaveState.version` and `CURRENT_SAVE_VERSION` are `5`; the v4→v5 migration converts
  each Pet's stored fixed-canvas x with `(x - 50) * 3` and leaves y, every Pet, and all
  owned/placed items unchanged, following the existing v1→v2→v3→v4 chain (ADR-0006). A
  restored or stale non-interacting Pet outside the current bounds is clamped into the
  walkable floor once the layout is known.
- **Background coverage.** `room.svg` keeps `viewBox="0 0 1200 600"` and its vertical
  wall/baseboard/floor percentages unchanged, and tiles horizontally across the full
  dynamic canvas (`repeat-x left center / auto 100%`) so there are no gaps at any
  canvas width. `#room` stays the clipping viewport; the pan layer takes the computed
  width. The egg, Hatchling, and room-level prompt bubbles stay anchored to
  `--hatch-x` (`centerPercent%`), with room-level prompt bubbles `36` cqw right of the
  hatch center.
- **Drag panning preserved.** ADR-0009's pointer-drag panning remains: mouse, touch,
  and pen drag on the Room background only, with no mouse wheel and no scrollbar. The
  pan is preserved and clamped when the layout changes, the hatch center keeps its
  screen position when the Room grows or shrinks, loading the game centers the hatch
  center, and buying an egg recenters on leaving the shop. Fixed viewport UI (HUD,
  action buttons, prompt cards, cookie jar, bottle) does not pan.
- **Permanent interactable Room Items.** A catalog Room Item with a non-null
  `interaction` (sofa, trampoline, swing today) is permanent once bought:
  `removeRoomItem` refuses fixtures, starter furniture, and interactable Room Items;
  `createEngine` adds fixtures and owned-but-unplaced interactable Room Items to
  `placedFurniture` on load, repairing older saves. The shop shows an owned
  interactable Room Item as already in the Room with a disabled localized label
  (`Im Zimmer` / `In the room`) and no remove or place action; non-interactable Room
  Items keep free remove/place for future content. Wearable outfits keep per-Pet
  buy/equip/take-off in the Closet: taking off removes only from `equippedOutfits` and
  leaves it in `ownedOutfits`, re-wearable at no cost. The developer-only debug purchase
  reset remains an exception that resets sandbox purchases.

## Consequences

- ADR-0004's fixed-canvas horizontal room percentages are superseded; the vertical
  Room-height percentage convention remains.
- ADR-0009's pointer-drag panning remains, with a dynamic pan range and dynamic
  walkable bounds as amended there.
- ADR-0012's pet-relative widths stay unchanged; the old fixed-canvas positions are
  replaced by center-relative placements (amended in ADR-0012).
- ADR-0002 stays valid: adding a Room Item is a config entry with a placement and width,
  and the canvas grows automatically. New placements must keep rendered footprints
  non-overlapping at phone and desktop pet sizes.
- Existing saves migrate to version 5 without losing Pets, items, outfits, or placed
  furniture; owned-but-unplaced interactable Room Items are restored to the Room.
- `docs/layout-scheme.md` is the source of truth for regions, bounds, placements, and
  depth; the main game spec and e2e suite verify framing, dynamic growth, panning, and
  non-overlap.
