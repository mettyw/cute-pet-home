# 49: Shop and closet dialogs — replace bottom back button with a top-left arrow icon button

**What to build:** In the shop (catalog) and closet dialogs, remove the "Back to room" button from the bottom and replace it with a button in the top-left corner that contains only an arrow-left icon. The button keeps the same leave behavior (returns to the room) and test ids (`leave-catalog`, `leave-closet`).

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Remove the bottom `leave-button` ("Back to room") from the shop dialog (`src/ui/catalog.ts`)
- [ ] Remove the bottom `leave-button` ("Back to room") from the closet dialog (`src/ui/closet.ts`)
- [ ] Add a top-left back button containing only an arrow-left icon (e.g. `public/assets/icons/arrow-left.svg`) to both dialogs
- [ ] The top-left button keeps the leave behavior and test ids (`leave-catalog`, `leave-closet`)
- [ ] The arrow-left icon button is accessible (aria-label / title) and styled consistently with the existing icon buttons
- [ ] Build and existing test suite pass with no regressions

## Comments
