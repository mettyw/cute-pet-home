# Spec: Economy and catalog

**Status:** current

> Consolidates the economy, shop, catalog, prices, and purchase rules from the living
> game spec and the capybara-pet, reindeer-pet, and multi-pet-prep feature specs.
> Implements ADR-0002 (config-driven content), ADR-0010 (purchasable pet eggs and one
> growing Pet at a time, amended by ADR-0020), ADR-0013 (random starting pet), and
> ADR-0020 (any number of Pets per Pet Definition).

## Coins

Starting balance: 1 coin. Every completed minigame round awards exactly one coin regardless
of performance. Coins buy stable, always-available cosmetics: pet outfits, room items, pet
eggs, and cookies.

## Prices

Basic items cost 1 coin, most cost 2, standout items cost 3, and the premium **Makeup Mirror**
Room Item costs 7 coins. Every Pet Definition carries an `eggPrice` (the price of its egg in
the shop's Eggs category). A Pet Definition without `eggPrice` is not for sale.

## Catalog

The catalog contains room items, outfits, and fixtures:

- **Room items** (`kind: "room"`): bought and placed in the Room. Interactable ones —
  those with a non-null `interaction`, whether pet-play items (sofa, trampoline, swing)
  or the drop-dialog **Makeup Mirror** — are permanent once bought: the engine refuses
  removal and duplicate purchase, and an older save that owned one without listing it as
  placed has it placed again on load. Non-interactable ones can be removed back to owned
  inventory for free. The **Makeup Mirror** costs 7 coins, has no dedicated shop
  category, auto-places on purchase, shows the disabled localized "In the room" state
  (`Im Zimmer` / `In the room`) with no Remove/Place action, and is removed from owned
  and placed items by the debug purchase reset. It has no **Room Prompt**, no play or
  autonomous interaction, and is never a **Desire** target.
- **Outfits** (`kind: "outfit"`): bought per Pet in that Pet's Closet. Categories:
  sunglasses, hats, scarfs, shoes. Accessories in the same category are mutually exclusive
  per Pet. Shipped outfits: `sunglasses-cool` (2), `sunglasses-cute` (3),
  `sunglasses-googly` (1), `hat-beanie` (3), `hat-bow` (1), `scarf-cozy` (2), `shoes` (1),
  `shoes-sneakers` (1), `sunglasses-star` (1), `sunglasses-heart` (1), `hat-beret` (1),
  `hat-crown` (1), `scarf-striped` (1), `scarf-bow` (1), `shoes-boots` (1),
  `shoes-sandals` (1).
- **Fixtures** (`kind: "fixture"`): always present, never for sale, never removable. The
  Wardrobe is the only fixture.

### Shop layout

The Shop category rail is a horizontal, non-wrapping, scrollable tab row across the top
of the dialog content. It retains `catalog-category-<category>` test ids and localized
labels; the active tab has clear selected styling. The active category's cards render in
the remaining dialog area as a responsive grid, using multiple columns on phones and
desktop, and the grid area scrolls vertically while the dialog header and tabs stay fixed.
Cookies, Eggs, empty egg messaging, and room items all use this grid layout.

## Pet eggs

Every Pet Definition with an `eggPrice` can be bought as an egg in the shop's Eggs
category, including repeatedly. Buying an egg adds a new independent Pet in the egg
stage with its own Pet ID, freshly drawn Coat, and fresh progress. Rules:

- Any number of Pets of one Pet Definition may coexist; owning one or more Pets of an
  animal in any stage (egg, hatchling, or grown) never removes or blocks its egg.
- Only one Pet at a time may be in the egg stage or the Baby Stage, so an egg can be
  bought only while no egg or Hatchling is waiting, regardless of animal kind.
- Every priced Pet Definition's egg is always listed in the Eggs category, including the
  starter's animal and animals already owned; owned eggs are never hidden.
- The shop disables an egg when the player cannot afford it or another egg/Hatchling is
  waiting, showing the localized one-egg-at-a-time hint while busy. An egg card stays
  listed after purchase.
- Unpriced definitions are not listed. If a config has no priced definitions at all, the
  Eggs category shows a neutral localized no-eggs-for-sale message rather than an
  ownership claim.

## Cookies

Cookies are a depletable consumable. The player starts with a configured number, buys a
bundle for a configured price in the shop, and feeding consumes one cookie. Feeding is
refused when the jar is empty. The HUD shows the current cookie count in a small cookie
indicator to the right of the coin indicator.

## Purchases are permanent

Everything the player buys stays theirs forever. Purchases persist across reloads. No
refunds are needed since nothing is consumed.
