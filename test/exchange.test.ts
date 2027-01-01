import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { createEgg, createEngine, toSave } from '../src/engine/engine';
import { setPetName } from '../src/engine/pet';
import {
  canSendPet,
  decodeExchangeCode,
  encodeExchangeCode,
  exchangeCodeFromSearch,
  exchangeLinkUrl,
  receivePet,
  redeemThankYouCode,
  sendablePets,
} from '../src/engine/exchange';
import { pet } from './helpers';
import type { Config, EngineState } from '../src/engine/types';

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
        eggPrice: 5,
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
    { id: 'sofa', kind: 'room', price: 2, position: { x: 30, y: 66 }, interaction: 'nap' },
    { id: 'sunglasses', kind: 'outfit', price: 1, position: { x: 0, y: 0 }, interaction: null, category: 'sunglasses' },
  ],
  roomPrompts: [],
};

const shippedConfig = JSON.parse(
  readFileSync(new URL('../public/config/game.json', import.meta.url), 'utf-8'),
) as Config;

const BASE36 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const CHECKSUM_RADIX = 36n ** 3n;

/** A Coat whose sections all still use its drawn base palette. */
function uncustomizedCoat(palette: string, pattern: string) {
  return { palette, pattern, fur: palette, belly: palette, markings: palette };
}

function withRandom<T>(value: number, run: () => T): T {
  const random = vi.spyOn(Math, 'random').mockReturnValue(value);
  try {
    return run();
  } finally {
    random.mockRestore();
  }
}

/**
 * Independent encoder for the published version 1 format, used to build codes
 * with field values the normal encoder would never produce (bad version,
 * out-of-range indices, crafted section offsets, malformed names).
 */
function craftCode(fields: {
  version?: number;
  petIndex?: number;
  paletteIndex?: number;
  patternIndex?: number;
  furOffset?: number;
  bellyOffset?: number;
  markingsOffset?: number;
  name?: string;
  nameDigits?: number[];
}): string {
  const {
    version = 1,
    petIndex = 0,
    paletteIndex = 0,
    patternIndex = 0,
    furOffset = 0,
    bellyOffset = 0,
    markingsOffset = 0,
    name = 'mimi',
    nameDigits,
  } = fields;
  const digits =
    nameDigits ??
    [...Array(16).keys()].map((index) =>
      index < name.length ? name.charCodeAt(index) - 96 : 0,
    );
  let nameValue = 0n;
  for (let index = 0; index < 16; index++) {
    nameValue = nameValue * 27n + BigInt(digits[index] ?? 0);
  }
  const colours = BigInt(
    paletteIndex * 4096 + patternIndex * 512 + furOffset * 64 + bellyOffset * 8 + markingsOffset,
  );
  const value =
    ((BigInt(version) * 1296n + BigInt(petIndex)) * 32768n + colours) * 27n ** 16n + nameValue;
  const data = value.toString(36).toUpperCase().padStart(22, '0');
  let hash = 0n;
  for (const ch of data) {
    hash = (hash * 37n + BigInt(BASE36.indexOf(ch))) % CHECKSUM_RADIX;
  }
  const check = hash.toString(36).toUpperCase().padStart(3, '0');
  return (data + check).replace(/(.{5})(?=.)/g, '$1-');
}

function twoPetState(): EngineState {
  const state = withRandom(0, () => createEngine(config, null));
  const kitten = pet(state);
  kitten.stage = 'grown';
  kitten.name = 'mimi';
  return state;
}

function twoGrownPets(): EngineState {
  const state = twoPetState();
  state.pets.push(createEgg(state, config, 'puppy'));
  const puppy = state.pets[1];
  puppy.stage = 'grown';
  puppy.name = 'rex';
  return state;
}

