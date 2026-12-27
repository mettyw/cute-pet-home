# 23: Layout and constraint scheme; restrict pet movement to the floor area

**What to build:** Introduce a layout and constraint scheme in a design document for the gfx designers, documenting the room's wall/floor areas, the walkable floor region, and how positioned elements (furniture, pet, prompts) relate to it. Then implement the first part of that scheme: restrict the grown pet's movement area to the actual floor area instead of the whole room, so the kitten never wanders onto the wall.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Design document added (e.g. `docs/`) describing the layout and constraint scheme: wall vs. floor regions, the walkable floor bounds in room percentage coordinates, and how furniture/pet/prompt positioning relates to the scheme, for use by gfx designers
- [x] Pet wander targets and movement clamped to the floor area only (the kitten never wanders onto the wall)
- [x] Existing `ROOM_MIN_X`/`ROOM_MAX_X`/`ROOM_MIN_Y`/`ROOM_MAX_Y` bounds updated or replaced to reflect the floor region
- [x] Engine tests cover that wander targets and movement stay within the floor bounds
- [x] Build and existing test suite pass with no regressions

## Comments

- Implemented in `ca5bcf4` + review fix `40682ef` (subagent fix, reviewed directly): floor region derived from `public/assets/room.svg` (floor rect y=434–600 px → 72.33–100% room Y); `docs/layout-scheme.md` documents the wall/floor regions, bounds, and element positioning for gfx designers.
- Review finding fixed by the coordinator: the bounds are for the sprite's center (wrapper is `translate(-50%, -50%)`, 22% wide), so the raw floor edges (X 0–100, Y 72–100) clipped half the kitten outside the room at the extremes. Final bounds inset by the half-extent: X 12–88, Y 78–92. `movePetToward` clamps to them (also recovers stale out-of-bounds saves). 4 new engine tests; 94 engine + 13 e2e green. Merged as `0507f2f`.
