# 67: Show and edit the Pet name inside the Closet dialog, not over the Wardrobe

**What to build:** The Grown Pets' name labels currently sit over the Wardrobe in the Room. Remove those Room labels; instead show the Pet's name and let the player edit it inside that Pet's Closet (wardrobe) dialog. The dialog header next to the back button currently carries a fixed title ("Mimis Schrank" / "Mimi's closet"); drop the fixed part so the header shows only the Pet's name, with an edit icon after the name in the same line that opens the rename prompt.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Remove the per-Grown-Pet name labels (and their anchor/pane exclusion/CSS contract) from the Room over the Wardrobe; the HUD keeps no names either
- [x] The Closet dialog header shows only the Pet's name next to the back button, with no fixed "Schrank"/"closet" text, and an edit icon directly after the name on the same line
- [x] Tapping the edit icon opens the existing rename prompt; the updated name shows in the header, persists through save/reload, and updates only that Pet
- [x] An unnamed Grown Pet keeps the generic "Dein Haustier"/"Your pet" header fallback until named
- [x] Long names truncate inside the header instead of pushing the edit icon off screen
- [x] Update e2e coverage and docs/specs; build and full suite pass

## Comments

- Removed `renderWardrobeNames`, the wardrobe anchor, `onRenamePet` on `renderRoom`, the `WARDROBE_NAMES_*` room-contract constants, the `.wardrobe-names*` CSS, and the pan exclusion in `src/main.ts`.
- `src/ui/dialog-layout.ts` gained an optional `edit` action rendered after the title inside a `.dialog-heading` flex group (shared header line). `src/ui/closet.ts` passes the Pet name as the title (no `getClosetTitle`; removed along with its unit test) and an `edit-pet-name` button wired to `promptPetName` in `src/main.ts`. Added the `editPetName` translation key and a kawaii pencil icon at `public/assets/icons/edit.svg`.

Spec sections changed: `.scratch/kitten-game-v1/spec.md` **Room**, **Closet**, and **Naming**; `.scratch/capybara-pet/spec.md` **Room**; `.scratch/pet-exchange/spec.md` **Pet Name rule and save v7**; `.scratch/reindeer-pet/spec.md` and `.scratch/zebra-pet/spec.md` test descriptions; `.scratch/multi-pet-prep/spec.md` requirement 82, **Generic pet vocabulary**, and **Localization**; `.scratch/pet-coats/spec.md` **UI rendering** impact; `docs/specs/closet-outfits.md` **Wardrobe**; `docs/specs/room-layout.md` **Pet names**; `docs/architecture.md` **Pet names**; `docs/ui-style-guide.md` **Dialog screens** and pill-label list.
