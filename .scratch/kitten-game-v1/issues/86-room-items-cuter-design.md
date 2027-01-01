# 86: Increase room-item detail, make them cuter, and thin the beams like the swing

**What to build:** Revise the room item SVGs under `public/assets/items/` (rug, sofa, swing, trampoline, wardrobe, window, makeup-mirror) so they are cuter, more detailed, and visually cohesive — following `docs/art-style-guide.md` (**Room items** row: low detail, 1–2 gradients, 0–2 tiny sparkles, simple geometric patterns, soft gradients, no hearts/stars/faces/characters, darker-shade outlines never black, stroke width 2–3 units on a 60–140 viewBox, generous rounded corners, one soft ground shadow opacity 0.25–0.35 pink-grey `#e8a8c0`/`#7fa8c9`, white top-left highlights opacity 0.5–0.85) and `docs/layout-scheme.md` (**Room item scale reference**). Make beams thinner like the swing's wood beams (thin rounded beams with small bolts/highlights instead of chunky blocks), keep every item's aspect ratio identical to its current viewBox so `src/engine/room-layout.ts` `ITEM_ASPECT_RATIOS` and all placements stay valid, and keep all art fitting together as one cozy pastel family. No config, engine, save, i18n, CSS, or UI changes unless an aspect ratio intentionally changes (then update `ITEM_ASPECT_RATIOS` and the affected docs/tests in the same commit).

**Current state:**
- `rug.svg` (140×80): soft pink oval rug with dashed inner rings — already gentle, but could be cuter with a slightly richer pastel weave and a small highlight.
- `sofa.svg` (140×80): purple sofa with thick blocky cushions and a chunky back — the back cushions and seat feel heavy; thin the frame/back beams and add a softer cushion look.
- `swing.svg` (120×100): the reference — thin rounded wood beams (`stroke-width="2"`, `rx` rounded ends), small gold bolts, dashed hanging ropes, a stitched pink cushion. Keep its style as the beam benchmark.
- `trampoline.svg` (120×70): blue mat with thick `stroke-width="6"` legs — thickest beams in the set; thin them toward swing-like proportions.
- `wardrobe.svg` (120×150): tall purple wardrobe with thick `stroke-width="2.5"` doors and a thick top beam — thin the door frames and top beam, soften the corners.
- `window.svg` (90×110): sky scene with thick `stroke-width="7"`/`5` cross frame — thin the mullions, keep the sky/sun/plants cute.
- `makeup-mirror.svg` (120×160): pink vanity mirror — already close to the style guide; keep it as the cohesion anchor and match the others to it.

**Desired redesign (per item):**
- **Rug:** keep the oval soft-pink rug; add a subtle pastel weave/stripe pattern (simple geometric dashes/dots, no faces), one soft ground shadow, one white top-left highlight, darker-shade outline stroke 2–3.
- **Sofa:** purple/pastel sofa; thin the back cushions and seat frame beams toward swing-like thin rounded beams; keep the two back cushions, seat, small legs, one cushion highlight, soft ground shadow; no faces/characters.
- **Swing:** keep as the beam reference; optionally add one tiny extra cute detail (e.g. a small heart-free accent or slightly richer wood gradient) without thickening beams.
- **Trampoline:** blue jumping mat; thin the `stroke-width="6"` legs to thin rounded beams (~2–3 units) with small feet; keep the mat gradient, edge ring, and one tiny sparkle; soft ground shadow.
- **Wardrobe:** tall pastel wardrobe; thin the door frames and top beam to swing-like thin rounded beams; keep two doors, small handles, soft ground shadow, one top-left highlight; no faces.
- **Window:** sky window; thin the cross mullions to ~2–3 units; keep the sky gradient, sun, and soft plants; one soft shadow; no faces.
- **Makeup mirror:** keep as-is (the cohesion anchor); optionally align its stroke widths to 2–3 units if any are thicker.

