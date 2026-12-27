# 23: Layout and constraint scheme; restrict pet movement to the floor area

**What to build:** Introduce a layout and constraint scheme in a design document for the gfx designers, documenting the room's wall/floor areas, the walkable floor region, and how positioned elements (furniture, pet, prompts) relate to it. Then implement the first part of that scheme: restrict the grown pet's movement area to the actual floor area instead of the whole room, so the kitten never wanders onto the wall.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Design document added (e.g. `docs/`) describing the layout and constraint scheme: wall vs. floor regions, the walkable floor bounds in room percentage coordinates, and how furniture/pet/prompt positioning relates to the scheme, for use by gfx designers
- [ ] Pet wander targets and movement clamped to the floor area only (the kitten never wanders onto the wall)
- [ ] Existing `ROOM_MIN_X`/`ROOM_MAX_X`/`ROOM_MIN_Y`/`ROOM_MAX_Y` bounds updated or replaced to reflect the floor region
- [ ] Engine tests cover that wander targets and movement stay within the floor bounds
- [ ] Build and existing test suite pass with no regressions

## Comments
