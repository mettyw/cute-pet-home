# 01: One entry per Pet in the engine and the save

**What to build:** Store each **Pet**'s own state — id, name, stage, position, egg and baby progress, moods, and owned and equipped outfits — in `state.pets` instead of single top-level fields, and save it as version 4 with a migration from version 3. Pet rules in the engine take the **Pet** they apply to. The Room, HUD, Closet, and drag controller render and address every **Pet** by its id. The egg tap clock becomes session-only so an egg can be tapped right after a reload.

**Spec:** `.scratch/capybara-pet/spec.md` — **Implementation Decisions** (*Pet state model*, *One growing Pet at a time*, *Persistence*, *Taps after a reload*, *Host motion*), **Testing Decisions**. Spec delta in `.scratch/kitten-game-v1/spec.md`: **Implementation Decisions — Persistence**.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] The engine state and the save hold one entry per **Pet**
- [x] A version 3 save migrates without losing the **Pet**, its name, progress, or outfits; room items stay shared
- [x] An unknown pet id falls back to the starting **Pet** and never duplicates it
- [x] An egg can be tapped right after the game was reloaded
- [x] Room, HUD, Closet, and drag controller work on every **Pet** by id
- [x] Typecheck, unit tests, build, and e2e tests pass

## Comments

- Implementation note (2026-12-28): `EngineState.pets: PetState[]` replaces the single-pet fields; `SaveState` is version 4 with `pets: SavedPet[]` and the migration wraps the version 3 fields into the first entry, moving outfits from `ownedItems` to that **Pet**'s `ownedOutfits`. `createEgg(config, petId)` builds a **Pet** in the egg stage; `tick`, `tapEgg`, `giveBottle`, and every function in `src/engine/pet.ts` take the **Pet**; `growingPet`/`grownPets`/`petById` select Pets. `lastTapAtSeconds` and the mood fields are session-only. The host keeps walk targets, facing, and the walk timer per **Pet**; the Room renders one `pet` element per **Grown Pet** with `data-pet`, the HUD one name chip per **Grown Pet**.
