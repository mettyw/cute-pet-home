# 69: Settings dialog full screen like all other dialogs

**What to build:** Make the **Settings** dialog overlay full screen so it matches every other dialog (Whistle chooser, Pet Exchange, Closet, Makeup Mirror, minigames). Currently the settings dialog renders as a centered card (`width: min(100%, 24rem)`) inside the fixed overlay, while all other dialogs use the shared `renderDialogLayout` with `.dialog-screen` at `position: absolute; inset: 0` filling the viewport. Change the settings overlay so its dialog screen fills the viewport like the others, keeping the shared dialog header (top-left `leave-settings` back button, title, decorations), the language selector, and the reset-game button. The back button or Escape still closes it without changing game state, the background game stays inert, focus still moves into the dialog and back to the settings icon on close/reset, and language switching keeps focus on the chosen language. Add focused Playwright e2e assertions that the settings dialog screen fills the viewport (full width/height like the Whistle and Exchange dialogs) at phone and desktop sizes.

**Spec:** `.scratch/kitten-game-v1/spec.md` — **Implementation Decisions → Settings** (change "inside a centered card" to full screen), **Testing Decisions** (add full-screen assertion). Spec delta: update `.scratch/kitten-game-v1/spec.md` Settings section wording.

**Blocked by:** 62 (Settings menu with language selection and reset game).

**Status:** done

## Comments

Implementation note: removed the centered-card override for `.settings-overlay .dialog-screen` in `src/style.css` so the shared dialog screen fills the fixed settings overlay (and viewport) like the other dialog screens; added a Playwright test asserting the overlay and dialog screen fill the viewport at phone and desktop sizes. Spec sections changed: Implementation Decisions → Settings, Testing Decisions.
