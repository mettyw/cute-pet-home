# 49: Shop and closet dialogs — replace bottom back button with a top-left arrow icon button

**What to build:** In the shop (catalog) and closet dialogs, remove the "Back to room" button from the bottom and replace it with a button in the top-left corner that contains only an arrow-left icon. The button keeps the same leave behavior (returns to the room) and test ids (`leave-catalog`, `leave-closet`).

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Remove the bottom `leave-button` ("Back to room") from the shop dialog (`src/ui/catalog.ts`)
- [x] Remove the bottom `leave-button` ("Back to room") from the closet dialog (`src/ui/closet.ts`)
- [x] Add a top-left back button containing only an arrow-left icon (e.g. `public/assets/icons/arrow-left.svg`) to both dialogs
- [x] The top-left button keeps the leave behavior and test ids (`leave-catalog`, `leave-closet`)
- [x] The arrow-left icon button is accessible (aria-label / title) and styled consistently with the existing icon buttons
- [x] Build and existing test suite pass with no regressions

## Comments

Implementation note: both dialogs now render a top-left `minigame-button dialog-back-button` button (built by `src/ui/back-button.ts`) with `assets/icons/arrow-left.svg` and `aria-label`/`title` from the existing `backToRoom` string, keeping test ids `leave-catalog` / `leave-closet`; the bottom `leave-button` was removed from both dialogs. Spec section changed: Implementation Decisions → Closet. Covered by the new e2e test "shop and closet dialogs return to the room with a top-left arrow icon button".

Verification: typecheck, build, and all 61 Playwright e2e tests pass. `npm test` has one pre-existing, unrelated failure present at `90c424c` (`test/pet-asset.test.ts` munching cookie size expects `.pet-wrap` to contain `cqw`).
