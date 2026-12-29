# 64: Show a small cookie indicator in the HUD to the right of the coins

**What to build:** Show the current cookie count as a small cookie indicator in the top
HUD row directly to the right of the coin indicator. It updates whenever cookies are
eaten, bought, added by debug, reset, or loaded from a save, and the row stays usable
with multi-digit counts and long Pet Names on narrow phones.

**Spec:** `.scratch/kitten-game-v1/spec.md` — **Implementation Decisions** (*Economy*);
`docs/specs/economy-catalog.md` — **Cookies**.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] A small cookie indicator sits in the top HUD row to the right of the coin indicator
- [x] It shows the current cookie count and updates when cookies are eaten, bought, added by debug, reset, or reloaded
- [x] Its accessible label is localized in German and English
- [x] The HUD keeps the counters, centered name labels, and settings button clear of each other on narrow phones, including long Pet Names and multi-digit counts
- [x] Build and existing test suite pass with no regressions

## Comments

Implementation note: `renderHud` renders the coin and cookie counters in a shared
`.hud-counters` group, with the cookie indicator showing the true cookie count (unlike
the jar's capped 0–3 visual) and a localized `aria-label`. The HUD grid gives the outer
counter and settings columns their content width so long Pet Name chips ellipsize into
the middle column without overlapping or clipping their shadows.

Spec sections changed: `.scratch/kitten-game-v1/spec.md` — Implementation Decisions →
**Economy**; `docs/specs/economy-catalog.md` — **Cookies**; `docs/architecture.md` —
module structure `hud.ts`.
