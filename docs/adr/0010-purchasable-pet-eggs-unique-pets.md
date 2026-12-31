# ADR-0010: Purchasable pet eggs

## Status

Accepted; amended 2026-12-31 (the one-of-each-pet rule is removed; purchasable eggs and the one-growing-Pet rule remain)

## Context

The game is being prepared for multiple **Pets**. The **Starter Egg** is the free egg a
new save receives to hatch its first **Pet**, but additional **Pets** need a way to
enter the game. The player should be able to buy a **Pet**'s egg in the shop, including
another copy of an animal they already own.

## Decision

- **Pet eggs are purchasable in the shop.** A **Pet Definition** with an `eggPrice` can
  be bought as an egg in the shop for **Coins**; a definition without one is not sold (the
  starting **Pet** is free). Buying an egg adds that **Pet** to the game in its egg state.
- **One Pet grows up at a time.** At most one **Pet** may be in the egg stage or **Baby
  Stage**, so an egg can be bought only while no other egg or **Hatchling** is waiting.
- **Any number of Pets of one Pet Definition can exist.** Owned **Pets** of any species
  in any stage (egg, **Hatchling**, or **Grown Pet**) never hide or block that species'
  egg; a purchase creates a new independent **Pet** with its own **Pet ID**, **Coat**,
  and progress.
- **Every priced egg is always listed.** The shop lists every **Pet Definition** with an
  `eggPrice` in the Eggs category, including the starter's animal and animals already
  owned, and disables an egg only when it is unaffordable or another egg or
  **Hatchling** is waiting.
- **Removal is a separate future feature.** Removal is out of scope for this decision;
  removing a **Pet** never frees an ownership slot, so its egg stays available.

## Consequences

- The save must track every individual **Pet** with its own identity and state, not just
  a single active `petId`.
- The shop always lists every priced egg and disables only unaffordable or busy eggs,
  explaining the busy one-egg-at-a-time state; ownership never removes an egg.
- Buying an egg is a shop action that spends **Coins** and creates a new independent
  **Pet** in the egg state, even when copies of that animal already exist.
- Removing a **Pet** is out of scope for this decision and is not needed to buy another
  copy of the same animal.
- The **Starter Egg** remains the free first **Pet**; purchasable eggs include additional
  copies of any priced animal.
