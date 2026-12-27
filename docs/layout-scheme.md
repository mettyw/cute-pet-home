# Layout and constraint scheme — room wall / floor regions

This document describes the room's wall vs. floor regions and the walkable area the grown pet may occupy. Coordinates are room percentages (0–100 on both axes), matching the coordinates used in `src/ui/room.ts` and `src/engine/pet.ts`.

## Source of truth

The room art is `public/assets/room.svg` with `viewBox="0 0 400 600"`. To convert SVG pixels to room percentages: `x% = svg_x / 4`, `y% = svg_y / 6`.

## Regions (room percentage coordinates)

```
y%  region
100 ┌──────────────────────────────────────┐  ← floor bottom edge
    │                                      │
 85 │                                      │  ← old wander box bottom (ROOM_MAX_Y)
    │        WALKABLE FLOOR                │
 72 ┼──────────────────────────────────────┤  ← floor top edge (y=434px → 72.33%)
    │                                      │
 66 ┤                                      │  ← baseboard strip (y=400–434px)
    │                                      │
 40 ┤                                      │  ← old wander box top (ROOM_MIN_Y)
    │                                      │
  0 └──────────────────────────────────────┘  ← wall top
    0                                      100  x%
          WALL (wallpaper)                 FLOOR
```

| Region | SVG y range | Room Y % | Notes |
|--------|-------------|----------|-------|
| Wall | 0–400 px | 0–66.67 | Wallpaper; pet must never walk here |
| Baseboard strip | 400–434 px | 66.67–72.33 | Decorative trim between wall and floor |
| Floor | 434–600 px | 72.33–100 | Walkable area; full width (x=0–400 px → 0–100%) |

## Walkable floor bounds (engine constants)

| Constant | Value | Meaning |
|----------|-------|---------|
| `ROOM_MIN_X` | 0 | Floor left edge |
| `ROOM_MAX_X` | 100 | Floor right edge |
| `ROOM_MIN_Y` | 72 | Floor top edge (derived from 72.33%, rounded down) |
| `ROOM_MAX_Y` | 100 | Floor bottom edge |

These replace the old whole-room box (X 10–90, Y 40–85). The new box is tighter vertically (min Y 72 > old 40) so the kitten stays on the floor, and spans the full width.

## How positioned elements relate to the scheme

- **Furniture / room items**: positioned from `config.catalog[].position` (room percent x/y), rendered in `src/ui/room.ts` as `left: x%`, `top: y%`. Items are placed by the gfx designer; they may sit on the floor or against the wall (e.g. a window). The pet's position is independent of furniture placement.
- **Pet**: `state.petPosition` (room percent x/y), rendered as `left: x%`, `top: y%` on the kitten wrapper. The grown pet wanders only within the floor bounds above. `petWanderTarget` picks targets inside the floor box; `movePetToward` clamps the resulting position to the floor box, so the kitten never walks onto the wall — including when recovering from a stale save with an out-of-bounds position.
- **Prompt cards**: sit along the room edge (wall area), outside the walkable floor bounds, so they never overlap the kitten's walking area.

## For gfx designers

- Keep the floor artwork within y% 72–100 of the room canvas.
- The walkable area spans the full width; avoid placing essential floor details at the extreme x edges if you want the kitten fully on-screen.
- Wall-mounted items (window, pictures) belong in y% 0–66; floor items (rug, bed, toys) belong in y% 72–100.
