import type { Config, EngineState, MemoryRound, ToyHuntRound } from './types';

export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function startMemoryRound(state: EngineState, config: Config): void {
  const toys = config.memory.toyIds;
  const cards = shuffle([...toys, ...toys]);
  state.minigame = {
    kind: 'memory',
    cards,
    flipped: [],
    matched: [],
    wrongPair: null,
  };
}

export function flipCard(state: EngineState, index: number): void {
  const round = state.minigame;
  if (!round || round.kind !== 'memory') return;
  if (round.matched.includes(index) || round.flipped.includes(index)) return;
  if (round.flipped.length >= 2) return;

  round.flipped.push(index);

  if (round.flipped.length === 2) {
    const [a, b] = round.flipped;
    if (round.cards[a] === round.cards[b]) {
      round.matched.push(a, b);
      round.flipped = [];
    } else {
      round.wrongPair = [a, b];
    }
  }
}

export function dismissWrongPair(state: EngineState): void {
  const round = state.minigame;
  if (!round || round.kind !== 'memory' || !round.wrongPair) return;
  round.flipped = [];
  round.wrongPair = null;
}

export function isMemoryRoundComplete(round: MemoryRound): boolean {
  return round.matched.length === round.cards.length;
}

export function completeMemoryRound(state: EngineState): void {
  const round = state.minigame;
  if (!round || round.kind !== 'memory' || !isMemoryRoundComplete(round)) return;
  state.coins += 1;
  state.minigame = null;
}

export function leaveMinigame(state: EngineState): void {
  state.minigame = null;
}

export function startToyHuntRound(state: EngineState, config: Config): void {
  const { toyIds, count } = config.toyHunt;
  const chosen = shuffle(toyIds).slice(0, count);
  const toys = chosen.map((id) => ({
    id,
    x: 8 + Math.random() * 84,
    y: 12 + Math.random() * 76,
  }));
  state.minigame = { kind: 'toy-hunt', toys, found: [] };
}

export function findToy(state: EngineState, toyId: string): void {
  const round = state.minigame;
  if (!round || round.kind !== 'toy-hunt') return;
  if (round.found.includes(toyId)) return;
  if (!round.toys.some((t) => t.id === toyId)) return;
  round.found.push(toyId);
}

export function isToyHuntRoundComplete(round: ToyHuntRound): boolean {
  return round.toys.every((t) => round.found.includes(t.id));
}

export function completeToyHuntRound(state: EngineState): void {
  const round = state.minigame;
  if (!round || round.kind !== 'toy-hunt' || !isToyHuntRoundComplete(round)) return;
  state.coins += 1;
  state.minigame = null;
}
