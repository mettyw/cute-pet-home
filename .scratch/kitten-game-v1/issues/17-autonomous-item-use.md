# 17: Kitten occasionally uses a room item on its own

**What to build:** The spec promises the grown kitten sometimes uses a placed item by itself; today it only wanders. Occasionally — only while idle, and with a configurable chance — let the kitten choose a placed item that has an interaction, walk to it, and play with it there. Dragged interactions also place the kitten at the item it was dropped on, so both kinds of interaction look the same. The kitten's own play does not count toward room prompts (prompts are the player's to complete) and awards no coins.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] A grown kitten with a placed interactive item sometimes starts using it without player input
- [x] It never happens while the kitten is already interacting, and the chance is configurable
- [x] An engine test covers the trigger: chance met starts it, chance missed or no item does not
- [x] Any interaction, dragged or autonomous, shows the kitten at the item's spot, ends on its own, and awards no coins

## Comments

## Comments

- Implemented directly: `pet.autonomousInteractionChance` added to the config (shipped 0.25). `pickAutonomousInteraction` picks a placed, owned, interactive item when the chance is met (never while already interacting or outside the grown stage); the frame loop walks the kitten to the item's approach spot (clamped to the floor bounds) and starts the interaction there. `startPetInteraction` now also requires the item to be owned, so unpurchased items can never be interacted with (dragged or autonomous). Autonomous play does not call `recordInteraction`, so it does not complete room prompts and awards no coins. Engine tests cover chance met/missed, no item, unowned item, already interacting, config-driven chance, and end-with-no-coins; an e2e test forces chance 1 and asserts the kitten plays with the trampoline on its own without completing the prompt.
