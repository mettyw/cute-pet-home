# 03: Generalized pet asset contract test and pet documentation

**What to build:** The asset contract test iterates over every configured **Pet** and validates its **Grown Pet** sprite SVG against the shared layout constraints (required class names, viewBox, expression groups, and anchors), so adding a **Pet** automatically adds its asset validation. The layout scheme, art style guide, and glossary describe pet sprites and pet definitions generally rather than only the kitten, and the documented sprite width is aligned with the actual shared constant so docs and the asset contract agree.

**Blocked by:** 02 (Config-driven pet definitions with active pet in engine, save, and UI)

**Status:** ready-for-agent

- [ ] The existing kitten asset test becomes a generic pet asset contract test that iterates over every configured pet
- [ ] The asset contract test validates each pet's sprite SVG for required classes, viewBox, expression groups, and anchors
- [ ] The layout scheme documents the shared pet layout constraints once for all pets and aligns the documented sprite width with the actual shared constant
- [ ] The art style guide describes pet sprites generally rather than only the kitten
- [ ] The glossary defines **Grown Pet** species-neutrally and covers the pet definition concept
- [ ] Build, typecheck, and existing test suite pass with no regressions

## Comments

- Spec delta (2026-12-28): update **Shared layout constraints** and **Documentation** in `.scratch/multi-pet-prep/spec.md` if any detail changes during implementation.
