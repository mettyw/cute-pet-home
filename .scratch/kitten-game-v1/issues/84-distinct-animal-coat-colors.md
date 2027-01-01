# 84: Adapt the selectable animal coat colors so each choice fits its animal and is clearly distinct

**What to build:** Retune the colors in the four species palette definition assets (`public/assets/kitten-palettes.json`, `public/assets/capybara-palettes.json`, `public/assets/reindeer-palettes.json`, `public/assets/zebra-palettes.json`) so that every selectable color choice in the **Makeup Mirror** both fits its animal (natural, species-appropriate fur, belly, and marking colors per `docs/art-style-guide.md` **Palette authoring**) and is clearly distinguishable from the other choices for that animal. Today several options are near-duplicates, so the Makeup Mirror offers swatches that look almost identical and picking between them barely changes the **Pet** (see the gaps below). This is a palette-color art-layer change only: keep the four palette IDs per species, their order (first = default), the config, engine, save format, exchange digits, i18n, CSS, and UI unchanged.

**Current gaps (CIE76 ΔE between the Makeup Mirror option swatch colors; Fur = `furMid`, Belly = `bellyDark`, Markings = `marking`):**
- **Kitten:** Belly `smoke` vs `tuxedo` = 3.7, `cream` vs `tuxedo` = 8.5, `cream` vs `ginger` = 9.4, `cream` vs `smoke` = 11.9 — all four pale cream bellies look alike.
- **Capybara:** Fur `golden` vs `tawny` = 7.4; Markings `golden` vs `tawny` = 4.9; Belly `golden` vs `tawny` = 4.9 and `golden` vs `cocoa` = 6.7 — `golden` and `tawny` are almost the same capybara.
- **Reindeer:** Belly `fawn` vs `chestnut` = 3.1 (and `chestnut` vs `pale` = 8.9, `fawn` vs `pale` = 11.3, all close pale tans); `pale`'s own `bellyDark` sits only ΔE 2.2 from its `furMid`.
- **Zebra:** Fur `savanna` vs `dun` = 10.7 and `dusk` vs `dun` = 13.8; Markings `snow` vs `dusk` = 3.6, `savanna` vs `dun` =2.5, `savanna` vs `dusk` = 11.1, `dusk` vs `dun` = 11.6 (all four stripe colors read as the same near-black); Belly `savanna` vs `dun` = 5.1 (`snow` vs `savanna` 11.9, `dusk` vs `snow` 9.7, `savanna` vs `dusk` 9.6, `dusk` vs `dun` 10.1 — also close).

**Required distinctness contract (new automated palette test):** compute CIE L\*a\*b\* from sRGB (D65) and CIE76 ΔE for the option swatch color of each Coat Section (the same representative role the Makeup Mirror shows, per `docs/specs/pet-coats.md` **Makeup Mirror color selection**). For every configured **Pet**, every pair of its palettes must reach:
- **Fur** (`furMid`): ΔE ≥ 15
- **Belly** (`bellyDark`): ΔE ≥ 8
- **Markings** (`marking`): ΔE ≥ 12

The existing palette contract still applies unchanged to every palette: all seven roles valid hex; red ≥ blue for every role (no blue-dominant/unnatural hue); `furLight` > `furMid` > `furDark` > `outline` in luminance; `outline` darker than `furDark`, never `#000000`, contrast ≥ 2 against `furLight`; `marking` contrast ≥ 1.6 against `furMid`.

**Fit the animal — keep each species' natural range and theme families (do not turn a palette into an unnatural hue):**
- **Kitten:** `cream` warm ivory/butter cream, `ginger` warm orange tabby, `smoke` cool silver grey, `tuxedo` charcoal with white tuxedo belly/markings. Make the four Belly options read as ivory, warm peach-cream, soft cool grey, and clean white so they are distinguishable while still soft and light; keep no blue cats and no neon.
- **Capybara:** `golden` rich golden-tan, `tawny` lighter sandy tawny, `cocoa` deep cocoa brown, `ash` cool grey-brown — separate `golden` from `tawny` clearly in fur, marking, and belly, and keep the cocoa/ash families distinct. Keep all four looking like natural capybaras rather than copies of one tan.
- **Reindeer:** `fawn` soft fawn tan, `chestnut` warm reddish chestnut, `pale` near-white cream, `walnut` dark walnut — spread the Belly options across warm cream, golden-tan, ivory-grey, and darker tan so they no longer look identical, while bellies stay soft and light.
- **Zebra:** `snow` white with charcoal stripes, `savanna` warm cream with warm umber stripes, `dusk` cool silver-grey with smoke/slate-grey stripes, `dun` warm dun-tan with deep brown stripes — vary stripe hue/temperature and lightness enough that the Markings swatches are clearly different while staying dark enough for strong contrast on every coat; spread the Belly options into white, golden-cream, cool grey, and warm tan; keep `savanna` and `dun` clearly different fur tones.
- Keep pastel-adjacent anime-kawaii softness, no saturated primaries; structural colors (eyes, blush, sparkles, nose, mouth, ear interiors, paw pads, shells) stay fixed outside the palette.

