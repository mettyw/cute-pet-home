# ADR-0010: Purchasable pet eggs and one-of-each pets

## Status

Accepted

## Context

The game is being prepared for multiple **Pets**. The **Starter Egg** is the free egg a
new save receives to hatch its first **Pet**, but additional **Pets** need a way to
enter the game. The player should be able to buy a **Pet**'s egg in the shop, and the
game must prevent duplicate copies of the same **Pet**.

## Decision

- **Pet eggs are purchasable in the shop.** A **Pet Definition** with an `eggPrice` can
  be bought as an egg in the shop for **Coins**; a definition without one is not sold (the
  starting **Pet** is free). Buying an egg adds that **Pet** to the game in its egg state.
- **One Pet grows up at a time.** At most one **Pet** may be in the egg stage or **Baby
  Stage**, so an egg can be bought only while no other egg or **Hatchling** is waiting.
- **Each Pet can exist only once in the game**, regardless of its state: egg, baby
  (**Hatchling**), or **Grown Pet**. A **Pet** that already exists in any state cannot
  be bought again.
- **Removal is a separate future feature.** A later feature may remove a **Pet** from
  the game; once removed, its egg can be purchased again.

## Consequences

- The save must track which **Pets** exist and their individual states, not just a
  single active `petId`.
- The shop must hide or disable eggs for **Pets** that already exist in any state.
- Buying an egg is a shop action that spends **Coins** and creates a new **Pet** in the
  egg state; the shop hides owned pets and disables unaffordable or busy eggs, explaining
  the busy state.
- Removing a **Pet** is out of scope for this decision; the uniqueness rule is defined
  so that removal can later free the slot for a new purchase.
- The **Starter Egg** remains the free first **Pet**; purchasable eggs are additional
  **Pets**.
