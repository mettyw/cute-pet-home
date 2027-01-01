# 81: Improve the Closet (Wardrobe), Makeup Mirror, and Shop layouts

**What to build:** Rework the dialog content layouts for the **Closet** (opened from the **Wardrobe**), the **Makeup Mirror**, and the **Shop** so they are easier to use on phones and desktop. Keep all existing behavior, test ids, actions, and localized strings; this is a layout and presentation change only (no engine, config, save, or i18n copy changes except accessible labels reusing existing keys).

**Closet and Makeup Mirror dialogs**
- Put the category selection on the **left side of the close-up Pet picture**: use a two-column close-up area with a vertical category rail on the left and the shared `.closet-stage` Pet picture on the right (both dialogs use the same arrangement and keep the shared close-up stage, Pet sizing, coat, and outfit overlays unchanged so the shared-stage parity test still holds).
- Make category buttons **icon-only with a single color icon instead of visible text**:
  - In the **Closet**, add small single-color category icons (sunglasses, hats, scarfs, shoes — e.g. new simple SVG icons under `public/assets/icons/` following `docs/art-style-guide.md`) and show only the icon per category button instead of the category text label.
  - In the **Makeup Mirror**, show only the existing single-color section patch/swatch per category button (`mirror-category-patch-*`) and remove the visible `Fell`/`Bauch`/`Muster` (`Fur`/`Belly`/`Markings`) text label.
  - Keep every category button accessible: put the existing localized category/section name on `aria-label` and `title` (updated on language switch), hide decorative icons/swatches from duplicate announcement appropriately, and keep the existing test ids (`closet-category-<category>`, `mirror-category-<section>`, `mirror-category-patch-<section>`) and active/selected styling (`active`, `aria-pressed` on the Mirror, keyboard focus-visible outline).
- Keep the items for the active category in a **horizontally scrollable row below the close-up area**: Closet outfit cards in `closet-list` and Makeup Mirror palette color options in `mirror-list` sit below both the category rail and the Pet picture, scroll horizontally on touch (`overflow-x: auto`, touch-friendly), and keep all existing card/swatch test ids, actions, selected markers, and focus restoration behavior.

**Shop dialog**
- Replace the vertical category rail with a **tab-like layout**:
  - Render the Shop categories (`Raumgegenstände` / `Room items`, `Snacks`, `Eggs`) as a horizontal scrollable tab row across the top of the dialog content (`data-testid="catalog-category-rail"` remains, restyle it as horizontal tabs with `flex-wrap: nowrap` and `overflow-x: auto`; active tab styled clearly; keep `catalog-category-<category>` test ids and localized labels).
  - Below the tab row, render the active category's items as a **grid/matrix** (`display: grid`, responsive multi-column columns, e.g. fitting at least 2 columns on a phone and more on desktop) inside a **vertically scrollable** item area (`data-testid="catalog-list"` remains; `overflow-y: auto`, constrained to the remaining dialog height so the header and tab row stay fixed while the grid scrolls). Cards fill grid cells responsively; the empty-eggs message and all single/few-item categories (Snacks, Eggs) still render cleanly in the grid.
- Keep all existing shop test ids, category switching, card actions (Buy/Remove/Place/In room), egg busy/disabled hints, prices, cookie counts, and dialog header alignment/back-button behavior unchanged.

**Spec:** `docs/specs/closet-outfits.md` — **Closet**, **Shared close-up stage and Makeup Mirror dialog** (category rail left of the close-up, icon-only categories, horizontal item/option row below); `docs/specs/economy-catalog.md` — **Catalog** / add **Shop layout** (horizontal scrollable category tabs on top, vertically scrollable item grid below); `docs/ui-style-guide.md` — **Dialog screens** (icon-only category controls, scrollable tabs/grids, accessible names); `.scratch/kitten-game-v1/spec.md` — **User Stories** (update the category/list stories and add layout stories), **Implementation Decisions — Closet**, **Dialog screens** (and Shop/Catalog wording if present), **Testing Decisions**. Spec delta: update these sections in the same commit as the implementation.

**Blocked by:** None (the shared close-up stage, Closet, Makeup Mirror, and Shop dialogs already exist).

**Status:** done

- [ ] Closet and Makeup Mirror place the category rail to the left of the shared close-up Pet picture, with the Pet stage keeping its existing size/coat/outfit rendering
- [ ] Closet category buttons show single-color category icons only (no visible category text); Makeup Mirror category buttons show only the single-color section patch (no visible section text); all keep localized accessible labels/tooltips and active/selected styling
- [ ] Closet outfit cards and Makeup Mirror palette options remain below the close-up row and scroll horizontally on touch
- [ ] Shop categories are a horizontally scrollable tab row at the top of the dialog content
- [ ] Shop items render in a responsive multi-column grid below the tabs with vertical scrolling, while the dialog header and tab row stay fixed
- [ ] All existing Closet, Makeup Mirror, and Shop actions, test ids, accessibility labels, selected states, focus restoration, and localized labels continue to work
- [ ] Playwright e2e layout assertions cover phone and desktop: category rail left of the Pet stage in both close-up dialogs, icon/swatch-only category buttons with accessible names, horizontal item/option list below, Shop tabs above grid with horizontal scroll/no wrap, and Shop grid multi-column with vertical scroll
- [ ] Existing Closet/Makeup Mirror/Shop behavior tests and shared close-up stage parity test stay green
- [ ] Specs and UI style guide listed under **Spec** are updated in the same commit
- [ ] `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass

## Comments

- Implemented the left close-up category rails, icon-only Closet controls, swatch-only
  Makeup Mirror controls, horizontal Shop tabs, and responsive Shop grid in ticket
  `81-shop-closet-layout`. Updated the living and domain specs for the layout contract.
