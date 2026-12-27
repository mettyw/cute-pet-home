# 24: Reward animation when finishing a minigame

**What to build:** Add a short, cheerful reward animation that plays when the player completes a minigame round (memory or toy hunt), so earning the coin feels satisfying and visible. The animation should appear in the room after the round ends and before returning to normal room view, and should not interfere with the coin award or save.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Reward animation (e.g. coin pop / sparkle / confetti) shown when a minigame round completes
- [ ] Animation plays for both memory and toy hunt completions
- [ ] Animation is short and self-dismissing; room view returns to normal afterward
- [ ] Coin award (+1) and save behavior unchanged by the animation
- [ ] Engine tests unchanged; UI/e2e coverage for the animation trigger if a browser-test seam exists
- [ ] Build and existing test suite pass with no regressions

## Comments

- Note: ticket 30 removes the toy-hunt minigame, so the reward animation only needs to cover the memory game (and any future minigame such as ticket 31's cannon).

- Update: ticket 31 added the cannon minigame, so the reward animation should cover both memory and cannon completions.
