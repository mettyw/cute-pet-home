# 01: Pet name rule and save v7 migration

**What to build:** Every **Pet Name** is 1–16 lowercase letters `a–z`, stored lowercase and rendered with its first letter capitalised everywhere the name appears. The rename prompt and default-name assignment normalise input to that rule (lowercase, umlauts spelled out, other non-letters dropped, truncated to 16; empty input leaves the name unchanged, and a nameless **Pet** falls back to the species default). Existing version 6 saves migrate once to version 7, normalising every non-empty saved **Pet** name and falling back to the **Pet Definition**'s first default name when nothing remains; unnamed eggs and **Hatchlings** stay unnamed and every other field is untouched. The save is written as version 7. This ticket lands the global name invariant that every **Grown Pet** must satisfy before it can be encoded in an **Exchange Code**.

**Spec:** `.scratch/pet-exchange/spec.md` — **Implementation Decisions** (*Domain terms*, *Pet Name rule and save v7*, *Impact analysis*), **Testing Decisions** (Seam 1). Spec delta in `.scratch/kitten-game-v1/spec.md`: **Implementation Decisions — Persistence**, **Implementation Decisions — Domain language**.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] A **Pet Name** is 1–16 letters `a–z`, stored lowercase, and displayed with only its first letter capitalised everywhere a name is shown (HUD, **Closet** title, prompts, messages).
- [ ] Renaming normalises input (lowercase, `ä→ae`, `ö→oe`, `ü→ue`, `ß→ss`, drop remaining characters outside `a–z`, truncate to 16) and leaves the name unchanged when nothing remains; cancelling or empty input keeps the old name.
- [ ] Default names assigned to a **Pet** are stored in normalised lowercase form (configured display strings stay human-readable); the unnamed egg/**Hatchling** state is unchanged.
- [ ] Save version is 7 and `toSave` writes it; a v6 save migrates to v7 by normalising every non-empty saved **Pet** name and using the **Pet Definition**'s first default name (lowercase) when normalisation leaves nothing, leaving empty names empty and every other field untouched; v1–v5 saves still chain through; unknown future versions are still rejected and corrupt saves still return null.
- [ ] The **Pet Name** entry in `GLOSSARY.md` matches the implemented rule (already recorded), and the main game spec sections listed under **Spec delta** are updated in the same commit.
- [ ] Unit tests cover rename normalisation (umlauts, uppercase, symbols/digits, truncation, empty input), display capitalisation, default-name normalisation, and the v6 → v7 migration including fallback, empty names, untouched fields, older chain, and unknown-version rejection; existing fixtures and assertions for the save version and stored names are updated deliberately.
- [ ] The ticket file's `Status:` flips to `done` with an implementation note under `## Comments` in the same commit, and `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass.

## Comments
