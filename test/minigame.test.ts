import { describe, expect, it } from 'vitest';
import { createEngine } from '../src/engine/engine';
import {
  completeMemoryRound,
  dismissWrongPair,
  flipCard,
  isMemoryRoundComplete,
  leaveMinigame,
  shuffle,
  startMemoryRound,
} from '../src/engine/minigame';
import type { Config } from '../src/engine/types';

const config: Config = {
  startingCoins: 1,
  starterFurniture: ['bed'],
  egg: { durationRangeSeconds: [30, 60], tapCountRange: [6, 12] },
  baby: { durationRangeSeconds: [90, 120], feedCountRange: [2, 5] },
  memory: { toyIds: ['ball', 'fish', 'star', 'heart'] },
  pet: {
    defaultNames: ['Mimi', 'Luna', 'Momo'],
    wanderSpeed: 8,
    reactionSeconds: 1.5,
  },
};

function startedRound() {
  const state = createEngine(config, null);
  startMemoryRound(state, config);
  return state;
}

describe('memory round setup', () => {
  it('creates eight cards as four shuffled pairs', () => {
    const state = startedRound();
    const round = state.minigame!;
    expect(round.kind).toBe('memory');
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
      orders.add(state.minigame!.cards.join(','));
    }
    expect(orders.size).toBeGreaterThan(1);
  });
});

describe('flipping cards', () => {
  it('flips a card face up', () => {
    const state = startedRound();
    flipCard(state, 0);
    expect(state.minigame!.flipped).toEqual([0]);
  });

  it('ignores flipping the same card twice', () => {
    const state = startedRound();
    flipCard(state, 0);
    flipCard(state, 0);
    expect(state.minigame!.flipped).toEqual([0]);
  });

  it('matches a pair and keeps it face up', () => {
    const state = startedRound();
    const round = state.minigame!;
    const first = 0;
    const pairIndex = round.cards.findIndex((c, i) => i > first && c === round.cards[first]);
    flipCard(state, first);
    flipCard(state, pairIndex);
    expect(round.matched).toEqual([first, pairIndex]);
    expect(round.flipped).toEqual([]);
  });

  it('records a wrong pair without penalty beyond turning back', () => {
    const state = startedRound();
    const round = state.minigame!;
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
    const round = state.minigame!;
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
    const round = state.minigame!;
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
      const round = state.minigame!;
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
