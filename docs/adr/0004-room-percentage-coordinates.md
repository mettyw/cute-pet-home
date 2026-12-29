# ADR-0004: Room-percentage coordinate scheme

## Status

Superseded by ADR-0014.

The vertical Room-height percentage convention (0–100% on the y axis) remains; the
fixed-canvas horizontal room-percentage scheme described below is historical and was
replaced by center-relative cqw coordinates in ADR-0014.

## Context

Furniture, the pet, prompts, and overlays must position correctly across phone and
desktop viewports and across a room that is wider than the viewport.

## Decision

All room positions are percentages of the room canvas (0–100 on both axes), matching
`public/assets/room.svg` (`viewBox="0 0 1200 600"`, a room three times the viewport width). The pet's walkable floor bounds are
engine constants (`ROOM_MIN_X`/`ROOM_MAX_X`/`ROOM_MIN_Y`/`ROOM_MAX_Y` in
`src/engine/pet.ts`) derived from the floor artwork and the sprite's half-extent.
`docs/layout-scheme.md` is the source of truth for the regions and bounds.

## Consequences

- Positions are resolution-independent; the same config works on every viewport.
- Changing the room art or sprite size requires updating the bounds and the layout doc.
- The room was widened (ticket 25) by changing the canvas and bounds without rewriting
  item positions.
