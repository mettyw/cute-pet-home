# 06: Toy-hunt minigame

**What to build:** From the Room, the player can play a hidden-toy hunt: a cozy illustration contains five hidden toys, with pictogram clues showing what to find. Tapping/clicking a found toy marks it; there is no timer and no penalty for wrong taps. Finding all five awards exactly one Coin. Toy positions vary between rounds.

**Blocked by:** 05 (Memory minigame) — reuses the established minigame round/reward pattern.

**Status:** done

- [x] The hunt opens from the Room and works with touch and mouse
- [x] Five hidden toys are placed in a cozy illustration, positions varied per round
- [x] Pictogram clues show which toys to find
- [x] No timer, no wrong-tap penalty
- [x] Finding all toys awards exactly one Coin regardless of performance
- [x] Engine tests verify: completion awards one coin, toy count and placement come from the config, and positions change between rounds
