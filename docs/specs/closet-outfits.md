# Spec: Closet and outfits

**Status:** current

> Consolidates the Closet, outfit, and wardrobe rules from the living game spec and the
> capybara-pet, reindeer-pet, and multi-pet-prep feature specs. Implements ADR-0011
> (wardrobe and per-pet outfits).

## Closet

A close-up view of one Pet where that Pet's owned outfits and accessories (sunglasses,
shoes, hats, scarfs) can be bought, freely equipped, and changed at no cost. The Closet
opens when a Grown Pet is dropped on the Wardrobe (ADR-0011); there is no closet icon
button.

Outfits are bought per Pet: an outfit bought in a Pet's Closet belongs to that Pet only,
and another Pet needs its own copy. Taking off a wearable accessory removes it only from
that Pet's equipped outfits; it stays owned by that Pet and can be worn again for free.

The Closet groups accessories into categories (sunglasses, hats, scarfs, shoes) with a
vertical category rail and a horizontal item list. Outfits are bought and equipped from
the closet only; the shop has no outfit category. Accessories in the same category are
mutually exclusive per Pet.

Dropping a Pet on the Wardrobe completes the optional 'visit the wardrobe' Room Prompt.

## Wardrobe

The Wardrobe is an always-present room object, configured as a catalog fixture
(`kind: "fixture"`, `interaction: "closet"`). It is listed in `starterFurniture`, always
placed (including in older saves), never listed in the shop, and never sold. Dropping a
Grown Pet on it opens that Pet's Closet and records the room interaction. The Closet dialog header shows only the Pet's name next to the back button, with an edit
icon after the name in the same line that opens that Pet's rename prompt; the Room shows
no Pet name labels.

## Outfits

Every outfit fits every Pet. Outfits keep the shared overlay positions and anchors. All
existing outfits fit every configured Pet.
