# 03: Stop Pets passing vertically through item bottom borders

**What to build:** A wandering Grown Pet must not vertically cross the bottom border of a placed interactable object (its rendered ground-contact line) while its ground-contact point lies horizontally over that object's rendered footprint. When its destination is on the other side, the Pet walks around a reachable left or right edge of the object within the walkable floor bounds; if neither edge is reachable, it stops at the border on its current side. Non-interactable decorations (rug, window) do not block walking, and dragging or snapping into an interaction spot remains unrestricted.

**Spec:** `docs/specs/room-layout.md` — **Item bottom-border barriers**, **Walkable floor bounds**; `docs/specs/pet-lifecycle.md` — **Wander**, **Floor-depth ordering**; `docs/layout-scheme.md` — **Item bottom-border barrier**, **Drag and interaction exceptions**; `docs/architecture.md` — **Floor-depth ordering**; `.scratch/kitten-game-v1/spec.md` — **Implementation Decisions — Pet behavior**.

**Blocked by:** None.

**Status:** done

- [x] A wandering Pet cannot vertically cross an interactable object's bottom border while its ground-contact point is over the object's rendered horizontal span
- [x] An interactable object includes the Wardrobe fixture and every catalog object with an interaction, with no hardcoded ids
- [x] The Pet routes around a reachable left or right edge of the object instead of walking through it
- [x] When no side route is reachable, the Pet stops on its current side of the border, holds its clearance, and re-targets instead of stalling
- [x] Non-interactable decorations (rug, window) do not block Pet movement
- [x] Dragging and interaction snapping stay unrestricted; wandering resumes barrier-aware afterwards
- [x] Unit tests cover blocking, side-route detours, and non-interactable exclusions; Playwright e2e covers the rendered border and paint order
- [x] Specs and living docs updated in the same commit
- [x] Typecheck, unit tests, build, and e2e tests pass

## Comments

Implemented the bottom-border barrier from the shared layout geometry. `calculateRoomLayout` (`src/engine/room-layout.ts`) now exposes each interactable item's ground-contact bottom border (`itemBottomBorders`) and the Grown Pet's ground-contact offset (`petGroundOffsetPercent`). `movePetToward` (`src/engine/pet.ts`) accepts the layout and uses a small visibility graph around barrier corners to step toward a reachable side route, with a final per-step crossing guard that clamps on the Pet's current side when no route exists. `src/main.ts` passes the active layout for both autonomous approach and wandering.

Tests: `test/pet.test.ts` adds unit coverage for blocking when no side route is reachable, walking around a reachable side without crossing any bottom-border segment, and not blocking non-interactable items. `test/e2e/game.spec.ts` adds a wide-interactable browser test proving a Pet approaching from the front stops at the rendered bottom border and stays painted in front. Existing depth, autonomous play, and post-interaction wandering e2e tests still pass.

Specs updated in the same commit: `docs/specs/room-layout.md` (**Item bottom-border barriers**, **Walkable floor bounds**), `docs/specs/pet-lifecycle.md` (**Wander**, **Floor-depth ordering**), `docs/layout-scheme.md` (**Item bottom-border barrier**, **Drag and interaction exceptions**), `docs/architecture.md` (**Floor-depth ordering**), and `.scratch/kitten-game-v1/spec.md` (**Implementation Decisions — Pet behavior**).


Follow-up (review fixes): `movePetToward` now returns whether the Pet moved, and the wander loop re-picks a wander target (or abandons an unreachable autonomous approach) when a blocked step makes no progress, so Pets never freeze at an unreachable border. `clampAgainstBorders` also holds the border clearance on same-side steps, preventing sawtooth creep toward the border and depth-rounding flicker. Added unit assertions for the held clearance and updated the existing paint-order walk e2e to use a faster speed for a comfortable timeout margin. Updated the stale **No game-state changes** bullet in `.scratch/pet-depth-layering/spec.md` and the living specs' no-progress re-target wording.