**Cohesion rules (all items):**
- Same pastel family: pinks `#ffe9f0`/`#fff5f7`/`#ffd6e0`, blues `#d6f0ff`/`#a8dcff`/`#7fc8f5`, purples `#d4c4f8`/`#b9a3ee`/`#8a6fd0`, yellows `#fff0a8`/`#ffe066`/`#ffd93d`, wood `#f7d3a1`/`#e8b77c`/`#d39355`.
- Outlines are darker shades of the fill, never `#000`; stroke width 2–3 units on each item's viewBox.
- One soft ground shadow per item (`#e8a8c0` / `#7fa8c9`, opacity 0.25–0.35).
- White top-left highlights (opacity 0.5–0.85), at most 0–2 tiny sparkles per item.
- No hearts, stars, faces, or characters; never pull the eye from the pet.
- 1–2 gradients max per item; simple geometric patterns only (stripes, dots, rings, dashes).
- Keep each item's viewBox identical so aspect ratios and footprints stay valid: rug 140×80, wardrobe 120×150, sofa 140×80, trampoline 120×70, swing 120×100, makeup-mirror 120×160, window 90×110.

**Tests:** keep all existing tests green — `test/room-asset.test.ts` validates `public/assets/room.svg` (not the items), `test/config.test.ts` checks catalog shape (prices/widths/placements unchanged), and Playwright e2e asserts placed items render (`placed-rug`, `placed-wardrobe`, `placed-sofa`, `placed-swing`, `placed-trampoline`, `placed-makeup-mirror`, `placed-window`) and catalog cards load `assets/items/<id>.svg`. Optionally add a small unit test asserting each item SVG's viewBox matches its entry in `ITEM_ASPECT_RATIOS` (so a future ratio change can't silently break footprints).

**Spec:** `docs/layout-scheme.md` — **Room item scale reference** (add a short note that item art follows `docs/art-style-guide.md` room-item detail level, beams use thin rounded swing-like proportions, and aspect ratios are pinned to the viewBox); `docs/specs/economy-catalog.md` — **Catalog** / **Room items** (optional: note the shipped room items and their detail level); `docs/art-style-guide.md` — **Detail level** (room-item row already present; add a beam/thin-proportion note if desired); `.scratch/kitten-game-v1/spec.md` — **Implementation Decisions — Graphics and animation** (room-item art note) if wording needs aligning. Update these sections in the same commit as the art changes.

**Blocked by:** None (the room items, layout engine, and catalog already exist).

**Status:** done

- [x] `rug.svg`, `sofa.svg`, `swing.svg`, `trampoline.svg`, `wardrobe.svg`, `window.svg`, and `makeup-mirror.svg` are cuter and more detailed while staying at the room-item low-detail level (1–2 gradients, 0–2 tiny sparkles, simple geometric patterns)
- [x] Beams/frames are thinner and swing-like (thin rounded beams ~2–3 units, small bolts/highlights), especially sofa back/seat frame, trampoline legs, wardrobe door frames/top beam, and window mullions
- [x] Every item keeps its current viewBox (rug 140×80, wardrobe 120×150, sofa 140×80, trampoline 120×70, swing 120×100, makeup-mirror 120×160, window 90×110) so `ITEM_ASPECT_RATIOS`, catalog widths, placements, and footprints are unchanged
- [x] All items follow `docs/art-style-guide.md`: darker-shade outlines never black, stroke width 2–3 units, one soft ground shadow, white top-left highlights, no hearts/stars/faces/characters, pastel cohesive family
- [x] `public/config/game.json`, `src/engine/room-layout.ts` (`ITEM_ASPECT_RATIOS`), `src/ui/`, save format, i18n, and CSS are unchanged
- [x] Existing tests stay green: `npm test` (room-asset, config), Playwright e2e placed-item and catalog-card coverage
- [x] Specs/docs listed under **Spec** are updated in the same commit as the art changes
- [x] `npm run typecheck`, `npm test` (618 tests), `npm run build`, and `npm run test:e2e` (254 tests) pass

## Comments

Implemented: revised room item SVGs to be cuter with thinner swing-like beams. Rug got a richer pastel weave gradient; sofa thinned back/seat frame beams from stroke-width 3 to 2; trampoline thinned legs from stroke-width 6 to 2.5; wardrobe thinned door frames/top beam from stroke-width 3/2.5 to 2; window thinned cross mullions from stroke-width 7/5 to 2; makeup-mirror kept as cohesion anchor. All viewBox values unchanged so ITEM_ASPECT_RATIOS and placements stay valid.
