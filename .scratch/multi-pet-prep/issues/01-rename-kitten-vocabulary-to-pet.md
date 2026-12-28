# 01: Rename kitten-specific vocabulary to generic pet vocabulary

**What to build:** Pet-facing test ids, CSS class names, module and function names, i18n keys, and generic UI strings use generic pet vocabulary instead of kitten-specific names, so the DOM, styles, code, and translations no longer assume the **Pet** is a kitten. The kitten's own localized display name stays "Kätzchen"/"Kitten" where the species is named. Existing saves and language preferences keep working because storage keys are unchanged. All existing unit and end-to-end tests are updated to the renamed vocabulary and stay green.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

- [ ] Pet-facing test ids are renamed from kitten-specific to generic pet names (room pet wrapper, closet pet, pet overlays, pet hearts, pet cookie, name-pet button)
- [ ] Pet-facing CSS class names are renamed from kitten-specific to generic pet names (room pet wrapper, closet pet, pet overlays, pet hearts, pet cookie, pet drag states)
- [ ] The drag controller module and its exported types/functions are named for pets rather than kittens
- [ ] Generic i18n keys and UI strings use neutral pet wording in both German and English (name prompt, rename prompt, closet title/alt, room label, hatchling alt)
- [ ] The kitten's own localized display name remains "Kätzchen"/"Kitten" where the species is named
- [ ] Storage keys for the save and language preference are unchanged so existing saves and language choices keep working
- [ ] Existing unit tests and end-to-end tests are updated to the renamed test ids and classes and pass
- [ ] Build and typecheck pass with no regressions

## Comments

- Spec delta (2026-12-28): update **Generic pet vocabulary** and **Localization** in `.scratch/multi-pet-prep/spec.md` if any naming detail changes during implementation.
