import { describe, expect, it } from 'vitest';
import { createEngine } from '../src/engine/engine';
import {
  completeCannonRound,
  completeCookieJumpRound,
  completeMemoryRound,
  dismissWrongPair,
  fireCannon,
  flipCard,
  isCannonRoundComplete,
  isCookieJumpInWindow,
  isCookieJumpRoundComplete,
  isMemoryRoundComplete,
  leaveMinigame,
  jumpCookie,
  setCannonAim,
  shuffle,
  startCannonRound,
  startCookieJumpRound,
  startMemoryRound,
  startRandomMinigame,
  tickCookieJump,
} from '../src/engine/minigame';
import type { Config } from '../src/engine/types';

const config: Config = {
  startingCoins: 1,
  starterFurniture: ['rug'],
  egg: { tapCountRange: [3, 6] },
  baby: { feedCountRange: [2, 4] },
  memory: { toyIds: ['ball', 'fish', 'star', 'heart'], rewardCoins: 1 },
  cookieJump: {
    scrollSpeed: 12,
    targetCookies: 5,
    jumpWindowSeconds: 0.6,
    jumpArcSeconds: 0.5,
    cookieSpacingY: 22,
    cookieXRange: [30, 70],
    rewardCoins: 3,
  },
  cannon: {
    gravity: 80,
    launchSpeed: 140,
    minAngle: 20,
    maxAngle: 80,
    minPower: 20,
    maxPower: 100,
    cannonPosition: { x: 10, y: 85 },
    targetXRange: [50, 85],
    targetYRange: [25, 55],
    targetRadius: 6,
    rewardCoins: 2,
  },
  cookies: { price: 1, bundleSize: 3, startingCookies: 3 },
  exchange: { thankYouCoins: 3 },
  pets: {
    list: [
      {
        id: 'kitten',
        displayName: { de: 'Kätzchen', en: 'Kitten' },
        defaultNames: ['Mimi', 'Luna', 'Momo'],
        palettes: ['cream', 'ginger', 'smoke', 'tuxedo'],
        patterns: ['plain', 'tabby', 'socks', 'calico'],
        assets: {
          sprite: 'assets/kitten.svg',
          hatchling: 'assets/hatchling.svg',
          egg: 'assets/egg.svg',
          palettes: 'assets/kitten-palettes.json',
        },
      },
    ],
  },
  pet: {
    wanderSpeed: 8,
    pointerOverSpeedFactor: 0.4,
    reactionSeconds: 1.5,
    interactionSeconds: 2,
    autonomousInteractionChance: 0.25,
    expressionCooldownSeconds: 4,
    happyChance: 0.35,
    veryHappySeconds: 2.5,
    superHappySeconds: 10,
    snackCravingChance: 0.5,
    snackCravingSeconds: 12,
    snackCravingCooldownSeconds: 50,
    itemDesireChance: 0.3,
    itemDesireSeconds: 12,
    itemDesireCooldownSeconds: 50,
    eatingSeconds: 1.6,
    heartsSeconds: 3,
  },
  catalog: [
    { id: 'sofa', kind: 'room', price: 2, position: { x: 86.04, y: 66 }, interaction: 'nap' },
    { id: 'trampoline', kind: 'room', price: 3, position: { x: -83.63, y: 78 }, interaction: 'bounce' },
    { id: 'sunglasses', kind: 'outfit', price: 1, position: { x: 0, y: 0 }, interaction: null, category: 'sunglasses' },
    { id: 'shoes', kind: 'outfit', price: 1, position: { x: 0, y: 0 }, interaction: null, category: 'shoes' },
  ],
  roomPrompts: [],
};

function startedRound() {
  const state = createEngine(config, null);
  startMemoryRound(state, config);
  return state;
}

function memoryRound(state: ReturnType<typeof createEngine>) {
  const round = state.minigame;
  if (!round || round.kind !== 'memory') throw new Error('expected memory round');
  return round;
}

