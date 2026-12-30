# 08: Simplify the Pet Exchange flow: direct Settings actions, pet chooser, top-left back, QR-only codes

**What to build:** The Pet Exchange flow starts directly from the Settings dialog: Settings shows the **Send a Pet** and **Receive a Pet** buttons without the secondary Pet Exchange selection dialog. The Send a Pet chooser shows each eligible Pet itself (its sprite with Coat, name, and species). The "Only grown pets can travel" hint label and the bottom "Back to choices" button are removed; the shared dialog's top-left back button navigates one step back (code screen → Pet chooser; chooser, Receive, or received screen → Settings, or closes to the Room when opened from a game link). The text boxes displaying the Exchange Code and Thank-you Code strings are removed, leaving the QR codes.

**Spec:** `.scratch/pet-exchange/spec.md` — **Solution**, **User Stories** (4, 46–48), **Implementation Decisions** (*QR display and camera scanning*, *UI*, *Impact analysis*), **Testing Decisions** (Seam 3), **Further Notes**; main game spec **Solution**, user stories 182 and 221–223, **Testing Decisions** (secondary seam); `docs/specs/pet-exchange.md` **Overview**, **Sending and receiving**, **UI**; `docs/specs/game-overview.md`, `docs/architecture.md`, `GLOSSARY.md`.

**Blocked by:** 07: Exchange Code QR link opens the game and receives the Pet directly.

**Status:** done

- [x] Settings directly shows Send a Pet and Receive a Pet actions; the old Pet Exchange menu button and secondary selection screen are removed.
- [x] The Send a Pet chooser shows each eligible Pet's sprite with its Coat alongside name and species.
- [x] The "Only grown pets can travel" hint label under the chooser is removed.
- [x] The bottom "Back to choices" button is removed; the top-left dialog back button returns from the code screen to the chooser and from top-level exchange screens to Settings (or closes to the Room when opened from a game link).
- [x] The Exchange Code and Thank-you Code text boxes are removed; both screens show only their QR codes.
- [x] Browser e2e asserts the direct Settings actions, chooser pet sprite, removed label/back button/text boxes, and top-left back navigation, while keeping the full exchange, link, and camera-fallback coverage green.
- [x] Spec deltas are applied in the same commit across the Pet Exchange feature spec, current-design spec, game overview, architecture, glossary, and main game spec.
- [x] The ticket file's `Status:` flips to `done` with an implementation note under `## Comments` in the same commit, and `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass.

## Comments

- 2026-12-30: Implemented. Settings (`src/ui/settings.ts`) now renders `exchange-send-action` and `exchange-receive-action` directly in a `.settings-exchange-actions` group wired to `openExchangeFromSettings('send' | 'receive')`; the exchange `menu` view, `open-exchange` entry, `exchangeTitle`/`exchangeBackToMenu` strings, and menu styles were removed. The exchange send chooser renders an inline pet sprite (`exchange-pet-avatar`) with `applyPetCoat` and neutral face, plus name/species. Removed the grown-only hint under the chooser and the bottom back-to-choices button; the shared dialog top-left back button (`leave-exchange`) now calls `exchangeBack`, which navigates code → chooser and chooser/receive/received → Settings when opened from Settings, otherwise closes to the Room (Escape uses the same back path). Removed both code text boxes (`exchange-code` / `exchange-thankyou-code` and `.exchange-code-text`). Updated exchange i18n strings and all affected e2e tests; added assertions for direct Settings actions, the chooser avatar and Coat, removed hint/button/text, and top-left back navigation. Updated specs, architecture, glossary, and main game spec. Verified `npm run test:all`.
