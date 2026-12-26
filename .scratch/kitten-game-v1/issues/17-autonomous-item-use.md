# 17: Kitten occasionally uses a room item on its own

**What to build:** The spec promises the grown kitten sometimes uses a placed item by itself; today it only wanders. Occasionally — only while idle, and with a configurable chance — let the kitten choose a placed item that has an interaction, walk to it, and play with it there. Dragged interactions also place the kitten at the item it was dropped on, so both kinds of interaction look the same. The kitten's own play does not count toward room prompts (prompts are the player's to complete) and awards no coins.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] A grown kitten with a placed interactive item sometimes starts using it without player input
- [ ] It never happens while the kitten is already interacting, and the chance is configurable
- [ ] An engine test covers the trigger: chance met starts it, chance missed or no item does not
- [ ] Any interaction, dragged or autonomous, shows the kitten at the item's spot, ends on its own, and awards no coins

## Comments
