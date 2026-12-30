# 04: Makeup Mirror animal-type label below the title

**What to build:** The **Makeup Mirror** dialog header shows a localized label naming the type of animal (the **Pet Definition**'s `displayName`, e.g. "Kätzchen" / "Kitten", "Capybara" / "Capybara") directly below the dialog title, in the same header as the top-left back button. The shared dialog layout supports an optional subtitle below the title without changing other dialogs, and the label updates with the Pet's species and the selected language. Add a stable `mirror-pet-type` test hook and cover it in browser e2e tests (below title in header, species-specific, German and English).

**Spec:** `.scratch/makeup-mirror/spec.md` — **User Stories** (51), **Implementation Decisions** (*Makeup Mirror dialog*, *Test hooks*), **Testing Decisions** (Seam 3). Spec delta in `.scratch/kitten-game-v1/spec.md`: **User Stories**, **Implementation Decisions — Dialog screens**, **Testing Decisions**.

**Blocked by:** None (follow-up to ticket 03).

**Status:** done

- [x] Shared dialog layout supports an optional subtitle below the title; Closet, shop, settings, exchange, and minigame headers are visually and behaviorally unchanged.
- [x] The Makeup Mirror header renders a localized animal-type label below the title with `data-testid="mirror-pet-type"`, using the Pet Definition's `displayName` in the current language.
- [x] The label updates when the dialog re-renders (including language switches) and shows the correct species for each Pet.
- [x] Browser e2e tests assert the label is below the title inside the header, shows "Kätzchen" / "Kitten" for the kitten, and shows another species' localized type label; existing makeup mirror tests stay green.
- [x] Docs and the main game spec sections listed under **Spec delta** are updated in the same commit.
- [x] The ticket file's `Status:` is `done` with an implementation note under `## Comments` in the same commit, and `npm run test:all` passes.

## Comments

- 2026-12-30: Added an optional `subtitle` to the shared dialog layout, rendered below the title in the header title group. The Makeup Mirror dialog passes the localized Pet Definition `displayName` as `mirror-pet-type`. Added e2e assertions for German/English labels, species changes, and below-title header placement. Updated the feature/domain/living specs.
