# Spec: Pet exchange — move a Grown Pet between devices with an Exchange Code

**Status:** implemented

> A **Pet Exchange** moves one **Grown Pet** from one device's save to another's using a
> self-contained **Exchange Code**, shown as a QR code whose content is a game link built
> from the current page URL (`?exchange=<code>`), so a normal QR
> scanner opens the game and receives the **Pet** directly. No server or account is
> involved. The sending device removes the **Pet** and collects a
> small thank-you bonus only when it redeems the **Thank-you Code** the receiving device
> shows after receiving it. This follows ADR-0002 (config-driven content), ADR-0006
> (versioned save migration), ADR-0007 (i18n), ADR-0010 (one of each **Pet**), ADR-0011
> (per-**Pet** outfits), ADR-0013 (random starting **Pet**), and ADR-0016
> (self-contained exchange codes and the thank-you handshake). Every ticket that changes
> behaviour must name the spec section it changes and ship the spec update in the same
> commit (see `docs/agents/issue-tracker.md`). The main game spec is
> `.scratch/kitten-game-v1/spec.md`; the sections it changes are listed under
> **Spec delta** below.

## Problem Statement

A child's **Pet** lives in one browser's `localStorage` on one device. There is no
account, no cloud sync, and no way to move a **Pet** to another device (a second tablet,
a parent's phone, a new phone). The game explicitly has no server and no server-backed
share links, and the player should not need one: one **Pet** should be handed over
directly between two devices, even without a network connection, while the two devices
are in the same room. The send QR still encodes a game link built client-side from the
current page URL with the self-contained code, so a normal phone QR scanner can open the
game and receive the **Pet** directly.

## Solution

A **Pet Exchange** is a one-way move of one **Grown Pet** between two devices:

- **Send** on the sending device. Settings directly offers **Send a Pet** and
  **Receive a Pet**; choosing Send opens the pet chooser. The player picks one eligible
  **Grown Pet** (an egg or **Hatchling** cannot travel, and the last remaining **Pet**
  cannot be sent), shown with the Pet itself in the chooser. The device shows an
  **Exchange Code** as a QR code encoding a game link to the current page URL with
  `?exchange=<code>`. Nothing has left the device yet.
- **Receive** on the receiving device. The player either opens the game link with a
  normal QR scanner, which launches the game and receives the **Pet** directly, or opens
  the same flow and scans the QR code with the in-game camera (the code entry form stays
  in the DOM but hidden). The game validates the code against its
  own config and rejects it if the code is malformed or unsupported, or if the device
  already owns a **Pet** of that **Pet Definition** in any stage. On success, the **Pet**
  arrives as a **Grown Pet** at the **Hatch Center** with the same **Pet Definition**,
  **Coat**, and name, with no outfits. The receiving device then shows the **Thank-you
  Code** (the same code string) as a QR code; when receiving through a link, that
  received screen is shown directly.
- **Redeem** on the sending device. While the **Exchange Code** for that **Pet** is still
  on screen, the sending device scans the **Thank-you Code**. If it matches
  exactly, the **Pet** leaves the sending device and a small thank-you bonus (3 **Coins**)
  is added, atomically. If the sender never redeems, the **Pet** stays on the sending
  device as well (the protocol is cooperative; nothing is lost if a scan fails).

The **Exchange Code** is a versioned, fixed-length alphanumeric string over `0-9 A-Z` with
`-` group separators: 25 base-36 characters grouped as five groups of five (29 characters
with separators), carrying a version, the **Pet Definition** index, five base-8 colour
digits (palette, pattern, and three reserved digits for a later fixed-choice colour
picker), a 16-letter name field, and a 3-character checksum. It fits within 240 bits and
is not itself a URL, so no server, account, or expiry exists; the send QR wraps it in a
client-built game link that carries the code in its `exchange` query parameter.

**Pet Names** get one global rule so every name fits the code: 1–16 letters `a–z`, stored
lowercase and rendered with the first letter capitalised. Existing saves migrate once to
save version 7 to enforce that rule.

## User Stories

1. As a player, I want to send one of my **Grown Pets** to another device, so that I can keep playing with that **Pet** there.
2. As a player, I want to choose which **Grown Pet** to send when I have several, so that only the chosen **Pet** leaves.
3. As a player, I want to see my **Pet**'s **Exchange Code** as a QR code that is a link to the game, so that the other device can scan it with a normal camera or the in-game scanner and receive the **Pet**.
4. As a player, I want the send chooser to show each **Pet** itself, so that I recognise which **Pet** I am sending.
5. As a player, I want the arriving **Pet** to keep its animal kind, **Coat**, and name, so that it is recognisably the same **Pet**.
6. As a player, I want the arriving **Pet** to appear at the center of the **Room** as a **Grown Pet**, so that I find it immediately.
7. As a player, I want the sent **Pet**'s outfits to stay on the sending device, so that outfits remain owned per device and no free outfits travel.
8. As a player, I want a received **Pet** to have no outfits, so that the **Closet** starts fresh on the new device.
9. As a player, I want the game to refuse a **Pet** I already own (in any stage) with a clear explanation, so that duplicates and accidental losses never happen.
10. As a player, I want the game to reject malformed, mistyped, or unsupported codes with an explanation, so that nothing changes by accident.
11. As a player, I want the **Pet** to stay on my sending device until the exchange is confirmed by the **Thank-you Code**, so that a failed scan or a change of mind never loses my **Pet**.
12. As a player, I want to scan the **Thank-you Code** shown on the receiving device, so that the exchange completes.
13. As a player, I want the **Pet** to leave and the thank-you **Coins** to arrive in one step, so that the game never ends up half-finished.
14. As a player, I want a thank-you bonus of **Coins** for sending a **Pet**, so that handing a **Pet** over feels rewarding.
15. As a player, I want the same **Thank-you Code** to work only once, so that the bonus cannot be farmed.
16. As a player, I want my last remaining **Pet** to be protected from sending, so that my **Room** is never empty.
17. As a player, I want eggs and **Hatchlings** to stay home, so that only **Grown Pets** travel.
18. As a player, I want the exchange screens in my language (German or English), so that I understand every step and error.
19. As a player, I want a clear message when the camera is unavailable or permission is denied, so that I understand why scanning cannot start.
20. As a player, I want the camera to stop when I leave the scanner or close the dialog, so that it does not keep running in the background.
21. As a player, I want **Pet Names** to be short lowercase letters shown with a capital first letter, so that they are easy to read, easy to type, and always fit the code.
22. As a player, I want to rename a **Pet** with the same rule, so that every **Grown Pet** stays sendable.
23. As a player with an existing save, I want my **Pets**' names converted once to the new rule, so that nothing breaks or is lost after the update.
24. As a player, I want my renamed **Pets** to keep a usable name, falling back to the species default when nothing remains, so that no **Pet** is left nameless.
25. As a player, I want receiving a **Pet** to leave the rest of my save untouched, so that my **Coins**, **Room Items**, other **Pets**, and progress remain as they were.
26. As a player, I want a received **Pet** to keep its saved **Coat** exactly, so that it never looks different on the new device.
27. As a developer, I want the **Exchange Code** to be a versioned, fixed-length, self-contained string, so that QR display, camera scanning, and code input share one format and a future format can bump the version.
28. As a developer, I want the code to use only `0-9 A-Z` with `-` group separators, so that it fits QR alphanumeric mode and is easy to read and type.
29. As a developer, I want the code to stay within 240 bits, so that QR codes stay small and scannable.
30. As a developer, I want the packed payload to hold a version, a **Pet Definition** index, five base-8 colour digits, a 16-letter name, and a 3-character checksum, so that at least 100 **Pets** and 5 colour choices with 8 possibilities each fit with room to spare.
31. As a developer, I want the three reserved colour digits to wait for a future fixed-choice colour picker, so that the code version need not change for it.
32. As a developer, I want a 3-character checksum to reject typos in entered codes, so that mistyped codes are caught before a **Pet** is created.
33. As a developer, I want code input normalised (case, whitespace, separators) and validated against the device's config, so that code input and QR scans behave identically.
34. As a developer, I want to reject a code whose **Pet Definition** index, palette index, or pattern index is outside the receiving device's config, so that mismatched game versions fail safely.
35. As a developer, I want the codec and exchange rules in the pure engine, so that every boundary and rejection is unit-testable without a DOM.
36. As a developer, I want only one **Pet** per exchange, so that the code, state changes, and errors stay simple.
37. As a developer, I want the thank-you bonus in config (`exchange.thankYouCoins`), so that balance changes are content.
38. As a developer, I want coat capacity caps in the config shape test (at most 100 **Pet Definitions**, at most 8 palettes and 8 patterns per definition), so that the code format can never be outgrown silently.
39. As a developer, I want the **Pet Name** rule enforced by a save migration and by assignment/rename, so that every **Grown Pet** is always encodable.
40. As a developer, I want the QR encoder and camera decoder in small bundled UI adapters, so that the engine keeps zero runtime dependencies.
41. As a developer, I want browser e2e coverage of a complete exchange with codes between two browser contexts, so that the flow is proven end to end without needing a camera.
42. As a developer, I want the camera scanner to use `BarcodeDetector` where available and a bundled decoder otherwise, so that scanning works across browsers.
43. As a developer, I want existing fixtures and tests updated deliberately for save version 7, config fixtures, and name rules, so that the suite stays deterministic and green.
44. As a player, I want opening an **Exchange Code** link to start the game with the received **Grown Pet** already in my save, so that scanning with a normal QR scanner needs no extra setup.
45. As a developer, I want the **Exchange Code** link built at runtime from the current page URL, so that it works wherever the game is served (origin and base path) without configuration.
46. As a player, I want the Send and Receive actions directly in Settings, so that I skip an extra selection dialog.
47. As a player, I want the top-left back button to move one step back in the exchange flow, so that I do not need a separate back-to-choices button.
48. As a player, I want the exchange code shown only as a QR code, without a text box displaying the code, so that the screen stays simple.

## Implementation Decisions

### Domain terms

- **Pet Exchange**, **Exchange Code**, **Thank-you Code**, and **Pet Name** are defined in `GLOSSARY.md`.
- Avoid "share link", "swap", "trade", and "export/import" in code, UI text, and docs; the feature is a one-way **Pet Exchange**.

### Pet Name rule and save v7

- **Name shape.** A **Pet Name** is 1–16 letters from `a–z` (no spaces, digits, umlauts, or punctuation). It is stored lowercase and rendered with only its first letter capitalised (`mimi` → "Mimi") everywhere a name is shown (Wardrobe name label, **Closet** title, prompts, exchange screens).
- **Assignment and rename.** Input is normalised on entry: lowercase; `ä→ae`, `ö→oe`, `ü→ue`, `ß→ss`; drop every remaining character not in `a–z`; truncate to 16. If the normalised result is non-empty it becomes the name; if it is empty, an existing name stays unchanged and a nameless **Pet** gets its default name. Cancelling the rename prompt changes nothing.
- **Default names.** Configured `defaultNames` stay human-readable display strings and must each normalise to a non-empty **Pet Name** (the config shape test enforces this); when a default name is assigned to a **Pet**, it is stored in the same normalised lowercase form.
- **Unnamed progress stages.** Eggs and **Hatchlings** may keep an empty name until they are named as **Grown Pets**, as today.
- **Migration to version 7.** The save version becomes 7. A v6 save migrates once: each saved **Pet** with a non-empty name is normalised with the rule above; if normalisation leaves nothing, it receives the **Pet Definition**'s first default name (lowercase). A saved **Pet** with an empty name stays empty. All other fields are untouched. The v1→v2→…→v6 chain continues to v7; unknown future versions are still rejected and corrupt saves still return null.
- **Round-trip.** Every stored name of a **Grown Pet** fits the name field of the **Exchange Code** with no further conversion.

### Exchange Code format (version 1)

- **Alphabet and grouping.** The canonical code is 25 base-36 characters from `0-9 A-Z`, zero-padded, displayed as five groups of five separated by four `-` signs: `XXXXX-XXXXX-XXXXX-XXXXX-XXXXX` — 29 characters in total. On the send screen the QR encodes a game link built at runtime from the current page URL (origin and base path preserved, existing query and hash dropped) with the canonical code in the `exchange` query parameter (`<page URL>?exchange=<code>`). The **Thank-you Code** QR encodes the canonical string itself.
- **Size budget.** 25 base-36 characters carry at most 25 × log2(36) ≈ 129.3 bits. The packed payload below uses ≈ 127.3 bits, so the code always fits in 25 characters and stays inside the 240-bit (30-byte) ceiling.
- **Packed payload.** The 25 characters are the base-36 representation of one big integer packing these fields, in order, as a mixed-radix number (leading zeros preserved):

| Field | Values | Notes |
|-------|--------|-------|
| Version | 0–1295 (two base-36 digits' worth) | Version 1 is this schema |
| Pet Definition index | 0–1295 (two base-36 digits' worth) | Zero-based index into `pets.list`; config is capped at 100 definitions |
| Colours | 0–32767 (five base-8 digits) | Digit 1 = palette index (0–7), digit 2 = pattern index (0–7), digits 3–5 reserved and `000` in version 1 |
| Name | 16 letter slots, each a `a–z` letter or trailing padding | Encodes a 1–16 letter name; padding may only follow the last letter, never appear before one, and at least one letter must exist |
| Checksum | 0–46655 (three base-36 digits, least significant) | Polynomial rolling hash over the 22 data characters: `h = (h × 37 + character value) mod 36³`, written as three zero-padded base-36 digits |

- **Capacity.** The field ranges give room for up to 1296 **Pet Definitions** in the format and at least 8 palettes × 8 patterns plus three reserved future colour choices; the shipped config cap (below) is 100 **Pet Definitions**. Five base-8 colour digits reserve the future fixed-choice colour picker without a format change.
- **Checksum purpose.** The 3-character checksum is a polynomial rolling hash over the 22 data characters (the packed fields: version, Pet Definition index, colours, name). Because 37 is coprime to 36, changing any single data character changes the checksum, and any mistyped checksum character is caught; a malformed code never changes state.
- **Decoding validation.** Decode rejects, with no state change: wrong length or characters; bad checksum; unsupported version; reserved colour digits other than `000`; **Pet Definition** index outside the device's `pets.list`; palette index ≥ the definition's palette count; pattern index ≥ the definition's pattern count; empty name or misplaced padding.
- **Code input.** The code input path first extracts the `exchange` query parameter when the input is a game link, then normalises by trimming, uppercasing, ignoring whitespace, and removing all `-` separators; the remaining string must be exactly 25 characters of `0-9 A-Z`. QR scans, deep links, and code input then share one decode path. The Receive and Send screens keep their code entry forms in the DOM but hidden from players, so scanning or opening a link is the visible way to supply a code while the code path stays functional for a later typed-entry offer.
- **Coat capacity limits.** Config is capped so the code format can never be outgrown silently: `pets.list` holds at most 100 **Pet Definitions**; every **Pet Definition** declares at most 8 palettes and at most 8 patterns. The config shape test enforces both caps (in addition to the existing minimum/duplicate/`plain` rules), and `docs/specs/pet-coats.md` and `docs/agents/adding-a-pet.md` state them.
- **Format stability.** The version field is the first thing decoded; future code layouts bump the version. Version 1 decoders reject unknown versions with a "needs a newer game" explanation.

### Engine rules

The engine owns the codec and all exchange state changes; the UI only renders and calls engine functions.

- **Send eligibility.** Only an encodable **Grown Pet** can be sent, and only when at least one other **Pet** remains in the save (the last **Pet** can never be sent). Eggs and **Hatchlings** are not eligible.
- **Showing the code.** Opening the send screen computes the **Exchange Code** from the chosen **Pet**'s **Pet Definition** id, **Coat**, and name, and holds it fixed while that screen is open. Showing the code changes no state.
- **Receiving.** Decoding the code (raw code or game link) yields the **Pet Definition**, **Coat** (palette + pattern resolved through the device's own config), and name. Receiving is rejected when the device has no such **Pet Definition** or already owns a **Pet** of that **Pet Definition** in any stage (egg, **Hatchling**, or **Grown Pet**). On success it creates one **Grown Pet** with:
  - the decoded **Pet Definition** id, name, and **Coat**;
  - position at the **Hatch Center** start spot (center-relative x 0, y 60) — the center of the **Room**;
  - fresh session fields (moods, tap clock, reactions), zeroed egg/baby progress values, and empty `ownedOutfits` / `equippedOutfits`.
  - Nothing else changes in the receiver's save (**Coins**, cookies, **Room Items**, other **Pets**, prompts, and interactions stay as they were). Receiving a **Grown Pet** is allowed while the receiver is raising an egg or **Hatchling**; the one-growing-at-a-time rule is unaffected.
- **Redeeming the Thank-you Code.** While the send screen for a **Pet** is open, the sender supplies a code (scan or hidden code input, normalised the same way). Redemption is accepted only when the normalised code equals the **Exchange Code** held for that open send screen, that **Pet** still exists, and at least one other **Pet** remains. On success, atomically in one engine call: the **Pet** is removed from the save (its outfits stay behind and vanish with it) and `config.exchange.thankYouCoins` **Coins** are added. The result is persisted once. Mismatch, a missing or stale **Pet**, or a reused code leave the state unchanged and show an error. The same code can never be redeemed twice, because the **Pet** is gone.
- **Cooperative protocol.** The sender keeps the **Pet** until it redeems the **Thank-you Code**. If it never does, both devices have the **Pet**; nothing is destroyed by a failed scan or a closed dialog. There is no server, no acknowledgement, and no expiry.
- **Config.** `Config` gains `exchange: { thankYouCoins: number }`; the shipped config sets `thankYouCoins: 3` (ADR-0002).

### QR display and camera scanning

- **QR display.** On the send screen the QR encodes the absolute game link built from the current page URL (`window.location`) with the canonical code in the `exchange` query parameter, so a normal QR scanner opens the game with the code. On the receiving device's **Thank-you Code** screen the QR encodes the canonical code string. A small bundled QR encoder library provides the QR matrix/image; rendering stays in the UI layer, and the link helper lives in the pure engine with no server dependency.
- **Deep link.** On startup the game reads the `exchange` query parameter, immediately removes it from the address bar (`history.replaceState`) so reloads do not repeat the receipt, and feeds the value through the same receive path as a scan or code entry. On success the save is persisted and the received screen (arrival notice, **Thank-you Code** QR, Done) opens directly; on rejection the Receive screen opens with the matching localised error.
- **Camera scanning.** The scanner uses `getUserMedia` (rear camera preferred where the device exposes camera choice) and reads frames from a `<video>` element. Where `BarcodeDetector` supports `qr_code`, it is the fast path; otherwise the small bundled `jsqr` decoder decodes frames. The camera stream starts only when the player activates scanning and stops when scanning stops, the dialog closes, or the flow completes. Pointing the camera at a QR code and decoding it yields a raw code or a game link, both feeding the same normalised decode path as the code input path.
- **Camera fallback.** If the browser has no camera APIs, permission is denied, no camera is present, or the camera cannot be started, the scanner explains this in the player's language; the hidden code entry form stays in the DOM and functional. Devices without a camera therefore cannot complete an exchange in the current UI; the hidden code path is retained for a later typed-entry offer.
- **Dependencies.** This adds the project's first runtime dependencies: a QR encoder and a QR decoder, both small and dependency-free, confined to UI adapters so the engine remains pure and dependency-free.

### UI

- **Entry point.** The Settings dialog directly shows the **Send a Pet** and **Receive a Pet** actions, skipping the old secondary Pet Exchange selection dialog (there is no Pet Exchange menu button or menu screen). Each action opens the exchange dialog using the shared dialog layout (`docs/ui-style-guide.md`) with the top-left back button and a screen-specific test id.
- **Back navigation.** The top-left back button (`leave-exchange`) replaces the old bottom "Back to choices" button: from the code screen it returns to the Pet chooser; from the chooser, Receive, or received screen it returns to Settings (or closes to the Room when the exchange was opened from a game link). Its accessible label/tooltip matches the destination (`exchangeBackToChooser`, `exchangeBackToSettings`, or `backToRoom`). Escape still closes the exchange dialog to the Room.
- **Send flow.** Lists the eligible **Grown Pets** as a chooser; each entry shows the pet's sprite with its **Coat**, name, and species. There is no visible grown-only hint label under the chooser and no bottom back-to-choices button. If none are eligible, it explains why: when only one **Pet** remains it says at least one must stay, and when no **Pet** is grown it says only grown pets can travel. Eggs and **Hatchlings** never appear. After choosing a **Pet**, the screen shows its **Exchange Code** as a QR code encoding the game link (no text box with the code string), plus a scan action for the **Thank-you Code**; the **Thank-you Code** input and confirm action stay in the DOM but hidden. A mismatch or invalid code shows an inline error and changes nothing. On success the screen reports that the **Pet** has moved and the **Coins** were added, then returns to the eligible list. Closing the dialog without redeeming changes nothing.
- **Receive flow.** Offers a scan action; the code field and confirm action stay in the DOM but hidden. Rejections show a specific message: invalid code, **Pet** unknown to this game version, or **Pet** already owned. On success the screen reports the arriving **Pet** and shows the **Thank-you Code** (the same code string) as a QR code (no text box) for the sender, plus a close/done action; the **Room** behind it already shows the new **Grown Pet**. Opening a game link takes the player straight to this flow's result without scanning: success opens the received screen directly, rejection opens the Receive screen with the error.
- **Localisation.** All new player-facing text is added to both German and English in the existing i18n table; no names or internal terms leak into player text.
- **Test hooks.** Stable test ids/dataset attributes exist for the Settings send/receive actions, the exchange dialog actions, the pet picker entries and avatars, the QR blocks (`data-code`, plus `data-url` for the link-encoded send QR), the hidden code inputs, confirm actions, and error messages, so the browser e2e test can drive the hidden code-entry forms to complete a transfer, assert the QR link, the chooser pet display, the removed label/button/text box, the top-left back navigation, and open the link directly.

### Persistence and migration

- Save version becomes 7: v6 → v7 normalises **Pet Names** as described; all earlier steps chain through. Unknown versions are still rejected; corrupt saves still return null.
- A **Pet Exchange** changes only `pets` and `coins` in the receiver/sender save (add one **Grown Pet**; remove one **Pet** and add **Coins**). The save shape is unchanged, and the normal autosave path persists it.
- A received **Pet** survives reloads unchanged, exactly like any other save entry.

### Impact analysis

- **Engine.** New pure exchange module (encode/decode **Exchange Code**, receive, send eligibility, redeem, runtime game-link build/parse) plus name normalisation helpers and display capitalisation; type and config additions (`exchange.thankYouCoins`); save version 7 and its migration.
- **Storage.** `CURRENT_SAVE_VERSION` becomes 7; the migration chain gains the name-normalising v6 → v7 step; existing v6 fixtures and version assertions change deliberately.
- **UI.** Settings directly shows Send and Receive actions; the Pet Exchange dialog has Send and Receive flows; the chooser shows each Pet sprite with coat; the top-left back button navigates up the flow; QR-only code screens (send QR encodes the game link, **Thank-you Code** QR encodes the code); camera scanner adapter; startup deep-link receipt from `?exchange=`; name rendering capitalises the first letter; new i18n keys and dialog styles.
- **Dependencies.** Two bundled runtime dependencies (QR encoder, QR decoder) added to the manifest; no other runtime dependency.
- **Config.** `exchange.thankYouCoins` added to `Config` and the shipped config; every hand-written config fixture gains it. `pets.list` cap (100) and palette/pattern caps (8 each) are enforced in the config shape test and documented in the coat spec, Adding a Pet guide, and coat feature text where relevant.
- **Tests.** New engine unit tests for names, migration, codec, receive, redeem, and game-link build/parse; config-contract assertions; browser e2e exchange with codes across two browser contexts plus direct link open; existing fixtures updated for save version 7, config, and normalised stored names; e2e assertions for the Settings actions, pet chooser avatar, removed hint/back/code text and top-left back navigation.
- **Docs.** `GLOSSARY.md` (already has Pet Exchange/Exchange Code/Thank-you Code; add **Pet Name**); new `docs/specs/pet-exchange.md` and its row in `docs/specs/index.md`; `docs/specs/persistence-save.md` (v7 + name rule); `docs/specs/pet-coats.md` (capacity caps, cross-device only via Pet Exchange); `docs/specs/game-overview.md` (local-first wording and out-of-scope list amended: the **Pet Exchange** code is the only cross-device transfer; no accounts, server, cloud sync, or general export/import); `docs/architecture.md` (new module, first runtime dependencies); `docs/agents/adding-a-pet.md` (caps and name rules); main game spec sections listed under **Spec delta**.

### Documentation

Keep the **Pet Exchange**, **Exchange Code**, **Thank-you Code**, and **Pet Name** definitions in `GLOSSARY.md` accurate. Add `docs/specs/pet-exchange.md` as the consolidated current-design spec (code format, send/receive/redeem rules, QR/camera behaviour, name rule), link it from `docs/specs/index.md`, and update the domain docs listed in **Impact analysis** in the same commits as the code changes. ADR-0016 records the format and handshake decisions.

## Testing Decisions

- **Good tests assert observable behaviour through public entries, not implementation details.** The engine tests call the public codec and exchange functions and assert returned payloads, state changes, rejections, and persisted saves — never private helpers or internal packing arithmetic beyond round-trips and documented bounds. Browser tests assert what the player sees and can do.
- **Seam 1 — engine and storage (existing Vitest suite).** New pure-engine tests cover:
  - name normalisation (umlauts, uppercase, symbols, digits, truncation, empty), rename behaviour, default-name storage, display capitalisation;
  - v6 → v7 migration normalising names, fallback to the first default name, empty names staying empty, other fields untouched, v1–v5 chain still reaching v7, unknown future versions rejected;
  - codec round-trips at boundaries (1- and 16-letter names, lowest/highest palette and pattern indices, first and last allowed **Pet Definition** indices, all shipped pets), canonical output always 29 characters in five groups of five, and all decode rejection cases (bad length, invalid character, bad checksum, unsupported version, non-zero reserved digits, unknown **Pet Definition** index, out-of-range palette/pattern index, empty/misplaced-padding name);
  - code-input tolerance (lowercase, whitespace, missing separators) and game links: build from a page URL (dropping existing query/hash, preserving origin and base path), read from a query string, decode and receive from a link, and reject a link without an `exchange` code;
  - receiving: happy path creates the **Grown Pet** at the **Hatch Center**, with decoded name and **Coat**, no outfits, fresh session fields, zeroed progress, and no other state change; rejections for already-owned **Pet Definition** (egg, **Hatchling**, or **Grown Pet**) and unknown **Pet Definition**; a busy receiver (egg/**Hatchling** present) can still receive a **Grown Pet**;
  - send eligibility (**Grown Pet** only; refused when it is the last **Pet**);
  - redeeming: matching code removes the **Pet** and adds `thankYouCoins` atomically; mismatch/stale/reuse leave state unchanged; config-driven bonus amount; save round-trip after receive and redeem.
  Prior art: the existing engine tests for stage rules, saves/migrations, and config-driven behaviour.
- **Seam 2 — config and asset contract (existing tests, extended).** The config shape test asserts `pets.list` has at most 100 entries, every **Pet Definition** has at most 8 palettes and at most 8 patterns, and `exchange.thankYouCoins` is a positive integer; existing minimum/duplicate/`plain` assertions remain. All hand-written config fixtures are updated. Priors: the existing config shape test and pet asset contract test.
- **Seam 3 — browser e2e (existing Playwright suite, focused transfer and link tests).** Using two browser contexts (each with its own `localStorage`), the transfer test seeds saves with pinned randomness, performs a complete code exchange (Settings shows Send/Receive directly → send chooser shows the Pet sprite with its **Coat** → choosing the Pet shows the QR-only code screen, read via `data-code` → receiver submits it → asserts the **Grown Pet** appears in the **Room** at the **Hatch Center** with the expected name, **Coat**, no outfits, and the expected stage → reads the **Thank-you Code** QR → sender redeems → asserts the **Pet** is gone and **Coins** increased by 3 → reloads both pages and asserts persistence). Companion assertions cover: no Pet Exchange menu entry, no grown-only hint label, no back-to-choices button, and no code text box; the top-left back button returns from the code screen to the chooser and from the chooser/Receive/received screen to Settings; the code input fields and confirm buttons are hidden while the scan action is shown; the QR element is rendered on send and **Thank-you Code** screens; the send QR carries the game link built from the current page URL; a receiver that already owns the **Pet Definition** is rejected with no change; the last **Pet** cannot be sent; eggs/**Hatchlings** are not listed; a mistyped code is rejected. A focused link test opens the send QR's game link in a fresh receiver context like a normal QR scanner, asserts the received screen, the persisted **Grown Pet** and **Thank-you Code** QR, that the `exchange` parameter is removed from the address bar, that Done shows the **Pet** in the **Room** and survives reload, and that reopening the link reports already-owned. The camera scanning path is not exercised by automated e2e; the hidden code-entry path covers the exchange logic end to end, and the scanner adapter is unit-tested for orchestration/fallback where it can be faked (availability/denied/cleanup).
- **Existing tests updated deliberately:** version assertions (6 → 7), saved-name expectations (normalised/stored lowercase, displayed capitalised), config fixtures (new `exchange` section), any rename prompt tests (16-letter limit), and e2e save-version/seeding assertions. Pet asset contract tests are unaffected.
- **No new test harness or DOM-unit layer.** The feature uses the existing engine, config, and browser seams.

## Out of Scope

- Two-way swaps, trades, multi-Pet bundles, or several **Pets** in one code.
- Sending eggs, **Hatchlings**, outfits, **Coins**, cookies, **Room Items**, prompts, or whole saves; there is no general save export/import.
- Server-backed links, link shorteners, cloud sync, accounts, live updates, expiry, revocation, or preventing a sender who never redeems from keeping its copy. The QR link is built client-side from the current page URL and carries the self-contained code; no server stores it.
- Automatic receipt from a link when the link is opened inside the already-running exchange dialog; the link is processed on startup, and the in-app scanner still accepts raw codes and game links.
- Visible manual code entry fields (the code input path stays in the DOM but hidden for now); OCR of the text code; NFC/Bluetooth transfer.
- The future per-field colour picker itself; this feature only reserves its colour digits and caps.
- Changing **Coat** draw rules, palette/pattern art, or adding **Pets**.
- Changing the name rule beyond 1–16 `a–z` letters (no umlauts, digits, spaces, or emoji in names).
- Undoing a completed exchange, swapping back automatically, or transfer history/logs.

## Further Notes

- **Shape example:** the canonical code is always `XXXXX-XXXXX-XXXXX-XXXXX-XXXXX` (five base-36 groups of five; 29 characters including the four `-` separators). The **Thank-you Code** QR stays compact in alphanumeric mode; the send QR encodes the absolute game link (`<page URL>?exchange=<code>`), built from `window.location` so it works at any origin, port, or base path (including a GitHub Pages subpath). A localhost link is only reachable from the same machine, as with any local URL.
- **Capacity arithmetic:** version 1296 × pet index 1296 × colours 8⁵ × name 27¹⁶ × checksum 36³ ≈ 2¹²⁷·³, while 36²⁵ ≈ 2¹²⁹·³ — a fixed 25-character base-36 payload always suffices. (The 16 name slots encode a 1–16-letter name using 26 letters plus an unambiguous internal padding symbol; the code itself never contains the padding as a separate character.)
- **Suggested QR libraries:** small, dependency-free choices such as a QR encoder and a QR decoder library; the implementation may choose equivalents as long as they are bundled, offline, and kept to the UI adapters. `BarcodeDetector` is not available in all major browsers (notably some Safari/Firefox versions), so the bundled decoder is the portable path.
- **Camera stream hygiene:** stop all media tracks when the scanner unmounts, the dialog closes, or the exchange completes; never start the camera before the player asks to scan.
- **Failure copy:** rejection reasons should be distinguishable in the UI (invalid code; **Pet** not known on this version; **Pet** already owned) so the player knows what to do next.
- **E2E seeding:** both browser contexts need seeded saves with deterministic pets and coins; the e2e test should read the code from the QR block's `data-code` attribute rather than reimplementing the packing, to keep the test at the player-behaviour seam.
- **Thank-you semantics:** the **Thank-you Code** is the same **Exchange Code** string re-displayed by the receiver; its QR encodes the raw code string and the sender compares against the code currently shown on its open send screen. No separate code generator is needed.
- **Link semantics:** the send QR link carries only the same self-contained code in the `exchange` query parameter; opening it consumes and strips the parameter, then uses the same receive path and shows the received screen (or the Receive screen error) without adding any server-side state.

## Spec delta

Sections of `.scratch/kitten-game-v1/spec.md` this feature changes:

- **Solution**: add the **Pet Exchange** (one-way, code-based, no server) and the global **Pet Name** rule.
- **User Stories**: append the Pet Exchange and Pet Name stories above.
- **Implementation Decisions — Persistence**: final save version is 7; v6 → v7 normalises **Pet Names**; **Pet Exchange** adds/removes one **Grown Pet** and adjusts **Coins** only, persisted through the normal save path; received **Pets** survive reloads.
- **Implementation Decisions — Configuration**: add `exchange.thankYouCoins` (3); cap `pets.list` at 100 definitions and palettes/patterns at 8 each; document the reserved colour digits.
- **Implementation Decisions — Domain language**: add **Pet Exchange**, **Exchange Code**, **Thank-you Code**, **Pet Name** (some already in `GLOSSARY.md`).
- **Testing Decisions**: add engine/name/codec/exchange tests, config cap assertions, and the two-context browser e2e exchange; note updated fixtures (save version, names, config).
- **Out of Scope**: amend "no export/import" and "no user-to-user features" wording: the **Pet Exchange** code is the single, deliberate cross-device transfer; no accounts, server-backed share links, cloud sync, or general export/import. The send QR's client-built game link carries the same self-contained code and opens the game with the **Pet** received directly.
