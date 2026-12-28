# 03: Wardrobe room object and outfits bought per pet

**What to build:** Remove the closet icon button. Add a **Wardrobe** — a room object that is always present and never for sale — and open a **Grown Pet**'s **Closet** when that **Pet** is dropped on it. The **Closet** sells and equips outfits for exactly that **Pet**. Add an optional **Room Prompt** that suggests visiting the **Wardrobe**.

**Spec:** `.scratch/capybara-pet/spec.md` — **Implementation Decisions** (*Wardrobe*, *Per-pet outfits*, *Localization*), **Testing Decisions**. Spec delta in `.scratch/kitten-game-v1/spec.md`: **Implementation Decisions — Closet**, **Out of Scope**.

**Blocked by:** 02 (the capybara and pets living together)

**Status:** done

- [x] The **Wardrobe** is configured as a fixture: always placed, never sold, with its position and width in config
- [x] Dropping a **Grown Pet** on the **Wardrobe** opens that **Pet**'s **Closet**; the closet icon button and icon asset are gone
- [x] The **Closet** shows the dropped **Pet** and sells and equips outfits for that **Pet** only
- [x] A **Room Prompt** suggests visiting the **Wardrobe** and completes on the first visit
- [x] Typecheck, unit tests, build, and e2e tests pass

## Comments

## Comments

- Spec delta (2026-12-28): updated **Room** and **Closet** (and the **Solution** sentence) in `.scratch/kitten-game-v1/spec.md` for the Wardrobe fixture and per-Pet outfits; added ADR-0011 and the **Wardrobe** glossary term.
- Implementation note (2026-12-28): added the `wardrobe` catalog fixture (`kind: "fixture"`, `interaction: "closet"`, price 0) to `starterFurniture` and `catalog`, and `public/assets/items/wardrobe.svg`. Fixtures are unioned into `placedFurniture` on load so older saves and seeded saves always show the Wardrobe, are excluded from the shop, and are excluded from desires and autonomous play. Dropping a Grown Pet on it runs the drag controller's `onDropOnObject`, opens that Pet's Closet, records the `wardrobe` interaction (completing the new `visit-wardrobe` Room Prompt), and leaves the pet wandering after the Closet closes. The closet icon button and `closet.svg` were removed. Closet buying/equipping uses the dropped Pet's `ownedOutfits`/`equippedOutfits`; e2e covers the fixture, the prompt, and per-Pet purchases surviving reload.
