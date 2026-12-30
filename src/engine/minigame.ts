import type {
  CannonRound,
  Config,
  CookieJumpRound,
  EngineState,
  MemoryRound,
} from './types';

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

export const PET_SCREEN_Y = 40; // percent from the top where the pet catches a cookie

function cookieJumpHalfWindow(config: Config): number {
  return (config.cookieJump.scrollSpeed * config.cookieJump.jumpWindowSeconds) / 2;
}

export function isCookieJumpInWindow(round: CookieJumpRound, config: Config): boolean {
  if (round.jumped || round.missed || round.completed) return false;
  const target = round.cookies[round.targetCookieIndex];
  if (!target) return false;
  return Math.abs(target.y - round.scrollY - PET_SCREEN_Y) <= cookieJumpHalfWindow(config);
}

export function startCookieJumpRound(state: EngineState, config: Config): void {
  const { cookieJump } = config;
  const cookies: { x: number; y: number }[] = [];
  for (let i = 0; i <= cookieJump.targetCookies; i++) {
    const x = i % 2 === 0 ? cookieJump.cookieXRange[0] : cookieJump.cookieXRange[1];
    // The first cookie sits on the catch line; the rest enter from below.
    cookies.push({ x, y: PET_SCREEN_Y + i * cookieJump.cookieSpacingY });
  }
  state.minigame = {
    kind: 'cookie-jump',
    cookies,
    petX: cookies[0].x,
    petY: cookies[0].y,
    scrollY: 0,
    targetCookieIndex: 1,
    jumped: false,
    jumpProgress: 0,
    jumpScreenY: 0,
    missed: false,
    completed: false,
    cookiesClimbed: 0,
  };
}

export function jumpCookie(state: EngineState): void {
  const round = state.minigame;
  if (!round || round.kind !== 'cookie-jump') return;
  if (round.jumped || round.missed || round.completed) return;
  const target = round.cookies[round.targetCookieIndex];
  if (!target) return;
  round.jumped = true;
  round.jumpProgress = 0;
  round.jumpScreenY = target.y - round.scrollY;
}

export function tickCookieJump(state: EngineState, config: Config, seconds: number): void {
  const round = state.minigame;
  if (!round || round.kind !== 'cookie-jump' || round.missed || round.completed) return;
  const { cookieJump } = config;

  if (!round.jumped) {
    round.scrollY += cookieJump.scrollSpeed * seconds;
  }

  if (round.jumped) {
    round.jumpProgress += seconds / cookieJump.jumpArcSeconds;
    if (round.jumpProgress >= 1) {
      round.jumpProgress = 1;
      const target = round.cookies[round.targetCookieIndex];
      if (!target) {
        round.missed = true;
        return;
      }
      const halfWindow = (cookieJump.scrollSpeed * cookieJump.jumpWindowSeconds) / 2;
      const landed = Math.abs(round.jumpScreenY - PET_SCREEN_Y) <= halfWindow;
      if (landed) {
        round.petX = target.x;
        round.petY = target.y;
        round.targetCookieIndex++;
        round.cookiesClimbed++;
        round.jumped = false;
        round.jumpProgress = 0;
        round.jumpScreenY = 0;
        if (round.cookiesClimbed >= cookieJump.targetCookies) {
          round.completed = true;
        }
      } else {
        round.missed = true;
      }
    }
    return;
  }

  const target = round.cookies[round.targetCookieIndex];
  if (!target) return;
  const halfWindow = (cookieJump.scrollSpeed * cookieJump.jumpWindowSeconds) / 2;
  if (target.y - round.scrollY < PET_SCREEN_Y - halfWindow) {
    round.missed = true;
  }
}

export function isCookieJumpRoundComplete(round: CookieJumpRound): boolean {
  return round.completed;
}

export function completeCookieJumpRound(state: EngineState): void {
  const round = state.minigame;
  if (!round || round.kind !== 'cookie-jump' || !isCookieJumpRoundComplete(round)) return;
  state.coins += 1;
  state.minigame = null;
}

const minigameStarters = [startMemoryRound, startCannonRound, startCookieJumpRound];

export function startRandomMinigame(state: EngineState, config: Config): void {
  const start = minigameStarters[Math.floor(Math.random() * minigameStarters.length)];
  start(state, config);
}