describe('memory round setup', () => {
  it('creates eight cards as four shuffled pairs', () => {
    const state = startedRound();
    const round = memoryRound(state);
    expect(round.cards).toHaveLength(8);
    const counts = new Map<string, number>();
    for (const card of round.cards) {
      counts.set(card, (counts.get(card) ?? 0) + 1);
    }
    for (const toy of config.memory.toyIds) {
      expect(counts.get(toy)).toBe(2);
    }
  });

  it('shuffles differently across rounds often enough', () => {
    const orders = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const state = startedRound();
      orders.add(memoryRound(state).cards.join(','));
    }
    expect(orders.size).toBeGreaterThan(1);
  });
});

describe('flipping cards', () => {
  it('flips a card face up', () => {
    const state = startedRound();
    flipCard(state, 0);
    expect(memoryRound(state).flipped).toEqual([0]);
  });

  it('ignores flipping the same card twice', () => {
    const state = startedRound();
    flipCard(state, 0);
    flipCard(state, 0);
    expect(memoryRound(state).flipped).toEqual([0]);
  });

  it('matches a pair and keeps it face up', () => {
    const state = startedRound();
    const round = memoryRound(state);
    const first = 0;
    const pairIndex = round.cards.findIndex((c, i) => i > first && c === round.cards[first]);
    flipCard(state, first);
    flipCard(state, pairIndex);
    expect(round.matched).toEqual([first, pairIndex]);
    expect(round.flipped).toEqual([]);
  });

  it('records a wrong pair without penalty beyond turning back', () => {
    const state = startedRound();
    const round = memoryRound(state);
    const first = 0;
    const otherIndex = round.cards.findIndex((c, i) => i > first && c !== round.cards[first]);
    flipCard(state, first);
    flipCard(state, otherIndex);
    expect(round.wrongPair).toEqual([first, otherIndex]);
    dismissWrongPair(state);
    expect(round.flipped).toEqual([]);
    expect(round.wrongPair).toBeNull();
    expect(round.matched).toEqual([]);
  });

  it('ignores a third flip while two are showing', () => {
    const state = startedRound();
    const round = memoryRound(state);
    const first = 0;
    const otherIndex = round.cards.findIndex((c, i) => i > first && c !== round.cards[first]);
    flipCard(state, first);
    flipCard(state, otherIndex);
    flipCard(state, 2);
    expect(round.flipped).toEqual([first, otherIndex]);
  });
});

describe('completing the round', () => {
  it('awards exactly one coin on completion', () => {
    const state = startedRound();
    const round = memoryRound(state);
    const coinsBefore = state.coins;
    for (let i = 0; i < round.cards.length; i++) {
      if (round.matched.includes(i)) continue;
      const pairIndex = round.cards.findIndex(
        (c, j) => j > i && c === round.cards[i] && !round.matched.includes(j),
      );
      flipCard(state, i);
      flipCard(state, pairIndex);
    }
    expect(isMemoryRoundComplete(round)).toBe(true);
    completeMemoryRound(state, config);
    expect(state.coins).toBe(coinsBefore + config.memory.rewardCoins);
    expect(state.minigame).toBeNull();
  });

  it('refuses completion while pairs remain unmatched', () => {
    const state = startedRound();
    completeMemoryRound(state, config);
    expect(state.minigame).not.toBeNull();
    expect(state.coins).toBe(config.startingCoins);
  });

  it('can be replayed without any cap', () => {
    const state = startedRound();
    for (let plays = 0; plays < 5; plays++) {
      startMemoryRound(state, config);
      const round = memoryRound(state);
      for (let i = 0; i < round.cards.length; i++) {
        if (round.matched.includes(i)) continue;
        const pairIndex = round.cards.findIndex(
          (c, j) => j > i && c === round.cards[i] && !round.matched.includes(j),
        );
        flipCard(state, i);
        flipCard(state, pairIndex);
      }
      completeMemoryRound(state, config);
    }
    expect(state.coins).toBe(config.startingCoins + 5 * config.memory.rewardCoins);
  });

  it('leaving mid-round clears it without awarding anything', () => {
    const state = startedRound();
    flipCard(state, 0);
    leaveMinigame(state);
    expect(state.minigame).toBeNull();
    expect(state.coins).toBe(config.startingCoins);
  });
});

