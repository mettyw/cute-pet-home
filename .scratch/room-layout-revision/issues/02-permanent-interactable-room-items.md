# 02: Permanent interactable Room Items (wearables still removable)

**What to build:** Interactable Room Items (catalog Room Items with a non-null interaction: sofa, trampoline, swing) become permanent once bought: they stay in the Room and cannot be removed or re-placed. The shop shows owned interactable Room Items as already in the Room with no remove/place action. Older saves that own an interactable Room Item without listing it as placed are repaired by placing it. Wearable outfits keep their per-Pet equip/take-off behavior in the Closet; taking one off leaves it owned and re-wearable.

**Spec:** `.scratch/room-layout-revision/spec.md` — **Problem Statement** (second paragraph), **Solution** (Permanent interactable Room Items), **User Stories** 10, 19, 58–63, **Implementation Decisions** (Permanent interactable Room Items, Config and schema contract), **Testing Decisions** (Permanent interactable Room Item assertions), **Out of Scope**, **Further Notes**.

**Blocked by:** 01 (implement after ticket 01 is merged into the worktree branch; re-read changed source first).

**Status:** done

- [x] Engine refuses to remove interactable Room Items (and fixtures / non-catalog starter items) from the Room; owned interactable items are always placed on load/reload (including older saves with owned-but-unplaced items).
- [x] Shop room-item cards show owned interactable items as already in the Room (new localized `inRoom` text de/en) with a disabled/non-actionable owned state instead of Remove/Place; non-interactable Room Items keep existing place/remove behavior if present.
- [x] Buying an interactable Room Item still deducts coins, records ownership, auto-places it, and it remains in the Room across reloads; no player-facing remove action exists.
- [x] Wearable outfit equip/take-off in the Closet is unchanged; taking off removes it from `equippedOutfits` only and leaves it in `ownedOutfits`, re-wearable for free.
- [x] Unit tests updated/added (`test/shop.test.ts`, engine tests if relevant) and focused e2e coverage updated/added at the existing seam for permanence and outfit take-off; `npm run typecheck`, `npm test`, `npm run build` pass.
- [x] Main game spec sections changed by this ticket (**Room**, **Economy**, **Closet** as needed), GLOSSARY **Room Item** definition, and this ticket flipped to `done` with a short `## Comments` note in the same commit.

## Technical notes

- Work in `.worktrees/room-layout-revision` on `ticket/room-layout-revision`; never edit the main checkout.
- Relevant code: `src/engine/shop.ts` (`removeRoomItem`, `placeRoomItem`, `buyRoomItem`, `equipOutfit`), `src/engine/engine.ts` (`createEngine` restore path / `withFixtures`), `src/ui/catalog.ts` (`setupItemAction`), `src/i18n.ts`, `src/main.ts` catalog callbacks, `test/shop.test.ts`, `test/e2e/game.spec.ts`. Read ticket 01's changes before editing `main.ts`/catalog/tests.
- Add i18n key `inRoom: 'Im Zimmer'` (de) / `'In the room'` (en); keep de/en key tables in sync. For owned interactable items render the existing `catalog-action-${id}` button disabled with that label and no click handler. Owned non-interactable Place/Remove behavior stays for future items.
- `removeRoomItem`: return `false` for fixtures, missing/starter entries, and catalog items with `kind === 'room'` and non-null `interaction`; preserve removal for non-interactable catalog Room Items. Make sure `createEngine` ensures every owned interactable Room Item is present in `placedFurniture` in addition to fixtures (repair old saves without bumping save version for this).
- Keep debug `resetPurchases` resetting purchases (developer-only exception) working; update existing tests that assumed removing furniture (e.g. `test/shop.test.ts` "removing and re-placing", e2e "buying and removing a room item persists across reload") to the new contract.
- Do not change outfit ownership semantics beyond verifying take-off still works; wearable accessories are removed from the Pet (equipped list), never removed from ownership.
- Use TDD (call the `tdd` skill); feature seam is the existing Playwright e2e suite plus existing engine tests.
- Update the main game spec + GLOSSARY in this commit per the spec delta rule and flip this ticket to `done` with an implementation comment.

## Comments

Implemented in the worktree on `ticket/room-layout-revision`. `removeRoomItem` now refuses fixtures, starter furniture, non-catalog decorations and any catalog Room Item with a non-null `interaction`, while non-interactable Room Items keep free remove/place. `createEngine` repairs saves that own an unplaced interactable Room Item on load (without auto-placing removed non-interactable items). `renderCatalog` shows owned interactable items as a disabled localized `inRoom` button (`Im Zimmer` / `In the room`) with no click handler; outfit equip/take-off per Pet and debug purchase reset are unchanged. Updated engine/shop unit tests, replaced the old removal e2e with permanence and old-save repair tests, added non-interactable shop and Closet take-off e2e coverage, and updated the main game spec and GLOSSARY.
