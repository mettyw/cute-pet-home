# 16: Item-interaction duration comes from the gameplay config

**What to build:** How long the kitten plays with a room item is hardcoded in the engine, while the spec puts every gameplay number in the gameplay config. Add the interaction duration to the pet section of the gameplay config and read it from there; the shipped config keeps today's two-second behavior.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] The interaction duration is read from the gameplay config
- [ ] An engine test shows that changing the config value changes the interaction window
- [ ] The shipped config keeps the current two-second duration

## Comments
