# 60: Shared fixed dialog layout and top-left arrow back button on minigame screens

**What to build:** Refactor the shop, closet, and minigame screens to render through one shared dialog layout with a fixed header (top-left arrow back button, title, decorations) and a content area below. Use the shared top-left arrow back button on the minigame screens too, so every dialog returns to the room the same way.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] One shared layout implementation renders the fixed dialog frame (header with back button, title, decorations) for shop, closet, and all minigame screens
- [x] Minigame screens (memory, cannon, cookie-jump) use the top-left arrow-left icon back button, keep the `leave-minigame` test id and leave behavior, and drop the bottom `leave-button`
- [x] Back button is icon-only and accessible (aria-label / title from `backToRoom`)
- [x] Header stays at a fixed position above the screen content on every dialog screen; content remains centered and usable on phone and desktop
- [x] Build and existing test suite pass with no regressions

## Comments

Implementation note: `src/ui/dialog-layout.ts` provides `renderDialogLayout`, which clears the root and builds the shared `dialog-screen` / `dialog-header` frame: top-left arrow `dialog-back-button`, `dialog-title`, `aria-hidden` `dialog-decorations` sparkles, and a `dialog-content` body. Catalog, closet, memory, cannon, and cookie-jump all render through it; `src/ui/back-button.ts` and the bottom `leave-button` styles were removed. The e2e test "dialog screens share the top-left arrow back button and fixed layout" covers all five screens, including header alignment and decorations.

Spec section changed: Implementation Decisions → **Dialog screens** (new; replaces the shop/closet back-button sentence previously in **Closet**).
