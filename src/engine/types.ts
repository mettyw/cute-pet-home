export type PetStage = 'egg' | 'hatchling' | 'grown';

export type PetExpression = 'neutral' | 'happy' | 'very-happy' | 'super-happy';

export type PetDesire = { kind: 'snack' } | { kind: 'item'; itemId: string };

export type MinigameKind = 'memory' | 'cannon' | 'cookie-jump';

export interface MemoryRound {
  kind: 'memory';
  cards: string[];
  flipped: number[];
  matched: number[];
  wrongPair: number[] | null;
}

export interface CannonShot {
  path: { x: number; y: number }[];
  hit: boolean;
}

export interface CannonRound {
  kind: 'cannon';
  target: { x: number; y: number };
  angle: number;
  power: number;
  lastShot: CannonShot | null;
  hit: boolean;
}

export interface CookieJumpRound {
  kind: 'cookie-jump';
  cookies: { x: number; y: number }[];
  petX: number;
  petY: number;
  scrollY: number;
  targetCookieIndex: number;
  jumped: boolean;
  jumpProgress: number; // 0..1 along the arc to the target cookie
  jumpScreenY: number; // target screen y at jump time, used for the landing check
  missed: boolean;
  completed: boolean;
  cookiesClimbed: number;
}

export type MinigameRound = MemoryRound | CannonRound | CookieJumpRound;

export interface CatalogItem {
  id: string;
  kind: 'room' | 'outfit';
  price: number;
  position: { x: number; y: number };
  /** Optional rendered width in room percent; defaults to 30% when omitted. */
  width?: number;
  interaction: string | null;
  /** Outfit slot (e.g. 'sunglasses', 'hat', 'scarf', 'shoes'); one per slot. */
  category?: string;
}

export interface RoomPrompt {
  id: string;
  description: string;
  requiresOwned: string[];
  requiresInteraction: string | null;
}

export interface PetAssets {
  sprite: string;
  hatchling: string;
  egg: string;
}

export interface PetDefinition {
  id: string;
  displayName: { de: string; en: string };
  defaultNames: string[];
  assets: PetAssets;
}

export interface PetsConfig {
  startingPetId: string;
  list: PetDefinition[];
}

export interface Config {
  startingCoins: number;
  starterFurniture: string[];
  egg: {
    tapCountRange: [number, number];
  };
  baby: {
    durationRangeSeconds: [number, number];
    feedCountRange: [number, number];
  };
  memory: {
    toyIds: string[];
  };
  cookieJump: {
    scrollSpeed: number; // percent of screen height per second
    targetCookies: number; // cookies to climb to complete the round
    jumpWindowSeconds: number; // timing window around the ideal jump moment
    jumpArcSeconds: number; // duration of a jump arc
    cookieSpacingY: number; // vertical gap between cookies in percent
    cookieXRange: [number, number]; // horizontal range for cookie placement
  };
  cannon: {
    gravity: number;
    launchSpeed: number;
    minAngle: number;
    maxAngle: number;
    minPower: number;
    maxPower: number;
    cannonPosition: { x: number; y: number };
    targetXRange: [number, number];
    targetYRange: [number, number];
    targetRadius: number;
  };
  cookies: {
    price: number;
    bundleSize: number;
    startingCookies: number;
  };
  pets: PetsConfig;
  pet: {
    wanderSpeed: number;
    reactionSeconds: number;
    interactionSeconds: number;
    autonomousInteractionChance: number;
    expressionCooldownSeconds: number;
    happyChance: number;
    veryHappySeconds: number;
    superHappySeconds: number;
    snackCravingChance: number;
    snackCravingSeconds: number;
    snackCravingCooldownSeconds: number;
    itemDesireChance: number;
    itemDesireSeconds: number;
    itemDesireCooldownSeconds: number;
    eatingSeconds: number;
    heartsSeconds: number;
  };
  catalog: CatalogItem[];
  roomPrompts: RoomPrompt[];
}

export interface SaveState {
  version: 3;
  petId: string;
  stage: PetStage;
  coins: number;
  eggTapsDone: number;
  eggTapTarget: number;
  lastTapAtSeconds: number;
  babyElapsedSeconds: number;
  babyDurationSeconds: number;
  babyFeedTarget: number;
  babyFeedsDone: number;
  babyPromptDue: boolean;
  petName: string;
  petPosition: { x: number; y: number };
  cookies: number;
  equippedOutfits: string[];
  ownedItems: string[];
  placedFurniture: string[];
  completedPrompts: string[];
  interactedItems: string[];
}

export interface EngineState {
  petId: string;
  stage: PetStage;
  coins: number;
  eggTapsDone: number;
  eggTapTarget: number;
  lastTapAtSeconds: number;
  babyElapsedSeconds: number;
  babyDurationSeconds: number;
  babyFeedTarget: number;
  babyFeedsDone: number;
  babyPromptDue: boolean;
  petName: string;
  petPosition: { x: number; y: number };
  petReactionUntil: number;
  petExpression: PetExpression;
  petExpressionUntil: number;
  petExpressionNextChangeAt: number;
  petInteraction: { item: string; until: number } | null;
  petDesire: PetDesire | null;
  petDesireUntil: number;
  petDesireNextAt: number;
  petEating: boolean;
  petEatingUntil: number;
  petHearts: boolean;
  petHeartsUntil: number;
  cookies: number;
  equippedOutfits: string[];
  ownedItems: string[];
  placedFurniture: string[];
  completedPrompts: string[];
  interactedItems: string[];
  paused: boolean;
  minigame: MinigameRound | null;
}
