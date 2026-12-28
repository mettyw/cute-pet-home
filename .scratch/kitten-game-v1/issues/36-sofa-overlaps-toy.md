# 36: Sofa overlaps the starter toy in the room

**What to build:** The sofa's configured position (74, 66) sits on top of the starter toy (72, 70), so when the sofa is placed it covers the toy (the sofa renders after the toy and hides it). Move the sofa's configured position (or the toy's) so the two do not overlap, and check the other room items for similar collisions.

**Blocked by:** None (can start immediately).

**Status:** wontfix

- [ ] The placed sofa does not overlap the starter toy (or any other room item) at phone and desktop sizes
- [ ] The sofa still sits on the floor area and its nap interaction still works
- [ ] Build and existing test suite pass with no regressions

## Comments

- Found while enlarging the sofa (width 30% → 40%): the overlap already existed at 30% (sofa box x 59–89, y 57–75 vs toy x 65–79, y 62.7–77.3) and the larger sofa makes it worse (x 54–94, y 54.1–77.9). The sofa also touches the trampoline's box at x 54–55.
- Rejected: the starter toy was removed from the room (starter furniture is now rug + window), so the sofa no longer overlaps it. The sofa still touches the trampoline box by ~1% at the edge, which is negligible.
