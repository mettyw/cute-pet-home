# 01: Dynamic center-relative Room layout

**What to build:** Replace the fixed 300%-wide Room canvas with a dynamic, center-anchored Room layout. The Hatch Center is the layout origin; every placed object has a defined center-relative placement in config/code; the canvas is exactly large enough for all currently placed objects (minimum one viewport); initial portrait framing shows the rug about 25% from the left border and the Wardrobe visible at the right border; placed objects never overlap; Pets use center-relative coordinates with dynamic walkable bounds and a save migration.

**Spec:** `.scratch/room-layout-revision/spec.md` — **Problem Statement**, **Solution**, **User Stories**, **Implementation Decisions** (all layout bullets, not the permanent-item bullet), **Testing Decisions** (initial framing, dynamic size, center-derived placement, non-overlap, regression), **Further Notes**.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Shared center-relative Room layout calculation exists and is used by the Room renderer, Pet drag/frame positioning, and engine interaction/bounds math.
- [x] Catalog Room Items and fixtures define center-relative placements; starter/decor fallback placements (rug/window) use the same scheme.
- [x] Room canvas width is derived from placed objects plus edge margin, minimum one viewport width; `.room` layer, item positions, background, Hatch Center, pan bounds and pan centering all use it.
- [x] Initial portrait phone view: rug center about 25% of viewport width from the left border; Wardrobe visible at the right border; Hatch Center centered; starter Room fits one viewport with no pan; all starter boxes disjoint.
- [x] All configured placed objects (rug, Wardrobe, sofa, trampoline, swing) have non-overlapping rendered footprints at phone and desktop viewports for all placed-together and representative subsets.
- [x] Pet positions are center-relative viewport-width units; interaction spots derive from catalog placements; walkable bounds derive from the current dynamic canvas; save v4 positions migrate to v5 with no lost Pets or items.
- [x] Dynamic background covers the full canvas width with no gaps; egg/Hatchling/room-level prompt bubbles stay anchored to the Hatch Center; fixed UI/panning/regression behaviors preserved.
- [x] Existing unit tests updated for the new coordinate/migration contracts; focused Playwright e2e tests added at the existing seam for initial framing, dynamic growth, center-derived placement, and non-overlap.
- [x] `npm run typecheck`, `npm test`, and `npm run build` pass in the worktree.
- [x] Main game spec sections changed by this ticket (**Room**, **Configuration**, **Graphics and animation**, **Pet behavior**, **Persistence**) and the layout scheme doc are updated in the same commit; ticket flipped to `done` with a short comment.

## Technical notes

- Work in the existing worktree `.worktrees/room-layout-revision` on branch `ticket/room-layout-revision` (never edit the main checkout). `node_modules` is symlinked. Read the spec, `docs/layout-scheme.md`, ADR-0004/0009/0012, `src/ui/room.ts`, `src/ui/pet-drag.ts`, `src/main.ts`, `src/style.css`, `src/engine/pet.ts`, `src/engine/engine.ts`, `src/engine/storage.ts`, `src/engine/types.ts`, `public/config/game.json`.
- Horizontal coordinate unit: **cqw** (1% of the `#room` viewport width). `PetState.position.x` / saved `position.x` becomes a center-relative offset in cqw (`0` = Hatch Center, positive right); `y` remains top-down percent of Room height. Hatch center vertical stays egg/hatchling top 52%.
- Catalog `position.x` becomes the signed horizontal offset from the Hatch Center in cqw; `position.y` remains Room-height percent. Suggested tuned catalog placements (verify with measured rendered boxes and adjust if needed):
  - wardrobe `x: 18.44, y: 62`; sofa `x: 86.04, y: 66`; trampoline `x: -83.63, y: 78`; swing `x: -151, y: 74`; outfits `x: 0, y: 0` (ignored).
  - fallback decorations: rug `x: -26, y: 88, widthCqw: 40`; window `x: 60, y: 12, widthCqw: 18`.
  - edge margin `2` cqw. Reference measurements: phone `#room` 374×781.6px, `--pet-size` 27.5cqw; desktop `#room` 688×657.6px, `--pet-size` 22cqw. Mobile item widths: wardrobe 59.125cqw, sofa 64.075cqw, trampoline 63.25cqw, swing 66cqw, rug 40cqw. Heights from SVG viewBox aspect (wardrobe 120×150, sofa 140×80, trampoline 120×70, swing 120×100, rug 140×80). With the suggested placements: starter canvas exactly [-50, +50] cqw (one viewport, no pan); trampoline/swing expand left, sofa expands right; all boxes pairwise 2D-disjoint at both viewports (rug/wardrobe vertical separation on mobile, horizontal separation on desktop).
