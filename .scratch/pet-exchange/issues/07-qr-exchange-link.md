# 07: Exchange Code QR link opens the game and receives the Pet directly

**What to build:** The **Exchange Code** QR shown on the send screen encodes an absolute game link built at runtime from the current page URL (`<page URL>?exchange=<code>`), so it works at any origin, port, or base path. Scanning it with a normal phone QR scanner launches the game and receives the **Grown Pet** directly: the game consumes and strips the `exchange` query parameter, runs the existing receive rules, persists the save, and opens the received screen (arrival notice, **Thank-you Code** QR and text, Done) on success or the Receive screen with the matching localised error on rejection. Raw codes and game links both feed the same decode path, so in-game camera scanning and the hidden code inputs keep working. The **Thank-you Code** QR stays the raw canonical code.

**Spec:** `.scratch/pet-exchange/spec.md` — **Solution**, **User Stories**, **Implementation Decisions** (*Exchange Code format*, *Engine rules*, *QR display and camera scanning*, *UI*, *Impact analysis*), **Testing Decisions** (Seam 1, Seam 3), **Out of Scope**, **Further Notes**; ADR-0016 amendment. Spec delta in `.scratch/kitten-game-v1/spec.md`: **Solution**, user stories 181, 219, 220, **Implementation Decisions — Persistence**, **Testing Decisions**, **Out of Scope**.

**Blocked by:** 06: Hide code entry fields while keeping code functionality.

**Status:** done

- [x] `exchangeLinkUrl` builds the game link from a page URL at runtime, preserving origin and base path and replacing query/hash with `?exchange=<code>`; `exchangeCodeFromSearch` and the decode path extract `exchange` from links.
- [x] The send screen shows the QR encoding the link (with `data-url` test hook), while its readable text and the Thank-you Code QR remain the canonical code string.
- [x] Opening `?exchange=<code>` on startup receives the **Grown Pet** through the existing rules, saves, strips the query parameter, and opens the received screen directly; rejections open the Receive screen with the existing localised error.
- [x] Raw codes, URL QR scans, hidden code input, and links all share one decode path; nothing changes for the Thank-you Code handshake.
- [x] Unit tests cover link build/extract/decode/receive; browser e2e covers the send QR link and opening it in a receiver context.
- [x] Spec deltas are applied in the same commit across the Pet Exchange feature spec, current-design spec, game overview, architecture, ADR-0016, GLOSSARY, and main game spec.
- [x] The ticket file's `Status:` flips to `done` with an implementation note under `## Comments` in the same commit, and `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass.

## Comments

- 2026-12-29: Implemented the Exchange Code QR link. Added pure `exchangeLinkUrl` / `exchangeCodeFromSearch` helpers and `exchange` query extraction in `src/engine/exchange.ts`; the send screen renders the QR with the absolute link built from `window.location.href` and exposes it as `data-url`, while the Thank-you Code QR stays raw. On startup `src/main.ts` consumes and removes the `exchange` query parameter, receives through `receivePet`, saves, and opens either the received screen or the Receive screen error. Added unit tests for link building/parsing/decoding/receiving and a focused two-context e2e test opening the QR link directly, plus a `data-url` assertion in the transfer test. Updated all spec/domain docs and amended ADR-0016. Verified `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e`.
