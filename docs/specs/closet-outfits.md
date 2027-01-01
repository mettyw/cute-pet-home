# Spec: Closet and outfits

**Status:** current

> Consolidates the Closet, outfit, and wardrobe rules from the living game spec and the
> capybara-pet, reindeer-pet, multi-pet-prep, and makeup-mirror feature specs. Implements
> ADR-0011 (wardrobe and per-pet outfits) and ADR-0019 (Coat Sections and Makeup Mirror
> dialog).

## Closet

A close-up view of one Pet where that Pet's owned outfits and accessories (sunglasses,
shoes, hats, scarfs) can be bought, freely equipped, and changed at no cost. The Closet
opens when a Grown Pet is dropped on the Wardrobe (ADR-0011); there is no closet icon
button.

Outfits are bought per Pet: an outfit bought in a Pet's Closet belongs to that Pet only,
and another Pet needs its own copy. Taking off a wearable accessory removes it only from
that Pet's equipped outfits; it stays owned by that Pet and can be worn again for free.

The Closet groups accessories into categories (sunglasses, hats, scarfs, shoes) with an
icon-only category rail to the left of the close-up Pet stage and a horizontal item list
below the close-up row. Outfit category buttons keep localized `aria-label` and `title`
values while decorative icons remain hidden from assistive technology. Outfits are bought and equipped from
the closet only; the shop has no outfit category. Accessories in the same category are
mutually exclusive per Pet. The shipped outfit roster is:

- **Sunglasses**: `sunglasses-cool` (2 coins), `sunglasses-cute` (3 coins),
  `sunglasses-googly` (1 coin), `sunglasses-star` (1 coin), `sunglasses-heart` (1 coin)
- **Hats**: `hat-beanie` (3 coins), `hat-bow` (1 coin), `hat-beret` (1 coin),
  `hat-crown` (1 coin)
- **Scarfs**: `scarf-cozy` (2 coins), `scarf-striped` (1 coin), `scarf-bow` (1 coin)
- **Shoes**: `shoes` (1 coin), `shoes-sneakers` (1 coin), `shoes-boots` (1 coin),
  `shoes-sandals` (1 coin)

Dropping a Pet on the Wardrobe completes the optional 'visit the wardrobe' Room Prompt.

## Shared close-up stage and Makeup Mirror dialog

Both the Closet and the Makeup Mirror use the shared dialog layout
(`src/ui/dialog-layout.ts`) and one shared close-up stage (`src/ui/close-up.ts`): the same
stage box and Pet sizing, the inline Pet sprite with its coat attributes and palette
custom properties, its current expression, the accessible `role="img"` label, and
equipped-outfit overlays in the same positions. The Closet header shows the Pet's name and
the edit icon; the Makeup Mirror header shows a localized title naming the Pet (for
example "Mimis Schminkspiegel" / "Mimi's makeup mirror") with a localized label naming the
type of animal (the Pet Definition's `displayName`, for example "Kätzchen" / "Kitten")
directly below the title in the same header as the top-left back button (`leave-mirror`,
`backToRoom` label), so it has no outfit purchase or equip controls. The Makeup Mirror dialog opens when a Grown Pet is dropped on the placed
Makeup Mirror Room Item; it records the room interaction like the Wardrobe does.

The Makeup Mirror dialog has an icon-and-swatch-only category rail to the left of the
shared close-up stage, with one button per visible Coat
Section — Fur, Belly, and Markings, localized in German and English as "Fell", "Bauch",
"Muster" / "Fur", "Belly", "Markings" — and the active category uses the Closet's active
styling. Each category button carries a current-color patch in the section's
representative role (`furMid` for Fur, `bellyDark` for Belly, `marking` for Markings)
resolved from the Pet's current section palette; the patch updates immediately whenever
the color changes. Markings is omitted when the resolved Pattern is `plain`; Fur and Belly
always remain. The active section is kept in host session state across dialog openings,
defaults to the first visible section, is clamped to the visible sections when the Pet's
pattern hides the active one, and is not persisted in the save.

Selecting a category fills a horizontal touch-friendly option list with one free button
per Palette in the Pet Definition's configured `palettes`, in config order. Each option
shows that palette's representative role color for the section, has an accessible label
naming its section and position (internal palette IDs are never shown as player-facing
text), and carries no price, coin icon, Buy/Wear text, affordability disabled state, or
ownership state. The Pet's current section palette is marked selected with active
styling, `aria-pressed="true"`, and a visible selection marker. Choosing an option applies
it immediately through the pure engine section-color operation, saves, and re-renders the
dialog so the close-up Pet, category patch, and selected option all reflect the change;
Coins and ownership state stay untouched, choosing the current color is a harmless no-op,
and repeated changes work. A dialog re-render restores keyboard focus to the rebuilt
control with the same test id (so choosing an option by keyboard leaves focus on the newly
selected option and category buttons keep their focus). The next opening of the mirror
(and a language switch while it is open) re-renders with the same session active section
and localized labels; reset clears the mirror session state. Color patches resolve from
the species palette definition asset and fall back safely when a role is missing or
invalid.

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
