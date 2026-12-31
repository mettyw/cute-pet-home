# 78: Fix touch room panning direction on mobile devices

**What to build:** On touch devices, dragging the Room background with a finger currently pans the Room in the opposite direction from the swipe. The `.room` layer moves opposite to the finger: swiping/dragging left moves the Room content right (and at the left pan bound can appear stuck), while swiping right moves the content left. Natural touch scrolling should move the Room content with the finger:

- Swipe/drag **left** → Room content moves left with the finger, advancing the view toward the right side of the Room (horizontal pan increases; `translateX` becomes more negative), revealing Room content on the right.
- Swipe/drag **right** → Room content moves right with the finger, moving the view back toward the left side of the Room (horizontal pan decreases; `translateX` becomes less negative), revealing Room content on the left.

Fix the touch background-drag sign in the pan controller (`movePan` in `src/main.ts`) so touch pointers pan in the natural finger-follow direction, clamped to the existing pan bounds. This is scoped to touch input (`pointerType === 'touch'`); mouse background-drag panning stays as it is today (dragging right translates the `.room` layer left, as covered by the existing mouse panning tests). The full drag distance must still pan 1:1 on a phone, with no jump or lag, including after the edge-zone rebase when leaving an edge hold. Interactive-element exclusions, pointer capture/release paths, `touch-action: none`, pan preservation across Room re-renders/resizes, edge tap-hold autoscroll directions (holding the right edge still scrolls right / holding the left edge still scrolls left), Pet drag edge autoscroll directions, hover slowdown, depth ordering, fixed UI, and all other Room behaviour stay unchanged. No config, save, layout, or engine changes.

**Spec:** `docs/specs/room-layout.md` — **Panning**; `docs/architecture.md` — **Room panning and edge autoscroll (ADR-0009, 0014, 0017)**; `docs/adr/0009-touch-drag-room-panning.md` (amend with the touch direction rule); `.scratch/kitten-game-v1/spec.md` — **Implementation Decisions — Room**, **Testing Decisions**. Spec delta: update these sections in the same commit as the fix.

**Blocked by:** None (the pan controller and e2e touch panning coverage already exist).

**Status:** done

- [x] Touch dragging/swiping the Room background moves the content with the finger: swipe left pans the view right (layer moves left), swipe right pans the view left (layer moves right)
- [x] Touch panning still moves the full drag distance 1:1 on a phone viewport and clamps cleanly at both pan bounds
- [x] Mouse background-drag panning direction stays unchanged
- [x] Edge tap-hold autoscroll and Pet drag edge autoscroll continue to scroll toward the held edge in their existing directions
- [x] Existing panning behaviour (interactive exclusions, pointer capture/release, `touch-action: none`, pan across re-renders/resizes, no wheel/scrollbar) is unaffected
- [x] Playwright e2e coverage asserts both touch swipe directions with real touch events on a phone viewport (including full drag distance and pan bounds) and existing mouse panning assertions still pass
- [x] Specs and ADR updated in the same commit
- [x] `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass

## Comments

Implemented: flipped the sign of `dx` for `pointerType === 'touch'` in `movePan` (`src/main.ts`) so touch pointers pan with the finger while mouse/pen keep the existing direction. Updated e2e touch pan tests to assert the new natural direction; mouse pan tests unchanged. Updated `docs/adr/0009-touch-drag-room-panning.md`, `docs/specs/room-layout.md`, `docs/architecture.md`, and `.scratch/kitten-game-v1/spec.md` with the touch direction rule.
