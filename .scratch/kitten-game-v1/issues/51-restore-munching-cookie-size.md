# 51: Restore the munching cookie's pre-wider-room size (rendered 3.6–4.5× too large)

**What to build:** When a Grown Pet eats a Snack, the munching cookie (`.pet-cookie`, `assets/snack.svg`) renders far larger than it did before the wider Room landed. `.pet-cookie` is absolutely positioned inside `.pet-wrap`, so its old percentage width (mobile `32.5%`, desktop `26%`) was relative to the Pet wrapper (27.5cqw mobile / 22cqw desktop), rendering at about 8.9cqw / 5.7cqw. Ticket 25 (`9aa42e5`, finished in `b635c78`) converted the width to `32.5cqw` / `26cqw`, which resolves against `#room` instead of `.pet-wrap`, making the cookie nearly as wide as the Pet. Restore the previous rendered size.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] `.pet-cookie` in `src/style.css` is sized relative to `.pet-wrap` again: restore `width: 32.5%` and the `width: 26%` override in the `@media (min-width: 720px)` block (not `cqw`)
- [x] While a Pet munches a cookie, the cookie renders at roughly 26% (desktop) / 32.5% (mobile) of the Pet wrapper's width (~5.7cqw / ~8.9cqw), not 26–32.5% of the viewport
- [x] Add or update a test asserting the munching cookie stays proportional to `.pet-wrap`, so a `cqw` regression is caught
- [x] Correct `docs/layout-scheme.md`, which currently lists `.pet-cookie` among the elements sized in `cqw` relative to the viewport
- [x] Build and existing test suite pass with no regressions

**Spec delta:** None — no spec section fixes the munching cookie's visual size; this ticket only restores the pre-ticket-25 rendering.

## Comments

- Regression introduced by ticket 25 (`9aa42e5` "Make the room 3x wider with touch-drag panning"; cqw conversion finished in `b635c78`). Before it, `.pet-cookie` was `width: 32.5%` (mobile) / `width: 26%` (desktop), resolving against `.pet-wrap` to ~8.9cqw / ~5.7cqw. After it, `cqw` resolves against `#room`, giving 32.5cqw / 26cqw — 3.6× larger on mobile and 4.5× larger on desktop.
- Implemented in `94c0b8d` (merged in `b894d38`): `.pet-cookie` is sized relative to `.pet-wrap` again (`32.5%` mobile, `26%` desktop), and `test/pet-asset.test.ts` asserts the cookie stays proportional to `.pet-wrap` instead of `cqw`. The ticket file was stranded on `ticket/58-consolidate-agent-docs` and reached `main` in the ticket 58 merge (`6064b37`).
