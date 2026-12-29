# Art style guide — detail level for all graphics

Design system for every SVG under `public/assets/`. Follow the checklist at the end.

## Style

- **Anime kawaii**: soft rounded shapes, big glossy eyes, gentle gradients, pastel palette, tiny sparkles.
- **Cozy and calm**: the art supports the pet; it never competes with it.
- **Flat vector SVG** with gradients and highlights; no raster images, filters, or external fonts.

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

## Detail level

**The pet is the hero; everything else is supporting cast.**

| Asset class | Detail and limits | Motifs |
|-------------|-------------------|--------|
| **Pet sprites** (every **Grown Pet**, **Hatchling**, and egg) | Highest detail: glossy eyes with two highlights, eyebrows, blush, fur gradients, paw pads, sparkles; 3–5 gradients, up to 6 sparkles. Kitten (`kitten.svg`) is the reference; follow `docs/pet-assets.md` | Faces and large decorative motifs live here only; fur stripes, blush |
| **Room items** (rug, sofa, trampoline, swing, wardrobe, window) | Low detail, 1–2 gradients, 0–2 tiny sparkles; simple geometric patterns (stripes, dots, rings, dashes), soft gradients | No hearts, stars, faces, or characters; never pull the eye from the pet |
| **Toys** (ball, fish, heart, star) | Medium detail, 1–2 gradients, 0–1 highlight; simple cute face | One highlight |
| **Outfits** (sunglasses, shoes, hats, scarves) | Medium detail, 1–2 gradients, clean shapes, one highlight | One small accent (star or heart) at most |
| **Consumables** (bottle, snack, cookie jar) | Medium detail, 1–2 gradients, one clear silhouette, a couple of highlights | One small emblem at most |

## Line and shape rules

- Stroke width 2–3 units on a 60–140 unit viewBox; outlines use a darker shade of the fill, never `#000`.
- Generous, rounded corners; sharp corners only on star points and ear tips.
- Shadows: one soft ellipse under the object, `opacity` 0.25–0.35, pink-grey (`#e8a8c0` / `#7fa8c9`).
- Highlights: white ellipses at `opacity` 0.5–0.85, top-left light source.
- No text in assets.

## UI styling

Button shadows, pressed states, bubbles, and the attention highlight color live in `docs/ui-style-guide.md`.

## Required structure (do not break)

Keep each SVG within its contract: pet sprites, eggs, and Hatchlings follow `docs/pet-assets.md`; the room background follows `docs/layout-scheme.md`. `test/pet-asset.test.ts` validates every configured pet automatically.

## Checklist for new or revised assets

- [ ] Follows the palette and the anime kawaii style
- [ ] Detail level matches its asset class in the table above
- [ ] Room items have no hearts, stars, faces, or other focal motifs
- [ ] Outlines are darker shades of the fill, not black
- [ ] One soft ground shadow, top-left highlights
- [ ] Required class names and anchors preserved
- [ ] Renders cleanly at its in-game size (room items sized as `catalog.width × --pet-size`, e.g. sofa `2.33 × pet size` ≈ 64% of viewport on mobile; toys ~2.5rem, pet sprites `var(--pet-size)` = 27.5% of viewport width on mobile and 22% at desktop widths). Visible artwork, not `viewBox` padding, determines perceived size; the full scale contract is in `docs/layout-scheme.md`.
