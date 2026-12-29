# 54: Move Pet name labels from the top HUD to the Wardrobe, and rename there

**What to build:** The Grown Pet name labels currently sit in the top HUD row between the coins and the language selector; tapping one opens the rename prompt. Remove the name labels from the top HUD and move them to the Wardrobe fixture in the Room. Each Grown Pet's name label is shown at/on the Wardrobe and tapping it still lets the player rename that Pet. The HUD keeps the coins on the left and the language selector on the right.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Remove the `.pet-names` name chips from `#hud` (`src/ui/hud.ts` and related CSS); the HUD row shows only coins (left) and the language selector (right). `renderHud` no longer needs the rename callback.
- [ ] Render one name label per Grown Pet at the Wardrobe in the Room (named `pet-name` with `data-pet="<id>"`, plus the existing `name-pet` fallback for an unnamed Pet), anchored to the Wardrobe fixture: place the labels in a container tied to the Wardrobe's position/size inside the `.room` pan layer so they stay adjacent to the Wardrobe at phone and desktop sizes and pan with it. Labels go above/on the Wardrobe, clear of its center drop target so dragging a Pet onto the Wardrobe still opens the Closet.
- [ ] Multiple Grown Pets show all their labels at the Wardrobe without overlapping each other or covering the Wardrobe's drop area; long names keep the current truncation/ellipsis behavior and touch-friendly button styling.
- [ ] Tapping a name label opens the existing rename prompt for that Pet (`renamePet` → `setPetName` → save → re-render), updates only that Pet's label, persists across reload, and updates the name shown in that Pet's Closet title.
- [ ] Name labels move with the Wardrobe when the room pans, and tapping/dragging a name label does not start a room pan (include the label container in the pan exclusions in `src/main.ts`). The Wardrobe's existing `placed-wardrobe` test id and drag-drop/open-closet behavior remain intact.
- [ ] Update e2e coverage: `pet-name`/`name-pet` are absent from `#hud` and present near the Wardrobe (assert bounding-box proximity to `placed-wardrobe` at phone and desktop); tapping a name label renames and persists; multi-pet labels stay separate at the Wardrobe; existing Closet-opening drag still works. Update the HUD layout test (which currently expects the name in `#hud`) to assert only coins + language selector in the HUD.
- [ ] Build and existing test suite pass with no regressions.

**Spec delta:** `.scratch/kitten-game-v1/spec.md` — **Naming** (name labels live at the Wardrobe; tapping a label renames that Pet) and **Room** (Wardrobe hosts the Grown Pets' name labels; HUD no longer shows names). Also update `.scratch/capybara-pet/spec.md` **Implementation Decisions — Room** where it says every Grown Pet renders its own name, so names are anchored to the Wardrobe.

## Comments

- Current code: `src/ui/hud.ts` builds `.pet-names` from `grownPets(state)` and wires `onRenamePet`; `.pet-name` is a button (`data-testid="pet-name"`, `data-pet`) and the HUD grid centers `.pet-names` (`src/style.css` lines ~60–79, `#hud` grid). Existing e2e tests that assume names are in `#hud` need to move to the Wardrobe anchor (`test/e2e/game.spec.ts`: HUD layout test, "the pet's name can be changed by tapping it", multi-pet name test, debug grow-up default-name check).
- The Wardrobe is rendered as an `img.furniture` at its configured position/width (`placed-wardrobe`), so prefer wrapping it in a positioned container in `src/ui/room.ts` (keeping the `img` with `placed-wardrobe` for drops) and placing the label row above the image rather than overlaying the drop center.
