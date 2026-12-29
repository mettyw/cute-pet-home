# 03: E2E suite updates and comprehensive layout/permanence coverage

**What to build:** Bring the existing Playwright e2e suite in line with the dynamic center-relative Room layout, save v5 coordinates, new item placements, and permanent interactable Room Items; add comprehensive e2e coverage for every acceptance area in the feature spec's Testing Decisions. This is the primary feature test seam (existing suite, no new unit seam).

**Spec:** `.scratch/room-layout-revision/spec.md` — **User Stories**, **Testing Decisions** (all bullets), **Implementation Decisions**.

**Blocked by:** 01, 02 (start only after both are merged into the worktree branch).

**Status:** done

- [x] Existing e2e tests updated for the new center-relative cqw coordinates/save v5, dynamic canvas, catalog placements, and permanent Room Items (remove/re-place expectations removed or rewritten).
- [x] Initial portrait framing test: rug center ~25% from left border, Wardrobe visible at right border, Hatch Center centered, starter canvas one viewport/no pan.
- [x] Dynamic room size tests: starter no pan; left item grows left, right item grows right, width fits placed extents plus margin, never below viewport; pan range reaches every placed item and clamps; debug reset/partial seeded sets shrink appropriately; resize/orientation keeps layout valid.
- [x] Center-derived placement tests: item offsets from Hatch Center/egg stay stable across purchases, reload, and re-layout; buying does not move existing items; egg/hatchling remain at Hatch Center.
- [x] Non-overlap tests: rendered bounding boxes disjoint for all configured placed objects (rug, Wardrobe, sofa, trampoline, swing) plus representative subsets at phone and desktop viewports and after resize/rotation; includes rug/wardrobe pairs.
- [x] Permanent item tests: shop owned state shows `Im Zimmer` disabled with no remove/place action; bought interactable items stay in Room after reload; an older save with owned-but-unplaced interactable item loads with it placed; Closet take-off still unequips a wearable while leaving it owned/re-wearable.
- [x] Regression tests pass at the new layout: mouse/touch drag panning full distance, no wheel/scrollbar, fixed HUD/buttons/jar/prompt cards while panning, Wardrobe drop opens Closet, sofa/trampoline/swing interactions at resolved spots, pet wandering/depth/drags, background coverage on expanded canvas, saves/reloads.
- [x] Full `npm run test:all` passes in the worktree (typecheck, unit tests, build, e2e).
- [x] Ticket flipped to `done` with a short `## Comments` note in the same commit (no behavior spec change expected beyond any discovered contract clarification).

## Technical notes

- Work in `.worktrees/room-layout-revision` on `ticket/room-layout-revision`; never edit the main checkout. Read tickets 01/02 comments and current code first.
- The e2e file is large (`test/e2e/game.spec.ts`, ~4700 lines) and has many assumptions about a fixed 300%-wide room, old room-percent saved Pet positions, old `style.left` percentages, old absolute item positions, and removal/re-placement. Update helpers first (room canvas metrics, item box in room coordinates, pan-to-center an item/position, drag Pet using current layout coordinates) to minimize churn, then fix tests by behavior (interaction/depth/coverage) rather than preserving dead numeric constants.
- Remember after ticket 01: saved `position.x` is center-relative cqw (0 = Hatch Center, 1 unit = 1% of `#room` width); `y` stays Room-height percent. Old room-% x maps to `(old - 50) * 3`. Items are centered at `position.x` cqw with widths `catalog.width × --pet-size` cqw (mobile 27.5, desktop 22) except rug 40cqw / window 18cqw.
- Use existing save seeding (`startWithSave` / `startFrozenRoom`) and geometry helpers; add focused tests rather than one giant test. Keep tests deterministic (freeze wandering where exact positions matter). Avoid depending on internal implementation details/CSS class names beyond existing public data-testids; assert rendered geometry/visibility/interaction behavior.
- Run `npm run test:e2e -- -g "<pattern>"` while iterating, then full `npm run test:all` (use a unique `E2E_PORT` if needed; default is configured).

## Comments

Implemented in the worktree on `ticket/room-layout-revision`. Reworked the Playwright e2e suite onto the dynamic center-relative Room layout: shared helpers now measure the hatch-center origin, canvas extents, placed boxes, and Pet positions in cqw; old fixed-300% coordinates/removal assumptions were removed and depth/interaction/drag tests moved to the resolved catalog placements and dynamic canvas. Added focused coverage for initial portrait framing and starter no-pan, canvas extents with margin and debug-reset/partial-set shrink, full pan reach with clamping, stable center-derived placements across purchases/reload/relayout (including hatchling anchoring), permanent interactable Room Item shop/load/repair behavior, fixed viewport UI and cookie jar during panning, background coverage across the expanded canvas, and interaction snapping to resolved interaction spots; updated existing panning, non-overlap, depth, permanent-item, save v5, and regression tests. Also fixed `updatePetExpression` so a snack-happy expression persists for its configured window (revealed by the snack e2e test under load) and added a matching unit test. Full `npm run test:all` passes in the worktree (typecheck, 278 unit tests, build, 127 e2e tests).

Review follow-up: reverted the out-of-scope `updatePetExpression` snack-happy expiry change and its unit test (existing expression semantics restored). E2E helpers now prefer public test ids (`placed-*`, `egg`, `hatchling`, `pet`, `room-canvas`) and rendered bounding-box geometry over CSS internals/transforms; added the non-overlap viewport matrix (including short portrait/landscape aspects and resize), browser v4→v5 save migration and restored out-of-bounds Pet clamping tests, and desktop background wider-than-one-tile coverage. The synthetic depth-overlap fixture now keeps declared layout footprints disjoint while rendered art overlaps, so it exercises depth ordering without contradicting the non-overlap contract.