describe('shuffle', () => {
  it('preserves all elements', () => {
    const shuffled = shuffle([1, 2, 3, 4, 5]);
    expect([...shuffled].sort()).toEqual([1, 2, 3, 4, 5]);
  });
});

function cannonRound(state: ReturnType<typeof createEngine>) {
  const round = state.minigame;
  if (!round || round.kind !== 'cannon') throw new Error('expected cannon round');
  return round;
}

function aimAtTarget(state: ReturnType<typeof createEngine>, target: { x: number; y: number }) {
  const start = config.cannon.cannonPosition;
  const dx = target.x - start.x;
  const dy = target.y - start.y;
  // Solve the ballistic equation for the launch angle at full power.
  const speed = config.cannon.launchSpeed;
  const g = config.cannon.gravity;
  const discriminant = speed ** 4 - g * (g * dx * dx - 2 * speed ** 2 * dy);
  const angle = Math.atan(
    (speed ** 2 - Math.sqrt(Math.max(discriminant, 0))) / (g * dx),
  );
  setCannonAim(state, config, (angle * 180) / Math.PI, 100);
}

describe('cannon round setup', () => {
  it('places the target within the configured range', () => {
    const state = createEngine(config, null);
    startCannonRound(state, config);
    const round = cannonRound(state);
    expect(round.target.x).toBeGreaterThanOrEqual(config.cannon.targetXRange[0]);
    expect(round.target.x).toBeLessThanOrEqual(config.cannon.targetXRange[1]);
    expect(round.target.y).toBeGreaterThanOrEqual(config.cannon.targetYRange[0]);
    expect(round.target.y).toBeLessThanOrEqual(config.cannon.targetYRange[1]);
    expect(round.hit).toBe(false);
    expect(round.lastShot).toBeNull();
  });

  it('varies the target position between rounds', () => {
    const positions = new Set<string>();
    for (let i = 0; i < 10; i++) {
      const state = createEngine(config, null);
      startCannonRound(state, config);
      const round = cannonRound(state);
      positions.add(`${round.target.x.toFixed(1)},${round.target.y.toFixed(1)}`);
    }
    expect(positions.size).toBeGreaterThan(1);
  });

  it('clamps aim to the configured limits', () => {
    const state = createEngine(config, null);
    startCannonRound(state, config);
    setCannonAim(state, config, 999, 999);
    const round = cannonRound(state);
    expect(round.angle).toBe(config.cannon.maxAngle);
    expect(round.power).toBe(config.cannon.maxPower);
    setCannonAim(state, config, -999, -999);
    expect(round.angle).toBe(config.cannon.minAngle);
    expect(round.power).toBe(config.cannon.minPower);
  });
});

describe('firing the cannon', () => {
  it('follows a parabolic arc under gravity', () => {
    const state = createEngine(config, null);
    startCannonRound(state, config);
    setCannonAim(state, config, 80, 30);
    fireCannon(state, config);
    const shot = cannonRound(state).lastShot!;
    expect(shot.path.length).toBeGreaterThan(3);
    const start = config.cannon.cannonPosition;
    expect(shot.path[0]).toEqual(start);
    // The ball rises first, then falls back down.
    const ys = shot.path.map((p) => p.y);
    const peak = Math.min(...ys);
    expect(peak).toBeLessThan(start.y);
    expect(ys[ys.length - 1]).toBeGreaterThan(peak);
  });

  it('hits the target when aimed at it and completes the round for one coin', () => {
    const state = createEngine(config, null);
    startCannonRound(state, config);
    const round = cannonRound(state);
    aimAtTarget(state, round.target);
    fireCannon(state, config);
    expect(round.lastShot?.hit).toBe(true);
    expect(isCannonRoundComplete(round)).toBe(true);
    const coinsBefore = state.coins;
    completeCannonRound(state, config);
    expect(state.coins).toBe(coinsBefore + config.cannon.rewardCoins);
    expect(state.minigame).toBeNull();
  });

  it('misses with no penalty and allows a retry', () => {
    const state = createEngine(config, null);
    startCannonRound(state, config);
    const round = cannonRound(state);
    setCannonAim(state, config, config.cannon.minAngle, config.cannon.minPower);
    fireCannon(state, config);
    expect(round.lastShot?.hit).toBe(false);
    expect(isCannonRoundComplete(round)).toBe(false);
    completeCannonRound(state, config);
    expect(state.minigame).not.toBeNull();
    expect(state.coins).toBe(config.startingCoins);

    aimAtTarget(state, round.target);
    fireCannon(state, config);
    expect(round.hit).toBe(true);
  });

  it('ignores firing after the target was hit', () => {
    const state = createEngine(config, null);
    startCannonRound(state, config);
    const round = cannonRound(state);
    aimAtTarget(state, round.target);
    fireCannon(state, config);
    const shot = round.lastShot;
    setCannonAim(state, config, 30, 30);
    fireCannon(state, config);
    expect(round.lastShot).toBe(shot);
  });
});

