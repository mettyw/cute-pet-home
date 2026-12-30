# ADR-0015: Dynamic center-relative Room layout and permanent interactable Room Items

## Status

Accepted; amended by ADR-0018 (hatch-anchor clearance, revised Wardrobe/sofa placements,
and opening framing of the egg and Wardrobe together).

## Context

ADR-0004 fixed every room position as a percentage of one 1200×600 room canvas
(`public/assets/room.svg`, three viewport widths wide) and ADR-0009 panned that fixed
wider layer. On a portrait phone the initial view centred the middle third, leaving the
rug mostly off-screen to the left and the **Wardrobe** off-screen to the right. The
scrollable width was always the same whether only the starter furniture or every
**Room Item** was placed, so early play had empty panning space and buying an item did
not grow the Room around the **Hatch Center**. Room Items were placed at fixed canvas
percentages, the main game spec allowed multiple items to occupy the same position, and
placed objects could overlap.

Interactable **Room Items** could also be removed from the Room and re-placed from the
shop even though they are the Room Items players collect. Wearable outfits must stay
removable from a **Pet** in its **Closet**.

This decision replaces the fixed-canvas horizontal room-percentage scheme of ADR-0004
and the fixed-width/pan-range/walkable-bounds consequences of ADR-0009. The vertical
room-height percentage convention of ADR-0004 remains. ADR-0002 (config-driven
placements), ADR-0006 (versioned save migration), and ADR-0012 (pet-relative item
sizes) continue to apply.

## Decision

- **Dynamic center-anchored canvas.** The **Hatch Center** (the egg/Hatchling horizontal
  anchor) is origin `0`. Horizontal coordinates are **cqw** (`1` unit = 1% of the
  `#room` viewport width; negative left, positive right). The shared layout lives in
  `src/engine/room-layout.ts` (`calculateRoomLayout`) and receives the current Room
  height in cqw (`(roomHeight / roomWidth) * 100`). It first resolves each placed
  object's 2D footprint box in cqw from its defined placement, rendered width and
  asset-aspect height (`rug 80/140`, `wardrobe 150/120`, `sofa 80/140`,
  `trampoline 70/120`, `swing 100/120`, `makeup-mirror 160/120`, `window 110/90`; unknown ids use a square
  fallback). Intersecting footprints are separated by shifting the right-side/positive
  item outward right, or the later item outward away from the Hatch Center otherwise,
  until boxes are disjoint with a `0.5` cqw gap; non-intersecting items are never
  shifted. The canvas bounds are then derived from the post-resolution boxes with an
  edge margin of `2` cqw (`ROOM_EDGE_MARGIN_CQW`) and a minimum width of one viewport
  (`100` cqw, `MIN_ROOM_WIDTH_CQW`):
  `left = min(-50, minResolvedLeft - 2)`, `right = max(50, maxResolvedRight + 2)`,
  `width = right - left`, `centerPercent = (0 - left) / width * 100`. The `.room` layer
  is `width%` wide, items and Pets render at `(x - left) / width * 100%`, and the canvas
  is recomputed from the currently placed set (starter-only, partial saves, debug reset,
  purchases) and is never narrower than the viewport. Pan range is
  `max(0, canvasWidth - viewportWidth)`.
- **Defined center-relative placements.** Every placed object has a placement relative
  to the Hatch Center. Catalog Room Items and the Wardrobe fixture carry
  `position: { x, y }` in `public/config/game.json`: `x` is the signed cqw offset from
  the Hatch Center and `y` is top-down Room-height percent. Fallback decorations (rug,
  window) use the same scheme in `DECORATION_PLACEMENTS` in
  `src/engine/room-layout.ts` with fixed cqw widths. Outfits ignore Room placement.
  Rendered positions derive from the placement and shared layout; an item is never
  moved unless collision resolution shifts it at the current viewport aspect. Current
  placements: wardrobe `50.0625, 62` (width `2.15`); sofa `117.665, 66` (`2.33`);
  trampoline `-132, 78` (`2.3`); swing `-200, 74` (`2.4`); makeup-mirror `-75, 64`
  (`1.75`); rug `-26, 88` (`40` cqw); window `60, 12` (`18` cqw). Catalog widths are multiples of `--pet-size` (ADR-0012,
  `27.5` cqw mobile / `22` cqw desktop), while offsets are viewport cqw, so sizes in
  cqw (and therefore some relative spacing) change at the pet-size breakpoint.
- **Initial portrait framing (amended by ADR-0018).** On load, on reset, and after
  buying an egg when leaving the shop, the view frames the growth-stage anchor and the
  always-present Wardrobe together (the union span centered in the viewport, clamped to
  the canvas pan bounds). At the reference phone aspect (390×844) the starter canvas
  spans `[-50, 81.625]` cqw (width `131.625`) so the egg and Wardrobe are visible side
  by side without overlap and the rug is reached by panning left; at desktop (1280×720)
  it spans `[-50, 75.7125]` cqw (width `125.7125`) and clamps to the right canvas edge.
  Layout changes preserve the Hatch Center's screen position.