describe('Exchange Code encoding and decoding', () => {
  it('formats a canonical code as 25 base-36 characters in five hyphenated groups', () => {
    const code = encodeExchangeCode(config, {
      definitionId: 'kitten',
      coat: uncustomizedCoat('ginger', 'tabby'),
      name: 'mimi',
    });
    expect(code).toMatch(/^[0-9A-Z]{5}(-[0-9A-Z]{5}){4}$/);
    expect(code).toHaveLength(29);
    expect(code.replace(/-/g, '')).toHaveLength(25);
  });

  it('round-trips every shipped Pet with every palette and pattern', () => {
    for (const definition of shippedConfig.pets.list) {
      for (const palette of definition.palettes) {
        for (const pattern of definition.patterns) {
          const code = encodeExchangeCode(shippedConfig, {
            definitionId: definition.id,
            coat: uncustomizedCoat(palette, pattern),
            name: 'mimi',
          });
          expect(decodeExchangeCode(shippedConfig, code)).toEqual({
            ok: true,
            definitionId: definition.id,
            coat: uncustomizedCoat(palette, pattern),
            name: 'mimi',
          });
        }
      }
    }
  });

  it('round-trips names at the 1- and 16-letter boundaries', () => {
    for (const name of ['a', 'z', 'abcdefghijklmnop', 'zelda']) {
      const code = encodeExchangeCode(config, {
        definitionId: 'puppy',
        coat: uncustomizedCoat('tan', 'plain'),
        name,
      });
      expect(decodeExchangeCode(config, code)).toMatchObject({ ok: true, name });
    }
  });

  it('round-trips the last allowed Pet Definition index and the eighth palette and pattern slots', () => {
    const manyPets: Config = {
      ...config,
      pets: {
        list: Array.from({ length: 100 }, (_, index) => ({
          id: `pet-${index}`,
          displayName: { de: `Tier ${index}`, en: `Pet ${index}` },
          defaultNames: ['Mimi'],
          palettes: ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'],
          patterns: ['plain', 'q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7'],
          assets: {
            sprite: 'assets/kitten.svg',
            hatchling: 'assets/hatchling.svg',
            egg: 'assets/egg.svg',
            palettes: 'assets/kitten-palettes.json',
          },
        })),
      },
    };
    const code = encodeExchangeCode(manyPets, {
      definitionId: 'pet-99',
      coat: uncustomizedCoat('p7', 'q7'),
      name: 'abcdefghijklmnop',
    });
    expect(decodeExchangeCode(manyPets, code)).toEqual({
      ok: true,
      definitionId: 'pet-99',
      coat: uncustomizedCoat('p7', 'q7'),
      name: 'abcdefghijklmnop',
    });
  });

  it('accepts typed input regardless of case, surrounding or inner whitespace, and hyphen separators', () => {
    const code = encodeExchangeCode(config, {
      definitionId: 'kitten',
      coat: uncustomizedCoat('smoke', 'socks'),
      name: 'luna',
    });
    const typed = `  ${code.toLowerCase().replace(/-/g, ' ')}  `;
    expect(decodeExchangeCode(config, typed)).toMatchObject({ ok: true, name: 'luna' });
    expect(decodeExchangeCode(config, code.replace(/-/g, ''))).toMatchObject({ ok: true });
    expect(decodeExchangeCode(config, code.toLowerCase())).toMatchObject({ ok: true });
  });

  it('refuses to encode a Pet with no definition, an unknown coat half or section, or a name outside the Pet Name rule', () => {
    const valid = { definitionId: 'kitten', coat: uncustomizedCoat('cream', 'plain'), name: 'mimi' };
    expect(() => encodeExchangeCode(config, { ...valid, definitionId: 'dragon' })).toThrow();
    expect(() => encodeExchangeCode(config, { ...valid, coat: { ...valid.coat, palette: 'blue' } })).toThrow();
    expect(() => encodeExchangeCode(config, { ...valid, coat: { ...valid.coat, pattern: 'zigzag' } })).toThrow();
    expect(() => encodeExchangeCode(config, { ...valid, coat: { ...valid.coat, fur: 'blue' } })).toThrow();
    expect(() => encodeExchangeCode(config, { ...valid, coat: { ...valid.coat, belly: 'blue' } })).toThrow();
    expect(() =>
      encodeExchangeCode(config, {
        definitionId: 'puppy',
        coat: { ...uncustomizedCoat('tan', 'plain'), markings: 'cream' },
        name: 'rex',
      }),
    ).toThrow();
    expect(() => encodeExchangeCode(config, { ...valid, name: '' })).toThrow();
    expect(() => encodeExchangeCode(config, { ...valid, name: 'Mimi' })).toThrow();
    expect(() => encodeExchangeCode(config, { ...valid, name: 'a'.repeat(17) })).toThrow();
    expect(() => encodeExchangeCode(config, { ...valid, name: 'mimi 2' })).toThrow();
  });

  it('rejects codes with the wrong length or characters', () => {
    const code = encodeExchangeCode(config, {
      definitionId: 'kitten',
      coat: uncustomizedCoat('cream', 'plain'),
      name: 'mimi',
    });
    expect(decodeExchangeCode(config, '')).toEqual({ ok: false, reason: 'invalid-code' });
    expect(decodeExchangeCode(config, code.slice(0, -1))).toEqual({ ok: false, reason: 'invalid-code' });
    expect(decodeExchangeCode(config, `${code}A`)).toEqual({ ok: false, reason: 'invalid-code' });
    expect(decodeExchangeCode(config, `${code.slice(0, -1)}!`)).toEqual({ ok: false, reason: 'invalid-code' });
    expect(decodeExchangeCode(config, `${code.slice(0, -1)}ä`)).toEqual({ ok: false, reason: 'invalid-code' });
  });

  it('rejects a code with a bad checksum', () => {
    const code = encodeExchangeCode(config, {
      definitionId: 'kitten',
      coat: uncustomizedCoat('cream', 'plain'),
      name: 'mimi',
    });
    const flipped = code[0] === '0' ? '1' : '0';
    expect(decodeExchangeCode(config, flipped + code.slice(1))).toEqual({
      ok: false,
      reason: 'invalid-code',
    });
    const last = code.slice(-1) === '0' ? '1' : '0';
    expect(decodeExchangeCode(config, code.slice(0, -1) + last)).toEqual({
      ok: false,
      reason: 'invalid-code',
    });
  });

  it('rejects an unsupported version', () => {
    expect(decodeExchangeCode(config, craftCode({ version: 2 }))).toEqual({
      ok: false,
      reason: 'unsupported-version',
    });
    expect(decodeExchangeCode(config, craftCode({ version: 0 }))).toEqual({
      ok: false,
      reason: 'unsupported-version',
    });
  });

  it('decodes the three colour digits as Fur, Belly, and Markings offsets from the base palette', () => {
    expect(
      decodeExchangeCode(
        config,
        craftCode({
          petIndex: 0,
          paletteIndex: 0,
          patternIndex: 1,
          furOffset: 1,
          bellyOffset: 2,
          markingsOffset: 3,
        }),
      ),
    ).toEqual({
      ok: true,
      definitionId: 'kitten',
      coat: {
        palette: 'cream',
        pattern: 'tabby',
        fur: 'ginger',
        belly: 'smoke',
        markings: 'tuxedo',
      },
      name: 'mimi',
    });
  });

  it('decodes legacy zero colour digits to the uncustomized base-palette look', () => {
    expect(
      decodeExchangeCode(config, craftCode({ petIndex: 0, paletteIndex: 2, patternIndex: 1 })),
    ).toEqual({
      ok: true,
      definitionId: 'kitten',
      coat: uncustomizedCoat('smoke', 'tabby'),
      name: 'mimi',
    });
  });

  it('round-trips customized section choices at boundary palette indices', () => {
    const kitten = shippedConfig.pets.list.find((definition) => definition.id === 'kitten')!;
    const cases = [
      {
        palette: kitten.palettes[0],
        pattern: kitten.patterns[0],
        fur: kitten.palettes[kitten.palettes.length - 1],
        belly: kitten.palettes[1],
        markings: kitten.palettes[2],
      },
      {
        palette: kitten.palettes[kitten.palettes.length - 1],
        pattern: kitten.patterns[kitten.patterns.length - 1],
        fur: kitten.palettes[0],
        belly: kitten.palettes[kitten.palettes.length - 2],
        markings: kitten.palettes[1],
      },
    ];
    for (const coat of cases) {
      const code = encodeExchangeCode(shippedConfig, {
        definitionId: 'kitten',
        coat,
        name: 'mimi',
      });
      expect(decodeExchangeCode(shippedConfig, code)).toEqual({
        ok: true,
        definitionId: 'kitten',
        coat,
        name: 'mimi',
      });
    }

    const eightPalettes: Config = {
      ...config,
      pets: {
        list: [
          {
            ...config.pets.list[0],
            palettes: ['p0', 'p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7'],
            patterns: ['plain', 'q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7'],
          },
        ],
      },
    };
    const eightCases = [
      { palette: 'p0', pattern: 'q1', fur: 'p7', belly: 'p1', markings: 'p4' },
      { palette: 'p7', pattern: 'plain', fur: 'p0', belly: 'p6', markings: 'p1' },
    ];
    for (const coat of eightCases) {
      const code = encodeExchangeCode(eightPalettes, { definitionId: 'kitten', coat, name: 'mimi' });
      expect(decodeExchangeCode(eightPalettes, code)).toEqual({
        ok: true,
        definitionId: 'kitten',
        coat,
        name: 'mimi',
      });
    }
  });

  it('rejects crafted codes whose decoded section palette index is outside the definition list', () => {
    // Puppy has two palettes: offset 2 from index 0 lands outside the list.
    for (const field of ['furOffset', 'bellyOffset', 'markingsOffset'] as const) {
      expect(decodeExchangeCode(config, craftCode({ petIndex: 1, [field]: 2 })), field).toEqual({
        ok: false,
        reason: 'invalid-coat',
      });
    }
    // Modulo-8 wrap may land outside a short palette list as well.
    expect(decodeExchangeCode(config, craftCode({ petIndex: 0, paletteIndex: 3, furOffset: 1 }))).toEqual({
      ok: false,
      reason: 'invalid-coat',
    });
    // A modulo-8 wrap that lands inside the list decodes successfully.
    expect(
      decodeExchangeCode(
        config,
        craftCode({
          petIndex: 0,
          paletteIndex: 3,
          furOffset: 6,
          bellyOffset: 7,
          markingsOffset: 5,
        }),
      ),
    ).toEqual({
      ok: true,
      definitionId: 'kitten',
      coat: { palette: 'tuxedo', pattern: 'plain', fur: 'ginger', belly: 'smoke', markings: 'cream' },
      name: 'mimi',
    });
  });

  it('rejects a Pet Definition index outside the configured pets', () => {
    expect(decodeExchangeCode(config, craftCode({ petIndex: 2 }))).toEqual({
      ok: false,
      reason: 'unknown-pet',
    });
    expect(decodeExchangeCode(config, craftCode({ petIndex: 99 }))).toEqual({
      ok: false,
      reason: 'unknown-pet',
    });
  });

  it('rejects palette and pattern indices outside the definition lists', () => {
    expect(decodeExchangeCode(config, craftCode({ petIndex: 1, paletteIndex: 2 }))).toEqual({
      ok: false,
      reason: 'invalid-coat',
    });
    expect(decodeExchangeCode(config, craftCode({ petIndex: 0, paletteIndex: 4 }))).toEqual({
      ok: false,
      reason: 'invalid-coat',
    });
    expect(decodeExchangeCode(config, craftCode({ petIndex: 1, patternIndex: 2 }))).toEqual({
      ok: false,
      reason: 'invalid-coat',
    });
    expect(decodeExchangeCode(config, craftCode({ petIndex: 0, patternIndex: 7 }))).toEqual({
      ok: false,
      reason: 'invalid-coat',
    });
  });

  it('rejects empty and mis-padded name fields', () => {
    expect(decodeExchangeCode(config, craftCode({ name: '' }))).toEqual({
      ok: false,
      reason: 'invalid-code',
    });
    expect(decodeExchangeCode(config, craftCode({ nameDigits: [1, 0, 2] }))).toEqual({
      ok: false,
      reason: 'invalid-code',
    });
    expect(decodeExchangeCode(config, craftCode({ nameDigits: [0, 1, 2] }))).toEqual({
      ok: false,
      reason: 'invalid-code',
    });
  });
});

