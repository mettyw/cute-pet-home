import { describe, expect, it, vi } from 'vitest';
import { createEgg, createEngine, tick, toSave } from '../src/engine/engine';
import { buyCookies, buyRoomItem } from '../src/engine/shop';
import {
  effectiveWanderSpeed,
  endPetInteractionIfDue,
  endPetEatingIfDue,
  endPetHeartsIfDue,
  isPetInteracting,
  pickAutonomousInteraction,
  isPetReacting,
  movePetToward,
  petReaction,
  petWanderTarget,
  showVeryHappy,
  showSuperHappy,
  updatePetExpression,
  updatePetDesire,
  satisfyItemDesire,
  feedSnack,
  displayPetName,
  dragPetTo,
  ensureDefaultName,
  interactionApproachSpot,
  pickDefaultName,
  feedSnackFromBox,
  setPetName,
  startPetInteraction,
  ROOM_MAX_X,
  ROOM_MAX_Y,
  ROOM_MIN_X,
  ROOM_MIN_Y,
  isInHiddenZone,
  isPetHidden,
} from '../src/engine/pet';
import { calculateRoomLayout } from '../src/engine/room-layout';
import type { Config, EngineState } from '../src/engine/types';
import { pet } from './helpers';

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
      {
        id: 'puppy',
        displayName: { de: 'Welpe', en: 'Puppy' },
        defaultNames: ['Rex', 'Bello'],
        palettes: ['tan', 'brown'],
        patterns: ['plain', 'spots'],
        assets: {
          sprite: 'assets/puppy.svg',
          hatchling: 'assets/puppy-hatchling.svg',
          egg: 'assets/puppy-egg.svg',
          palettes: 'assets/puppy-palettes.json',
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
    {
      id: 'sofa',
      kind: 'room',
      price: 2,
      position: { x: 30, y: 66 },
      interaction: 'nap',
    },
    {
      id: 'trampoline',
      kind: 'room',
      price: 3,
      position: { x: -20, y: 78 },
      interaction: 'bounce',
    },
    {
      id: 'swing',
      kind: 'room',
      price: 3,
      position: { x: 10, y: 74 },
      interaction: 'swing',
    },
  ],
  roomPrompts: [],
};

function grownState(): EngineState {
  const state = createEngine(config, null);
  pet(state).stage = 'grown';
  return state;
}

describe('default name', () => {
  it('picks a name from the active pet definition\'s list', () => {
    for (let i = 0; i < 20; i++) {
      const state = createEngine(config, null);
      const definition = config.pets.list.find((entry) => entry.id === pet(state).definitionId)!;
      expect(definition.defaultNames).toContain(pickDefaultName(config, pet(state)));
    }
  });
});

describe('naming', () => {
  it('stores a renamed Pet in lowercase', () => {
    const state = grownState();
    setPetName(pet(state), '  Snowball  ');
    expect(pet(state).name).toBe('snowball');
  });

  it('spells umlauts and drops characters outside a-z', () => {
    const state = grownState();
    setPetName(pet(state), '  Mümmel 2!  ');
    expect(pet(state).name).toBe('muemmel');
    setPetName(pet(state), 'ÄÖÜß');
    expect(pet(state).name).toBe('aeoeuess');
  });

  it('rejects empty names', () => {
    const state = grownState();
    pet(state).name = 'mimi';
    setPetName(pet(state), '   ');
    expect(pet(state).name).toBe('mimi');
  });

  it('caps very long names at 16 letters after normalisation', () => {
    const state = grownState();
    setPetName(pet(state), 'a'.repeat(50));
    expect(pet(state).name).toHaveLength(16);
    setPetName(pet(state), 'Ä'.repeat(20));
    expect(pet(state).name).toBe('aeaeaeaeaeaeaeae');
  });

  it('round-trips the name through a save', () => {
    const state = grownState();
    setPetName(pet(state), 'Pip');
    const restored = createEngine(config, toSave(state));
    expect(pet(restored).name).toBe('pip');
  });

  it('stores a default name in lowercase', () => {
    const state = createEngine(config, null);
    pet(state).name = '';
    ensureDefaultName(config, pet(state));
    const definition = config.pets.list.find((entry) => entry.id === pet(state).definitionId)!;
    expect(definition.defaultNames.map((name) => name.toLowerCase())).toContain(pet(state).name);
  });

  it('displays a stored name with only its first letter capitalised', () => {
    expect(displayPetName('snowball')).toBe('Snowball');
    expect(displayPetName('mimi')).toBe('Mimi');
    expect(displayPetName('')).toBe('');
  });
});

describe('wandering speed', () => {
  it('uses the configured wander speed when no pointer is over the pet', () => {
    expect(effectiveWanderSpeed(config, false)).toBe(8);
  });

  it('moves 60% slower while the mouse or a finger is over the pet', () => {
    expect(effectiveWanderSpeed(config, true)).toBe(3.2);
  });
});

