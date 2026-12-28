# 48: Add a hide button to the debug menu

**What to build:** Add a button to the debug menu that hides the menu itself, so the developer can dismiss it and return to the normal room view without reloading the page. The debug menu is only shown when the debug GET parameter is present; hiding it should remove it from the DOM until the page is reloaded (or until a show mechanism is added later).

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Add a "Hide debug menu" button to the debug menu panel (`src/ui/debug.ts`)
- [ ] Clicking hide removes the debug menu from the DOM and stops rendering it
- [ ] The debug menu stays hidden for the rest of the session (no reload needed to dismiss)
- [ ] The hide action does not reset or modify any game state
- [ ] Build and existing test suite pass with no regressions

## Comments

- Spec delta (2026-12-28): update **Debug menu** in `.scratch/kitten-game-v1/spec.md` (hide button removes the panel for the session).
