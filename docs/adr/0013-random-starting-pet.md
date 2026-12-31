# ADR-0013: Random starting Pet and every Pet purchasable

## Status

Accepted

## Context

New saves used to start with the fixed kitten configured by `pets.startingPetId`, and
only the other **Pets** carried an `eggPrice`. The game should give each new save a
random first **Pet** from all available animals, and no **Pet** should become
unobtainable when it is not drawn as the starter.

## Decision

- **The starting Pet is random.** A fresh save draws its first **Pet** uniformly at
  random from `pets.list`; `pets.startingPetId` is removed from config and the `Config`
  type.
- **The draw is persisted.** The drawn **Pet** hatches from the free **Starter Egg** and
  is stored as the first entry in the save, so a reload never redraws it. Existing saves
  keep their stored **Pets**.
- **Every Pet can be bought.** Every shipped **Pet Definition** carries an `eggPrice`
  (the type keeps it optional for ADR-0010's rule that an unpriced definition is not
  sold); the shop sells eggs for all priced **Pets**, including the kitten whether or
  not another **Pet** was drawn as the starter and additional copies of owned animals.
- **Fallbacks stay deterministic.** Migrating a v2 save and resolving an unknown or
  missing pet id use the first configured **Pet** (the kitten), not a random draw.

## Consequences

- The starter's animal egg stays listed in the shop even while that **Pet** is owned;
  all priced eggs remain available under the one-growing-**Pet** rule and copies of one
  animal are allowed.
- The *Eggs* category no longer permanently omits the kitten.
- Tests must control the starting-pet draw when they assume a specific first **Pet**.
