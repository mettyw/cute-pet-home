# 02: Capybara egg in the shop and pets living together

**What to build:** Add the capybara **Pet Definition** with its **Grown Pet** sprite, **Hatchling**, and egg, priced at 5 **Coins**. Sell its egg in a new *Eggs* shop category under the rules of ADR-0010 and one growing **Pet** at a time. The bought egg plays through the egg and **Baby Stage** in the **Room** beside the wandering **Pet**, and the grown capybara wanders, reacts, plays, and eats like the kitten.

**Spec:** `.scratch/capybara-pet/spec.md` — **Solution**, **Implementation Decisions** (*Pet egg price*, *Buying an egg*, *Shop*, *Room*, *Snacks*, *Interactions*, *Localization*, *Sprites in one document*), **Testing Decisions**. Spec delta in `.scratch/kitten-game-v1/spec.md`: **Solution**, **User Stories**, **Implementation Decisions — Economy**.

**Blocked by:** 01 (one entry per Pet)

**Status:** in progress

- [ ] The capybara **Pet Definition** and its three assets exist and pass the asset contract
- [ ] `buyPetEgg` enforces the price, one-of-each, and one-growing-**Pet** rules
- [ ] The shop's *Eggs* category lists, disables, and explains pet eggs
- [ ] A bought egg plays through to a second **Grown Pet** in the **Room** while the first **Pet** keeps wandering
- [ ] Every **Grown Pet** can be tapped, dragged, fed, and named on its own
- [ ] Typecheck, unit tests, build, and e2e tests pass

## Comments