describe('Exchange links', () => {
  const puppyCode = encodeExchangeCode(config, {
    definitionId: 'puppy',
    coat: uncustomizedCoat('brown', 'spots'),
    name: 'rex',
  });

  it('builds an absolute game link from the current page URL, dropping its query and hash', () => {
    expect(exchangeLinkUrl('https://example.com/cute-pet-home/?debug#room', puppyCode)).toBe(
      `https://example.com/cute-pet-home/?exchange=${puppyCode}`,
    );
    expect(exchangeLinkUrl('http://127.0.0.1:5273/', puppyCode)).toBe(
      `http://127.0.0.1:5273/?exchange=${puppyCode}`,
    );
  });

  it('reads the Exchange Code from a page query string', () => {
    expect(exchangeCodeFromSearch(`?debug&exchange=${puppyCode}`)).toBe(puppyCode);
    expect(exchangeCodeFromSearch('?debug')).toBeNull();
  });

  it('decodes a game link like the raw canonical code', () => {
    const link = exchangeLinkUrl('https://example.com/cute-pet-home/', puppyCode);
    expect(decodeExchangeCode(config, link)).toEqual({
      ok: true,
      definitionId: 'puppy',
      coat: uncustomizedCoat('brown', 'spots'),
      name: 'rex',
    });
    expect(decodeExchangeCode(config, link.toLowerCase())).toMatchObject({ ok: true });
    expect(decodeExchangeCode(config, 'https://example.com/?other=1')).toEqual({
      ok: false,
      reason: 'invalid-code',
    });
  });

  it('receives a Pet from a game link without changing any other state', () => {
    const state = twoPetState();
    const link = exchangeLinkUrl('https://example.com/cute-pet-home/', puppyCode);
    expect(receivePet(state, config, link)).toMatchObject({ ok: true });
    expect(state.pets.map((entry) => entry.definitionId)).toEqual(['kitten', 'puppy']);
    expect(state.pets[1].id).not.toBe(state.pets[0].id);
    expect(state.pets[1]).toMatchObject({
      definitionId: 'puppy',
      name: 'rex',
      coat: uncustomizedCoat('brown', 'spots'),
      stage: 'grown',
    });
  });
});

