# 01: Whistle control, Pet chooser, and calling a visible Pet

**What to build:** A viewport-fixed **Whistle** control at the bottom-right of the
**Room** screen, shown only while the player has at least one **Grown Pet**. It is a real
focusable round icon button with a new style-guide-consistent whistle icon SVG, localized
German/English accessible name/tooltip, `aria-haspopup="dialog"`, and test hook
`open-whistle`. Pressing it opens the **Whistle chooser** dialog using the shared dialog
layout (top-left icon-only back button with the standard "Back to room" label/tooltip and
`leave-whistle` hook, localized title, header sparkles). The chooser lists every
**Grown Pet** in acquisition order as a full-width clickable picture option
(`whistle-pet`, `data-pet`) showing that **Pet**'s sprite with its **Coat** and neutral
face, its **Pet Name**, and its species display name; eggs and **Hatchlings** are never
listed. Pressing the back button returns to the **Room** without calling anyone. Pressing
a **Pet** picture closes the chooser and calls that **Pet** to the horizontal centre of
the current **Room** viewport at its floor height. A called **Pet** that is already
visible (including partially at a viewport edge) stays put and walks to the viewport
centre using existing wandering movement (wander speed, pointer slowdown, walkable floor
bounds, item bottom-border routing, walk cycle, facing, depth ordering), then resumes
normal random wandering on arrival. While called it skips autonomous item play and random
wander targets. Calling a **Pet** stops an active **Room Item** interaction without
satisfying a **Desire**, completing a **Room Prompt**, or awarding anything; starting to
drag a called **Pet** cancels the call; calling the same **Pet** again recomputes the
target; calling a second **Pet** leaves the first call running. Calls are session-only
motion state, never saved, with no pan change, coin/cookie/desire/expression/prompt side
effects, and no save/config changes. Full e2e coverage for the control, chooser, touch
ghost-tap safety, visible-pet call, resume, interaction interruption, drag cancellation,
re-call, multi-pet independence, side-effect guard, and hidden-until-grown behavior.
**Out of scope for this ticket:** auto-moving a **Pet** that is wholly outside the current
viewport (ticket 02).

**Spec:** `.scratch/whistle/spec.md` — **Problem Statement**, **Solution**, **User
Stories** (1–19, 24–39, 40–52), **Implementation Decisions** (*Domain terms*, *Whistle
control*, *Whistle chooser dialog*, *Pet Call rule* for visible pets through *No side
effects*), **Testing Decisions** (the single Playwright e2e seam, excluding the
far-outside auto-move cases), **Further Notes**. Spec delta in
`.scratch/kitten-game-v1/spec.md`: **Solution**, **User Stories**, **Implementation
Decisions — Room / Pet behavior / Dialog screens / Configuration / Persistence**,
**Testing Decisions**, **Out of Scope**; domain docs to update in the same commit:
`GLOSSARY.md`, `docs/specs/pet-lifecycle.md`, `docs/specs/room-layout.md`,
`docs/architecture.md`, `docs/specs/index.md`.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] The **Whistle** control is fixed at the bottom-right of the **Room** screen, does
      not pan with the **Room**, never overlaps the snack box or other fixed controls,
      never starts panning/edge autoscroll, is a real focusable button with a loaded new
      whistle icon SVG, localized label/tooltip, `aria-haspopup="dialog"`, and test hook
      `open-whistle`.
- [x] The control is absent with only an egg or a **Hatchling** and appears once a
      **Grown Pet** exists (and on reload of a grown-pet save).
- [x] Pressing `open-whistle` opens the shared dialog layout with top-left `leave-whistle`
      back button (icon-only, standard back accessible name/tooltip), localized title,
      and header sparkles; the list shows every **Grown Pet** in acquisition order as
      `whistle-pet` options with `data-pet`, **Coat**-rendered sprite picture, name, and
      species, and never lists eggs or **Hatchlings**.
- [x] Pressing the back button closes the chooser to the same **Room** without moving any
      **Pet**; real touch taps on the whistle, a **Pet** option, and the back button do
      not ghost-tap another control.
- [x] Choosing a visible **Grown Pet** closes the chooser and walks that **Pet** to the
      horizontal centre of the current viewport at its floor height at normal wander
      speed with normal walk/facing/depth behavior, then resumes random wandering after
      arrival; other **Pets** are unaffected.
- [x] Calling a **Pet** busy with a **Room Item** interaction ends the interaction and
      brings the **Pet** with no **Desire** satisfaction or **Room Prompt** completion;
      dragging a called **Pet** cancels the call; calling the same **Pet** again
      recomputes its target; calling a second **Pet** leaves the first call in progress.
- [x] Calling does not pan the **Room**, change **Coins**/**Cookies**/**Desires**/
      expressions/prompts, or add call fields to the save; the save version and config are
      unchanged.
- [x] Focused Playwright e2e tests cover all acceptance criteria above at phone and
      desktop sizes using the existing single e2e seam and prior-art helpers; no new unit
      seam or harness is introduced.
- [x] Domain docs, the main game spec sections listed under **Spec delta** relevant to
      this ticket, and the new feature row in `docs/specs/index.md` are updated in the
      same commit.
- [x] The ticket file's `Status:` flips to `done` with an implementation note under
      `## Comments` in the same commit, and `npm run test:all` passes.

## Comments

Implemented the Whistle control, Whistle chooser, and visible-Pet call on `ticket/whistle-01`: added `public/assets/icons/whistle.svg`, the fixed bottom-right Whistle button and localized i18n keys, the shared-layout Whistle chooser (`src/ui/whistle.ts`) listing Grown Pets in acquisition order with Coat-rendered neutral sprites, the pure `planPetCall` target helper in `src/engine/pet.ts`, and session-only per-Pet call motion in the UI using the existing wandering movement (fixed target, interaction interruption, drag cancellation, re-call recompute, multi-pet independence, no pan/save/config side effects). Added focused phone/desktop Playwright e2e coverage for every acceptance criterion. Updated `GLOSSARY.md`, `docs/specs/pet-lifecycle.md`, `docs/specs/room-layout.md`, `docs/architecture.md`, `docs/specs/index.md`, `docs/layout-scheme.md`, and `.scratch/kitten-game-v1/spec.md`. Auto-moving a Pet that is wholly outside the current viewport remains out of scope for ticket 02.
