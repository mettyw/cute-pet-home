# Layout and constraint scheme — dynamic Room canvas, regions and placements

This document describes the Room's dynamic center-anchored canvas, wall vs. floor regions, collision-aware non-overlap placement contract, and the walkable area the grown pet may occupy. Horizontal coordinates are center-relative **cqw** units (1 unit = 1% of the `#room` viewport width; 0 = **Hatch Center**, positive right); vertical coordinates are **room-height percentages** (0–100). The shared calculation lives in `src/engine/room-layout.ts` and drives the renderer (`src/ui/room.ts`, `src/ui/pet-drag.ts`, `src/main.ts`) and engine interaction/bounds math (`src/engine/pet.ts`).

## Source of truth

The room art is `public/assets/room.svg` with `viewBox="0 0 1200 600"`. To convert SVG pixels to vertical room-height percentages: `y% = svg_y / 6`; the old horizontal `svg_x / 12` canvas percentage is superseded by center-relative cqw offsets.

The `.room` canvas is dynamic and anchored at the Hatch Center. `calculateRoomLayout(config, placedFurniture, petSizeCqw, roomHeightCqw)` takes the current Room height in cqw (`(roomRoot.clientHeight / roomRoot.clientWidth) * 100`). Each placed object starts at its defined center-relative `x`, Room-height `y`, rendered width (catalog `width × petSizeCqw` or fixed decoration cqw) and rendered height from its SVG aspect ratio (`rug 80/140`, `wardrobe 150/120`, `sofa 80/140`, `trampoline 70/120`, `swing 100/120`, `makeup-mirror 160/120`, `window 110/90`; unknown ids use a square fallback). Its 2D footprint box in cqw is centered on `(x, y/100 × roomHeightCqw)`. The growth-stage anchor at the Hatch Center owns an immovable footprint spanning the egg/Hatchling CSS sizes (`16/11 × pet size` wide = `40` cqw phone / `32` cqw desktop, `18/11 × pet size` tall = `45` / `36` cqw, centered at `52%` Room height). Any placed object intersecting that anchor is first shifted outward (negative `x` left, otherwise right) to leave a `0.5` cqw gap; then intersecting placed footprints are resolved in passes: the right-side/positive item shifts right when colliding with a left-side item, otherwise the later item shifts outward away from the Hatch Center, until all boxes are disjoint with a `0.5` cqw gap; already-disjoint items are never moved and outward shifts preserve anchor clearance. With an edge margin of `2` cqw (`ROOM_EDGE_MARGIN_CQW`), and a minimum width of one viewport (`MIN_ROOM_WIDTH_CQW = 100` cqw):

- `left = min(-50, minResolvedLeft - 2)` and `right = max(50, maxResolvedRight + 2)` (cqw; the canvas is never narrower than one viewport, 100 cqw)
- `width = right - left`, `centerPercent = (0 - left) / width * 100`
- item center style `left = (item.x - left) / width * 100` using the resolved `item.x`; Pet center style `left = (pet.x - left) / width * 100`
- `.room` layer CSS width = `width%` of `#room` (100cqw = 100% of the viewport)
- each resolved item exposes its footprint box/height, and pet-play Room Items expose a resolved interaction spot (`{ x: resolved x, y: item y − 8 }`); the dialog Makeup Mirror exposes only its bottom-border barrier and no interaction spot

The layout is recomputed from the current placed set and Room aspect whenever the Room renders (initial load, purchase, removal, debug reset, language change) and when the viewport resizes or rotates (a `ResizeObserver` on `#room`, covering both width and height changes). When placed object art finishes loading, floor depth is refreshed (the layout uses asset aspect ratios/configured sizes, not measured loaded art). Panning only changes the `.room` layer's `translateX`; it never changes resolved placements or canvas bounds. When the layout changes, the pan is adjusted so the Hatch Center keeps its screen position and then clamped to the new pan range.

