# 11: End-to-end verification

**What to build:** A full playthrough of the game in a real browser, verified end to end: a fresh save hatches the egg, feeds the Hatchling, reaches the Grown Pet, plays both minigames, buys and removes a Room Item, equips a Closet outfit, completes a Room Prompt, and everything survives a reload. Both the portrait phone layout and the desktop layout are checked.

**Blocked by:** 01, 02, 03, 04, 05, 06, 07, 08, 09, 10 (all feature tickets).

**Status:** ready-for-agent

- [ ] Browser end-to-end test: fresh save → tap egg → hatch → feed all Bottle Prompts → grown kitten wanders
- [ ] Browser end-to-end test: complete each minigame once; the coin balance increases by one per completion
- [ ] Browser end-to-end test: buy a Room Item, see it auto-placed, remove it, reload and confirm ownership persisted
- [ ] Browser end-to-end test: buy and equip sunglasses in the Closet; the kitten wears them in the Room after reload
- [ ] Browser end-to-end test: complete a Room Prompt and see the celebration
- [ ] Manual/visual check: portrait phone layout and desktop layout both look right; no console errors
- [ ] The full automated suite (engine + browser) passes from one command
