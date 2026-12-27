# 20: Kitten follows the drag and plays where it is dropped

**What to build:** Picking up the grown kitten and dragging it should feel like carrying the kitten: the sprite follows the pointer (or finger) around the room while the drag is held, and where the player lets go is where the kitten now is. If it is let go on a room item it can play with, the play animation happens right there on the item — dropped on the trampoline, the kitten bounces on the trampoline, not back where it was picked up. When the play ends, the kitten continues wandering from the item in a new random direction instead of snapping back to its old spot. Today the kitten stays behind during the drag (only the browser's drag ghost moves), and the play animation is drawn at the kitten's original location.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] While the drag is held, the kitten sprite visibly follows the pointer around the room
- [x] Dragging works with touch as well as mouse (today touch devices cannot drag the kitten onto an item at all)
- [x] Wherever the kitten is dropped becomes its location, clamped to the room's walkable area
- [x] Dropping the kitten on an item with a play interaction starts that play at the item's spot (e.g. the bounce happens on the trampoline)
- [x] Dropping the kitten on an item still counts toward Room Prompts that require playing with it
- [x] When the play ends, the kitten continues wandering from the interaction target in a new random direction, not back at its pre-drag position
- [x] Engine tests cover the position rules: starting an interaction moves the pet to the item, and ending it resumes wandering from there

## Comments

- Implemented in `825df2e` + review fixes `f771c82` (worktree branch `ticket/20-kitten-drag`), integrated as `2b0d958`. Pointer-event drag (mouse + touch, `touch-action: none`) moves the sprite live; drop clamps via `setPetPosition`; `startPetInteraction` now moves `state.petPosition` to the item's spot (room.ts's one-frame override removed); interaction end picks a fresh wander target from there. Engine tests assert the position rules; e2e test covers touch drag, drop position, and drop-on-trampoline. 100 engine + 15 e2e green, tsc clean.
- Overlap with ticket 17 (autonomous item use) noted: whichever lands second should re-check both behaviors together.
