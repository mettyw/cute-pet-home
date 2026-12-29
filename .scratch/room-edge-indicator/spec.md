# Spec: Room edge indicators

**Status:** implemented

> Every ticket that changes behaviour must name the spec section it changes and ship the
> spec update in the same commit (see `docs/agents/issue-tracker.md`). This feature adds
> decorative indicators at the left and right borders of the Room canvas so the player can
> see where the Room ends.

## Problem Statement

The Room canvas is dynamic and anchored at the Hatch Center. Its width grows left and
right as Room Items are placed, and it is never narrower than one viewport. When the
canvas fits exactly one viewport (e.g. the starter Room with just the rug and Wardrobe)
its wall and floor artwork runs to the edge of the room view with no visual cue that the
Room ends there. When the canvas is wider than the viewport, panning simply stops at an
invisible canvas border. The player has no visual indicator that they have reached the
left or right end of the Room.

## Solution

Add a subtle decorative vertical trim at the left and right borders of the `.room` pan
layer so the Room's extent is visible:

- **Left edge trim:** a full-height vertical pastel trim at the left border of the
  `.room` canvas.
- **Right edge trim:** a matching full-height vertical pastel trim at the right border
  of the `.room` canvas.
- **Pans with the Room:** both trims live inside the `.room` layer so they translate
  with the pan and always mark the true canvas edges, not the viewport edges.
- **Visible at the ends:** when the canvas fits one viewport both trims are visible at
  the room view's left and right edges; when the canvas is wider they sit at the far
  ends and come into view as the player pans to that end. They do not appear fixed to
  the viewport while there is still more Room to pan.
- **Subtle and cozy:** soft room-palette stripes, a thin darker inner edge line, and a
  gentle inner plum shadow so the trims read as a wall end rather than an attention
  marker (no highlight `#ff5c8a`, no glow, no stars/hearts/faces).

## User Stories

1. As a player, I want to see where the left edge of the Room is, so I know when I have
   reached the boundary of the Room canvas.
2. As a player, I want to see where the right edge of the Room is, so I know when I have
   reached the boundary of the Room canvas.
3. As a player, I want the edge indicators to move with the Room when I pan, so they
   always mark the true canvas edges rather than fixed screen positions.
4. As a player, I want the edge indicators to be subtle and cozy, so they do not
   distract from the Pet or the Room Items.

## Implementation Decisions

- `renderRoom` in `src/ui/room.ts` appends two decorative `<div>` elements with class
  `room-edge-indicator` inside the `.room` pan layer, immediately after
  `root.appendChild(room)` and before placed items and Pets. Each carries
  `data-side="left"|"right"`, `data-testid="room-edge-left"|"room-edge-right"`, and
  `aria-hidden="true"`.
- Because they are appended before room content and carry no `z-index`, they paint above
  the repeating room background and beneath placed items, Pets, the growth layer, and
  the dragged Pet layer. They have `pointer-events: none` so they never intercept drag
  panning or interactions.
- Styling lives in `src/style.css` under `.room-edge-indicator` and its `[data-side]`
  rules: `position: absolute; top: 0; bottom: 0; width: 16px;` anchored at `left: 0` /
  `right: 0`. The fill is a 4px-band repeating vertical stripe in room palette colors
  (`#ffb3c6`, `#ffd6e0`, `#ffb3c6`, `#fff5f7`), mirrored for the right edge; a 2px inner
  edge line in `#f06e93` plus a soft inward plum shadow (`rgba(107, 58, 78, 0.16)`) give
  the edge depth. The room view's top rounded corners clip the trims naturally.
- The indicators are not conditionally shown/hidden based on pan state because they sit
  at the canvas borders: they are visible whenever that border is inside the viewport
  and off-screen otherwise.
- The trims are CSS overlays inside `.room`, not part of `public/assets/room.svg`, so
  the background tile's horizontal seam contract is unchanged.
- No config, engine, or save changes are needed; this is purely a visual UI addition.

## Testing Decisions

- `test/e2e/game.spec.ts` adds a test on a fresh portrait Room verifying both indicators
  exist inside the `.room` pan layer, sit at the canvas left/right borders, span the
  full canvas height, are `aria-hidden`, and have `pointer-events: none`.
- A second e2e test seeds a Room wider than the viewport (sofa + trampoline) and verifies
  the opening centered view shows neither trim at the viewport edges, panning to the
  left end brings the left trim to the viewport's left edge, panning to the right end
  brings the right trim to the viewport's right edge, and both trims shift by the same
  offset as the canvas (they pan with the Room rather than staying viewport-fixed).
- `npm run typecheck`, `npm test`, `npm run build`, and the full e2e suite must pass.

## Spec delta rule

This feature adds the **Room edge indicators** section to `docs/specs/room-layout.md`,
`docs/layout-scheme.md`, and `docs/architecture.md`, adds a **Room edge indicators**
bullet to the Room section of `.scratch/kitten-game-v1/spec.md`, and lists this feature
in `docs/specs/index.md`, all shipped in the same commit as the implementation.
