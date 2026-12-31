# 80: Reward minigames according to effort — 1, 2, 3 Coins

**What to build:** Stop paying every completed minigame round exactly one coin. Give harder minigames a bigger reward so effort is reflected: **Memory awards 1 Coin, Cannon (the rocket game) awards 2 Coins, and Cookie Jump awards 3 Coins** per completed round. Misses, leaving mid-round, and incomplete rounds still award nothing, and there is no timer, penalty, or cap change.

- **Config-driven rewards:** add a `rewardCoins` number to each minigame's config section in `public/config/game.json` and `Config` (`src/engine/types.ts`): `memory.rewardCoins: 1`, `cannon.rewardCoins: 2`, `cookieJump.rewardCoins: 3`. Update all hand-written `Config` test fixtures to include these fields. Extend `test/config.test.ts` to assert the shipped values are 1/2/3 positive integers (or validate all minigame rewardCoins as positive integers); no save, save-version, catalog, or other config changes.
- **Engine rewards:** `completeMemoryRound`, `completeCannonRound`, and `completeCookieJumpRound` in `src/engine/minigame.ts` must award `config.memory.rewardCoins`, `config.cannon.rewardCoins`, and `config.cookieJump.rewardCoins` respectively (pass `config` into the complete functions from `src/main.ts` and update unit tests), adding that amount to `state.coins` only when the round is complete and clearing `state.minigame` as today. Coins are the existing gold **Coins** currency; do not add a new currency or reward formula based on performance.
- **Reward presentation:** update `showMinigameReward` in `src/ui/reward.ts` (and its `src/main.ts` callers) to receive the awarded coin count so the pop animation visibly communicates the amount (for example `🪙 ×2` / `🪙 ×3` or a small stack of coin icons; 1 coin can keep the current single-coin look). Keep `data-testid="minigame-reward"`, the sparkles/confetti, the `pointer-events: none` overlay, and the existing short self-dismissal timing; no new i18n keys needed for numeric `×N` display.
- **Unchanged behavior:** random minigame selection, round rules, aiming/jumping/matching mechanics, coin spending, HUD coin display, debug coins, Pet Exchange bonus, and persistence stay as they are. Each completed round saves the higher coin balance through the existing save flow, and rewards remain repeatable with no cap.

**Spec:** `docs/specs/minigames.md` — **Overview**, **Cannon**, **Cookie Jump**, **Rules common to all minigames** (replace "exactly one coin" with the configured 1/2/3 rewards); `docs/specs/game-overview.md` — **Solution** (varied minigame rewards); `docs/specs/economy-catalog.md` — **Coins**; `docs/architecture.md` — minigame/config notes where the reward rule or config shape is described; `.scratch/kitten-game-v1/spec.md` — **Solution**, **User Stories** (add a reward-by-effort story), **Implementation Decisions — Minigames**, **Configuration** (`rewardCoins` fields), **Testing Decisions**. Spec delta: update these sections in the same commit as the implementation.

**Blocked by:** None (minigames, completion handlers, and reward animation already exist).

**Status:** ready-for-agent

- [ ] `memory.rewardCoins: 1`, `cannon.rewardCoins: 2`, `cookieJump.rewardCoins: 3` exist in config and `Config`, with all test fixtures updated
- [ ] Completing Memory awards 1 Coin, Cannon awards 2 Coins, and Cookie Jump awards 3 Coins; incomplete rounds, misses, and leaving award 0
- [ ] Repeated completions keep awarding the configured amount with no cap, and the new balance persists through the existing save flow
- [ ] The reward animation visibly shows the awarded coin count for 1, 2, and 3 coins while keeping `data-testid="minigame-reward"` and its dismissal timing
- [ ] Unit tests in `test/minigame.test.ts` assert each minigame's configured reward (and non-completion grants nothing); `test/config.test.ts` asserts the shipped 1/2/3 values; e2e tests assert updated coin totals per minigame
- [ ] No new currency, timer, penalty, save-version change, or minigame-rule change
- [ ] Specs listed under **Spec** are updated in the same commit
- [ ] `npm run typecheck`, `npm test`, `npm run build`, and `npm run test:e2e` pass

## Comments
