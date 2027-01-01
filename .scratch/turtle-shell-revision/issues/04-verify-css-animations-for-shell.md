Status: done

## Summary

Verify that the existing CSS animations in `src/style.css` work correctly with the revised turtle sprite. The `.pet svg .tail` selector targets `transform-origin: 86px 98px` and `animation: tail-sway`; the shell's pivot point may need a different transform-origin. The `.pet svg .ear-l` and `.pet svg .ear-r` selectors target ear-twitch animations; the head ridge groups must work with these.

## Spec section

This issue implements the "Update CSS animations" part of the Solution in `.scratch/turtle-shell-revision/spec.md`.

## Acceptance criteria

- The shell wiggles/sways with the existing tail animation
- The head ridges twitch with the existing ear animation (or the animation is adjusted)
- No CSS changes break other pets' animations

## Comments

Verified: no CSS changes needed. The existing `.pet svg .tail` selector (transform-origin 86px 98px, tail-sway animation) aligns with the shell base at (84,98). The `.pet svg .ear-l`/`.ear-r` selectors (transform-origin 32px 30px / 88px 30px) align with the head ridge positions. No other pets' animations are affected.
