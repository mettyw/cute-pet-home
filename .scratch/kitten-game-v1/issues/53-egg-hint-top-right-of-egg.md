# 53: Anchor the egg hint label at the egg's top-right, close to the egg

**What to build:** The egg's "Tap the egg!" hint label (`.egg-hint` / `data-testid="egg-hint"`) currently uses room-wide coordinates (`left: 62%`, `top: 26%` of the 3× pan layer) while the egg sits at `50% / 52%` of the room. The bubble therefore floats far up and to the right of the egg, with the gap changing with viewport size, and its tail points left from empty space. Move the label so it is anchored to the egg and sits at the egg's **top-right**, close to the egg, matching how a Pet's desire bubble sits at its top-right.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Anchor the hint to the egg itself rather than the room canvas: wrap the egg and its hint in a shared positioned wrapper (like `.pet-wrap` holds a Pet and its desire bubble) or otherwise position the hint relative to the egg's rendered box, so it stays attached to the egg at every viewport size and moves with the egg when the room pans.
- [x] Place the hint at the egg's top-right, close to the egg: bubble sits above the egg's upper-right side with its lower-left/tail pointing toward the egg's top-right edge (similar to `.snack-bubble` at the Pet's top-right; e.g. hinted around `left ≈ 78%` of the egg wrapper and bottom near the egg's top edge). No large empty gap between bubble and egg.
- [x] Keep the bubble visually consistent with the existing prompt/desire bubbles (white fill, pink border, soft shadow; update the `::after` tail so it points down-left toward the egg instead of pointing left from empty space).
- [x] Use the same anchoring for both the Starter Egg and a bought capybara egg; hide/show behavior stays unchanged (shown until the tap target is reached, hidden after).
- [x] Keep the hint and its tail fully inside the visible viewport on initial load at phone (390×844) and desktop (1280×720) in both German and English (the German text is longer), and do not cover the egg artwork or block tapping the egg.
- [x] Preserve egg behavior and contracts: `data-testid="egg"`, `data-cracks`, clicking the egg still registers taps, and the egg shake/animation still plays.
- [x] Add an e2e test that measures `egg` and `egg-hint` bounding boxes at phone and desktop widths and asserts the hint is anchored at the egg's top-right (upper-right of the egg, close to its top-right edge, fully in the viewport) rather than positioned far away in room coordinates.
- [x] Build and existing test suite pass with no regressions.

**Spec delta:** None — `.scratch/kitten-game-v1/spec.md` does not define the egg hint's placement; this is a UI layout fix. Optionally note the egg hint's top-right anchor in `docs/ui-style-guide.md` beside the bubble guidance.

## Comments

- Found while checking the egg's hint bubble: `.prompt-bubble` defaults to `left: 62%; top: 30%` and `.egg-hint` overrides to `left: 62%; top: 26%`, all relative to `.room` (300% wide), whereas the egg is at `left: 50%; top: 52%`. Anchoring the hint in an egg wrapper fixes the drift and makes the bubble read as belonging to the egg.
- Note: `.prompt-bubble` is excluded from room panning and the egg tap handler checks `target.dataset.testid === 'egg'`; if the hint overlaps the egg's clickable area, keep the hint non-blocking (`pointer-events: none` or place it outside the egg silhouette) so tapping still reaches the egg.

## Comments

- 2026-12-29: Implemented. The egg and its hint now share a positioned `.egg-wrap` (anchored at the Hatch Center, width `37.5cqw` / `30cqw` desktop) included in the growth-layer selector; the egg moved to `position: relative; width: 100%` with its tease/shake/tap transforms centred on itself, preserving the egg test id, crack hooks, tap handler, and shake animation. The hint is a child of the wrapper, placed above the egg's upper-right (`left: 72%`, `bottom: calc(100% + 0.72rem)`) with a down-pointing rotated-square tail (`::after` border-right + border-bottom) reaching the egg's top-right edge; the bubble keeps the shared prompt-bubble white/pink/shadow styling and is fully inside the viewport at 390×844 and 1280×720 in German and English. Added an e2e test asserting the hint stays within the viewport, above the egg and to the right of its centre, at both viewports and languages, and that the hint keeps the same offset to the egg when the Room pans. Updated `docs/ui-style-guide.md`. Verified `npm run test:all`.
