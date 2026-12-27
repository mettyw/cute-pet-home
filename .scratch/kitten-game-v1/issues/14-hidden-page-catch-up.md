# 14: No timer catch-up when the page becomes visible again

**What to build:** While the page is hidden, the render loop stops; when it becomes visible again, the first frame feeds the entire hidden duration into the stage timers in one jump — an egg can hatch instantly after a long hidden period. Active-play-only means no catch-up: cap each frame's time step at a small maximum and reset the frame clock when the page becomes visible, so returning to the game never fast-forwards progress.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Hiding the page for longer than the egg's whole duration and returning leaves the egg un-hatched, with its timer where it was
- [x] Timers advance normally while the page is visible
- [x] The engine test suite still passes

## Comments

- Implemented in `3ba4ac5` (subagent fix, reviewed directly): frame delta clamped to [0, 0.25]s in the main.ts wiring layer (engine `tick()` semantics unchanged — engine tests still pass large deltas by design); frame clock reset on `visibilitychange` when the page becomes visible.
- New e2e test simulates a hidden tab via a controllable rAF timestamp offset: a 60s gap leaves the egg un-hatched, then timers resume normally. Red verified by the coordinator (reverting the fix makes the test fail); 84 engine + 10 e2e tests green, `tsc --noEmit` clean. Merged as `6b725c4`.
