# 66: Room edge tap-and-hold autoscroll

**What to build:** Tapping and holding the last 8% of the left or right room edge autoscrolls the room in that direction continuously while the pointer stays in the edge zone, stopping when the pointer leaves, releases, cancels, or the page loses focus. Works with mouse and touch, and interactive elements in the edge zone keep their own behaviour. The shared edge zone for Pet drag autoscroll becomes the same last 8% of the room viewport width.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Holding the pointer in the last 8% of the left room edge autoscrolls the room left
- [x] Holding the pointer in the last 8% of the right room edge autoscrolls the room right
- [x] The edge zone is the last 8% of the room viewport width on each side (and at/beyond the edge), shared with Pet drag edge autoscroll
- [x] Autoscroll speed ramps from 0 at the zone's inner boundary to 600px/s at and beyond the edge, with the 0.25s frame clamp
- [x] Mouse and touch press-and-hold both work; leaving the edge zone stops autoscroll and continues as direct drag panning, and re-entering resumes it
- [x] Release, pointercancel, window blur, and hidden page stop the autoscroll
- [x] Interactive elements in the edge zone (buttons, pets, room items, bottle, snack box, egg, hatchling, prompt cards, bubbles) do not start room edge autoscroll; background drags starting outside the edge zones stay a 1:1 pan
- [x] Unit tests for the shared edge zone/speed ramp and e2e coverage for mouse/touch room edge autoscroll
- [x] Typecheck, unit tests, build, and e2e tests pass

## Comments

Implementation note: Extracted the shared edge-autoscroll tuning and RAF runner into `src/ui/edge-autoscroll.ts`: the edge zone is the last 8% of the `#room` viewport width on each side (plus everything at or beyond the edge), ramping from 0 at the inner boundary to 600px/s at and beyond the edge with the 0.25s frame clamp; `src/ui/pet-drag.ts` now uses the same runner and zone. Shared pointer-capture helpers live in `src/ui/pointer-capture.ts`. `src/main.ts`'s background pan controller tracks the active pointer id, captures trusted pointerdowns on `#room`, rejects starting a pan during an active Pet/bottle/snack drag, and on pointerdown inside the edge zone (primary button, room view only) starts the runner calling `panBy`; the same interactive-element exclusions guard it. Moving the pointer out of the edge zone stops the runner and rebases direct drag panning without a jump; re-entering resumes edge autoscroll, while drags started outside the edge zones stay a direct 1:1 pan. Blocked pointer moves still update edge state so a held pointer outside the zone cannot resume scrolling after a drag ends. Release, pointercancel, window blur, and hidden visibilitychange clear pan, capture, and the runner. Unit tests cover the 8% zone boundaries and speed ramp (`test/edge-autoscroll.test.ts`); e2e tests cover mouse left/right holds, the 8% boundary, leaving/re-entering and release stops, phone touch hold, pointercancel and blur stops, interactive controls inside the edge zone, and a second pointer during a Pet drag. ADR-0017 added (amending ADR-0009 and ADR-0014), layout doc updated.

Spec section changed: **User Stories** (221) and **Implementation Decisions** → **Room**.

- 2026-12-29: Merged onto current `main` (dynamic center-relative Room layout, Pet Exchange, coat/pet content). Resolved conflicts: renumbered ADR to 0017 (main owns 0015 for the dynamic Room layout) and ticket to 66 (main owns 64 for the cookie indicator); moved the user story to 221; kept main's dynamic Room/ResizeObserver/observer wording and added the shared 8% edge zone and tap-hold panning. Updated the edge-autoscroll e2e seeds to place room items that widen the dynamic canvas and avoid dropping/dragging the pet over the Wardrobe or starting inside an edge zone. Verified `npm run test:all`.
