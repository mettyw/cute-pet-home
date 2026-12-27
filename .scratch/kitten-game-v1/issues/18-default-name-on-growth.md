# 18: Default kitten name appears the moment it grows up

**What to build:** The cute default name is only assigned when the game starts up, so a kitten that grows up mid-session stays nameless until reload. Assign a default name the moment the pet becomes grown, so the name is shown immediately; the player can still replace it with a nickname, and empty input still keeps the current name.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] A kitten that grows up during play immediately shows a default name
- [x] The name still round-trips through the save
- [x] Setting a nickname still works; empty input keeps the current name

## Comments

- Implemented in `3e8e672` (subagent fix, reviewed directly): the frame loop assigns `pickDefaultName(config)` the moment the stage flips to grown and no name is set — before the stage-change `save(); render()`, so the name appears and persists in the same frame. New e2e test plays through to grown without reload, asserts the name label is visible and non-empty, then reloads to confirm persistence. Merged as `a885ad4`.
