# 02: Capybara egg in the shop and pets living together

**What to build:** Add the capybara **Pet Definition** with its **Grown Pet** sprite, **Hatchling**, and egg, priced at 5 **Coins**. Sell its egg in a new *Eggs* shop category under the rules of ADR-0010 and one growing **Pet** at a time. The bought egg plays through the egg and **Baby Stage** in the **Room** beside the wandering **Pet**, and the grown capybara wanders, reacts, plays, and eats like the kitten.

**Spec:** `.scratch/capybara-pet/spec.md` — **Solution**, **Implementation Decisions** (*Pet egg price*, *Buying an egg*, *Shop*, *Room*, *Snacks*, *Interactions*, *Localization*, *Sprites in one document*), **Testing Decisions**. Spec delta in `.scratch/kitten-game-v1/spec.md`: **Solution**, **User Stories**, **Implementation Decisions — Economy**.

**Blocked by:** 01 (one entry per Pet)

**Status:** done

- [x] The capybara **Pet Definition** and its three assets exist and pass the asset contract
- [x] `buyPetEgg` enforces the price, one-of-each, and one-growing-**Pet** rules
- [x] The shop's *Eggs* category lists, disables, and explains pet eggs
- [x] A bought egg plays through to a second **Grown Pet** in the **Room** while the first **Pet** keeps wandering
- [x] Every **Grown Pet** can be tapped, dragged, fed, and named on its own
- [x] Typecheck, unit tests, build, and e2e tests pass

## Comments

## Comments

- Spec delta (2026-12-28): updated **Solution**, **User Stories** (67–69), **Implementation Decisions — Economy** (pet eggs in the shop, one of each pet, one egg or Hatchling at a time), **Implementation Decisions — Persistence** (one entry per Pet, version 4), and **Out of Scope** in `.scratch/kitten-game-v1/spec.md`.
- Implementation note (2026-12-28): added the capybara Pet Definition (`eggPrice: 5`) and `capybara.svg`, `capybara-hatchling.svg`, `capybara-egg.svg`, which pass the shared asset contract. `buyPetEgg` enforces price, one-of-each, and one growing Pet at a time. The shop gained an *Eggs* category that hides owned pets, disables unaffordable or busy eggs, and explains why. The Room renders every Grown Pet by id, the HUD one name chip per Pet, and the bottle was moved above the snack box because both now coexist while a hatchling waits beside a Grown Pet. Engine and e2e tests cover egg purchase, hatching, growth beside the first Pet, and per-Pet name/reaction/drag.
