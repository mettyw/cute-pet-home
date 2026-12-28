# 40: Make the super happy animation more cute

**What to build:** Make the kitten's super-happy expression (`face-super-happy` in `public/assets/kitten.svg`, shown when `data-expression='super-happy'`) more cute and expressive. The super-happy state is triggered after an interaction and lasts `superHappySeconds` (6s). Add a more pronounced cute animation (e.g. bigger sparkles, a wagging tail, a hop, or rosier cheeks) so the super-happy mood is unmistakable and delightful.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Super-happy expression (`face-super-happy` in `public/assets/kitten.svg`) made more cute/expressive
- [x] Super-happy state gets a more pronounced animation (e.g. tail wag, hop, sparkles, bigger blush) beyond the static face
- [x] Animation plays while `data-expression='super-happy'` is active and stops when it reverts to neutral/happy
- [x] Build and existing test suite pass with no regressions

## Comments

- `face-super-happy` now has rosier cheeks (inner blush layer + blush lines, grouped as `.blush.blush-l` / `.blush.blush-r`), a grouped `.super-mouth`, and five bigger `.sparkle.sparkle-1..5` stars (within the pet-sprite limit of 6 sparkles).
- New CSS scoped to `.kitten-wrap[data-expression='super-happy']`: `super-happy-hop` on the inner `.kitten svg` (skipped during sofa nap and trampoline bounce so it composes with the wrapper animations and the `data-facing='left'` flip), `super-tail-wag` on `.tail` (skipped during sofa nap), faster ear twitch, `super-sparkle` twinkle on the sparkles, and `super-blush` pulse on the cheeks. All stop automatically when `data-expression` changes.
- Tests: new `test/kitten-asset.test.ts` (anchors preserved, cute elements present, CSS rules scoped without overriding wrapper transforms) and e2e assertions in `test/e2e/game.spec.ts` that the animation applies while super-happy (including on the trampoline) and stops when reverting to happy.
- Verified: `npx tsc --noEmit`, `npx vitest run` (167 passed), `npm run build`, `E2E_PORT=5293 npx playwright test` (25 passed).
