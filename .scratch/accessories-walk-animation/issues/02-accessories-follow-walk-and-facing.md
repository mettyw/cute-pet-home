# 02: Accessories follow the walk cycle and facing direction

**What to build:** While the grown kitten walks, equipped accessories (sunglasses, hats, scarfs, shoes) bob and waddle with the kitten sprite and mirror horizontally when the kitten faces left, returning to their normal positions when it stops. The walk animation looks the same whether the kitten wears zero, one, or several accessories. The closet close-up is unaffected. Update the main game spec's **Pet behavior** section in the same commit.

**Blocked by:** 01 (Shared kitten transform layer).

**Status:** done

- [x] Equipped accessories bob and waddle with the kitten sprite during the walk cycle
- [x] Equipped accessories mirror horizontally when the kitten faces left
- [x] Accessories return to their normal positions when the kitten stops walking
- [x] Accessories stay aligned during idle, reacting, interacting, and dragging states
- [x] Accessories remain visible and correctly layered above the kitten sprite while walking
- [x] The walk animation looks the same with zero, one, or several accessories equipped
- [x] The closet close-up keeps showing accessories in their static positions
- [x] E2E test proves accessories move and flip with the kitten during a walk
- [x] CSS/asset test asserts the walk and facing rules cover the accessory overlay layer
- [x] Main game spec's **Pet behavior** section updated in the same commit
- [x] Build and existing test suite pass with no regressions

## Comments

Implemented on branch `ticket/aw-02` (commits e51b584, 193dc5d), merged as 86341c4. Moved the walk bob from `.kitten` to `.kitten-layer` and the left-facing mirror from `.kitten` to `.kitten-layer` using the independent `scale: -1 1` property so it composes with the animated `transform`; the wrapper stays free for reaction hop, trampoline bounce, and sofa nap. Added CSS/asset assertions and e2e tests proving accessories bob and flip with the kitten while walking, settle back when stopped, and that the walk cycle runs with zero accessories. Updated the main game spec **Pet behavior** section and `docs/layout-scheme.md`. `tsc --noEmit`, `vitest run` (180), `npm run build`, and Playwright (34) all pass.

Re-landed on `integration/accessories-walk-animation` after merging `main`: the walk bob and left-facing mirror now target `.pet-layer` (`.pet-wrap[data-walking='true'] .pet-layer`, `.pet-wrap[data-facing='left'] .pet-layer { scale: -1 1 }`), and the CSS/asset and e2e assertions use the pet vocabulary. `tsc --noEmit`, `vitest run` (213), `npm run build`, and Playwright (49) all pass.