function cookieJumpRound(state: ReturnType<typeof createEngine>) {
  const round = state.minigame;
  if (!round || round.kind !== 'cookie-jump') throw new Error('expected cookie-jump round');
  return round;
}

describe('cookie-jump round setup', () => {
  it('places the pet on the first cookie and targets the second', () => {
    const state = createEngine(config, null);
    startCookieJumpRound(state, config);
    const round = cookieJumpRound(state);
    expect(round.cookies.length).toBe(config.cookieJump.targetCookies + 1);
    expect(round.petX).toBe(round.cookies[0].x);
    expect(round.petY).toBe(round.cookies[0].y);
    expect(round.targetCookieIndex).toBe(1);
    expect(round.missed).toBe(false);
    expect(round.completed).toBe(false);
  });

  it('alternates cookie x positions', () => {
    const state = createEngine(config, null);
    startCookieJumpRound(state, config);
    const round = cookieJumpRound(state);
    const xs = round.cookies.map((c) => c.x);
    expect(xs[0]).toBe(config.cookieJump.cookieXRange[0]);
    expect(xs[1]).toBe(config.cookieJump.cookieXRange[1]);
    expect(xs[2]).toBe(config.cookieJump.cookieXRange[0]);
  });
});

describe('cookie-jump timing window', () => {
  it('is ready while the target cookie is inside the catch window and not once it passes', () => {
    const state = createEngine(config, null);
    startCookieJumpRound(state, config);
    const round = cookieJumpRound(state);
    const target = round.cookies[round.targetCookieIndex];
    const halfWindow = 3.6; // scrollSpeed 12 * jumpWindowSeconds 0.6 / 2

    round.scrollY = target.y - 40 - halfWindow * 2;
    expect(isCookieJumpInWindow(round, config)).toBe(false);

    round.scrollY = target.y - 40;
    expect(isCookieJumpInWindow(round, config)).toBe(true);

    round.scrollY = target.y - 40 + halfWindow * 2;
    expect(isCookieJumpInWindow(round, config)).toBe(false);
  });

  it('is not ready during a jump or after a miss', () => {
    const state = createEngine(config, null);
    startCookieJumpRound(state, config);
    const round = cookieJumpRound(state);
    const target = round.cookies[round.targetCookieIndex];

    round.scrollY = target.y - 40;
    jumpCookie(state);
    expect(isCookieJumpInWindow(round, config)).toBe(false);

    round.jumped = false;
    round.missed = true;
    expect(isCookieJumpInWindow(round, config)).toBe(false);
  });
});

