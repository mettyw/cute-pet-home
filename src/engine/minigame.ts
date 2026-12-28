import type { CannonRound, Config, EngineState, MemoryRound } from './types';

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

function randomBetween(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

export function startCannonRound(state: EngineState, config: Config): void {
  const { cannon } = config;
  state.minigame = {
    kind: 'cannon',
    target: {
      x: randomBetween(cannon.targetXRange[0], cannon.targetXRange[1]),
      y: randomBetween(cannon.targetYRange[0], cannon.targetYRange[1]),
    },
    angle: (cannon.minAngle + cannon.maxAngle) / 2,
    power: (cannon.minPower + cannon.maxPower) / 2,
    lastShot: null,
    hit: false,
  };
}

export function setCannonAim(
  state: EngineState,
  config: Config,
  angle: number,
  power: number,
): void {
  const round = state.minigame;
  if (!round || round.kind !== 'cannon' || round.hit) return;
  const { cannon } = config;
  round.angle = Math.min(Math.max(angle, cannon.minAngle), cannon.maxAngle);
  round.power = Math.min(Math.max(power, cannon.minPower), cannon.maxPower);
}

export function cannonTrajectory(
  config: Config,
  angle: number,
  power: number,
  stopAt?: { x: number; y: number; radius: number },
): { path: { x: number; y: number }[]; hit: boolean } {
  const { cannon } = config;
  const speed = (cannon.launchSpeed * power) / 100;
  const radians = (angle * Math.PI) / 180;
  const vx = speed * Math.cos(radians);
  const vy = -speed * Math.sin(radians);
  const start = cannon.cannonPosition;
  const dt = 0.02;
  const path: { x: number; y: number }[] = [{ x: start.x, y: start.y }];
  let hit = false;

  for (let step = 1; step <= 500; step++) {
    const t = step * dt;
    const x = start.x + vx * t;
    const y = start.y + vy * t + 0.5 * cannon.gravity * t * t;
    path.push({ x, y });
    if (stopAt && Math.hypot(x - stopAt.x, y - stopAt.y) <= stopAt.radius) {
      hit = true;
      break;
    }
    if (x > 100 || x < 0 || y > 100) break;
  }

  return { path, hit };
}

export function fireCannon(state: EngineState, config: Config): void {
  const round = state.minigame;
  if (!round || round.kind !== 'cannon' || round.hit) return;
  const shot = cannonTrajectory(config, round.angle, round.power, {
    ...round.target,
    radius: config.cannon.targetRadius,
  });
  round.lastShot = shot;
  if (shot.hit) round.hit = true;
}

export function isCannonRoundComplete(round: CannonRound): boolean {
  return round.hit;
}

export function completeCannonRound(state: EngineState): void {
  const round = state.minigame;
  if (!round || round.kind !== 'cannon' || !isCannonRoundComplete(round)) return;
  state.coins += 1;
  state.minigame = null;
}

const minigameStarters = [startMemoryRound, startCannonRound];

export function startRandomMinigame(state: EngineState, config: Config): void {
  const start = minigameStarters[Math.floor(Math.random() * minigameStarters.length)];
  start(state, config);
}
