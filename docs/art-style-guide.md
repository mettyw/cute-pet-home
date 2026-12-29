# Art style guide — detail level for all graphics

This document is the design system for the game's SVG art. Every asset under `public/assets/` must follow it. AI agents creating or revising assets must read this file first and check their work against the checklist at the end.

## Style

- **Anime kawaii**: soft rounded shapes, big glossy eyes, gentle gradients, pastel palette, tiny sparkles.
- **Cozy and calm**: the art supports the pet; it never competes with it.
- **Flat vector SVG** with gradients and highlights, no raster images, no filters, no external fonts.

## Palette

| Role | Colors |
|------|--------|
| Background / room | `#ffe9f0`, `#fff5f7`, `#ffd6e0` |
| Pink accents | `#ff8fab`, `#ffb3c6`, `#f06e93`, `#e0526f` |
| Fur | `#fff4e0` → `#ffdcae` → `#f2b57e` |
| Blue (water, glass, jar) | `#d6f0ff`, `#a8dcff`, `#7fc8f5`, `#5aa9e6` |
| Purple (sofa) | `#d4c4f8`, `#b9a3ee`, `#8a6fd0` |
| Yellow (stars, sparkles) | `#fff0a8`, `#ffe066`, `#ffd93d`, `#f0b429` |
| Outlines | one step darker than the fill, never pure black |

## Detail level (the rule that matters most)

**The pet is the hero; everything else is supporting cast.**

- **Pet sprites** (every configured **Pet**'s **Grown Pet** sprite, plus its **Hatchling** and **Starter Egg**): the highest detail level — glossy eyes with two highlights, eyebrows, blush, fur gradients, paw pads, sparkles. This is the only place for faces and large decorative motifs. The kitten's sprite (`assets.sprite`) is the reference example; a new pet's sprite follows the same detail level and the shared layout constraints in `docs/layout-scheme.md`.
- **Room items** (rug, sofa, trampoline, window): **low detail, no focal motifs**. No hearts, stars, faces, or characters as the centerpiece. Use simple geometric patterns (stripes, dots, rings, dashes), soft gradients, and at most 2–3 tiny sparkles or highlights. A room item must never pull the eye away from the pet.
- **Toys** (ball, fish, heart, star): medium detail — they are small and need to read at a glance, so a simple cute face and one highlight are fine.
- **Outfits** (sunglasses, shoes): medium detail — clean shapes, one highlight, one small accent (star or heart) at most.
- **Consumables** (bottle, snack, cookie jar): medium detail — one clear silhouette, a small emblem, a couple of highlights.

### Concrete limits

| Asset class | Gradients | Sparkles / stars | Faces | Decorative motifs |
|-------------|-----------|------------------|-------|-------------------|
| Pet sprites | 3–5 | up to 6 | yes (expressions) | fur stripes, blush |
| Room items | 1–2 | 0–2 tiny | no | simple geometric pattern only |
| Toys | 1–2 | 0–1 | simple face | one highlight |
| Outfits | 1–2 | 0–1 | no | one small accent |
| Consumables | 1–2 | 0–1 | no | one small emblem |

## Line and shape rules

- Stroke width: 2–3 units on a 60–140 unit viewBox; outlines use a darker shade of the fill, never `#000`.
- Corner radii: generous (rounded, pill-like); no sharp corners except star points and ear tips.
- Shadows: one soft ellipse under the object, `opacity` 0.25–0.35, pink-grey (`#e8a8c0` / `#7fa8c9`).
- Highlights: white ellipses at `opacity` 0.5–0.85, top-left light source.
- No text in assets.

## UI shadows (buttons and labels)

Every interactive button and label must stand out from the room background with a soft shadow:

- **Buttons and pill labels** (action buttons, pet name, language selector, prompt cards): a 2–3px solid bottom edge in the border color plus a soft drop shadow, e.g. `box-shadow: 0 2px 0 #ffb3c6, 0 4px 8px rgba(107, 58, 78, 0.18)`.
- **Pressed state**: the solid edge shrinks to 1px and the element moves down 2px.
- **Text on the background** (coins): a subtle `text-shadow: 0 1px 2px rgba(107, 58, 78, 0.25)`.
- **Bubbles** (prompt, desire, egg hint): a soft drop shadow `0 3px 8px rgba(107, 58, 78, 0.18)`.
- Shadow color is always a translucent plum (`rgba(107, 58, 78, …)`), never black.

## Highlight color (unread / attention)

The single highlight color for attention markers (e.g. the unread dot on the todo-list button) is **`#ff5c8a`** — a saturated pink that stands out against the pastel palette without introducing a new hue family.

- Use it only for small attention markers (dots, badges), never for large fills.
- Pair it with a white border and a soft `rgba(255, 92, 138, 0.35)` glow so it reads on any background.
- A gentle pulse animation (`scale 1 → 1.15`) draws the eye without being loud.
- Do not use `#ff5c8a` for regular buttons or text; those stay in the softer `#ff8fab` / `#ffb3c6` range.

## Required structure (do not break)

- **Pet sprites** (every configured **Pet**'s `assets.sprite`, e.g. the kitten's `kitten.svg`): keep the shared anchors and class names documented in `docs/layout-scheme.md` — `.tail`, `.paw-l`, `.paw-r`, `.ear-l`, `.ear-r`, `.eye`, `.face.face-neutral`, `.face.face-happy`, `.face.face-very-happy`, `.face.face-super-happy` — and the shared `viewBox="0 0 120 120"`. Outfit overlays depend on the eye and paw positions. The asset contract test (`test/pet-asset.test.ts`) validates every configured pet's sprite automatically.
- **Starter Egg** (each **Pet Definition**'s `assets.egg`, e.g. the kitten's `egg.svg`): keep `.egg-body` and the six `.cracks.cracks-1` … `.cracks-6` groups; the game reveals them progressively.
- **Hatchling** (each **Pet Definition**'s `assets.hatchling`, e.g. the kitten's `hatchling.svg`): keep the `.hatch` group for the bob animation.
- **Room background** (`room.svg`): keep the floor rect and the muted wall pattern; see `docs/layout-scheme.md`.

## Checklist for new or revised assets

- [ ] Follows the palette and the anime kawaii style
- [ ] Detail level matches its asset class in the table above
- [ ] Room items have no hearts, stars, faces or other focal motifs
- [ ] Outlines are darker shades of the fill, not black
- [ ] One soft ground shadow, top-left highlights
- [ ] Required class names and anchors preserved
- [ ] Renders cleanly at its in-game size (room items sized as `catalog.width × --pet-size`, e.g. sofa `2.33 × pet size` ≈ 64% of viewport on mobile; toys ~2.5rem, pet sprites `var(--pet-size)` = 27.5% of viewport width on mobile and 22% at desktop widths)
