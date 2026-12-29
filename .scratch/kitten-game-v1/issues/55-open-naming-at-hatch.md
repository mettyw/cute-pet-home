# 55: Open the pet naming dialog directly when the egg hatches

**What to build:** When an egg hatches into a Hatchling, open the Pet naming dialog immediately for that Pet instead of waiting until the player taps its name label later (or until grow-up). The dialog proposes a cute default name from the Pet's `defaultNames` (so the player can accept it or type a nickname), saves the chosen name right away, and never re-opens on re-render or reload.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Detect every egg → Hatchling transition in the host (`src/main.ts`): the final egg tap (`tapEgg`), any hatch triggered by `tick`, and the debug instant-hatch action trigger the naming flow exactly once for that newly hatched Pet. Do not add browser/UI concerns to the engine.
- [x] At hatch, assign a suggested name from `pickDefaultName(config, pet)` first, then open the existing naming prompt (`window.prompt(translate(language, 'renamePrompt'), suggestedName)`) prefilled with that name so accepting unchanged or cancelling/blank input keeps the default; a custom name goes through `setPetName` (trimmed, max 20 chars). Persist the result immediately.
- [x] Works for every Pet Definition (starter kitten egg, bought capybara egg) and uses that Pet's own default-name list. Only one egg/hatchling exists at a time, so one prompt per hatch.
- [x] The prompt opens on the hatch itself, directly after the Hatchling state/UI is shown; it does not depend on the player finding or tapping the name label later.
- [x] No unwanted re-prompts: opening/reloading the game or re-rendering with a Pet already in Hatchling or Grown stage never shows the naming prompt; older saves lacking a name keep the existing default-name fallback at startup/grow-up.
- [x] The naming dialog is localized (German/English `renamePrompt`) and the chosen name flows through the existing per-Pet save, rename flow, and any name labels (including the Wardrobe labels from ticket 54 once implemented; ticket 54 is not a blocker).
- [x] Update e2e coverage: tapping the egg to hatch opens the naming dialog with the suggested default name prefilled; accepting a custom name stores it on that Pet and persists through reload; dismissing/cancelling keeps the default; a bought capybara egg gets the capybara default names; existing egg-hatching tests handle the new dialog explicitly and still pass; debug instant hatch behaves consistently (cancel keeps default).
- [x] Build and existing test suite pass with no regressions.

**Spec delta:** `.scratch/kitten-game-v1/spec.md` — **Naming** (the naming dialog opens automatically when a Pet hatches from its egg, proposes a default name, accepts a nickname or keeps the default on cancel/blank, and saves immediately); keep **Pet stage machine** unchanged.

## Comments

- Current naming flow: `src/main.ts` assigns `pickDefaultName` at startup for grown Pets and in the frame loop when a Pet becomes grown; `renamePet` is only triggered from the HUD/wardrobe name labels. Engine hatches in `tapEgg` (`src/engine/engine.ts`) and `debug.instantHatch`; `tick` also flips egg → hatchling if the tap target was already reached.
- Host transition detection should snapshot each Pet's stage before the state change (or track prompted ids) and compare after; prompt only for a Pet that was `egg` before and is `hatchling` now and has not been prompted yet. A `window.prompt` is synchronous, so call it after applying the transition/save/render rather than inside the engine.
- Existing e2e tests that tap eggs (e.g. "a fresh save plays through from egg to grown kitten", "the egg never hatches on a timer", bought-capybara flow) will now hit the dialog; add explicit `page.once('dialog', ...)` handlers or verify cancel-keeps-default, and ensure Playwright tests do not hang on an unhandled prompt.
- Implemented in `src/main.ts`: the host tracks the stages seen at the last render (`knownStages`) and `promptNewHatchlings()` runs at the end of `render()`, so every egg → Hatchling transition (final egg tap, tick, debug instant-hatch) opens one `window.prompt(translate(language, 'renamePrompt'), suggestedName)` prefilled from `pickDefaultName(config, pet)`. The answer goes through `setPetName` (cancel/blank keeps the default), then `save()` and `render()`; startup/reload never prompts, and older saves keep the startup/grow-up default-name fallback. No engine changes.
- E2E coverage added for prefill/custom name/persistence/no re-prompt, cancel + English prompt, blank input on the capybara egg (its own default names), tick-triggered hatch, debug instant-hatch cancel, and an older nameless hatchling save. Existing egg tests dismiss the dialog explicitly. Validation: typecheck, 254 unit tests, build, and 66 e2e tests pass.
