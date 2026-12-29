# 04: Camera QR scanning for Exchange Codes and Thank-you Codes

**What to build:** In-game camera scanning of QR codes for both flows: the Receive screen scans an **Exchange Code**, and the Send screen scans a **Thank-you Code**. Activating scan opens the device camera (rear preferred where camera choice is exposed) and reads frames from a `<video>` element, using `BarcodeDetector` for `qr_code` when available and a small bundled QR decoder library otherwise. A decoded string feeds the same normalised decode path as the typed field. The camera stream stops when scanning stops, the dialog closes, or the flow completes. When camera APIs are missing, permission is denied, or no camera is present, the screen explains this in German and English and the typed field stays fully usable. This adds the bundled decoder as a UI-layer dependency and keeps the engine pure.

**Spec:** `.scratch/pet-exchange/spec.md` — **Implementation Decisions** (*QR display and camera scanning*, *UI*), **Testing Decisions** (Seam 3). Spec delta in `.scratch/kitten-game-v1/spec.md`: **Testing Decisions**.

**Blocked by:** 03: Pet Exchange dialogs with QR display and typed codes.

**Status:** ready-for-agent

- [ ] Both the Receive screen (**Exchange Code**) and the Send screen (**Thank-you Code**) offer a scan action that starts the camera only on explicit player action and stops all media tracks on stop, dialog close, and flow completion.
- [ ] Scanning uses `BarcodeDetector` for `qr_code` where supported and falls back to a bundled QR decoder over video frames otherwise; both paths hand the raw decoded string to the shared normalised decode path.
- [ ] Missing camera APIs, denied permission, and no camera all show a clear player-facing message in German and English while the typed field continues to work.
- [ ] Decoded codes produce the same receive/redeem results and rejections as typed codes, with no state change on invalid codes.
- [ ] The decoder library is added to the manifest as a bundled UI-layer dependency; the engine remains dependency-free.
- [ ] Scanner orchestration and fallback are unit-tested with fakes where practical (availability detection, decoder choice, stream cleanup on stop/close); automated e2e does not require a real camera, and the typed-code e2e path remains the flow coverage.
- [ ] `docs/specs/pet-exchange.md` and `docs/architecture.md` are updated for the scanner adapter and dependencies in the same commit.
- [ ] The ticket file's `Status:` flips to `done` with an implementation note under `## Comments` in the same commit, and `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass.

## Comments
