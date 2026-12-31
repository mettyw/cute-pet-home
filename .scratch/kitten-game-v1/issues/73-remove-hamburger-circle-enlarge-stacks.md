# 73: Remove the circle from the hamburger menu icon and make the hamburger stacks larger

**What to build:** Change the settings hamburger icon (`public/assets/icons/settings.svg`) so that:
- The ellipse/circle shadow at the bottom (`<ellipse cx="32" cy="57" rx="19" ry="3.2" fill="#e8a8c0" opacity="0.3"/>`) is removed, leaving only the three hamburger stacks.
- The hamburger stacks are made a bit larger (increase the `stroke-width` of the outer path from `12` and the inner path from `7`, and/or widen the path endpoints from `M18`/`H46` so the stacks are more prominent).

The settings button itself (`.settings-button` in `src/style.css`, `width: 2.8rem; height: 2.8rem; border-radius: 50%`) stays unchanged — only the icon SVG is revised. No behavioral changes, no new test hooks, no config or save changes. Add focused Playwright e2e assertions that the settings icon still loads (`src="assets/icons/settings.svg"`) and that the ellipse/circle element is absent from the rendered icon, at phone and desktop sizes.

**Spec:** `.scratch/kitten-game-v1/spec.md` — **Settings** section (icon no longer has a circle/shadow, stacks are larger) if the icon appearance is described there; **Testing Decisions** (add icon assertions). Spec delta: update `.scratch/kitten-game-v1/spec.md` if needed.

**Blocked by:** None (can start immediately; the settings icon predates the current tickets).

**Status:** done

## Comments

Implementation note: removed the bottom `<ellipse>` shadow from `public/assets/icons/settings.svg` and enlarged the hamburger stacks (wider paths `M16 20 H48`, outer stroke `16`, inner stroke `10`), leaving only the three stacks plus the top highlight and sparkle; `.settings-button` CSS is unchanged. Updated `.scratch/kitten-game-v1/spec.md` Testing Decisions with the icon assertions and added a Playwright test at phone/desktop sizes verifying the icon loads (`assets/icons/settings.svg`, `naturalWidth > 0`) and the SVG contains no `<ellipse>` or `<circle>` while keeping the three stack paths.
