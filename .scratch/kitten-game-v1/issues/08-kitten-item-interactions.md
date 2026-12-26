# 08: Kitten–item interactions

**What to build:** The player can drag the Grown Pet onto a placed Room Item to trigger that item's short repeatable animation (e.g. napping on the sofa, bouncing on the trampoline), after which the kitten resumes wandering. The kitten also sometimes walks to an item and plays on its own. Interactions have no stats, needs, or rewards.

**Blocked by:** 04 (Grown kitten in the room), 07 (Catalog and Room Items).

**Status:** ready-for-agent

- [ ] Dragging the kitten onto a placed item triggers that item's short animation, then wandering resumes
- [ ] The kitten autonomously uses placed items occasionally
- [ ] Interactions are repeatable with no cooldown, cost, or stat effect
- [ ] Interactions work with touch and mouse
- [ ] Engine tests verify: drag-to-item requests the right interaction, autonomous use stays within configured frequencies, and no state besides position/animation changes
