# 15: Room prompts appear as suggestion cards in the room

**What to build:** Room prompts complete with a celebration, but the player never sees them: the suggestion cards were never added to the room. Once the pet is grown, show each not-yet-completed prompt in the room as a small, friendly card with its picture and description — no timer, no nagging, safe to ignore — and show a small completion mark for prompts the player has already done.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] An incomplete prompt is visible in the room as a friendly card with its description
- [x] Completing a prompt removes its card and shows the celebration
- [x] Completed prompts show a small completion mark
- [x] Prompts still award no coins, never expire, and never repeat-nag
- [x] The engine test suite still passes

## Comments

- Implemented in `725f55f` (subagent fix, reviewed directly): renderRoom draws one card per config prompt along the bottom-left edge once the pet is grown — item picture + description, `prompt-card-<id>` testid; completed prompts swap to a dimmed card with a ✓ badge (`prompt-card-<id>-done`). Container uses `pointer-events: none` so cards never block room interaction. Engine prompt logic untouched. New e2e test covers incomplete cards, the buy-only-still-incomplete case, interaction completion with celebration, and the ownership-only prompt. Merged as `5a8713c`.