describe('jumping cookies', () => {
  it('scrolls upward over time', () => {
    const state = createEngine(config, null);
    startCookieJumpRound(state, config);
    const round = cookieJumpRound(state);
    const scrollBefore = round.scrollY;
    tickCookieJump(state, config, 1);
    expect(round.scrollY).toBeGreaterThan(scrollBefore);
  });

  it('lands on the cookie when jumped at the right time', () => {
    const state = createEngine(config, null);
    startCookieJumpRound(state, config);
    const round = cookieJumpRound(state);
    const target = round.cookies[round.targetCookieIndex];

    // Jump when the target cookie is at the pet's catch height.
    round.scrollY = target.y - 40;
    jumpCookie(state);
    tickCookieJump(state, config, config.cookieJump.jumpArcSeconds / 2);
    expect(round.jumpProgress).toBeGreaterThan(0);
    expect(round.jumpProgress).toBeLessThan(1);
    tickCookieJump(state, config, config.cookieJump.jumpArcSeconds / 2);

    expect(round.petX).toBe(target.x);
    expect(round.petY).toBe(target.y);
    expect(round.targetCookieIndex).toBe(2);
    expect(round.cookiesClimbed).toBe(1);
    expect(round.missed).toBe(false);
  });

  it('misses when jumping too early', () => {
    const state = createEngine(config, null);
    startCookieJumpRound(state, config);
    const round = cookieJumpRound(state);
    const target = round.cookies[round.targetCookieIndex];

    // Target cookie is still far above the catch height -> too early.
    round.scrollY = target.y - 40 - config.cookieJump.scrollSpeed * config.cookieJump.jumpWindowSeconds * 2;
    jumpCookie(state);
    tickCookieJump(state, config, config.cookieJump.jumpArcSeconds);

    expect(round.missed).toBe(true);
    expect(round.completed).toBe(false);
  });

  it('misses when jumping too late', () => {
    const state = createEngine(config, null);
    startCookieJumpRound(state, config);
    const round = cookieJumpRound(state);
    const target = round.cookies[round.targetCookieIndex];

    // Target cookie already past the catch height -> too late.
    round.scrollY = target.y - 40 + config.cookieJump.scrollSpeed * config.cookieJump.jumpWindowSeconds * 2;
    jumpCookie(state);
    tickCookieJump(state, config, config.cookieJump.jumpArcSeconds);

    expect(round.missed).toBe(true);
  });

  it('ignores a second jump while one is in flight', () => {
    const state = createEngine(config, null);
    startCookieJumpRound(state, config);
    const round = cookieJumpRound(state);
    const target = round.cookies[round.targetCookieIndex];
    round.scrollY = target.y - 40;
    jumpCookie(state);
    const progressBefore = round.jumpProgress;
    jumpCookie(state);
    expect(round.jumpProgress).toBe(progressBefore);
  });

  it('completes after climbing the target number of cookies and awards one coin', () => {
    const state = createEngine(config, null);
    startCookieJumpRound(state, config);
    const round = cookieJumpRound(state);
    const coinsBefore = state.coins;

    for (let i = 1; i <= config.cookieJump.targetCookies; i++) {
      const target = round.cookies[round.targetCookieIndex];
      if (!target) break;
      round.scrollY = target.y - 40;
      jumpCookie(state);
      tickCookieJump(state, config, config.cookieJump.jumpArcSeconds);
      if (round.missed) break;
    }

    expect(round.completed).toBe(true);
    completeCookieJumpRound(state, config);
    expect(state.coins).toBe(coinsBefore + config.cookieJump.rewardCoins);
    expect(state.minigame).toBeNull();
  });

  it('refuses completion before the target height is reached', () => {
    const state = createEngine(config, null);
    startCookieJumpRound(state, config);
    completeCookieJumpRound(state, config);
    expect(state.minigame).not.toBeNull();
    expect(state.coins).toBe(config.startingCoins);
  });

  it('ends the round on a miss without awarding a coin', () => {
    const state = createEngine(config, null);
    startCookieJumpRound(state, config);
    const round = cookieJumpRound(state);
    const target = round.cookies[round.targetCookieIndex];
    const coinsBefore = state.coins;

    round.scrollY = target.y - 40 + config.cookieJump.scrollSpeed * config.cookieJump.jumpWindowSeconds * 2;
    jumpCookie(state);
    tickCookieJump(state, config, config.cookieJump.jumpArcSeconds);

    expect(round.missed).toBe(true);
    completeCookieJumpRound(state, config);
    expect(state.minigame).not.toBeNull();
    expect(state.coins).toBe(coinsBefore);
  });
});

describe('random minigame selection', () => {
  it('starts memory, cannon, or cookie-jump', () => {
    const kinds = new Set<string>();
    for (let i = 0; i < 60; i++) {
      const state = createEngine(config, null);
      startRandomMinigame(state, config);
      kinds.add(state.minigame!.kind);
    }
    expect(kinds).toEqual(new Set(['memory', 'cannon', 'cookie-jump']));
  });
});
