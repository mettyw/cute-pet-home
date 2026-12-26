# 03: Baby Stage

**What to build:** The Hatchling stays in its broken shell for 90–120 active-play seconds and shows 2–5 pictogram Bottle Prompts (per-save random count), spaced through the stage. The player drags the free, reusable bottle from the inventory onto the Hatchling to feed it. Growth pauses while a prompt is pending and resumes after feeding; both the feeds and the elapsed time are required. Afterwards the permanent Grown Pet emerges. Nothing bad ever happens from ignoring a prompt or closing the game.

**Blocked by:** 02 (Egg hatching).

**Status:** ready-for-agent

- [ ] Bottle Prompts appear as pictogram thought bubbles, spaced through the Baby Stage
- [ ] The per-save feed count (2–5) and stage duration (90–120s) are drawn once and recorded in the save
- [ ] The bottle is free and reusable, shown in the inventory, and used by dragging it onto the Hatchling
- [ ] Growth pauses while a prompt is pending and resumes after feeding; no progress is ever reset or lost
- [ ] The Hatchling grows up only after both the elapsed time and all feeds are complete
- [ ] Baby-stage timers pause while the page is hidden (active-play time only)
- [ ] Engine tests verify: prompt pausing, feed gating, draw bounds, pause/resume, and no penalty for delayed feeds
