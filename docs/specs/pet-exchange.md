# Spec: Pet exchange

**Status:** current

> Consolidates the **Pet Exchange** rules from the living game spec and the pet-exchange
> feature spec. Implements ADR-0016 (self-contained Exchange Codes and the thank-you
> handshake, amended by ADR-0020), ADR-0006 (versioned save), ADR-0007 (i18n), ADR-0010
> (purchasable pet eggs, one growing **Pet** at a time), ADR-0011 (per-**Pet** outfits),
> ADR-0019 (per-section **Coat** palettes in the reserved colour digits), and ADR-0020
> (**Pet ID** identity and multiple **Pets** per **Pet Definition**).

## Overview

A **Pet Exchange** moves one **Grown Pet** directly between two devices. It needs no
server, account, or network connection: the sending device shows an **Exchange Code** as
a QR code encoding a game link built from the current page URL, so the receiving device
can open the link with a normal QR scanner (or scan it with the in-game camera), and the
sending device redeems the **Thank-you Code** QR the receiver displays. Only **Grown Pets** travel;
eggs and **Hatchlings** stay home, and the last remaining **Pet** can never be sent.
Receiving is never blocked by ownership: a receiver may already own one or more **Pets**
of the same **Pet Definition** in any stage, and every valid code or link adds a new
independent **Grown Pet** with its own **Pet ID**. The code carries the **Pet Definition**,
**Coat**, and **Pet Name**, not an individual identity, so the same code or link is
reusable and may be received repeatedly, each time creating another copy.

## Exchange Code

The code is a versioned, fixed-length string over `0-9 A-Z`, 25 base-36 characters
zero-padded and displayed as five groups of five separated by hyphens
(`XXXXX-XXXXX-XXXXX-XXXXX-XXXXX`, 29 characters total):

| Field | Values | Notes |
|-------|--------|-------|
| Version | 0–1295 | Version 1 is the current schema |
| Pet Definition index | 0–1295 | Zero-based index into `pets.list`; config caps the list at 100 |
| Colours | five base-8 digits | Palette index, pattern index, then Fur, Belly, and Markings palette index offsets relative to the base palette index modulo 8 (`0` = same palette as base) |
| Name | 16 letter slots | 1–16 letters `a–z` with trailing padding |
| Checksum | three base-36 digits | Polynomial rolling hash over the 22 data characters: `h = (h × 37 + value) mod 36³` |

Legacy codes whose three section digits are `000` decode to the uncustomized coat (all
sections use the base palette). Decoding rejects, with no state change: wrong length or
characters, bad checksum, unsupported version, an unknown **Pet Definition**, a palette,
pattern, or decoded section palette index outside the definition's lists (`invalid-coat`),
and an empty or mis-padded name.
Code input ignores case, whitespace, and hyphen separators. A game link
(`<page URL>?exchange=<code>`) is also accepted wherever a code is supplied: its
`exchange` query parameter is extracted before the same normalisation. The canonical
code is what the **Thank-you Code** QR encodes; the send screen's QR encodes the game
link built at runtime from the current page URL (`window.location`, preserving origin
and base path, with query/hash replaced by the single `exchange` parameter).

Config capacity limits keep the format stable: at most 100 **Pet Definitions**, and at
most 8 palettes and 8 patterns per definition; every configured default name must
normalise to a non-empty **Pet Name**. A **Pet Name** is 1–16 letters `a–z`, stored
lowercase and rendered with only its first letter capitalised, so every **Grown Pet**
fits the name field without conversion.

## Sending and receiving

- **Send** opens a chooser listing every eligible **Grown Pet** in acquisition order —
  including multiple **Pets** of the same **Pet Definition** — each shown with its Pet
  sprite and **Coat**, name, and species, and explains when no **Pet** can be sent: when
  only one **Pet** remains it says at least one must stay, and when no **Pet** is grown it
  says only grown pets can travel. Eligibility, the chooser, and the open send screen are
  keyed by exact **Pet ID**; choosing a **Pet** shows its **Exchange Code** as a QR code
  encoding a game link built from the current page URL with `?exchange=<code>`. Showing
  the code changes nothing.
