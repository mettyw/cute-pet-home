# 05: Memory minigame

**What to build:** From the Room, the player can open and play a memory game: eight picture cards forming four kitten-toy pairs, shuffled each round. There is no timer and no penalty for mismatches; cards simply turn back over. Completing all pairs awards exactly one Coin. The minigame is playable at any pet stage.

**Blocked by:** 01 (Game shell: room, save, config).

**Status:** ready-for-agent

- [ ] The memory game opens from the Room and works with touch and mouse
- [ ] Eight cards form four toy pairs, shuffled each round
- [ ] No timer, no mismatch penalty; mismatches just turn back over
- [ ] Completing all pairs awards exactly one Coin regardless of performance
- [ ] The player can return to the Room and replay as often as desired (no caps)
- [ ] Engine tests verify: round completion awards one coin, deck size and pair count come from the config, and replay is unlimited
