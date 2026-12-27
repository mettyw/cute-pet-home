# 27: Bug — cannot edit the pet's name after it is set

**What to build:** Fix the bug that prevents the player from editing the pet's name. Today the "Name your kitten" button only renders when `state.petName` is empty, and at startup a default name is auto-assigned for a grown pet with no name. As a result the button never appears after the default name kicks in, and the read-only `pet-name` label replaces it, so the player can never change the name.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Bug confirmed: the name-kitten button disappears once a name (including the auto-assigned default) exists, so the name cannot be edited afterward
- [x] The player can open the name prompt to edit the pet's name at any time while grown (e.g. keep the edit button, or make the name label clickable)
- [x] Editing the name persists through save/restore
- [x] Engine tests cover setPetName behavior unchanged
- [x] Build and existing test suite pass with no regressions

## Comments

- Fixed by making the name label itself a tappable button that opens the rename prompt; the "Name your kitten" button still appears while the name is empty. Covered by the e2e test "the pet's name can be changed by tapping it", which also verifies persistence across reload.

## Comments
