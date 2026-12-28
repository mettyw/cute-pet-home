# 03: Generalized pet asset contract test and pet documentation

**What to build:** The asset contract test iterates over every configured **Pet** and validates its **Grown Pet** sprite SVG against the shared layout constraints (required class names, viewBox, expression groups, and anchors), so adding a **Pet** automatically adds its asset validation. The layout scheme, art style guide, and glossary describe pet sprites and pet definitions generally rather than only the kitten, and the documented sprite width is aligned with the actual shared constant so docs and the asset contract agree.

**Blocked by:** 02 (Config-driven pet definitions with active pet in engine, save, and UI)

**Status:** done

- [x] The existing kitten asset test becomes a generic pet asset contract test that iterates over every configured pet
- [x] The asset contract test validates each pet's sprite SVG for required classes, viewBox, expression groups, and anchors
- [x] The layout scheme documents the shared pet layout constraints once for all pets and aligns the documented sprite width with the actual shared constant
- [x] The art style guide describes pet sprites generally rather than only the kitten
- [x] The glossary defines **Grown Pet** species-neutrally and covers the pet definition concept
- [x] Build, typecheck, and existing test suite pass with no regressions

## Comments

- Spec delta (2026-12-28): update **Shared layout constraints** and **Documentation** in `.scratch/multi-pet-prep/spec.md` if any detail changes during implementation.
- Implementation note (2026-12-28): Replaced `test/kitten-asset.test.ts` with `test/pet-asset.test.ts`, which iterates over every configured pet in `public/config/game.json` and validates its `assets.sprite` for the shared `viewBox="0 0 120 120"`, required class names, closed non-empty expression groups with two neutral `.eye` groups, super-happy sparkles/blush/rosier cheeks, and eye/paw/tail/head/body anchor boxes; the super-happy CSS animation assertions remain. Updated `docs/layout-scheme.md` to document the shared pet sprite constraints once (kitten as reference example) and the shared width (27.5% mobile, 22% desktop at `min-width: 720px`, matching `.pet-wrap` in `src/style.css`), with the walkable-bounds explanation aligned. Updated `docs/art-style-guide.md` to describe pet sprites generally, and `GLOSSARY.md` to define **Grown Pet** species-neutrally and add **Pet Definition**. Updated the spec's **Shared layout constraints**, **Asset contract seam**, and **Further Notes** to match. Typecheck, unit tests, build, and e2e tests pass.
