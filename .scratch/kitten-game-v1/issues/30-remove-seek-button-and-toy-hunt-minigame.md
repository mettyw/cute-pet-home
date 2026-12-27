# 30: Remove the seek button and the toy-hunt minigame; play button starts the memory game

**What to build:** Remove the "🔍 Seek" button (toy hunt) from the room and remove the toy-hunt minigame entirely. The "🎮 Play" button becomes the single minigame entry point and starts the memory game. Since the memory game is the only remaining minigame, the "random game" behavior collapses to launching the memory game directly.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Remove the "🔍 Seek" button (hunt-button / data-testid="open-toy-hunt") from the room UI
- [ ] Remove the toy-hunt minigame: toy-hunt UI, startToyHuntRound, findToy, isToyHuntRoundComplete, completeToyHuntRound, and related types
- [ ] Remove toy-hunt config (toyHunt section) from config/game.json and the Config type if no longer referenced
- [ ] The "🎮 Play" button (data-testid="open-minigame") starts the memory game directly
- [ ] Remove toy-hunt assets (assets/toys/*) if no longer referenced anywhere
- [ ] Engine tests updated: remove toy-hunt tests; memory tests still pass
- [ ] Build and existing test suite pass with no regressions

## Comments
