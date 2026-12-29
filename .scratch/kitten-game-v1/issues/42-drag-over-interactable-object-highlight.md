# 42: Highlight interactable objects when the pet is dragged over them

**What to build:** When the player drags the grown kitten over an interactable room object (a placed furniture item with an interaction, e.g. sofa or trampoline), the object shall wiggle a bit and get a shadow all around to indicate to the user that this object is interactable and can be played with. The highlight appears while the kitten is hovered over the object during the drag and disappears when the kitten leaves or is dropped. Also document this drag-over highlight behavior in the design spec (spec.md) under the pet behavior / room interaction section.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] While the kitten is dragged over an interactable placed object, the object wiggles slightly and shows a shadow all around
- [x] The highlight only applies to objects that have an interaction (sofa, trampoline), not to non-interactable decoration
- [x] The highlight appears on hover during the drag and disappears when the kitten leaves the object or is dropped
- [x] Dropping the kitten on a highlighted object still starts the item's play interaction as before
- [x] Design spec (`.scratch/kitten-game-v1/spec.md`) updated to document the drag-over highlight behavior under pet behavior / room interaction
- [x] Build and existing test suite pass with no regressions

## Comments

Implemented drag-over highlight: during kitten drag, `handleKittenPointerMove` computes the hovered placed item via `placedItemAtPoint` and applies a `drag-over` class to interactable items (catalog `interaction` field set — sofa, trampoline). `clearDragOverHighlights` removes it on drop/cancel and when the kitten leaves. CSS adds a soft plum/rgba shadow plus a subtle `drag-wiggle` keyframe rotation. E2E test added covering highlight appear/disappear and drop still starting the interaction. Spec updated under pet behavior / room interaction.

Follow-up (2026-12-29): removed the pink all-around ring from the drag-over highlight. The hovered object keeps the `drag-wiggle` animation and the soft plum drop shadow (`0 6px 14px rgba(107, 58, 78, 0.18)`); the e2e test now asserts the highlighted shadow keeps the plum shadow and contains no `rgba(255, 92, 138, …)` ring. The spec wording was updated to match `docs/specs/pet-lifecycle.md`.