describe('wandering', () => {
  it('picks targets within the room bounds', () => {
    const state = grownState();
    for (let i = 0; i < 30; i++) {
      const target = petWanderTarget();
      expect(target.x).toBeGreaterThanOrEqual(ROOM_MIN_X);
      expect(target.x).toBeLessThanOrEqual(ROOM_MAX_X);
      expect(target.y).toBeGreaterThanOrEqual(ROOM_MIN_Y);
      expect(target.y).toBeLessThanOrEqual(ROOM_MAX_Y);
    }
  });

  it('picks targets within the floor bounds (never on the wall)', () => {
    const state = grownState();
    for (let i = 0; i < 30; i++) {
      const target = petWanderTarget();
      expect(target.x).toBeGreaterThanOrEqual(ROOM_MIN_X);
      expect(target.x).toBeLessThanOrEqual(ROOM_MAX_X);
      expect(target.y).toBeGreaterThanOrEqual(ROOM_MIN_Y);
      expect(target.y).toBeLessThanOrEqual(ROOM_MAX_Y);
    }
  });

  it('uses floor bounds tighter than the old whole-room box', () => {
    const state = grownState();
    for (let i = 0; i < 30; i++) {
      const target = petWanderTarget();
      // The floor starts lower in the room than the old box top (y=40).
      expect(target.y).toBeGreaterThan(40);
    }
  });

  it('keeps targets inside dynamic room bounds when given', () => {
    const bounds = { minX: -80, maxX: 90, minY: 70, maxY: 92 };
    for (let i = 0; i < 30; i++) {
      const target = petWanderTarget(bounds);
      expect(target.x).toBeGreaterThanOrEqual(bounds.minX);
      expect(target.x).toBeLessThanOrEqual(bounds.maxX);
      expect(target.y).toBeGreaterThanOrEqual(bounds.minY);
      expect(target.y).toBeLessThanOrEqual(bounds.maxY);
    }
  });

  it('moves toward a target without overshooting', () => {
    const state = grownState();
    pet(state).position = { x: 0, y: 80 };
    movePetToward(pet(state), { x: 10, y: 80 }, 0.5, 8);
    expect(pet(state).position.x).toBe(4);
    movePetToward(pet(state), { x: 10, y: 80 }, 10, 8);
    expect(pet(state).position.x).toBe(10);
  });

  it('clamps the pet to the floor bounds when the target is out of bounds', () => {
    const state = grownState();
    pet(state).position = { x: 0, y: 80 };
    // Target is on the wall (y=20), well above the floor min y.
    movePetToward(pet(state), { x: 0, y: 20 }, 1000, 8);
    expect(pet(state).position.y).toBeGreaterThanOrEqual(ROOM_MIN_Y);
    expect(pet(state).position.y).toBeLessThanOrEqual(ROOM_MAX_Y);
    expect(pet(state).position.x).toBeGreaterThanOrEqual(ROOM_MIN_X);
    expect(pet(state).position.x).toBeLessThanOrEqual(ROOM_MAX_X);
  });

  it('clamps a stale out-of-bounds save position into the floor area', () => {
    const state = grownState();
    // Simulate a stale save that placed the kitten on the wall (y=30).
    pet(state).position = { x: 0, y: 30 };
    // A small step toward an in-bounds target must snap the stale position up to the floor.
    movePetToward(pet(state), { x: 0, y: 80 }, 0.5, 8);
    expect(pet(state).position.y).toBeGreaterThanOrEqual(ROOM_MIN_Y);
    expect(pet(state).position.y).toBeLessThanOrEqual(ROOM_MAX_Y);
  });

  it('clamps to dynamic room bounds when given', () => {
    const state = grownState();
    const bounds = { minX: -80, maxX: 90, minY: 70, maxY: 92 };
    pet(state).position = { x: -70, y: 80 };
    movePetToward(pet(state), { x: 95, y: 80 }, 1000, 8, bounds);
    expect(pet(state).position.x).toBe(90);
    pet(state).position = { x: -70, y: 80 };
    movePetToward(pet(state), { x: -85, y: 80 }, 1000, 8, bounds);
    expect(pet(state).position.x).toBe(-80);
  });

  it('lets a drag place the pet anywhere, ignoring the floor bounds', () => {
    const state = grownState();
    // Dropped on the sofa, which sits above the walkable floor (y=66 < ROOM_MIN_Y).
    dragPetTo(pet(state), 30, 66);
    expect(pet(state).position).toEqual({ x: 30, y: 66 });
    // Even the wall is allowed while dragging.
    dragPetTo(pet(state), 0, 20);
    expect(pet(state).position).toEqual({ x: 0, y: 20 });
  });

  it('clamps a dragged position to the room bounds', () => {
    const state = grownState();
    dragPetTo(pet(state), -80, 140);
    expect(pet(state).position).toEqual({ x: -50, y: 100 });
    dragPetTo(pet(state), 120, -5);
    expect(pet(state).position).toEqual({ x: 50, y: 0 });
    const wideCanvas = { minX: -150, maxX: 90, minY: 0, maxY: 100 };
    dragPetTo(pet(state), -140, 50, wideCanvas);
    expect(pet(state).position).toEqual({ x: -140, y: 50 });
  });

  it('brings the pet back inside the floor bounds when it starts wandering again', () => {
    const state = grownState();
    dragPetTo(pet(state), 30, 66);
    // The first wander step clamps the out-of-bounds position into the floor.
    movePetToward(pet(state), { x: 30, y: 80 }, 0.5, 8);
    expect(pet(state).position.y).toBeGreaterThanOrEqual(ROOM_MIN_Y);
    expect(pet(state).position.y).toBeLessThanOrEqual(ROOM_MAX_Y);
    expect(pet(state).position.x).toBeGreaterThanOrEqual(ROOM_MIN_X);
    expect(pet(state).position.x).toBeLessThanOrEqual(ROOM_MAX_X);
  });
});

