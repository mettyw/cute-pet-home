# ADR-0016: Pet exchange via self-contained Exchange Codes and a thank-you handshake

## Status

Accepted; amended 2026-12-29 (manual code entry hidden in the UI while the codec and
code input path remain functional; the send QR now encodes a client-built game link
carrying the same self-contained code and auto-receives when opened), and amended
2026-12-30 by ADR-0019 (the three reserved colour digits now carry Fur/Belly/Markings
palette offsets; legacy `000` codes decode to the uncustomized look and out-of-range
section indices reject as `invalid-coat`), and amended 2026-12-31 (the already-owned
receive guard is removed: any number of **Pets** per **Pet Definition** may exist,
codes are reusable and receiving always creates a new independent **Pet** with a new
**Pet ID**, while send eligibility and redemption target the exact **Pet ID**; the code
format is unchanged).

The code input path is still normalised and typeable in the engine and the code entry
forms stay in the DOM, but the player-facing fields are hidden; scanning or opening a
link is the visible way to supply a code, so devices without a camera cannot complete an
exchange in the current UI. The send screen's QR encodes an absolute game link built at
runtime from the current page URL (`?exchange=<code>`) so a normal QR scanner opens the
game and receives the **Pet** directly; no server stores the link, and the code format
is unchanged. The Thank-you Code QR stays the raw canonical string. The Context and
Decision below describe the original serverless design and the retained code-input
capability; see tickets 06/07 and `docs/specs/pet-exchange.md`.

The three base-8 colour digits originally reserved for a future fixed-choice colour
picker are now used by ADR-0019: the five colour digits are the palette index, the pattern
index, and the Fur, Belly, and Markings palette index offsets relative to the base palette
index modulo 8 (`0` = same palette as base). Legacy codes whose three section digits are
`000` decode to the unchanged uncustomized coat (all sections use the base palette); a
decoded section palette index outside the receiving **Pet Definition**'s palette list
rejects as `invalid-coat` with no state change. The code version, length, checksum, name,
pet-index, and thank-you fields stay unchanged; see ADR-0019 and
`docs/specs/pet-exchange.md`.

## Context

The game is a static site with saves in `localStorage`, no accounts, no server, and no
cloud sync. Players still want to move one **Pet** from one device to another (for
example a phone to a tablet) without an account or network. A server-hosted link-based
QR code would need a backend, storage, expiry, and privacy handling that a children's
game has no reason to own; a client-built game link that simply carries the self-contained
code in its query string needs none of that. The code also has to be typeable by hand, so it must use a small alphabet
and fit a short, readable string; and it must leave room for future pets and coat
options without breaking already-printed/shown codes.

## Decision

- **One-way move carried entirely by the code.** A **Pet Exchange** moves one
  **Grown Pet** between two devices. The sending device shows an **Exchange Code**; the
  receiving device reads it (camera QR, a game link opened from a normal QR scanner, or
  typed text) and creates the **Pet** locally; nothing is sent to a server, nothing
  expires, and there is no server-hosted link. The send QR encodes a game link built
  client-side from the current page URL with the self-contained code in its `exchange`
  query parameter; opening the link strips the parameter and runs the same receive path.
  The Thank-you Code QR stays the raw canonical code.
- **Self-contained, versioned, fixed-length format.** The **Exchange Code** is 25 base-36
  characters (`0-9 A-Z`), zero-padded, grouped as five groups of five by four `-`
  separators (29 characters including separators). It is the base-36 representation of
  one mixed-radix payload within the 240-bit budget (v1 uses ≈127 bits): version (2
  base-36 digits' worth), **Pet Definition** index (2 base-36 digits' worth),
  five base-8 colour digits (palette index, pattern index, and three digits reserved for
  a later fixed-choice colour picker, now used for Fur/Belly/Markings palette offsets per
  ADR-0019), a 16-letter name field, and a 3-character checksum.
  Typed input is case/whitespace/separator tolerant; the checksum rejects typos.
- **Capacity limits are config contracts.** `pets.list` is capped at 100 **Pet
  Definitions** and each definition at 8 palettes and 8 patterns, enforced by the config
  shape test so the format can never be outgrown silently.
