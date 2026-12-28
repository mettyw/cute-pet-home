# 50: Shop — remove the outfits category; outfits are sold in the wardrobe only

**What to build:** Remove the outfits part from the shop (catalog). Outfits are sold and equipped in the wardrobe (closet) only. The shop keeps its room items and snacks categories; the outfit category button and any outfit cards are gone. Adapt the design spec accordingly.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Remove the `outfit` category from the shop category rail (`src/ui/catalog.ts`)
- [x] Shop room-items category lists room items only; no outfit cards render in the shop
- [x] Remove the now-unused `categoryOutfits` i18n key and narrow the shop category type in `src/main.ts`
- [x] Outfits remain purchasable and equippable from the wardrobe (closet) only
- [x] Update the design spec (`.scratch/kitten-game-v1/spec.md`, **Closet** section) so the shop groups room items and snacks only
- [x] E2E coverage asserts the shop has no outfit category and no outfit cards
- [x] Build and existing test suite pass with no regressions

## Comments

Implemented: `ShopCategory` is now `'room' | 'snacks'`; `SHOP_CATEGORIES` no longer includes `'outfit'`; the room category filters `kind === 'room'`; `categoryOutfits` removed from `src/i18n.ts`; `activeCatalogCategory` in `src/main.ts` narrowed to `'room' | 'snacks'`. Updated the shop categories e2e test to assert the outfit category and outfit cards are absent.
- Spec delta (2026-12-28): update **Closet** in `.scratch/kitten-game-v1/spec.md` (shop groups room items and snacks only; no outfit category).
