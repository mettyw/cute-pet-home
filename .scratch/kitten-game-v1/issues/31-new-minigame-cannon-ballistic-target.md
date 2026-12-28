# 31: New minigame — cannon ballistic target game

**What to build:** Add a new minigame in the style of "angry bird basketball": the player aims a cannon and fires a ball along a ballistic physics curve to hit a target. Hitting the target completes the round and awards one coin (consistent with the other minigames). The game has no timer and no penalty for misses, staying relaxed and child-friendly.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] New minigame round type added to the engine (e.g. `cannon` kind) with aim angle/power, ballistic trajectory simulation, target hit detection, and round completion
- [x] Cannon minigame UI: aim control (angle/power), fire button, ballistic curve preview, target, ball projectile
- [x] Ballistic physics curve: projectile follows a parabolic arc under gravity
- [x] Hitting the target completes the round and awards exactly one coin; missing allows retry with no penalty
- [x] No timer, no mismatch/miss penalty; replays stay fresh (target position varied per round)
- [x] "🎮 Play" button always launches a random game from the available selection (memory and cannon), not a player choice; the selection expands as more minigames are added
- [x] Engine tests cover trajectory, hit detection, and coin award
- [x] Build and existing test suite pass with no regressions

## Comments

Implemented: `cannon` round kind in the engine (`startCannonRound`, `setCannonAim`, `fireCannon`, `cannonTrajectory`, `isCannonRoundComplete`, `completeCannonRound`) with all numbers in `config.cannon`; `startRandomMinigame` picks memory or cannon for the Play button. UI in `src/ui/cannon.ts` with angle/power sliders, dashed trajectory preview, target, shot path and ball. Engine tests cover trajectory, hit detection, miss/retry and coin award; e2e test completes the cannon round for one coin.
