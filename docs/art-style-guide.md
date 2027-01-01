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
| Whistle UI icon | Non-pink blue `#d6f0ff` → `#a8dcff` → `#7fc8f5`, outline `#4a8fc0`, accent `#5aa9e6`; no pink palette colors |
| Purple (sofa) | `#d4c4f8`, `#b9a3ee`, `#8a6fd0` |
| Yellow (stars, sparkles) | `#fff0a8`, `#ffe066`, `#ffd93d`, `#f0b429` |
| Outlines | one step darker than the fill, never pure black |

## Species distinctiveness

Pets share the same anchor boxes and outfit overlays so every outfit fits every species, but each species must still be instantly recognizable by its own silhouette, features, and markings. The shared contract fixes *where* things attach (eyes, paws, tail, head, ears), not *what* the animal looks like.

- **Silhouette and proportions.** Each species keeps the shared anchor boxes but may vary ear shape and placement, head width, body shape, tail set and carriage, and any species-defining appendages (antlers, mane, horns, tusks, trunk) within those boxes. Do not make every pet the same circle-head-plus-oval-body with only a color change.
- **Species-defining features.** Give each animal its iconic trait: the reindeer's antlers, the zebra's stripes and upright mane, the capybara's blunt snout and small ears, the kitten's pointed ears and whiskers. These features are part of the base art, not hidden behind a pattern layer — a `plain` coat must still read as that species.
- **Base art vs. pattern layers.** Species-defining markings that are always present (a zebra's stripes, a reindeer's antler shape) belong in the base art so they show on every coat. Pattern layers (`tabby`, `stripes`, `socks`, `dappled`, `saddle`, `dark-legs`, `mottled`, `calico`, `dorsal`) add optional variation on top and are hidden by default.
- **Face and expression.** Keep the shared eye anchors and expression groups, but vary brow shape, muzzle, nose, mouth line, and cheek structure per species so faces read differently at pet size.
- **No copy-paste features.** Do not copy a feature from one species onto another (cat whiskers on a reindeer, a mane on a kitten). Each feature must belong to the species it describes.

## Coat palettes and patterns

Every **Pet** gets a random **Coat**: a drawn base **Palette** and **Pattern** plus one
**Palette** per **Coat Section** (**Fur**, **Belly**, **Markings**) that starts equal to
the drawn **Palette** and may be changed for free through the **Makeup Mirror**, so every
palette/pattern combination must look finished, and every mix of the species' own
palettes across its sections (outline travels with **Fur**) must stay readable and
coherent. The role-to-art mapping and asset shape are in `docs/pet-assets.md`.

### Palette authoring

- Each palette defines the seven coat roles: `furLight`, `furMid`, `furDark`, `bellyLight`, `bellyDark`, `marking`, and `outline`.
- Palettes are curated per animal from natural fur colors, never from a shared pool: kitten warm creams, gingers, smoke greys, and tuxedo charcoal — **no blue cats** or other unnatural hues; capybara golden tan, tawny, cocoa, and warm ash browns; reindeer fawn (default), chestnut, pale cream, and dark walnut browns; zebra snow white (default), savanna cream, dusk grey, and warm dun with dark charcoal-to-umber markings.
- `furLight` is the soft highlight, `furMid` the main coat, `furDark` the shaded underside: the three get progressively darker.
- `outline` is always a darker shade of that palette's own coat (darker than `furDark`, with readable contrast against `furLight`), never pure `#000`.
- `marking` must read clearly against `furMid` (roughly 1.6:1 contrast or more) because every pattern — stripes, patches, socks, dapples, saddle, dark legs — paints in that one role. Choose a tone that works for all of that animal's patterns: a deeper fur shade on light coats, a warm cream on the dark tuxedo coat.
- `bellyLight` and `bellyDark` stay soft and light for cream bellies, muzzles, ear highlights, and tail tips.
- Stay anime-kawaii: soft pastel-adjacent tones, no neon or saturated primaries. Eye, blush, sparkle, nose, ear-interior, and paw-pad colors stay fixed outside the palette.

