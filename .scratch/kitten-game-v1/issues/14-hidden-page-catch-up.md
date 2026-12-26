# 14: No timer catch-up when the page becomes visible again

**What to build:** While the page is hidden, the render loop stops; when it becomes visible again, the first frame feeds the entire hidden duration into the stage timers in one jump — an egg can hatch instantly after a long hidden period. Active-play-only means no catch-up: cap each frame's time step at a small maximum and reset the frame clock when the page becomes visible, so returning to the game never fast-forwards progress.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Hiding the page for longer than the egg's whole duration and returning leaves the egg un-hatched, with its timer where it was
- [ ] Timers advance normally while the page is visible
- [ ] The engine test suite still passes

## Comments
