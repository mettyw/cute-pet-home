import { freshPetSession, START_POSITION } from './engine';
import { allocatePetId, grownPets, PET_NAME_MAX_LENGTH } from './pet';
import type { Coat, Config, EngineState, PetState } from './types';

export const EXCHANGE_CODE_VERSION = 1;
export const EXCHANGE_LINK_PARAM = 'exchange';

const BASE36 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

// The canonical code carries 25 base-36 characters: 22 data characters and a
// 3-character checksum, displayed as five groups of five separated by hyphens.
const DATA_LENGTH = 22;
const CHECKSUM_LENGTH = 3;
const CODE_LENGTH = DATA_LENGTH + CHECKSUM_LENGTH;
const GROUP_SIZE = 5;

// Version 1 payload fields, packed most significant first: version, Pet
// Definition index, five base-8 colour digits (palette, pattern, then the Fur,
// Belly, and Markings palette offsets from the base palette), sixteen base-27
// name slots, then the checksum.
const PET_INDEX_RADIX = 1296n;
const PALETTE_SLOTS = 8;
const PATTERN_SLOTS = 8;
const SECTION_SLOTS = 8;
const MARKINGS_OFFSET_WEIGHT = 1;
const BELLY_OFFSET_WEIGHT = SECTION_SLOTS;
const FUR_OFFSET_WEIGHT = SECTION_SLOTS ** 2;
const SECTION_OFFSET_RADIX = SECTION_SLOTS ** 3;
const PATTERN_WEIGHT = SECTION_OFFSET_RADIX;
const PALETTE_WEIGHT = PATTERN_WEIGHT * PALETTE_SLOTS;
const COLOUR_RADIX = BigInt(PALETTE_WEIGHT * PALETTE_SLOTS);
const NAME_SLOTS = 16;
const NAME_SLOT_RADIX = 27n;
const NAME_RADIX = NAME_SLOT_RADIX ** BigInt(NAME_SLOTS);
const CHECKSUM_RADIX = 36n ** BigInt(CHECKSUM_LENGTH);
// 37 is coprime to 36, so changing any single data character changes the
// checksum modulo 36^3.
const CHECKSUM_MULTIPLIER = 37n;

export type ExchangeablePet = Pick<PetState, 'definitionId' | 'coat' | 'name'>;

export type ExchangeCodeRejection =
  | 'invalid-code'
  | 'unsupported-version'
  | 'unknown-pet'
  | 'invalid-coat';

export type DecodeExchangeCodeResult =
  | { ok: true; definitionId: string; coat: Coat; name: string }
  | { ok: false; reason: ExchangeCodeRejection };

function digitValue(character: string): number {
  return BASE36.indexOf(character);
}

function toBase36(value: bigint, length: number): string {
  const text = value.toString(36).toUpperCase();
  if (text.length > length) throw new Error('Exchange Code payload does not fit');
  return text.padStart(length, '0');
}

// Polynomial rolling hash of the 22 data characters modulo 36^3.
function checksum(data: string): string {
  let hash = 0n;
  for (const character of data) {
    hash =
      (hash * CHECKSUM_MULTIPLIER + BigInt(digitValue(character))) % CHECKSUM_RADIX;
  }
  return hash.toString(36).toUpperCase().padStart(CHECKSUM_LENGTH, '0');
}

function groupCode(code: string): string {
  const groups: string[] = [];
  for (let index = 0; index < code.length; index += GROUP_SIZE) {
    groups.push(code.slice(index, index + GROUP_SIZE));
  }
  return groups.join('-');
}

/**
 * Builds an absolute game link that receives `code` when opened, based on the
 * page URL the game is currently served from.
 */
export function exchangeLinkUrl(pageUrl: string, code: string): string {
  const link = new URL(pageUrl);
  link.search = '';
  link.hash = '';
  link.searchParams.set(EXCHANGE_LINK_PARAM, code);
  return link.toString();
}

/** Reads the Exchange Code carried by a game link's query string, if any. */
export function exchangeCodeFromSearch(search: string): string | null {
  return new URLSearchParams(search).get(EXCHANGE_LINK_PARAM);
}

// A game link carries the canonical code in its `exchange` query parameter;
// accepting both raw codes and links keeps scans, deep links, and typed input
// on one decode path.
function extractCode(input: string): string {
  const trimmed = input.trim();
  if (trimmed.includes('?')) {
    try {
      const fromLink = new URL(trimmed, 'https://game.invalid/').searchParams.get(
        EXCHANGE_LINK_PARAM,
      );
      if (fromLink !== null) return fromLink;
    } catch {
      // Not a URL: treat the input as a raw code.
    }
  }
  return trimmed;
}

function normalizeCodeInput(input: string): string {
  return extractCode(input).replace(/[\s-]+/g, '').toUpperCase();
}

