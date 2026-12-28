# 42: Highlight interactable objects when the pet is dragged over them

**What to build:** When the player drags the grown kitten over an interactable room object (a placed furniture item with an interaction, e.g. sofa or trampoline), the object shall wiggle a bit and get a shadow all around to indicate to the user that this object is interactable and can be played with. The highlight appears while the kitten is hovered over the object during the drag and disappears when the kitten leaves or is dropped. Also document this drag-over highlight behavior in the design spec (spec.md) under the pet behavior / room interaction section.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] While the kitten is dragged over an interactable placed object, the object wiggles slightly and shows a shadow all around
- [ ] The highlight only applies to objects that have an interaction (sofa, trampoline), not to non-interactable decoration
- [ ] The highlight appears on hover during the drag and disappears when the kitten leaves the object or is dropped
- [ ] Dropping the kitten on a highlighted object still starts the item's play interaction as before
- [ ] Design spec (`.scratch/kitten-game-v1/spec.md`) updated to document the drag-over highlight behavior under pet behavior / room interaction
- [ ] Build and existing test suite pass with no regressions

## Comments