describe('send eligibility', () => {
  it('allows a Grown Pet only while another Pet remains in the save', () => {
    const state = twoPetState();
    const kitten = pet(state);
    const egg = createEgg(state, config, 'puppy');
    state.pets.push(egg);
    expect(canSendPet(state, config, kitten.id)).toBe(true);
    expect(canSendPet(state, config, egg.id)).toBe(false);
    // A Pet Definition id is not an individual Pet target.
    expect(canSendPet(state, config, 'kitten')).toBe(false);
    expect(sendablePets(state, config).map((entry) => entry.id)).toEqual([kitten.id]);
  });

  it('never allows the last Pet to be sent', () => {
    const state = twoPetState();
    const kitten = pet(state);
    expect(canSendPet(state, config, kitten.id)).toBe(false);
    expect(canSendPet(state, config, 'kitten')).toBe(false);
    expect(sendablePets(state, config)).toEqual([]);
  });

  it('does not list eggs or Hatchlings', () => {
    const state = twoPetState();
    const kitten = pet(state);
    state.pets.push(createEgg(state, config, 'puppy'));
    state.pets.push({ ...createEgg(state, config, 'puppy'), id: 'hatchling-puppy', stage: 'hatchling' });
    expect(sendablePets(state, config).map((entry) => entry.id)).toEqual([kitten.id]);
  });

  it('does not list a Grown Pet whose name cannot be encoded', () => {
    const state = twoGrownPets();
    const [kitten, puppy] = state.pets;
    kitten.name = '';
    expect(sendablePets(state, config).map((entry) => entry.id)).toEqual([puppy.id]);
    expect(canSendPet(state, config, kitten.id)).toBe(false);
    expect(canSendPet(state, config, puppy.id)).toBe(true);
  });

  it('lists same-definition Grown Pets individually by Pet ID', () => {
    const base = createEngine(config, null);
    const save = toSave(base);
    const coat = uncustomizedCoat('cream', 'plain');
    const state = createEngine(config, {
      ...save,
      nextPetId: 5,
      pets: [
        { ...save.pets[0], id: 'pet-1', definitionId: 'kitten', name: 'mimi', stage: 'grown', coat },
        { ...save.pets[0], id: 'pet-2', definitionId: 'kitten', name: 'mimi', stage: 'grown', coat },
      ],
    });
    expect(sendablePets(state, config).map((entry) => entry.id)).toEqual(['pet-1', 'pet-2']);
    expect(canSendPet(state, config, 'pet-1')).toBe(true);
    expect(canSendPet(state, config, 'pet-2')).toBe(true);
  });

  it('leaves the save unchanged when the code is shown', () => {
    const state = twoGrownPets();
    const before = JSON.stringify(toSave(state));
    encodeExchangeCode(config, state.pets[0]);
    expect(JSON.stringify(toSave(state))).toBe(before);
  });
});

