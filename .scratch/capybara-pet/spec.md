# Spec: Capybara pet — purchasable eggs, pets living together, wardrobe

**Status:** implemented

> This spec adds a second **Pet** (the capybara) and the rules for several **Pets**
> living in one **Room**. It follows ADR-0010 (purchasable pet eggs, one of each pet) and
> ADR-0011 (wardrobe and per-pet outfits). Every ticket that changes behaviour must name
> the spec section it changes and ship the spec update in the same commit as the
> implementation (see `docs/agents/issue-tracker.md`). The main game spec is
> `.scratch/kitten-game-v1/spec.md`; the sections it changes are listed under
> **Spec delta** below.

## Problem Statement

The game ships one kitten hatched from the free **Starter Egg**. The engine, the save,
the **Room**, and the **Closet** all assume exactly one **Pet**: its stage, position,
name, moods, and outfits are stored as single fields. There is no second **Pet** and no
way for a player to get one. The **Closet** is opened from an icon button, which would
not say which **Pet** is being dressed once more than one exists.

## Solution

The capybara is a second **Pet Definition** with its own **Grown Pet** sprite,
**Hatchling**, and egg.

- **Pet eggs are sold in the shop.** The shop gains an *Eggs* category that lists every
  **Pet Definition** that has an `eggPrice`. The capybara egg costs 5 **Coins**.
- **Buying an egg adds that Pet in the egg stage.** Each **Pet** can exist only once in
  any stage, and only one **Pet** at a time may be in the egg stage or the **Baby
  Stage**, so an egg can be bought only while no egg or **Hatchling** is waiting.
- **The new Pet grows up like the first.** Its egg sits in the **Room** where the
  **Starter Egg** sat. Tapping, **Bottle Prompts**, and growth work exactly as for the
  first **Pet**, while the grown **Pet** keeps wandering.
- **Grown Pets live together.** Every **Grown Pet** wanders, shows expressions and
  **Desires**, reacts to taps, plays on **Room Items** when dragged onto them, eats
  **Snacks**, and has its own name.
- **The wardrobe opens a Pet's Closet.** The closet icon is removed. A **Wardrobe** — a
  room object that is always present and never for sale — opens a **Pet**'s **Closet**
  when that **Pet** is dropped on it, so it is always clear which **Pet** is being
  dressed.
- **Outfits are bought per Pet.** An outfit bought for one **Pet** belongs to that
  **Pet** only; another **Pet** needs its own copy. Every outfit fits every **Pet**.
- **Existing saves keep everything.** The save stores each **Pet**'s own state; a
  version 3 save becomes a save with one **Pet** that keeps its name, progress, and
  outfits.

## User Stories

1. As a player, I want to buy a capybara egg in the shop, so that I can hatch a second **Pet**.
2. As a player, I want to tap the bought egg and feed its **Hatchling** just like my first **Pet**, so that hatching feels the same.
3. As a player, I want my grown **Pet** to keep wandering while the new egg waits, so that the **Room** stays alive.
4. As a player, I want both grown **Pets** to wander, show expressions and **Desires**, react to taps, play on **Room Items**, and eat **Snacks**, so that both feel alive.
5. As a player, I want each **Pet** to have its own name, so that I can tell them apart.
6. As a player, I want the shop to stop offering a **Pet** I already have, so that I never pay for a duplicate.
7. As a player, I want the shop to let me buy an egg only when no other egg or **Hatchling** is waiting, so that I never juggle two at once.
8. As a player, I want the shop to tell me why I cannot buy an egg yet, so that I know what to do first.
9. As a player, I want the **Room** to show me a newly bought egg right away, so that I know where to tap.
10. As a player, I want to drop a **Pet** on the **Wardrobe** to open its **Closet**, so that it is clear which **Pet** I am dressing.
11. As a player, I want the **Wardrobe** to always be in my **Room**, so that I can dress my **Pets** at any time.
12. As a player, I want outfits bought for one **Pet** to belong to that **Pet**, so that each **Pet** has its own look.
13. As a player, I want every outfit to fit every **Pet**, so that I can dress any **Pet** with anything.
14. As a player, I want an optional suggestion to visit the **Wardrobe**, so that I discover how to dress my **Pet**.
15. As a player, I want my existing save to keep my kitten, its name, its outfits, and my **Room**, so that nothing is lost.