describe('hidden zones', () => {
  const PET_SIZE_CQW = 10;
  const ROOM_HEIGHT_CQW = 200;

  const hiddenConfig: Config = {
    ...config,
    catalog: [
      {
        id: 'sofa',
        kind: 'room',
        price: 2,
        position: { x: 0, y: 74 },
        width: 3,
        interaction: 'nap',
      },
      {
        id: 'lamp',
        kind: 'room',
        price: 1,
        position: { x: 40, y: 74 },
        width: 3,
        interaction: null,
      },
      {
        id: 'trampoline',
        kind: 'room',
        price: 3,
        position: { x: -40, y: 74 },
        width: 3,
        interaction: 'bounce',
      },
    ],
  };

  it('derives hidden zones only for placed interactables and excludes decorations', () => {
    const layout = calculateRoomLayout(
      hiddenConfig,
      ['sofa', 'lamp', 'trampoline'],
      PET_SIZE_CQW,
      ROOM_HEIGHT_CQW,
    );
    expect(layout.hiddenZones.map((zone) => zone.id).sort()).toEqual([
      'sofa',
      'trampoline',
    ]);
    const sofa = layout.hiddenZones.find((zone) => zone.id === 'sofa')!;
    // Sofa: width 30 cqw, height 30 * 80/140; footprint center y = 148 cqw.
    const halfPet = PET_SIZE_CQW / 2;
    expect(sofa.left).toBeCloseTo(0 - 15 + halfPet, 5);
    expect(sofa.right).toBeCloseTo(0 + 15 - halfPet, 5);
    expect(sofa.topPercent).toBeCloseTo(
      (((74 / 100) * ROOM_HEIGHT_CQW - (30 * (80 / 140)) / 2 + halfPet) /
        ROOM_HEIGHT_CQW) *
        100,
      5,
    );
    expect(sofa.bottomPercent).toBeCloseTo(
      (((74 / 100) * ROOM_HEIGHT_CQW + (30 * (80 / 140)) / 2 - halfPet) /
        ROOM_HEIGHT_CQW) *
        100,
      5,
    );
    // The hidden zone is the Pet-center region whose whole sprite box is
    // covered and whose ground line is behind the object's ground line.
    expect(isPetHidden(layout, { x: 0, y: 74 })).toBe(true);
    expect(isInHiddenZone(sofa.right + 0.1, 74, layout.hiddenZones)).toBe(false);
    expect(isInHiddenZone(0, sofa.bottomPercent, layout.hiddenZones)).toBe(false);
    expect(isPetHidden(layout, { x: 0, y: sofa.bottomPercent + 1 })).toBe(false);
  });

  it('rejects random targets in hidden zones and recovers a visible target with bounded draws', () => {
    const layout = calculateRoomLayout(hiddenConfig, ['sofa'], PET_SIZE_CQW, ROOM_HEIGHT_CQW);
    const bounds = { minX: -20, maxX: 20, minY: 70, maxY: 92 };
    // 0,0 is on the left edge outside the sofa zone; use a zone spanning the
    // whole bounds width and most of the floor so every random draw is hidden.
    const wideConfig: Config = {
      ...config,
      catalog: [
        {
          id: 'trampoline',
          kind: 'room',
          price: 3,
          position: { x: 0, y: 72 },
          width: 10,
          interaction: 'bounce',
        },
      ],
    };
    const wideLayout = calculateRoomLayout(
      wideConfig,
      ['trampoline'],
      PET_SIZE_CQW,
      ROOM_HEIGHT_CQW,
    );
    expect(wideLayout.hiddenZones).toHaveLength(1);
    expect(layout.hiddenZones[0].id).toBe('sofa');
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      const target = petWanderTarget(wideLayout.bounds, wideLayout.hiddenZones);
      expect(isInHiddenZone(target.x, target.y, wideLayout.hiddenZones)).toBe(false);
      expect(target.x).toBeGreaterThanOrEqual(wideLayout.bounds.minX);
      expect(target.x).toBeLessThanOrEqual(wideLayout.bounds.maxX);
      expect(target.y).toBeGreaterThanOrEqual(wideLayout.bounds.minY);
      expect(target.y).toBeLessThanOrEqual(wideLayout.bounds.maxY);
      // Bounded re-picks: two Math.random calls per attempt with a small cap.
      expect(random.mock.calls.length).toBeLessThanOrEqual(64);
    } finally {
      random.mockRestore();
    }
  });

  it('recovers a reachable visible target when oversized zones cover the diagonal target', () => {
    const wideConfig: Config = {
      ...config,
      catalog: [
        {
          id: 'trampoline',
          kind: 'room',
          price: 3,
          position: { x: 0, y: 72 },
          width: 10,
          interaction: 'bounce',
        },
      ],
    };
    const layout = calculateRoomLayout(
      wideConfig,
      ['trampoline'],
      PET_SIZE_CQW,
      ROOM_HEIGHT_CQW,
    );
    const start = { x: 0, y: 90 };
    expect(isPetHidden(layout, start)).toBe(false);
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.5);
    let target;
    try {
      target = petWanderTarget(layout.bounds, layout.hiddenZones, {
        from: start,
        layout,
      });
    } finally {
      random.mockRestore();
    }
    expect(isInHiddenZone(target.x, target.y, layout.hiddenZones)).toBe(false);
    expect(target.y).toBeGreaterThanOrEqual(layout.hiddenZones[0].bottomPercent);
    const state = grownState();
    pet(state).position = { ...start };
    for (let step = 0; step < 400; step++) {
      movePetToward(pet(state), target, 0.1, 8, layout.bounds, layout, {
        avoidHiddenZones: true,
      });
      expect(isInHiddenZone(pet(state).position.x, pet(state).position.y, layout.hiddenZones)).toBe(
        false,
      );
      if (
        Math.hypot(pet(state).position.x - target.x, pet(state).position.y - target.y) < 0.5
      ) {
        break;
      }
    }
    expect(pet(state).position.x).toBeCloseTo(target.x, 0);
    expect(pet(state).position.y).toBeCloseTo(target.y, 0);
  });

  it('routes a wander walk around a hidden zone without entering it', () => {
    const layout = calculateRoomLayout(hiddenConfig, ['sofa'], PET_SIZE_CQW, ROOM_HEIGHT_CQW);
    const zone = layout.hiddenZones[0];
    const state = grownState();
    pet(state).position = { x: -25, y: 74 };
    expect(isPetHidden(layout, pet(state).position)).toBe(false);
    const target = { x: 25, y: 74 };
    let detouredVertically = false;
    for (let step = 0; step < 200; step++) {
      movePetToward(pet(state), target, 0.1, 8, layout.bounds, layout, {
        avoidHiddenZones: true,
      });
      expect(isInHiddenZone(pet(state).position.x, pet(state).position.y, layout.hiddenZones)).toBe(
        false,
      );
      if (
        pet(state).position.y < zone.topPercent ||
        pet(state).position.y >= zone.bottomPercent
      ) {
        detouredVertically = true;
      }
      if (Math.hypot(pet(state).position.x - target.x, pet(state).position.y - target.y) < 0.5) {
        break;
      }
    }
    expect(detouredVertically).toBe(true);
    expect(pet(state).position.x).toBeCloseTo(target.x, 0);
    expect(pet(state).position.y).toBeCloseTo(target.y, 0);
  });

  it('recovers a completely hidden Pet by walking to visible floor without lingering', () => {
    const layout = calculateRoomLayout(hiddenConfig, ['sofa'], PET_SIZE_CQW, ROOM_HEIGHT_CQW);
    const state = grownState();
    pet(state).position = { x: 0, y: 74 };
    expect(isPetHidden(layout, pet(state).position)).toBe(true);
    const visibleTarget = { x: 25, y: 88 };
    let leftHidden = false;
    for (let step = 0; step < 200; step++) {
      movePetToward(pet(state), visibleTarget, 0.1, 8, layout.bounds, layout, {
        avoidHiddenZones: true,
      });
      if (!isPetHidden(layout, pet(state).position)) leftHidden = true;
      if (leftHidden && isPetHidden(layout, pet(state).position)) {
        throw new Error('Pet re-entered the hidden zone after leaving it');
      }
      if (Math.hypot(pet(state).position.x - visibleTarget.x, pet(state).position.y - visibleTarget.y) < 0.5) {
        break;
      }
    }
    expect(leftHidden).toBe(true);
    expect(isPetHidden(layout, pet(state).position)).toBe(false);
    expect(pet(state).position.x).toBeCloseTo(visibleTarget.x, 0);
    expect(pet(state).position.y).toBeCloseTo(visibleTarget.y, 0);
  });

  it('returns a bounded in-bounds target when hidden zones cover the whole floor', () => {
    const zone = { id: 'huge', left: -50, right: 50, topPercent: 0, bottomPercent: 100 };
    const bounds = { minX: -45, maxX: 45, minY: 70, maxY: 92 };
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.5);
    try {
      const target = petWanderTarget(bounds, [zone]);
      expect(target.x).toBeGreaterThanOrEqual(bounds.minX);
      expect(target.x).toBeLessThanOrEqual(bounds.maxX);
      expect(target.y).toBeGreaterThanOrEqual(bounds.minY);
      expect(target.y).toBeLessThanOrEqual(bounds.maxY);
      expect(random.mock.calls.length).toBeLessThanOrEqual(64);
    } finally {
      random.mockRestore();
    }
  });
});