function nameValueOf(name: string): bigint {
  if (
    name.length < 1 ||
    name.length > PET_NAME_MAX_LENGTH ||
    !/^[a-z]+$/.test(name)
  ) {
    throw new Error(`Pet Name cannot be encoded in an Exchange Code: ${JSON.stringify(name)}`);
  }
  let value = 0n;
  for (let slot = 0; slot < NAME_SLOTS; slot++) {
    const digit = slot < name.length ? BigInt(name.charCodeAt(slot) - 96) : 0n;
    value = value * NAME_SLOT_RADIX + digit;
  }
  return value;
}

function nameFromValue(value: bigint): string | null {
  const digits: number[] = [];
  let rest = value;
  for (let slot = 0; slot < NAME_SLOTS; slot++) {
    digits.push(Number(rest % NAME_SLOT_RADIX));
    rest /= NAME_SLOT_RADIX;
  }
  digits.reverse();
  let name = '';
  let paddingStarted = false;
  for (const digit of digits) {
    if (digit === 0) {
      paddingStarted = true;
      continue;
    }
    if (paddingStarted) return null;
    name += String.fromCharCode(96 + digit);
  }
  return name.length > 0 ? name : null;
}

/**
 * Encodes one Pet as the canonical Exchange Code: 25 base-36 characters in
 * five groups of five separated by hyphens (`XXXXX-XXXXX-XXXXX-XXXXX-XXXXX`).
 */
export function encodeExchangeCode(config: Config, pet: ExchangeablePet): string {
  const petIndex = config.pets.list.findIndex(
    (definition) => definition.id === pet.definitionId,
  );
  if (petIndex < 0) throw new Error(`Unknown Pet Definition: ${pet.definitionId}`);
  const definition = config.pets.list[petIndex];
  const paletteIndex = definition.palettes.indexOf(pet.coat.palette);
  const patternIndex = definition.patterns.indexOf(pet.coat.pattern);
  if (
    paletteIndex < 0 ||
    paletteIndex >= PALETTE_SLOTS ||
    patternIndex < 0 ||
    patternIndex >= PATTERN_SLOTS
  ) {
    throw new Error(`Coat is not allowed for ${definition.id}`);
  }

  const sectionIndex = (paletteId: string): number => {
    const index =
      typeof paletteId === 'string' ? definition.palettes.indexOf(paletteId) : -1;
    if (index < 0 || index >= SECTION_SLOTS) {
      throw new Error(`Coat is not allowed for ${definition.id}`);
    }
    return index;
  };
  const offsetOf = (index: number): number =>
    (index - paletteIndex + SECTION_SLOTS) % SECTION_SLOTS;

  const colours =
    paletteIndex * PALETTE_WEIGHT +
    patternIndex * PATTERN_WEIGHT +
    offsetOf(sectionIndex(pet.coat.fur)) * FUR_OFFSET_WEIGHT +
    offsetOf(sectionIndex(pet.coat.belly)) * BELLY_OFFSET_WEIGHT +
    offsetOf(sectionIndex(pet.coat.markings)) * MARKINGS_OFFSET_WEIGHT;
  const value =
    ((BigInt(EXCHANGE_CODE_VERSION) * PET_INDEX_RADIX + BigInt(petIndex)) * COLOUR_RADIX +
      BigInt(colours)) *
      NAME_RADIX +
    nameValueOf(pet.name);
  const data = toBase36(value, DATA_LENGTH);
  return groupCode(data + checksum(data));
}

/**
 * Decodes an Exchange Code (QR scan or typed input: case, whitespace, and
 * hyphen separators are ignored) against the device's config. Rejections never
 * change state.
 */
