# ADR-0011: Wardrobe opens a Pet's Closet; outfits are bought per Pet

## Status

Accepted

## Context

With more than one **Pet** in the **Room**, a single Closet icon button no longer says
which **Pet** the player is dressing, and a single shared outfit list would let one
purchased hat dress every **Pet**. The player should always know which **Pet** a
purchase applies to, and each **Pet** should need its own copy of an outfit.

## Decision

- **The Closet opens from the Wardrobe.** The closet icon button is removed. A
  **Wardrobe** is an always-present room object, configured as a catalog fixture
  (`kind: "fixture"`, `interaction: "closet"`) that is listed in `starterFurniture`,
  always placed (including in older saves), never listed in the shop, and never sold.
  Dropping a **Grown Pet** on it opens that **Pet**'s **Closet** and records the room
  interaction, so it can complete a **Room Prompt**.
- **Outfits are bought and worn per Pet.** Each **Pet** owns its own outfits and equips
  them independently. Buying an outfit for one **Pet** does not give it to another;
  another **Pet** can buy its own copy of the same outfit. Accessory categories stay
  mutually exclusive within one **Pet**.
- **Every outfit fits every Pet.** Outfits keep the shared overlay positions and
  anchors; every configured **Pet** passes the same asset contract.

## Consequences

- The save stores `ownedOutfits` and `equippedOutfits` on each **Pet** rather than in a
  shared list; the version 4 migration (from version 3) moves existing outfits to the
  first **Pet**.
- Room items and snacks stay shared across **Pets**; outfits do not.
- A fixture is not a **Room Item**: it is always placed, not owned, not in the shop, and
  cannot be removed or desired or played with autonomously.
