# Layout and constraint scheme — room wall / floor regions

This document describes the room's wall vs. floor regions and the walkable area the grown pet may occupy. Coordinates are room percentages (0–100 on both axes), matching the coordinates used in `src/ui/room.ts` and `src/engine/pet.ts`.

## Source of truth

The room art is `public/assets/room.svg` with `viewBox="0 0 1200 600"` — triple the original width. To convert SVG pixels to room percentages: `x% = svg_x / 12`, `y% = svg_y / 6`.

The room is wider than the visible viewport. `#room` (the viewport) is fixed and clips; inside it a `.room` layer 300% wide holds all room content (wall, floor, furniture, pet, prompts) and is translated horizontally via drag (touch or mouse) — no mouse wheel, no scrollbar. HUD, action buttons, prompt cards, the cookie jar and the bottle stay fixed to the viewport and never pan; the `.room` layer is appended first so the fixed UI paints above it.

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

The bounds are for the kitten sprite's **center** (the wrapper is anchored with `translate(-50%, -50%)` and is 22% of the room wide, 1:1 aspect). They are the floor region inset by the sprite's half-extent, so the kitten stays fully on the floor artwork and fully on-screen:

| Constant | Value | Meaning |
|----------|-------|---------|
| `ROOM_MIN_X` | 5 | Floor left edge + half sprite width |
| `ROOM_MAX_X` | 95 | Floor right edge − half sprite width |
| `ROOM_MIN_Y` | 70 | Floor top edge (62.33%) + half sprite height |
| `ROOM_MAX_Y` | 92 | Floor bottom edge − half sprite height |

The wider room widens the walkable box horizontally (X 5–95 vs the old X 12–88) so the kitten can roam across the full wide floor while staying fully on-screen.

## How positioned elements relate to the scheme

- **Room coordinates**: furniture positions (`config.catalog[].position`, `state.petPosition`) are room percentages (0–100 of the wide room), rendered as `left: x%`, `top: y%` inside the `.room` pan layer. Positions are unaffected by the pan transform.
- **Sprite/furniture sizes**: sized relative to the **viewport**, not the 3× room. `.kitten-wrap`, `.egg`, `.hatchling`, `.bottle`, `.snack-box`, `.kitten-cookie`, furniture widths, prompt bubbles, etc. use `cqw` (container query width units, `#room` has `container-type: size`). A catalog `width` of `40` renders as `40cqw` (40% of the viewport), keeping the item's visual size constant when the room triples.
- **Pet**: `state.petPosition` (room percent x/y), rendered as `left: x%`, `top: y%` on the kitten wrapper inside the pan layer. The grown pet wanders only within the floor bounds above. `petWanderTarget` picks targets inside the floor box; `movePetToward` clamps the resulting position to the floor box, so the kitten never walks onto the wall — including when recovering from a stale save with an out-of-bounds position.
- **Prompt cards**: sit along the room edge (wall area), outside the walkable floor bounds, so they never overlap the kitten's walking area. They are fixed to the viewport (not panned) so they stay accessible.
- **Fixed UI**: action row (`.room-actions`), tasks button (`.tasks-button`), prompt cards (`.prompt-cards`), and the cookie jar (`.snack-box`) are direct children of `#room` and stay fixed to the viewport; they do not pan with the room content.

## For gfx designers

- Keep the floor artwork within y% 62–100 of the room canvas.
- The kitten sprite is 22% of the viewport wide (`22cqw`) and center-anchored; the walkable bounds (X 5–95, Y 70–92) keep it fully on the floor and on-screen. Floor details the kitten should visually reach (e.g. a rug's center) belong inside that box.
- Wall-mounted items (window, pictures) belong in y% 0–57; floor items (rug, sofa, trampoline) belong in y% 62–100.

## Kitten sprite constraints (for gfx artists)

The grown kitten art is `public/assets/kitten.svg` with `viewBox="0 0 120 120"`. The sprite is rendered 22% of the viewport width (`22cqw`), center-anchored (`translate(-50%, -50%)`), so the sprite's center (60, 60 in SVG units) sits on `state.petPosition`. To convert SVG units to room percentages: `x% = svg_x / 1.2`, `y% = svg_y / 1.2` (relative to the sprite box, not the room).

The following anchors are fixed by the game code (animations, expressions and outfit overlays depend on them). New kitten art must keep these parts inside the given boxes so expressions, walking and outfits keep matching:

| Part | SVG box (x, y, w, h) | Center / notes |
|------|----------------------|----------------|
| Left eye | 39.5, 44.5, 13, 15 | center (46, 52); neutral eye ellipse rx 6.5, ry 7.5 |
| Right eye | 67.5, 44.5, 13, 15 | center (74, 52); mirrored from the left eye |
| Eye line (happy / very happy) | 40–52 and 68–80, y 46–53 | closed-eye arcs sit on the same centers as the neutral eyes |
| Left paw / foot | 37.5, 106, 17, 12 | center (46, 112); ellipse rx 8.5, ry 6 |
| Right paw / foot | 65.5, 106, 17, 12 | center (74, 112); mirrored from the left paw |
| Tail | 84–118, 52–98 | base at (84, 98), tip near (100, 52); rotates around the base |
| Head | 24–96, 14–86 | circle center (60, 50), r 36 |
| Body | 32–88, 83–117 | ellipse center (60, 100), rx 28, ry 17 |

Required SVG structure (class names are used by CSS animations and expressions):

- `.tail` — the tail group; rotates around its base for the idle sway and the faster walk wag.
- `.paw-l` and `.paw-r` — the two front paws; lift alternately during the walk cycle.
- `.ear-l` and `.ear-r` — the ears; twitch on idle.
- `.face.face-neutral`, `.face.face-happy`, `.face.face-very-happy` — the three expression groups; only the one matching `data-expression` is shown. Each neutral eye must be wrapped in `.eye` for the blink animation.
- The sprite faces right by default; the game mirrors it with `scaleX(-1)` when walking left, so keep the tail on the right side and the face symmetric.

Outfit overlays are positioned relative to the sprite box and assume the anchors above:

| Outfit | Sprite box (x%, y%, w%) | Notes |
|--------|-------------------------|-------|
| Sunglasses | left 31%, top 35%, width 38% | covers both eyes (eye centers at 38.3% / 61.7% x, 43.3% y) |
| Hat | left 29%, top 8.6%, width 42% | sits on the head between the ears (head top at y 11.7%) |
| Scarf | left 27.5%, top 65.5%, width 45% | wraps the neck above the body (body top at y 69.2%) |
| Shoes | left 30%, bottom -1%, width 40% | covers both paws (paw centers at 38.3% / 61.7% x, 93.3% y) |

In the closet the kitten is shown larger (80% of the closet stage); the same anchors apply, with the closet overlay positions scaled to match.
