# 30: Remove the seek button and the toy-hunt minigame; play button starts the memory game

**What to build:** Remove the "🔍 Seek" button (toy hunt) from the room and remove the toy-hunt minigame entirely. The "🎮 Play" button becomes the single minigame entry point and starts the memory game. Since the memory game is the only remaining minigame, the "random game" behavior collapses to launching the memory game directly.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Remove the "🔍 Seek" button (hunt-button / data-testid="open-toy-hunt") from the room UI
- [x] Remove the toy-hunt minigame: toy-hunt UI, startToyHuntRound, findToy, isToyHuntRoundComplete, completeToyHuntRound, and related types
- [x] Remove toy-hunt config (toyHunt section) from config/game.json and the Config type if no longer referenced
- [x] The "🎮 Play" button (data-testid="open-minigame") starts the memory game directly
- [x] Remove toy-hunt assets (assets/toys/*) if no longer referenced anywhere
- [x] Engine tests updated: remove toy-hunt tests; memory tests still pass
- [x] Build and existing test suite pass with no regressions

## Comments

Implemented: Seek button, toy-hunt UI/engine/types/config/i18n/CSS and tests removed. `assets/toys/*` kept because the memory game still uses them. Note: ticket 31 was implemented first, so the Play button launches a random game from the available selection (memory and cannon) rather than memory directly; the random selection collapses to memory only when cannon is unavailable.
