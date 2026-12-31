# 05: Final documentation and spec consistency pass for duplicate Pets

**What to build:** Do a final consistency pass over living documentation and ADRs for the removed one-of-each-Pet rule and the new unique **Pet ID** identity. Search `GLOSSARY.md`, `docs/`, and `.scratch/duplicate-pets/spec.md` for stale one-of-each/owned/uniqueness claims and update them so they match the implemented behavior: **Pet ID**, **Pet Definition** (eggs always available when priced, not once-only), **Pet Exchange**, **Coat** per individual; `docs/architecture.md` (data model, save version 9, migration chain, module responsibilities, ADR summary, Pet Exchange receive/send/redeem); `docs/specs/economy-catalog.md`, `docs/specs/pet-exchange.md`, `docs/specs/persistence-save.md`, `docs/specs/pet-coats.md`, `docs/specs/game-overview.md`, `docs/agents/adding-a-pet.md`; ADR-0010/0013/0016 status/consequences. Add or amend an ADR recording multiple Pets per Pet Definition and Pet ID identity if not already created. Ensure no code/config/asset behavior changes are introduced beyond fixes needed to keep documentation examples accurate, and run the full test suite. Also ensure each ticket's committed implementation note and spec delta are present when closed by the merger/integration process.

**Spec:** `.scratch/duplicate-pets/spec.md` — **Implementation Decisions → Localization and documentation**, **Spec delta**, **Further Notes**. Spec delta: final living-doc and ADR consistency.

**Blocked by:** 02 and 03 (and ticket 01);

**Status:** done


## Comments

Implemented on `ticket/dup-05`. Final documentation sweep for duplicate Pets and unique **Pet ID** identity: added `docs/adr/0020-pet-id-identity-and-duplicate-pets.md` recording the **Pet ID**/`definitionId` split, monotonic `nextPetId`, save v9 duplicate-preserving migration, any-number-per-definition rule, reusable Exchange Codes, and amendments to ADR-0010/0013/0016; updated the architecture ADR summary/table and **Pet ID**/Pet Exchange notes; fixed the remaining `one of each Pet` reference in the Pet Exchange spec header; added ADR-0020 references to economy-catalog, pet-coats, persistence-save, and pet-exchange; refined glossary **Pet Definition**/**Pet Exchange** wording; noted duplicate **Pets** and **Pet ID** identity in `docs/specs/game-overview.md`; marked `.scratch/duplicate-pets/spec.md` implemented. Verified no stale one-of-each/owned-egg/uniqueness claims remain outside intentional historical/amendment notes. `npm run test:all`: typecheck, 468 unit tests, build pass; 224/225 e2e passed with the same pre-existing timing-sensitive `touch dragging follows the pointer and drop moves the kitten` flake reproduced on baseline main (unrelated to this docs-only ticket).
