# 61: Simpler egg taps, per-tap cracks, and feed-only Baby Stage

**What to build:** Reduce the egg tap range to 3–6, reveal one additional visible crack on every counted egg tap, remove the Baby Stage duration entirely so the Hatchling grows up right after its bottle feeds, and reduce the bottle-feed target range to 2–4.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Shipped config draws 3–6 egg taps and 2–4 bottle feeds, with no Baby Stage duration range
- [x] Each counted egg tap reveals one additional visible crack group
- [x] A freshly hatched Hatchling shows its Bottle Prompt immediately; the prompt stays due until the drawn number of feeds is complete
- [x] The Hatchling grows up right after the final feed, with no elapsed-time requirement or timer
- [x] Existing saves with the removed timer fields still load; pending hatchlings are normalized so they can be fed to grow up
- [x] Engine, config, shop, debug, and end-to-end tests cover the new ranges, per-tap cracks, and feed-only growth

## Comments

Implementation note (2026-12-29): `egg.tapCountRange` is `[3, 6]` and `baby.feedCountRange` is `[2, 4]`. `baby.durationRangeSeconds`, `PetState.babyElapsedSeconds`, and `PetState.babyDurationSeconds` are removed; `createEgg` draws only the tap and feed targets. Hatching sets `babyPromptDue = true`, `giveBottle` increments `babyFeedsDone` and promotes the Hatchling to `grown` on the target feed, and older saves carrying timer fields are normalized on restore. Egg saves drawn above the new tap range are clamped on restore so every remaining tap still adds a crack. The egg SVG is inlined into the Room (like Grown Pet sprites) so the `data-cracks` CSS actually reveals one additional crack group per counted tap. The host assigns a default name when a nameless Hatchling grows via `giveBottle`.

Spec section changed: Implementation Decisions → **Pet stage machine**, **Core state engine as a deep module**, **Active-play time only**, **Configuration**; Testing Decisions; Further Notes; user stories 7, 14, 15.
