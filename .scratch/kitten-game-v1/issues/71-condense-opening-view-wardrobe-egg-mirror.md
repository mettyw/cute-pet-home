# 71: Condense the opening view so the wardrobe, egg placeholder, and mirror are all partially visible

**What to build:** Change the opening view framing (`frameOpeningView` in `src/main.ts`) so that the **wardrobe**, the **egg/Hatchling placeholder** at the Hatch Center, and the **makeup mirror** are all partially visible within the viewport at the same time, without overlapping each other. Currently the opening view frames only the egg/Hatchling anchor and the Wardrobe (computing `focusX` as the midpoint between the anchor's left edge and the wardrobe's right edge). The Makeup Mirror sits at `x = -75` cqw (left of the Hatch Center) and is not included in the framing, so when it is placed it is far off-screen to the left. Extend the framing to also include the makeup mirror's resolved footprint (when placed) so the viewport is positioned to show all three — egg, wardrobe, and mirror — partially visible at once, keeping their existing resolved positions (no overlap changes, no config changes, no save changes). The framing should work at phone and desktop sizes, and the existing "egg and Wardrobe side by side without overlap" test behavior must be preserved when the mirror is not placed. Add focused Playwright e2e tests asserting that with the mirror placed, all three (egg, wardrobe, mirror) are at least partially within the viewport at the opening view, at phone and desktop sizes, and that none of them overlap.

**Spec:** `.scratch/kitten-game-v1/spec.md` — **Room** section (opening view framing now includes the makeup mirror when placed) and **Testing Decisions** (add opening-view-with-mirror coverage). Spec delta: update `.scratch/kitten-game-v1/spec.md` and `docs/layout-scheme.md` opening-view wording.

**Blocked by:** None (can start immediately; the opening view framing predates the current tickets).

**Status:** ready-for-agent

## Comments
