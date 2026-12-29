# Spec: Pet exchange

**Status:** current

> Consolidates the **Pet Exchange** rules from the living game spec and the pet-exchange
> feature spec. Implements ADR-0016 (self-contained Exchange Codes and the thank-you
> handshake), ADR-0006 (versioned save), ADR-0010 (one of each **Pet**), ADR-0011
> (per-**Pet** outfits), and ADR-0007 (i18n).

## Overview

A **Pet Exchange** moves one **Grown Pet** directly between two devices. It needs no
server, account, link, or network connection: the sending device shows an **Exchange
Code**, the receiving device scans it with the camera, and the sending device
redeems the **Thank-you Code** the receiver displays. Only **Grown Pets** travel;
eggs and **Hatchlings** stay home, and the last remaining **Pet** can never be sent.

## Exchange Code

The code is a versioned, fixed-length string over `0-9 A-Z`, 25 base-36 characters
zero-padded and displayed as five groups of five separated by hyphens
(`XXXXX-XXXXX-XXXXX-XXXXX-XXXXX`, 29 characters total):

| Field | Values | Notes |
|-------|--------|-------|
| Version | 0–1295 | Version 1 is the current schema |
| Pet Definition index | 0–1295 | Zero-based index into `pets.list`; config caps the list at 100 |
| Colours | five base-8 digits | Palette index, pattern index, three reserved `000` digits |
| Name | 16 letter slots | 1–16 letters `a–z` with trailing padding |
| Checksum | three base-36 digits | Polynomial rolling hash over the 22 data characters: `h = (h × 37 + value) mod 36³` |

Decoding rejects, with no state change: wrong length or characters, bad checksum,
unsupported version, non-zero reserved digits, an unknown **Pet Definition**, a palette
or pattern index outside the definition's lists, and an empty or mis-padded name.
Code input ignores case, whitespace, and hyphen separators. The canonical code is also
what the QR code encodes.

Config capacity limits keep the format stable: at most 100 **Pet Definitions**, and at
most 8 palettes and 8 patterns per definition; every configured default name must
normalise to a non-empty **Pet Name**. A **Pet Name** is 1–16 letters `a–z`, stored
lowercase and rendered with only its first letter capitalised, so every **Grown Pet**
fits the name field without conversion.

## Sending and receiving

- **Send** lists only **Grown Pets** and explains when no **Pet** can be sent: when only
  one **Pet** remains it says at least one must stay, and when no **Pet** is grown it says
  only grown pets can travel. Choosing a **Pet** shows its **Exchange Code** as a QR code and as
  text. Showing the code changes nothing.
- **Receive** scans the **Exchange Code** QR with the camera (the code entry form stays in the DOM but hidden).
  Rejections
  distinguish an invalid code, an unsupported version, a **Pet Definition** unknown to
  this game version, and a **Pet Definition** the device already owns in any stage. On
  success the **Grown Pet** joins at the **Hatch Center** start spot (`x` 0, `y` 60)
  with the decoded name and **Coat**, fresh session state, zeroed egg/baby progress, and
  no outfits; nothing else in the save changes.
- The receiving device shows the same code string as the **Thank-you Code** (QR code
  and text). While the sending screen for that **Pet** is open, redeeming the code
  removes the **Grown Pet** (its outfits vanish with it) and adds
  `exchange.thankYouCoins` **Coins** atomically; mismatch, a missing/reused code, or the
  last **Pet** leave the state unchanged. The sender keeps the **Pet** until it redeems
  the code, so a failed scan never loses it.

## UI

The Settings dialog gains a **Pet Exchange** entry that opens the exchange dialog using
the shared dialog layout (top-left back button with the `leave-exchange` id). The menu
offers **Send a Pet** and **Receive a Pet**. Send shows the eligible **Grown Pets**, then
the **Exchange Code** QR code and text plus a scan action for the **Thank-you Code**;
the **Thank-you Code** code entry form stays in the DOM but hidden. A successful redeem
returns to the eligible list with a notice of the moved **Pet** and the added
**Coins**. Receive offers a scan action (its code entry form stays in the DOM but
hidden) with per-reason errors; on success it reports the arriving **Pet** and shows
the **Thank-you Code** QR code and text with a Done action. All text is localised in German and English. QR codes are rendered as SVG
by the bundled `uqr` encoder in a UI adapter; the engine stays dependency-free.

## Camera scanning

Both the Receive screen (scanning an **Exchange Code**) and the Send screen (scanning a
**Thank-you Code**) offer a scan action. Activating scan opens the camera with
`getUserMedia`, preferring the rear camera (`facingMode` ideal `environment`), and reads
frames from a `<video>` element. Where `BarcodeDetector` supports `qr_code` it is the
fast path; otherwise the bundled `jsqr` decoder reads frames from a canvas. The first
decoded raw string feeds the same normalised decode path as the hidden code-entry fields,
so scanned and entered codes produce identical results and rejections.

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
- Server-backed links, cloud sync, accounts, expiry, or preventing a sender that never
  redeems from keeping its copy.
- A URL/QR that opens the game directly (the code is a raw code, not a link).
- The future fixed-choice colour picker itself; the code only reserves its colour
  digits and config caps.
- Visible manual code entry fields (the code input path stays hidden in the DOM for now)
  and reading codes from static images or OCR of text codes.
