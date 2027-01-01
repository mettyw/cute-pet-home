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
  /** Room items are bought and placed; outfits are bought per Pet; fixtures are always present. */
  kind: 'room' | 'outfit' | 'fixture';
  /** Fixtures are never for sale and cost 0. */
  price: number;
  /** Center-relative placement: `x` is the signed cqw offset from the hatch center, `y` is Room-height percent. Outfits ignore it. */
  position: { x: number; y: number };
  /** Rendered width as a multiple of the Grown Pet's sprite width (`--pet-size`); defaults to 1× pet size. */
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
  /** Palette definition asset mapping configured palette IDs to coat role colors. */
  palettes: string;
}

/** One of the independently recolorable parts of a Coat. */
export type CoatSection = 'fur' | 'belly' | 'markings';

/**
 * An individual Pet's look: its drawn palette and pattern plus a chosen
 * palette ID per Coat Section, all scoped to its Pet Definition.
 */
export interface Coat {
  palette: string;
  pattern: string;
  fur: string;
  belly: string;
  markings: string;
}

export interface PetDefinition {
  id: string;
  displayName: { de: string; en: string };
  defaultNames: string[];
  /** Allowed Coat palette IDs; the first is the deterministic default palette. */
  palettes: string[];
  /** Allowed Coat pattern IDs, including `plain` (the deterministic default pattern). */
  patterns: string[];
  assets: PetAssets;
  /** Price of this Pet's egg in the shop in Coins; a Pet without a price is not for sale. */
  eggPrice?: number;
}

export interface PetsConfig {
  list: PetDefinition[];
}

export interface Config {
  startingCoins: number;
  starterFurniture: string[];
  egg: {
    tapCountRange: [number, number];
  };
  baby: {
    feedCountRange: [number, number];
  };
  memory: {
    toyIds: string[];
    /** Coins awarded for a completed Memory round. */
    rewardCoins: number;
  };
  cookieJump: {
    scrollSpeed: number; // percent of screen height per second
    targetCookies: number; // cookies to climb to complete the round
    jumpWindowSeconds: number; // timing window around the ideal jump moment
    jumpArcSeconds: number; // duration of a jump arc
    cookieSpacingY: number; // vertical gap between cookies in percent
    cookieXRange: [number, number]; // horizontal range for cookie placement
    /** Coins awarded for a completed Cookie Jump round. */
    rewardCoins: number;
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
    /** Coins awarded for a completed Cannon round. */
    rewardCoins: number;
  };
  cookies: {
    price: number;
    bundleSize: number;
    startingCookies: number;
  };
  exchange: {
    /** Coins added to the sending device when it redeems a Thank-you Code. */
    thankYouCoins: number;
  };
  pets: PetsConfig;
  pet: {
    wanderSpeed: number;
    pointerOverSpeedFactor: number;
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

/** One Pet and everything that belongs to it alone. */
export interface PetState {
  /** Unique Pet ID of this individual Pet, stable within the save. */
  id: string;
  /** Id of the Pet Definition this Pet belongs to. */
  definitionId: string;
  name: string;
  /** Drawn at Pet creation (base palette and pattern) plus per-section palette choices. */
  coat: Coat;
  stage: PetStage;
  /** Center-relative horizontal offset in cqw from the hatch center and top-down Room-height percent. */
  position: { x: number; y: number };
  // Egg stage
  eggTapsDone: number;
  eggTapTarget: number;
  /** Session time of the last deliberate tap; rapid tapping does not count. */
  lastTapAtSeconds: number;
  // Baby stage
  babyFeedTarget: number;
  babyFeedsDone: number;
  babyPromptDue: boolean;
  // Grown Pet
  reactionUntil: number;
  expression: PetExpression;
  expressionUntil: number;
  expressionNextChangeAt: number;
  interaction: { item: string; until: number } | null;
  desire: PetDesire | null;
  desireUntil: number;
  desireNextAt: number;
  eating: boolean;
  eatingUntil: number;
  hearts: boolean;
  heartsUntil: number;
  // Wardrobe: outfits are bought for, and worn by, this Pet only.
  ownedOutfits: string[];
  equippedOutfits: string[];
}

/** Session-only Pet fields: moods, reactions and the tap clock start fresh on every load. */
export type PetSessionFields =
  | 'lastTapAtSeconds'
  | 'reactionUntil'
  | 'expression'
  | 'expressionUntil'
  | 'expressionNextChangeAt'
  | 'interaction'
  | 'desire'
  | 'desireUntil'
  | 'desireNextAt'
  | 'eating'
  | 'eatingUntil'
  | 'hearts'
  | 'heartsUntil';

export type SavedPet = Omit<PetState, PetSessionFields>;

export interface SaveState {
  version: 9;
  pets: SavedPet[];
  /** Monotonic counter for the next unique Pet ID; never decremented or reused. */
  nextPetId: number;
  coins: number;
  cookies: number;
  /** Owned room items; outfits are owned by individual Pets. */
  ownedItems: string[];
  placedFurniture: string[];
  completedPrompts: string[];
  interactedItems: string[];
}

export interface EngineState {
  /** The starting Pet first, then every Pet bought as an egg or received in a Pet Exchange, in acquisition order. */
  pets: PetState[];
  /** Monotonic counter for the next unique Pet ID; never decremented or reused. */
  nextPetId: number;
  coins: number;
  cookies: number;
  ownedItems: string[];
  placedFurniture: string[];
  completedPrompts: string[];
  interactedItems: string[];
  paused: boolean;
  minigame: MinigameRound | null;
}
