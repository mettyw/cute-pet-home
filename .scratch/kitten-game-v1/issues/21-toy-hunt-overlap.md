# 21: Toy hunt toys never overlap

**What to build:** In the toy hunt, hidden toys are placed at random spots with no minimum distance, so two toys can land on top of each other. When that happens the covered toy cannot be tapped, and if it is the only copy of its kind, the round cannot be finished at all. Place the toys so no two overlap (minimum spacing between them, and away from the scene edges), keeping positions varied between rounds.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] No two toys in a round ever overlap, in any round
- [ ] Positions still vary between rounds
- [ ] Every round is completable by tapping each visible toy
- [ ] Engine tests cover the spacing rule

## Comments

- Found while writing the end-to-end toy-hunt test: a click on a covered toy's center never reaches it, and a singleton kind fully covered by another toy makes the round uncompletable.