- **Collision-aware non-overlap contract.** No two placed objects may have intersecting
  rendered footprints for any subset of placed objects, in any purchase order, at the
  phone/desktop sizes, shorter portrait aspects, and landscape/rotation viewports, or
  after resize/orientation changes. The resolver operates on all placed objects
  together (rug, Wardrobe, sofa, trampoline, swing and any future Room Item) using the
  current Room aspect; it never relies on tuned placements alone. This replaces the
  earlier rule that multiple items may occupy the same position. Tests cover 390×844,
  1280×720, 375×667, 360×640, 390×600, 667×375, 719×400, 844×390 and resizing back.
- **Dynamic walkable floor and interaction geometry.** The shared layout derives the
  **Grown Pet**'s horizontal bounds from the current canvas extent, inset by the Pet's
  half-width: `minX = left + petSizeCqw / 2`, `maxX = right - petSizeCqw / 2`; vertical
  bounds stay `ROOM_MIN_Y = 70` to `ROOM_MAX_Y = 92`. `ROOM_MIN_X` / `ROOM_MAX_X`
  (`-36.25` / `36.25`) remain defaults for a one-viewport canvas at mobile pet size.
  The shared layout includes each resolved item's footprint/height and a resolved
  interaction-spot map (`x = resolved item x`, `y = item y - 8`) for interactable Room
  Items. `petWanderTarget`, `movePetToward`, `setPetPosition`,
  `interactionApproachSpot`, and `startPetInteraction` consume the current bounds and
  layout from the renderer/drag/autonomous-play callers; engine helpers fall back to raw
  configured placement when no layout is supplied (unit-test default). Rendering, drag
  targeting, autonomous play, item desires, and Room Prompts consume the same resolved
  layout.
- **Center-relative Pet coordinates and save v6.** `PetState.position.x` is a
  center-relative cqw offset (`0` = Hatch Center, positive right) and `position.y`
  stays Room-height percent, so growing or shrinking the canvas never moves a Pet.
  `SaveState.version` and `CURRENT_SAVE_VERSION` are `6`. The combined migration chain
  is v1→v2→v3→v4 (per-Pet state), v4→v5 (one randomly drawn Coat per Pet, per
  `.scratch/pet-coats/spec.md`), and v5→v6, which converts each Pet's stored
  fixed-canvas x with `(x - 50) * 3` and leaves y, Coats, every Pet, and all
  owned/placed items unchanged (ADR-0006; ADR-0014 edge autoscroll stays separate). A
  restored or stale non-interacting Pet outside the current bounds is clamped into the
  walkable floor once the layout is known; browser e2e covers both migration and clamp.
- **Seamless background coverage.** `room.svg` keeps `viewBox="0 0 1200 600"` and its
  vertical wall/baseboard/floor percentages unchanged, and is horizontally tileable:
  the dot pattern period divides `1200`, the baseboard has horizontal top/bottom strokes
  instead of a stroked rect with vertical edges, and the floor plank marks are periodic
  dashed horizontal lines whose dash periods divide `1200` with staggered offsets. CSS
  tiles it horizontally across the full dynamic canvas (`repeat-x left center / auto
  100%`) so there are no gaps or seams at any canvas width. `#room` stays the clipping
  viewport; the pan layer takes the computed width. The egg, Hatchling, and room-level
  prompt bubbles stay anchored to `--hatch-x` (`centerPercent%`), with room-level prompt
  bubbles `36` cqw right of the Hatch Center.
- **Drag panning preserved.** ADR-0009's pointer-drag panning remains: mouse, touch,
  and pen drag on the Room background only, with no mouse wheel and no scrollbar. The
  pan is preserved and clamped when the layout changes, the Hatch Center keeps its
  screen position when the Room grows or shrinks where the pan bounds allow, and loading
  the game or leaving the shop after buying an egg frames the growth anchor together
  with the Wardrobe (ADR-0018). Fixed viewport UI (HUD, action buttons, prompt cards,
  cookie jar, bottle) does not pan.
- **Permanent interactable Room Items.** A catalog Room Item with a non-null
  `interaction` (the pet-play sofa, trampoline, and swing plus the drop-dialog
  **Makeup Mirror** today) is permanent once bought:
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
  replaced by center-relative placements with collision-aware resolved positions
  (amended in ADR-0012).
- ADR-0002 stays valid: adding a Room Item is a config entry with a placement and width,
  and the shared layout resolves overlaps and grows the canvas automatically. New
  assets should add their SVG aspect ratio to the layout map (unknown assets use a
  square fallback).
- Existing saves migrate to version 6 without losing Pets, Coats, items, outfits, or
  placed Room Items; owned-but-unplaced interactable Room Items are restored to the
  Room.
- `docs/layout-scheme.md` is the source of truth for regions, bounds, placements,
  footprint resolution, and depth; the main game spec and e2e suite verify framing,
  dynamic growth, panning, and non-overlap across viewports.
