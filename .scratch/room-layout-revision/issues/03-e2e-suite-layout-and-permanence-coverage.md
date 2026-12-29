# 03: E2E suite updates and comprehensive layout/permanence coverage

**What to build:** Bring the existing Playwright e2e suite in line with the dynamic center-relative Room layout, save v5 coordinates, new item placements, and permanent interactable Room Items; add comprehensive e2e coverage for every acceptance area in the feature spec's Testing Decisions. This is the primary feature test seam (existing suite, no new unit seam).

**Spec:** `.scratch/room-layout-revision/spec.md` — **User Stories**, **Testing Decisions** (all bullets), **Implementation Decisions**.

**Blocked by:** 01, 02 (start only after both are merged into the worktree branch).

**Status:** ready-for-agent

- [ ] Existing e2e tests updated for the new center-relative cqw coordinates/save v5, dynamic canvas, catalog placements, and permanent Room Items (remove/re-place expectations removed or rewritten).
- [ ] Initial portrait framing test: rug center ~25% from left border, Wardrobe visible at right border, hatch center centered, starter canvas one viewport/no pan.
- [ ] Dynamic room size tests: starter no pan; left item grows left, right item grows right, width fits placed extents plus margin, never below viewport; pan range reaches every placed item and clamps; debug reset/partial seeded sets shrink appropriately; resize/orientation keeps layout valid.
- [ ] Center-derived placement tests: item offsets from hatch center/egg stay stable across purchases, reload, and re-layout; buying does not move existing items; egg/hatchling remain at hatch center.
- [ ] Non-overlap tests: rendered bounding boxes disjoint for all configured placed objects (rug, Wardrobe, sofa, trampoline, swing) plus representative subsets at phone and desktop viewports and after resize/rotation; includes rug/wardrobe pairs.
- [ ] Permanent item tests: shop owned state shows `Im Zimmer` disabled with no remove/place action; bought interactable items stay in Room after reload; an older save with owned-but-unplaced interactable item loads with it placed; Closet take-off still unequips a wearable while leaving it owned/re-wearable.
- [ ] Regression tests pass at the new layout: mouse/touch drag panning full distance, no wheel/scrollbar, fixed HUD/buttons/jar/prompt cards while panning, Wardrobe drop opens Closet, sofa/trampoline/swing interactions at resolved spots, pet wandering/depth/drags, background coverage on expanded canvas, saves/reloads.
- [ ] Full `npm run test:all` passes in the worktree (typecheck, unit tests, build, e2e).
- [ ] Ticket flipped to `done` with a short `## Comments` note in the same commit (no behavior spec change expected beyond any discovered contract clarification).

## Technical notes

- Work in `.worktrees/room-layout-revision` on `ticket/room-layout-revision`; never edit the main checkout. Read tickets 01/02 comments and current code first.
- The e2e file is large (`test/e2e/game.spec.ts`, ~4700 lines) and has many assumptions about a fixed 300%-wide room, old room-percent saved Pet positions, old `style.left` percentages, old absolute item positions, and removal/re-placement. Update helpers first (room canvas metrics, item box in room coordinates, pan-to-center an item/position, drag Pet using current layout coordinates) to minimize churn, then fix tests by behavior (interaction/depth/coverage) rather than preserving dead numeric constants.
- Remember after ticket 01: saved `position.x` is center-relative cqw (0 = hatch center, 1 unit = 1% of `#room` width); `y` stays Room-height percent. Old room-% x maps to `(old - 50) * 3`. Items are centered at `position.x` cqw with widths `catalog.width × --pet-size` cqw (mobile 27.5, desktop 22) except rug 40cqw / window 18cqw.
- Use existing save seeding (`startWithSave` / `startFrozenRoom`) and geometry helpers; add focused tests rather than one giant test. Keep tests deterministic (freeze wandering where exact positions matter). Avoid depending on internal implementation details/CSS class names beyond existing public data-testids; assert rendered geometry/visibility/interaction behavior.
- Run `npm run test:e2e -- -g "<pattern>"` while iterating, then full `npm run test:all` (use a unique `E2E_PORT` if needed; default is configured).
