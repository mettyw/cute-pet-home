# 33: Pet facial expressions — neutral, happy, very happy

**What to build:** Give the grown kitten facial expressions that reflect its mood. The kitten cycles between neutral, happy, and very happy. Very happy is shown right after an interaction (tap or play with an item). There is a cooldown of a few seconds between expression changes. Switching between neutral and happy is random, with neutral being the most common state.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] Grown kitten has facial expressions: neutral, happy, very happy
- [x] Very happy expression is shown right after an interaction (tap or item play)
- [x] Cooldown of a few seconds between expression changes
- [x] Neutral↔happy switching is random; neutral is the most common state
- [x] Expressions are drawn via the kitten SVG (eye/mouth groups) and/or CSS, driven by engine state
- [x] Engine tests cover expression transitions and cooldown
- [x] Build and existing test suite pass with no regressions

## Comments

## Comments

- Implemented directly: `PetExpression` (`neutral` | `happy` | `very-happy`) in engine state; config gains `expressionCooldownSeconds` (4), `happyChance` (0.35, so neutral stays most common), `veryHappySeconds` (2.5). `petReaction` (tap) and `startPetInteraction` (item play, dragged or autonomous) call `showVeryHappy`; `updatePetExpression` runs each frame, returns very happy to neutral after its window, and otherwise rolls neutral/happy only after the cooldown. The kitten SVG now has `face-neutral` / `face-happy` / `face-very-happy` groups (eyes, mouth, sparkles) and is inlined into the room and closet so CSS shows the group matching `data-expression`. Engine tests cover transitions, cooldown, chance, very-happy after tap/item, and non-grown stage; an e2e test asserts neutral → very happy after a tap → neutral. Verified all three expressions visually via screenshots.
