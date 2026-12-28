# 02: Egg hatching

**What to build:** The player taps the Starter Egg and cracks appear, with short cute animations between taps. Hatching takes a total of 30–60 active-play seconds with a per-save random draw of 6–12 deliberate taps; rapid tapping does not speed it up, and the egg hatches by itself once its time is up. The Hatchling appears sitting in its broken shell.

**Blocked by:** 01 (Game shell: room, save, config).

**Status:** done

- [x] Tapping the egg shows progressive cracks with short animations between taps
- [x] The per-save random draws (total duration 30–60s, tap count 6–12) are recorded in the save so a reload does not redraw them
- [x] Rapid tapping does not accelerate hatching; only deliberate taps count
- [x] The egg auto-hatches when its duration elapses, so the player can never get stuck
- [x] Egg-stage progress pauses while the page is hidden and resumes when visible (active-play time only)
- [x] On hatch, the Hatchling is shown sitting in its broken shell
- [x] Engine tests verify: draws within configured bounds, rapid-tap immunity, auto-hatch at duration end, pause/resume, and that changing the config ranges changes behavior

- Update: the egg now waits for its taps — it hatches only when both the duration elapsed and all deliberate taps are done. A thinking bubble tells the player to tap the egg and hides once the tap target is reached.
