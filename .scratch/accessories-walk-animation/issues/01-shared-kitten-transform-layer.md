# 01: Shared kitten transform layer (prefactor)

**What to build:** Group the kitten sprite and all equipped accessory overlays inside one shared inner layer within the kitten wrapper, with no visual or behavioral change. This gives the walk, facing, and expression transforms a single layer to target so the sprite and accessories move together. Existing tests stay green; overlays keep their positions and stacking.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] The kitten sprite and every equipped accessory overlay live inside one shared inner layer within the kitten wrapper
- [x] Accessories keep their existing positions, sizes, and stacking above the kitten sprite
- [x] Idle, reacting, interacting, dragging, and closet close-up behavior is unchanged
- [x] Existing unit and e2e tests pass with no regressions
- [x] Build passes with no regressions

## Comments

Implemented on branch `ticket/aw-01` (commit f4dec9c), merged as 94b8a8a. Added a `.kitten-layer` div inside `.kitten-wrap`; the `.kitten` sprite and all `.kitten-overlay-*` images now live inside it, with `.kitten-layer { position: relative; width: 100%; }` so overlay percentage anchors resolve against the same box. Bubbles, hearts, and cookie remain direct children of the wrapper. New e2e test asserts the sprite and all four overlays share the inner layer, stack after the sprite, and match the `docs/layout-scheme.md` anchors. `tsc --noEmit`, `vitest run` (179), `npm run build`, and Playwright (31) all pass.

Re-landed on `integration/accessories-walk-animation` after merging `main` (which had renamed kitten vocabulary to pet): the shared layer is `.pet-layer` inside `.pet-wrap`, holding `.pet` and `.pet-overlay-*`. The e2e test now uses the pet vocabulary and asserts the same anchors.
