# 06: Hide code entry fields while keeping code functionality

**What to build:** The Pet Exchange screens no longer offer visible manual code entry: the Receive code form and the Send Thank-you Code form stay in the DOM and remain fully functional (input normalisation, submit handling, test hooks), but are hidden from players; scanning is the visible way to supply a code. Scan-oriented hints and scanner failure messages replace typing instructions. Code display, QR rendering, codec, engine rules, and all code paths stay intact.

**Spec:** `.scratch/pet-exchange/spec.md` — **Solution**, **User Stories**, **Implementation Decisions** (*Code input*, *Engine rules*, *Camera scanning*, *UI*), **Testing Decisions** (Seam 3), **Out of Scope**; ADR-0016 amendment. Spec delta in `.scratch/kitten-game-v1/spec.md`: **Solution**, user stories 182, 190, 203, 208, 209, 217, and **Testing Decisions** (secondary seam).

**Blocked by:** 05: Final review fixes for Pet Exchange.

**Status:** done

- [x] The Receive code form (`exchange-code-input` / `exchange-receive`) and Send Thank-you Code form (`exchange-thankyou-input` / `exchange-redeem`) are hidden from players but remain in the DOM and functional, with no removed codec or exchange logic.
- [x] Hints on both screens and scanner failure messages no longer tell players to type a hidden field.
- [x] Browser e2e tests assert the code inputs and confirm buttons are hidden while scan actions are visible, and still drive the hidden forms through complete exchanges and rejections.
- [x] Spec deltas are applied in the same commit across the Pet Exchange feature spec, current-design spec, game overview, architecture, and living game spec.
- [x] The ticket file's `Status:` flips to `done` with an implementation note under `## Comments` in the same commit, and `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass.

## Comments

- 2026-12-29: Hid the manual code entry UI while keeping code functionality. `codeEntryForm` now renders hidden (`form.hidden = true`, with `.exchange-form[hidden] { display: none; }` so the flex rule cannot unhide it) and all inputs/confirm actions remain in the DOM with their handlers and test ids intact. Updated Receive/Send hints to scan instructions, removed the "you can type the code instead" tails from scanner error messages in German and English, and updated e2e tests to assert hidden fields/buttons while driving the hidden forms via DOM submission for the full two-context exchange and failure cases. Updated `.scratch/pet-exchange/spec.md`, `docs/specs/pet-exchange.md`, `docs/specs/game-overview.md`, `docs/architecture.md`, and `.scratch/kitten-game-v1/spec.md`. Verified `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e`.
- 2026-12-29: Review follow-up: updated the feature spec **Solution** and user story 4 to remove typing as a player action, added the camera-less limitation to the camera fallback, amended ADR-0016 to record the hidden manual entry and the architecture ADR table, and documented the hidden-form e2e seam in the architecture testing strategy.