`#room` (the viewport) is fixed and clips. The `.room` layer (marked `data-testid="room-canvas"` for browser tests) holds all room content (background, placed objects, pets, egg/hatchling) and is translated horizontally via drag (touch, mouse, or pen) within the canvas bounds (`layerWidth - viewportWidth`; none when the canvas fits the viewport) — no mouse wheel, no scrollbar. Dragging a Pet to the left or right edge of `#room` autoscrolls the Room in that direction while the Pet stays under the pointer: the edge zone is the last 8% of the room viewport width on either side plus everything at or beyond the edge, panning ramps from 0 at the zone's inner boundary to 600px/s at and beyond the edge, autoscroll also starts on pointerdown inside the zone, and it stops when the pointer moves back out of the edge zone or the drag ends (release, pointercancel, blur, or page hidden). Tapping and holding the room background in the last 8% of either side edge autoscrolls the room left or right with the same zone and ramp; it stops when the pointer leaves the zone (continuing as a direct drag pan), is released or cancelled, or the window blurs / page hides. Background drags that start outside the edge zones stay a direct 1:1 pan. HUD, action buttons, prompt cards, the cookie jar and the bottle stay fixed to the viewport and never pan; the `.room` layer is appended first so the fixed UI paints above it. The Room background is `url('/assets/room.svg') repeat-x left center / auto 100%`, so the wall, baseboard strip and floor cover every dynamic canvas width with no gaps while keeping their vertical percentages; the 1200×600 tile is horizontally seamless (dot pattern period divides 1200, horizontal-only baseboard top/bottom strokes, periodic dashed floor plank lines with dash periods dividing 1200 and staggered offsets). `--hatch-x` on `.room` carries `centerPercent%`; the egg, Hatchling and room-level prompt bubbles are anchored to it (bubbles sit `+36cqw` right of the Hatch Center). The room view sets `touch-action: none` on `#room` (scoped with `#room:has(> .room)`) so the browser does not claim the touch gesture for native scrolling and cancel the pan after the first move; the shop and closet dialogs render into `#room` too and keep their touch-scrollable lists.

## Initial portrait framing and non-overlap

The growth-stage anchor at the Hatch Center reserves the empty space the egg/Hatchling need, so placed objects never cover them. At the reference portrait phone view (390×844, `#room` 374×781.6px), the Wardrobe at `50.0625` cqw sits right of the anchor with a `0.5` cqw clearance; its right footprint edge plus the `2` cqw margin is `+81.625` cqw, so the starter canvas spans `[-50, 81.625]` cqw (width `131.625` cqw) and is pannable. The opening view frames the growth anchor and Wardrobe together: their union span `[-20, 79.625]` cqw is centered in the viewport, showing the egg and Wardrobe side by side with clear margins (Hatch Center about `20.2%` from the viewport left). When the Makeup Mirror is placed, its resolved footprint is added to the union so the egg, Wardrobe, and mirror are all at least partially visible at once, centered in the viewport with the pan clamped. The rug sits at the canvas's left end and is reached by panning left. On desktop (1280×720) the Wardrobe's narrower rendered box gives a starter canvas span `[-50, 75.7125]` cqw (width `125.7125` cqw); the opening view clamps to the right canvas edge, still showing the egg and Wardrobe side by side (Hatch Center about `24.3%` from the left). Resizing, purchases, re-renders, and reloads preserve the Hatch Center's screen fraction where the new pan bounds allow (clamping otherwise); reloading frames the same anchor/Wardrobe pair against the resolved canvas.

Catalog placements live in `public/config/game.json` (`position.x` in cqw from the Hatch Center, `position.y` in room-height %): wardrobe `50.0625, 62`; sofa `117.665, 66`; trampoline `-132, 78`; swing `-200, 74`; makeup-mirror `-75, 64`. Fallback decorations live in `DECORATION_PLACEMENTS` in `src/engine/room-layout.ts` using the same scheme: rug `-26, 88`, width `40cqw`; window `60, 12`, width `18cqw`. Catalog `width` is a multiple of `--pet-size` (wardrobe `2.15`, sofa `2.33`, trampoline `2.3`, swing `2.4`, makeup-mirror `1.75`): on mobile (`--pet-size: 27.5cqw`) the rendered widths are wardrobe `59.125`, sofa `64.075`, trampoline `63.25`, swing `66`, makeup-mirror `48.125` cqw; on desktop (`22cqw`) they are `47.3`, `51.26`, `50.6`, `52.8`, `38.5` cqw. Offsets are viewport cqw while widths are pet-relative, so the two breakpoints don't share one physical scale. The rug (`40cqw`) and window (`18cqw`) keep fixed widths. On short/landscape viewports the anchor and rug can intersect vertically; the resolver shifts the rug outward left, expanding the canvas beyond the standard starter width while keeping both clear of each other.

