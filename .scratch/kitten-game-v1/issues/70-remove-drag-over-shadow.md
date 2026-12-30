# 70: Remove the rectangular shadow around shaking items when a pet is dragged over them

**What to build:** Remove the `box-shadow` from the `.furniture.drag-over` drag-over highlight so that interactable Room Items (sofa, trampoline, swing, Wardrobe) no longer show a rectangular shadow when a Pet is dragged over them. Keep the `drag-wiggle` rotation animation (the slight shake) so the item still signals interactivity through motion alone. The highlight class (`drag-over`) is still added and removed by the existing drag-over logic in `src/ui/pet-drag.ts`; only the shadow styling is removed from `src/style.css`. Update the main game spec wording that describes the object "wiggling slightly and showing a soft shadow" to describe only the wiggle. Add/adjust Playwright e2e assertions so they no longer expect a non-`none` box-shadow on a highlighted item, while still asserting the `drag-over` class appears and clears correctly.

**Spec:** `.scratch/kitten-game-v1/spec.md` — **Implementation Decisions** (drag-over highlight: wiggle only, no shadow) and the user-story wording about the object "wiggling slightly and showing a soft shadow". Spec delta: update `.scratch/kitten-game-v1/spec.md` and any affected domain docs.

**Blocked by:** None (can start immediately; the drag-over highlight predates the current tickets).

**Status:** ready-for-agent

## Comments
