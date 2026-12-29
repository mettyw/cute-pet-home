# 05: Final review fixes for Pet Exchange

**What to build:** Close the findings from the final review of the merged Pet Exchange feature. Default names in config must normalise to a non-empty **Pet Name**, and a **Grown Pet** that cannot be encoded is never listed as sendable. Opening Settings while a camera scan is active must reset the exchange scanner controls instead of leaving a dead panel. Browser migration tests assert the v6 → v7 saved name normalisation they claim to cover.

**Spec:** `.scratch/pet-exchange/spec.md` — **Implementation Decisions** (*Pet Name rule and save v7*, *Engine rules*), **Testing Decisions** (Seam 2, Seam 3). Spec delta in `.scratch/kitten-game-v1/spec.md`: none (the browser migration claim is now tested as written).

**Blocked by:** 04: Camera QR scanning for Exchange Codes and Thank-you Codes.

**Status:** done

- [x] The config shape test requires every configured `defaultNames` entry to normalise to a non-empty **Pet Name**, and the Adding a Pet guide states this contract.
- [x] Send eligibility requires the **Grown Pet** to be encodable; a nameless or otherwise unencodable **Grown Pet** is not listed and cannot crash the send flow.
- [x] Stopping the scanner from outside the exchange screen (opening Settings during an active scan) releases the camera and resets the scanner panel/scan button so the exchange screen stays usable.
- [x] Browser migration tests assert migrated saved **Pet** names (lowercased in v6 → v7, empty names preserved).
- [x] `docs/specs/pet-exchange.md`, `docs/agents/adding-a-pet.md`, and `.scratch/pet-exchange/spec.md` are updated in the same commit.
- [x] The ticket file's `Status:` flips to `done` with an implementation note under `## Comments` in the same commit, and `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass.

## Comments

- 2026-12-29: Fixed all final-review findings. `sendablePets(state, config)` / `canSendPet(state, config, petId)` now filter out **Grown Pets** that fail `encodeExchangeCode` (such as a nameless Pet from a malformed default-name config), and the config shape test enforces that every `defaultNames` entry normalises to a non-empty **Pet Name** (documented in the Adding a Pet guide and Pet Exchange specs). `stopExchangeScanner` now invokes a registered UI reset callback so stopping from `openSettings` clears the scanner panel and restores the scan action. Added an e2e test for Settings interrupting an active scan and migrated-name assertions to the v4/v5 browser migration tests. Verified `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e`.
