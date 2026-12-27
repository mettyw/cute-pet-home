# 19: Post-review cleanup

**What to build:** Small hygiene fixes from the code review: stop tracking the test-runner output artifact (and ignore the directory), remove dead imports, guard the wander-target assertion in the frame loop, show one clue picture per kind of toy in the toy hunt, run the prompt celebration check on every path that can complete a prompt (closet purchase, re-placing a room item), throttle save writes while the kitten wanders, and make the typecheck command pass with the browser-test work in the tree (node types for the browser-test framework).

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] No test-runner output artifact is tracked in version control; the directory is ignored
- [ ] No dead imports remain; the typecheck command passes
- [ ] The toy hunt shows one clue picture per kind of toy
- [ ] Buying an outfit in the closet or re-placing a room item shows the celebration when it completes a prompt
- [ ] Wandering no longer writes the save every few frames; progress is still saved on every stage change and on exit
- [ ] A fresh player's save exists immediately on first load (written on startup, not only on exit)
- [ ] The full engine test suite passes

## Comments

- Status check: still open. Done already: test-runner output is ignored/untracked, the save is written on startup, and the engine suite passes. Still open: dead imports remain (`petWanderTarget`'s unused `state` param, unused `MemoryRound` in `memory.ts`, unused `isPromptComplete` in `room.ts`, unused `bounds` in the e2e test), the toy-hunt clue item is superseded by ticket 30 (toy hunt is removed entirely), the closet purchase and re-place paths still skip `checkAndCelebrate()`, and the frame loop still saves on every >0.5% wander step.
