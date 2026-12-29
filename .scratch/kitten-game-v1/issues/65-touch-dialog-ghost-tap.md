# 65: Touch taps open dialogs without ghost-tap dismissal

**What to build:** On touch screens, tapping the Play button opens the minigame dialog and leaves it open; holding a long press or dragging the pointer must not be needed. Tapping the Closet back button returns to the Room without starting a minigame.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Screen-opening buttons (Play/minigame and Shop/catalog) activate on `click`, after the touch tap's pointer events finish
- [x] The shared dialog back button closes the Closet on `click`; the `leave-closet` pointerdown path is removed while outfit equip still refreshes the Closet
- [x] Mobile touch e2e covers tapping Play, Shop, and the Closet back button, waiting past the synthesized trailing click
- [x] Typecheck, unit, build, and e2e suites pass

## Comments

Implementation note: moving `open-minigame` and `open-catalog` from the Room `pointerdown` handler to a `click` listener stops the Room re-rendering mid-tap, so the touch tap's trailing synthesized click can no longer land on the new dialog's top-left back button. `leave-closet` was the last Room `pointerdown` dialog transition; it moved onto the shared back button's `click` callback (with `onEquip` separated from `onLeave` in `renderCloset`), preventing the reverse ghost tap where closing the Closet started a minigame. `touchTap` in the e2e spec drives real touch events through CDP.

Spec section changed: Implementation Decisions → **Dialog screens**.
