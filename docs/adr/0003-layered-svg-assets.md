# ADR-0003: Layered SVG assets with CSS-driven animation

## Status

Accepted

## Context

The game needs a cute, consistent art style that is cheap to author and animate, and
the kitten needs independent motion (blink, tail, paws, expressions) plus outfit
overlays positioned on its body.

## Decision

Every visual is a standalone SVG under `public/assets/`. The kitten is a layered SVG
with named groups (`.tail`, `.paw-l`, `.paw-r`, `.ear-l`, `.ear-r`, `.eye`, and
`.face.face-*` expression groups) inlined into the DOM so CSS can animate parts and
switch expressions via `data-expression`. Outfit overlays are separate SVGs positioned
with CSS classes relative to the sprite box. All assets follow
`docs/art-style-guide.md`.

## Consequences

- Animation is CSS keyframes driven by data attributes on the wrapper; no JS animation
  library.
- Asset class names and anchors are a contract: tests assert required classes, and
  `docs/layout-scheme.md` documents overlay anchors.
- New outfits need an SVG, overlay CSS for both the room and closet kittens, and an
  i18n name.