describe('item bottom borders', () => {
  const PET_SIZE_CQW = 10;
  const ROOM_HEIGHT_CQW = 200;

  function groundY(position: { y: number }, layout: ReturnType<typeof calculateRoomLayout>): number {
    return position.y + layout.petGroundOffsetPercent;
  }

  function borderCrossed(
    from: { x: number; y: number },
    to: { x: number; y: number },
    border: { left: number; right: number; bottomPercent: number },
    offset: number,
  ): boolean {
    const fromSide = from.y + offset - border.bottomPercent;
    const toSide = to.y + offset - border.bottomPercent;
    if (fromSide === 0) return false;
    if (fromSide > 0 && toSide > 0) return false;
    if (fromSide < 0 && toSide < 0) return false;
    if (toSide === 0) return to.x >= border.left && to.x <= border.right;
    const t = fromSide / (fromSide - toSide);
    const x = from.x + (to.x - from.x) * t;
    return x >= border.left && x <= border.right;
  }

  function moveWithLayout(
    state: EngineState,
    target: { x: number; y: number },
    seconds: number,
    speed: number,
    layout: ReturnType<typeof calculateRoomLayout>,
  ): boolean {
    return movePetToward(pet(state), target, seconds, speed, layout.bounds, layout);
  }

  it('does not let a Pet cross an item bottom border when no side route is reachable', () => {
    const wideConfig: Config = {
      ...config,
      catalog: [
        {
          id: 'trampoline',
          kind: 'room',
          price: 3,
          position: { x: 0, y: 72 },
          width: 10,
          interaction: 'bounce',
        },
      ],
    };
    const layout = calculateRoomLayout(
      wideConfig,
      ['trampoline'],
      PET_SIZE_CQW,
      ROOM_HEIGHT_CQW,
    );
    const border = layout.itemBottomBorders[0];
    expect(border).toBeDefined();

    const state = grownState();
    pet(state).position = { x: 0, y: 86 };
    expect(groundY(pet(state).position, layout)).toBeGreaterThan(border.bottomPercent);

    moveWithLayout(state, { x: 0, y: 70 }, 1000, 8, layout);
    expect(groundY(pet(state).position, layout)).toBeGreaterThanOrEqual(
      border.bottomPercent,
    );
    const heldFrontY = pet(state).position.y;
    for (let step = 0; step < 20; step++) {
      expect(moveWithLayout(state, { x: 0, y: 70 }, 0.1, 8, layout)).toBe(false);
      expect(pet(state).position.y).toBeCloseTo(heldFrontY, 5);
    }

    pet(state).position = { x: 0, y: 70 };
    moveWithLayout(state, { x: 0, y: 92 }, 1000, 8, layout);
    expect(groundY(pet(state).position, layout)).toBeLessThanOrEqual(border.bottomPercent);
    const heldBackY = pet(state).position.y;
    for (let step = 0; step < 20; step++) {
      expect(moveWithLayout(state, { x: 0, y: 92 }, 0.1, 8, layout)).toBe(false);
      expect(pet(state).position.y).toBeCloseTo(heldBackY, 5);
    }
  });

  it('walks a Pet around the side of an interactable item instead of through its bottom border', () => {
    const layout = calculateRoomLayout(
      config,
      ['trampoline'],
      PET_SIZE_CQW,
      ROOM_HEIGHT_CQW,
    );
    const border = layout.itemBottomBorders[0];
    expect(border).toBeDefined();

    const state = grownState();
    pet(state).position = { x: -20, y: 80 };
    const target = { x: -20, y: 70 };
    let wentAroundSide = false;

    for (let step = 0; step < 60; step++) {
      const before = { ...pet(state).position };
      moveWithLayout(state, target, 0.1, 8, layout);
      const after = { ...pet(state).position };
      expect(borderCrossed(before, after, border, layout.petGroundOffsetPercent)).toBe(
        false,
      );
      if (after.x <= border.left || after.x >= border.right) wentAroundSide = true;
      if (Math.hypot(after.x - target.x, after.y - target.y) < 0.5) break;
    }

    expect(wentAroundSide).toBe(true);
    expect(pet(state).position.x).toBeCloseTo(target.x, 1);
    expect(pet(state).position.y).toBeCloseTo(target.y, 0);
  });

  it('does not block a Pet on non-interactable items', () => {
    const lampConfig: Config = {
      ...config,
      catalog: [
        ...config.catalog,
        {
          id: 'lamp',
          kind: 'room',
          price: 1,
          position: { x: 0, y: 80 },
          width: 1,
          interaction: null,
        },
      ],
    };
    const layout = calculateRoomLayout(
      lampConfig,
      ['lamp'],
      PET_SIZE_CQW,
      ROOM_HEIGHT_CQW,
    );
    expect(layout.itemBottomBorders).toHaveLength(0);

    const state = grownState();
    pet(state).position = { x: 0, y: 84 };
    moveWithLayout(state, { x: 0, y: 70 }, 1000, 8, layout);
    expect(pet(state).position).toEqual({ x: 0, y: 70 });
  });
});

describe('playful reaction', () => {
  it('reacts for the configured duration when tapped', () => {
    const state = grownState();
    petReaction(pet(state), config, 10);
    expect(isPetReacting(pet(state), 10.5)).toBe(true);
    expect(isPetReacting(pet(state), 12)).toBe(false);
  });

  it('does not react outside the grown stage', () => {
    const state = createEngine(config, null);
    petReaction(pet(state), config, 10);
    expect(isPetReacting(pet(state), 10.1)).toBe(false);
  });
});

describe('grown stage', () => {
  it('is terminal with no further timers', () => {
    const state = grownState();
    tick(state, 10000);
    expect(pet(state).stage).toBe('grown');
  });
});

describe('item interactions', () => {
  function grownWithSofa(): EngineState {
    const state = grownState();
    state.ownedItems.push('sofa');
    state.placedFurniture.push('sofa');
    return state;
  }

  it('starts an interaction when the kitten is dragged onto a placed item', () => {
    const state = grownWithSofa();
    expect(startPetInteraction(state, pet(state), config, 'sofa', 10)).toBe(true);
    expect(pet(state).interaction?.item).toBe('sofa');
    expect(pet(state).position).toEqual({ x: 30, y: 58 });
    expect(isPetInteracting(pet(state), 10.5)).toBe(true);
  });

  it('derives approach spots from placements clamped to dynamic Room bounds', () => {
    const narrowBounds = { minX: -10, maxX: 10, minY: 70, maxY: 92 };
    expect(interactionApproachSpot(config, 'sofa', narrowBounds)).toEqual({ x: 10, y: 70 });
    expect(interactionApproachSpot(config, 'trampoline', narrowBounds)).toEqual({ x: -10, y: 70 });
    expect(interactionApproachSpot(config, 'sofa')).toEqual({ x: 30, y: 70 });
    expect(interactionApproachSpot(config, 'unknown')).toBeNull();
  });

  it('ends after a short window and wandering resumes', () => {
    const state = grownWithSofa();
    startPetInteraction(state, pet(state), config, 'sofa', 10);
    const interactionPosition = { ...pet(state).position };
    expect(endPetInteractionIfDue(pet(state), 12.1)).toBe(true);
    expect(pet(state).interaction).toBeNull();
    expect(pet(state).position).toEqual(interactionPosition);
    expect(isPetInteracting(pet(state), 12.1)).toBe(false);
  });

  it('refuses interactions with unplaced or unknown items', () => {
    const state = grownState();
    expect(startPetInteraction(state, pet(state), config, 'sofa', 10)).toBe(false);
    expect(startPetInteraction(state, pet(state), config, 'unicorn', 10)).toBe(false);
  });

  it('refuses interactions outside the grown stage', () => {
    const state = createEngine(config, null);
    state.ownedItems.push('sofa');
    state.placedFurniture.push('sofa');
    expect(startPetInteraction(state, pet(state), config, 'sofa', 10)).toBe(false);
  });

  it('refuses interactions with an item that was not purchased', () => {
    const state = grownState();
    state.placedFurniture.push('sofa');
    expect(startPetInteraction(state, pet(state), config, 'sofa', 10)).toBe(false);
  });

  it('is repeatable with no cooldown or cost', () => {
    const state = grownWithSofa();
    for (let i = 0; i < 3; i++) {
      expect(startPetInteraction(state, pet(state), config, 'sofa', 10 + i * 5)).toBe(true);
      endPetInteractionIfDue(pet(state), 12 + i * 5);
    }
    expect(state.coins).toBe(config.startingCoins);
  });
});

describe('item interaction duration from config', () => {
  const longConfig: Config = {
    ...config,
    pet: { ...config.pet, interactionSeconds: 5 },
  };

  function longGrownState(): EngineState {
    const state = createEngine(longConfig, null);
    pet(state).stage = 'grown';
    state.ownedItems.push('sofa');
    state.placedFurniture.push('sofa');
    return state;
  }

  it('keeps the interaction active for the configured duration', () => {
    const state = longGrownState();
    startPetInteraction(state, pet(state), longConfig, 'sofa', 10);
    expect(isPetInteracting(pet(state), 13)).toBe(true);
    expect(endPetInteractionIfDue(pet(state), 15)).toBe(true);
    expect(isPetInteracting(pet(state), 15)).toBe(false);
  });

  it('ends the interaction when the configured window elapses', () => {
    const state = longGrownState();
    startPetInteraction(state, pet(state), longConfig, 'sofa', 10);
    expect(endPetInteractionIfDue(pet(state), 14.9)).toBe(false);
    expect(endPetInteractionIfDue(pet(state), 15)).toBe(true);
  });
});

