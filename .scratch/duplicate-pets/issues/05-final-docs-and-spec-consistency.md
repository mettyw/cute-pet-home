# 05: Final documentation and spec consistency pass for duplicate Pets

**What to build:** Do a final consistency pass over living documentation and ADRs for the removed one-of-each-Pet rule and the new unique **Pet ID** identity. Search `GLOSSARY.md`, `docs/`, and `.scratch/duplicate-pets/spec.md` for stale one-of-each/owned/uniqueness claims and update them so they match the implemented behavior: **Pet ID**, **Pet Definition** (eggs always available when priced, not once-only), **Pet Exchange**, **Coat** per individual; `docs/architecture.md` (data model, save version 9, migration chain, module responsibilities, ADR summary, Pet Exchange receive/send/redeem); `docs/specs/economy-catalog.md`, `docs/specs/pet-exchange.md`, `docs/specs/persistence-save.md`, `docs/specs/pet-coats.md`, `docs/specs/game-overview.md`, `docs/agents/adding-a-pet.md`; ADR-0010/0013/0016 status/consequences. Add or amend an ADR recording multiple Pets per Pet Definition and Pet ID identity if not already created. Ensure no code/config/asset behavior changes are introduced beyond fixes needed to keep documentation examples accurate, and run the full test suite. Also ensure each ticket's committed implementation note and spec delta are present when closed by the merger/integration process.

**Spec:** `.scratch/duplicate-pets/spec.md` — **Implementation Decisions → Localization and documentation**, **Spec delta**, **Further Notes**. Spec delta: final living-doc and ADR consistency.

**Blocked by:** 02 and 03 (and ticket 01);

**Status:** ready-for-agent
