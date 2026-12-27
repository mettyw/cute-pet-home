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

The bounds are for the kitten sprite's **center** (the wrapper is anchored with `translate(-50%, -50%)` and is 22% of the room wide, 1:1 aspect). They are the floor region inset by the sprite's half-extent, so the kitten stays fully on the floor artwork and fully on-screen:

| Constant | Value | Meaning |
|----------|-------|---------|
| `ROOM_MIN_X` | 12 | Floor left edge + half sprite width |
| `ROOM_MAX_X` | 88 | Floor right edge − half sprite width |
| `ROOM_MIN_Y` | 78 | Floor top edge (72.33%) + half sprite height |
| `ROOM_MAX_Y` | 92 | Floor bottom edge − half sprite height |

These replace the old whole-room box (X 10–90, Y 40–85). The new box is tighter vertically (min Y 78 > old 40) so the kitten stays on the floor, and keeps a margin from the room edges so the sprite never clips.

## How positioned elements relate to the scheme

- **Furniture / room items**: positioned from `config.catalog[].position` (room percent x/y), rendered in `src/ui/room.ts` as `left: x%`, `top: y%`. Items are placed by the gfx designer; they may sit on the floor or against the wall (e.g. a window). The pet's position is independent of furniture placement.
- **Pet**: `state.petPosition` (room percent x/y), rendered as `left: x%`, `top: y%` on the kitten wrapper. The grown pet wanders only within the floor bounds above. `petWanderTarget` picks targets inside the floor box; `movePetToward` clamps the resulting position to the floor box, so the kitten never walks onto the wall — including when recovering from a stale save with an out-of-bounds position.
- **Prompt cards**: sit along the room edge (wall area), outside the walkable floor bounds, so they never overlap the kitten's walking area.

## For gfx designers

- Keep the floor artwork within y% 72–100 of the room canvas.
- The kitten sprite is 22% of the room wide and center-anchored; the walkable bounds (X 12–88, Y 78–92) keep it fully on the floor and on-screen. Floor details the kitten should visually reach (e.g. a rug's center) belong inside that box.
- Wall-mounted items (window, pictures) belong in y% 0–66; floor items (rug, bed, toys) belong in y% 72–100.