The Makeup Mirror sits left of the Hatch Center at a negative, near-center x that balances the Wardrobe on the right. Catalog positions keep every defined footprint (starter furniture, the mirror, and the other Room Items) clear of the reserved hatch anchor and disjoint from every other placed footprint at phone and desktop sizes. With all currently configured placed objects (rug, wardrobe, sofa, trampoline, swing, makeup-mirror) at 390×844 the defined placements therefore resolve without shifts, and the canvas spans `[-235, 151.7025]` cqw on mobile (width `386.7025` cqw, Hatch Center at `60.77%`); on desktop 1280×720 it spans `[-228.4, 145.295]` cqw (width `373.695` cqw, Hatch Center at `61.12%`): the swing, trampoline, and mirror grow the left side and the sofa grows the right side. At viewports where defined placements intersect the anchor or each other, the resolver shifts colliding objects outward first and the canvas fits the shifted boxes plus the 2 cqw margin.

Rendered footprints are each object's rendered width (catalog `width × --pet-size`, or fixed cqw for fallbacks) centered on its resolved `x`, with height from its SVG aspect ratio and `y` mapped through the current Room height in cqw. The layout keeps every placed footprint clear of the hatch anchor and resolves every pair of placed footprints into disjoint boxes (0.5 cqw gap) for every placed subset at the tested viewports (390×844, 1280×720, 375×667, 360×640, 390×600, 667×375, 719×400, 844×390) and after resize/orientation; horizontal boxes stay within the canvas, while very short viewports may clip vertically. New items must add their SVG aspect ratio to `ITEM_ASPECT_RATIOS` (unknown ids fall back to 1:1) and can rely on the resolver; the canvas expands outward rather than letting footprints collide.

## Regions (room-height percentage coordinates)

```
y%  region
100 ┌──────────────────────────────────────┐  ← floor bottom edge
    │                                      │
 92 │                                      │  ← wander box bottom (ROOM_MAX_Y)
    │        WALKABLE FLOOR                │
 70 │                                      │  ← wander box top (ROOM_MIN_Y)
 62 ┼──────────────────────────────────────┤  ← floor top edge (y=374px → 62.33%)
    │                                      │
 57 ┤                                      │  ← baseboard strip (y=340–374px)
    │                                      │
  0 └──────────────────────────────────────┘  ← wall top
    canvas left edge              canvas right edge (dynamic, ≥ one viewport)
          WALL (wallpaper)                 FLOOR
```

| Region | SVG y range | Room Y % | Notes |
|--------|-------------|----------|-------|
| Wall | 0–340 px | 0–56.67 | Wallpaper; pet must never walk here |
| Baseboard strip | 340–374 px | 56.67–62.33 | Decorative trim between wall and floor |
| Floor | 374–600 px | 62.33–100 | Walkable area; background tiles across the full dynamic canvas width |

## Walkable floor bounds (dynamic)

The bounds are shared by every **Pet** and apply to the sprite's **center** (the wrapper is anchored with `translate(-50%, -50%)` and is 1:1 aspect). The shared sprite width is 27.5% of the viewport width (`27.5cqw`) on mobile and 22% of the viewport width (`22cqw`) at desktop widths (`min-width: 720px`), matching `.pet-wrap` in `src/style.css`. Live bounds derive from the current dynamic layout's horizontal extent, inset by the sprite's half-width, with the vertical floor region unchanged:

