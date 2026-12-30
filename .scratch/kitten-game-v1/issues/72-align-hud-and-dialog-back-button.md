# 72: Align the upper row main screen items and the dialog back button to the same vertical orientation and row

**What to build:** Align the HUD upper-row items (coins, cookies, settings button) on the main screen with the back button of all dialogs (Whistle chooser, Pet Exchange, Closet, Makeup Mirror, settings, minigames) so they share the same vertical orientation and sit on the same visual row. Currently the HUD uses `#hud { display: grid; align-items: center; ... }` and the dialog header uses `.dialog-header { display: flex; align-items: center; ... }`, but differing padding, font sizes, and button dimensions can leave the HUD row and the dialog back button misaligned when a dialog overlays the main screen. Make both the HUD upper row and every dialog header's back button use the same vertical alignment (e.g. both top-aligned or both center-aligned with matching line height) and position them on the same row so the back button lines up vertically with the HUD items behind it. No behavioral changes, no new test hooks, no config or save changes. Add focused Playwright e2e assertions that the HUD items and dialog back button share the same vertical center/top alignment at phone and desktop sizes.

**Spec:** `.scratch/kitten-game-v1/spec.md` — **Implementation Decisions** (HUD/dialog header vertical alignment) and **Testing Decisions** (add alignment assertions). Spec delta: update `.scratch/kitten-game-v1/spec.md` and `docs/ui-style-guide.md` if needed.

**Blocked by:** None (can start immediately; the HUD and dialog header predate the current tickets).

**Status:** ready-for-agent

## Comments
