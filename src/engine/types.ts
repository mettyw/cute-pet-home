export type PetStage = 'egg' | 'hatchling' | 'grown';

export type MinigameKind = 'memory';

export interface MemoryRound {
  kind: 'memory';
  cards: string[];
  flipped: number[];
  matched: number[];
  wrongPair: number[] | null;
}

export type MinigameRound = MemoryRound;

export interface Config {
  startingCoins: number;
  starterFurniture: string[];
  egg: {
    durationRangeSeconds: [number, number];
    tapCountRange: [number, number];
  };
  baby: {
    durationRangeSeconds: [number, number];
    feedCountRange: [number, number];
  };
  memory: {
    toyIds: string[];
  };
}

export interface SaveState {
  version: 1;
  stage: PetStage;
  coins: number;
  eggElapsedSeconds: number;
  eggTapsDone: number;
  eggDurationSeconds: number;
  eggTapTarget: number;
  lastTapAtSeconds: number;
  babyElapsedSeconds: number;
  babyDurationSeconds: number;
  babyFeedTarget: number;
  babyFeedsDone: number;
  babyPromptDue: boolean;
  placedFurniture: string[];
}

export interface EngineState {
  stage: PetStage;
  coins: number;
  eggElapsedSeconds: number;
  eggTapsDone: number;
  eggDurationSeconds: number;
  eggTapTarget: number;
  lastTapAtSeconds: number;
  babyElapsedSeconds: number;
  babyDurationSeconds: number;
  babyFeedTarget: number;
  babyFeedsDone: number;
  babyPromptDue: boolean;
  placedFurniture: string[];
  paused: boolean;
  minigame: MinigameRound | null;
}
