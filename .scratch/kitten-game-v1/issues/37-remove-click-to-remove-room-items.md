# 37: Remove click-to-remove for room items

**What to build:** Clicking a placed room item in the room currently removes it from the room (returning it to owned inventory). Remove that click-to-remove behaviour so placed items in the room are not interactive for removal; removing a room item stays available from the shop (catalog) only.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Clicking a placed room item in the room does not remove it
- [x] Removing a placed item from the shop still works and persists across reload
- [x] Build and existing test suite pass with no regressions

## Comments

- Implemented directly: `renderRoom` drops its `onRemoveItem` callback and the click listener on placed catalog items; `main.ts` no longer passes a remove handler to `renderRoom`. The e2e test now asserts clicking a placed sofa leaves it in the room and removes it via the shop instead.
