# ADR-0003: Layered SVG assets with CSS-driven animation

## Status

Accepted

## Context

The game needs a cute, consistent art style that is cheap to author and animate, and
each pet needs independent motion (blink, tail, paws, expressions) plus outfit
overlays positioned on its body.

## Decision

Every visual is a standalone SVG under `public/assets/`. Each **Grown Pet** is a layered
SVG with named groups (`.tail`, `.paw-l`, `.paw-r`, `.ear-l`, `.ear-r`, `.eye`, and
`.face.face-*` expression groups) inlined into the DOM so CSS can animate parts and
switch expressions via `data-expression`. Outfit overlays are separate SVGs positioned
with CSS classes relative to the sprite box. All assets follow
`docs/art-style-guide.md`; pet sprites, eggs, and Hatchlings follow
`docs/pet-assets.md`.

## Consequences

- Animation is CSS keyframes driven by data attributes on the wrapper; no JS animation
  library.
- Asset class names and anchors are a contract: tests assert required classes, and
  `docs/pet-assets.md` documents overlay anchors and the shared sprite structure.
- Every configured pet's sprite is inlined into the same document, so its SVG `id`s must
  be unique across pets (enforced by `test/pet-asset.test.ts`).
- New outfits need an SVG, overlay CSS for every pet in the room and closet views, and an
  i18n name.
