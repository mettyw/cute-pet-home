# 03: Accessories follow the super-happy hop

**What to build:** While the kitten is super-happy, equipped accessories hop with the kitten sprite instead of staying still, so they stay aligned during the expression animation. Existing super-happy CSS and e2e assertions are updated to target the shared layer.

**Blocked by:** 01 (Shared kitten transform layer).

**Status:** done

- [x] Equipped accessories hop with the kitten sprite during the super-happy expression animation
- [x] Accessories stay aligned with the kitten during the super-happy hop
- [x] Existing super-happy CSS and e2e assertions are updated to target the shared layer
- [x] Build and existing test suite pass with no regressions

## Comments

Implemented on branch `ticket/aw-03` (commit 7df21b2), merged as 4bd1856. Moved `super-happy-hop` from `.kitten svg` to the shared `.kitten-layer` (still skipped during sofa nap / trampoline bounce), so sprite and accessories hop together while the wrapper stays free for reaction hop, trampoline bounce, and sofa nap. Updated the CSS/asset assertion and existing super-happy e2e assertions to target the shared layer, and added an e2e test that equips all four accessories, triggers super-happy, samples the hop, and verifies each accessory keeps its position in the layer coordinate space. `tsc --noEmit`, `vitest run` (179), `npm run build`, and Playwright (32) all pass.

Re-landed on `integration/accessories-walk-animation` after merging `main`: `super-happy-hop` now targets `.pet-layer` (still skipped during sofa nap, trampoline bounce, and swing), and the CSS/asset and e2e assertions use the pet vocabulary. `tsc --noEmit`, `vitest run` (213), `npm run build`, and Playwright (49) all pass.