```
bounds = {
  minX: layout.left  + petSizeCqw / 2,
  maxX: layout.right - petSizeCqw / 2,
  minY: 70,
  maxY: 92,
}
```

`ROOM_MIN_X`/`ROOM_MAX_X` in `src/engine/pet.ts` are the defaults for a one-viewport canvas at mobile pet size (`-36.25` / `36.25`); `ROOM_MIN_Y`/`ROOM_MAX_Y` are `70` / `92`. `petWanderTarget`, `movePetToward`, `setPetPosition`, and `interactionApproachSpot` accept the current bounds (optional, defaulting to these constants). Because the bounds follow the canvas, every **Pet** can roam to items at either end of the dynamic Room while staying on the floor artwork and inside the current bounds; a restored or stale non-interacting Pet is clamped into the current bounds when the layout is known.

## How positioned elements relate to the scheme

- **Room coordinates**: catalog placements (`config.catalog[].position`), fallback decorations (`DECORATION_PLACEMENTS`), and Pet positions (`state.pets[].position`) use center-relative cqw for horizontal (`x`, 0 = Hatch Center) and room-height percent for vertical (`y`). `calculateRoomLayout` resolves them (including any collision shifts) to canvas percentages (`leftPercent` for items, `roomXToPercent` for Pets) rendered as `left: …%`, `top: y%`, with width in cqw, inside the `.room` pan layer. `roomXAtClientX` maps a pointer clientX inside the `.room` layer to a center-relative cqw x when dragging Pets. Each layout item also carries its footprint box and height; pet-play Room Items expose resolved interaction spots, while dialog Room Items expose only their bottom-border barrier. Resolved placements are derived read-only from the config and current canvas; nothing is saved per item. Positions are unaffected by the pan transform.
- **Sprite/object sizes**: sized relative to the **viewport** via `cqw` (container query width units, `#room` has `container-type: size`), so the visual size stays constant when the canvas grows. `.pet-wrap`, `.egg`, `.hatchling`, `.bottle`, `.snack-box`, prompt bubbles, etc. use `cqw`. Interactable room objects are sized in multiples of the Grown Pet's sprite width (`--pet-size`) — see **Interactable object scale** below. Fallback decorations use fixed cqw widths (rug `40cqw`, window `18cqw`). The munching cookie (`.pet-cookie`) is sized in percent relative to `.pet-wrap`, not the viewport.
- **Pet**: `state.pets[].position` (center-relative cqw x / Room-height % y), rendered through the layout conversion on the pet wrapper inside the pan layer. The **Grown Pet** wanders only within the current dynamic walkable bounds above. `petWanderTarget(bounds, hiddenZones, options)` picks targets inside the bounds and outside every completely-hidden zone (bounded random draws plus a deterministic visible/reachable fallback); `movePetToward(…, bounds, layout, options)` and `setPetPosition(…, bounds)` clamp the resulting position, so the pet never walks onto the wall — including when recovering from a stale save or a shrunk Room. With a layout, `movePetToward` also keeps the Pet's ground-contact point on its current side of every placed interactable object's bottom-border barrier, routing around a reachable footprint side or stopping at the border when none is reachable, and (for wandering) routes around completely-hidden zones through visible floor space while never lingering hidden (see **Item bottom-border barrier** and **Depth layering** below). Playable Room Item interaction spots resolve from the item's resolved layout placement (`x = resolved x`, `y = item y - 8`; raw catalog placement is only the no-layout unit-test default), and approach spots clamp them into the current bounds.
- **Hatch anchor**: the egg, Hatchling, and room-level prompt bubbles follow `--hatch-x` (`centerPercent%`) on `.room`, keeping them on the Hatch Center axis at any canvas width. The egg/Hatchling box (CSS `.egg-wrap`/`.hatchling` sizes, mirrored by `hatchAnchorFootprint` in `src/engine/room-layout.ts`) has a reserved layout footprint centered at Hatch Center `x = 0`, `y = 52%`; placed objects are shifted outward to keep a `0.5` cqw gap from it in every Pet stage.
- **Prompt cards**: sit along the room edge (wall area), outside the walkable floor bounds, so they never overlap the pet's walking area. They are fixed to the viewport (not panned) so they stay accessible.
- **Fixed UI**: action row (`.room-actions`), tasks button (`.tasks-button`), the Whistle button (`.whistle-button`, bottom-right while a Grown Pet exists), prompt cards (`.prompt-cards`), and the cookie jar (`.snack-box`) are direct children of `#room` and stay fixed to the viewport; they do not pan with the room content.

