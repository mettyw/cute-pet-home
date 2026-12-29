# Spec: Economy and catalog

**Status:** current

> Consolidates the economy, shop, catalog, prices, and purchase rules from the living
> game spec and the capybara-pet, reindeer-pet, and multi-pet-prep feature specs.
> Implements ADR-0002 (config-driven content), ADR-0010 (purchasable pet eggs, unique
> pets), and ADR-0013 (random starting pet).

## Coins

Starting balance: 1 coin. Every completed minigame round awards exactly one coin regardless
of performance. Coins buy stable, always-available cosmetics: pet outfits, room items, pet
eggs, and cookies.

## Prices

Basic items cost 1 coin, most cost 2, standout items cost 3. Every Pet Definition carries
an `eggPrice` (the price of its egg in the shop's Eggs category). A Pet Definition without
`eggPrice` is not for sale.

## Catalog

The catalog contains room items, outfits, and fixtures:

- **Room items** (`kind: "room"`): bought and placed in the Room. Interactable ones
  (sofa, trampoline, swing) are permanent once bought. Non-interactable ones can be
  removed back to owned inventory for free.
- **Outfits** (`kind: "outfit"`): bought per Pet in that Pet's Closet. Categories:
  sunglasses, hats, scarfs, shoes. Accessories in the same category are mutually exclusive
  per Pet.
- **Fixtures** (`kind: "fixture"`): always present, never for sale, never removable. The
  Wardrobe is the only fixture.

## Pet eggs

Every Pet Definition with an `eggPrice` can be bought as an egg in the shop's Eggs
category. Buying an egg adds that Pet in the egg stage. Rules:

- Each Pet can exist only once in any stage (egg, hatchling, or grown).
- Only one Pet at a time may be in the egg stage or the Baby Stage, so an egg can be
  bought only while no egg or Hatchling is waiting.
- Owned pets (including the drawn starter) are not sold in the shop.
- The shop hides eggs for pets the player already owns and shows the egg as disabled when
  the player cannot afford it or another egg/Hatchling is waiting.

## Cookies

Cookies are a depletable consumable. The player starts with a configured number, buys a
bundle for a configured price in the shop, and feeding consumes one cookie. Feeding is
refused when the jar is empty. The HUD shows the current cookie count in a small cookie
indicator to the right of the coin indicator.

## Purchases are permanent

Everything the player buys stays theirs forever. Purchases persist across reloads. No
refunds are needed since nothing is consumed.