### Pattern authoring

- Every configured non-plain **Pattern** gets clipped marking layers in both the **Grown Pet** sprite and the **Hatchling**; `plain` has no layer and stays the clean base art.
- **Base art first.** Species-defining markings that are always present (a zebra's stripes, a reindeer's antler shape) belong in the base art so they show on every coat, including `plain`. Pattern layers add optional variation on top and are hidden by default.
- Paint markings only with the palette `marking` role, and clip each layer to the animal's coat silhouette (head, body, tail, paws, ears).
- Put markings inside the animated group they belong to (head, ears, tail, paws) or on the static body so they move with the animal, and layer them beneath face features, expression groups, and outfit overlays.
- Keep markings soft and readable at pet size — rounded stripes, gentle patches, subtle spots with moderate opacity — and make sure they look good in every palette the animal allows.
- Hide layers by default (standalone SVGs stay plain) and prefix new pattern/clip ids with the pet id so inlined SVGs never collide; all ids stay globally unique across every inlined pet asset, while existing grown gradient ids referenced by tests are preserved.

## Detail level

**The pet is the hero; everything else is supporting cast.**

| Asset class | Detail and limits | Motifs |
|-------------|-------------------|--------|
| **Pet sprites** (every **Grown Pet**, **Hatchling**, and egg) | Highest detail: glossy eyes with two highlights, eyebrows, blush, fur gradients, paw pads, sparkles; 3–5 gradients, up to 6 sparkles. Kitten (`kitten.svg`) is the reference; follow `docs/pet-assets.md` | Faces and large decorative motifs live here only; fur stripes, blush |
| **Room items** (rug, sofa, trampoline, swing, wardrobe, window, makeup-mirror) | Low detail, 1–2 gradients, 0–2 tiny sparkles; simple geometric patterns (stripes, dots, rings, dashes), soft gradients; thin rounded beams ~2–3 units with small bolts/highlights (swing-like proportions) | No hearts, stars, faces, or characters; never pull the eye from the pet |
| **Toys** (ball, fish, heart, star) | Medium detail, 1–2 gradients, 0–1 highlight; simple cute face | One highlight |
| **Outfits** (sunglasses, shoes, hats, scarves) | Medium detail, 1–2 gradients, clean shapes, one highlight | One small accent (star or heart) at most |
| **Consumables** (bottle, snack, cookie jar) | Medium detail, 1–2 gradients, one clear silhouette, a couple of highlights | One small emblem at most |
| **Minigame art** (cannon scene, launcher, target, projectile) | Medium detail, 1–2 gradients, 0–2 tiny sparkles; soft rounded shapes, cute faces, pastel palette | Cute faces, sparkles, no text |
| **UI icons** (64x64 whistle and sibling action icons) | Simple flat SVG, 1 gradient, darker-shade outline, one top-left highlight, at most one gold sparkle, no text | The Whistle uses the blue palette and remains unmistakably a classic whistle, never pink |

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
- [ ] Pet palettes are animal-appropriate with all seven roles, readable marking contrast, and darker-shade outlines (no blue cat)
- [ ] Every configured non-plain pattern has clipped, hidden marking layers using the marking role in both the Grown Pet and Hatchling, beneath faces/outfits and moving with the animated parts
- [ ] All SVG ids are globally unique across every pet's Grown Pet, Hatchling, and egg; new ids (patterns, clips, hatchling gradients) are prefixed per pet, while existing grown gradient ids referenced by tests are preserved
- [ ] Renders cleanly at its in-game size (room items sized as `catalog.width × --pet-size`, e.g. sofa `2.33 × pet size` ≈ 64% of viewport on mobile; toys ~2.5rem, pet sprites `var(--pet-size)` = 27.5% of viewport width on mobile and 22% at desktop widths). Visible artwork, not `viewBox` padding, determines perceived size; the full scale contract is in `docs/layout-scheme.md`.