## For gfx designers

- Keep the floor artwork within y% 62–100 of the room canvas; wall and baseboard stay in y% 0–62.33. The background must tile horizontally (`repeat-x`) at full room height without visible seams or gaps at any dynamic canvas width; do not bake a fixed canvas width into the artwork. The tile seam contract (checked by `test/room-asset.test.ts`): repeating pattern width/dash periods divide `1200`, and strokes at the baseboard edges are horizontal only (no vertical edge strokes at x=0/1200).
- Every pet sprite is center-anchored and shares the same width: 27.5% of the viewport width (`27.5cqw`) on mobile, 22% of the viewport width (`22cqw`) at desktop widths (`min-width: 720px`). Live walkable bounds are the dynamic canvas inset by half the sprite width horizontally and Y 70–92 vertically; floor details the pet should visually reach (e.g. a rug's center) belong inside the reachable floor region.
- Wall-mounted items (window, pictures) belong in y% 0–57; floor items (rug, sofa, trampoline) belong in y% 62–100.
- Center-relative horizontal placements (`x` in cqw) and widths should be tuned to leave clear gaps when possible; the collision resolver then separates any intersecting rendered footprints by shifting the right-side/later object outward with a 0.5 cqw gap, and the canvas grows outward around the Hatch Center. New assets need their SVG aspect ratio in the layout aspect map.

## Pet and outfit asset constraints

Pet sprite anchors, required SVG structure, outfit overlay positions, and Hatchling/Starter Egg constraints live in `docs/pet-assets.md`. The asset contract test (`test/pet-asset.test.ts`) validates every configured pet against them.

## Interactable object scale

Interactable room objects (sofa, trampoline, swing, makeup-mirror, wardrobe) are sized relative to the **Grown Pet's sprite width**, not as fixed viewport percents. A single CSS custom property `--pet-size` (`27.5cqw` on mobile, `22cqw` at desktop widths `min-width: 720px`) is defined on `:root` and used by `.pet-wrap` in `src/style.css`.

Each interactable's catalog `width` is a multiple of `--pet-size`; the shared layout reads the current `--pet-size` and resolves the rendered width in cqw (`width × petSizeCqw`), and the UI applies that resolved cqw width. So a catalog `width` of `2.33` renders as `2.33 × pet size` (~64% of the viewport on mobile). Non-interactable fallbacks (rug, window) keep their fixed sizes and center-relative placements in `DECORATION_PLACEMENTS` in `src/engine/room-layout.ts`. Catalog placements are also center-relative (`position.x` cqw offset from the Hatch Center, `position.y` room-height %); a rendered item's `left` and width are resolved by the shared layout calculation (including collision shifts) so the canvas and placements stay consistent across viewports.

Catalog `width` semantics changed with ticket 52: it is now a multiple of the Grown Pet's sprite width (sofa `2.33`, trampoline `2.3`, swing `2.4`, wardrobe `2.15`, makeup-mirror `1.75`), not a `cqw` viewport percent. See `docs/adr/0012-room-item-scale-reference.md`.

## Depth layering

Grown Pets and interactable placed objects share one vertical floor-depth order inside the panning `.room` layer. Each element's depth line is its rendered ground-contact line: elements lower on screen (closer to the viewer) paint in front of elements farther back. On an exact tie, the Pet paints in front of the object (Pets render after placed objects in the Room DOM). Dragged Pets and Pets playing with an object are bounded exceptions described under **Drag and interaction exceptions** below.

### Ground-contact lines

- **Grown Pet**: the bottom of its rendered sprite box — its feet/ground point near the bottom of the sprite. The sprite is center-anchored (`top: y%` with `translate(-50%, -50%)`), so the rendered ground line is `position.y + half rendered sprite height` in room-Y percent.
- **Interactable object**: the bottom of its rendered art box — its footprint/ground shadow/base near the bottom of the SVG. Because objects are center-anchored too, tall art such as the Wardrobe has a ground line well below its center.
- Both lines come from rendered layout geometry (CSS position plus rendered height), equivalently the bottom edge of the rendered box, converted to room-Y percent of the `.room` layer height. They are never derived from object centers or config coordinates, so they respect viewport size, aspect ratio, device orientation, and the `--pet-size` breakpoint with no per-item depth tuning or new config fields.
- The whole Pet wrapper shares one depth: sprite, equipped Accessory overlays, desire bubble, hearts, munching cookie, and crumbs paint together, covered or visible as one unit.

### Item bottom-border barrier and completely-hidden zones

A placed interactable object (the same catalog `interaction` participants as depth layering: Wardrobe fixture, pet-play Room Items, and the dialog Makeup Mirror) also blocks wandering vertically across its bottom border. `calculateRoomLayout` exposes the ground-contact barriers (`itemBottomBorders`, in center-relative cqw x and Room-height percent y), the Pet ground-contact offset (`petGroundOffsetPercent`, half the square sprite height), and the completely-hidden zones (`hiddenZones`, in center-relative cqw x and Room-height percent y) derived from those same resolved footprints. `movePetToward` treats each barrier as a horizontal segment: a Pet's ground-contact point cannot cross its line while its x lies inside `[left, right]`, and the Pet routes via a visible barrier corner within the walkable bounds (shortest detour) or stops on its current side with a small clearance when no corner is reachable; it returns whether it moved so the wander loop can re-pick an unreachable target instead of freezing.

Each hidden zone covers Pet centers whose whole rendered sprite box lies inside the object's rendered footprint box with the Pet's ground-contact line behind the object's ground line (top inclusive, bottom exclusive because a tie paints the Pet in front). Wandering random targets exclude the zones, falling back to a bounded deterministic visible point (and a reachable visible point when a current layout position is known) so oversized interactable objects covering most of the floor never stall; wandering paths route around zones through visible floor space with clearance for the CSS position easing, re-pick when no visible route exists, and hidden starts move out to visible floor. Partial occlusion stays allowed, and non-wandering movement (Pet Call, drag, interaction snapping) keeps its unchanged direct rules. Non-interactable decorations (rug, window) create no barriers or hidden zones; dragging and interaction snapping are direct placement rules and are not blocked.

### Interaction-derived object participation

Every placed catalog object whose catalog entry has a non-null `interaction` participates automatically: the Wardrobe fixture (`interaction: "closet"`), the sofa (`"nap"`), trampoline (`"bounce"`), swing (`"swing"`), the dialog Makeup Mirror (`"mirror"`), plus any future interactable Room Item added to the catalog. Only pet-play interactions create interaction spots, autonomous play targets, or Desires. Participation comes from the catalog `interaction` field, never from hardcoded item ids. Existing Pet-versus-Pet ordering by vertical position is preserved, and an interactable object can sort between two Pets on opposite sides of its ground line.

### Drag and interaction exceptions

Two bounded exceptions to the ground-contact order apply inside the same depth values:

- **Dragged Pet.** While a Pet is picked up and dragged (pointer, touch, or the HTML5 drag fallback), the dragged Pet's depth is lifted above every other participant — every interactable object and every other Pet — for the whole drag, so it stays visible and catchable at overlap points. The exception comes from the live drag state, not a DOM attribute, so a Room re-render during a drag keeps the dragged Pet on top, and the drag-over highlight and drop targeting keep working. On drop (or an HTML5 `dragend` cancel) the exception clears. A drop on the floor resumes the normal ground-contact order immediately: behind an interactable object when the Pet's ground line is farther back, in front when it is closer. A drop on a play item starts the interaction and applies the interaction exception below.
- **Interacting Pet.** While a Pet is interacting with an object (nap on the sofa, bounce on the trampoline, ride on the swing), its depth is its own ground-contact depth raised to at least the interacting object's depth; the Pet stays in front on an exact tie because Pets render after placed objects. It therefore paints above its object even when the interaction spot sits behind the object's ground line. Other Pets and objects keep their own ground-contact depths: anything in front of the object paints above both the object and the interacting Pet, and anything farther back stays behind both. When the interaction ends the raised depth clears, the Pet rejoins the normal floor-depth order, and it walks around the object's side to emerge in front.
- **No leakage.** Drag and interaction exceptions are re-derived from live drag/interaction state on every depth update, including after Room re-renders. They apply only to the affected Pet, never leak to other Pets, and leave no stale exception once the drop, drag cancel, or interaction ends.

### Exclusions and stacking

- Non-interactable decorations (rug, window) do not participate and stay beneath Grown Pets regardless of their rendered position.
- Growth-stage elements — the egg, the Hatchling, and their in-room prompt bubbles (egg hint, bottle prompt) — paint in one uniform growth layer above all floor-depth participants, including interactable objects and Grown Pets. The egg and Hatchling sit in the reserved Hatch Anchor footprint that placed objects avoid; their prompt bubbles extend beyond it and still paint above any overlapping placed object. They are not depth-ordered among themselves and keep their DOM order (art before its prompt bubble). A dragged Pet is lifted above the growth layer as well so it stays visible.
- Minigame scenes and the Closet stage keep their existing stacking and are not depth-sorted.
- Depth z-values live inside the `.room` pan layer's own stacking context; fixed viewport UI (HUD, action buttons, Whistle, prompt cards, snack box, bottle) stays above all Room content.
- Horizontal panning translates the whole `.room` layer and changes no ground line or paint order.

### Depth updates

Depth order is refreshed:

- as Pets move (while walking, dragging, or settling after movement),
- on drag start and drag end (drop or cancel),
- when an interaction starts or ends (a drop starts it; the end triggers a render),
- after every Room render (initial render, placement/removal, language change, or any other re-render), and when placed object art finishes loading,
- when the Room container's layout size changes (viewport resize, device rotation, or another layout change), observed with a `ResizeObserver` on the Room viewport.

### Viewport geometry note

Whether a Pet can be behind an object depends on the object's rendered bottom ground-contact versus the Pet's rendered bottom within the walkable floor bounds (`ROOM_MIN_Y`–`ROOM_MAX_Y`). The same room-Y position can be in front of an object on a tall portrait viewport and behind it on a short/landscape viewport where rendered heights are larger relative to the room height — for example, the sofa is behind-reachable only on a short landscape viewport. Depth tests therefore assert behind/front where geometrically reachable on phone and desktop viewports and keep the ground-line rule general across objects and viewports.

## Room edge indicators

Two decorative vertical trims (`.room-edge-indicator`, `data-side="left"|"right"`, `data-testid="room-edge-left"|"room-edge-right"`) mark the left and right borders of the `.room` pan layer so the player can see where the Room canvas ends. They are appended inside `.room` in `renderRoom` before placed items and Pets, span the full canvas height (16px wide, `left: 0` / `right: 0`), and are hidden from assistive tech and inert to pointer input. Because they live inside the panning layer they translate with the Room and always mark the true canvas edges: both are visible when the canvas fits one viewport, and when the canvas is wider they come into view as the player pans to that end while the interior of the Room shows no trim.

The trims use room-palette pastel stripes (`#ffb3c6`, `#ffd6e0`, `#ffb3c6`, `#fff5f7` in 4px bands, mirrored for the right edge), a 2px inner edge line in `#f06e93`, and a soft inward plum shadow (`rgba(107, 58, 78, 0.16)`), so they read as a calm wall end rather than an attention marker. They paint above the room background and beneath placed items, Pets, the growth layer, and a dragged Pet (appended before content, no `z-index`). The trims are CSS overlays in `src/style.css`, not part of `public/assets/room.svg`, so the background tile's horizontal seam contract is unchanged. No config, engine, or save changes are involved.