## Implementation Decisions

- **Pet state model.** The engine state holds `pets: PetState[]`. Each **Pet** carries its own `id`, `name`, `stage`, `position`, egg and baby progress, moods (expression, reaction, **Desire**, interaction, eating, hearts), and its owned and equipped outfits. Coins, cookies, room items, placed furniture, prompts, pause, and the minigame round stay shared. All per-pet rules in `src/engine/pet.ts` take the **Pet** they apply to; rules that need shared state (cookies, placed furniture) take the state and the **Pet**. Game rules never branch on the species.
- **Pet egg price.** A **Pet Definition** may carry `eggPrice`, the price of its egg in **Coins**. A **Pet Definition** without `eggPrice` (the starting **Pet**) is not for sale.
- **Buying an egg.** `buyPetEgg(state, config, petId)` refuses the purchase when the **Pet Definition** does not exist or has no `eggPrice`, when a **Pet** with that id already exists in any stage, when any **Pet** is in the egg stage or the **Baby Stage**, or when the player has too few **Coins**. Otherwise it deducts the price and appends the **Pet** in the egg stage with freshly drawn tap and baby ranges.
- **One growing Pet at a time.** At most one **Pet** is in the egg stage or the **Baby Stage** at any time. The starting **Pet** is the first entry of `pets`; bought **Pets** are appended.
- **Shop.** The shop categories are room items, snacks, and eggs. The eggs category lists every **Pet Definition** with an `eggPrice` that the player does not own yet, each as a card with its egg picture, localized **Pet** name, price, and a *Buy* action. The action is disabled while the player has too few **Coins** or another egg or **Hatchling** is waiting; in the latter case the card shows the hint "One egg at a time!". When no egg is left to buy, the category says that the player already has every **Pet**.
- **Room.** The egg and **Hatchling** of the growing **Pet** render from that **Pet**'s definition. Every **Grown Pet** renders as its own `pet` element (`data-testid="pet"` with `data-pet="<id>"`) with its own sprite, outfits, position, expression, facing, **Desire** bubble, hearts, and eating animation. Each **Grown Pet**'s name label is anchored to the **Wardrobe** above it in the **Room** (wrapping without overlapping, panning with the **Wardrobe**, and clear of its center drop target) rather than shown in the HUD; tapping a label renames that **Pet**. The **Wardrobe**, the snack box, and the prompt cards are shown whenever at least one **Grown Pet** exists; the bottle is shown while a **Hatchling** waits. After an egg is bought, the **Room** view centres on the new egg. The **Pet** lower on the screen draws in front of the other.
- **Wardrobe.** The **Wardrobe** is a catalog entry with `kind: "fixture"`, the interaction `closet`, and its position and width in config. A fixture is listed in `starterFurniture`, is always placed, is never listed in the shop, and can never be bought. Dropping a **Grown Pet** on the **Wardrobe** opens that **Pet**'s **Closet** and counts as a room interaction for **Room Prompts**. The closet icon button and its icon asset are removed.
- **Per-pet outfits.** `buyOutfit(state, pet, config, id)` adds the outfit to that **Pet**'s `ownedOutfits`; `equipOutfit(pet, config, id)` equips or takes off an outfit the **Pet** owns. Accessories in the same **Accessory Category** stay mutually exclusive within one **Pet**. Two **Pets** may own the same outfit; each copy is bought separately. Room items stay shared.
- **Persistence.** The save version becomes 4. The save stores `pets` with each **Pet**'s persisted state; runtime-only fields (reaction, moods, interactions, the egg tap clock) are not saved. The migration from version 3 wraps the single **Pet**'s fields into the first `pets` entry and moves its outfits from `ownedItems` into that entry's `ownedOutfits`. Unknown or missing pet ids in a save fall back to the starting **Pet**.
- **Taps after a reload.** The minimum interval between two egg taps is measured from the start of the session, so a **Pet**'s egg can always be tapped after the game is reloaded.
- **Snacks.** A **Snack** dropped on a **Pet** feeds that **Pet**. Tapping the snack box feeds a **Grown Pet** that craves a **Snack**, or otherwise the first **Grown Pet**.
- **Interactions.** A **Pet** never starts playing with a **Room Item** on its own while another **Pet** is playing with it; the player may still drop a **Pet** on any item.
- **Host motion.** Walk targets, the autonomous interaction target, facing, and the walk timer are kept per **Pet** in the host; the debug *reset game* action clears them.
- **Localization.** New strings (`categoryEggs`, `allPetsOwned`, `oneEggAtATime`, `promptVisitWardrobe`) exist in German and English; the **Pet**'s name and egg name come from its **Pet Definition** and `getPetEggName`.
- **Sprites in one document.** Pet sprites are inlined into the page, so every sprite's gradient ids must be unique across **Pets**; the asset contract test checks it.

