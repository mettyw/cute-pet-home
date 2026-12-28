# 48: Add a hide button to the debug menu

**What to build:** Add a button to the debug menu that hides the menu itself, so the developer can dismiss it and return to the normal room view without reloading the page. The debug menu is only shown when the debug GET parameter is present; hiding it should remove it from the DOM until the page is reloaded (or until a show mechanism is added later).

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Add a "Hide debug menu" button to the debug menu panel (`src/ui/debug.ts`)
- [x] Clicking hide removes the debug menu from the DOM and stops rendering it
- [x] The debug menu stays hidden for the rest of the session (no reload needed to dismiss)
- [x] The hide action does not reset or modify any game state
- [x] Build and existing test suite pass with no regressions

## Comments

Implemented: `debug-hide` button in the debug menu (`src/ui/debug.ts`) with `onHide` handler; `main.ts` tracks `debugHidden` so the menu is removed from the DOM and not re-rendered for the rest of the session; i18n labels (de/en); e2e test that hiding removes the menu, it stays hidden across re-renders, and game state is untouched.
- Spec delta (2026-12-28): update **Debug menu** in `.scratch/kitten-game-v1/spec.md` (hide button removes the panel for the session).