**Scope and guardrails:** edit only the four palette definition JSON files (plus SVG fallback literals and docs/tests as described below). Palette IDs (`cream`/`ginger`/`smoke`/`tuxedo`, `golden`/`tawny`/`cocoa`/`ash`, `fawn`/`chestnut`/`pale`/`walnut`, `snow`/`savanna`/`dusk`/`dun`), palette counts, and list order stay unchanged, so saves, Coat resolution, the Pet Exchange colour digits, and the `pet` config lists keep working without migration. Prefer keeping each species' first/default palette hex values unchanged so no SVG fallback needs editing; if a default palette value does change, update every matching `var(--pet-<role>, <fallback>)` literal in that species' **Grown Pet** and **Hatchling** SVGs so the asset contract test passes (the fallback must equal the first palette's role color), and update any docs that quote old palette values (`docs/pet-assets.md` **Palette definition asset** example, palette tables, etc.). If ticket 83 (zebra design revision) has landed or lands alongside, apply the zebra fallback updates to its revised `zebra.svg` / `zebra-hatchling.svg` too. No new i18n keys: Makeup Mirror options are unnamed swatches and palette IDs stay internal.

**Tests and specs:** add the CIE76 ΔE distinctness assertions to the palette definition contract in `test/pet-asset.test.ts` (pairwise thresholds per section representative role for every configured **Pet**; the test must fail against today's values, e.g. capybara `golden`/`tawny` and zebra markings). Keep all existing palette, asset, coat, exchange, and e2e tests green; optionally extend the existing Makeup Mirror e2e coverage with an assertion that the option swatch colors rendered for each section are pairwise distinct for each species. **Spec delta:** `docs/specs/pet-coats.md` — **Palettes** (also add the missing Zebra palette list: `snow`, `savanna`, `dusk`, `dun`; state that palettes fit their animal and are perceptually distinct in every section with these thresholds), **Patterns** (also add the missing Zebra pattern list: `plain`, `stripes`, `socks`, `dorsal`), **Makeup Mirror color selection** (swatch-only options must be clearly distinguishable); `docs/art-style-guide.md` — **Palette authoring** (add the "distinct choices" ΔE thresholds and updated per-animal color-family guidance); `docs/pet-assets.md` — **Palette definition asset** (example values match the final `cream` palette if changed; note the distinctness rule); `.scratch/kitten-game-v1/spec.md` — **User Stories** (add/align a palette-choice distinctness story), **Implementation Decisions — Coat** (palette authoring rule), **Testing Decisions** (palette distinctness assertion). Update these sections in the same commit as the palette changes.

**Blocked by:** None (the palette assets, Makeup Mirror color editor, and palette contract tests already exist).

**Status:** done

- [ ] Every pair of palettes for every configured **Pet** reaches ΔE ≥ 15 for Fur (`furMid`), ΔE ≥ 8 for Belly (`bellyDark`), and ΔE ≥ 12 for Markings (`marking`), measured on CIE L\*a\*b\* / CIE76
- [ ] Each species keeps its four natural theme families and palette IDs in the same order; no unnatural hues, blue-dominant roles, neon colors, or saturated primaries; all colors remain soft anime-kawaii pastel-adjacent tones
- [ ] Every palette still passes the existing palette contract (seven valid roles, luminance order, outline darker than `furDark` and never black, outline contrast ≥ 2 vs `furLight`, marking contrast ≥ 1.6 vs `furMid`, red ≥ blue)
- [ ] `public/config/game.json`, `src/`, save format, Exchange Code format, i18n, CSS, and UI are unchanged; palette IDs and counts are unchanged
- [ ] If any default (first) palette value changed, all matching `var(--pet-*, <fallback>)` literals in that species' Grown Pet and Hatchling SVGs (and quoted doc examples) are updated and the asset contract passes
- [ ] `test/pet-asset.test.ts` asserts the pairwise distinctness thresholds per Coat Section for every configured **Pet** (failing on the old palettes), and the Makeup Mirror shows clearly distinct swatches for Fur/Belly/Markings on every species
- [ ] Specs and docs listed under **Spec** are updated in the same commit as the palette changes
- [ ] `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass

## Comments


## Comments

Implemented: retuned palette colors for kitten, capybara, reindeer, zebra (and turtle for test coverage) so each selectable color choice is clearly distinct (ΔE ≥ 15 Fur, ≥ 8 Belly, ≥ 12 Markings). Updated SVG fallback values to match new palette defaults. Added pairwise-distinct ΔE assertions to pet-asset.test.ts. All 618 unit tests, typecheck, build, and 254 e2e tests pass.