export function decodeExchangeCode(config: Config, input: string): DecodeExchangeCodeResult {
  const code = normalizeCodeInput(input);
  if (code.length !== CODE_LENGTH || !/^[0-9A-Z]+$/.test(code)) {
    return { ok: false, reason: 'invalid-code' };
  }
  const data = code.slice(0, DATA_LENGTH);
  if (checksum(data) !== code.slice(DATA_LENGTH)) {
    return { ok: false, reason: 'invalid-code' };
  }

  let value = 0n;
  for (const character of data) {
    value = value * 36n + BigInt(digitValue(character));
  }

  const nameValue = value % NAME_RADIX;
  value /= NAME_RADIX;
  const colours = Number(value % COLOUR_RADIX);
  value /= COLOUR_RADIX;
  const petIndex = Number(value % PET_INDEX_RADIX);
  value /= PET_INDEX_RADIX;
  const version = value;

  if (version !== BigInt(EXCHANGE_CODE_VERSION)) {
    return { ok: false, reason: 'unsupported-version' };
  }
  const name = nameFromValue(nameValue);
  if (name === null) return { ok: false, reason: 'invalid-code' };

  const paletteIndex = Math.floor(colours / PALETTE_WEIGHT);
  const patternIndex = Math.floor(colours / PATTERN_WEIGHT) % PATTERN_SLOTS;
  const furOffset = Math.floor(colours / FUR_OFFSET_WEIGHT) % SECTION_SLOTS;
  const bellyOffset = Math.floor(colours / BELLY_OFFSET_WEIGHT) % SECTION_SLOTS;
  const markingsOffset = colours % SECTION_SLOTS;

  const definition = config.pets.list[petIndex];
  if (!definition) return { ok: false, reason: 'unknown-pet' };
  const paletteCount = definition.palettes.length;
  const furIndex = (paletteIndex + furOffset) % SECTION_SLOTS;
  const bellyIndex = (paletteIndex + bellyOffset) % SECTION_SLOTS;
  const markingsIndex = (paletteIndex + markingsOffset) % SECTION_SLOTS;
  if (
    paletteIndex >= paletteCount ||
    patternIndex >= definition.patterns.length ||
    furIndex >= paletteCount ||
    bellyIndex >= paletteCount ||
    markingsIndex >= paletteCount
  ) {
    return { ok: false, reason: 'invalid-coat' };
  }
  return {
    ok: true,
    definitionId: definition.id,
    coat: {
      palette: definition.palettes[paletteIndex],
      pattern: definition.patterns[patternIndex],
      fur: definition.palettes[furIndex],
      belly: definition.palettes[bellyIndex],
      markings: definition.palettes[markingsIndex],
    },
    name,
  };
}

function isEncodable(config: Config, pet: PetState): boolean {
  try {
    encodeExchangeCode(config, pet);
    return true;
  } catch {
    return false;
  }
}

/** Every Pet that can be sent now: encodable Grown Pets with another Pet left behind. */
export function sendablePets(state: EngineState, config: Config): PetState[] {
  if (state.pets.length <= 1) return [];
  return grownPets(state).filter((pet) => isEncodable(config, pet));
}

export function canSendPet(state: EngineState, config: Config, petId: string): boolean {
  return sendablePets(state, config).some((pet) => pet.id === petId);
}

export type ReceivePetResult =
  | { ok: true; pet: PetState }
  | { ok: false; reason: ExchangeCodeRejection | 'already-owned' };

/**
 * Receives the Pet carried by an Exchange Code as a Grown Pet at the Hatch
 * Center start spot, with no outfits and fresh session state. Rejects an
 * unknown Pet Definition or a Pet Definition the save already owns in any
 * stage; nothing else in the save changes.
 */
export function receivePet(
  state: EngineState,
  config: Config,
  input: string,
): ReceivePetResult {
  const decoded = decodeExchangeCode(config, input);
  if (!decoded.ok) return decoded;
  if (state.pets.some((entry) => entry.definitionId === decoded.definitionId)) {
    return { ok: false, reason: 'already-owned' };
  }

  const pet: PetState = {
    id: allocatePetId(state),
    definitionId: decoded.definitionId,
    name: decoded.name,
    coat: { ...decoded.coat },
    stage: 'grown',
    position: { ...START_POSITION },
    eggTapsDone: 0,
    eggTapTarget: 0,
    babyFeedTarget: 0,
    babyFeedsDone: 0,
    babyPromptDue: false,
    ownedOutfits: [],
    equippedOutfits: [],
    ...freshPetSession(config),
  };
  state.pets.push(pet);
  return { ok: true, pet };
}

export type RedeemThankYouRejection = 'mismatch' | 'pet-missing' | 'last-pet';

export type RedeemThankYouResult =
  | { ok: true }
  | { ok: false; reason: RedeemThankYouRejection };

/**
 * Redeems the Thank-you Code for the Pet whose send screen is open: the code
 * held for that screen must be a valid Exchange Code for that Pet, and the
 * supplied code must equal it. While that Grown Pet still exists and another
 * Pet remains, the Pet is removed and the configured thank-you Coins are added
 * atomically. The held code is compared instead of re-encoding the Pet so a
 * rename during the open send screen cannot invalidate the shown code.
 */
export function redeemThankYouCode(
  state: EngineState,
  config: Config,
  petId: string,
  exchangeCode: string,
  input: string,
): RedeemThankYouResult {
  const index = state.pets.findIndex((entry) => entry.id === petId);
  const sent = index >= 0 ? state.pets[index] : undefined;
  if (!sent || sent.stage !== 'grown') return { ok: false, reason: 'pet-missing' };
  if (state.pets.length <= 1) return { ok: false, reason: 'last-pet' };

  const held = decodeExchangeCode(config, exchangeCode);
  if (!held.ok || held.definitionId !== sent.definitionId) return { ok: false, reason: 'mismatch' };
  if (normalizeCodeInput(input) !== normalizeCodeInput(exchangeCode)) {
    return { ok: false, reason: 'mismatch' };
  }

  state.pets.splice(index, 1);
  state.coins += config.exchange.thankYouCoins;
  return { ok: true };
}
