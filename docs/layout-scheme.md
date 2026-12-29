# Layout and constraint scheme — room wall / floor regions

This document describes the room's wall vs. floor regions and the walkable area the grown pet may occupy. Coordinates are room percentages (0–100 on both axes), matching the coordinates used in `src/ui/room.ts` and `src/engine/pet.ts`.

## Source of truth

The room art is `public/assets/room.svg` with `viewBox="0 0 1200 600"` — triple the original width. To convert SVG pixels to room percentages: `x% = svg_x / 12`, `y% = svg_y / 6`.

The room is wider than the visible viewport. `#room` (the viewport) is fixed and clips; inside it a `.room` layer 300% wide holds all room content (wall, floor, furniture, pet, prompts) and is translated horizontally via drag (touch or mouse) — no mouse wheel, no scrollbar. Dragging a Pet to the left or right edge of `#room` autoscrolls the room in that direction while the Pet stays under the pointer: the edge zone is the last 8% of the room viewport width on either side plus everything at or beyond the edge, panning ramps from 0 at the zone's inner boundary to 600px/s at and beyond the edge, autoscroll also starts on pointerdown inside the zone, and it stops when the pointer moves back out of the edge zone or the drag ends (release, pointercancel, blur, or page hidden). Tapping and holding the room background in the last 8% of either side edge autoscrolls the room left or right with the same zone and ramp; it stops when the pointer leaves the zone (continuing as a direct drag pan), is released or cancelled, or the window blurs / page hides. Background drags that start outside the edge zones stay a direct 1:1 pan. HUD, action buttons, prompt cards, the cookie jar and the bottle stay fixed to the viewport and never pan; the `.room` layer is appended first so the fixed UI paints above it. The room view sets `touch-action: none` on `#room` (scoped with `#room:has(> .room)`) so the browser does not claim the touch gesture for native scrolling and cancel the pan after the first move; the shop and closet dialogs render into `#room` too and keep their touch-scrollable lists.

## Regions (room percentage coordinates)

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
    0                                      100  x%
          WALL (wallpaper)                 FLOOR
```

| Region | SVG y range | Room Y % | Notes |
|--------|-------------|----------|-------|
| Wall | 0–340 px | 0–56.67 | Wallpaper; pet must never walk here |
| Baseboard strip | 340–374 px | 56.67–62.33 | Decorative trim between wall and floor |
| Floor | 374–600 px | 62.33–100 | Walkable area; full width (x=0–1200 px → 0–100%) |

## Walkable floor bounds (engine constants)

The bounds are shared by every **Pet** and apply to the sprite's **center** (the wrapper is anchored with `translate(-50%, -50%)` and is 1:1 aspect). The shared sprite width is 27.5% of the viewport width (`27.5cqw`) on mobile and 22% of the viewport width (`22cqw`) at desktop widths (`min-width: 720px`), matching `.pet-wrap` in `src/style.css`. The bounds are the floor region inset by the sprite's half-extent at the desktop width (half-width 12%, half-height ≈7.3% of the room height), so the sprite stays on the floor artwork and on-screen at desktop sizes; on narrow viewports the larger mobile sprite can extend slightly past the inset at the extremes:

| Constant | Value | Meaning |
|----------|-------|---------|
| `ROOM_MIN_X` | 5 | Floor left edge + half sprite width |
| `ROOM_MAX_X` | 95 | Floor right edge − half sprite width |
| `ROOM_MIN_Y` | 70 | Floor top edge (62.33%) + half sprite height |
| `ROOM_MAX_Y` | 92 | Floor bottom edge − half sprite height |

The wider room widens the walkable box horizontally (X 5–95 vs the old X 12–88) so every **Pet** can roam across the full wide floor while staying fully on-screen.

## How positioned elements relate to the scheme

- **Room coordinates**: furniture positions (`config.catalog[].position`, `state.pets[].position`) are room percentages (0–100 of the wide room), rendered as `left: x%`, `top: y%` inside the `.room` pan layer. Positions are unaffected by the pan transform.
- **Sprite/furniture sizes**: sized relative to the **viewport**, not the 3× room. `.pet-wrap`, `.egg`, `.hatchling`, `.bottle`, `.snack-box`, prompt bubbles, etc. use `cqw` (container query width units, `#room` has `container-type: size`), keeping the item's visual size constant when the room triples. Interactable room objects are sized in multiples of the Grown Pet's sprite width (`--pet-size`) — see **Interactable object scale** below. The munching cookie (`.pet-cookie`) is sized in percent relative to `.pet-wrap`, not the viewport.
- **Pet**: `state.pets[].position` (room percent x/y), rendered as `left: x%`, `top: y%` on the pet wrapper inside the pan layer. The **Grown Pet** wanders only within the floor bounds above. `petWanderTarget` picks targets inside the floor box; `movePetToward` clamps the resulting position to the floor box, so the pet never walks onto the wall — including when recovering from a stale save with an out-of-bounds position.
- **Prompt cards**: sit along the room edge (wall area), outside the walkable floor bounds, so they never overlap the pet's walking area. They are fixed to the viewport (not panned) so they stay accessible.
- **Fixed UI**: action row (`.room-actions`), tasks button (`.tasks-button`), prompt cards (`.prompt-cards`), and the cookie jar (`.snack-box`) are direct children of `#room` and stay fixed to the viewport; they do not pan with the room content.