describe('receiving a Pet', () => {
  const puppyCode = (name = 'rex') =>
    encodeExchangeCode(config, {
      definitionId: 'puppy',
      coat: uncustomizedCoat('brown', 'spots'),
      name,
    });

  it('adds the decoded Grown Pet at the Hatch Center with fresh session state and no outfits', () => {
    const state = twoPetState();
    state.coins = 11;
    state.cookies = 4;
    state.ownedItems = ['sofa'];
    state.placedFurniture = ['rug', 'sofa'];

    const result = receivePet(state, config, puppyCode());

    expect(result.ok).toBe(true);
    expect(state.pets.map((entry) => entry.definitionId)).toEqual(['kitten', 'puppy']);
    const received = state.pets[1];
    expect(received.id).not.toBe(state.pets[0].id);
    expect(state.nextPetId).toBeGreaterThan(2);
    expect(received).toMatchObject({
      definitionId: 'puppy',
      name: 'rex',
      coat: uncustomizedCoat('brown', 'spots'),
      stage: 'grown',
      position: { x: 0, y: 60 },
      eggTapsDone: 0,
      eggTapTarget: 0,
      babyFeedTarget: 0,
      babyFeedsDone: 0,
      babyPromptDue: false,
      ownedOutfits: [],
      equippedOutfits: [],
      lastTapAtSeconds: -1,
      reactionUntil: 0,
      expression: 'neutral',
      interaction: null,
      desire: null,
      eating: false,
      hearts: false,
    });
    expect(state.coins).toBe(11);
    expect(state.cookies).toBe(4);
    expect(state.ownedItems).toEqual(['sofa']);
    expect(state.placedFurniture).toEqual(['rug', 'sofa']);
  });

  it('accepts a code typed in lowercase with spaces instead of hyphens', () => {
    const state = twoPetState();
    const typed = puppyCode().toLowerCase().replace(/-/g, ' ');
    expect(receivePet(state, config, typed)).toMatchObject({ ok: true });
    expect(state.pets.map((entry) => entry.definitionId)).toEqual(['kitten', 'puppy']);
    expect(new Set(state.pets.map((entry) => entry.id)).size).toBe(2);
  });

  it('can receive a Grown Pet while the receiver is raising an egg or Hatchling of another Pet', () => {
    for (const stage of ['egg', 'hatchling'] as const) {
      const state = withRandom(0, () => createEngine(config, null));
      state.pets[0].stage = stage;
      expect(state.pets).toHaveLength(1);
      expect(receivePet(state, config, puppyCode()).ok, stage).toBe(true);
      expect(state.pets.map((entry) => [entry.definitionId, entry.stage]), stage).toEqual([
        ['kitten', stage],
        ['puppy', 'grown'],
      ]);
      expect(new Set(state.pets.map((entry) => entry.id)).size).toBe(2);
    }
  });

  it('receives a duplicate of a Pet Definition already owned in any stage as a new independent Pet', () => {
    for (const stage of ['egg', 'hatchling', 'grown'] as const) {
      const state = withRandom(0, () => createEngine(config, null));
      pet(state).stage = stage;
      pet(state).name = stage === 'egg' ? '' : 'mimi';
      if (stage === 'grown') {
        pet(state).ownedOutfits = ['sunglasses'];
        pet(state).equippedOutfits = ['sunglasses'];
      }
      const existingId = pet(state).id;
      state.coins = 7;
      state.cookies = 4;
      const code = encodeExchangeCode(config, {
        definitionId: 'kitten',
        coat: uncustomizedCoat('cream', 'plain'),
        name: 'mimi',
      });
      const result = receivePet(state, config, code);
      expect(result.ok, stage).toBe(true);
      if (!result.ok) continue;
      expect(state.pets, stage).toHaveLength(2);
      expect(state.pets[0].id, stage).toBe(existingId);
      expect(state.pets[0].stage, stage).toBe(stage);
      expect(state.pets[1].id, stage).not.toBe(existingId);
      expect(state.pets[1], stage).toMatchObject({
        definitionId: 'kitten',
        name: 'mimi',
        coat: uncustomizedCoat('cream', 'plain'),
        stage: 'grown',
        position: { x: 0, y: 60 },
        ownedOutfits: [],
        equippedOutfits: [],
        babyFeedTarget: 0,
        babyFeedsDone: 0,
        eggTapsDone: 0,
        eggTapTarget: 0,
      });
      expect(state.coins, stage).toBe(7);
      expect(state.cookies, stage).toBe(4);
    }
  });

  it('creates another independent copy each time the same code or link is received', () => {
    const state = twoPetState();
    const code = puppyCode();
    const link = exchangeLinkUrl('https://example.com/cute-pet-home/', code);
    const first = receivePet(state, config, code);
    const second = receivePet(state, config, link);
    expect(first.ok).toBe(true);
    expect(second.ok).toBe(true);
    if (first.ok && second.ok) {
      expect(first.pet.id).not.toBe(second.pet.id);
      expect(second.pet).toMatchObject({
        definitionId: 'puppy',
        name: 'rex',
        coat: uncustomizedCoat('brown', 'spots'),
        stage: 'grown',
        ownedOutfits: [],
        equippedOutfits: [],
      });
    }
    expect(state.pets.map((entry) => entry.definitionId)).toEqual([
      'kitten',
      'puppy',
      'puppy',
    ]);
    expect(new Set(state.pets.map((entry) => entry.id)).size).toBe(3);
  });

  it('rejects an invalid code or unknown Pet Definition without changing state', () => {
    const state = twoPetState();
    const before = JSON.stringify(toSave(state));
    expect(receivePet(state, config, 'not-a-code')).toEqual({ ok: false, reason: 'invalid-code' });
    expect(receivePet(state, config, craftCode({ petIndex: 9 }))).toEqual({
      ok: false,
      reason: 'unknown-pet',
    });
    expect(receivePet(state, config, craftCode({ petIndex: 1, paletteIndex: 5 }))).toEqual({
      ok: false,
      reason: 'invalid-coat',
    });
    expect(
      receivePet(state, config, craftCode({ petIndex: 1, paletteIndex: 0, furOffset: 2 })),
    ).toEqual({
      ok: false,
      reason: 'invalid-coat',
    });
    expect(JSON.stringify(toSave(state))).toBe(before);
  });

  it('survives a save round-trip after receiving', () => {
    const state = twoPetState();
    const result = receivePet(state, config, puppyCode());
    const receivedId = result.ok ? result.pet.id : '';
    const restored = createEngine(config, toSave(state));
    const received = restored.pets[1];
    expect(received.id).toBe(receivedId);
    expect(received).toMatchObject({
      definitionId: 'puppy',
      name: 'rex',
      coat: uncustomizedCoat('brown', 'spots'),
      stage: 'grown',
      position: { x: 0, y: 60 },
      ownedOutfits: [],
      equippedOutfits: [],
    });
  });
});

