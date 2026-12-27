# 28: Touch interaction animation more visible — eyes change and tail wiggle more

**What to build:** Make the grown kitten's touch/reaction animation more visible and expressive. When the player taps the kitten, the reaction should clearly change the eyes (e.g. a happy squint or wider blink) and wiggle the tail more pronouncedly, in addition to (or instead of) the current subtle hop. The animation should be unmistakable as a reaction to being touched.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] Touch/reaction animation clearly changes the kitten's eyes (e.g. happy squint / wide blink / eye shape change)
- [ ] Touch/reaction animation wiggles the tail more pronouncedly than the idle sway
- [ ] Animation plays when the kitten is tapped (and on drag-drop play interactions if applicable)
- [ ] Animation is short and self-contained; kitten returns to idle afterward
- [ ] Build and existing test suite pass with no regressions

## Comments

- Note: ticket 33 (done) now switches the kitten to the very-happy face (closed smiling eyes + sparkles) on tap, so the eye-change part is largely covered; the remaining work is the more pronounced tail wiggle during the reaction.

- Update: the kitten SVG now has `.paw-l` / `.paw-r` groups and a walk cycle (ticket 38), and the tail is a single clean curved shape. The remaining work is a more pronounced tail wiggle during the tap reaction (e.g. a dedicated reaction animation on `.tail` while `data-reacting='true'`).

- Update: the happy and super-happy expressions were refined (ticket 33 follow-up) and the pet now stays neutral while a desire is active; the remaining work is still the pronounced tail wiggle on tap.
