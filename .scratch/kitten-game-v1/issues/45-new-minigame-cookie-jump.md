# 45: New minigame — cookie jumping game with 1 coin reward

**What to build:** Add a new minigame where the player makes the kitten jump from cookie to cookie, moving left or right. The screen scrolls upward continuously; if the player misses a cookie the kitten falls down and the round ends. Each jump needs the right timing (jump too early/late and the kitten misses the cookie). Completing the round (reaching a target height or surviving a set time) awards exactly 1 coin, consistent with the other minigames. No timer pressure beyond the scrolling, no penalty other than the round ending on a miss.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] New minigame round type added to the engine (e.g. `cookie-jump` kind): cookie generation, kitten position, jump timing, upward scrolling, miss/fall detection, round completion
- [ ] Jump mechanic: player triggers a jump (tap/click), kitten arcs to a target cookie; landing on a cookie continues, missing ends the round
- [ ] Screen scrolls upward; cookies appear ahead; missing a cookie = fall = round over
- [ ] Jump timing matters: jumping too early or too late causes a miss
- [ ] Completing the round awards exactly 1 coin (`state.coins += 1`)
- [ ] New minigame UI: cookies, kitten jumper, upward scroll, jump cue/timing feedback
- [ ] `MinigameKind` extended to include the new kind; round type added to `types.ts`
- [ ] New round starter added and wired into `startRandomMinigame` so the play button can launch it randomly alongside memory and cannon
- [ ] Engine tests cover jump landing, miss detection, scrolling, and coin award
- [ ] Build and existing test suite pass with no regressions

## Comments