describe('autonomous item use', () => {
  function grownWithOwnedSofa(): EngineState {
    const state = grownState();
    state.ownedItems.push('sofa');
    state.placedFurniture.push('sofa');
    return state;
  }

  it('picks an interactive item when the chance is met', () => {
    const state = grownWithOwnedSofa();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      expect(pickAutonomousInteraction(state, pet(state), config)).toBe('sofa');
    } finally {
      random.mockRestore();
    }
  });

  it('picks nothing when the chance is missed', () => {
    const state = grownWithOwnedSofa();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.99);
    try {
      expect(pickAutonomousInteraction(state, pet(state), config)).toBeNull();
    } finally {
      random.mockRestore();
    }
  });

  it('picks nothing when no interactive item is placed', () => {
    const state = grownState();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      expect(pickAutonomousInteraction(state, pet(state), config)).toBeNull();
    } finally {
      random.mockRestore();
    }
  });

  it('picks nothing for an item that was not purchased', () => {
    const state = grownState();
    state.placedFurniture.push('sofa');
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      expect(pickAutonomousInteraction(state, pet(state), config)).toBeNull();
    } finally {
      random.mockRestore();
    }
  });

  it('picks nothing while the kitten is already interacting', () => {
    const state = grownWithOwnedSofa();
    startPetInteraction(state, pet(state), config, 'sofa', 10);
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      expect(pickAutonomousInteraction(state, pet(state), config)).toBeNull();
    } finally {
      random.mockRestore();
    }
  });

  it('picks nothing outside the grown stage', () => {
    const state = createEngine(config, null);
    state.ownedItems.push('sofa');
    state.placedFurniture.push('sofa');
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      expect(pickAutonomousInteraction(state, pet(state), config)).toBeNull();
    } finally {
      random.mockRestore();
    }
  });

  it('follows the configured chance', () => {
    const neverConfig: Config = {
      ...config,
      pet: { ...config.pet, autonomousInteractionChance: 0 },
    };
    const state = grownWithOwnedSofa();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      expect(pickAutonomousInteraction(state, pet(state), neverConfig)).toBeNull();
    } finally {
      random.mockRestore();
    }
  });

  it('starts the picked interaction at the item spot and ends on its own with no coins', () => {
    const state = grownWithOwnedSofa();
    const coinsBefore = state.coins;
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      const picked = pickAutonomousInteraction(state, pet(state), config);
      expect(picked).toBe('sofa');
      expect(startPetInteraction(state, pet(state), config, picked!, 10)).toBe(true);
    } finally {
      random.mockRestore();
    }
    expect(pet(state).interaction?.item).toBe('sofa');
    expect(pet(state).position).toEqual({ x: 30, y: 58 });
    expect(isPetInteracting(pet(state), 10.5)).toBe(true);
    expect(endPetInteractionIfDue(pet(state), 12.1)).toBe(true);
    expect(pet(state).interaction).toBeNull();
    expect(state.coins).toBe(coinsBefore);
  });
});

describe('facial expressions', () => {
  it('starts neutral', () => {
    const state = grownState();
    expect(pet(state).expression).toBe('neutral');
  });

  it('does not change expression during the cooldown', () => {
    const state = grownState();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      updatePetExpression(pet(state), config, 1);
    } finally {
      random.mockRestore();
    }
    expect(pet(state).expression).toBe('neutral');
  });

  it('switches to happy after the cooldown when the happy chance is met', () => {
    const state = grownState();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      updatePetExpression(pet(state), config, config.pet.expressionCooldownSeconds);
    } finally {
      random.mockRestore();
    }
    expect(pet(state).expression).toBe('happy');
  });

  it('stays neutral after the cooldown when the happy chance is missed', () => {
    const state = grownState();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.99);
    try {
      updatePetExpression(pet(state), config, config.pet.expressionCooldownSeconds);
    } finally {
      random.mockRestore();
    }
    expect(pet(state).expression).toBe('neutral');
  });

  it('waits another cooldown before the next change', () => {
    const state = grownState();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      updatePetExpression(pet(state), config, config.pet.expressionCooldownSeconds);
      expect(pet(state).expression).toBe('happy');
      // Immediately after the change the cooldown blocks another switch.
      updatePetExpression(pet(state), config, config.pet.expressionCooldownSeconds + 1);
      expect(pet(state).expression).toBe('happy');
      // After the cooldown elapses, the next roll happens.
      updatePetExpression(pet(state), config, config.pet.expressionCooldownSeconds * 2);
      expect(pet(state).expression).toBe('happy');
    } finally {
      random.mockRestore();
    }
  });

  it('keeps neutral the most common state', () => {
    expect(config.pet.happyChance).toBeLessThan(0.5);
  });

  it('shows very happy right after a tap', () => {
    const state = grownState();
    petReaction(pet(state), config, 10);
    expect(pet(state).expression).toBe('very-happy');
  });

  it('shows very happy right after playing with an item', () => {
    const state = grownState();
    state.ownedItems.push('sofa');
    state.placedFurniture.push('sofa');
    startPetInteraction(state, pet(state), config, 'sofa', 10);
    expect(pet(state).expression).toBe('very-happy');
  });

  it('returns to neutral after the very happy window and respects the cooldown', () => {
    const state = grownState();
    showVeryHappy(pet(state), config, 10);
    expect(pet(state).expression).toBe('very-happy');
    updatePetExpression(pet(state), config, 10 + config.pet.veryHappySeconds - 0.1);
    expect(pet(state).expression).toBe('very-happy');
    updatePetExpression(pet(state), config, 10 + config.pet.veryHappySeconds);
    expect(pet(state).expression).toBe('neutral');
    // Cooldown still blocks a random switch right after very happy ends.
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      updatePetExpression(pet(state), config, 10 + config.pet.veryHappySeconds + 0.5);
    } finally {
      random.mockRestore();
    }
    expect(pet(state).expression).toBe('neutral');
  });

  it('does not show expressions outside the grown stage', () => {
    const state = createEngine(config, null);
    showVeryHappy(pet(state), config, 10);
    expect(pet(state).expression).toBe('neutral');
  });
});

