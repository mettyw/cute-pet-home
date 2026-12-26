export type PetStage = 'egg' | 'hatchling' | 'grown';

export interface Config {
  startingCoins: number;
  starterFurniture: string[];
  egg: {
    durationRangeSeconds: [number, number];
    tapCountRange: [number, number];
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
  placedFurniture: string[];
  paused: boolean;
}
