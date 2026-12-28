# 03: Wardrobe room object and outfits bought per pet

**What to build:** Remove the closet icon button. Add a **Wardrobe** — a room object that is always present and never for sale — and open a **Grown Pet**'s **Closet** when that **Pet** is dropped on it. The **Closet** sells and equips outfits for exactly that **Pet**. Add an optional **Room Prompt** that suggests visiting the **Wardrobe**.

**Spec:** `.scratch/capybara-pet/spec.md` — **Implementation Decisions** (*Wardrobe*, *Per-pet outfits*, *Localization*), **Testing Decisions**. Spec delta in `.scratch/kitten-game-v1/spec.md`: **Implementation Decisions — Closet**, **Out of Scope**.

**Blocked by:** 02 (the capybara and pets living together)

**Status:** in progress

- [ ] The **Wardrobe** is configured as a fixture: always placed, never sold, with its position and width in config
- [ ] Dropping a **Grown Pet** on the **Wardrobe** opens that **Pet**'s **Closet**; the closet icon button and icon asset are gone
- [ ] The **Closet** shows the dropped **Pet** and sells and equips outfits for that **Pet** only
- [ ] A **Room Prompt** suggests visiting the **Wardrobe** and completes on the first visit
- [ ] Typecheck, unit tests, build, and e2e tests pass

## Comments