describe('snack craving', () => {
  it('starts without a craving and waits for the cooldown', () => {
    const state = grownState();
    expect(pet(state).desire).toBeNull();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds - 1);
    } finally {
      random.mockRestore();
    }
    expect(pet(state).desire).toBeNull();
  });

  it('starts a time-boxed craving when the chance is met', () => {
    const state = grownState();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
    } finally {
      random.mockRestore();
    }
    expect(pet(state).desire).toEqual({ kind: 'snack' });
    expect(pet(state).desireUntil).toBe(
      config.pet.snackCravingCooldownSeconds + config.pet.snackCravingSeconds,
    );
  });

  it('ends the craving after its time box and waits another cooldown', () => {
    const state = grownState();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
      const until = pet(state).desireUntil;
      updatePetDesire(state, pet(state), config, until - 0.1);
      expect(pet(state).desire).toEqual({ kind: 'snack' });
      updatePetDesire(state, pet(state), config, until);
      expect(pet(state).desire).toBeNull();
      updatePetDesire(state, pet(state), config, until + 1);
      expect(pet(state).desire).toBeNull();
    } finally {
      random.mockRestore();
    }
  });

  it('does not start a craving when the chance is missed', () => {
    const state = grownState();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.99);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
    } finally {
      random.mockRestore();
    }
    expect(pet(state).desire).toBeNull();
  });

  it('feeding a snack satisfies the craving and makes the pet super happy', () => {
    const state = grownState();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
    } finally {
      random.mockRestore();
    }
    expect(feedSnack(state, pet(state), config, 30)).toBe(true);
    expect(pet(state).desire).toBeNull();
    expect(pet(state).expression).toBe('super-happy');
    expect(pet(state).expressionUntil).toBe(30 + config.pet.superHappySeconds);
  });

  it('eats a snack without a craving and only becomes happy', () => {
    const state = grownState();
    expect(feedSnack(state, pet(state), config, 30)).toBe(true);
    expect(pet(state).desire).toBeNull();
    expect(pet(state).expression).toBe('happy');
    expect(pet(state).expressionUntil).toBe(30 + config.pet.veryHappySeconds);
  });

  it('starts an eating animation that ends after the configured time', () => {
    const state = grownState();
    feedSnack(state, pet(state), config, 30);
    expect(pet(state).eating).toBe(true);
    expect(pet(state).eatingUntil).toBe(30 + config.pet.eatingSeconds);
    expect(endPetEatingIfDue(pet(state), 30 + config.pet.eatingSeconds - 0.1)).toBe(false);
    expect(pet(state).eating).toBe(true);
    expect(endPetEatingIfDue(pet(state), 30 + config.pet.eatingSeconds)).toBe(true);
    expect(pet(state).eating).toBe(false);
  });

  it('does not crave snacks outside the grown stage', () => {
    const state = createEngine(config, null);
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      updatePetDesire(state, pet(state), config, 100);
    } finally {
      random.mockRestore();
    }
    expect(pet(state).desire).toBeNull();
    expect(feedSnack(state, pet(state), config, 100)).toBe(false);
  });

  it('stays neutral while the pet has a desire', () => {
    const state = grownState();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
      expect(pet(state).desire).toEqual({ kind: 'snack' });
      expect(pet(state).expression).toBe('neutral');
      // Even when the happy roll would succeed, a craving keeps it neutral.
      updatePetExpression(pet(state), config, config.pet.snackCravingCooldownSeconds + 100);
      expect(pet(state).expression).toBe('neutral');
    } finally {
      random.mockRestore();
    }
  });

  it('returns from super happy to neutral after its window', () => {
    const state = grownState();
    showSuperHappy(pet(state), config, 10);
    expect(pet(state).expression).toBe('super-happy');
    updatePetExpression(pet(state), config, 10 + config.pet.superHappySeconds - 0.1);
    expect(pet(state).expression).toBe('super-happy');
    updatePetExpression(pet(state), config, 10 + config.pet.superHappySeconds);
    expect(pet(state).expression).toBe('neutral');
  });
});

describe('extended happy and desireless period after fulfillment', () => {
  it('stays super happy after a snack craving is fed, then no new desire before cooldown', () => {
    const state = grownState();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
      expect(pet(state).desire).toEqual({ kind: 'snack' });
      expect(feedSnack(state, pet(state), config, 30)).toBe(true);
      expect(pet(state).expression).toBe('super-happy');
      expect(pet(state).expressionUntil).toBe(30 + config.pet.superHappySeconds);
      // Still super happy just before the window ends.
      updatePetExpression(pet(state), config, 30 + config.pet.superHappySeconds - 0.1);
      expect(pet(state).expression).toBe('super-happy');
      // Back to neutral once the super-happy window elapses.
      updatePetExpression(pet(state), config, 30 + config.pet.superHappySeconds);
      expect(pet(state).expression).toBe('neutral');
      // No new desire appears while the post-fulfillment cooldown is active.
      updatePetDesire(state, pet(state), config, 30 + config.pet.snackCravingCooldownSeconds - 0.1);
      expect(pet(state).desire).toBeNull();
    } finally {
      random.mockRestore();
    }
  });

  it('a new snack desire eventually appears after the post-fulfillment cooldown', () => {
    const state = grownState();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
      expect(feedSnack(state, pet(state), config, 30)).toBe(true);
      // Cooldown not yet elapsed: no desire.
      updatePetDesire(state, pet(state), config, 30 + config.pet.snackCravingCooldownSeconds - 0.1);
      expect(pet(state).desire).toBeNull();
      // Cooldown elapsed: a new craving starts.
      updatePetDesire(state, pet(state), config, 30 + config.pet.snackCravingCooldownSeconds);
      expect(pet(state).desire).toEqual({ kind: 'snack' });
    } finally {
      random.mockRestore();
    }
  });

  it('stays super happy after an item desire is satisfied, then no new desire before cooldown', () => {
    const state = grownState();
    state.ownedItems.push('sofa');
    state.placedFurniture.push('sofa');
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.6);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
      expect(pet(state).desire).toEqual({ kind: 'item', itemId: 'sofa' });
      expect(satisfyItemDesire(pet(state), config, 'sofa', 30)).toBe(true);
      expect(pet(state).expression).toBe('super-happy');
      expect(pet(state).expressionUntil).toBe(30 + config.pet.superHappySeconds);
      updatePetExpression(pet(state), config, 30 + config.pet.superHappySeconds - 0.1);
      expect(pet(state).expression).toBe('super-happy');
      updatePetExpression(pet(state), config, 30 + config.pet.superHappySeconds);
      expect(pet(state).expression).toBe('neutral');
      // No new desire while the post-fulfillment cooldown is active.
      updatePetDesire(state, pet(state), config, 30 + config.pet.itemDesireCooldownSeconds - 0.1);
      expect(pet(state).desire).toBeNull();
    } finally {
      random.mockRestore();
    }
  });

  it('a new item desire eventually appears after the post-fulfillment cooldown', () => {
    const state = grownState();
    state.ownedItems.push('sofa');
    state.placedFurniture.push('sofa');
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.6);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
      expect(satisfyItemDesire(pet(state), config, 'sofa', 30)).toBe(true);
      // Cooldown not yet elapsed: no desire.
      updatePetDesire(state, pet(state), config, 30 + config.pet.itemDesireCooldownSeconds - 0.1);
      expect(pet(state).desire).toBeNull();
      // Cooldown elapsed: a new desire starts.
      updatePetDesire(state, pet(state), config, 30 + config.pet.itemDesireCooldownSeconds);
      expect(pet(state).desire).not.toBeNull();
    } finally {
      random.mockRestore();
    }
  });
});

