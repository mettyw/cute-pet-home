import { describe, expect, it } from 'vitest';
import { createEngine } from '../src/engine/engine';
import {
  completeMemoryRound,
  completeToyHuntRound,
  dismissWrongPair,
  findToy,
  flipCard,
  isMemoryRoundComplete,
  isToyHuntRoundComplete,
  leaveMinigame,
  shuffle,
  startMemoryRound,
  startToyHuntRound,
} from '../src/engine/minigame';
import type { Config } from '../src/engine/types';

const config: Config = {
  startingCoins: 1,
  starterFurniture: ['rug'],
  egg: { durationRangeSeconds: [30, 60], tapCountRange: [6, 12] },
  baby: { durationRangeSeconds: [90, 120], feedCountRange: [2, 5] },
  memory: { toyIds: ['ball', 'fish', 'star', 'heart'] },
  toyHunt: { toyIds: ['ball', 'fish', 'star', 'heart', 'ball', 'fish'], count: 5 },
  pet: {
    defaultNames: ['Mimi', 'Luna', 'Momo'],
    wanderSpeed: 8,
    reactionSeconds: 1.5,
    interactionSeconds: 2,
    autonomousInteractionChance: 0.25,
    expressionCooldownSeconds: 4,
    happyChance: 0.35,
    veryHappySeconds: 2.5,
  },
  catalog: [
    { id: 'sofa', kind: 'room', price: 2, position: { x: 74, y: 66 }, interaction: 'nap' },
    { id: 'trampoline', kind: 'room', price: 3, position: { x: 40, y: 78 }, interaction: 'bounce' },
    { id: 'sunglasses', kind: 'outfit', price: 1, position: { x: 0, y: 0 }, interaction: null },
    { id: 'shoes', kind: 'outfit', price: 1, position: { x: 0, y: 0 }, interaction: null },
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

function huntRound(state: ReturnType<typeof createEngine>) {
  const round = state.minigame;
  if (!round || round.kind !== 'toy-hunt') throw new Error('expected toy-hunt round');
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
    completeMemoryRound(state);
    expect(state.coins).toBe(coinsBefore + 1);
    expect(state.minigame).toBeNull();
  });

  it('refuses completion while pairs remain unmatched', () => {
    const state = startedRound();
    completeMemoryRound(state);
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
      completeMemoryRound(state);
    }
    expect(state.coins).toBe(config.startingCoins + 5);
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

describe('toy hunt round setup', () => {
  it('hides the configured number of toys at varied positions', () => {
    const state = createEngine(config, null);
    startToyHuntRound(state, config);
    const round = huntRound(state);
    expect(round.toys).toHaveLength(config.toyHunt.count);
    for (const toy of round.toys) {
      expect(toy.x).toBeGreaterThanOrEqual(8);
      expect(toy.x).toBeLessThanOrEqual(92);
      expect(toy.y).toBeGreaterThanOrEqual(12);
      expect(toy.y).toBeLessThanOrEqual(88);
    }
  });

  it('varies positions between rounds', () => {
    const positions = new Set<string>();
    for (let i = 0; i < 10; i++) {
      const state = createEngine(config, null);
      startToyHuntRound(state, config);
      const round = huntRound(state);
      positions.add(round.toys.map((t) => `${t.id}:${t.x.toFixed(1)},${t.y.toFixed(1)}`).join('|'));
    }
    expect(positions.size).toBeGreaterThan(1);
  });
});

describe('finding toys', () => {
  it('marks a toy as found', () => {
    const state = createEngine(config, null);
    startToyHuntRound(state, config);
    const round = huntRound(state);
    findToy(state, round.toys[0].id);
    expect(round.found).toEqual([round.toys[0].id]);
  });

  it('ignores duplicate finds and unknown toys', () => {
    const state = createEngine(config, null);
    startToyHuntRound(state, config);
    const round = huntRound(state);
    findToy(state, round.toys[0].id);
    findToy(state, round.toys[0].id);
    findToy(state, 'not-a-toy');
    expect(round.found).toEqual([round.toys[0].id]);
  });

  it('has no timer or wrong-tap penalty: unknown taps change nothing', () => {
    const state = createEngine(config, null);
    startToyHuntRound(state, config);
    const before = huntRound(state);
    findToy(state, 'not-a-toy');
    expect(state.minigame).toEqual(before);
  });
});

describe('completing the toy hunt', () => {
  it('awards exactly one coin when all toys are found', () => {
    const state = createEngine(config, null);
    startToyHuntRound(state, config);
    const round = huntRound(state);
    const coinsBefore = state.coins;
    for (const toy of round.toys) {
      findToy(state, toy.id);
    }
    expect(isToyHuntRoundComplete(round)).toBe(true);
    completeToyHuntRound(state);
    expect(state.coins).toBe(coinsBefore + 1);
    expect(state.minigame).toBeNull();
  });

  it('refuses completion while toys remain hidden', () => {
    const state = createEngine(config, null);
    startToyHuntRound(state, config);
    completeToyHuntRound(state);
    expect(state.minigame).not.toBeNull();
    expect(state.coins).toBe(config.startingCoins);
  });
});