- Layout calculation should accept `petSizeCqw` (read computed `--pet-size` from CSS, e.g. parse the cqw number from `getComputedStyle(document.documentElement).getPropertyValue('--pet-size')`) and placed item ids + config. Widths: catalog `width ?? 1` × `petSizeCqw`; fallback widths fixed cqw. Canvas `left = min(-50, minItemLeft - 2)`, `right = max(50, maxItemRight + 2)`, `width = right - left`, `centerPercent = (0 - left)/width*100`; item left style percent = `(item.x - left)/width*100`; pet x→percent = `(x - left)/width*100`. Room layer CSS width = `${width}%` (100cqw = 100% of `#room`).
- Walk bounds: `{ minX: left + petSizeCqw/2, maxX: right - petSizeCqw/2, minY: 70, maxY: 92 }`; engine defaults can keep exported constants for default bounds (update tests accordingly). `interactionSpot` = `{ x: item.position.x, y: item.position.y - 8 }`.
- Save version: bump `SaveState.version` / `CURRENT_SAVE_VERSION` to `5`; v4→v5 migration converts each Pet's `position.x` with `(x - 50) * 3` and leaves `y` unchanged (v1→v2→v3→v4→v5 chain stays). `START_POSITION.x` becomes `0`. Existing saves stay compatible; clamp a restored non-interacting Pet into walk bounds when layout is known.
- Rendering/layout wiring:
  - `.room` background: `url('/assets/room.svg') repeat-x left center / auto 100%` (wall/floor regions stay at the same height percentages; no gaps at any canvas width).
  - CSS: `.room > .egg, .room > .hatchling { left: var(--hatch-x, 50%); }`; `.room > .prompt-bubble { left: calc(var(--hatch-x, 50%) + 36cqw); }` (old 62% of 300cqw = +36cqw from center); set `--hatch-x` on `.room` to `centerPercent%`. Keep `.snack-bubble` unaffected (it is inside `.pet-wrap`).
  - Item left positions via layout; top remains y%. Pets' left via layout conversion both in render and the frame loop sync; drag pointer→x maps clientX to `left + (clientX - roomRect.left)/roomRect.width * width`.
  - `centerRoom()` centers the Hatch Center axis in the viewport: `panX = clamp(layerWidth * centerPercent/100 - viewportWidth/2, 0, maxPan)`. `applyPan` clamps. On `ResizeObserver` of `#room`, recompute layout with new petSize, update `.room` width, item/pet/egg positions, clamp pan, refresh depth (no full re-render loop).
  - `renderRoom` takes the layout (or computes it); item elements need an id/data attribute for re-layout updates; fallback rug/window also need layout positions.
  - Pet drag controller and frame loop receive current layout/walk bounds; `petWanderTarget`, `movePetToward`, `interactionApproachSpot` accept optional bounds.
- Update existing unit tests in `test/pet.test.ts`, `test/engine.test.ts`, `test/room-asset.test.ts` (and any config fixtures with old absolute room-percent positions) to the new center-relative coordinates/save v5. Add focused e2e coverage in the existing Playwright suite for the new layout behaviors; the full existing e2e suite will be updated in ticket 03, so do not chase unrelated old e2e failures in this ticket, but run your new focused e2e tests.
- Do not implement the permanent-room-item change here (ticket 02).
- Use TDD (call the `tdd` skill) against the existing e2e/unit seams; remember the spec's chosen feature seam is the existing Playwright e2e suite (do not add a new unit-test seam for layout behavior).
- The spec delta rule applies: update the main game spec sections named in the spec's **Spec delta and docs** decision that this ticket changes, the layout scheme doc, and flip this ticket to `done` with a short `## Comments` note in the same commit.

## Comments

Implemented in the worktree on `ticket/room-layout-revision`. `calculateRoomLayout` now takes the current Room height in cqw, computes 2D footprints from rendered width and SVG aspect ratio, and deterministically resolves intersecting footprints outward with a `0.5` cqw gap before deriving canvas bounds; it exposes footprints/heights and resolved interaction spots consumed by the renderer, drag/autonomous interaction calls, and bounds. The starter Wardrobe placement is `18.4375` so the 390×844 starter canvas is exactly `[-50, 50]` cqw with no pan. Save v5 migration and restore clamping stay in place, and e2e coverage includes the non-overlap viewport matrix, browser v4→v5 migration, restored out-of-bounds clamping, and seamless desktop background coverage. Main game spec sections (**Room**, **Configuration**, **Graphics and animation**, **Pet behavior**, **Persistence**, **Testing Decisions**) and `docs/layout-scheme.md` were updated in the same implementation commit; the review follow-up also corrected scale/non-overlap wording, background tiling contract, and terminology.
