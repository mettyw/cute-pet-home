# 03: Pet Exchange dialogs with QR display and typed codes

**What to build:** The player-facing **Pet Exchange** flow. A **Pet Exchange** entry in the Settings dialog opens a shared-layout dialog offering **Send a Pet** and **Receive a Pet**. Send lists the eligible **Grown Pets** (eggs and **Hatchlings** never appear; the last **Pet** cannot be sent and the screen explains why), shows the chosen **Pet**'s **Exchange Code** as a QR code and as readable text in five groups, and offers a **Thank-you Code** text field with a confirm action; a mismatch or invalid code shows an error and changes nothing, while a match removes the **Pet**, adds the thank-you **Coins**, and reports both. Receive offers a typed code field with confirm; rejections explain whether the code is invalid, unknown to this game version, or a **Pet** already owned, and on success the screen shows the arriving **Pet** and its **Thank-you Code** (the same code string) as a QR code and text. All new text is in German and English, and one focused browser e2e test completes a typed-code exchange between two browser contexts, covering arrival, rejection cases, persistent saves, and the coin bonus. QR encoding uses a small bundled encoder dependency in the UI layer.

**Spec:** `.scratch/pet-exchange/spec.md` — **Implementation Decisions** (*QR display and camera scanning*, *UI*, *Impact analysis*), **Testing Decisions** (Seam 3). Spec delta in `.scratch/kitten-game-v1/spec.md`: **Solution**, **User Stories**, **Testing Decisions**, **Out of Scope**.

**Blocked by:** 02: Exchange Code codec, capacity limits, and Pet Exchange engine rules.

**Status:** ready-for-agent

- [ ] The Settings dialog has a **Pet Exchange** entry that opens the **Pet Exchange** dialog using the shared dialog layout (top-left back button, screen test ids) in both German and English.
- [ ] Send lists only eligible **Grown Pets**; it explains when the player has only one **Pet**; eggs and **Hatchlings** are never listed.
- [ ] Selecting a **Pet** shows its canonical **Exchange Code** as a QR code and as text in five groups, with stable test hooks; the QR encodes the exact canonical string.
- [ ] The send screen has a **Thank-you Code** input, a confirm action, and an inline error for mismatches/invalid codes; success removes the **Pet**, adds `exchange.thankYouCoins` **Coins**, updates the UI, and persists; closing without redeeming changes nothing.
- [ ] The receive screen has a typed code field and confirm action; success adds the **Grown Pet** (visible in the **Room** at the **Hatch Center** with the decoded name and **Coat**, no outfits), reports the arrival, and shows the **Thank-you Code** as a QR code and text; each rejection (invalid code, unknown **Pet Definition**, **Pet Definition** already owned) shows its own message with no state change.
- [ ] All new player-facing text is added to both German and English in the i18n table (key-parity test passes).
- [ ] A focused browser e2e test with two browser contexts and seeded saves performs a full typed-code exchange (read the displayed **Exchange Code** on device A → enter on device B → verify the arriving **Grown Pet** at the **Hatch Center** with its name, **Coat**, grown stage, and no outfits → read the **Thank-you Code** → redeem on device A → verify the **Pet** is gone, **Coins** increased by 3, and both saves persist after reload), and asserts the rejection cases (already-owned **Pet**, last **Pet** not sendable, mistyped code) plus the rendered QR on both code screens.
- [ ] New dependencies are added to the manifest and bundled by the build; the engine stays dependency-free.
- [ ] `docs/specs/pet-exchange.md` and `docs/specs/index.md` are added/updated in the same commit along with the main game spec sections under **Spec delta**.
- [ ] The ticket file's `Status:` flips to `done` with an implementation note under `## Comments` in the same commit, and `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass.

## Comments
