# 16: Item-interaction duration comes from the gameplay config

**What to build:** How long the kitten plays with a room item is hardcoded in the engine, while the spec puts every gameplay number in the gameplay config. Add the interaction duration to the pet section of the gameplay config and read it from there; the shipped config keeps today's two-second behavior.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] The interaction duration is read from the gameplay config
- [x] An engine test shows that changing the config value changes the interaction window
- [x] The shipped config keeps the current two-second duration

## Comments

- Implemented in `9d9e1d7` (subagent fix, reviewed directly): `interactionSeconds` added to the pet section of the Config type and the shipped config (value 2, preserving today's behavior); `startPetInteraction` reads it instead of the hardcoded 2. Two new engine tests prove the window follows the config value (active at t=3, ended by t=5 with `interactionSeconds: 5`). Merged as `ec852f5`.
