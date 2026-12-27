# 24: Reward animation when finishing a minigame

**What to build:** Add a short, cheerful reward animation that plays when the player completes a minigame round (memory or toy hunt), so earning the coin feels satisfying and visible. The animation should appear in the room after the round ends and before returning to normal room view, and should not interfere with the coin award or save.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Reward animation (e.g. coin pop / sparkle / confetti) shown when a minigame round completes
- [x] Animation plays for both memory and toy hunt completions
- [x] Animation is short and self-dismissing; room view returns to normal afterward
- [x] Coin award (+1) and save behavior unchanged by the animation
- [x] Engine tests unchanged; UI/e2e coverage for the animation trigger if a browser-test seam exists
- [x] Build and existing test suite pass with no regressions

## Comments

- Note: ticket 30 removes the toy-hunt minigame, so the reward animation only needs to cover the memory game (and any future minigame such as ticket 31's cannon).

- Update: ticket 31 added the cannon minigame, so the reward animation should cover both memory and cannon completions.

Implemented: `showMinigameReward()` in `main.ts` spawns a self-dismissing reward overlay (1.6 s) with a popping coin, eight sparkles bursting outward and six confetti pieces falling. It triggers on both memory and cannon round completion, after the coin is awarded and saved. e2e tests assert the reward appears and disappears for both minigames.
