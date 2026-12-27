# 38: Walking animation for the grown kitten

**What to build:** Add a walking animation to the grown kitten so that moving across the room looks alive instead of sliding. While the kitten is walking (wandering or walking to an item), it should bob and waddle with alternating paws and a faster tail wag, and face the direction it is moving. When it stops, it returns to the idle pose.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Kitten shows a walk cycle while moving (body bob/waddle, alternating paws, faster tail wag)
- [x] Kitten faces the direction it is moving (flips horizontally when walking left)
- [x] Walk animation stops when the kitten is idle, interacting, or being dragged
- [x] Idle animations (tail sway, ear twitch, eye blink) and expressions keep working
- [x] Build and existing test suite pass with no regressions

## Comments

Implemented: the frame loop tracks movement and facing direction and sets `data-walking` / `data-facing` on the kitten wrapper. CSS adds a walk bob/waddle, alternating paw lifts (`.paw-l` / `.paw-r` groups added to the kitten SVG) and a faster tail wag while walking; the sprite mirrors with `scaleX(-1)` when walking left. Walking stops when idle, interacting or dragged. e2e test asserts the walk state and facing attribute.