- **Receive** scans the **Exchange Code** QR with the camera (the code entry form stays in the DOM but hidden), or opens the game from that link with a normal QR scanner: on startup the game reads the `exchange` query parameter, removes it from the address bar, and feeds the same receive path. Rejections
  distinguish an invalid code (including an invalid **Coat**), an unsupported version,
  and a **Pet Definition** unknown to this game version; there is no ownership
  rejection. On success the **Grown Pet** joins at the **Hatch Center** start spot (`x`
  0, `y` 60) as a new independent **Pet** with a new **Pet ID**, the decoded name and
  **Coat**, fresh session state, zeroed egg/baby progress, and no outfits; nothing else in
  the save changes. Receiving succeeds even if the same **Pet Definition** is already
  owned in an egg, **Hatchling**, or **Grown Pet** stage, including another same-animal
  **Grown Pet**, and while an egg or **Hatchling** is growing. Reopening the same code or
  game link receives another copy. The received screen (arrival notice and **Thank-you
  Code**) is shown immediately when receiving through a link; a rejection opens the
  Receive screen with the matching error.
- The receiving device shows the same code string as the **Thank-you Code** (QR code).
  While the sending screen for that exact **Pet ID** is open, redeeming the code removes
  only that **Grown Pet** (its outfits vanish with it) and adds `exchange.thankYouCoins`
  **Coins** atomically, leaving same-animal siblings and their outfits unchanged;
  mismatch, a missing/reused code, a non-grown **Pet**, or the last **Pet** leave the
  state unchanged. The held code is compared against that **Pet**'s **Pet Definition**
  and the exact code string shown, so renaming while the screen is open does not
  invalidate it. The sender keeps the **Pet** until it redeems the code, so a failed scan
  never loses it.

## UI

The Settings dialog directly offers **Send a Pet** and **Receive a Pet** actions; there
is no separate Pet Exchange menu screen. Each opens the exchange dialog using the shared
dialog layout (top-left back button with the `leave-exchange` id). Send shows the
eligible **Grown Pets** as a chooser with each Pet's sprite and **Coat**, name, and
species; the grown-only hint label and the bottom back-to-choices button are gone.
Choosing a **Pet** shows the **Exchange Code** QR code (encoding the game link) and a
scan action for the **Thank-you Code**; there is no text box displaying the code, and
the **Thank-you Code** code entry form stays in the DOM but hidden. A successful redeem
returns to the eligible list with a notice of the moved **Pet** and the added **Coins**.
Receive offers a scan action (its code entry form stays in the DOM but hidden) with
per-reason errors; on success it reports the arriving **Pet** and shows the **Thank-you
Code** QR code (encoding the canonical code) with a Done action, without a code text
box. The top-left back button navigates one step up the flow: from the code screen to
the Pet chooser, and from the chooser, Receive, or received screen back to Settings (or
to the Room when the exchange was opened from a game link); its accessible label and
tooltip name that destination. Escape still closes the exchange dialog to the Room. Opening a game link from a
normal QR scanner starts the game, receives the **Pet**, and shows the received screen
directly; a rejected link shows the Receive screen with its error instead. All text is
localised in German and English. QR codes are rendered as SVG by the bundled `uqr`
encoder in a UI adapter; the game link is built in the pure engine link helper; the
engine stays dependency-free.

## Camera scanning

Both the Receive screen (scanning an **Exchange Code**) and the Send screen (scanning a
**Thank-you Code**) offer a scan action. Activating scan opens the camera with
`getUserMedia`, preferring the rear camera (`facingMode` ideal `environment`), and reads
frames from a `<video>` element. Where `BarcodeDetector` supports `qr_code` it is the
fast path; otherwise the bundled `jsqr` decoder reads frames from a canvas. The first
decoded raw string (a raw code or a game link) feeds the same normalised decode path as
the hidden code-entry fields and deep links, so scanned, linked, and entered codes
produce identical results and rejections.

The camera starts only on the explicit scan action and stops — releasing every media
track, its frame loop, and the video source, and resetting the scan controls — when a
code is detected, the stop action is used, the dialog closes, Settings opens, or the
exchange flow completes. When camera APIs are missing, permission is denied, no camera
is found, or the camera cannot be started, the scanner shows a localised explanation;
the hidden code entry form stays functional but is not offered to players, so devices
without a camera cannot complete an exchange in the current UI.

## Out of scope

- Two-way swaps, multi-**Pet** exchanges, and transferring outfits, **Coins**, cookies,
  **Room Items**, prompts, or whole saves.
- Server-backed links, link shorteners, cloud sync, accounts, expiry, or preventing a
  sender that never redeems from keeping its copy. The send QR encodes a game link built
  from the current page URL and carrying the self-contained code; no server stores it.
- Arbitrary colour editing, pattern picking, or palette values beyond each **Pet
  Definition**'s configured palettes; the code carries palette-index offsets and config
  caps only.
- Visible manual code entry fields (the code input path stays hidden in the DOM for now)
  and reading codes from static images or OCR of text codes.
