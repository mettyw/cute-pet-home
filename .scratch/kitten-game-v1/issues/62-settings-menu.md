# 62: Settings menu with language selection and reset game

**What to build:** Replace the HUD language selector with a right-anchored hamburger settings icon that opens a dialog overlay containing the language selection and a reset-game button.

**Spec:** `.scratch/kitten-game-v1/spec.md` — **User Stories** (103), **Implementation Decisions** (*Settings*, *Localization*).

**Blocked by:** None (can start immediately).

**Status:** done

- [x] A hamburger settings icon sits at the right of the HUD row (including when no grown Pet name is shown)
- [x] Clicking it opens a dialog overlay above the game using the shared dialog header (top-left back button, title, decorations); the back button or Escape closes it without changing game state
- [x] The language selector moves out of the HUD into the settings dialog; switching language updates and persists the game language and keeps the dialog open
- [x] The settings dialog has a reset-game button; it asks for confirmation and, when accepted, resets to a fresh save with a newly drawn starting Pet while keeping the chosen language
- [x] Debug menu reset-game still works and reuses the shared reset helper
- [x] Build and existing test suite pass with no regressions

## Comments

Implementation note: Added `src/ui/settings.ts` rendering the overlay through the shared dialog layout, moved the language selector from `src/ui/hud.ts` into it, added the `assets/icons/settings.svg` hamburger icon anchored right in the HUD grid, added a confirmed reset-game button backed by `resetGame` moved to `src/engine/engine.ts`, and updated local styling, i18n strings, README, and the main spec. E2E coverage verifies the right-anchored icon, dialog overlay semantics, language switching and persistence, cancel/accept reset flows, and mid-drag/persistence behavior.

- 2026-12-29: Code-review fixes: debug reset now delegates to the shared reset handler so the fresh engine is drawn once; ADR-0008 updated for `resetGame` living in `src/engine/engine.ts`; shared icon-button CSS merged between minigame and settings buttons; settings overlay now focuses the dialog, marks the background inert, keeps focus on the chosen language across re-renders, and restores focus to the settings icon on close/reset; e2e assertions cover focus and inert behavior.

Spec sections changed: **User Stories** (103), **Implementation Decisions** → **Settings** (new) and **Localization** (language chosen from settings).
