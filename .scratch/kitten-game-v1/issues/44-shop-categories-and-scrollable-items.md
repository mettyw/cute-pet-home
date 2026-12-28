# 44: Shop and closet categories with vertical category scrolling and horizontal item scrolling

**What to build:** Add categories to both shops (the room-item shop/catalog and the closet/wardrobe). Categories are switched by vertical touch scrolling, and within a category items scroll horizontally when they overflow the width. This keeps both shops usable on phones as the catalog grows (room items, outfits, hats, scarfs, cookies).

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Both the shop (catalog) and the closet group their items into categories (e.g. room items, outfits, cookies for the shop; outfits/hats/scarfs for the closet)
- [x] Categories are switched by vertical touch scrolling (a category picker or vertical category list)
- [x] Within a category, items scroll horizontally when they overflow the available width (horizontal item list, not a wrapping grid)
- [x] Touch scrolling works on phones; mouse wheel/scrollbar works on desktop
- [x] Buy/wear/take off/place/remove behavior unchanged within the new layout
- [x] Leave/back button remains accessible at the bottom of each shop
- [x] Build and existing test suite pass with no regressions

## Comments

Implemented on branch `ticket/44-shop-categories` (commit dd6b221). Both shops now use a vertical category rail (`category-rail` / `category-button`) that switches the active category, and a horizontal item list (`catalog-list` / `closet-list` with `overflow-x: auto`) that scrolls by touch on phones and by wheel/scrollbar on desktop. The shop groups room items, outfits, and snacks (cookies); the closet groups sunglasses, hats, scarfs, and shoes (mapped by item id prefix). Active category is persisted in `main.ts` across re-renders so it survives buy/wear actions. Buy/wear/take-off/place/remove behavior and the leave/back button are unchanged. i18n category labels added (de+en). Existing e2e tests updated for categories; new e2e coverage added for category switching. `tsc --noEmit`, `vitest run`, and Playwright (port 5298) all pass.
