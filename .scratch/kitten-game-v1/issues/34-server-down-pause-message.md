# 34: Pause message when the web server is down

**What to build:** If the web server is down (the config fetch fails or the connection is lost), the game shall not continue. Instead a pause message is shown until the connection is restored, at which point the game resumes. No timers advance and no input is accepted while paused.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Config fetch failure or lost connection shows a pause message (e.g. "Connection lost — waiting for the server…")
- [ ] Game does not continue while the server is down: timers paused, no input accepted, no rendering of game content
- [ ] Connection restored: pause message hides and the game resumes from where it left off
- [ ] Build and existing test suite pass with no regressions

## Comments