## Testing Decisions

- **Good tests test external behavior, not implementation details.** Tests drive the engine through its public intent functions and assert observable outcomes, and drive the UI through browser test ids and visible DOM.
- **Primary seam: the core state engine.** Engine tests cover: buying an egg deducts the price and adds the **Pet** in the egg stage; a **Pet** cannot be bought twice; an egg cannot be bought while another egg or **Hatchling** waits; an egg cannot be bought without enough **Coins** or when it is not for sale; the bought **Pet** hatches, is fed, and grows up like the first; the first **Pet** keeps its own state while the second grows; per-pet expressions, **Desires**, interactions, and names do not affect the other **Pet**; outfits are owned and equipped per **Pet**; the version 3 migration keeps the **Pet**, its name, progress, and outfits; a save round-trip keeps several **Pets**; an egg can be tapped after a reload.
- **Secondary seam: the DOM/UI layer.** Browser tests cover: the shop offers the capybara egg and buying it shows the egg in the **Room**; the capybara plays through egg, **Hatchling**, and **Grown Pet** beside the kitten; both **Grown Pets** render with their own sprite and name; dropping a **Pet** on the **Wardrobe** opens that **Pet**'s **Closet** and the closet icon is gone; an outfit bought for one **Pet** is not owned by the other; the **Wardrobe** is always present and not in the shop.
- **Asset contract seam.** `test/pet-asset.test.ts` validates the capybara sprite, egg, and **Hatchling** automatically because it iterates over every configured **Pet**.
- **Config shape test.** The config test validates `eggPrice` (a positive number when present) and that a catalog fixture has no price.

## Out of Scope

- Removing a **Pet** (ADR-0010 leaves this to a later feature).
- Breeding, more than two **Pets**, or per-pet gameplay differences.
- Choosing the starting **Pet**.
- Moving the rug's hard-coded position into config.

## Spec delta

Sections of `.scratch/kitten-game-v1/spec.md` this feature changes:

- **Solution**: a second **Pet** can be hatched from a bought egg; grown **Pets** live together.
- **User Stories**: the stories above are appended.
- **Implementation Decisions — Economy**: **Pet** eggs are sold for **Coins**.
- **Implementation Decisions — Closet**: opened by dropping a **Pet** on the **Wardrobe**; outfits are bought per **Pet**.
- **Implementation Decisions — Persistence**: save version 4 with one entry per **Pet**.
- **Out of Scope**: additional **Pet** types are no longer out of scope; breeding stays out of scope.