- **Pet Names are globally restricted to fit the code.** A **Pet Name** is 1–16 letters
  `a–z`, stored lowercase and displayed with only the first letter capitalised. Existing
  saves migrate once to save version 7 (lowercase, umlauts spelled out, non-letters
  dropped, truncated, fallback to the species' first default name).
- **Two-step thank-you handshake.** Showing the **Exchange Code** changes nothing. The
  receiver validates the code (rejecting malformed/unsupported codes and unknown **Pet
  Definitions**; there is no ownership rejection) and adds a new independent **Grown
  Pet** with a new **Pet ID** at the **Hatch Center** with the decoded name and **Coat**
  but no outfits, even when it already owns **Pets** of that **Pet Definition** in any
  stage. Because the code carries no individual identity, the same code or link is
  reusable and each reception creates another copy. The receiver then shows the same code
  string as the **Thank-you Code**. The sending device redeems it only while the send
  screen for the chosen **Pet ID** is open: on an exact match it removes that individual
  **Pet** and adds `exchange.thankYouCoins` (3) **Coins** atomically, leaving same-animal
  siblings unchanged. A sender that never redeems keeps its **Pet**; removing on display
  is not allowed because a failed scan would destroy the **Pet**.
- **Guard rails.** Only **Grown Pets** travel; the last remaining **Pet** cannot be sent;
  send eligibility, chooser entries, and redemption target the exact **Pet ID**; outfits
  stay on the sending device.
- **QR and camera adapters.** The QR encoder and camera decoder are small bundled
  runtime libraries confined to the UI layer (`BarcodeDetector` is used where available,
  with the bundled decoder as the portable path). The engine stays pure and
  dependency-free.

## Considered Options

- **Server-hosted share link in a QR code** — rejected: requires a backend and storage,
  breaks the static-site deployment, introduces expiry/privacy concerns, and violates the
  game's no-server, local-first stance.
- **Client-built game link in the send QR** — accepted: the QR encodes the current page
  URL plus the same self-contained Exchange Code as an `exchange` query parameter, so a
  normal phone QR scanner opens the game and receives the **Pet** directly without any
  backend. It works wherever the static site is served because the URL is built at
  runtime from the current page location; the code format, handshake, and raw-code paths
  stay unchanged.
- **Two-way swap protocol** — deferred: a swap needs both sides to commit a **Pet** in
  one deal and needs a cancellation/rollback rule for a half-completed exchange; one-way
  moves compose into a swap later without a protocol change.
- **Remove the Pet as soon as the send code is shown** — rejected: a failed scan, closed
  dialog, or dead battery would destroy the **Pet** with no copy anywhere.
- **Free-text names (Unicode, up to 20/16 characters) in the code** — rejected: names
  must be typeable in the `0-9 A-Z -` alphabet and pack efficiently; a global lowercase
  `a–z` rule with a one-time migration keeps every name encodable.
- **Direct digit-string encoding (one code character per field digit, e.g. 2 digits
  version + 2 digits pet + 5 octal + 16 letters + 3 checksum) instead of packed base-36**
  — rejected: wastes most of the capacity budget and yields a longer or less regular code;
  bit-packing the fields into base-36 uses the available 25-character budget and leaves
  headroom.
- **BarcodeDetector-only scanning** — rejected: availability is limited (notably some
  Safari/Firefox versions); the bundled decoder keeps camera scanning working across
  browsers.

## Consequences

- The exchange is cooperative, not transactional across devices: without a server, a
  sender who never redeems the **Thank-you Code** keeps its **Pet** while the receiver
  already has a copy. No state is silently lost.
- Multiple **Pets** of one **Pet Definition** may exist, and reusable codes let a
  receiver obtain another copy each time it receives the same code or link. Two
  same-definition **Pets** with the same **Coat** and **Pet Name** encode to the same
  code; the open send screen still remembers the chosen **Pet ID**, so redeeming removes
  only that individual. Receiving a code for a definition already owned never rejects.
- The code format is frozen for version 1; future changes bump the version field.
  The five colour digits (including the Fur/Belly/Markings offsets introduced by
  ADR-0019) and the 100/8/8 capacities are part of the format contract and checked by
  tests.
- Adding a **Pet** appends a **Pet Definition** to `pets.list` (maximum 100); adding coat
  options is limited to 8 palettes and 8 patterns each until a newer code version.
- The project gains its first runtime dependencies (small QR encoder and decoder
  libraries) in the UI layer only.
- Save version 7 introduces a name migration; existing saves are rewritten once.
- The send QR's game link makes receiving directly reachable with a normal QR scanner,
  but the receiving device must still be able to open the game's URL (it cannot reach a
  localhost link from another device); the code remains the source of truth and is still
  accepted raw or scanned in-game.
