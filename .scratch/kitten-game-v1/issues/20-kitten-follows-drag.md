# 20: Kitten follows the drag and plays where it is dropped

**What to build:** Picking up the grown kitten and dragging it should feel like carrying the kitten: the sprite follows the pointer (or finger) around the room while the drag is held, and where the player lets go is where the kitten now is. If it is let go on a room item it can play with, the play animation happens right there on the item — dropped on the trampoline, the kitten bounces on the trampoline, not back where it was picked up. When the play ends, the kitten continues wandering from the item in a new random direction instead of snapping back to its old spot. Today the kitten stays behind during the drag (only the browser's drag ghost moves), and the play animation is drawn at the kitten's original location.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] While the drag is held, the kitten sprite visibly follows the pointer around the room
- [ ] Dragging works with touch as well as mouse (today touch devices cannot drag the kitten onto an item at all)
- [ ] Wherever the kitten is dropped becomes its location, clamped to the room's walkable area
- [ ] Dropping the kitten on an item with a play interaction starts that play at the item's spot (e.g. the bounce happens on the trampoline)
- [ ] Dropping the kitten on an item still counts toward Room Prompts that require playing with it
- [ ] When the play ends, the kitten continues wandering from the interaction target in a new random direction, not back at its pre-drag position
- [ ] Engine tests cover the position rules: starting an interaction moves the pet to the item, and ending it resumes wandering from there

## Comments

- Observed during the review: the room redraw places the kitten at the item for a single frame, but the animation loop re-pins the kitten to its stored position every frame, and the stored position is never moved to the item — so the play animation appears at the pre-drag spot and wandering later resumes from there.
- Overlaps with #17 (autonomous item use), which also requires interactions to show at the item's spot; whichever lands second should re-check both behaviors together.
