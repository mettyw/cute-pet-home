# 31: New minigame — cannon ballistic target game

**What to build:** Add a new minigame in the style of "angry bird basketball": the player aims a cannon and fires a ball along a ballistic physics curve to hit a target. Hitting the target completes the round and awards one coin (consistent with the other minigames). The game has no timer and no penalty for misses, staying relaxed and child-friendly.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] New minigame round type added to the engine (e.g. `cannon` kind) with aim angle/power, ballistic trajectory simulation, target hit detection, and round completion
- [ ] Cannon minigame UI: aim control (angle/power), fire button, ballistic curve preview, target, ball projectile
- [ ] Ballistic physics curve: projectile follows a parabolic arc under gravity
- [ ] Hitting the target completes the round and awards exactly one coin; missing allows retry with no penalty
- [ ] No timer, no mismatch/miss penalty; replays stay fresh (target position varied per round)
- [ ] "🎮 Play" button always launches a random game from the available selection (memory and cannon), not a player choice; the selection expands as more minigames are added
- [ ] Engine tests cover trajectory, hit detection, and coin award
- [ ] Build and existing test suite pass with no regressions

## Comments