describe('item desires', () => {
  function stateWithSofa() {
    const state = grownState();
    state.ownedItems.push('sofa');
    state.placedFurniture.push('sofa');
    return state;
  }

  it('starts an item desire when the snack roll misses and the item roll hits', () => {
    const state = stateWithSofa();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.6);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
    } finally {
      random.mockRestore();
    }
    expect(pet(state).desire).toEqual({ kind: 'item', itemId: 'sofa' });
    expect(pet(state).desireUntil).toBe(
      config.pet.snackCravingCooldownSeconds + config.pet.itemDesireSeconds,
    );
    expect(pet(state).expression).toBe('neutral');
  });

  it('starts a cookie desire even when no items are owned or placed', () => {
    const state = grownState();
    expect(state.ownedItems).toEqual([]);
    expect(state.placedFurniture).toEqual(config.starterFurniture);
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
    } finally {
      random.mockRestore();
    }
    expect(pet(state).desire).toEqual({ kind: 'snack' });
  });

  it('does not start an item desire without a placed interaction item', () => {
    const state = grownState();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.6);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
    } finally {
      random.mockRestore();
    }
    expect(pet(state).desire).toBeNull();
  });

  it('ends an item desire after its time box', () => {
    const state = stateWithSofa();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.6);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
      const until = pet(state).desireUntil;
      updatePetDesire(state, pet(state), config, until - 0.1);
      expect(pet(state).desire).not.toBeNull();
      updatePetDesire(state, pet(state), config, until);
      expect(pet(state).desire).toBeNull();
    } finally {
      random.mockRestore();
    }
  });

  it('satisfying the desired item makes the pet super happy', () => {
    const state = stateWithSofa();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.6);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
    } finally {
      random.mockRestore();
    }
    expect(satisfyItemDesire(pet(state), config, 'sofa', 30)).toBe(true);
    expect(pet(state).desire).toBeNull();
    expect(pet(state).expression).toBe('super-happy');
    expect(pet(state).expressionUntil).toBe(30 + config.pet.superHappySeconds);
  });

  it('interacting with the desired item satisfies the desire', () => {
    const state = stateWithSofa();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.6);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
    } finally {
      random.mockRestore();
    }
    startPetInteraction(state, pet(state), config, 'sofa', 30);
    expect(pet(state).desire).toBeNull();
    expect(pet(state).expression).toBe('super-happy');
  });

  it('interacting with a different item does not satisfy the desire', () => {
    const state = stateWithSofa();
    state.ownedItems.push('trampoline');
    state.placedFurniture.push('trampoline');
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.6);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
    } finally {
      random.mockRestore();
    }
    const desired = pet(state).desire;
    expect(desired?.kind).toBe('item');
    const other = desired?.kind === 'item' && desired.itemId === 'sofa' ? 'trampoline' : 'sofa';
    startPetInteraction(state, pet(state), config, other, 30);
    expect(pet(state).desire).toEqual(desired);
    expect(pet(state).expression).toBe('neutral');
  });

  it('the swing is a candidate for item desire and fulfilling it shows super happy with hearts', () => {
    const state = grownState();
    state.ownedItems.push('swing');
    state.placedFurniture.push('swing');
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.6);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
    } finally {
      random.mockRestore();
    }
    expect(pet(state).desire).toEqual({ kind: 'item', itemId: 'swing' });
    startPetInteraction(state, pet(state), config, 'swing', 30);
    expect(pet(state).desire).toBeNull();
    expect(pet(state).expression).toBe('super-happy');
    expect(pet(state).hearts).toBe(true);
  });

  it('stays neutral while an item desire is active', () => {
    const state = stateWithSofa();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.6);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
      updatePetExpression(pet(state), config, config.pet.snackCravingCooldownSeconds + 100);
    } finally {
      random.mockRestore();
    }
    expect(pet(state).expression).toBe('neutral');
  });
});

describe('desire expression rules', () => {
  function stateWithSofa() {
    const state = grownState();
    state.ownedItems.push('sofa');
    state.placedFurniture.push('sofa');
    return state;
  }

  it('does not become very happy from a tap while a desire is active', () => {
    const state = stateWithSofa();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.6);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
    } finally {
      random.mockRestore();
    }
    petReaction(pet(state), config, 30);
    expect(pet(state).expression).toBe('neutral');
  });

  it('does not become super happy from a snack while an item desire is active', () => {
    const state = stateWithSofa();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.6);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
    } finally {
      random.mockRestore();
    }
    feedSnack(state, pet(state), config, 30);
    expect(pet(state).desire).not.toBeNull();
    expect(pet(state).expression).toBe('neutral');
  });

  it('does not start a desire while the pet is interacting with an item', () => {
    const state = stateWithSofa();
    startPetInteraction(state, pet(state), config, 'sofa', 0);
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
    } finally {
      random.mockRestore();
    }
    expect(pet(state).desire).toBeNull();
  });
});

describe('cookie inventory', () => {
  it('starts with the configured number of cookies', () => {
    const state = createEngine(config, null);
    expect(state.cookies).toBe(config.cookies.startingCookies);
  });

  it('feeding a cookie consumes one', () => {
    const state = grownState();
    const before = state.cookies;
    expect(feedSnack(state, pet(state), config, 30)).toBe(true);
    expect(state.cookies).toBe(before - 1);
  });

  it('refuses to feed when the jar is empty', () => {
    const state = grownState();
    state.cookies = 0;
    expect(feedSnack(state, pet(state), config, 30)).toBe(false);
    expect(pet(state).eating).toBe(false);
    expect(state.cookies).toBe(0);
  });

  it('buying cookies costs one coin for three cookies', () => {
    const state = grownState();
    state.coins = 2;
    state.cookies = 0;
    expect(buyCookies(state, config)).toBe(true);
    expect(state.coins).toBe(1);
    expect(state.cookies).toBe(3);
  });

  it('cannot buy cookies without enough coins', () => {
    const state = grownState();
    state.coins = 0;
    state.cookies = 0;
    expect(buyCookies(state, config)).toBe(false);
    expect(state.cookies).toBe(0);
  });
});

describe('hearts on desire satisfaction', () => {
  it('shows hearts for the configured time when a snack desire is satisfied', () => {
    const state = grownState();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
    } finally {
      random.mockRestore();
    }
    feedSnack(state, pet(state), config, 30);
    expect(pet(state).hearts).toBe(true);
    expect(pet(state).heartsUntil).toBe(30 + config.pet.heartsSeconds);
    expect(endPetHeartsIfDue(pet(state), 30 + config.pet.heartsSeconds - 0.1)).toBe(false);
    expect(endPetHeartsIfDue(pet(state), 30 + config.pet.heartsSeconds)).toBe(true);
    expect(pet(state).hearts).toBe(false);
  });

  it('shows hearts when an item desire is satisfied', () => {
    const state = grownState();
    state.ownedItems.push('sofa');
    state.placedFurniture.push('sofa');
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.6);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
    } finally {
      random.mockRestore();
    }
    startPetInteraction(state, pet(state), config, 'sofa', 30);
    expect(pet(state).hearts).toBe(true);
    expect(pet(state).heartsUntil).toBe(30 + config.pet.heartsSeconds);
  });

  it('does not show hearts for a snack without a desire', () => {
    const state = grownState();
    feedSnack(state, pet(state), config, 30);
    expect(pet(state).hearts).toBe(false);
  });

  it('does not show hearts or satisfy the desire on an autonomous interaction', () => {
    const state = grownState();
    state.ownedItems.push('sofa');
    state.placedFurniture.push('sofa');
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.6);
    try {
      updatePetDesire(state, pet(state), config, config.pet.snackCravingCooldownSeconds);
    } finally {
      random.mockRestore();
    }
    expect(pet(state).desire).toEqual({ kind: 'item', itemId: 'sofa' });
    startPetInteraction(state, pet(state), config, 'sofa', 30, false);
    expect(pet(state).desire).toEqual({ kind: 'item', itemId: 'sofa' });
    expect(pet(state).hearts).toBe(false);
  });
});