describe('redeeming the Thank-you Code', () => {
  it('removes the sent Pet and adds the configured coins in one step', () => {
    const state = twoGrownPets();
    const [sent, remaining] = state.pets;
    state.coins = 4;
    sent.ownedOutfits = ['sunglasses'];
    sent.equippedOutfits = ['sunglasses'];
    const code = encodeExchangeCode(config, sent);

    const result = redeemThankYouCode(state, config, sent.id, code, code);

    expect(result).toEqual({ ok: true });
    expect(state.pets.map((entry) => entry.id)).toEqual([remaining.id]);
    expect(remaining.ownedOutfits).toEqual([]);
    expect(state.coins).toBe(4 + config.exchange.thankYouCoins);
  });

  it('uses the configured thank-you bonus', () => {
    const richConfig: Config = { ...config, exchange: { thankYouCoins: 10 } };
    const state = twoGrownPets();
    const sent = state.pets[0];
    state.coins = 1;
    const code = encodeExchangeCode(richConfig, sent);
    expect(redeemThankYouCode(state, richConfig, sent.id, code, code)).toEqual({ ok: true });
    expect(state.coins).toBe(11);
  });

  it('accepts the Thank-you Code typed in lowercase with spaces instead of hyphens', () => {
    const state = twoGrownPets();
    const [sent, remaining] = state.pets;
    const code = encodeExchangeCode(config, sent);
    const typed = ` ${code.toLowerCase().replace(/-/g, ' ')} `;
    expect(redeemThankYouCode(state, config, sent.id, code, typed)).toEqual({ ok: true });
    expect(state.pets.map((entry) => entry.id)).toEqual([remaining.id]);
  });

  it('accepts the Exchange Code held for the open send screen even if the Pet is renamed meanwhile', () => {
    const state = twoGrownPets();
    const [sent, remaining] = state.pets;
    const heldCode = encodeExchangeCode(config, sent);
    setPetName(sent, 'luna');
    expect(redeemThankYouCode(state, config, sent.id, heldCode, heldCode)).toEqual({ ok: true });
    expect(state.pets.map((entry) => entry.id)).toEqual([remaining.id]);
  });

  it('rejects a held code that is not a valid Exchange Code for the sent Pet', () => {
    const state = twoGrownPets();
    const [sent, other] = state.pets;
    const puppyCode = encodeExchangeCode(config, other);
    const before = JSON.stringify(toSave(state));
    expect(redeemThankYouCode(state, config, sent.id, puppyCode, puppyCode)).toEqual({
      ok: false,
      reason: 'mismatch',
    });
    expect(redeemThankYouCode(state, config, sent.id, 'not-a-code', 'not-a-code')).toEqual({
      ok: false,
      reason: 'mismatch',
    });
    expect(JSON.stringify(toSave(state))).toBe(before);
  });

  it('rejects a mismatched code without changing state', () => {
    const state = twoGrownPets();
    const [sent, other] = state.pets;
    state.coins = 4;
    const kittenCode = encodeExchangeCode(config, sent);
    const puppyCode = encodeExchangeCode(config, other);
    const before = JSON.stringify(toSave(state));
    expect(redeemThankYouCode(state, config, sent.id, kittenCode, puppyCode)).toEqual({
      ok: false,
      reason: 'mismatch',
    });
    expect(redeemThankYouCode(state, config, sent.id, kittenCode, 'nonsense')).toEqual({
      ok: false,
      reason: 'mismatch',
    });
    expect(redeemThankYouCode(state, config, sent.id, kittenCode, kittenCode.replace(/-/g, '').slice(1))).toEqual({
      ok: false,
      reason: 'mismatch',
    });
    expect(JSON.stringify(toSave(state))).toBe(before);
  });

  it('rejects a missing or stale Pet and a reused code without changing state', () => {
    const state = twoGrownPets();
    const sent = state.pets[0];
    state.coins = 4;
    const code = encodeExchangeCode(config, sent);
    expect(redeemThankYouCode(state, config, sent.id, code, code)).toEqual({ ok: true });
    const afterFirst = JSON.stringify(toSave(state));
    expect(redeemThankYouCode(state, config, sent.id, code, code)).toEqual({
      ok: false,
      reason: 'pet-missing',
    });
    expect(JSON.stringify(toSave(state))).toBe(afterFirst);
    expect(state.coins).toBe(4 + config.exchange.thankYouCoins);

    const other = twoGrownPets();
    const otherCode = encodeExchangeCode(config, other.pets[0]);
    expect(redeemThankYouCode(other, config, 'dragon', otherCode, otherCode)).toEqual({
      ok: false,
      reason: 'pet-missing',
    });
    expect(other.pets).toHaveLength(2);
  });

  it('rejects a definition id instead of an individual Pet ID', () => {
    const state = twoGrownPets();
    const sent = state.pets[0];
    const code = encodeExchangeCode(config, sent);
    const before = JSON.stringify(toSave(state));
    expect(redeemThankYouCode(state, config, 'kitten', code, code)).toEqual({
      ok: false,
      reason: 'pet-missing',
    });
    expect(JSON.stringify(toSave(state))).toBe(before);
  });

  it('removes only the chosen same-definition Pet ID and leaves its sibling', () => {
    const base = createEngine(config, null);
    const save = toSave(base);
    const coat = uncustomizedCoat('cream', 'plain');
    const state = createEngine(config, {
      ...save,
      coins: 4,
      nextPetId: 5,
      pets: [
        {
          ...save.pets[0],
          id: 'pet-1',
          definitionId: 'kitten',
          name: 'mimi',
          stage: 'grown',
          coat,
          ownedOutfits: ['sunglasses'],
          equippedOutfits: ['sunglasses'],
        },
        {
          ...save.pets[0],
          id: 'pet-2',
          definitionId: 'kitten',
          name: 'mimi',
          stage: 'grown',
          coat,
          ownedOutfits: ['shoes'],
          equippedOutfits: [],
        },
      ],
    });
    const code = encodeExchangeCode(config, state.pets[0]);
    expect(redeemThankYouCode(state, config, 'pet-1', code, code)).toEqual({ ok: true });
    expect(state.pets.map((entry) => entry.id)).toEqual(['pet-2']);
    expect(state.pets[0].ownedOutfits).toEqual(['shoes']);
    expect(state.coins).toBe(4 + config.exchange.thankYouCoins);
  });

  it('refuses to remove the last remaining Pet', () => {
    const state = twoGrownPets();
    const sent = state.pets[0];
    state.coins = 4;
    const code = encodeExchangeCode(config, sent);
    state.pets.splice(1, 1);

    expect(redeemThankYouCode(state, config, sent.id, code, code)).toEqual({
      ok: false,
      reason: 'last-pet',
    });
    expect(state.pets.map((entry) => entry.id)).toEqual([sent.id]);
    expect(state.coins).toBe(4);
  });

  it('rejects a non-Grown Pet being redeemed', () => {
    const state = twoPetState();
    const egg = createEgg(state, config, 'puppy');
    egg.name = 'rex';
    state.pets.push(egg);
    const puppyCode = encodeExchangeCode(config, egg);
    expect(redeemThankYouCode(state, config, egg.id, puppyCode, puppyCode)).toEqual({
      ok: false,
      reason: 'pet-missing',
    });
    expect(state.pets).toHaveLength(2);
  });

  it('never reuses a Pet ID after redeeming removes a Pet', () => {
    const state = twoGrownPets();
    const removedId = state.pets[1].id;
    const code = encodeExchangeCode(config, state.pets[1]);
    expect(redeemThankYouCode(state, config, removedId, code, code)).toEqual({ ok: true });
    const counterAfterRedeem = state.nextPetId;
    const result = receivePet(
      state,
      config,
      encodeExchangeCode(config, {
        definitionId: 'puppy',
        coat: uncustomizedCoat('tan', 'plain'),
        name: 'rex',
      }),
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.pet.id).not.toBe(removedId);
      expect(result.pet.definitionId).toBe('puppy');
    }
    expect(state.nextPetId).toBeGreaterThan(counterAfterRedeem);
  });

  it('survives a save round-trip after redeeming', () => {
    const state = twoGrownPets();
    const sent = state.pets[0];
    const remainingId = state.pets[1].id;
    const code = encodeExchangeCode(config, sent);
    redeemThankYouCode(state, config, sent.id, code, code);
    const restored = createEngine(config, toSave(state));
    expect(restored.pets.map((entry) => entry.id)).toEqual([remainingId]);
    expect(restored.pets[0].definitionId).toBe('puppy');
    expect(restored.coins).toBe(config.startingCoins + config.exchange.thankYouCoins);
  });
});