## For gfx designers

- Keep the floor artwork within y% 62–100 of the room canvas.
- Every pet sprite is center-anchored and shares the same width: 27.5% of the viewport width (`27.5cqw`) on mobile, 22% of the viewport width (`22cqw`) at desktop widths (`min-width: 720px`). The walkable bounds (X 5–95, Y 70–92) keep the pet on the floor and on-screen. Floor details the pet should visually reach (e.g. a rug's center) belong inside that box.
- Wall-mounted items (window, pictures) belong in y% 0–57; floor items (rug, sofa, trampoline) belong in y% 62–100.

## Pet and outfit asset constraints

Pet sprite anchors, required SVG structure, outfit overlay positions, and Hatchling/Starter Egg constraints live in `docs/pet-assets.md`. The asset contract test (`test/pet-asset.test.ts`) validates every configured pet against them.

## Interactable object scale

Interactable room objects (sofa, trampoline, swing, wardrobe) are sized relative to the **Grown Pet's sprite width**, not as fixed viewport percents. A single CSS custom property `--pet-size` (`27.5cqw` on mobile, `22cqw` at desktop widths `min-width: 720px`) is defined on `:root` and used by `.pet-wrap` in `src/style.css`.

Each interactable's catalog `width` is a multiple of `--pet-size`, rendered in `src/ui/room.ts` as `calc(<width> * var(--pet-size))`. So a catalog `width` of `2.33` renders as `2.33 × pet size` (~64% of the viewport on mobile). Non-interactable fallbacks (rug, window) keep their fixed sizes in `FURNITURE_POSITIONS` in `src/ui/room.ts`.

Catalog `width` semantics changed with ticket 52: it is now a multiple of the Grown Pet's sprite width (sofa `2.33`, trampoline `2.3`, swing `2.4`, wardrobe `2.15`), not a `cqw` viewport percent. See `docs/adr/0012-room-item-scale-reference.md`.

## Depth layering

Grown Pets and interactable placed objects share one vertical floor-depth order inside the panning `.room` layer. Each element's depth line is its rendered ground-contact line: elements lower on screen (closer to the viewer) paint in front of elements farther back. On an exact tie, the Pet paints in front of the object (Pets render after placed objects in the Room DOM). Dragged Pets and Pets playing with an object are bounded exceptions described under **Drag and interaction exceptions** below.

### Ground-contact lines

- **Grown Pet**: the bottom of its rendered sprite box — its feet/ground point near the bottom of the sprite. The sprite is center-anchored (`top: y%` with `translate(-50%, -50%)`), so the rendered ground line is `position.y + half rendered sprite height` in room-Y percent.
- **Interactable object**: the bottom of its rendered art box — its footprint/ground shadow/base near the bottom of the SVG. Because objects are center-anchored too, tall art such as the Wardrobe has a ground line well below its center.
- Both lines come from rendered layout geometry (CSS position plus rendered height), equivalently the bottom edge of the rendered box, converted to room-Y percent of the `.room` layer height. They are never derived from object centers or config coordinates, so they respect viewport size, aspect ratio, device orientation, and the `--pet-size` breakpoint with no per-item depth tuning or new config fields.
- The whole Pet wrapper shares one depth: sprite, equipped Accessory overlays, desire bubble, hearts, munching cookie, and crumbs paint together, covered or visible as one unit.

### Interaction-derived object participation

Every placed catalog object whose catalog entry has a non-null `interaction` participates automatically: the Wardrobe fixture (`interaction: "closet"`) and the sofa (`"nap"`), trampoline (`"bounce"`), swing (`"swing"`), plus any future interactable Room Item added to the catalog. Participation comes from the catalog `interaction` field, never from hardcoded item ids. Existing Pet-versus-Pet ordering by vertical position is preserved, and an interactable object can sort between two Pets on opposite sides of its ground line.

### Drag and interaction exceptions

Two bounded exceptions to the ground-contact order apply inside the same depth values:

- **Dragged Pet.** While a Pet is picked up and dragged (pointer, touch, or the HTML5 drag fallback), the dragged Pet's depth is lifted above every other participant — every interactable object and every other Pet — for the whole drag, so it stays visible and catchable at overlap points. The exception comes from the live drag state, not a DOM attribute, so a Room re-render during a drag keeps the dragged Pet on top, and the drag-over highlight and drop targeting keep working. On drop (or an HTML5 `dragend` cancel) the exception clears. A drop on the floor resumes the normal ground-contact order immediately: behind an interactable object when the Pet's ground line is farther back, in front when it is closer. A drop on a play item starts the interaction and applies the interaction exception below.
- **Interacting Pet.** While a Pet is interacting with an object (nap on the sofa, bounce on the trampoline, ride on the swing), its depth is its own ground-contact depth raised to at least the interacting object's depth; the Pet stays in front on an exact tie because Pets render after placed objects. It therefore paints above its object even when the interaction spot sits behind the object's ground line. Other Pets and objects keep their own ground-contact depths: anything in front of the object paints above both the object and the interacting Pet, and anything farther back stays behind both. When the interaction ends the raised depth clears, the Pet rejoins the normal floor-depth order, and it emerges from behind the object as it walks in front.
- **No leakage.** Drag and interaction exceptions are re-derived from live drag/interaction state on every depth update, including after Room re-renders. They apply only to the affected Pet, never leak to other Pets, and leave no stale exception once the drop, drag cancel, or interaction ends.

### Exclusions and stacking

- Non-interactable decorations (rug, window) do not participate and stay beneath Grown Pets regardless of their rendered position.
- Growth-stage elements — the egg, the Hatchling, and their in-room prompt bubbles (egg hint, bottle prompt) — paint in one uniform growth layer above all floor-depth participants, including interactable objects and Grown Pets, so an overlapping object can never hide them. They are not depth-ordered among themselves and keep their DOM order (art before its prompt bubble). A dragged Pet is lifted above the growth layer as well so it stays visible.
- Minigame scenes and the Closet stage keep their existing stacking and are not depth-sorted.
- Depth z-values live inside the `.room` pan layer's own stacking context; fixed viewport UI (HUD, action buttons, prompt cards, snack box, bottle) stays above all Room content.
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
