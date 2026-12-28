# 01: Rename kitten-specific vocabulary to generic pet vocabulary

**What to build:** Pet-facing test ids, CSS class names, module and function names, i18n keys, and generic UI strings use generic pet vocabulary instead of kitten-specific names, so the DOM, styles, code, and translations no longer assume the **Pet** is a kitten. The kitten's own localized display name stays "Kätzchen"/"Kitten" where the species is named. Existing saves and language preferences keep working because storage keys are unchanged. All existing unit and end-to-end tests are updated to the renamed vocabulary and stay green.

**Blocked by:** None (can start immediately)

**Status:** done

- [x] Pet-facing test ids are renamed from kitten-specific to generic pet names (room pet wrapper, closet pet, pet overlays, pet hearts, pet cookie, name-pet button)
- [x] Pet-facing CSS class names are renamed from kitten-specific to generic pet names (room pet wrapper, closet pet, pet overlays, pet hearts, pet cookie, pet drag states)
- [x] The drag controller module and its exported types/functions are named for pets rather than kittens
- [x] Generic i18n keys and UI strings use neutral pet wording in both German and English (name prompt, rename prompt, closet title/alt, room label, hatchling alt)
- [x] The kitten's own localized display name remains "Kätzchen"/"Kitten" where the species is named
- [x] Storage keys for the save and language preference are unchanged so existing saves and language choices keep working
- [x] Existing unit tests and end-to-end tests are updated to the renamed test ids and classes and pass
- [x] Build and typecheck pass with no regressions

## Comments

- Spec delta (2026-12-28): update **Generic pet vocabulary** and **Localization** in `.scratch/multi-pet-prep/spec.md` if any naming detail changes during implementation.
- Implementation note (2026-12-28): Renamed pet-facing test ids to `pet`, `name-pet`, `pet-hearts`, `pet-cookie`; CSS classes to `.pet-wrap`, `.pet`, `.closet-pet`, `.pet-overlay*`, `.pet-hearts`, `.pet-heart*`, `.pet-cookie`; moved `src/ui/kitten-drag.ts` to `src/ui/pet-drag.ts` with `PetDragHandlers`, `PetDragController`, `createPetDragController`; renamed i18n keys to `yourPet`, `pet`, `namePet`, `renamePet`, `closetPetAlt` with neutral German/English wording; the species display name comes from the active **Pet Definition**'s `displayName` (the unused `kittenName` key was removed in review fixes). Storage keys `kitten-game-save` and `kitten-game-language` are unchanged. Typecheck, unit tests (180), build, and e2e tests (30) pass.
