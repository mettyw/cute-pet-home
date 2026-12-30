# 68: Cookie Jump timing cue and jump-button clarity

**What to build:** Players report Cookie Jump feels broken because they cannot tell when or why to press Jump. Show a fixed landing ring at the catch line, keep the Jump button disabled with a waiting label until the target cookie enters the ring, then light up the ring and button and label it "Jump now!" during the timing window. Keep the target cookie animation running smoothly instead of recreating its element every frame, make the jump arc land on the target cookie, and widen the timing window slightly for children.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Instruction text explains to press Jump when the glowing cookie is in the ring
- [x] Landing ring marks the catch line and lights up while the target cookie is in the timing window
- [x] Jump button is disabled and says to wait until the window, then enables and says "Jump now!" inside the window
- [x] Target cookie elements persist across frames so the pulse animation actually plays
- [x] Jump arc starts from the pet and lands on the target cookie's screen position
- [x] Engine exposes `isCookieJumpInWindow` for the UI timing cue
- [x] Unit and e2e tests cover the timing window, hint, ring cue, and button ready state
- [x] Typecheck, unit tests, build, and e2e tests pass

## Comments

Implementation note: added `isCookieJumpInWindow` to `src/engine/minigame.ts`, a persistent landing ring and cookie elements plus hint/wait/jump-now button states in `src/ui/cookie-jump.ts`, styling for the ring and ready button in `src/style.css`, German/English strings in `src/i18n.ts`, and raised `cookieJump.jumpWindowSeconds` from 0.6 to 1.2 in `public/config/game.json`. Updated the cookie-jump e2e tests to wait for the button's ready state between jumps.

Spec section changed: `.scratch/kitten-game-v1/spec.md` → **Implementation Decisions → Minigames**; `docs/specs/minigames.md` → **Cookie Jump** and **Rules common to all minigames**; `docs/architecture.md` → **Minigame timing (`cookieJump`)**.