describe('room fixtures', () => {
  const fixtureConfig: Config = {
    ...config,
    starterFurniture: ['rug', 'wardrobe'],
    catalog: [
      { id: 'wardrobe', kind: 'fixture', price: 0, position: { x: 18.44, y: 62 }, interaction: 'closet' },
      ...config.catalog,
    ],
  };

  it('are never desired or played with on their own', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const state = createEngine(fixtureConfig, null);
    state.pets[0].stage = 'grown';
    state.placedFurniture = ['rug', 'wardrobe'];
    expect(state.placedFurniture).toContain('wardrobe');

    expect(pickAutonomousInteraction(state, state.pets[0], fixtureConfig)).toBeNull();
    updatePetDesire(state, state.pets[0], fixtureConfig, 1000);
    // A snack craving can still appear, never a desire for the fixture.
    expect(state.pets[0].desire?.kind).not.toBe('item');
    expect(startPetInteraction(state, state.pets[0], fixtureConfig, 'wardrobe', 5)).toBe(false);
    vi.restoreAllMocks();
  });
});

describe('two grown pets', () => {
  function twoGrownPets(): EngineState {
    const kittenOnlyConfig: Config = { ...config, pets: { list: [config.pets.list[0]] } };
    const state = createEngine(kittenOnlyConfig, null);
    state.pets.push(createEgg(state, config, 'puppy'));
    for (const entry of state.pets) entry.stage = 'grown';
    return state;
  }

  it('gives each pet its own reaction, expression, desire and hearts', () => {
    const state = twoGrownPets();
    const [kitten, puppy] = state.pets;

    petReaction(kitten, config, 10);
    expect(kitten.expression).toBe('very-happy');
    expect(isPetReacting(kitten, 11)).toBe(true);
    expect(puppy.expression).toBe('neutral');
    expect(isPetReacting(puppy, 11)).toBe(false);

    puppy.desire = { kind: 'snack' };
    expect(feedSnack(state, puppy, config, 20)).toBe(true);
    expect(puppy.expression).toBe('super-happy');
    expect(puppy.hearts).toBe(true);
    expect(puppy.eating).toBe(true);
    expect(kitten.hearts).toBe(false);
    expect(kitten.eating).toBe(false);
    expect(state.cookies).toBe(config.cookies.startingCookies - 1);
  });

  it('feeds the pet that craves a snack when the snack box is tapped', () => {
    const state = twoGrownPets();
    const [kitten, puppy] = state.pets;
    puppy.desire = { kind: 'snack' };

    expect(feedSnackFromBox(state, config, 5)).toBe(true);
    expect(puppy.eating).toBe(true);
    expect(puppy.desire).toBeNull();
    expect(kitten.eating).toBe(false);

    // Without a craving the first grown pet gets the snack.
    expect(feedSnackFromBox(state, config, 20)).toBe(true);
    expect(kitten.eating).toBe(true);
  });

  it('never crowds onto an item another pet is playing with', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const state = twoGrownPets();
    state.coins = 5;
    const [kitten, puppy] = state.pets;
    buyRoomItem(state, config, 'sofa');

    expect(pickAutonomousInteraction(state, puppy, config)).toBe('sofa');
    expect(startPetInteraction(state, kitten, config, 'sofa', 5)).toBe(true);
    expect(pickAutonomousInteraction(state, puppy, config)).toBeNull();
    vi.restoreAllMocks();
  });

  it('still lets the player drop a pet onto an item another pet uses', () => {
    const state = twoGrownPets();
    state.coins = 5;
    const [kitten, puppy] = state.pets;
    buyRoomItem(state, config, 'sofa');
    expect(startPetInteraction(state, kitten, config, 'sofa', 5)).toBe(true);
    expect(startPetInteraction(state, puppy, config, 'sofa', 6)).toBe(true);
    expect(puppy.interaction).toEqual({ item: 'sofa', until: 6 + config.pet.interactionSeconds });
  });

  it('keeps the pets\' names apart', () => {
    const state = twoGrownPets();
    setPetName(pet(state), 'Luna');
    setPetName(state.pets[1], 'Rex');
    expect(state.pets.map((entry) => entry.name)).toEqual(['luna', 'rex']);
  });
});

describe('Makeup Mirror interaction classification', () => {
  const mirrorConfig: Config = {
    ...config,
    catalog: [
      ...config.catalog,
      {
        id: 'makeup-mirror',
        kind: 'room',
        price: 7,
        position: { x: -40, y: 74 },
        width: 1.75,
        interaction: 'mirror',
      },
    ],
  };

  function mirrorState(): EngineState {
    const state = createEngine(mirrorConfig, null);
    state.pets[0].stage = 'grown';
    state.ownedItems.push('makeup-mirror');
    state.placedFurniture.push('makeup-mirror');
    return state;
  }

  it('is never an item Desire candidate', () => {
    const state = mirrorState();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.6);
    try {
      updatePetDesire(state, pet(state), mirrorConfig, mirrorConfig.pet.snackCravingCooldownSeconds);
    } finally {
      random.mockRestore();
    }
    expect(pet(state).desire).toBeNull();
  });

  it('is never picked for autonomous interaction', () => {
    const state = mirrorState();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      expect(pickAutonomousInteraction(state, pet(state), mirrorConfig)).toBeNull();
    } finally {
      random.mockRestore();
    }
  });

  it('cannot start a play interaction and creates no play interaction spot', () => {
    const state = mirrorState();
    expect(startPetInteraction(state, pet(state), mirrorConfig, 'makeup-mirror', 10)).toBe(false);
    expect(pet(state).interaction).toBeNull();
    expect(pet(state).expression).toBe('neutral');
    expect(pet(state).hearts).toBe(false);
    expect(interactionApproachSpot(mirrorConfig, 'makeup-mirror')).toBeNull();
    const layout = calculateRoomLayout(mirrorConfig, ['makeup-mirror'], 10, 200);
    expect(layout.interactionSpots).toEqual({});
    expect(layout.itemBottomBorders).toHaveLength(1);
  });

  it('still blocks a Pet from wandering across its bottom border', () => {
    const layout = calculateRoomLayout(mirrorConfig, ['makeup-mirror'], 10, 200);
    const border = layout.itemBottomBorders[0];
    const offset = layout.petGroundOffsetPercent;
    const state = mirrorState();
    pet(state).position = { x: -40, y: 88 };
    // A narrow walkable strip inside the mirror's horizontal span leaves no side route.
    const bounds = { minX: -45, maxX: -35, minY: 70, maxY: 92 };
    movePetToward(pet(state), { x: -40, y: 70 }, 1000, 8, bounds, layout);
    expect(pet(state).position.y + offset).toBeGreaterThan(border.bottomPercent);
  });

  it('leaves pet-play items as Desire, autonomous, and play-interaction targets', () => {
    const state = mirrorState();
    state.ownedItems.push('sofa');
    state.placedFurniture.push('sofa');
    const random = vi.spyOn(Math, 'random').mockReturnValue(0);
    try {
      expect(pickAutonomousInteraction(state, pet(state), mirrorConfig)).toBe('sofa');
      expect(startPetInteraction(state, pet(state), mirrorConfig, 'sofa', 10)).toBe(true);
    } finally {
      random.mockRestore();
    }
    expect(pet(state).interaction?.item).toBe('sofa');
  });
});
