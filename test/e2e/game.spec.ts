import { readFileSync } from 'node:fs';
import { expect, test, type BrowserContext, type Dialog, type Page } from '@playwright/test';
import {
  CALL_EDGE_MARGIN_CQW,
  isInHiddenZone,
  petWanderTarget,
} from '../../src/engine/pet';
import {
  calculateRoomLayout,
  DECORATION_PLACEMENTS,
  DEFAULT_PET_SIZE_CQW,
} from '../../src/engine/room-layout';
import { STORAGE_KEY } from '../../src/engine/storage';
import type { Config, PetDefinition, SavedPet } from '../../src/engine/types';
import { PALETTE_CSS_VARS, PALETTE_ROLES } from '../../src/ui/pet-coat';

const SAVE_KEY = STORAGE_KEY;
const CLEAR_FLAG = 'kitten-game-e2e-cleared';
const SEED_FLAG = 'kitten-game-e2e-seeded';

const gameConfig = JSON.parse(
  readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
) as Config;
const RUG_PLACEMENT = DECORATION_PLACEMENTS.rug;

/** Center-relative cqw placement of a catalog object in the shipped config. */
function catalogPlacement(id: string): { x: number; y: number } {
  const item = gameConfig.catalog.find((entry) => entry.id === id);
  if (!item) throw new Error(`Unknown catalog item: ${id}`);
  return item.position;
}

/** Reads a species palette definition asset for patch-color assertions. */
function paletteAsset(petId: string): Record<string, Record<string, string>> {
  return JSON.parse(
    readFileSync(new URL(`../../public/assets/${petId}-palettes.json`, import.meta.url), 'utf-8'),
  ) as Record<string, Record<string, string>>;
}

interface RoomTestHelpers {
  hatchCenterX(): number;
  cqwPoint(xCqw: number, yPercent: number): { x: number; y: number };
  petRoomPosition(petId: string, byPetId?: boolean): { xCqw: number; yPercent: number };
  petRoomPositionByPetId(petId: string): { xCqw: number; yPercent: number };
}

/**
 * Page-side measurement helpers shared by the layout tests. The hatch center
 * is measured from the rendered anchor (or the Room's hatch-center property
 * when no egg/hatchling is present) so helpers work under any pan offset.
 */
function installRoomTestHelpers(): void {
  const viewport = () => document.querySelector<HTMLElement>('#room')!;
  const layer = () => document.querySelector<HTMLElement>('[data-testid="room-canvas"]')!;
  const hatchCenterX = (): number => {
    const anchor = document.querySelector<HTMLElement>(
      '[data-testid="egg"], [data-testid="hatchling"]',
    );
    if (anchor) {
      const rect = anchor.getBoundingClientRect();
      return rect.left + rect.width / 2;
    }
    // No growth-stage anchor is rendered (grown-only saves): fall back to the
    // Room layer's hatch-center anchor property.
    const layerRect = layer().getBoundingClientRect();
    const hatchPercent = Number.parseFloat(
      getComputedStyle(layer()).getPropertyValue('--hatch-x'),
    );
    return layerRect.left + (layerRect.width * hatchPercent) / 100;
  };
  const positionOf = (pet: HTMLElement): { xCqw: number; yPercent: number } => {
    const viewportRect = viewport().getBoundingClientRect();
    const layerRect = layer().getBoundingClientRect();
    // Read the computed layout offset rather than the decoration transforms
    // (walk bob, reaction hop, interaction bounce) so measurements stay
    // accurate while CSS animations are running.
    const computed = getComputedStyle(pet);
    const left = Number.parseFloat(computed.left);
    const top = Number.parseFloat(computed.top);
    return {
      xCqw: ((layerRect.left + left - hatchCenterX()) / viewportRect.width) * 100,
      yPercent: (top / layerRect.height) * 100,
    };
  };
  const petRoomPosition = (
    petId: string,
    byPetId = false,
  ): { xCqw: number; yPercent: number } => {
    const attribute = byPetId ? 'data-pet-id' : 'data-pet';
    const pet = document.querySelector<HTMLElement>(
      `[data-testid="pet"][${attribute}="${petId}"]`,
    );
    if (!pet) throw new Error(`Missing pet${byPetId ? ' by Pet ID' : ''}: ${petId}`);
    return positionOf(pet);
  };
  const helpers: RoomTestHelpers = {
    hatchCenterX,
    cqwPoint(xCqw, yPercent) {
      const viewportRect = viewport().getBoundingClientRect();
      const layerRect = layer().getBoundingClientRect();
      return {
        x: hatchCenterX() + (xCqw / 100) * viewportRect.width,
        y: layerRect.top + (layerRect.height * yPercent) / 100,
      };
    },
    petRoomPosition,
    petRoomPositionByPetId(petId) {
      return petRoomPosition(petId, true);
    },
  };
  (window as unknown as { __roomTest?: RoomTestHelpers }).__roomTest = helpers;
}

async function movePetDragFor(
  page: Page,
  petId: string,
  xCqw: number,
  yPercent: number,
  pointerId: number,
  byPetId: boolean,
): Promise<{ xCqw: number; yPercent: number }> {
  return page.evaluate(
    ({ petId, xCqw, yPercent, pointerId, byPetId }) => {
      const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
      const point = helpers.cqwPoint(xCqw, yPercent);
      window.dispatchEvent(
        new PointerEvent('pointermove', {
          pointerId,
          pointerType: 'touch',
          clientX: point.x,
          clientY: point.y,
          bubbles: true,
        }),
      );
      return helpers.petRoomPosition(petId, byPetId);
    },
    { petId, xCqw, yPercent, pointerId, byPetId },
  );
}

async function movePetDragToCqw(
  page: Page,
  petId: string,
  xCqw: number,
  yPercent: number,
  pointerId = 61,
): Promise<{ xCqw: number; yPercent: number }> {
  return movePetDragFor(page, petId, xCqw, yPercent, pointerId, false);
}

async function movePetDragByPetIdToCqw(
  page: Page,
  petId: string,
  xCqw: number,
  yPercent: number,
  pointerId = 71,
): Promise<{ xCqw: number; yPercent: number }> {
  return movePetDragFor(page, petId, xCqw, yPercent, pointerId, true);
}

async function endPetDragAtCqw(
  page: Page,
  xCqw: number,
  yPercent: number,
  pointerId = 61,
): Promise<void> {
  await page.evaluate(
    ({ xCqw, yPercent, pointerId }) => {
      const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
      const point = helpers.cqwPoint(xCqw, yPercent);
      window.dispatchEvent(
        new PointerEvent('pointerup', {
          pointerId,
          pointerType: 'touch',
          clientX: point.x,
          clientY: point.y,
          bubbles: true,
        }),
      );
    },
    { xCqw, yPercent, pointerId },
  );
}

/** Pans the Room so a center-relative cqw position is as close to centered as the bounds allow. */
async function panRoomToCqw(page: Page, xCqw: number): Promise<void> {
  await waitForRoomImages(page);
  const drag = await page.evaluate((xCqw) => {
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    const viewport = document.querySelector<HTMLElement>('#room')!;
    const rect = viewport.getBoundingClientRect();
    const point = helpers.cqwPoint(xCqw, 0);
    const centerX = rect.left + rect.width / 2;
    return {
      startX: centerX,
      startY: rect.top + rect.height * 0.25,
      delta: point.x - centerX,
    };
  }, xCqw);
  if (Math.abs(drag.delta) < 0.5) return;
  await page.evaluate(({ startX, startY, delta }) => {
    const viewport = document.querySelector<HTMLElement>('#room')!;
    viewport.dispatchEvent(
      new PointerEvent('pointerdown', {
        pointerId: 42,
        pointerType: 'mouse',
        clientX: startX,
        clientY: startY,
        bubbles: true,
      }),
    );
    window.dispatchEvent(
      new PointerEvent('pointermove', {
        pointerId: 42,
        pointerType: 'mouse',
        clientX: startX + delta,
        clientY: startY,
        bubbles: true,
      }),
    );
    window.dispatchEvent(
      new PointerEvent('pointerup', {
        pointerId: 42,
        pointerType: 'mouse',
        clientX: startX + delta,
        clientY: startY,
        bubbles: true,
      }),
    );
  }, drag);
}

// The game writes its save on startup and again on page unload, so storage
// changes made from inside the live page are overwritten immediately. One-shot
// init scripts run after the previous page's unload save but before the game
// boots, which is the only reliable window to clear or seed the save.
interface StartFreshOptions {
  /** Force the starting-pet draw to this Math.random() value. */
  starterRandom?: number;
}

interface StartScriptOptions {
  key: string;
  flag?: string;
  starterRandom?: number;
}

/**
 * Fresh-save tests assume the first configured Pet (the kitten) unless they
 * pass `starterRandom`. Only the starting-pet draw is pinned; later randomness
 * keeps any test override.
 */
function initStartScript({ key, flag, starterRandom }: StartScriptOptions): void {
  if (flag && !localStorage.getItem(flag)) {
    localStorage.setItem(flag, '1');
    localStorage.removeItem(key);
  }
  const random = Math.random.bind(Math);
  let firstDraw = true;
  Math.random = () => {
    if (firstDraw && localStorage.getItem(key) === null) {
      firstDraw = false;
      return starterRandom ?? 0;
    }
    return random();
  };
}

async function startFresh(page: Page, options: StartFreshOptions = {}): Promise<void> {
  await page.addInitScript(initStartScript, {
    key: SAVE_KEY,
    flag: CLEAR_FLAG,
    starterRandom: options.starterRandom,
  });
  await page.addInitScript(installRoomTestHelpers);
  await page.goto('/');
}

async function startWithSave(
  page: Page,
  mutate: (save: Record<string, unknown>) => void,
): Promise<void> {
  await page.addInitScript(initStartScript, { key: SAVE_KEY });
  await page.addInitScript(installRoomTestHelpers);
  // Boot once so the game itself writes a save with the exact real shape,
  // then use that save as the template to mutate.
  await page.goto('/');
  await page.waitForFunction((key) => localStorage.getItem(key) !== null, SAVE_KEY);
  const template = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    SAVE_KEY,
  );
  mutate(template);
  await page.addInitScript(
    ({ key, flag, value }) => {
      if (!localStorage.getItem(flag)) {
        localStorage.setItem(flag, '1');
        localStorage.setItem(key, value);
      }
    },
    { key: SAVE_KEY, flag: SEED_FLAG, value: JSON.stringify(template) },
  );
  await page.reload();
}

async function openClosetFor(
  page: Page,
  petId: string,
  byPetId: boolean,
  pointerId: number,
): Promise<void> {
  await expect(page.getByTestId('placed-wardrobe')).toBeVisible();
  const selector = petSelector(petId, byPetId);
  await expect(page.locator(selector).first()).toBeVisible();
  await page.evaluate(
    ({ selector, pointerId }) => {
      const pet = document.querySelector<HTMLElement>(selector)!;
      const wardrobe = document.querySelector<HTMLElement>('[data-testid="placed-wardrobe"]')!;
      const petBounds = pet.getBoundingClientRect();
      const wardrobeBounds = wardrobe.getBoundingClientRect();
      const start = {
        pointerId,
        pointerType: 'touch',
        clientX: petBounds.x + petBounds.width / 2,
        clientY: petBounds.y + petBounds.height / 2,
        bubbles: true,
      };
      const end = {
        pointerId,
        pointerType: 'touch',
        clientX: wardrobeBounds.x + wardrobeBounds.width / 2,
        clientY: wardrobeBounds.y + wardrobeBounds.height / 2,
        bubbles: true,
      };
      pet.dispatchEvent(new PointerEvent('pointerdown', start));
      window.dispatchEvent(new PointerEvent('pointermove', end));
      window.dispatchEvent(new PointerEvent('pointerup', end));
    },
    { selector, pointerId },
  );
  await expect(page.getByTestId('closet-stage')).toBeVisible();
}

/** Drags a grown Pet onto the always-present Wardrobe to open its Closet. */
async function openCloset(page: Page, petId = 'kitten'): Promise<void> {
  await openClosetFor(page, petId, false, 11);
}

/** Drags a specific duplicate Pet (by unique Pet ID) onto the Wardrobe to open its Closet. */
async function openClosetByPetId(page: Page, petId: string): Promise<void> {
  await openClosetFor(page, petId, true, 21);
}

async function openMakeupMirrorFor(
  page: Page,
  petId: string,
  byPetId: boolean,
  pointerId: number,
): Promise<void> {
  await expect(page.getByTestId('placed-makeup-mirror')).toBeVisible();
  const selector = petSelector(petId, byPetId);
  await expect(page.locator(selector).first()).toBeVisible();
  const mirror = catalogPlacement('makeup-mirror');
  await panRoomToCqw(page, mirror.x);
  await waitForRoomImages(page);
  // Once the Room is panned to the mirror the Pet can be off-screen or behind
  // a placed object, so grab it by element dispatch; movement and drop go
  // through the shared drag helpers.
  await page.evaluate(
    ({ selector, pointerId }) => {
      const pet = document.querySelector<HTMLElement>(selector)!;
      const bounds = pet.getBoundingClientRect();
      pet.dispatchEvent(
        new PointerEvent('pointerdown', {
          pointerId,
          pointerType: 'touch',
          clientX: bounds.x + bounds.width / 2,
          clientY: bounds.y + bounds.height / 2,
          bubbles: true,
        }),
      );
    },
    { selector, pointerId },
  );
  await movePetDragFor(page, petId, mirror.x, mirror.y, pointerId, byPetId);
  await endPetDragAtCqw(page, mirror.x, mirror.y, pointerId);
  await expect(page.getByTestId('mirror-stage')).toBeVisible();
}

/** Drags a grown Pet onto the placed Makeup Mirror to open its dialog. */
async function openMakeupMirror(page: Page, petId = 'kitten'): Promise<void> {
  await openMakeupMirrorFor(page, petId, false, 11);
}

/** Drags one specific duplicate Pet (by unique Pet ID) onto the Makeup Mirror. */
async function openMakeupMirrorByPetId(page: Page, petId: string): Promise<void> {
  await openMakeupMirrorFor(page, petId, true, 72);
}

/** Taps one specific duplicate Pet (by unique Pet ID) with a short pointer press. */
async function tapPetByPetId(page: Page, petId: string, pointerId = 91): Promise<void> {
  await page.evaluate(
    ({ petId, pointerId }) => {
      const pet = document.querySelector<HTMLElement>(
        `[data-testid="pet"][data-pet-id="${petId}"]`,
      )!;
      const bounds = pet.getBoundingClientRect();
      const point = {
        pointerId,
        pointerType: 'touch',
        clientX: bounds.x + bounds.width / 2,
        clientY: bounds.y + bounds.height / 2,
        bubbles: true,
      };
      pet.dispatchEvent(new PointerEvent('pointerdown', point));
      window.dispatchEvent(new PointerEvent('pointerup', point));
    },
    { petId, pointerId },
  );
}

/** Sends a real touch tap through CDP so the browser synthesizes the trailing click. */
async function touchTap(page: Page, context: BrowserContext, testId: string): Promise<void> {
  const box = (await page.getByTestId(testId).boundingBox())!;
  const client = await context.newCDPSession(page);
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 };
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
  await page.waitForTimeout(40);
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await client.detach();
}

/** The starting Pet of a seeded save. */
function startingPet(save: Record<string, unknown>): SavedPet {
  return (save.pets as SavedPet[])[0];
}

/** Drags a grown Pet to a center-relative cqw horizontal position and Room-height percent. */
async function dragPetToCqw(
  page: Page,
  petId: string,
  xCqw: number,
  yPercent: number,
): Promise<void> {
  await page.evaluate(
    ({ id }) => {
      const pet = document.querySelector<HTMLElement>(`[data-testid="pet"][data-pet="${id}"]`)!;
      const petBounds = pet.getBoundingClientRect();
      const start = {
        pointerId: 13,
        pointerType: 'touch',
        clientX: petBounds.x + petBounds.width / 2,
        clientY: petBounds.y + petBounds.height / 2,
        bubbles: true,
      };
      pet.dispatchEvent(new PointerEvent('pointerdown', start));
    },
    { id: petId },
  );
  await movePetDragToCqw(page, petId, xCqw, yPercent, 13);
  await endPetDragAtCqw(page, xCqw, yPercent, 13);
  await waitForRoomImages(page);
  await page.waitForFunction(
    ({ petId, xCqw, yPercent }) => {
      const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
      const position = helpers.petRoomPosition(petId);
      return (
        Math.abs(position.xCqw - xCqw) < 0.01 &&
        Math.abs(position.yPercent - yPercent) < 0.01
      );
    },
    { petId, xCqw, yPercent },
  );
}

const EXCHANGE_BASE36 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** Builds an Exchange Code with an arbitrary version/Pet index and a valid checksum. */
function craftExchangeCode(fields: { version?: number; petIndex?: number }): string {
  const version = BigInt(fields.version ?? 1);
  const petIndex = BigInt(fields.petIndex ?? 0);
  let nameValue = 0n;
  for (const ch of 'mimi') nameValue = nameValue * 27n + BigInt(ch.charCodeAt(0) - 96);
  for (let slot = 4; slot < 16; slot++) nameValue *= 27n;
  const data = (((version * 1296n + petIndex) * 32768n) * 27n ** 16n + nameValue)
    .toString(36)
    .toUpperCase()
    .padStart(22, '0');
  let hash = 0n;
  for (const ch of data) {
    hash = (hash * 37n + BigInt(EXCHANGE_BASE36.indexOf(ch))) % 46656n;
  }
  const check = hash.toString(36).toUpperCase().padStart(3, '0');
  return (data + check).replace(/(.{5})(?=.)/g, '$1-');
}

/** Submits a code through the hidden code-entry form, preserving the code path. */
async function enterCode(
  page: Page,
  inputTestId: string,
  confirmTestId: string,
  code: string,
): Promise<void> {
  await page.evaluate(
    ({ inputTestId, confirmTestId, code }) => {
      const input = document.querySelector<HTMLInputElement>(`[data-testid="${inputTestId}"]`);
      const confirm = document.querySelector<HTMLButtonElement>(
        `[data-testid="${confirmTestId}"]`,
      );
      if (!input || !confirm) throw new Error(`Missing code controls: ${inputTestId}`);
      input.value = code;
      input.dispatchEvent(new Event('input', { bubbles: true }));
      confirm.click();
    },
    { inputTestId, confirmTestId, code },
  );
}

/** The persisted save JSON from localStorage. */
async function savedGame(page: Page): Promise<{
  version: number;
  coins: number;
  pets: SavedPet[];
}> {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
}

/** Opens the Settings overlay where the Pet Exchange send and receive actions live. */
async function openExchangeSettings(page: Page): Promise<void> {
  await page.getByTestId('open-settings').click();
  await expect(page.getByTestId('settings-overlay')).toBeVisible();
  await expect(page.getByTestId('exchange-send-action')).toBeVisible();
  await expect(page.getByTestId('exchange-receive-action')).toBeVisible();
}

/** A Pet's saved name, read back from localStorage. */
async function savedPetName(page: Page, petId = 'kitten'): Promise<string> {
  return page.evaluate(
    ({ key, id }) => {
      const raw = localStorage.getItem(key);
      const save = raw ? JSON.parse(raw) : null;
      const pet = save?.pets?.find((entry: { definitionId: string }) => entry.definitionId === id);
      return pet?.name ?? '';
    },
    { key: SAVE_KEY, id: petId },
  );
}

/** Captures the next native prompt dialog's message/default and answers it. */
function captureNextPrompt(
  page: Page,
  respond: (dialog: Dialog) => void,
): { message: string; defaultValue: string } {
  const captured = { message: '', defaultValue: '' };
  page.once('dialog', (dialog) => {
    captured.message = dialog.message();
    captured.defaultValue = dialog.defaultValue();
    respond(dialog);
  });
  return captured;
}

/** Feeds the Hatchling its bottle to completion; the prompt stays due between feeds. */
async function feedHatchling(page: Page, times = 2): Promise<void> {
  await expect(page.getByTestId('bottle-prompt')).toBeVisible();
  for (let feed = 0; feed < times; feed++) {
    await page.getByTestId('bottle').click();
    const remaining = times - feed - 1;
    if (remaining > 0) {
      await expect(page.getByTestId('bottle-prompt')).toBeVisible();
      await expect(page.getByTestId('hatchling')).toBeVisible();
    }
  }
  await expect(page.getByTestId('bottle-prompt')).toBeHidden();
  await expect(page.getByTestId('hatchling')).toBeHidden();
}

/** Switches the game language through the settings dialog overlay. */
async function switchLanguage(page: Page, language: 'de' | 'en'): Promise<void> {
  await page.getByTestId('open-settings').click();
  await page.getByTestId(`language-${language}`).click();
  await page.getByTestId('leave-settings').click();
}

/**
 * Switches language from inside page.evaluate callers. Opening settings leaves
 * the Room rendered underneath, so the language click triggers a full Room
 * re-render while drags or interactions are still active.
 */
async function switchLanguageInPage(page: Page, language: 'de' | 'en'): Promise<void> {
  await page.evaluate((lang) => {
    document.querySelector<HTMLElement>('[data-testid="open-settings"]')!.click();
    document.querySelector<HTMLElement>(`[data-testid="language-${lang}"]`)!.click();
    document.querySelector<HTMLElement>('[data-testid="leave-settings"]')!.click();
  }, language);
}

// Drag the room background with the mouse (upper wall area, clear of UI) to
// pan the room horizontally. Returns the room layer's transform before/after.
async function panRoomWithMouse(page: Page, dx = 100): Promise<{ before: string; after: string }> {
  const roomLayer = page.locator('[data-testid="room-canvas"]');
  const before = await roomLayer.evaluate((el) => getComputedStyle(el).transform);
  const viewportBox = (await page.locator('#room').boundingBox())!;
  const startX = viewportBox.x + viewportBox.width / 2;
  const startY = viewportBox.y + viewportBox.height * 0.25;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + dx, startY, { steps: 5 });
  await page.mouse.up();
  const after = await roomLayer.evaluate((el) => getComputedStyle(el).transform);
  return { before, after };
}

// The room layer's horizontal translation in pixels, parsed from its computed
// transform matrix.
function translateX(transform: string): number {
  const match = transform.match(/matrix\([^)]*,\s*([-0-9.]+),\s*0\)/);
  return match ? Number(match[1]) : 0;
}

// Drag the room background with real touch events (upper wall area, clear of
// UI) to pan the room horizontally. Returns the room layer's transform
// before/after.
async function panRoomWithTouch(
  page: Page,
  context: BrowserContext,
  dx = 200,
): Promise<{ before: string; after: string }> {
  const roomLayer = page.locator('[data-testid="room-canvas"]');
  const before = await roomLayer.evaluate((el) => getComputedStyle(el).transform);
  const viewportBox = (await page.locator('#room').boundingBox())!;
  const startX = viewportBox.x + viewportBox.width / 2;
  const startY = viewportBox.y + viewportBox.height * 0.25;
  const client = await context.newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: startX, y: startY, id: 1 }],
  });
  for (let step = 1; step <= 10; step++) {
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: startX + (dx * step) / 10, y: startY, id: 1 }],
    });
  }
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const after = await roomLayer.evaluate((el) => getComputedStyle(el).transform);
  return { before, after };
}

type HorizontalEdge = 'left' | 'right';

async function roomTranslateX(page: Page): Promise<number> {
  const transform = await page
    .locator('.room')
    .evaluate((el) => getComputedStyle(el).transform);
  return translateX(transform);
}

async function waitForRoomCentered(page: Page): Promise<void> {
  await expect.poll(() => roomTranslateX(page), { timeout: 2000 }).toBeLessThan(-1);
}

/** Presses the mouse at a fraction of the room viewport width and holds it. */
async function holdRoomPointWithMouse(page: Page, xRatio: number): Promise<void> {
  const roomBox = (await page.locator('#room').boundingBox())!;
  const x = roomBox.x + roomBox.width * xRatio;
  const y = roomBox.y + roomBox.height * 0.25;
  await page.mouse.move(x, y);
  await page.mouse.down();
}

// Starts dragging the grown Pet with the mouse and holds it 6px from the given
// edge of the room viewport, polling until the room autoscrolls that way.
async function dragPetToEdgeWithMouse(
  page: Page,
  edge: HorizontalEdge,
): Promise<{ edgeX: number; startY: number; before: number }> {
  const pet = page.getByTestId('pet');
  await expect(pet).toBeVisible();
  await waitForRoomCentered(page);
  const roomBox = (await page.locator('#room').boundingBox())!;
  const petBox = (await pet.boundingBox())!;
  const before = await roomTranslateX(page);

  const edgeX = edge === 'right' ? roomBox.x + roomBox.width - 6 : roomBox.x + 6;
  const startY = petBox.y + petBox.height / 2;
  await page.mouse.move(petBox.x + petBox.width / 2, startY);
  await page.mouse.down();
  await page.mouse.move(edgeX, startY, { steps: 10 });

  if (edge === 'right') {
    await expect
      .poll(() => roomTranslateX(page), { timeout: 2000 })
      .toBeLessThan(before - 30);
  } else {
    await expect
      .poll(() => roomTranslateX(page), { timeout: 2000 })
      .toBeGreaterThan(before + 30);
  }

  // Move onto the wall band (still inside the edge zone) so releasing or
  // cancelling cannot drop the Pet onto furniture that scrolled under the pointer.
  const wallY = roomBox.y + roomBox.height * 0.25;
  await page.mouse.move(edgeX, wallY, { steps: 5 });
  return { edgeX, startY: wallY, before };
}

async function assertAutoscrollStops(page: Page): Promise<void> {
  // Let any in-flight animation frame settle before sampling.
  await page.waitForTimeout(100);
  const stoppedAt = await roomTranslateX(page);
  await page.waitForTimeout(300);
  expect(Math.abs((await roomTranslateX(page)) - stoppedAt)).toBeLessThan(1);
}

// Pans the room background in bounded steps (so each drag stays inside the
// viewport) until the pet's center sits inset px inside the right edge, then
// returns the pet's screen center.
async function panPetNearRightEdge(page: Page, inset = 20): Promise<{ x: number; y: number }> {
  await waitForRoomCentered(page);
  const roomBox = (await page.locator('#room').boundingBox())!;
  const targetX = roomBox.x + roomBox.width - inset;
  const maxStep = roomBox.width / 2 - 40;
  const pet = page.getByTestId('pet');
  for (let attempt = 0; attempt < 5; attempt++) {
    const box = (await pet.boundingBox())!;
    const remaining = targetX - (box.x + box.width / 2);
    if (Math.abs(remaining) < 12) break;
    const dx = Math.max(-maxStep, Math.min(maxStep, -remaining));
    await panRoomWithMouse(page, dx);
  }
  const after = (await pet.boundingBox())!;
  return { x: after.x + after.width / 2, y: after.y + after.height / 2 };
}

test('fresh save shows the room with the starter egg', async ({ page }) => {
  await startFresh(page);
  await expect(page.getByTestId('egg')).toBeVisible();
  await expect(page.getByTestId('egg-hint')).toHaveText('Tippe auf das Ei!');
  await expect(page.locator('[data-testid^="placed-"]')).toHaveCount(2);
});

test('the egg hint is anchored at the egg top-right and stays in the viewport at phone and desktop sizes', async ({
  page,
}) => {
  await page.setViewportSize(PHONE_VIEWPORT);
  await startWithSave(page, (save) => {
    save.ownedItems = ['sofa', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'swing'];
  });

  const measure = async () => {
    await expect(page.getByTestId('egg-hint')).toBeVisible();
    return page.evaluate(() => {
      const egg = document.querySelector<HTMLElement>('[data-testid="egg"]')!;
      const hint = document.querySelector<HTMLElement>('[data-testid="egg-hint"]')!;
      hint.style.animation = 'none';
      const eggRect = egg.getBoundingClientRect();
      const hintRect = hint.getBoundingClientRect();
      const tail = getComputedStyle(hint, '::after');
      return {
        egg: {
          left: eggRect.left,
          right: eggRect.right,
          top: eggRect.top,
          bottom: eggRect.bottom,
          width: eggRect.width,
          height: eggRect.height,
        },
        hint: {
          left: hintRect.left,
          right: hintRect.right,
          top: hintRect.top,
          bottom: hintRect.bottom,
          width: hintRect.width,
          height: hintRect.height,
        },
        viewport: { width: window.innerWidth, height: window.innerHeight },
        inEggWrap:
          egg.parentElement?.classList.contains('egg-wrap') === true &&
          egg.parentElement.contains(hint),
        tailBorderRight: tail.borderRightWidth,
        tailBorderBottom: tail.borderBottomWidth,
      };
    });
  };

  const expectAnchored = async () => {
    const m = await measure();
    expect(m.inEggWrap).toBe(true);
    expect(m.hint.left).toBeGreaterThanOrEqual(0);
    expect(m.hint.top).toBeGreaterThanOrEqual(0);
    expect(m.hint.right).toBeLessThanOrEqual(m.viewport.width);
    expect(m.hint.bottom).toBeLessThanOrEqual(m.viewport.height);
    expect(m.hint.left).toBeGreaterThanOrEqual(m.egg.left + m.egg.width * 0.5);
    expect(m.hint.left).toBeLessThan(m.egg.right);
    expect(m.hint.bottom).toBeLessThanOrEqual(m.egg.top + 0.5);
    expect(m.egg.top - m.hint.bottom).toBeLessThanOrEqual(24);
    expect(m.tailBorderRight).toBe('3px');
    expect(m.tailBorderBottom).toBe('3px');
    return m;
  };

  // Phone in German and English.
  const phoneBeforePan = await expectAnchored();
  await panRoomToCqw(page, 20);
  await waitForLayoutFrames(page);
  const phoneAfterPan = await measure();
  expect(phoneAfterPan.hint.left - phoneAfterPan.egg.left).toBeCloseTo(
    phoneBeforePan.hint.left - phoneBeforePan.egg.left,
    1,
  );
  expect(phoneAfterPan.hint.top - phoneAfterPan.egg.top).toBeCloseTo(
    phoneBeforePan.hint.top - phoneBeforePan.egg.top,
    1,
  );
  await switchLanguage(page, 'en');
  await expectAnchored();

  // Desktop in English and German.
  await page.setViewportSize(DESKTOP_VIEWPORT);
  await waitForLayoutFrames(page);
  await expectAnchored();
  await switchLanguage(page, 'de');
  await expectAnchored();
});

test('each counted egg tap reveals one more crack stage', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.egg = { tapCountRange: [3, 3] };
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));

  await startFresh(page);
  const egg = page.getByTestId('egg');
  await expect(egg.locator('.cracks-1')).toHaveCSS('display', 'none');
  await egg.click();
  await expect(egg).toHaveAttribute('data-cracks', '1');
  await expect(egg.locator('.cracks-1')).toHaveCSS('display', 'block');
  await expect(egg.locator('.cracks-2')).toHaveCSS('display', 'none');

  await page.waitForTimeout(1100);
  await egg.click();
  await expect(egg).toHaveAttribute('data-cracks', '2');
  await expect(egg.locator('.cracks-1')).toHaveCSS('display', 'none');
  await expect(egg.locator('.cracks-2')).toHaveCSS('display', 'block');

  await page.waitForTimeout(1100);
  const prompt = captureNextPrompt(page, (dialog) => {
    void dialog.dismiss();
  });
  await egg.click();
  expect(prompt.defaultValue).not.toBe('');
  await expect(page.getByTestId('hatchling')).toBeVisible();
});

test('the language selector in settings shows flag icons and switches language', async ({ page }) => {
  await startFresh(page);
  await expect(page.getByTestId('language-selector')).toHaveCount(0);
  await expect(page.getByTestId('cookie-indicator')).toHaveAttribute('aria-label', 'Kekse: 3');

  // With no grown Pet name in the middle row, the settings icon still anchors right.
  const hudBox = (await page.locator('#hud').boundingBox())!;
  const settingsBox = (await page.getByTestId('open-settings').boundingBox())!;
  expect(hudBox.x + hudBox.width - (settingsBox.x + settingsBox.width)).toBeLessThan(30);

  await page.getByTestId('open-settings').click();
  const overlay = page.getByTestId('settings-overlay');
  await expect(overlay).toBeVisible();

  const selector = overlay.getByTestId('language-selector');
  await expect(selector).toBeVisible();
  await expect(selector.locator('select')).toHaveCount(0);

  const german = overlay.getByTestId('language-de');
  const english = overlay.getByTestId('language-en');
  await expect(german.locator('img')).toHaveAttribute('src', 'assets/icons/flag-de.svg');
  await expect(english.locator('img')).toHaveAttribute('src', 'assets/icons/flag-en.svg');
  await expect(german).toHaveAttribute('aria-pressed', 'true');
  await expect(english).toHaveAttribute('aria-pressed', 'false');
  await expect(german).toHaveAttribute('aria-label', 'Deutsch');
  await expect(english).toHaveAttribute('aria-label', 'Englisch');

  await english.click();
  await expect(page.getByTestId('egg-hint')).toHaveText('Tap the egg!');
  await expect(page.getByTestId('cookie-indicator')).toHaveAttribute('aria-label', 'Cookies: 3');
  await expect(overlay.getByTestId('language-en')).toHaveAttribute('aria-pressed', 'true');
  await expect(overlay.getByTestId('language-de')).toHaveAttribute('aria-pressed', 'false');
  await expect(overlay.getByTestId('language-en')).toHaveAttribute('aria-label', 'English');
  // Re-rendering the dialog keeps keyboard focus on the chosen language.
  await expect(overlay.getByTestId('language-en')).toBeFocused();

  await page.reload();
  await expect(page.getByTestId('egg-hint')).toHaveText('Tap the egg!');
  await expect(page.getByTestId('language-selector')).toHaveCount(0);

  await page.getByTestId('open-settings').click();
  await expect(page.getByTestId('language-en')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('language-de').click();
  await expect(page.getByTestId('egg-hint')).toHaveText('Tippe auf das Ei!');
  await expect(page.getByTestId('language-de')).toHaveAttribute('aria-pressed', 'true');

  // Escape closes the overlay and restores focus to the settings icon.
  await page.keyboard.press('Escape');
  await expect(overlay).toHaveCount(0);
  await expect(page.getByTestId('open-settings')).toBeFocused();
});

test('the settings icon sits at the right of the HUD and opens a dialog overlay that resets the game', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 9;
  });

  const hud = page.locator('#hud');
  await expect(hud.getByTestId('language-selector')).toHaveCount(0);
  const settingsButton = hud.getByTestId('open-settings');
  await expect(settingsButton).toBeVisible();
  await expect(settingsButton).toHaveAttribute('aria-label', 'Einstellungen');
  await expect(settingsButton).toHaveAttribute('title', 'Einstellungen');
  await expect(settingsButton.locator('img')).toHaveAttribute('src', 'assets/icons/settings.svg');

  const hudBox = (await hud.boundingBox())!;
  const settingsBox = (await settingsButton.boundingBox())!;
  expect(settingsBox.x).toBeGreaterThan(hudBox.x + hudBox.width / 2);
  expect(hudBox.x + hudBox.width - (settingsBox.x + settingsBox.width)).toBeLessThan(30);

  await settingsButton.click();
  const overlay = page.getByTestId('settings-overlay');
  await expect(overlay).toBeVisible();
  await expect(overlay).toHaveAttribute('role', 'dialog');
  await expect(overlay).toHaveAttribute('aria-modal', 'true');
  await expect(overlay.locator('.dialog-title')).toHaveText('Einstellungen');
  await expect(overlay.getByTestId('language-selector')).toBeVisible();
  await expect(overlay.getByTestId('reset-game')).toHaveText('Spiel zurücksetzen');
  // The modal receives focus and makes the game behind it inert.
  await expect(overlay.getByTestId('leave-settings')).toBeFocused();
  await expect(page.locator('#hud')).toHaveJSProperty('inert', true);
  await expect(page.locator('#room')).toHaveJSProperty('inert', true);

  // The back button closes the overlay without touching the game state.
  await overlay.getByTestId('leave-settings').click();
  await expect(overlay).toHaveCount(0);
  await expect(page.locator('#room')).toHaveJSProperty('inert', false);
  await expect(settingsButton).toBeFocused();
  await expect(page.locator('.coins')).toHaveText('🪙 9');

  // Cancelling the confirmation keeps the game untouched and the dialog open.
  await settingsButton.click();
  page.once('dialog', (dialog) => {
    expect(dialog.type()).toBe('confirm');
    void dialog.dismiss();
  });
  await overlay.getByTestId('reset-game').click();
  await expect(overlay).toBeVisible();
  await expect(page.locator('.coins')).toHaveText('🪙 9');

  // Accepting resets to a fresh game, closes the dialog, and persists.
  page.once('dialog', (dialog) => void dialog.accept());
  await overlay.getByTestId('reset-game').click();
  await expect(overlay).toHaveCount(0);
  await expect(page.getByTestId('egg')).toBeVisible();
  await expect(page.locator('.coins')).toHaveText('🪙 1');
  await expect(page.locator('#room')).toHaveJSProperty('inert', false);
  await expect(settingsButton).toBeFocused();

  await page.reload();
  await expect(page.getByTestId('egg')).toBeVisible();
  await expect(page.locator('.coins')).toHaveText('🪙 1');
});

test('the settings dialog screen fills the viewport at phone and desktop sizes', async ({ page }) => {
  for (const viewport of [PHONE_VIEWPORT, DESKTOP_VIEWPORT]) {
    await page.setViewportSize(viewport);
    await startFresh(page);
    await page.getByTestId('open-settings').click();
    const overlay = page.getByTestId('settings-overlay');
    await expect(overlay).toBeVisible();
    const overlayBox = (await overlay.boundingBox())!;
    const screenBox = (await overlay.locator('.dialog-screen').boundingBox())!;

    // The dialog screen fills the fixed overlay and the whole viewport.
    expect(overlayBox.x).toBeCloseTo(0, 0);
    expect(overlayBox.y).toBeCloseTo(0, 0);
    expect(overlayBox.width).toBeCloseTo(viewport.width, 0);
    expect(overlayBox.height).toBeCloseTo(viewport.height, 0);
    expect(screenBox.x).toBeCloseTo(0, 0);
    expect(screenBox.y).toBeCloseTo(0, 0);
    expect(screenBox.width).toBeCloseTo(viewport.width, 0);
    expect(screenBox.height).toBeCloseTo(viewport.height, 0);

    await page.getByTestId('leave-settings').click();
    await expect(overlay).toHaveCount(0);
  }
});

test('the HUD shows a small cookie indicator to the right of the coin indicator', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await startFresh(page);

  const hud = page.locator('#hud');
  const coins = hud.locator('.coins');
  const cookies = hud.getByTestId('cookie-indicator');
  await expect(coins).toHaveText('🪙 1');
  await expect(cookies).toBeVisible();
  await expect(cookies).toHaveText('🍪 3');

  const hudBox = (await hud.boundingBox())!;
  const coinsBox = (await coins.boundingBox())!;
  const cookiesBox = (await cookies.boundingBox())!;
  const settingsBox = (await hud.getByTestId('open-settings').boundingBox())!;

  // The cookie indicator sits directly right of the coins on the same row.
  expect(cookiesBox.x).toBeGreaterThanOrEqual(coinsBox.x + coinsBox.width);
  expect(cookiesBox.x + cookiesBox.width).toBeLessThan(settingsBox.x);
  expect(
    Math.abs(
      cookiesBox.y + cookiesBox.height / 2 - (coinsBox.y + coinsBox.height / 2),
    ),
  ).toBeLessThan(4);

  // It stays inside the HUD row and does not push the settings icon out.
  expect(cookiesBox.y).toBeGreaterThanOrEqual(hudBox.y);
  expect(cookiesBox.y + cookiesBox.height).toBeLessThanOrEqual(hudBox.y + hudBox.height);
  expect(hudBox.x + hudBox.width - (settingsBox.x + settingsBox.width)).toBeLessThan(30);
});

test('the cookie indicator and settings icon leave room for large counts on phones', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 123;
    save.cookies = 456;
  });

  const hud = page.locator('#hud');
  for (const width of [320, 360, 375, 390]) {
    await page.setViewportSize({ width, height: 640 });
    await waitForLayoutFrames(page);
    const hudBox = (await hud.boundingBox())!;
    const coinsBox = (await hud.locator('.coins').boundingBox())!;
    const cookiesBox = (await hud.getByTestId('cookie-indicator').boundingBox())!;
    const settingsBox = (await hud.getByTestId('open-settings').boundingBox())!;

    expect(cookiesBox.x).toBeGreaterThanOrEqual(coinsBox.x + coinsBox.width);
    expect(
      cookiesBox.x + cookiesBox.width,
      `cookie indicator overlaps the settings button at ${width}px`,
    ).toBeLessThanOrEqual(settingsBox.x);
    expect(settingsBox.x + settingsBox.width).toBeLessThanOrEqual(hudBox.x + hudBox.width);
  }
});

test('the settings icon loads without a circle shadow at phone and desktop sizes', async ({
  page,
}) => {
  const settingsButton = page.getByTestId('open-settings');
  const settingsImg = settingsButton.locator('img');

  const assertIcon = async () => {
    await expect(settingsImg).toBeVisible();
    await expect(settingsImg).toHaveAttribute('src', 'assets/icons/settings.svg');
    expect(
      await settingsImg.evaluate(
        (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
      ),
    ).toBe(true);

    const svgText = await page.evaluate(() =>
      fetch('assets/icons/settings.svg').then((r) => r.text()),
    );
    expect(svgText).not.toMatch(/<ellipse\b/);
    expect(svgText).not.toMatch(/<circle\b/);
    // The three hamburger stacks are still present as horizontal path segments.
    expect(svgText.match(/M\d+ \d+ H\d+/g)?.length ?? 0).toBeGreaterThanOrEqual(6);
  };

  await page.setViewportSize({ width: 390, height: 844 });
  await startFresh(page);
  await assertIcon();

  await page.setViewportSize({ width: 1280, height: 720 });
  await waitForLayoutFrames(page);
  await assertIcon();
});

test('a fresh save plays through from egg to grown kitten', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  // Shorten the ranges so the whole story plays in a few taps; the engine
  // suite covers the shipped ranges.
  config.egg = { tapCountRange: [2, 2] };
  config.baby = { feedCountRange: [2, 2] };
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));

  await startFresh(page);
  const egg = page.getByTestId('egg');
  await egg.click();
  await expect(egg).toHaveAttribute('data-cracks', '1');
  await page.waitForTimeout(1100); // taps less than a second apart are ignored
  const prompt = captureNextPrompt(page, (dialog) => {
    void dialog.dismiss();
  });
  await egg.click();
  expect(prompt.defaultValue).not.toBe('');
  await expect(page.getByTestId('egg-hint')).toBeHidden();
  await expect(page.getByTestId('hatchling')).toBeVisible({ timeout: 8000 });

  await feedHatchling(page);

  const kitten = page.getByTestId('pet');
  await expect(kitten).toBeVisible();
  const settled = await kitten.getAttribute('style');
  await page.waitForTimeout(2500);
  expect(await kitten.getAttribute('style')).not.toBe(settled);
});

test('a kitten that grows up mid-session gets a default name immediately', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.egg = { tapCountRange: [2, 2] };
  config.baby = { feedCountRange: [2, 2] };
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));

  await startFresh(page);
  const egg = page.getByTestId('egg');
  await egg.click();
  await expect(egg).toHaveAttribute('data-cracks', '1');
  await page.waitForTimeout(1100); // taps less than a second apart are ignored
  const prompt = captureNextPrompt(page, (dialog) => {
    void dialog.dismiss();
  });
  await egg.click();
  expect(prompt.defaultValue).not.toBe('');
  await expect(page.getByTestId('hatchling')).toBeVisible({ timeout: 8000 });

  await feedHatchling(page);

  await expect(page.getByTestId('pet')).toBeVisible();

  // The kitten gets a default name the moment it grows up, without a reload.
  await expect.poll(() => savedPetName(page)).toBe(prompt.defaultValue.toLowerCase());

  // The name round-trips through a reload.
  await page.reload();
  await expect.poll(() => savedPetName(page)).toBe(prompt.defaultValue.toLowerCase());
});

test('the egg never hatches on a timer, only after its taps', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.egg = { tapCountRange: [2, 2] };
  config.baby = { feedCountRange: [2, 2] };
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));

  // Simulate a hidden tab: rAF callbacks receive a timestamp with a
  // controllable offset, so one frame can carry a multi-minute gap.
  await page.addInitScript(() => {
    const native = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) =>
      native((t) => cb(t + (window.__rafOffsetMs || 0)));
  });

  await startFresh(page);
  const egg = page.getByTestId('egg');
  await expect(egg).toBeVisible();

  // A huge time gap must not hatch the egg: there is no timer.
  await page.evaluate(() => {
    window.__rafOffsetMs = 60000;
  });
  await page.waitForTimeout(200);
  await expect(egg).toBeVisible();
  await expect(page.getByTestId('hatchling')).toBeHidden();

  // Only the drawn number of deliberate taps hatches it.
  await page.evaluate(() => {
    window.__rafOffsetMs = 0;
  });
  await egg.click();
  await expect(egg).toHaveAttribute('data-cracks', '1');
  await page.waitForTimeout(1100);
  const prompt = captureNextPrompt(page, (dialog) => {
    void dialog.dismiss();
  });
  await egg.click();
  await expect(page.getByTestId('hatchling')).toBeVisible({ timeout: 5000 });
  expect(prompt.defaultValue).not.toBe('');
});

test('hatching the egg opens the naming dialog with a default name and saves a chosen name', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.egg = { tapCountRange: [2, 2] };
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));
  const kittenNames: string[] = config.pets.list[0].defaultNames;

  await startFresh(page);
  const egg = page.getByTestId('egg');
  await egg.click();
  await expect(egg).toHaveAttribute('data-cracks', '1');
  await page.waitForTimeout(1100); // taps less than a second apart are ignored

  const prompt = captureNextPrompt(page, (dialog) => {
    void dialog.accept('  Snowball  ');
  });
  await egg.click();

  await expect(page.getByTestId('hatchling')).toBeVisible({ timeout: 8000 });
  expect(prompt.message).toBe('Wie soll dein Haustier heißen?');
  expect(kittenNames).toContain(prompt.defaultValue);
  await expect.poll(() => savedPetName(page)).toBe('snowball');

  // The chosen name survives reload, and the naming dialog does not re-open.
  const reopened: string[] = [];
  page.on('dialog', (dialog) => {
    reopened.push(dialog.message());
    void dialog.dismiss();
  });
  await page.reload();
  await expect(page.getByTestId('hatchling')).toBeVisible();
  await page.waitForTimeout(300);
  expect(reopened).toEqual([]);
  expect(await savedPetName(page)).toBe('snowball');

  // The saved name flows into the Grown Pet's Closet dialog header.
  await page.keyboard.press('d');
  await page.getByTestId('debug-grow-up').click();
  await expect(page.getByTestId('pet')).toBeVisible();
  await openCloset(page);
  await expect(page.locator('.dialog-title')).toHaveText('Snowball');
});

test('accepting the suggested default name in the naming dialog keeps it', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.egg = { tapCountRange: [2, 2] };
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));
  const kittenNames: string[] = config.pets.list[0].defaultNames;

  await startWithSave(page, (save) => {
    startingPet(save).eggTapsDone = 1;
  });
  const prompt = captureNextPrompt(page, (dialog) => {
    void dialog.accept(dialog.defaultValue());
  });
  await page.getByTestId('egg').click();

  await expect(page.getByTestId('hatchling')).toBeVisible({ timeout: 8000 });
  expect(prompt.message).toBe('Wie soll dein Haustier heißen?');
  expect(kittenNames).toContain(prompt.defaultValue);
  await expect.poll(() => savedPetName(page)).toBe(prompt.defaultValue.toLowerCase());
});

test('cancelling the naming dialog keeps the suggested default name', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.egg = { tapCountRange: [2, 2] };
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));
  const kittenNames: string[] = config.pets.list[0].defaultNames;

  await startFresh(page);
  await switchLanguage(page, 'en');
  const egg = page.getByTestId('egg');
  await egg.click();
  await expect(egg).toHaveAttribute('data-cracks', '1');
  await page.waitForTimeout(1100);

  const prompt = captureNextPrompt(page, (dialog) => {
    void dialog.dismiss();
  });
  await egg.click();

  await expect(page.getByTestId('hatchling')).toBeVisible({ timeout: 8000 });
  expect(prompt.message).toBe('What is your pet called?');
  expect(kittenNames).toContain(prompt.defaultValue);
  await expect.poll(() => savedPetName(page)).toBe(prompt.defaultValue.toLowerCase());
});

test('an egg that hatches on a tick opens the naming dialog once', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.egg = { tapCountRange: [2, 2] };
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));
  const kittenNames: string[] = config.pets.list[0].defaultNames;

  const prompts: { message: string; defaultValue: string }[] = [];
  page.on('dialog', (dialog) => {
    prompts.push({ message: dialog.message(), defaultValue: dialog.defaultValue() });
    if (prompts.length === 1) void dialog.accept('Tickly');
    else void dialog.dismiss();
  });
  await startWithSave(page, (save) => {
    const pet = startingPet(save);
    pet.stage = 'egg';
    pet.eggTapsDone = pet.eggTapTarget;
  });

  await expect(page.getByTestId('hatchling')).toBeVisible({ timeout: 8000 });
  await expect.poll(() => savedPetName(page)).toBe('tickly');
  await page.waitForTimeout(300);
  expect(prompts).toHaveLength(1);
  expect(prompts[0].message).toBe('Wie soll dein Haustier heißen?');
  expect(kittenNames).toContain(prompts[0].defaultValue);
});

test('an older hatchling save without a name gets a default name at grow-up without a prompt', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.baby = { feedCountRange: [2, 2] };
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));
  const kittenNames: string[] = config.pets.list[0].defaultNames;
  const dialogs: string[] = [];
  page.on('dialog', (dialog) => {
    dialogs.push(dialog.message());
    void dialog.dismiss();
  });

  await startWithSave(page, (save) => {
    const pet = startingPet(save);
    pet.stage = 'hatchling';
    pet.name = '';
    pet.babyFeedTarget = 2;
    pet.babyFeedsDone = 0;
    pet.babyPromptDue = false;
  });
  await expect(page.getByTestId('hatchling')).toBeVisible();
  await page.waitForTimeout(300);
  expect(dialogs).toEqual([]);

  await feedHatchling(page);

  await expect(page.getByTestId('pet')).toBeVisible({ timeout: 8000 });
  await openCloset(page);
  expect(kittenNames).toContain((await page.locator('.dialog-title').textContent()) ?? '');
  expect(dialogs).toEqual([]);
});

test('touch taps open the minigame and shop dialogs without a ghost tap closing them', async ({
  page,
  context,
}) => {
  await page.setViewportSize(PHONE_VIEWPORT);
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await startFresh(page);

  await touchTap(page, context, 'open-minigame');
  await page.waitForTimeout(150);
  await expect(page.getByTestId('memory-grid')).toBeVisible();
  await expect(page.getByTestId('leave-minigame')).toBeVisible();

  await page.getByTestId('leave-minigame').click();
  await expect(page.getByTestId('open-minigame')).toBeVisible();

  await touchTap(page, context, 'open-catalog');
  await page.waitForTimeout(150);
  await expect(page.getByTestId('leave-catalog')).toBeVisible();
});

test('a touch tap on the closet back button returns to the room without opening a dialog', async ({
  page,
  context,
}) => {
  await startFrozenRoom(page, PHONE_VIEWPORT, (save) => {
    growPet(save);
  });
  await openCloset(page);

  await touchTap(page, context, 'leave-closet');
  await page.waitForTimeout(150);
  await expect(page.getByTestId('closet-stage')).toBeHidden();
  await expect(page.getByTestId('open-minigame')).toBeVisible();
  await expect(page.getByTestId('leave-minigame')).toHaveCount(0);
});

test('completing the memory minigame awards one coin', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await startFresh(page);
  await page.getByTestId('open-minigame').click();
  const grid = page.getByTestId('memory-grid');
  await expect(grid).toBeVisible();

  const toys = ['ball', 'fish', 'star', 'heart'];
  for (const [index, toy] of toys.entries()) {
    const cards = grid.locator(`[data-toy="${toy}"]`);
    await cards.nth(0).click();
    await cards.nth(1).click();
    // The last pair completes the round and dismisses the grid, so its
    // matched state can only be observed through the coin it awards.
    if (index < toys.length - 1) {
      await expect(grid.locator(`[data-toy="${toy}"][data-state="matched"]`)).toHaveCount(2);
    }
  }

  await expect(page.getByTestId('memory-grid')).toBeHidden();
  await expect(page.locator('.coins')).toHaveText('🪙 2');
  await expect(page.getByTestId('minigame-reward')).toBeVisible();
  await expect(page.getByTestId('minigame-reward')).toBeHidden({ timeout: 4000 });
});

test('completing the cannon minigame awards two coins', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0.5;
  });
  await startFresh(page);
  await page.getByTestId('open-minigame').click();
  const scene = page.getByTestId('cannon-scene');
  await expect(scene).toBeVisible();

  // Aim at the target using the same ballistic solution the engine uses.
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  const target = await page.getByTestId('cannon-target').evaluate((el) => ({
    x: parseFloat((el as HTMLElement).style.left),
    y: parseFloat((el as HTMLElement).style.top),
  }));
  const { cannon } = config;
  const dx = target.x - cannon.cannonPosition.x;
  const dy = target.y - cannon.cannonPosition.y;
  const speed = cannon.launchSpeed;
  const g = cannon.gravity;
  const discriminant = speed ** 4 - g * (g * dx * dx - 2 * speed ** 2 * dy);
  const angle = (Math.atan((speed ** 2 - Math.sqrt(discriminant)) / (g * dx)) * 180) / Math.PI;

  await page.getByTestId('cannon-angle').fill(String(angle));
  await page.getByTestId('cannon-power').fill('100');
  await page.getByTestId('cannon-fire').click();

  await expect(page.getByTestId('cannon-scene')).toBeHidden();
  await expect(page.locator('.coins')).toHaveText('🪙 3');
  await expect(page.getByTestId('minigame-reward')).toBeVisible();
  await expect(page.getByTestId('minigame-reward')).toBeHidden({ timeout: 4000 });
});

test('completing the cookie-jump minigame awards three coins', async ({ page }) => {
  // Math.random() = 0.99 picks the third starter (cookie-jump) and keeps the
  // cookie layout deterministic.
  await page.addInitScript(() => {
    Math.random = () => 0.99;
  });
  await startFresh(page);
  await page.getByTestId('open-minigame').click();
  const scene = page.getByTestId('cookie-jump-scene');
  await expect(scene).toBeVisible();

  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  const { cookieJump } = config;

  // Jump from inside the page at the exact frame the target cookie crosses the
  // catch line (40% from the top), so the timing window is not eaten by
  // Playwright's click actionability delay.
  for (let i = 0; i < cookieJump.targetCookies; i++) {
    await page.waitForFunction(
      (index) => {
        const sceneEl = document.querySelector<HTMLElement>('[data-testid="cookie-jump-scene"]');
        const cookie = document.querySelector<HTMLElement>(`[data-testid="cookie-jump-cookie-${index}"]`);
        const jump = document.querySelector<HTMLButtonElement>('[data-testid="cookie-jump-jump"]');
        if (!sceneEl || !cookie || !jump || jump.disabled) return false;
        const sceneBox = sceneEl.getBoundingClientRect();
        const cookieBox = cookie.getBoundingClientRect();
        const topPct = ((cookieBox.y + cookieBox.height / 2 - sceneBox.y) / sceneBox.height) * 100;
        if (Math.abs(topPct - 40) > 2) return false;
        jump.click();
        return true;
      },
      i + 1,
      { timeout: 15000, polling: 16 },
    );
    // Wait for the jump arc to resolve: either the button becomes ready for
    // the next cookie (landed) or the scene disappears (round over).
    await page.waitForFunction(
      () => {
        const jump = document.querySelector<HTMLButtonElement>('[data-testid="cookie-jump-jump"]');
        return !jump || (!jump.disabled && jump.dataset.ready === 'true');
      },
      undefined,
      { timeout: 8000, polling: 16 },
    );
  }

  await expect(page.getByTestId('cookie-jump-scene')).toBeHidden();
  await expect(page.locator('.coins')).toHaveText('🪙 4');
  await expect(page.getByTestId('minigame-reward')).toBeVisible();
  await expect(page.getByTestId('minigame-reward')).toBeHidden({ timeout: 4000 });
});

test('missing a cookie in cookie-jump ends the round without a coin', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0.99;
  });
  await startFresh(page);
  await page.getByTestId('open-minigame').click();
  await expect(page.getByTestId('cookie-jump-scene')).toBeVisible();

  // Never jump: the first target cookie scrolls past the catch line and the
  // pet falls, ending the round with no coin.
  await expect(page.getByTestId('cookie-jump-scene')).toBeHidden({ timeout: 8000 });
  await expect(page.locator('.coins')).toHaveText('🪙 1');
});

test('cookie-jump explains the timing and enables Jump only when the cookie is in the ring', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.cookieJump.scrollSpeed = 15;
  config.cookieJump.cookieSpacingY = 20;
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));
  await page.addInitScript(() => {
    Math.random = () => 0.99;
  });
  await startFresh(page);
  await page.getByTestId('open-minigame').click();
  await expect(page.getByTestId('cookie-jump-scene')).toBeVisible();

  await expect(page.getByTestId('cookie-jump-hint')).toContainText('Ring');
  const ring = page.getByTestId('cookie-jump-ring');
  await expect(ring).toHaveCount(1);
  await expect(ring).toHaveAttribute('style', /width:\s*18%/);
  const jump = page.getByTestId('cookie-jump-jump');
  await expect(jump).toBeDisabled();
  await expect(jump).toHaveAttribute('data-ready', 'false');
  await expect(page.getByTestId('cookie-jump-ring')).toHaveAttribute('data-ready', 'false');

  await expect(jump).toBeEnabled({ timeout: 4000 });
  await expect(jump).toHaveAttribute('data-ready', 'true');
  await expect(jump).toContainText('Jetzt');
  await expect(page.getByTestId('cookie-jump-ring')).toHaveAttribute('data-ready', 'true');

  await jump.click();
  await expect(jump).toBeDisabled();
  await expect(jump).toHaveAttribute('data-ready', 'false');
});

test('cookie-jump uses the active pet sprite and stops its loop when left', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.pets.list[0].assets.sprite = 'assets/custom-pet.svg';
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));
  await page.route('**/assets/custom-pet.svg', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g class="custom-pet-marker"></g></svg>',
    }),
  );
  await page.addInitScript(() => {
    Math.random = () => 0.99;
  });
  await startFresh(page);
  await page.getByTestId('open-minigame').click();
  await expect(page.getByTestId('cookie-jump-scene')).toBeVisible();
  const cookieJumpPet = page.getByTestId('cookie-jump-pet');
  await expect(cookieJumpPet.locator('.custom-pet-marker')).toHaveCount(1);
  await expect(cookieJumpPet).toHaveAttribute('data-pet', 'kitten');
  await expect(cookieJumpPet).toHaveAttribute('data-palette', 'tuxedo');
  await expect(cookieJumpPet).toHaveAttribute('data-pattern', 'calico');

  await page.evaluate(() => {
    const scene = document.querySelector<HTMLElement>('[data-testid="cookie-jump-scene"]')!;
    (window as unknown as { __cookieJumpCookies: HTMLElement }).__cookieJumpCookies =
      scene.querySelector<HTMLElement>('.cookie-jump-cookies')!;
  });

  await page.getByTestId('leave-minigame').click();
  await expect(page.getByTestId('cookie-jump-scene')).toBeHidden();

  // Watch the detached scene: a leaked animation loop keeps re-rendering it.
  await page.evaluate(() => {
    const cookies = (window as unknown as { __cookieJumpCookies: HTMLElement }).__cookieJumpCookies;
    const state = { mutations: 0 };
    (window as unknown as { __cookieJumpWatch: typeof state }).__cookieJumpWatch = state;
    new MutationObserver(() => {
      state.mutations += 1;
    }).observe(cookies, { childList: true });
  });
  await page.waitForTimeout(300);
  const mutations = await page.evaluate(
    () => (window as unknown as { __cookieJumpWatch: { mutations: number } }).__cookieJumpWatch.mutations,
  );
  expect(mutations).toBe(0);
});

test('the debug menu appears only with the debug parameter and its actions work', async ({ page }) => {
  await startFresh(page);
  await expect(page.getByTestId('debug-menu')).toHaveCount(0);

  await page.goto('/?debug');
  const menu = page.getByTestId('debug-menu');
  await expect(menu).toBeVisible();

  await page.getByTestId('debug-add-coins').click();
  await expect(page.locator('.coins')).toHaveText('🪙 6');

  await page.getByTestId('debug-add-cookies').click();
  // The HUD shows the true count even when the jar's visual cap is 3.
  await expect(page.getByTestId('cookie-indicator')).toHaveText('🍪 6');

  const kittenNames: string[] = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  ).pets.list[0].defaultNames;
  const prompt = captureNextPrompt(page, (dialog) => {
    void dialog.dismiss();
  });
  await page.getByTestId('debug-instant-hatch').click();
  await expect(page.getByTestId('hatchling')).toBeVisible();
  expect(kittenNames).toContain(prompt.defaultValue);
  await expect.poll(() => savedPetName(page)).toBe(prompt.defaultValue.toLowerCase());

  await page.getByTestId('debug-grow-up').click();
  await expect(page.getByTestId('pet')).toBeVisible();
  await openCloset(page);
  await expect(page.locator('.dialog-title')).toHaveText(prompt.defaultValue);
  await page.getByTestId('leave-closet').click();
  // 3 starting cookies + 3 from the debug action = 6, capped display at 3.
  await expect(page.getByTestId('snack-box')).toHaveAttribute('data-cookies', '3');

  await page.reload();
  await expect(page.getByTestId('pet')).toBeVisible();
  await expect(page.locator('.coins')).toHaveText('🪙 6');
  await expect(page.getByTestId('cookie-indicator')).toHaveText('🍪 6');

  await page.getByTestId('debug-reset-game').click();
  await expect(page.getByTestId('egg')).toBeVisible();
  await expect(page.locator('.coins')).toHaveText('🪙 1');
  await expect(page.getByTestId('cookie-indicator')).toHaveText('🍪 3');
});

test('the debug menu can be hidden for the rest of the session', async ({ page }) => {
  await startFresh(page);
  await page.goto('/?debug');
  const menu = page.getByTestId('debug-menu');
  await expect(menu).toBeVisible();

  await page.getByTestId('debug-hide').click();
  await expect(menu).toHaveCount(0);

  // The menu stays hidden across re-renders (e.g. after a game action).
  await page.getByTestId('open-catalog').click();
  await page.getByTestId('leave-catalog').click();
  await expect(menu).toHaveCount(0);

  // Hiding does not reset or modify game state.
  await expect(page.locator('.coins')).toHaveText('🪙 1');
  await expect(page.getByTestId('egg')).toBeVisible();
});

test('pressing d toggles the debug menu', async ({ page }) => {
  await startFresh(page);
  await expect(page.getByTestId('egg')).toBeVisible();
  const menu = page.getByTestId('debug-menu');
  await expect(menu).toHaveCount(0);
  await page.keyboard.press('d');
  await expect(menu).toBeVisible();

  await page.keyboard.press('d');
  await expect(menu).toHaveCount(0);

  // The hide button and the d shortcut share the same visibility state.
  await page.keyboard.press('d');
  await expect(menu).toBeVisible();
  await page.getByTestId('debug-hide').click();
  await expect(menu).toHaveCount(0);
  await page.keyboard.press('d');
  await expect(menu).toBeVisible();
});

test('the debug purchase reset clears owned items, placed furniture and outfits', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 10;
  });

  await page.goto('/?debug');
  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-action-sofa').click();
  await page.getByTestId('leave-catalog').click();
  await expect(page.getByTestId('placed-sofa')).toBeVisible();

  await openCloset(page);
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await page.getByTestId('leave-closet').click();
  await expect(page.locator('.pet-overlay-sunglasses-cool')).toBeVisible();

  await page.getByTestId('debug-reset-purchases').click();
  await expect(page.getByTestId('placed-sofa')).toBeHidden();
  await expect(page.locator('.pet-overlay-sunglasses-cool')).toHaveCount(0);
  await expect(page.locator('.coins')).toHaveText('🪙 6');
});

test('buying an interactable room item places it permanently and persists across reload', async ({ page }) => {
  await startWithSave(page, (save) => {
    save.coins = 10;
  });

  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-action-sofa').click();
  await expect(page.getByTestId('catalog-action-sofa')).toBeDisabled();
  await expect(page.getByTestId('catalog-action-sofa')).toHaveText('Im Zimmer');
  await page.getByTestId('catalog-action-trampoline').click();
  await expect(page.getByTestId('catalog-action-trampoline')).toBeDisabled();
  await expect(page.getByTestId('catalog-action-trampoline')).toHaveText('Im Zimmer');
  await page.getByTestId('leave-catalog').click();
  await expect(page.getByTestId('placed-sofa')).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await expect(page.locator('.coins')).toHaveText('🪙 5');

  // Clicking a placed item in the room does not remove it.
  await page.getByTestId('placed-sofa').click();
  await expect(page.getByTestId('placed-sofa')).toBeVisible();

  // The owned card has no remove or place action; clicking it does nothing.
  await page.getByTestId('open-catalog').click();
  await expect(page.getByTestId('catalog-action-sofa')).toBeDisabled();
  await expect(page.getByTestId('catalog-action-sofa')).toHaveText('Im Zimmer');
  const sofaCard = page.getByTestId('catalog-sofa');
  await expect(sofaCard.getByRole('button')).toHaveCount(1);
  await expect(sofaCard.getByRole('button')).toBeDisabled();
  await expect(sofaCard).not.toContainText('Entfernen');
  await expect(sofaCard).not.toContainText('Platzieren');
  await page.getByTestId('catalog-action-sofa').click({ force: true });
  await page.getByTestId('leave-catalog').click();
  await expect(page.getByTestId('placed-sofa')).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();

  // Permanence and the in-room shop state survive reload, localized in English too.
  await page.reload();
  await expect(page.getByTestId('placed-sofa')).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await switchLanguage(page, 'en');
  await page.getByTestId('open-catalog').click();
  await expect(page.getByTestId('catalog-action-sofa')).toBeDisabled();
  await expect(page.getByTestId('catalog-action-sofa')).toHaveText('In the room');
  await expect(page.getByTestId('catalog-action-trampoline')).toBeDisabled();
  await expect(page.getByTestId('catalog-action-trampoline')).toHaveText('In the room');
});

test('non-interactable room items keep their place and remove actions', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.catalog.push({
    id: 'window',
    kind: 'room',
    price: 1,
    position: { x: 60, y: 12 },
    width: 0.65,
    interaction: null,
  });
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));

  await startWithSave(page, (save) => {
    save.coins = 2;
  });

  await page.getByTestId('open-catalog').click();
  const action = page.getByTestId('catalog-action-window');
  await action.click();
  await expect(action).toHaveText('Entfernen');
  await action.click();
  await expect(action).toHaveText('Platzieren');
  await action.click();
  await expect(action).toHaveText('Entfernen');
  await page.getByTestId('leave-catalog').click();
  await expect(page.getByTestId('placed-window')).toBeVisible();
});

test('an older save owning interactable room items without them placed loads with them in the Room', async ({ page }) => {
  await startWithSave(page, (save) => {
    save.ownedItems = ['sofa', 'trampoline', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe'];
  });

  await expect(page.getByTestId('placed-sofa')).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await expect(page.getByTestId('placed-swing')).toBeVisible();
  await waitForRoomImages(page);

  // The repaired items take part in the dynamic Room layout and stay disjoint.
  expect((await roomLayoutMetrics(page)).layerWidthCqw).toBeGreaterThan(150);
  expect(intersectingPairs(await measurePlacedBoxes(page, ['sofa', 'trampoline', 'swing']))).toEqual([]);

  await page.getByTestId('open-catalog').click();
  for (const id of ['sofa', 'trampoline', 'swing']) {
    const action = page.getByTestId(`catalog-action-${id}`);
    await expect(action).toBeDisabled();
    await expect(action).toHaveText('Im Zimmer');
  }
  await page.getByTestId('leave-catalog').click();

  // The repaired placement is saved and restored on the next reload.
  await page.reload();
  await expect(page.getByTestId('placed-sofa')).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await expect(page.getByTestId('placed-swing')).toBeVisible();
});

test('shop lists room items only; outfits are absent', async ({ page }) => {
  await startWithSave(page, (save) => {
    save.coins = 5;
  });

  await page.getByTestId('open-catalog').click();
  // Room items are still listed in the shop.
  await expect(page.getByTestId('catalog-sofa')).toBeVisible();
  await expect(page.getByTestId('catalog-action-sofa')).toBeVisible();
  // Wearable outfits are no longer listed in the shop.
  await expect(page.getByTestId('catalog-sunglasses-cool')).not.toBeVisible();
  await expect(page.getByTestId('catalog-shoes')).not.toBeVisible();

  await page.getByTestId('leave-catalog').click();
});

test('the Makeup Mirror buy action is disabled below 7 coins', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 6;
  });

  await page.getByTestId('open-catalog').click();
  const card = page.getByTestId('catalog-makeup-mirror');
  await expect(card).toBeVisible();
  await expect(card.locator('img')).toHaveAttribute('src', 'assets/items/makeup-mirror.svg');
  await expect(card.locator('img')).toHaveAttribute('alt', 'Schminkspiegel');
  await expect(card).toContainText('🪙 7');
  const action = page.getByTestId('catalog-action-makeup-mirror');
  await expect(action).toBeDisabled();
  await expect(action).toHaveText('Kaufen');

  await action.click({ force: true });
  await expect(page.locator('.coins')).toHaveText('🪙 6');
  await page.getByTestId('leave-catalog').click();
  await expect(page.getByTestId('placed-makeup-mirror')).toHaveCount(0);
});

test('buying the Makeup Mirror deducts 7 coins, places it permanently, and debug purchase reset removes it', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 7;
  });

  await page.getByTestId('open-catalog').click();
  const action = page.getByTestId('catalog-action-makeup-mirror');
  await expect(action).toBeEnabled();
  await action.click();
  await expect(page.locator('.coins')).toHaveText('🪙 0');
  await expect(action).toBeDisabled();
  await expect(action).toHaveText('Im Zimmer');
  const card = page.getByTestId('catalog-makeup-mirror');
  await expect(card.getByRole('button')).toHaveCount(1);
  await expect(card).not.toContainText('Entfernen');
  await expect(card).not.toContainText('Platzieren');

  // Duplicate purchase and removal are refused.
  await action.click({ force: true });
  await expect(page.locator('.coins')).toHaveText('🪙 0');
  await page.getByTestId('leave-catalog').click();
  await expect(page.getByTestId('placed-makeup-mirror')).toBeVisible();

  // Ownership and placement survive reload and localize in English.
  await page.reload();
  await expect(page.getByTestId('placed-makeup-mirror')).toBeVisible();
  await expect(page.locator('.coins')).toHaveText('🪙 0');
  await switchLanguage(page, 'en');
  await page.getByTestId('open-catalog').click();
  await expect(page.getByTestId('catalog-makeup-mirror').locator('img')).toHaveAttribute('alt', 'Makeup mirror');
  await expect(page.getByTestId('catalog-action-makeup-mirror')).toBeDisabled();
  await expect(page.getByTestId('catalog-action-makeup-mirror')).toHaveText('In the room');
  await page.getByTestId('leave-catalog').click();

  // Debug purchase reset removes the item from owned and placed items.
  await page.goto('/?debug');
  await expect(page.getByTestId('debug-reset-purchases')).toBeVisible();
  await page.getByTestId('debug-reset-purchases').click();
  await expect(page.getByTestId('placed-makeup-mirror')).toHaveCount(0);
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
  expect(saved.ownedItems).not.toContain('makeup-mirror');
  expect(saved.placedFurniture).not.toContain('makeup-mirror');
});

test('an older save owning the Makeup Mirror restores it placed and it joins the Room layout', async ({ page }) => {
  await routeConfig(page, freezePets);
  await startWithSave(page, (save) => {
    growPet(save);
    save.ownedItems = ['makeup-mirror'];
    save.placedFurniture = ['rug', 'wardrobe'];
  });
  await expect(page.getByTestId('placed-makeup-mirror')).toBeVisible();
  await waitForRoomImages(page);

  const mirror = catalogPlacement('makeup-mirror');
  const petBox = (await page.locator('[data-testid="pet"][data-pet="kitten"]').boundingBox())!;
  const mirrorBox = (await page.getByTestId('placed-makeup-mirror').boundingBox())!;
  expect(mirrorBox.width / petBox.width).toBeCloseTo(1.75, 1);
  expect(mirrorBox.height / mirrorBox.width).toBeCloseTo(160 / 120, 1);
  expect(intersectingPairs(await measurePlacedBoxes(page, ['rug', 'wardrobe', 'makeup-mirror']))).toEqual([]);
  await expect(page.getByTestId('placed-makeup-mirror')).toHaveAttribute('data-interactable', 'true');
  const zIndex = await page
    .getByTestId('placed-makeup-mirror')
    .evaluate((el) => Number((el as HTMLElement).style.zIndex));
  expect(zIndex).toBeGreaterThan(0);

  // Buying/restoring the mirror grows the canvas and panning reaches it.
  const probe = await probeRoom(page, ['rug', 'wardrobe', 'makeup-mirror']);
  expect((probe.canvasWidth / probe.viewportWidth) * 100).toBeGreaterThan(100);
  await panRoomToCqw(page, mirror.x);
  const visible = (await page.getByTestId('placed-makeup-mirror').boundingBox())!;
  const viewport = (await page.locator('#room').boundingBox())!;
  expect(visible.x).toBeGreaterThanOrEqual(viewport.x - 1);
  expect(visible.x + visible.width).toBeLessThanOrEqual(viewport.x + viewport.width + 1);

  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
  expect(saved.ownedItems).toContain('makeup-mirror');
  expect(saved.placedFurniture).toContain('makeup-mirror');
});

test('dropping a Grown Pet on the Makeup Mirror opens its close-up dialog without play interaction, hearts, or expression change', async ({ page }) => {
  await routeConfig(page, (config) => {
    freezePets(config);
    config.pet.expressionCooldownSeconds = 999;
  });
  const mirror = catalogPlacement('makeup-mirror');
  await startWithSave(page, (save) => {
    growPet(save, { position: { x: mirror.x + 20, y: 85 } });
    save.ownedItems = ['makeup-mirror'];
    save.placedFurniture = ['rug', 'wardrobe', 'makeup-mirror'];
  });
  const pet = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(pet).toBeVisible();
  await panRoomToCqw(page, mirror.x);
  await waitForRoomImages(page);

  await startPetDrag(page, 'kitten');
  await waitForRoomImages(page);
  await movePetDragToCqw(page, 'kitten', mirror.x, mirror.y);
  await expect(page.getByTestId('placed-makeup-mirror')).toHaveClass(/drag-over/);
  await endPetDragAtCqw(page, mirror.x, mirror.y);

  await expect(page.getByTestId('mirror-stage')).toBeVisible();
  await expect(page.getByTestId('mirror-pet')).toBeVisible();
  await expect(page.getByTestId('mirror-pet')).toHaveAttribute('data-expression', 'neutral');
  await expect(page.getByTestId('mirror-pet')).toHaveAttribute('role', 'img');
  await expect(page.getByTestId('leave-mirror')).toBeVisible();
  await expect(page.getByTestId('leave-mirror')).toHaveAttribute('aria-label', 'Zurück zum Zimmer');
  await expect(page.locator('.dialog-title')).toHaveText('Mimis Schminkspiegel');
  await expect(page.getByTestId('mirror-pet-type')).toHaveText('Kätzchen');
  await expect(page.getByTestId('celebration')).toHaveCount(0);
  expect(await page.getByTestId('mirror-pet').getAttribute('data-interaction')).toBeNull();

  await page.getByTestId('leave-mirror').click();
  await expect(page.getByTestId('mirror-stage')).toBeHidden();
  await expect(page.getByTestId('placed-makeup-mirror')).toBeVisible();
  await expect(pet).toHaveAttribute('data-expression', 'neutral');
  await expect(pet).not.toHaveAttribute('data-reacting', 'true');
  expect(await pet.getAttribute('data-interaction')).toBeNull();
  await expect(page.getByTestId('pet-hearts')).toHaveCount(0);
  await expect(page.getByTestId('celebration')).toHaveCount(0);
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
  expect(saved.interactedItems).toContain('makeup-mirror');
  expect(saved.completedPrompts).not.toContain('cozy-corner');
});

test('dropping a Grown Pet on the Makeup Mirror keeps an active Desire unsatisfied', async ({ page }) => {
  await routeConfig(page, (config) => {
    freezePets(config);
    config.pet.snackCravingChance = 0;
    config.pet.itemDesireChance = 1;
    config.pet.itemDesireCooldownSeconds = 0;
    config.pet.itemDesireSeconds = 30;
  });
  const mirror = catalogPlacement('makeup-mirror');
  await startWithSave(page, (save) => {
    growPet(save, { position: { x: mirror.x + 20, y: 85 } });
    save.ownedItems = ['makeup-mirror', 'sofa'];
    save.placedFurniture = ['rug', 'wardrobe', 'makeup-mirror', 'sofa'];
  });
  const pet = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(pet).toBeVisible();
  await expect(page.getByTestId('pet-desire')).toBeVisible({ timeout: 5000 });
  await expect(page.getByTestId('pet-desire').locator('img')).toHaveAttribute(
    'src',
    'assets/items/sofa.svg',
  );

  await openMakeupMirror(page);
  await expect(page.getByTestId('mirror-pet')).toHaveAttribute('data-expression', 'neutral');
  await expect(page.getByTestId('celebration')).toHaveCount(0);
  await page.getByTestId('leave-mirror').click();
  await expect(page.getByTestId('mirror-stage')).toBeHidden();
  await expect(page.getByTestId('pet-desire')).toBeVisible();
  await expect(page.getByTestId('pet-desire').locator('img')).toHaveAttribute(
    'src',
    'assets/items/sofa.svg',
  );
  await expect(pet).toHaveAttribute('data-expression', 'neutral');
  expect(await pet.getAttribute('data-interaction')).toBeNull();
  await expect(page.getByTestId('pet-hearts')).toHaveCount(0);
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
  expect(saved.interactedItems).toContain('makeup-mirror');
  expect(saved.completedPrompts).not.toContain('cozy-corner');
});

test('the Makeup Mirror dialog shares the Closet close-up stage, coat, and equipped outfit overlays', async ({ page }) => {
  await routeConfig(page, (config) => {
    freezePets(config);
    config.pet.expressionCooldownSeconds = 999;
  });
  await startWithSave(page, (save) => {
    growPet(save, {
      coat: { palette: 'ginger', pattern: 'tabby', fur: 'ginger', belly: 'ginger', markings: 'ginger' },
      ownedOutfits: ['sunglasses-cool', 'hat-beanie'],
      equippedOutfits: ['sunglasses-cool', 'hat-beanie'],
    });
    save.ownedItems = ['makeup-mirror'];
    save.placedFurniture = ['rug', 'wardrobe', 'makeup-mirror'];
  });

  await openCloset(page);
  const closetCoat = await renderedCoatState(page, '[data-testid="closet-pet"]');
  const closetPetBox = (await page.getByTestId('closet-pet').boundingBox())!;
  const closetStageBox = (await page.getByTestId('closet-stage').boundingBox())!;
  const closetOverlayBox = (await page.getByTestId('wearing-sunglasses-cool').boundingBox())!;
  const closetAria = await page.getByTestId('closet-pet').getAttribute('aria-label');
  const closetExpression = await page.getByTestId('closet-pet').getAttribute('data-expression');
  // Compare only the relative stage layout, ignoring the Closet's taller content.
  const relative = (box: { x: number; y: number; width: number; height: number }, stage: { x: number; y: number; width: number; height: number }) => ({
    x: (box.x - stage.x) / stage.width,
    y: (box.y - stage.y) / stage.height,
    width: box.width / stage.width,
    height: box.height / stage.height,
  });
  const closetOverlayRelative = relative(closetOverlayBox, closetStageBox);
  await page.getByTestId('leave-closet').click();
  await expect(page.getByTestId('placed-makeup-mirror')).toBeVisible();

  await openMakeupMirror(page);
  await expect(page.getByTestId('mirror-stage')).toBeVisible();
  await expect(page.getByTestId('mirror-pet')).toBeVisible();
  // The localized animal type sits below the title in the header with the back button.
  const mirrorType = page.getByTestId('mirror-pet-type');
  await expect(mirrorType).toHaveText('Kätzchen');
  await expect(page.locator('.dialog-header').getByTestId('mirror-pet-type')).toBeVisible();
  const mirrorTitleBox = (await page.locator('.dialog-title').boundingBox())!;
  const mirrorTypeBox = (await mirrorType.boundingBox())!;
  const mirrorStageTopBox = (await page.getByTestId('mirror-stage').boundingBox())!;
  expect(mirrorTypeBox.y).toBeGreaterThanOrEqual(mirrorTitleBox.y + mirrorTitleBox.height - 1);
  expect(mirrorTypeBox.x).toBeGreaterThanOrEqual(mirrorTitleBox.x - 1);
  expect(mirrorTypeBox.y + mirrorTypeBox.height).toBeLessThanOrEqual(mirrorStageTopBox.y);
  const mirrorCoat = await renderedCoatState(page, '[data-testid="mirror-pet"]');
  expect(mirrorCoat).toEqual(closetCoat);
  expect(mirrorCoat.palette).toBe('ginger');
  expect(mirrorCoat.pattern).toBe('tabby');
  expect(mirrorCoat.visiblePatterns).toEqual(['tabby']);
  await expect(page.getByTestId('mirror-pet')).toHaveAttribute('role', 'img');
  expect(await page.getByTestId('mirror-pet').getAttribute('aria-label')).toBe(closetAria);
  expect(await page.getByTestId('mirror-pet').getAttribute('data-pet')).toBe('kitten');
  expect(await page.getByTestId('mirror-pet').getAttribute('data-expression')).toBe(
    closetExpression,
  );
  const mirrorPetBox = (await page.getByTestId('mirror-pet').boundingBox())!;
  const mirrorStageBox = (await page.getByTestId('mirror-stage').boundingBox())!;
  expect(mirrorPetBox.width).toBeCloseTo(closetPetBox.width, 0);
  expect(mirrorPetBox.height).toBeCloseTo(closetPetBox.height, 0);
  const mirrorOverlayBox = (await page.getByTestId('wearing-sunglasses-cool').boundingBox())!;
  const mirrorOverlayRelative = relative(mirrorOverlayBox, mirrorStageBox);
  expect(mirrorOverlayRelative.x).toBeCloseTo(closetOverlayRelative.x, 2);
  expect(mirrorOverlayRelative.y).toBeCloseTo(closetOverlayRelative.y, 2);
  expect(mirrorOverlayRelative.width).toBeCloseTo(closetOverlayRelative.width, 2);
  expect(mirrorOverlayRelative.height).toBeCloseTo(closetOverlayRelative.height, 2);
  await expect(page.getByTestId('wearing-hat-beanie')).toBeVisible();

  // Language changes re-render the open dialog with localized strings.
  await page.getByTestId('open-settings').click();
  await page.getByTestId('language-en').click();
  await page.getByTestId('leave-settings').click();
  await expect(page.getByTestId('mirror-stage')).toBeVisible();
  await expect(page.locator('.dialog-title')).toHaveText("Mimi's makeup mirror");
  await expect(page.getByTestId('mirror-pet-type')).toHaveText('Kitten');
  await expect(page.getByTestId('wearing-sunglasses-cool')).toHaveAttribute('alt', 'Cool sunglasses');
});

test('a touch tap on the makeup mirror back button returns to the room without opening a dialog', async ({
  page,
  context,
}) => {
  await startFrozenRoom(page, PHONE_VIEWPORT, (save) => {
    growPet(save);
    save.ownedItems = ['makeup-mirror'];
    save.placedFurniture = ['rug', 'wardrobe', 'makeup-mirror'];
  });
  await openMakeupMirror(page);

  await touchTap(page, context, 'leave-mirror');
  await page.waitForTimeout(150);
  await expect(page.getByTestId('mirror-stage')).toBeHidden();
  await expect(page.getByTestId('open-minigame')).toBeVisible();
  await expect(page.getByTestId('leave-minigame')).toHaveCount(0);
  await expect(page.getByTestId('leave-catalog')).toHaveCount(0);
  await expect(page.getByTestId('leave-closet')).toHaveCount(0);
});

test('the makeup dialog shows localized section categories with current-color patches, hiding markings for plain coats', async ({ page }) => {
  const mirror = catalogPlacement('makeup-mirror');
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, {
      position: { x: mirror.x + 15, y: 78 },
      coat: {
        palette: 'ginger',
        pattern: 'tabby',
        fur: 'cream',
        belly: 'smoke',
        markings: 'ginger',
      },
    });
    addSecondPet(save, {
      stage: 'grown',
      name: 'Mocha',
      position: { x: mirror.x + 45, y: 86 },
      coat: {
        palette: 'golden',
        pattern: 'plain',
        fur: 'tawny',
        belly: 'ash',
        markings: 'golden',
      },
    });
    save.ownedItems = ['makeup-mirror'];
    save.placedFurniture = ['rug', 'wardrobe', 'makeup-mirror'];
  });
  const kitten = paletteAsset('kitten');
  const capybara = paletteAsset('capybara');

  await openMakeupMirror(page, 'kitten');
  const rail = page.getByTestId('mirror-category-rail');
  await expect(rail).toBeVisible();
  await expect(rail.getByRole('button')).toHaveCount(3);
  const furButton = page.getByTestId('mirror-category-fur');
  const bellyButton = page.getByTestId('mirror-category-belly');
  const markingsButton = page.getByTestId('mirror-category-markings');
  await expect(furButton).toHaveText('');
  await expect(bellyButton).toHaveText('');
  await expect(markingsButton).toHaveText('');
  await expect(furButton).toHaveAttribute('aria-label', 'Fell');
  await expect(furButton).toHaveAttribute('title', 'Fell');
  await expect(bellyButton).toHaveAttribute('aria-label', 'Bauch');
  await expect(markingsButton).toHaveAttribute('aria-label', 'Muster');
  const railBox = await rail.boundingBox();
  const stageBox = await page.getByTestId('mirror-stage').boundingBox();
  expect(railBox).not.toBeNull();
  expect(stageBox).not.toBeNull();
  expect(railBox!.x + railBox!.width).toBeLessThanOrEqual(stageBox!.x + 1);
  // The first visible section is active by default using the Closet active style.
  await expect(furButton).toHaveClass(/active/);
  await expect(furButton).toHaveAttribute('aria-pressed', 'true');
  await expect(furButton).toHaveCSS('background-color', 'rgb(255, 214, 224)');
  await expect(bellyButton).not.toHaveClass(/active/);
  await expect(bellyButton).toHaveAttribute('aria-pressed', 'false');
  await expect(bellyButton).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  // Patches use each section's current palette in its representative role.
  const furPatch = page.getByTestId('mirror-category-patch-fur');
  const bellyPatch = page.getByTestId('mirror-category-patch-belly');
  const markingsPatch = page.getByTestId('mirror-category-patch-markings');
  await expect(furPatch).toHaveAttribute('data-color', kitten.cream.furMid);
  await expect(bellyPatch).toHaveAttribute('data-color', kitten.smoke.bellyDark);
  await expect(markingsPatch).toHaveAttribute('data-color', kitten.ginger.marking);
  await expect(furPatch).toHaveAttribute('aria-hidden', 'true');

  // Selecting a category keeps its active marker through language switches.
  await bellyButton.click();
  await expect(bellyButton).toHaveClass(/active/);
  await expect(furButton).not.toHaveClass(/active/);
  await switchLanguage(page, 'en');
  await expect(page.getByTestId('mirror-stage')).toBeVisible();
  await expect(furButton).toHaveText('');
  await expect(bellyButton).toHaveText('');
  await expect(markingsButton).toHaveText('');
  await expect(furButton).toHaveAttribute('aria-label', 'Fur');
  await expect(bellyButton).toHaveAttribute('aria-label', 'Belly');
  await expect(markingsButton).toHaveAttribute('aria-label', 'Markings');
  await expect(bellyButton).toHaveClass(/active/);
  await expect(page.getByTestId('mirror-option-belly-cream')).toHaveAttribute(
    'aria-label',
    'Belly: color 1 of 4',
  );
  await switchLanguage(page, 'de');
  await expect(page.getByTestId('mirror-category-belly')).toHaveClass(/active/);
  await page.getByTestId('leave-mirror').click();
  await expect(page.getByTestId('mirror-stage')).toBeHidden();

  // Reopening remembers the session's active section without saving it.
  await openMakeupMirror(page, 'kitten');
  await expect(page.getByTestId('mirror-category-belly')).toHaveClass(/active/);
  await page.getByTestId('mirror-category-markings').click();
  await expect(page.getByTestId('mirror-category-markings')).toHaveClass(/active/);
  await page.getByTestId('leave-mirror').click();
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
  expect(saved.activeSection).toBeUndefined();
  expect(Object.keys(saved)).toEqual([
    'version',
    'pets',
    'nextPetId',
    'coins',
    'cookies',
    'ownedItems',
    'placedFurniture',
    'completedPrompts',
    'interactedItems',
  ]);

  // A plain-pattern Pet has no Markings category; the host clamps the active
  // section to a visible one, so returning to the patterned Pet starts on Fur.
  await openMakeupMirror(page, 'capybara');
  await expect(page.getByTestId('mirror-pet-type')).toHaveText('Capybara');
  await expect(page.getByTestId('mirror-category-rail').getByRole('button')).toHaveCount(2);
  await expect(page.getByTestId('mirror-category-markings')).toHaveCount(0);
  await expect(page.getByTestId('mirror-category-fur')).toHaveClass(/active/);
  await expect(page.getByTestId('mirror-category-patch-fur')).toHaveAttribute(
    'data-color',
    capybara.tawny.furMid,
  );
  await expect(page.getByTestId('mirror-category-patch-belly')).toHaveAttribute(
    'data-color',
    capybara.ash.bellyDark,
  );
  await page.getByTestId('leave-mirror').click();
  await openMakeupMirror(page, 'kitten');
  await expect(page.getByTestId('mirror-category-fur')).toHaveClass(/active/);
  await expect(page.getByTestId('mirror-category-markings')).not.toHaveClass(/active/);
  await page.getByTestId('leave-mirror').click();
  await openMakeupMirror(page, 'capybara');
  await expect(page.getByTestId('mirror-category-fur')).toHaveClass(/active/);
  await page.getByTestId('mirror-category-belly').click();
  await page.getByTestId('leave-mirror').click();
  await openMakeupMirror(page, 'capybara');
  await expect(page.getByTestId('mirror-category-belly')).toHaveClass(/active/);
});

test('the makeup mirror lists free palette swatches in config order with selected state and accessible labels', async ({ page }) => {
  const mirror = catalogPlacement('makeup-mirror');
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, {
      position: { x: mirror.x + 20, y: 85 },
      coat: {
        palette: 'ginger',
        pattern: 'tabby',
        fur: 'ginger',
        belly: 'cream',
        markings: 'ginger',
      },
    });
    save.coins = 9;
    save.ownedItems = ['makeup-mirror'];
    save.placedFurniture = ['rug', 'wardrobe', 'makeup-mirror'];
  });
  const palettes = paletteAsset('kitten');
  const paletteOrder = ['cream', 'ginger', 'smoke', 'tuxedo'];

  await openMakeupMirror(page);
  const list = page.getByTestId('mirror-list');
  await expect(list).toBeVisible();
  await expect(page.locator('.coins')).toHaveText('🪙 9');

  const optionIds = async () =>
    list.locator('button').evaluateAll((buttons) =>
      buttons.map((button) => (button as HTMLElement).dataset.testid),
    );
  const expectOptions = async (
    section: 'fur' | 'belly' | 'markings',
    role: 'furMid' | 'bellyDark' | 'marking',
    selectedPalette: string,
    sectionLabel: string,
  ) => {
    await expect(list.getByRole('button')).toHaveCount(paletteOrder.length);
    expect(await optionIds()).toEqual(
      paletteOrder.map((paletteId) => `mirror-option-${section}-${paletteId}`),
    );
    expect(await list.locator('button:disabled').count()).toBe(0);
    expect((await list.innerText()).trim()).toBe('');
    for (const [index, paletteId] of paletteOrder.entries()) {
      const option = page.getByTestId(`mirror-option-${section}-${paletteId}`);
      await expect(option).toBeEnabled();
      await expect(option).toHaveAttribute('data-color', palettes[paletteId][role]);
      await expect(option.locator('.mirror-option-patch')).toHaveCSS(
        'background-color',
        `rgb(${[
          palettes[paletteId][role].slice(1, 3),
          palettes[paletteId][role].slice(3, 5),
          palettes[paletteId][role].slice(5, 7),
        ]
          .map((part) => Number.parseInt(part, 16))
          .join(', ')})`,
      );
      const ariaLabel = await option.getAttribute('aria-label');
      expect(ariaLabel).toContain(sectionLabel);
      expect(ariaLabel).toContain(`${index + 1}`);
      for (const palette of paletteOrder) {
        expect(ariaLabel?.toLowerCase()).not.toContain(palette);
      }
      const selected = paletteId === selectedPalette;
      await expect(option).toHaveAttribute('aria-pressed', String(selected));
      await expect(option).toHaveClass(selected ? /active/ : /^(?!.*active)/);
      const marker = await option.evaluate(
        (el) => getComputedStyle(el, '::after').content,
      );
      expect(marker).toBe(selected ? '"✓"' : 'none');
    }
  };

  await expectOptions('fur', 'furMid', 'ginger', 'Fell');
  // The dialog shows no prices, coin icons, or buy/wear actions.
  const visibleText = await page.locator('.dialog-screen').innerText();
  expect(visibleText).not.toContain('🪙');
  expect(visibleText).not.toMatch(/\b(buy|wear|price|kaufen|anziehen|tragen|preis)\b/i);
  for (const palette of paletteOrder) {
    expect(visibleText.toLowerCase()).not.toContain(palette);
  }

  await page.getByTestId('mirror-category-belly').click();
  await expectOptions('belly', 'bellyDark', 'cream', 'Bauch');

  await page.getByTestId('mirror-category-markings').click();
  await expectOptions('markings', 'marking', 'ginger', 'Muster');
  await expect(page.locator('.coins')).toHaveText('🪙 9');
});

test('choosing a makeup color applies immediately, saves, persists, and shows on the pet everywhere', async ({ page }) => {
  const mirror = catalogPlacement('makeup-mirror');
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, {
      position: { x: mirror.x + 15, y: 78 },
      coat: {
        palette: 'ginger',
        pattern: 'tabby',
        fur: 'ginger',
        belly: 'ginger',
        markings: 'ginger',
      },
    });
    addSecondPet(save, {
      stage: 'grown',
      name: 'Mocha',
      position: { x: mirror.x + 45, y: 86 },
      coat: {
        palette: 'golden',
        pattern: 'mottled',
        fur: 'golden',
        belly: 'golden',
        markings: 'golden',
      },
    });
    save.coins = 12;
    save.ownedItems = ['makeup-mirror'];
    save.placedFurniture = ['rug', 'wardrobe', 'makeup-mirror'];
  });
  const kittenPalettes = paletteAsset('kitten');
  const capybaraPalettes = paletteAsset('capybara');
  interface SavedCoat {
    palette: string;
    pattern: string;
    fur: string;
    belly: string;
    markings: string;
  }
  interface SavedGame {
    pets: { id: string; coat: SavedCoat; ownedOutfits: string[]; equippedOutfits: string[] }[];
    coins: number;
    ownedItems: string[];
    placedFurniture: string[];
    interactedItems: string[];
  }
  const readSaved = () =>
    page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY) as Promise<SavedGame>;
  const coatSections = (sections: { fur: string; belly: string; markings: string }) => ({
    furLight: kittenPalettes[sections.fur].furLight,
    furMid: kittenPalettes[sections.fur].furMid,
    furDark: kittenPalettes[sections.fur].furDark,
    outline: kittenPalettes[sections.fur].outline,
    bellyLight: kittenPalettes[sections.belly].bellyLight,
    bellyDark: kittenPalettes[sections.belly].bellyDark,
    marking: kittenPalettes[sections.markings].marking,
  });
  const expectKittenCoat = async (
    selector: string,
    sections: { fur: string; belly: string; markings: string },
  ) => {
    const state = await renderedCoatState(page, selector);
    expect(state.palette).toBe('ginger');
    expect(state.pattern).toBe('tabby');
    expect(state.visiblePatterns).toEqual(['tabby']);
    expect(state.customProperties).toEqual(coatSections(sections));
  };

  await openMakeupMirror(page, 'kitten');
  await expectKittenCoat('[data-testid="mirror-pet"]', {
    fur: 'ginger',
    belly: 'ginger',
    markings: 'ginger',
  });
  const before = await readSaved();

  // Belly: choose cream; other sections, base palette, and pattern stay put.
  await page.getByTestId('mirror-category-belly').click();
  await page.getByTestId('mirror-option-belly-cream').click();
  await expectKittenCoat('[data-testid="mirror-pet"]', {
    fur: 'ginger',
    belly: 'cream',
    markings: 'ginger',
  });
  await expect(page.getByTestId('mirror-category-patch-belly')).toHaveAttribute(
    'data-color',
    kittenPalettes.cream.bellyDark,
  );
  await expect(page.getByTestId('mirror-category-patch-fur')).toHaveAttribute(
    'data-color',
    kittenPalettes.ginger.furMid,
  );
  await expect(page.getByTestId('mirror-category-patch-markings')).toHaveAttribute(
    'data-color',
    kittenPalettes.ginger.marking,
  );
  await expect(page.getByTestId('mirror-option-belly-cream')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('mirror-option-belly-cream')).toHaveClass(/active/);
  await expect(page.getByTestId('mirror-option-belly-ginger')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.coins')).toHaveText('🪙 12');
  let saved = await readSaved();
  expect(saved.coins).toBe(before.coins);
  expect(saved.ownedItems).toEqual(before.ownedItems);
  expect(saved.placedFurniture).toEqual(before.placedFurniture);
  expect(saved.interactedItems).toEqual(before.interactedItems);
  expect(saved.pets[0].coat).toEqual({
    palette: 'ginger',
    pattern: 'tabby',
    fur: 'ginger',
    belly: 'cream',
    markings: 'ginger',
  });
  expect(saved.pets[0].ownedOutfits).toEqual(before.pets[0].ownedOutfits);
  expect(saved.pets[0].equippedOutfits).toEqual(before.pets[0].equippedOutfits);
  expect(saved.pets[1]).toEqual(before.pets[1]);

  // Choosing the already-selected color again is a harmless no-op.
  await page.getByTestId('mirror-option-belly-cream').click();
  await expectKittenCoat('[data-testid="mirror-pet"]', {
    fur: 'ginger',
    belly: 'cream',
    markings: 'ginger',
  });
  await expect(page.locator('.coins')).toHaveText('🪙 12');
  await expect((await readSaved()).pets[0].coat).toEqual(saved.pets[0].coat);

  // Fur: choose tuxedo, then Markings: choose smoke; repeated changes work.
  await page.getByTestId('mirror-category-fur').click();
  await page.getByTestId('mirror-option-fur-tuxedo').click();
  await expectKittenCoat('[data-testid="mirror-pet"]', {
    fur: 'tuxedo',
    belly: 'cream',
    markings: 'ginger',
  });
  await expect(page.getByTestId('mirror-category-patch-fur')).toHaveAttribute(
    'data-color',
    kittenPalettes.tuxedo.furMid,
  );
  await expect(page.getByTestId('mirror-option-fur-tuxedo')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByTestId('mirror-option-fur-ginger')).toHaveAttribute('aria-pressed', 'false');

  await page.getByTestId('mirror-category-markings').click();
  await page.getByTestId('mirror-option-markings-smoke').click();
  await expectKittenCoat('[data-testid="mirror-pet"]', {
    fur: 'tuxedo',
    belly: 'cream',
    markings: 'smoke',
  });
  await expect(page.getByTestId('mirror-category-patch-markings')).toHaveAttribute(
    'data-color',
    kittenPalettes.smoke.marking,
  );
  await expect(page.getByTestId('mirror-option-markings-smoke')).toHaveAttribute('aria-pressed', 'true');
  await page.getByTestId('mirror-option-markings-ginger').click();
  await expectKittenCoat('[data-testid="mirror-pet"]', {
    fur: 'tuxedo',
    belly: 'cream',
    markings: 'ginger',
  });
  await page.getByTestId('mirror-option-markings-smoke').click();
  await expectKittenCoat('[data-testid="mirror-pet"]', {
    fur: 'tuxedo',
    belly: 'cream',
    markings: 'smoke',
  });
  await expect(page.locator('.coins')).toHaveText('🪙 12');
  saved = await readSaved();
  expect(saved.coins).toBe(12);
  expect(saved.ownedItems).toEqual(before.ownedItems);
  expect(saved.placedFurniture).toEqual(before.placedFurniture);
  expect(saved.interactedItems).toEqual(before.interactedItems);
  expect(saved.pets[0].coat).toEqual({
    palette: 'ginger',
    pattern: 'tabby',
    fur: 'tuxedo',
    belly: 'cream',
    markings: 'smoke',
  });
  expect(saved.pets[1]).toEqual(before.pets[1]);

  // Room pet shows the customization; the other pet keeps its own look.
  await page.getByTestId('leave-mirror').click();
  await expect(page.getByTestId('mirror-stage')).toBeHidden();
  await expectKittenCoat('[data-testid="pet"][data-pet="kitten"]', {
    fur: 'tuxedo',
    belly: 'cream',
    markings: 'smoke',
  });
  const capybaraState = await renderedCoatState(page, '[data-testid="pet"][data-pet="capybara"]');
  expect(capybaraState.palette).toBe('golden');
  expect(capybaraState.pattern).toBe('mottled');
  expect(capybaraState.customProperties).toEqual({
    furLight: capybaraPalettes.golden.furLight,
    furMid: capybaraPalettes.golden.furMid,
    furDark: capybaraPalettes.golden.furDark,
    outline: capybaraPalettes.golden.outline,
    bellyLight: capybaraPalettes.golden.bellyLight,
    bellyDark: capybaraPalettes.golden.bellyDark,
    marking: capybaraPalettes.golden.marking,
  });

  // Reload keeps the customized coat and renders it everywhere.
  await page.reload();
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  expect((await readSaved()).pets[0].coat).toEqual({
    palette: 'ginger',
    pattern: 'tabby',
    fur: 'tuxedo',
    belly: 'cream',
    markings: 'smoke',
  });
  await expectKittenCoat('[data-testid="pet"][data-pet="kitten"]', {
    fur: 'tuxedo',
    belly: 'cream',
    markings: 'smoke',
  });

  await openCloset(page);
  await expectKittenCoat('[data-testid="closet-pet"]', {
    fur: 'tuxedo',
    belly: 'cream',
    markings: 'smoke',
  });
  await page.getByTestId('leave-closet').click();

  await openMakeupMirror(page);
  await expectKittenCoat('[data-testid="mirror-pet"]', {
    fur: 'tuxedo',
    belly: 'cream',
    markings: 'smoke',
  });
  await expect(page.getByTestId('mirror-category-patch-fur')).toHaveAttribute(
    'data-color',
    kittenPalettes.tuxedo.furMid,
  );
  await expect(page.getByTestId('mirror-category-patch-belly')).toHaveAttribute(
    'data-color',
    kittenPalettes.cream.bellyDark,
  );
  await expect(page.getByTestId('mirror-category-patch-markings')).toHaveAttribute(
    'data-color',
    kittenPalettes.smoke.marking,
  );
  await page.getByTestId('leave-mirror').click();

  await page.evaluate(() => {
    Math.random = () => 0.99;
  });
  await page.getByTestId('open-minigame').click();
  await expect(page.getByTestId('cookie-jump-scene')).toBeVisible();
  await expectKittenCoat('[data-testid="cookie-jump-pet"]', {
    fur: 'tuxedo',
    belly: 'cream',
    markings: 'smoke',
  });
  await page.getByTestId('leave-minigame').click();
});

test('keyboard focus stays on the selected color option across the dialog re-render', async ({ page }) => {
  const mirror = catalogPlacement('makeup-mirror');
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, {
      position: { x: mirror.x + 20, y: 85 },
      coat: {
        palette: 'ginger',
        pattern: 'tabby',
        fur: 'ginger',
        belly: 'tuxedo',
        markings: 'ginger',
      },
    });
    save.ownedItems = ['makeup-mirror'];
    save.placedFurniture = ['rug', 'wardrobe', 'makeup-mirror'];
  });
  const activeTestId = () =>
    page.evaluate(
      () => (document.activeElement as HTMLElement | null)?.dataset.testid ?? null,
    );

  await openMakeupMirror(page);
  const bellyCategory = page.getByTestId('mirror-category-belly');
  await bellyCategory.focus();
  await page.keyboard.press('Enter');
  await expect(bellyCategory).toHaveClass(/active/);
  await expect(bellyCategory).toHaveAttribute('aria-pressed', 'true');
  expect(await activeTestId()).toBe('mirror-category-belly');

  // Choosing an option by keyboard re-renders the dialog and keeps focus on
  // the newly selected option.
  const creamOption = page.getByTestId('mirror-option-belly-cream');
  await creamOption.focus();
  expect(await activeTestId()).toBe('mirror-option-belly-cream');
  await page.keyboard.press('Enter');
  await expect(creamOption).toHaveAttribute('aria-pressed', 'true');
  await expect(creamOption).toHaveClass(/active/);
  await expect(page.getByTestId('mirror-category-patch-belly')).toHaveAttribute(
    'data-color',
    paletteAsset('kitten').cream.bellyDark,
  );
  expect(await activeTestId()).toBe('mirror-option-belly-cream');

  // Repeated keyboard changes continue from the focused option.
  await page.keyboard.press('Tab');
  expect(await activeTestId()).toBe('mirror-option-belly-ginger');
  await page.keyboard.press('Enter');
  await expect(page.getByTestId('mirror-option-belly-ginger')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByTestId('mirror-option-belly-cream')).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  expect(await activeTestId()).toBe('mirror-option-belly-ginger');
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
  expect(saved.pets[0].coat.belly).toBe('ginger');
});

test('resetting the game clears the makeup mirror dialog and its active section', async ({ page }) => {
  const mirror = catalogPlacement('makeup-mirror');
  await startFrozenRoom(
    page,
    DESKTOP_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: mirror.x + 20, y: 85 } });
      save.coins = 5;
      save.ownedItems = ['makeup-mirror'];
      save.placedFurniture = ['rug', 'wardrobe', 'makeup-mirror'];
    },
    (config) => {
      config.startingCoins = 10;
    },
  );

  await openMakeupMirror(page);
  await page.getByTestId('mirror-category-belly').click();
  await expect(page.getByTestId('mirror-category-belly')).toHaveClass(/active/);
  await page.getByTestId('leave-mirror').click();
  await openMakeupMirror(page);
  await expect(page.getByTestId('mirror-category-belly')).toHaveClass(/active/);

  // Reset while the mirror dialog is open closes it and clears its session state.
  await page.getByTestId('open-settings').click();
  await expect(page.getByTestId('settings-overlay')).toBeVisible();
  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByTestId('reset-game').click();
  await expect(page.getByTestId('settings-overlay')).toHaveCount(0);
  await expect(page.getByTestId('egg')).toBeVisible();
  await expect(page.getByTestId('mirror-stage')).toBeHidden();
  await expect(page.getByTestId('mirror-category-rail')).toHaveCount(0);
  const freshPetId = await page.evaluate(
    (key) =>
      (JSON.parse(localStorage.getItem(key)!) as { pets: { definitionId: string }[] }).pets[0]
        .definitionId,
    SAVE_KEY,
  );

  // Grow the fresh Pet, buy the mirror again, and reopen with Fur active again.
  await page.goto('/?debug');
  await expect(page.getByTestId('debug-menu')).toBeVisible();
  page.once('dialog', (dialog) => void dialog.dismiss());
  await page.getByTestId('debug-instant-hatch').click();
  await expect(page.getByTestId('hatchling')).toBeVisible();
  await page.getByTestId('debug-grow-up').click();
  await expect(page.locator(`[data-testid="pet"][data-pet="${freshPetId}"]`)).toBeVisible();
  await page.getByTestId('open-catalog').click();
  await expect(page.getByTestId('catalog-action-makeup-mirror')).toBeEnabled();
  await page.getByTestId('catalog-action-makeup-mirror').click();
  await page.getByTestId('leave-catalog').click();
  await expect(page.getByTestId('placed-makeup-mirror')).toBeVisible();

  await openMakeupMirror(page, freshPetId);
  await expect(page.getByTestId('mirror-category-fur')).toHaveClass(/active/);
  await expect(page.getByTestId('mirror-category-belly')).not.toHaveClass(/active/);
});

test('makeup mirror patches fall back safely when a palette role is invalid', async ({ page }) => {
  const mirror = catalogPlacement('makeup-mirror');
  const malformed = paletteAsset('kitten');
  malformed.ginger.furMid = 'not-a-color';
  await routeConfig(page, freezePets);
  await page.route('**/assets/kitten-palettes.json', (route) =>
    route.fulfill({ json: malformed }),
  );
  await startWithSave(page, (save) => {
    growPet(save, {
      position: { x: mirror.x + 20, y: 85 },
      coat: {
        palette: 'ginger',
        pattern: 'tabby',
        fur: 'ginger',
        belly: 'ginger',
        markings: 'ginger',
      },
    });
    save.ownedItems = ['makeup-mirror'];
    save.placedFurniture = ['rug', 'wardrobe', 'makeup-mirror'];
  });

  await openMakeupMirror(page);
  const furPatch = page.getByTestId('mirror-category-patch-fur');
  const bellyPatch = page.getByTestId('mirror-category-patch-belly');
  await expect(furPatch).toHaveAttribute('data-color', '');
  await expect(furPatch).toHaveCSS('background-color', 'rgb(245, 230, 234)');
  await expect(bellyPatch).toHaveAttribute('data-color', malformed.ginger.bellyDark);
  const gingerOption = page.getByTestId('mirror-option-fur-ginger');
  await expect(gingerOption).toHaveAttribute('data-color', '');
  await expect(gingerOption.locator('.mirror-option-patch')).toHaveCSS(
    'background-color',
    'rgb(245, 230, 234)',
  );
  await expect(page.getByTestId('mirror-option-fur-cream')).toHaveAttribute(
    'data-color',
    malformed.cream.furMid,
  );
});

test('the Makeup Mirror never becomes a Desire or autonomous play target in the browser', async ({ page }) => {
  await routeConfig(page, (config) => {
    freezePets(config);
    config.pet.wanderSpeed = 100;
    config.pet.autonomousInteractionChance = 1;
    config.pet.snackCravingChance = 0;
    config.pet.itemDesireChance = 1;
    config.pet.itemDesireCooldownSeconds = 0;
    config.pet.itemDesireSeconds = 30;
  });
  const mirror = catalogPlacement('makeup-mirror');
  await startWithSave(page, (save) => {
    growPet(save, { position: { x: mirror.x, y: 84 } });
    save.ownedItems = ['makeup-mirror'];
    save.placedFurniture = ['rug', 'wardrobe', 'makeup-mirror'];
  });
  const pet = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(pet).toBeVisible();
  await page.waitForTimeout(1200);
  await expect(page.getByTestId('pet-desire')).toHaveCount(0);
  expect(await pet.getAttribute('data-interaction')).toBeNull();
  await expect(page.getByTestId('pet-hearts')).toHaveCount(0);
});

test('the wardrobe is always in the room, is not sold, and opens the closet on pet drop', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    // Even a save whose placed list predates the wardrobe gets it back.
    save.placedFurniture = ['rug'];
  });

  await expect(page.getByTestId('placed-wardrobe')).toBeVisible();
  await expect(page.getByTestId('open-closet')).toHaveCount(0);

  // The wardrobe is a fixture, not something the shop sells.
  await page.getByTestId('open-catalog').click();
  await expect(page.getByTestId('catalog-wardrobe')).toHaveCount(0);
  await expect(page.getByTestId('catalog-action-wardrobe')).toHaveCount(0);
  await page.getByTestId('leave-catalog').click();

  await openCloset(page);
});

test('visiting the wardrobe completes the wardrobe room prompt', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
  });

  await page.getByTestId('toggle-prompts').click();
  await expect(page.getByTestId('prompt-card-visit-wardrobe')).toBeVisible();
  await expect(page.getByTestId('prompt-card-visit-wardrobe')).toContainText('Besuche den Kleiderschrank!');

  await openCloset(page);
  await expect(page.getByTestId('celebration')).toBeVisible({ timeout: 5000 });
  await page.getByTestId('leave-closet').click();
  await expect(page.getByTestId('prompt-card-visit-wardrobe-done')).toBeVisible();
});

test('outfits are bought and worn per pet through the wardrobe', async ({ page }) => {
  await startWithSave(page, (save) => {
    const pets = save.pets as SavedPet[];
    const kitten = pets[0];
    kitten.stage = 'grown';
    kitten.name = 'Mimi';
    pets.push({
      ...kitten,
      id: 'pet-2',
      definitionId: 'capybara',
      name: 'Mocha',
      position: { x: -20, y: 82 },
      ownedOutfits: [],
      equippedOutfits: [],
    });
    save.coins = 5;
  });

  // Buy and wear cool sunglasses on the kitten.
  await openCloset(page, 'kitten');
  await expect(page.getByTestId('closet-pet')).toHaveCount(1);
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await expect(page.getByTestId('closet-action-sunglasses-cool')).toHaveText('Anziehen');
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await page.getByTestId('leave-closet').click();
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"] .pet-overlay-sunglasses-cool')).toBeVisible();

  // The capybara's closet is its own: it does not own the kitten's sunglasses.
  await openCloset(page, 'capybara');
  await expect(page.getByTestId('closet-action-sunglasses-cool')).toHaveText('Kaufen 🪙 2');
  await expect(page.getByTestId('wearing-sunglasses-cool')).toHaveCount(0);
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await expect(page.getByTestId('closet-action-sunglasses-cool')).toHaveText('Anziehen');
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await page.getByTestId('leave-closet').click();
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"] .pet-overlay-sunglasses-cool')).toBeVisible();
  await expect(page.locator('.coins')).toHaveText('🪙 1');

  // Both copies survive a reload, each on its own pet.
  await page.reload();
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"] .pet-overlay-sunglasses-cool')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"] .pet-overlay-sunglasses-cool')).toBeVisible();
});

test('taking off a wearable in the Closet unequips it while keeping it owned and re-wearable', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 5;
  });

  await openCloset(page);
  const action = page.getByTestId('closet-action-sunglasses-cool');
  await action.click(); // buy
  await expect(action).toHaveText('Anziehen');
  await action.click(); // wear
  await expect(page.getByTestId('wearing-sunglasses-cool')).toBeVisible();
  await expect(action).toHaveText('Ablegen');
  await expect(page.locator('.coins')).toHaveText('🪙 3');

  // Taking off removes it from the Pet only and leaves it owned.
  await action.click();
  await expect(page.getByTestId('wearing-sunglasses-cool')).toHaveCount(0);
  await expect(action).toHaveText('Anziehen');
  await expect(page.locator('.coins')).toHaveText('🪙 3');

  await page.getByTestId('leave-closet').click();
  await expect(page.locator('.pet-overlay-sunglasses-cool')).toHaveCount(0);

  // Reload keeps the outfit owned and re-wearable for free.
  await page.reload();
  await openCloset(page);
  const reloadedAction = page.getByTestId('closet-action-sunglasses-cool');
  await expect(reloadedAction).toHaveText('Anziehen');
  await reloadedAction.click();
  await expect(page.getByTestId('wearing-sunglasses-cool')).toBeVisible();
  await expect(page.locator('.coins')).toHaveText('🪙 3');
});

test('closet offers the cool and cute sunglasses at their prices', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 5;
  });

  await openCloset(page);
  await expect(page.getByTestId('closet-action-sunglasses-cool')).toContainText('2');
  await expect(page.getByTestId('closet-action-sunglasses-cute')).toContainText('3');

  // Buy and wear the cute larger sunglasses.
  await page.getByTestId('closet-action-sunglasses-cute').click();
  await page.getByTestId('closet-action-sunglasses-cute').click();
  await expect(page.getByTestId('wearing-sunglasses-cute')).toBeVisible();
  await page.getByTestId('leave-closet').click();
  await expect(page.locator('.pet-overlay-sunglasses-cute')).toBeVisible();
  await expect(page.locator('.coins')).toHaveText('🪙 2');
});

test('closet buys and equips sunglasses on the grown kitten', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 5;
  });

  await openCloset(page);
  const action = page.getByTestId('closet-action-sunglasses-cool');
  await action.click(); // buy
  await expect(action).toHaveText('Anziehen');
  await action.click(); // wear
  await expect(page.getByTestId('wearing-sunglasses-cool')).toBeVisible();

  await page.getByTestId('leave-closet').click();
  await expect(page.getByTestId('pet')).toBeVisible();
  await expect(page.locator('.pet-overlay-sunglasses-cool')).toBeVisible();

  await page.reload();
  await expect(page.locator('.pet-overlay-sunglasses-cool')).toBeVisible();
});

test('wearing one accessory takes off another in the same category', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 10;
  });

  await openCloset(page);
  // Buy both pairs of sunglasses.
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await page.getByTestId('closet-action-sunglasses-cute').click();
  // Wear the cool pair, then the cute pair: the cool pair comes off.
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await expect(page.getByTestId('wearing-sunglasses-cool')).toBeVisible();
  await page.getByTestId('closet-action-sunglasses-cute').click();
  await expect(page.getByTestId('wearing-sunglasses-cute')).toBeVisible();
  await expect(page.getByTestId('wearing-sunglasses-cool')).toHaveCount(0);

  await page.getByTestId('leave-closet').click();
  await expect(page.locator('.pet-overlay-sunglasses-cute')).toBeVisible();
  await expect(page.locator('.pet-overlay-sunglasses-cool')).toHaveCount(0);
});

test('closet offers the hat and scarf at their prices', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 6;
  });

  await openCloset(page);
  const closetLayout = await page.evaluate(() => {
    const rail = document.querySelector<HTMLElement>('[data-testid="closet-category-rail"]')!;
    const stage = document.querySelector<HTMLElement>('[data-testid="closet-stage"]')!;
    const list = document.querySelector<HTMLElement>('[data-testid="closet-list"]')!;
    const railBox = rail.getBoundingClientRect();
    const stageBox = stage.getBoundingClientRect();
    const listBox = list.getBoundingClientRect();
    return {
      railRight: railBox.right,
      stageLeft: stageBox.left,
      stageBottom: stageBox.bottom,
      listTop: listBox.top,
      horizontalOverflow: getComputedStyle(list).overflowX,
      verticalOverflow: getComputedStyle(list).overflowY,
    };
  });
  expect(closetLayout.railRight).toBeLessThanOrEqual(closetLayout.stageLeft + 1);
  expect(closetLayout.stageBottom).toBeLessThanOrEqual(closetLayout.listTop + 1);
  expect(closetLayout.horizontalOverflow).toBe('hidden');
  expect(closetLayout.verticalOverflow).toBe('auto');
  for (const category of ['sunglasses', 'hats', 'scarfs', 'shoes']) {
    const button = page.getByTestId(`closet-category-${category}`);
    await expect(button).toHaveText('');
    await expect(button).toHaveAttribute('aria-label');
    await expect(button).toHaveAttribute('title');
  }
  // Switch to the hats/scarfs category.
  await page.getByTestId('closet-category-hats').click();
  await expect(page.getByTestId('closet-action-hat-beanie')).toContainText('3');
  await page.getByTestId('closet-category-scarfs').click();
  await expect(page.getByTestId('closet-action-scarf-cozy')).toContainText('2');

  // Buy and wear both outfits.
  await page.getByTestId('closet-category-hats').click();
  await page.getByTestId('closet-action-hat-beanie').click();
  await page.getByTestId('closet-action-hat-beanie').click();
  await page.getByTestId('closet-category-scarfs').click();
  await page.getByTestId('closet-action-scarf-cozy').click();
  await page.getByTestId('closet-action-scarf-cozy').click();
  await expect(page.getByTestId('wearing-hat-beanie')).toBeVisible();
  await expect(page.getByTestId('wearing-scarf-cozy')).toBeVisible();
  await page.getByTestId('leave-closet').click();
  await expect(page.locator('.pet-overlay-hat-beanie')).toBeVisible();
  await expect(page.locator('.pet-overlay-scarf-cozy')).toBeVisible();
  await expect(page.locator('.coins')).toHaveText('🪙 1');
});

test('closet buys and equips hat and scarf on the grown kitten', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 6;
  });

  await openCloset(page);
  await page.getByTestId('closet-category-hats').click();
  const hat = page.getByTestId('closet-action-hat-beanie');
  await hat.click(); // buy
  await expect(hat).toHaveText('Anziehen');
  await hat.click(); // wear
  await expect(page.getByTestId('wearing-hat-beanie')).toBeVisible();

  await page.getByTestId('closet-category-scarfs').click();
  const scarf = page.getByTestId('closet-action-scarf-cozy');
  await scarf.click(); // buy
  await expect(scarf).toHaveText('Anziehen');
  await scarf.click(); // wear
  await expect(page.getByTestId('wearing-scarf-cozy')).toBeVisible();

  await page.getByTestId('leave-closet').click();
  await expect(page.getByTestId('pet')).toBeVisible();
  await expect(page.locator('.pet-overlay-hat-beanie')).toBeVisible();
  await expect(page.locator('.pet-overlay-scarf-cozy')).toBeVisible();

  await page.reload();
  await expect(page.locator('.pet-overlay-hat-beanie')).toBeVisible();
  await expect(page.locator('.pet-overlay-scarf-cozy')).toBeVisible();
});

test('closet offers the cute bow, cool sneakers, and funny googly glasses at 1 Coin each', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 5;
  });

  await openCloset(page);
  // Switch to hats.
  await page.getByTestId('closet-category-hats').click();
  await expect(page.getByTestId('closet-action-hat-bow')).toContainText('1');
  // Switch to shoes.
  await page.getByTestId('closet-category-shoes').click();
  await expect(page.getByTestId('closet-action-shoes-sneakers')).toContainText('1');
  // Switch to sunglasses.
  await page.getByTestId('closet-category-sunglasses').click();
  await expect(page.getByTestId('closet-action-sunglasses-googly')).toContainText('1');

  // Buy and wear all three.
  await page.getByTestId('closet-category-hats').click();
  await page.getByTestId('closet-action-hat-bow').click();
  await page.getByTestId('closet-action-hat-bow').click();
  await expect(page.getByTestId('wearing-hat-bow')).toBeVisible();

  await page.getByTestId('closet-category-shoes').click();
  await page.getByTestId('closet-action-shoes-sneakers').click();
  await page.getByTestId('closet-action-shoes-sneakers').click();
  await expect(page.getByTestId('wearing-shoes-sneakers')).toBeVisible();

  await page.getByTestId('closet-category-sunglasses').click();
  await page.getByTestId('closet-action-sunglasses-googly').click();
  await page.getByTestId('closet-action-sunglasses-googly').click();
  await expect(page.getByTestId('wearing-sunglasses-googly')).toBeVisible();

  await expect(page.locator('.coins')).toHaveText('🪙 2');
  await page.getByTestId('leave-closet').click();
  await expect(page.locator('.pet-overlay-hat-bow')).toBeVisible();
  await expect(page.locator('.pet-overlay-shoes-sneakers')).toBeVisible();
  await expect(page.locator('.pet-overlay-sunglasses-googly')).toBeVisible();
});

test('wearing the bow takes off the beanie, sneakers take off shoes, googly glasses take off sunglasses', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 10;
  });

  await openCloset(page);
  // Buy and wear the beanie, then the bow: the beanie comes off.
  await page.getByTestId('closet-category-hats').click();
  await page.getByTestId('closet-action-hat-beanie').click();
  await page.getByTestId('closet-action-hat-beanie').click();
  await expect(page.getByTestId('wearing-hat-beanie')).toBeVisible();
  await page.getByTestId('closet-action-hat-bow').click();
  await page.getByTestId('closet-action-hat-bow').click();
  await expect(page.getByTestId('wearing-hat-bow')).toBeVisible();
  await expect(page.getByTestId('wearing-hat-beanie')).toHaveCount(0);

  // Buy and wear shoes, then sneakers: the shoes come off.
  await page.getByTestId('closet-category-shoes').click();
  await page.getByTestId('closet-action-shoes').click();
  await page.getByTestId('closet-action-shoes').click();
  await expect(page.getByTestId('wearing-shoes')).toBeVisible();
  await page.getByTestId('closet-action-shoes-sneakers').click();
  await page.getByTestId('closet-action-shoes-sneakers').click();
  await expect(page.getByTestId('wearing-shoes-sneakers')).toBeVisible();
  await expect(page.getByTestId('wearing-shoes')).toHaveCount(0);

  // Buy and wear cool sunglasses, then googly glasses: the cool pair comes off.
  await page.getByTestId('closet-category-sunglasses').click();
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await expect(page.getByTestId('wearing-sunglasses-cool')).toBeVisible();
  await page.getByTestId('closet-action-sunglasses-googly').click();
  await page.getByTestId('closet-action-sunglasses-googly').click();
  await expect(page.getByTestId('wearing-sunglasses-googly')).toBeVisible();
  await expect(page.getByTestId('wearing-sunglasses-cool')).toHaveCount(0);

  // All three new accessories can be worn together across categories.
  await expect(page.getByTestId('wearing-hat-bow')).toBeVisible();
  await expect(page.getByTestId('wearing-shoes-sneakers')).toBeVisible();
  await expect(page.getByTestId('wearing-sunglasses-googly')).toBeVisible();

  await page.getByTestId('leave-closet').click();
  await expect(page.locator('.pet-overlay-hat-bow')).toBeVisible();
  await expect(page.locator('.pet-overlay-shoes-sneakers')).toBeVisible();
  await expect(page.locator('.pet-overlay-sunglasses-googly')).toBeVisible();
  await expect(page.locator('.pet-overlay-hat-beanie')).toHaveCount(0);
  await expect(page.locator('.pet-overlay-shoes')).toHaveCount(0);
  await expect(page.locator('.pet-overlay-sunglasses-cool')).toHaveCount(0);
});

test('pet sprite and equipped accessories share one inner layer without moving', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    startingPet(save).ownedOutfits = ['sunglasses-cool', 'hat-beanie', 'scarf-cozy', 'shoes'];
    startingPet(save).equippedOutfits = ['sunglasses-cool', 'hat-beanie', 'scarf-cozy', 'shoes'];
  });

  const pet = page.getByTestId('pet');
  await expect(pet).toBeVisible();
  await expect(page.locator('.pet-overlay-sunglasses-cool')).toBeVisible();
  await expect(page.locator('.pet-overlay-hat-beanie')).toBeVisible();
  await expect(page.locator('.pet-overlay-scarf-cozy')).toBeVisible();
  await expect(page.locator('.pet-overlay-shoes')).toBeVisible();

  const layout = await page.evaluate(() => {
    const wrap = document.querySelector<HTMLElement>('[data-testid="pet"]')!;
    const sprite = wrap.querySelector<HTMLElement>('.pet')!;
    const layer = sprite.parentElement!;
    const overlays = [...wrap.querySelectorAll<HTMLElement>('.pet-overlay')];
    // Measure the static layout: neutralize the walk bob and facing mirror
    // that the shared layer may carry while the pet is wandering.
    const previousAnimation = layer.style.animation;
    const previousScale = layer.style.scale;
    layer.style.animation = 'none';
    layer.style.scale = 'none';
    const wrapBox = wrap.getBoundingClientRect();
    const layerBox = layer.getBoundingClientRect();
    const children = [...layer.children];
    const result = {
      layerInsideWrap: wrap.contains(layer) && layer !== wrap,
      layerMatchesWrap:
        Math.abs(layerBox.left - wrapBox.left) < 0.5 &&
        Math.abs(layerBox.top - wrapBox.top) < 0.5 &&
        Math.abs(layerBox.width - wrapBox.width) < 0.5 &&
        Math.abs(layerBox.height - wrapBox.height) < 0.5,
      spriteInLayer: sprite.parentElement === layer,
      overlays: overlays.map((el) => {
        const box = el.getBoundingClientRect();
        return {
          className: el.className,
          inLayer: el.parentElement === layer,
          afterSprite: children.indexOf(el) > children.indexOf(sprite),
          left: (box.left - layerBox.left) / layerBox.width,
          top: (box.top - layerBox.top) / layerBox.height,
          width: box.width / layerBox.width,
          bottom: (box.bottom - layerBox.top) / layerBox.height,
        };
      }),
    };
    layer.style.animation = previousAnimation;
    layer.style.scale = previousScale;
    return result;
  });

  expect(layout.layerInsideWrap).toBe(true);
  expect(layout.layerMatchesWrap).toBe(true);
  expect(layout.spriteInLayer).toBe(true);
  expect(layout.overlays).toHaveLength(4);
  for (const overlay of layout.overlays) {
    expect(overlay.inLayer, overlay.className).toBe(true);
    expect(overlay.afterSprite, overlay.className).toBe(true);
  }

  // Overlay anchors from docs/layout-scheme.md, relative to the sprite box.
  const byClass = (name: string) => layout.overlays.find((o) => o.className.includes(name))!;
  const close = (actual: number, expected: number) => expect(Math.abs(actual - expected)).toBeLessThan(0.01);
  close(byClass('pet-overlay-sunglasses-cool').left, 0.31);
  close(byClass('pet-overlay-sunglasses-cool').top, 0.35);
  close(byClass('pet-overlay-sunglasses-cool').width, 0.38);
  close(byClass('pet-overlay-hat-beanie').left, 0.29);
  close(byClass('pet-overlay-hat-beanie').top, 0.086);
  close(byClass('pet-overlay-hat-beanie').width, 0.42);
  close(byClass('pet-overlay-scarf-cozy').left, 0.275);
  close(byClass('pet-overlay-scarf-cozy').top, 0.655);
  close(byClass('pet-overlay-scarf-cozy').width, 0.45);
  close(byClass('pet-overlay-shoes').left, 0.3);
  close(byClass('pet-overlay-shoes').width, 0.4);
  close(byClass('pet-overlay-shoes').bottom, 1.01);
});

test('shop categories exist and switching changes visible items', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 10;
  });

  await page.getByTestId('open-catalog').click();
  // Default category is room items.
  await expect(page.getByTestId('catalog-sofa')).toBeVisible();
  await expect(page.getByTestId('catalog-action-cookies')).not.toBeVisible();
  const shopLayout = await page.evaluate(() => {
    const rail = document.querySelector<HTMLElement>('[data-testid="catalog-category-rail"]')!;
    const list = document.querySelector<HTMLElement>('[data-testid="catalog-list"]')!;
    const railBox = rail.getBoundingClientRect();
    const listBox = list.getBoundingClientRect();
    const railStyle = getComputedStyle(rail);
    const listStyle = getComputedStyle(list);
    return {
      railBottom: railBox.bottom,
      listTop: listBox.top,
      flexWrap: railStyle.flexWrap,
      overflowX: railStyle.overflowX,
      display: listStyle.display,
      overflowY: listStyle.overflowY,
      columns: listStyle.gridTemplateColumns.split(' ').filter(Boolean).length,
    };
  });
  expect(shopLayout.railBottom).toBeLessThanOrEqual(shopLayout.listTop + 1);
  expect(shopLayout.flexWrap).toBe('nowrap');
  expect(shopLayout.overflowX).toBe('auto');
  expect(shopLayout.display).toBe('grid');
  expect(shopLayout.overflowY).toBe('auto');
  expect(shopLayout.columns).toBeGreaterThanOrEqual(2);

  // Switch to snacks: cookies card appears, room items disappear.
  await page.getByTestId('catalog-category-snacks').click();
  await expect(page.getByTestId('catalog-action-cookies')).toBeVisible();
  await expect(page.getByTestId('catalog-sofa')).not.toBeVisible();

  // Outfits are sold in the closet only, so the shop has no outfit category.
  await expect(page.getByTestId('catalog-category-outfit')).toHaveCount(0);
  await expect(page.getByTestId('catalog-sunglasses-cool')).toHaveCount(0);

  await page.getByTestId('leave-catalog').click();
});

test('the shop eggs category disables an egg while another egg waits', async ({ page }) => {
  await startWithSave(page, (save) => {
    save.coins = 6;
  });

  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-category-eggs').click();
  // Every priced egg stays listed, including the starter's own animal; all are
  // busy-disabled while the Starter Egg waits.
  await expect(page.getByTestId('catalog-egg-kitten')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-capybara')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-reindeer')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-reindeer')).toContainText('Rentier');
  await expect(page.getByTestId('catalog-egg-reindeer')).toContainText('🪙 5');
  await expect(page.getByTestId('catalog-egg-zebra')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-zebra')).toContainText('Zebra');
  await expect(page.getByTestId('catalog-egg-zebra')).toContainText('🪙 5');
  await expect(page.getByTestId('catalog-egg-sloth')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-sloth')).toContainText('Faultier');
  await expect(page.getByTestId('catalog-egg-sloth')).toContainText('🪙 5');
  await expect(page.getByTestId('catalog-egg-turtle')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-turtle')).toContainText('Schildkröte');
  await expect(page.getByTestId('catalog-egg-turtle')).toContainText('🪙 5');
  await expect(page.getByTestId('catalog-action-egg-kitten')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-kitten')).toHaveText('Immer nur ein Ei auf einmal!');
  await expect(page.getByTestId('catalog-action-egg-capybara')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-capybara')).toHaveText('Immer nur ein Ei auf einmal!');
  await expect(page.getByTestId('catalog-action-egg-reindeer')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-reindeer')).toHaveText('Immer nur ein Ei auf einmal!');
  await expect(page.getByTestId('catalog-action-egg-zebra')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-zebra')).toHaveText('Immer nur ein Ei auf einmal!');
  await expect(page.getByTestId('catalog-action-egg-sloth')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-sloth')).toHaveText('Immer nur ein Ei auf einmal!');
  await expect(page.getByTestId('catalog-action-egg-turtle')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-turtle')).toHaveText('Immer nur ein Ei auf einmal!');
  await page.getByTestId('leave-catalog').click();
});

test('a grown pet player can buy the capybara egg for 5 coins', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 6;
  });

  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-category-eggs').click();
  await expect(page.getByTestId('catalog-action-egg-capybara')).toContainText('Kaufen');
  await page.getByTestId('catalog-action-egg-capybara').click();
  await expect(page.locator('.coins')).toHaveText('🪙 1');
  // The bought animal stays listed and every egg is disabled while the
  // capybara egg waits.
  await expect(page.getByTestId('catalog-egg-capybara')).toBeVisible();
  await expect(page.getByTestId('catalog-action-egg-capybara')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-capybara')).toHaveText('Immer nur ein Ei auf einmal!');
  await expect(page.getByTestId('catalog-egg-reindeer')).toBeVisible();
  await expect(page.getByTestId('catalog-action-egg-reindeer')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-reindeer')).toHaveText('Immer nur ein Ei auf einmal!');
  await expect(page.getByTestId('catalog-egg-zebra')).toBeVisible();
  await expect(page.getByTestId('catalog-action-egg-zebra')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-zebra')).toHaveText('Immer nur ein Ei auf einmal!');
  await expect(page.getByTestId('catalog-egg-sloth')).toBeVisible();
  await expect(page.getByTestId('catalog-action-egg-sloth')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-sloth')).toHaveText('Immer nur ein Ei auf einmal!');
  await expect(page.getByTestId('catalog-egg-turtle')).toBeVisible();
  await expect(page.getByTestId('catalog-action-egg-turtle')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-turtle')).toHaveText('Immer nur ein Ei auf einmal!');
  await expect(page.getByTestId('catalog-eggs-empty')).toHaveCount(0);
  await page.getByTestId('leave-catalog').click();

  const egg = page.getByTestId('egg');
  await expect(egg.locator('#cy-shell')).toHaveCount(1);
});

test('an egg cannot be bought without enough coins', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 4;
  });

  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-category-eggs').click();
  await expect(page.getByTestId('catalog-action-egg-capybara')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-capybara')).toHaveCount(0);
  await expect(page.getByTestId('catalog-egg-reindeer')).toBeVisible();
  await expect(page.getByTestId('catalog-action-egg-reindeer')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-reindeer')).toHaveCount(0);
  await expect(page.getByTestId('catalog-egg-zebra')).toBeVisible();
  await expect(page.getByTestId('catalog-action-egg-zebra')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-zebra')).toHaveCount(0);
  await expect(page.getByTestId('catalog-egg-sloth')).toBeVisible();
  await expect(page.getByTestId('catalog-action-egg-sloth')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-sloth')).toHaveCount(0);
  await expect(page.getByTestId('catalog-egg-turtle')).toBeVisible();
  await expect(page.getByTestId('catalog-action-egg-turtle')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-turtle')).toHaveCount(0);
  await page.getByTestId('leave-catalog').click();
});

test('the shop eggs category shows a neutral message when no eggs are priced', async ({ page }) => {
  await routeConfig(page, (config) => {
    for (const definition of config.pets.list) delete definition.eggPrice;
  });
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 10;
  });

  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-category-eggs').click();
  await expect(page.getByTestId('catalog-eggs-empty')).toHaveText('Keine Eier im Angebot.');
  await expect(page.getByTestId('catalog-eggs-empty')).not.toContainText('alle Haustiere');
  await expect(page.locator('[data-testid^="catalog-egg-"]')).toHaveCount(0);
  await page.getByTestId('leave-catalog').click();
});

test('a bought capybara egg hatches and grows up beside the kitten', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.egg = { tapCountRange: [2, 2] };
  config.baby = { feedCountRange: [2, 2] };
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));

  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 5;
  });

  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-category-eggs').click();
  await page.getByTestId('catalog-action-egg-capybara').click();
  await page.getByTestId('leave-catalog').click();

  const egg = page.getByTestId('egg');
  await expect(egg.locator('#cy-shell')).toHaveCount(1);
  // The kitten stays grown and keeps wandering beside the new egg.
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();

  await egg.click();
  await expect(egg).toHaveAttribute('data-cracks', '1');
  await page.waitForTimeout(1100); // taps less than a second apart are ignored
  const capybaraNames: string[] = config.pets.list.find(
    (pet: { id: string }) => pet.id === 'capybara',
  ).defaultNames;
  const prompt = captureNextPrompt(page, (dialog) => {
    void dialog.accept('   '); // blank keeps the suggested default
  });
  await egg.click();

  const hatchling = page.getByTestId('hatchling');
  await expect(hatchling).toHaveAttribute('data-pet', 'capybara');
  await expect(hatchling.locator('svg #capybara-hatch-shell')).toHaveCount(1);
  expect(prompt.message).toBe('Wie soll dein Haustier heißen?');
  expect(capybaraNames).toContain(prompt.defaultValue);
  await expect.poll(() => savedPetName(page, 'capybara')).toBe(prompt.defaultValue.toLowerCase());
  await feedHatchling(page);

  const capybara = page.locator('[data-testid="pet"][data-pet="capybara"]');
  await expect(capybara).toBeVisible({ timeout: 8000 });
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.getByTestId('pet')).toHaveCount(2);
  // Each Pet renders its own sprite, not the other's.
  await expect(capybara.locator('.pet svg #cy-iris')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"] .pet svg #iris')).toHaveCount(1);
  // Names are no longer drawn over the Wardrobe; each Pet's name shows in its Closet.
  await expect(page.getByTestId('pet-name')).toHaveCount(0);
  await openCloset(page, 'capybara');
  await expect(page.locator('.dialog-title')).toHaveText(prompt.defaultValue);
  await page.getByTestId('leave-closet').click();

  await page.reload();
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await openCloset(page, 'capybara');
  await expect(page.locator('.dialog-title')).toHaveText(prompt.defaultValue);
  await page.getByTestId('leave-closet').click();
});

test('a bought reindeer egg hatches, grows up, and gets its own outfit beside the kitten and capybara', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.egg = { tapCountRange: [2, 2] };
  config.baby = { feedCountRange: [2, 2] };
  // Keep the Pets still so the reload check can compare the exact saved position.
  config.pet.wanderSpeed = 0;
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));
  const reindeerDefinition: PetDefinition = config.pets.list.find(
    (pet: PetDefinition) => pet.id === 'reindeer',
  );

  await startWithSave(page, (save) => {
    const pets = save.pets as SavedPet[];
    const kitten = pets[0];
    kitten.stage = 'grown';
    kitten.name = 'Mimi';
    pets.push({
      ...kitten,
      id: 'pet-2',
      definitionId: 'capybara',
      name: 'Mocha',
      position: { x: -20, y: 82 },
      ownedOutfits: [],
      equippedOutfits: [],
    });
    save.coins = 8;
  });

  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-category-eggs').click();
  // Every priced egg stays listed, including the already owned kitten and capybara.
  await expect(page.getByTestId('catalog-egg-kitten')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-capybara')).toBeVisible();
  const reindeerCard = page.getByTestId('catalog-egg-reindeer');
  await expect(reindeerCard).toBeVisible();
  await expect(reindeerCard).toContainText('Rentier');
  await expect(reindeerCard).toContainText('🪙 5');
  await expect(reindeerCard.locator('img')).toHaveAttribute('src', reindeerDefinition.assets.egg);
  await page.getByTestId('catalog-action-egg-reindeer').click();
  // The egg costs 5 coins; the reindeer card remains listed and busy while it waits.
  await expect(page.locator('.coins')).toHaveText('🪙 3');
  await expect(page.getByTestId('catalog-egg-reindeer')).toBeVisible();
  await expect(page.getByTestId('catalog-action-egg-reindeer')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-reindeer')).toHaveText('Immer nur ein Ei auf einmal!');
  await expect(page.getByTestId('catalog-egg-zebra')).toBeVisible();
  await expect(page.getByTestId('catalog-eggs-empty')).toHaveCount(0);
  await page.getByTestId('leave-catalog').click();

  const egg = page.getByTestId('egg');
  await expect(egg.locator('#rd-egg-shell')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();

  await egg.click();
  await expect(egg).toHaveAttribute('data-cracks', '1');
  await page.waitForTimeout(1100); // taps less than a second apart are ignored
  const reindeerChosenName = 'Rudolph';
  const prompt = captureNextPrompt(page, (dialog) => {
    void dialog.accept(reindeerChosenName);
  });
  await egg.click();
  expect(prompt.message).toBe('Wie soll dein Haustier heißen?');
  expect(reindeerDefinition.defaultNames).toContain(prompt.defaultValue);
  await expect.poll(() => savedPetName(page, 'reindeer')).toBe('rudolph');

  const hatchling = page.getByTestId('hatchling');
  await expect(hatchling).toHaveAttribute('data-pet', 'reindeer');
  await expect(hatchling.locator('svg #rd-hatch-shell')).toHaveCount(1);
  await feedHatchling(page);

  const reindeer = page.locator('[data-testid="pet"][data-pet="reindeer"]');
  await expect(reindeer).toBeVisible({ timeout: 8000 });
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();
  await expect(page.getByTestId('pet')).toHaveCount(3);
  // Each Pet renders its own sprite, not another Pet's.
  await expect(reindeer.locator('.pet svg #rd-iris')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"] .pet svg #iris')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"] .pet svg #cy-iris')).toHaveCount(1);
  // Names are not drawn over the Wardrobe; each Pet's name shows in its Closet.
  await expect(page.getByTestId('pet-name')).toHaveCount(0);

  // The reindeer's own Closet opens from the Wardrobe with the name chosen at hatch, and outfits stay per Pet.
  await openCloset(page, 'reindeer');
  await expect(page.locator('.dialog-title')).toHaveText(reindeerChosenName);
  await expect(page.locator('.closet-pet svg #rd-iris')).toHaveCount(1);
  await expect(page.getByTestId('closet-action-sunglasses-cool')).toHaveText('Kaufen 🪙 2');
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await expect(page.locator('.coins')).toHaveText('🪙 1');
  await expect(page.getByTestId('closet-action-sunglasses-cool')).toHaveText('Anziehen');
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await expect(page.getByTestId('wearing-sunglasses-cool')).toBeVisible();
  await page.getByTestId('leave-closet').click();
  await expect(page.locator('[data-testid="pet"][data-pet="reindeer"] .pet-overlay-sunglasses-cool')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"] .pet-overlay-sunglasses-cool')).toHaveCount(0);
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"] .pet-overlay-sunglasses-cool')).toHaveCount(0);

  // Park the reindeer at a known floor position and confirm the save records it.
  await dragPetToCqw(page, 'reindeer', -10, 82);
  const positionBeforeReload = await page.evaluate(() => {
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    return helpers.petRoomPosition('reindeer');
  });
  expect(positionBeforeReload.xCqw).toBeCloseTo(-10, 1);
  expect(positionBeforeReload.yPercent).toBeCloseTo(82, 1);
  const savedPosition = await page.evaluate((key) => {
    const save = JSON.parse(localStorage.getItem(key)!);
    const savedReindeer = save.pets.find(
      (pet: { definitionId: string }) => pet.definitionId === 'reindeer',
    );
    return savedReindeer.position;
  }, SAVE_KEY);
  expect(savedPosition.x).toBeCloseTo(positionBeforeReload.xCqw, 2);
  expect(savedPosition.y).toBeCloseTo(positionBeforeReload.yPercent, 2);

  // All three Pets keep their names, outfits, and the reindeer's position after a reload.
  await page.reload();
  const reloadedReindeer = page.locator('[data-testid="pet"][data-pet="reindeer"]');
  await expect(reloadedReindeer).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();
  await expect(reloadedReindeer.locator('.pet-overlay-sunglasses-cool')).toBeVisible();
  await expect(page.getByTestId('pet-name')).toHaveCount(0);
  await expect.poll(() => savedPetName(page, 'reindeer')).toBe('rudolph');
  await expect(page.locator('.coins')).toHaveText('🪙 1');
  const positionAfterReload = await page.evaluate(() => {
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    return helpers.petRoomPosition('reindeer');
  });
  expect(positionAfterReload.xCqw).toBeCloseTo(positionBeforeReload.xCqw, 1);
  expect(positionAfterReload.yPercent).toBeCloseTo(positionBeforeReload.yPercent, 1);
  await openCloset(page, 'reindeer');
  await expect(page.locator('.dialog-title')).toHaveText(reindeerChosenName);
  await page.getByTestId('leave-closet').click();
});

test('a bought zebra egg hatches, grows up, and gets its own outfit beside the other pets', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.egg = { tapCountRange: [2, 2] };
  config.baby = { feedCountRange: [2, 2] };
  // Keep the Pets still so the reload check can compare the exact saved position.
  config.pet.wanderSpeed = 0;
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));
  const zebraDefinition: PetDefinition = config.pets.list.find(
    (pet: PetDefinition) => pet.id === 'zebra',
  );

  await startWithSave(page, (save) => {
    const pets = save.pets as SavedPet[];
    const kitten = pets[0];
    kitten.stage = 'grown';
    kitten.name = 'Mimi';
    pets.push(
      {
        ...kitten,
        id: 'pet-2',
        definitionId: 'capybara',
        name: 'Mocha',
        coat: { palette: 'golden', pattern: 'plain', fur: 'golden', belly: 'golden', markings: 'golden' },
        position: { x: -20, y: 82 },
        ownedOutfits: [],
        equippedOutfits: [],
      },
      {
        ...kitten,
        id: 'pet-3',
        definitionId: 'reindeer',
        name: 'Maple',
        coat: { palette: 'fawn', pattern: 'plain', fur: 'fawn', belly: 'fawn', markings: 'fawn' },
        position: { x: 20, y: 78 },
        ownedOutfits: [],
        equippedOutfits: [],
      },
    );
    save.coins = 8;
  });

  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-category-eggs').click();
  // All six priced eggs stay listed even though three animals are already owned.
  await expect(page.getByTestId('catalog-egg-kitten')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-capybara')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-reindeer')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-zebra')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-sloth')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-turtle')).toBeVisible();
  const zebraCard = page.getByTestId('catalog-egg-zebra');
  await expect(zebraCard).toBeVisible();
  await expect(zebraCard).toContainText('Zebra');
  await expect(zebraCard).toContainText('🪙 5');
  await expect(zebraCard.locator('img')).toHaveAttribute('src', zebraDefinition.assets.egg);
  await page.getByTestId('catalog-action-egg-zebra').click();
  // The egg costs 5 coins; all cards remain and the waiting zebra egg has the busy hint.
  await expect(page.locator('.coins')).toHaveText('🪙 3');
  await expect(page.getByTestId('catalog-egg-zebra')).toBeVisible();
  await expect(page.getByTestId('catalog-action-egg-zebra')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-zebra')).toHaveText('Immer nur ein Ei auf einmal!');
  await expect(page.getByTestId('catalog-eggs-empty')).toHaveCount(0);
  await page.getByTestId('leave-catalog').click();

  const egg = page.getByTestId('egg');
  await expect(egg.locator('#zb-egg-shell')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="reindeer"]')).toBeVisible();

  await egg.click();
  await expect(egg).toHaveAttribute('data-cracks', '1');
  await page.waitForTimeout(1100); // taps less than a second apart are ignored
  const zebraChosenName = 'Zebedee';
  const prompt = captureNextPrompt(page, (dialog) => {
    void dialog.accept(zebraChosenName);
  });
  await egg.click();
  expect(prompt.message).toBe('Wie soll dein Haustier heißen?');
  expect(zebraDefinition.defaultNames).toContain(prompt.defaultValue);
  await expect.poll(() => savedPetName(page, 'zebra')).toBe('zebedee');

  const hatchling = page.getByTestId('hatchling');
  await expect(hatchling).toHaveAttribute('data-pet', 'zebra');
  await expect(hatchling.locator('svg #zb-hatch-shell')).toHaveCount(1);
  await feedHatchling(page);

  const zebra = page.locator('[data-testid="pet"][data-pet="zebra"]');
  await expect(zebra).toBeVisible({ timeout: 8000 });
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="reindeer"]')).toBeVisible();
  await expect(page.getByTestId('pet')).toHaveCount(4);
  // Each Pet renders its own sprite, not another Pet's.
  await expect(zebra.locator('.pet svg #zb-iris')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"] .pet svg #iris')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"] .pet svg #cy-iris')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="reindeer"] .pet svg #rd-iris')).toHaveCount(1);
  // The zebra's coat is drawn from its own definition's palettes and patterns.
  expect(zebraDefinition.palettes).toContain(await zebra.getAttribute('data-palette'));
  expect(zebraDefinition.patterns).toContain(await zebra.getAttribute('data-pattern'));
  // Names are not drawn over the Wardrobe; each Pet's name shows in its Closet.
  await expect(page.getByTestId('pet-name')).toHaveCount(0);

  // The zebra's own Closet opens from the Wardrobe with the name chosen at hatch, and outfits stay per Pet.
  await openCloset(page, 'zebra');
  await expect(page.locator('.dialog-title')).toHaveText(zebraChosenName);
  await expect(page.locator('.closet-pet svg #zb-iris')).toHaveCount(1);
  await expect(page.getByTestId('closet-action-sunglasses-cool')).toHaveText('Kaufen 🪙 2');
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await expect(page.locator('.coins')).toHaveText('🪙 1');
  await expect(page.getByTestId('closet-action-sunglasses-cool')).toHaveText('Anziehen');
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await expect(page.getByTestId('wearing-sunglasses-cool')).toBeVisible();
  await page.getByTestId('leave-closet').click();
  await expect(page.locator('[data-testid="pet"][data-pet="zebra"] .pet-overlay-sunglasses-cool')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"] .pet-overlay-sunglasses-cool')).toHaveCount(0);
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"] .pet-overlay-sunglasses-cool')).toHaveCount(0);
  await expect(page.locator('[data-testid="pet"][data-pet="reindeer"] .pet-overlay-sunglasses-cool')).toHaveCount(0);

  // Park the zebra at a known floor position and confirm the save records it.
  await dragPetToCqw(page, 'zebra', -10, 82);
  const positionBeforeReload = await page.evaluate(() => {
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    return helpers.petRoomPosition('zebra');
  });
  expect(positionBeforeReload.xCqw).toBeCloseTo(-10, 1);
  expect(positionBeforeReload.yPercent).toBeCloseTo(82, 1);
  const savedPosition = await page.evaluate((key) => {
    const save = JSON.parse(localStorage.getItem(key)!);
    const savedZebra = save.pets.find(
      (pet: { definitionId: string }) => pet.definitionId === 'zebra',
    );
    return savedZebra.position;
  }, SAVE_KEY);
  expect(savedPosition.x).toBeCloseTo(positionBeforeReload.xCqw, 2);
  expect(savedPosition.y).toBeCloseTo(positionBeforeReload.yPercent, 2);

  // All four Pets keep their names, outfits, and the zebra's position after a reload.
  await page.reload();
  const reloadedZebra = page.locator('[data-testid="pet"][data-pet="zebra"]');
  await expect(reloadedZebra).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="reindeer"]')).toBeVisible();
  await expect(reloadedZebra.locator('.pet-overlay-sunglasses-cool')).toBeVisible();
  await expect(page.getByTestId('pet-name')).toHaveCount(0);
  await expect.poll(() => savedPetName(page, 'zebra')).toBe('zebedee');
  await expect(page.locator('.coins')).toHaveText('🪙 1');
  const positionAfterReload = await page.evaluate(() => {
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    return helpers.petRoomPosition('zebra');
  });
  expect(positionAfterReload.xCqw).toBeCloseTo(positionBeforeReload.xCqw, 1);
  expect(positionAfterReload.yPercent).toBeCloseTo(positionBeforeReload.yPercent, 1);
  await openCloset(page, 'zebra');
  await expect(page.locator('.dialog-title')).toHaveText(zebraChosenName);
  await page.getByTestId('leave-closet').click();
});

test('a bought sloth egg hatches, grows up, and gets its own outfit beside the other pets', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.egg = { tapCountRange: [2, 2] };
  config.baby = { feedCountRange: [2, 2] };
  // Keep the Pets still so the reload check can compare the exact saved position.
  config.pet.wanderSpeed = 0;
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));
  const slothDefinition: PetDefinition = config.pets.list.find(
    (pet: PetDefinition) => pet.id === 'sloth',
  );

  await startWithSave(page, (save) => {
    const pets = save.pets as SavedPet[];
    const kitten = pets[0];
    kitten.stage = 'grown';
    kitten.name = 'Mimi';
    pets.push(
      {
        ...kitten,
        id: 'pet-2',
        definitionId: 'capybara',
        name: 'Mocha',
        coat: { palette: 'golden', pattern: 'plain', fur: 'golden', belly: 'golden', markings: 'golden' },
        position: { x: -20, y: 82 },
        ownedOutfits: [],
        equippedOutfits: [],
      },
      {
        ...kitten,
        id: 'pet-3',
        definitionId: 'reindeer',
        name: 'Maple',
        coat: { palette: 'fawn', pattern: 'plain', fur: 'fawn', belly: 'fawn', markings: 'fawn' },
        position: { x: 20, y: 78 },
        ownedOutfits: [],
        equippedOutfits: [],
      },
      {
        ...kitten,
        id: 'pet-4',
        definitionId: 'zebra',
        name: 'Ziggy',
        coat: { palette: 'snow', pattern: 'plain', fur: 'snow', belly: 'snow', markings: 'snow' },
        position: { x: 40, y: 74 },
        ownedOutfits: [],
        equippedOutfits: [],
      },
    );
    save.coins = 10;
  });

  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-category-eggs').click();
  // All six priced eggs stay listed even though four animals are already owned.
  await expect(page.getByTestId('catalog-egg-kitten')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-capybara')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-reindeer')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-zebra')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-sloth')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-turtle')).toBeVisible();
  const slothCard = page.getByTestId('catalog-egg-sloth');
  await expect(slothCard).toBeVisible();
  await expect(slothCard).toContainText('Faultier');
  await expect(slothCard).toContainText('🪙 5');
  await expect(slothCard.locator('img')).toHaveAttribute('src', slothDefinition.assets.egg);
  await page.getByTestId('catalog-action-egg-sloth').click();
  // The egg costs 5 coins; all cards remain and the waiting sloth egg has the busy hint.
  await expect(page.locator('.coins')).toHaveText('🪙 5');
  await expect(page.getByTestId('catalog-egg-sloth')).toBeVisible();
  await expect(page.getByTestId('catalog-action-egg-sloth')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-sloth')).toHaveText('Immer nur ein Ei auf einmal!');
  await expect(page.getByTestId('catalog-eggs-empty')).toHaveCount(0);
  await page.getByTestId('leave-catalog').click();

  const egg = page.getByTestId('egg');
  await expect(egg.locator('#sl-egg-shell')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="reindeer"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="zebra"]')).toBeVisible();

  await egg.click();
  await expect(egg).toHaveAttribute('data-cracks', '1');
  await page.waitForTimeout(1100); // taps less than a second apart are ignored
  const slothChosenName = 'Dozer';
  const prompt = captureNextPrompt(page, (dialog) => {
    void dialog.accept(slothChosenName);
  });
  await egg.click();
  expect(prompt.message).toBe('Wie soll dein Haustier heißen?');
  expect(slothDefinition.defaultNames).toContain(prompt.defaultValue);
  await expect.poll(() => savedPetName(page, 'sloth')).toBe('dozer');

  const hatchling = page.getByTestId('hatchling');
  await expect(hatchling).toHaveAttribute('data-pet', 'sloth');
  await expect(hatchling.locator('svg #sl-hatch-shell')).toHaveCount(1);
  await feedHatchling(page);

  const sloth = page.locator('[data-testid="pet"][data-pet="sloth"]');
  await expect(sloth).toBeVisible({ timeout: 8000 });
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="reindeer"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="zebra"]')).toBeVisible();
  await expect(page.getByTestId('pet')).toHaveCount(5);
  // Each Pet renders its own sprite, not another Pet's.
  await expect(sloth.locator('.pet svg #sl-iris')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"] .pet svg #iris')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"] .pet svg #cy-iris')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="reindeer"] .pet svg #rd-iris')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="zebra"] .pet svg #zb-iris')).toHaveCount(1);
  // The sloth's coat is drawn from its own definition's palettes and patterns.
  expect(slothDefinition.palettes).toContain(await sloth.getAttribute('data-palette'));
  expect(slothDefinition.patterns).toContain(await sloth.getAttribute('data-pattern'));
  // Names are not drawn over the Wardrobe; each Pet's name shows in its Closet.
  await expect(page.getByTestId('pet-name')).toHaveCount(0);

  // The sloth's own Closet opens from the Wardrobe with the name chosen at hatch, and outfits stay per Pet.
  await openCloset(page, 'sloth');
  await expect(page.locator('.dialog-title')).toHaveText(slothChosenName);
  await expect(page.locator('.closet-pet svg #sl-iris')).toHaveCount(1);
  await expect(page.getByTestId('closet-action-sunglasses-cool')).toHaveText('Kaufen 🪙 2');
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await expect(page.locator('.coins')).toHaveText('🪙 3');
  await expect(page.getByTestId('closet-action-sunglasses-cool')).toHaveText('Anziehen');
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await expect(page.getByTestId('wearing-sunglasses-cool')).toBeVisible();
  await page.getByTestId('leave-closet').click();
  await expect(page.locator('[data-testid="pet"][data-pet="sloth"] .pet-overlay-sunglasses-cool')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"] .pet-overlay-sunglasses-cool')).toHaveCount(0);
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"] .pet-overlay-sunglasses-cool')).toHaveCount(0);
  await expect(page.locator('[data-testid="pet"][data-pet="reindeer"] .pet-overlay-sunglasses-cool')).toHaveCount(0);
  await expect(page.locator('[data-testid="pet"][data-pet="zebra"] .pet-overlay-sunglasses-cool')).toHaveCount(0);

  // Park the sloth at a known floor position and confirm the save records it.
  await dragPetToCqw(page, 'sloth', -10, 82);
  const positionBeforeReload = await page.evaluate(() => {
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    return helpers.petRoomPosition('sloth');
  });
  expect(positionBeforeReload.xCqw).toBeCloseTo(-10, 1);
  expect(positionBeforeReload.yPercent).toBeCloseTo(82, 1);
  const savedPosition = await page.evaluate((key) => {
    const save = JSON.parse(localStorage.getItem(key)!);
    const savedSloth = save.pets.find(
      (pet: { definitionId: string }) => pet.definitionId === 'sloth',
    );
    return savedSloth.position;
  }, SAVE_KEY);
  expect(savedPosition.x).toBeCloseTo(positionBeforeReload.xCqw, 2);
  expect(savedPosition.y).toBeCloseTo(positionBeforeReload.yPercent, 2);

  // All five Pets keep their names, outfits, and the sloth's position after a reload.
  await page.reload();
  const reloadedSloth = page.locator('[data-testid="pet"][data-pet="sloth"]');
  await expect(reloadedSloth).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="reindeer"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="zebra"]')).toBeVisible();
  await expect(reloadedSloth.locator('.pet-overlay-sunglasses-cool')).toBeVisible();
  await expect(page.getByTestId('pet-name')).toHaveCount(0);
  await expect.poll(() => savedPetName(page, 'sloth')).toBe('dozer');
  await expect(page.locator('.coins')).toHaveText('🪙 3');
  const positionAfterReload = await page.evaluate(() => {
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    return helpers.petRoomPosition('sloth');
  });
  expect(positionAfterReload.xCqw).toBeCloseTo(positionBeforeReload.xCqw, 1);
  expect(positionAfterReload.yPercent).toBeCloseTo(positionBeforeReload.yPercent, 1);
  await openCloset(page, 'sloth');
  await expect(page.locator('.dialog-title')).toHaveText(slothChosenName);
  await page.getByTestId('leave-closet').click();
});

test('a bought turtle egg hatches, grows up, and gets its own outfit beside the other pets', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.egg = { tapCountRange: [2, 2] };
  config.baby = { feedCountRange: [2, 2] };
  // Keep the Pets still so the reload check can compare the exact saved position.
  config.pet.wanderSpeed = 0;
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));
  const turtleDefinition: PetDefinition = config.pets.list.find(
    (pet: PetDefinition) => pet.id === 'turtle',
  );

  await startWithSave(page, (save) => {
    const pets = save.pets as SavedPet[];
    const kitten = pets[0];
    kitten.stage = 'grown';
    kitten.name = 'Mimi';
    pets.push(
      {
        ...kitten,
        id: 'pet-2',
        definitionId: 'capybara',
        name: 'Mocha',
        coat: { palette: 'golden', pattern: 'plain', fur: 'golden', belly: 'golden', markings: 'golden' },
        position: { x: -20, y: 82 },
        ownedOutfits: [],
        equippedOutfits: [],
      },
      {
        ...kitten,
        id: 'pet-3',
        definitionId: 'reindeer',
        name: 'Maple',
        coat: { palette: 'fawn', pattern: 'plain', fur: 'fawn', belly: 'fawn', markings: 'fawn' },
        position: { x: 20, y: 78 },
        ownedOutfits: [],
        equippedOutfits: [],
      },
      {
        ...kitten,
        id: 'pet-4',
        definitionId: 'zebra',
        name: 'Ziggy',
        coat: { palette: 'snow', pattern: 'plain', fur: 'snow', belly: 'snow', markings: 'snow' },
        position: { x: 40, y: 74 },
        ownedOutfits: [],
        equippedOutfits: [],
      },
      {
        ...kitten,
        id: 'pet-5',
        definitionId: 'sloth',
        name: 'Dozer',
        coat: { palette: 'honey', pattern: 'plain', fur: 'honey', belly: 'honey', markings: 'honey' },
        position: { x: 60, y: 70 },
        ownedOutfits: [],
        equippedOutfits: [],
      },
    );
    save.coins = 10;
  });

  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-category-eggs').click();
  // All six priced eggs stay listed even though five animals are already owned.
  await expect(page.getByTestId('catalog-egg-kitten')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-capybara')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-reindeer')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-zebra')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-sloth')).toBeVisible();
  const turtleCard = page.getByTestId('catalog-egg-turtle');
  await expect(turtleCard).toBeVisible();
  await expect(turtleCard).toContainText('Schildkröte');
  await expect(turtleCard).toContainText('🪙 5');
  await expect(turtleCard.locator('img')).toHaveAttribute('src', turtleDefinition.assets.egg);
  await page.getByTestId('catalog-action-egg-turtle').click();
  // The egg costs 5 coins; all cards remain and the waiting turtle egg has the busy hint.
  await expect(page.locator('.coins')).toHaveText('🪙 5');
  await expect(page.getByTestId('catalog-egg-turtle')).toBeVisible();
  await expect(page.getByTestId('catalog-action-egg-turtle')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-turtle')).toHaveText('Immer nur ein Ei auf einmal!');
  await expect(page.getByTestId('catalog-eggs-empty')).toHaveCount(0);
  await page.getByTestId('leave-catalog').click();

  const egg = page.getByTestId('egg');
  await expect(egg.locator('#tr-egg-shell')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="reindeer"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="zebra"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="sloth"]')).toBeVisible();

  await egg.click();
  await expect(egg).toHaveAttribute('data-cracks', '1');
  await page.waitForTimeout(1100); // taps less than a second apart are ignored
  const turtleChosenName = 'Shelly';
  const prompt = captureNextPrompt(page, (dialog) => {
    void dialog.accept(turtleChosenName);
  });
  await egg.click();
  expect(prompt.message).toBe('Wie soll dein Haustier heißen?');
  expect(turtleDefinition.defaultNames).toContain(prompt.defaultValue);
  await expect.poll(() => savedPetName(page, 'turtle')).toBe('shelly');

  const hatchling = page.getByTestId('hatchling');
  await expect(hatchling).toHaveAttribute('data-pet', 'turtle');
  await expect(hatchling.locator('svg #tr-hatch-shell')).toHaveCount(1);
  await feedHatchling(page);

  const turtle = page.locator('[data-testid="pet"][data-pet="turtle"]');
  await expect(turtle).toBeVisible({ timeout: 8000 });
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="reindeer"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="zebra"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="sloth"]')).toBeVisible();
  await expect(page.getByTestId('pet')).toHaveCount(6);
  // Each Pet renders its own sprite, not another Pet's.
  await expect(turtle.locator('.pet svg #tr-iris')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"] .pet svg #iris')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"] .pet svg #cy-iris')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="reindeer"] .pet svg #rd-iris')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="zebra"] .pet svg #zb-iris')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="sloth"] .pet svg #sl-iris')).toHaveCount(1);
  // The turtle's coat is drawn from its own definition's palettes and patterns.
  expect(turtleDefinition.palettes).toContain(await turtle.getAttribute('data-palette'));
  expect(turtleDefinition.patterns).toContain(await turtle.getAttribute('data-pattern'));
  // Names are not drawn over the Wardrobe; each Pet's name shows in its Closet.
  await expect(page.getByTestId('pet-name')).toHaveCount(0);

  // The turtle's own Closet opens from the Wardrobe with the name chosen at hatch, and outfits stay per Pet.
  await openCloset(page, 'turtle');
  await expect(page.locator('.dialog-title')).toHaveText(turtleChosenName);
  await expect(page.locator('.closet-pet svg #tr-iris')).toHaveCount(1);
  await expect(page.getByTestId('closet-action-sunglasses-cool')).toHaveText('Kaufen 🪙 2');
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await expect(page.locator('.coins')).toHaveText('🪙 3');
  await expect(page.getByTestId('closet-action-sunglasses-cool')).toHaveText('Anziehen');
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await expect(page.getByTestId('wearing-sunglasses-cool')).toBeVisible();
  await page.getByTestId('leave-closet').click();
  await expect(page.locator('[data-testid="pet"][data-pet="turtle"] .pet-overlay-sunglasses-cool')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"] .pet-overlay-sunglasses-cool')).toHaveCount(0);
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"] .pet-overlay-sunglasses-cool')).toHaveCount(0);
  await expect(page.locator('[data-testid="pet"][data-pet="reindeer"] .pet-overlay-sunglasses-cool')).toHaveCount(0);
  await expect(page.locator('[data-testid="pet"][data-pet="zebra"] .pet-overlay-sunglasses-cool')).toHaveCount(0);
  await expect(page.locator('[data-testid="pet"][data-pet="sloth"] .pet-overlay-sunglasses-cool')).toHaveCount(0);

  // Park the turtle at a known floor position and confirm the save records it.
  await dragPetToCqw(page, 'turtle', -10, 82);
  const positionBeforeReload = await page.evaluate(() => {
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    return helpers.petRoomPosition('turtle');
  });
  expect(positionBeforeReload.xCqw).toBeCloseTo(-10, 1);
  expect(positionBeforeReload.yPercent).toBeCloseTo(82, 1);
  const savedPosition = await page.evaluate((key) => {
    const save = JSON.parse(localStorage.getItem(key)!);
    const savedTurtle = save.pets.find(
      (pet: { definitionId: string }) => pet.definitionId === 'turtle',
    );
    return savedTurtle.position;
  }, SAVE_KEY);
  expect(savedPosition.x).toBeCloseTo(positionBeforeReload.xCqw, 2);
  expect(savedPosition.y).toBeCloseTo(positionBeforeReload.yPercent, 2);

  // All six Pets keep their names, outfits, and the turtle's position after a reload.
  await page.reload();
  const reloadedTurtle = page.locator('[data-testid="pet"][data-pet="turtle"]');
  await expect(reloadedTurtle).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="reindeer"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="zebra"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="sloth"]')).toBeVisible();
  await expect(reloadedTurtle.locator('.pet-overlay-sunglasses-cool')).toBeVisible();
  await expect(page.getByTestId('pet-name')).toHaveCount(0);
  await expect.poll(() => savedPetName(page, 'turtle')).toBe('shelly');
  await expect(page.locator('.coins')).toHaveText('🪙 3');
  const positionAfterReload = await page.evaluate(() => {
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    return helpers.petRoomPosition('turtle');
  });
  expect(positionAfterReload.xCqw).toBeCloseTo(positionBeforeReload.xCqw, 1);
  expect(positionAfterReload.yPercent).toBeCloseTo(positionBeforeReload.yPercent, 1);
  await openCloset(page, 'turtle');
  await expect(page.locator('.dialog-title')).toHaveText(turtleChosenName);
  await page.getByTestId('leave-closet').click();
});

test('closet categories exist and switching changes visible items', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 10;
  });

  await openCloset(page);
  // Default category is sunglasses.
  await expect(page.getByTestId('closet-action-sunglasses-cool')).toBeVisible();
  await expect(page.getByTestId('closet-action-hat-beanie')).not.toBeVisible();

  // Switch to hats.
  await page.getByTestId('closet-category-hats').click();
  await expect(page.getByTestId('closet-action-hat-beanie')).toBeVisible();
  await expect(page.getByTestId('closet-action-sunglasses-cool')).not.toBeVisible();

  // Switch to scarfs.
  await page.getByTestId('closet-category-scarfs').click();
  await expect(page.getByTestId('closet-action-scarf-cozy')).toBeVisible();
  await expect(page.getByTestId('closet-action-hat-beanie')).not.toBeVisible();

  // Buy and wear the scarf so its overlay shows after leaving.
  await page.getByTestId('closet-action-scarf-cozy').click();
  await page.getByTestId('closet-action-scarf-cozy').click();
  await expect(page.getByTestId('wearing-scarf-cozy')).toBeVisible();

  await page.getByTestId('leave-closet').click();
  await expect(page.locator('.pet-overlay-scarf-cozy')).toBeVisible();
});

test('dialog screens share the top-left arrow back button and fixed layout', async ({ page }) => {
  await routeConfig(page, freezePets);
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    startingPet(save).name = 'Mimi';
    save.ownedItems = ['makeup-mirror'];
    save.placedFurniture = ['rug', 'wardrobe', 'makeup-mirror'];
  });

  const room = page.locator('#room');
  const roomBox = (await room.boundingBox())!;
  const titleTops: number[] = [];

  async function expectDialogLayout(
    testId: string,
    title: string,
    backLabel = 'Zurück zum Zimmer',
  ): Promise<void> {
    const back = page.getByTestId(testId);
    await expect(back).toBeVisible();
    // Icon-only: no visible back text.
    await expect(back).toHaveText('');
    await expect(back).toHaveAttribute('aria-label', backLabel);
    await expect(back).toHaveAttribute('title', backLabel);

    const icon = back.locator('img');
    await expect(icon).toHaveAttribute('src', 'assets/icons/arrow-left.svg');
    const iconLoaded = await icon.evaluate(
      (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
    );
    expect(iconLoaded).toBe(true);

    // The button sits in the dialog's top-left corner.
    const backBox = (await back.boundingBox())!;
    expect(backBox.x).toBeGreaterThanOrEqual(roomBox.x);
    expect(backBox.y).toBeGreaterThanOrEqual(roomBox.y);
    expect(backBox.x).toBeLessThan(roomBox.x + roomBox.width / 4);
    expect(backBox.y).toBeLessThan(roomBox.y + roomBox.height / 4);

    // Every dialog shares the fixed header: back button, title, decorations.
    const heading = room.getByRole('heading', { name: title });
    await expect(heading).toBeVisible();
    const headingBox = (await heading.boundingBox())!;
    const backCenterY = backBox.y + backBox.height / 2;
    const headingCenterY = headingBox.y + headingBox.height / 2;
    expect(Math.abs(headingCenterY - backCenterY)).toBeLessThan(8);
    expect(headingBox.x).toBeGreaterThanOrEqual(backBox.x + backBox.width);
    titleTops.push(headingBox.y);

    const decorations = room.getByTestId('dialog-decorations');
    await expect(decorations).toBeVisible();
    await expect(decorations).toHaveAttribute('aria-hidden', 'true');
    expect((await decorations.textContent())?.trim().length).toBeGreaterThan(0);
    const decorationsBox = (await decorations.boundingBox())!;
    expect(decorationsBox.x + decorationsBox.width).toBeLessThanOrEqual(
      roomBox.x + roomBox.width,
    );
    expect(decorationsBox.y).toBeLessThan(roomBox.y + roomBox.height / 4);

    // The old bottom back button is gone: the icon button is the only control
    // named with the back label, and no such text is visible.
    await expect(page.getByRole('button', { name: backLabel })).toHaveCount(1);
    await expect(room).not.toContainText(backLabel);
  }

  await page.getByTestId('open-catalog').click();
  await expectDialogLayout('leave-catalog', 'Laden');
  await page.getByTestId('leave-catalog').click();
  await expect(page.getByTestId('placed-wardrobe')).toBeVisible();

  await openCloset(page);
  await expectDialogLayout('leave-closet', 'Mimi');
  await page.getByTestId('leave-closet').click();
  await expect(page.getByTestId('placed-wardrobe')).toBeVisible();

  await openMakeupMirror(page);
  await expectDialogLayout('leave-mirror', 'Mimis Schminkspiegel');
  await page.getByTestId('leave-mirror').click();
  await expect(page.getByTestId('placed-makeup-mirror')).toBeVisible();

  await openExchangeSettings(page);
  await page.getByTestId('exchange-send-action').click();
  await expectDialogLayout('leave-exchange', 'Haustier versenden', 'Zurück zu den Einstellungen');
  // The top-left back button returns to Settings where the send/receive actions live.
  await page.getByTestId('leave-exchange').click();
  await expect(page.getByTestId('settings-overlay')).toBeVisible();
  await expect(page.getByTestId('exchange-send-action')).toBeFocused();
  await page.getByTestId('leave-settings').click();
  await expect(page.getByTestId('placed-wardrobe')).toBeVisible();

  const minigames = [
    { random: 0.01, title: 'Finde die Spielzeugpaare!', sceneTestId: 'memory-grid' },
    { random: 0.5, title: 'Triff das Ziel!', sceneTestId: 'cannon-scene' },
    { random: 0.99, title: 'Springe von Keks zu Keks!', sceneTestId: 'cookie-jump-scene' },
  ];
  for (const { random, title, sceneTestId } of minigames) {
    await page.evaluate((value) => {
      Math.random = () => value;
    }, random);
    await page.getByTestId('open-minigame').click();
    await expect(page.getByTestId(sceneTestId)).toBeVisible();
    await expectDialogLayout('leave-minigame', title);
    await page.getByTestId('leave-minigame').click();
    await expect(page.getByTestId('placed-wardrobe')).toBeVisible();
  }

  // The header sits at the same fixed height on every dialog screen.
  expect(Math.max(...titleTops) - Math.min(...titleTops)).toBeLessThan(2);
});

for (const { name, viewport } of [
  { name: 'phone', viewport: { width: 390, height: 844 } },
  { name: 'desktop', viewport: { width: 1280, height: 720 } },
]) {
  test(`every dialog back button shares the main screen upper action row (${name})`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await routeConfig(page, freezePets);
    await startWithSave(page, (save) => {
      startingPet(save).stage = 'grown';
      startingPet(save).name = 'Mimi';
      save.coins = 7;
      save.ownedItems = ['makeup-mirror'];
      save.placedFurniture = ['rug', 'wardrobe', 'makeup-mirror'];
    });
    await waitForRoomImages(page);
    await waitForLayoutFrames(page);

    const gameBox = (await page.getByTestId('open-minigame').boundingBox())!;
    const shopBox = (await page.getByTestId('open-catalog').boundingBox())!;
    // The play (game) and shop buttons sit side by side on the same upper row.
    expect(Math.abs(shopBox.y - gameBox.y)).toBeLessThan(1);
    expect(
      Math.abs(
        shopBox.y + shopBox.height / 2 - (gameBox.y + gameBox.height / 2),
      ),
    ).toBeLessThan(1);

    const expectBackOnActionRow = async (testId: string): Promise<void> => {
      const back = page.getByTestId(testId);
      await expect(back).toBeVisible();
      const backBox = (await back.boundingBox())!;
      const rowCenter = gameBox.y + gameBox.height / 2;
      expect(Math.abs(backBox.x - gameBox.x), `${testId} left`).toBeLessThan(1);
      expect(Math.abs(backBox.y - gameBox.y), `${testId} top`).toBeLessThan(1);
      expect(Math.abs(backBox.width - gameBox.width), `${testId} width`).toBeLessThan(1);
      expect(Math.abs(backBox.height - gameBox.height), `${testId} height`).toBeLessThan(1);
      expect(
        Math.abs(backBox.y + backBox.height / 2 - rowCenter),
        `${testId} vertical center`,
      ).toBeLessThan(1);
      const titleBox = (await page.locator('.dialog-screen .dialog-title').boundingBox())!;
      expect(
        Math.abs(titleBox.y + titleBox.height / 2 - rowCenter),
        `${testId} title vertical center`,
      ).toBeLessThan(2);
    };

    await page.getByTestId('open-catalog').click();
    await expectBackOnActionRow('leave-catalog');
    await page.getByTestId('leave-catalog').click();
    await expect(page.getByTestId('leave-catalog')).toHaveCount(0);

    await openCloset(page);
    await expectBackOnActionRow('leave-closet');
    await page.getByTestId('leave-closet').click();
    await expect(page.getByTestId('leave-closet')).toHaveCount(0);

    await openMakeupMirror(page);
    await expectBackOnActionRow('leave-mirror');
    await page.getByTestId('leave-mirror').click();
    await expect(page.getByTestId('leave-mirror')).toHaveCount(0);

    await page.evaluate(() => {
      Math.random = () => 0.5;
    });
    await page.getByTestId('open-minigame').click();
    await expectBackOnActionRow('leave-minigame');
    await page.getByTestId('leave-minigame').click();
    await expect(page.getByTestId('leave-minigame')).toHaveCount(0);

    await page.getByTestId('open-settings').click();
    await expectBackOnActionRow('leave-settings');
    await page.getByTestId('exchange-send-action').click();
    await expectBackOnActionRow('leave-exchange');
    await page.getByTestId('leave-exchange').click();
    await expect(page.getByTestId('settings-overlay')).toBeVisible();
    await page.getByTestId('leave-settings').click();
    await expect(page.getByTestId('leave-settings')).toHaveCount(0);

    await openWhistleChooser(page);
    await expectBackOnActionRow('leave-whistle');
    await page.getByTestId('leave-whistle').click();
    await expect(page.getByTestId('leave-whistle')).toHaveCount(0);
  });
}

test('the pet name is shown and editable in its Closet dialog', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    startingPet(save).name = 'mimi';
  });

  // No name labels are drawn over the Wardrobe or in the HUD.
  await expect(page.getByTestId('pet-name')).toHaveCount(0);
  await expect(page.getByTestId('name-pet')).toHaveCount(0);
  await expect(page.locator('#hud').getByTestId('pet-name')).toHaveCount(0);

  await openCloset(page);
  const title = page.locator('.dialog-title');
  await expect(title).toHaveText('Mimi');
  const edit = page.getByTestId('edit-pet-name');
  await expect(edit).toBeVisible();
  await expect(edit).toHaveAttribute('aria-label', 'Name bearbeiten');
  await expect(edit).toHaveAttribute('title', 'Name bearbeiten');
  await expect(edit.locator('img')).toHaveAttribute('src', 'assets/icons/edit.svg');

  page.once('dialog', (dialog) => dialog.accept('Snowball'));
  await edit.click();
  await expect(title).toHaveText('Snowball');
  await expect.poll(() => savedPetName(page)).toBe('snowball');
  // The Closet stays open on the renamed Pet.
  await expect(page.getByTestId('closet-stage')).toBeVisible();
  await page.getByTestId('leave-closet').click();

  await expect(page.getByTestId('pet-name')).toHaveCount(0);
  await page.reload();
  await openCloset(page);
  await expect(page.locator('.dialog-title')).toHaveText('Snowball');
});

test('an unnamed grown Pet shows a fallback title in its Closet and can be named there', async ({
  page,
}) => {
  // Default names that normalise to nothing leave the Grown Pet unnamed, so
  // the Closet header shows the generic fallback until the player names it.
  await routeConfig(page, (config) => {
    const kitten = config.pets.list.find((pet) => pet.id === 'kitten');
    if (kitten) kitten.defaultNames = ['!!!'];
  });
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    startingPet(save).name = '';
  });

  await expect(page.getByTestId('name-pet')).toHaveCount(0);
  await openCloset(page);
  const title = page.locator('.dialog-title');
  await expect(title).toHaveText('Dein Haustier');

  page.once('dialog', (dialog) => dialog.accept('Snowball'));
  await page.getByTestId('edit-pet-name').click();
  await expect(title).toHaveText('Snowball');
  await expect.poll(() => savedPetName(page)).toBe('snowball');
});

test('the Closet header shows only the Pet name with an edit icon after it at phone and desktop sizes', async ({
  page,
}) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    startingPet(save).name = 'wwwwwwwwwwwwwwww';
  });

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1280, height: 720 },
  ]) {
    await page.setViewportSize(viewport);
    await openCloset(page);
    const title = page.locator('.dialog-title');
    const back = page.getByTestId('leave-closet');
    const edit = page.getByTestId('edit-pet-name');
    await expect(title).toHaveText('W' + 'w'.repeat(15));
    await expect(title).not.toContainText('Schrank');

    const titleBox = (await title.boundingBox())!;
    const backBox = (await back.boundingBox())!;
    const editBox = (await edit.boundingBox())!;
    const roomBox = (await page.locator('#room').boundingBox())!;

    // Back button, name, and edit icon share one line, in that order.
    expect(titleBox.x).toBeGreaterThanOrEqual(backBox.x + backBox.width - 1);
    expect(editBox.x).toBeGreaterThanOrEqual(titleBox.x + titleBox.width - 1);
    expect(editBox.x - (titleBox.x + titleBox.width)).toBeLessThan(24);
    expect(
      Math.abs(
        titleBox.y + titleBox.height / 2 - (editBox.y + editBox.height / 2),
      ),
    ).toBeLessThan(6);
    expect(
      Math.abs(titleBox.y + titleBox.height / 2 - (backBox.y + backBox.height / 2)),
    ).toBeLessThan(8);
    expect(editBox.x + editBox.width).toBeLessThanOrEqual(roomBox.x + roomBox.width);

    // On a phone the long name truncates inside the header instead of
    // pushing the edit icon off screen.
    if (viewport.width <= 400) {
      expect(await title.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    }
    await page.getByTestId('leave-closet').click();
  }
});

test('each grown pet shows its own name in its Closet dialog', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await startWithSave(page, (save) => {
    const pets = save.pets as SavedPet[];
    pets[0].stage = 'grown';
    pets[0].name = 'Mimi';
    for (const [index, [definitionId, name]] of (
      [
        ['capybara', 'Mocha'],
        ['reindeer', 'Maple'],
      ] as const
    ).entries()) {
      pets.push({
        ...pets[0],
        id: `pet-${index + 2}`,
        definitionId,
        name,
        position: { x: -20, y: 82 },
        ownedOutfits: [],
        equippedOutfits: [],
      });
    }
  });

  await expect(page.getByTestId('pet-name')).toHaveCount(0);
  for (const [id, name] of [
    ['kitten', 'Mimi'],
    ['capybara', 'Mocha'],
    ['reindeer', 'Maple'],
  ] as const) {
    await openCloset(page, id);
    await expect(page.locator('.dialog-title')).toHaveText(name);
    await page.getByTestId('leave-closet').click();
  }
});

test('two grown pets have their own name, reaction, and drag', async ({ page }) => {
  await startWithSave(page, (save) => {
    const pets = save.pets as SavedPet[];
    const kitten = pets[0];
    kitten.stage = 'grown';
    kitten.name = 'Mimi';
    pets.push({
      ...kitten,
      id: 'pet-2',
      definitionId: 'capybara',
      name: 'Mocha',
      position: { x: -20, y: 82 },
      ownedOutfits: [],
      equippedOutfits: [],
    });
  });

  const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
  const capybara = page.locator('[data-testid="pet"][data-pet="capybara"]');
  await expect(kitten).toBeVisible();
  await expect(capybara).toBeVisible();
  await expect(page.getByTestId('pet-name')).toHaveCount(0);

  // Tapping the capybara makes only the capybara react.
  await page.evaluate(() => {
    const capy = document.querySelector<HTMLElement>('[data-testid="pet"][data-pet="capybara"]')!;
    const bounds = capy.getBoundingClientRect();
    const point = {
      pointerId: 9,
      pointerType: 'touch',
      clientX: bounds.x + bounds.width / 2,
      clientY: bounds.y + bounds.height / 2,
      bubbles: true,
    };
    capy.dispatchEvent(new PointerEvent('pointerdown', point));
    window.dispatchEvent(new PointerEvent('pointerup', point));
  });
  await expect(capybara).toHaveAttribute('data-reacting', 'true');
  await expect(kitten).not.toHaveAttribute('data-reacting', 'true');

  // Renaming the capybara through its Closet leaves the kitten's name alone.
  await openCloset(page, 'capybara');
  await expect(page.locator('.dialog-title')).toHaveText('Mocha');
  page.once('dialog', (dialog) => dialog.accept('Nori'));
  await page.getByTestId('edit-pet-name').click();
  await expect(page.locator('.dialog-title')).toHaveText('Nori');
  await page.getByTestId('leave-closet').click();
  expect(await savedPetName(page, 'capybara')).toBe('nori');
  expect(await savedPetName(page, 'kitten')).toBe('mimi');
  await openCloset(page, 'kitten');
  await expect(page.locator('.dialog-title')).toHaveText('Mimi');
  await page.getByTestId('leave-closet').click();

  // Dragging the capybara moves only the capybara.
  const drag = await page.evaluate(() => {
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    const point = helpers.cqwPoint(-10, 84);
    const capy = document.querySelector<HTMLElement>('[data-testid="pet"][data-pet="capybara"]')!;
    const capyBounds = capy.getBoundingClientRect();
    const kittenBefore =
      document.querySelector<HTMLElement>('[data-testid="pet"][data-pet="kitten"]')!.style.left;
    const start = {
      pointerId: 7,
      pointerType: 'touch',
      clientX: capyBounds.x + capyBounds.width / 2,
      clientY: capyBounds.y + capyBounds.height / 2,
      bubbles: true,
    };
    capy.dispatchEvent(new PointerEvent('pointerdown', start));
    const move = {
      pointerId: 7,
      pointerType: 'touch',
      clientX: point.x,
      clientY: point.y,
      bubbles: true,
    };
    window.dispatchEvent(new PointerEvent('pointermove', move));
    const during = document
      .querySelector<HTMLElement>('[data-testid="pet"][data-pet="capybara"]')!
      .getAttribute('style');
    document
      .querySelector<HTMLElement>('[data-testid="pet"][data-pet="capybara"]')!
      .dispatchEvent(new PointerEvent('pointerup', move));
    const after = document
      .querySelector<HTMLElement>('[data-testid="pet"][data-pet="capybara"]')!
      .getAttribute('style');
    const kittenAfter =
      document.querySelector<HTMLElement>('[data-testid="pet"][data-pet="kitten"]')!.style.left;
    return { during, after, kittenBefore, kittenAfter };
  });
  expect(drag.during).toMatch(/left: 31\.8\d*%;/);
  expect(drag.during).toMatch(/top: 84%;/);
  expect(drag.after).toMatch(/left: 31\.8\d*%;/);
  expect(drag.after).toMatch(/top: 84%;/);
  expect(drag.kittenAfter).toBe(drag.kittenBefore);
});

test('pet pointer gestures share one tap-or-drag threshold', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: -20, y: 82 } });
    addSecondPet(save, { stage: 'grown', position: { x: 20, y: 82 } });
  });
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();

  const result = await page.evaluate(() => {
    const gesture = (petId: string, dx: number, pointerId: number) => {
      const pet = document.querySelector<HTMLElement>(
        `[data-testid="pet"][data-pet="${petId}"]`,
      )!;
      const bounds = pet.getBoundingClientRect();
      const x = bounds.x + bounds.width / 2;
      const y = bounds.y + bounds.height / 2;
      const point = (offset: number) => ({
        pointerId,
        pointerType: 'touch',
        clientX: x + offset,
        clientY: y,
        bubbles: true,
      });
      pet.dispatchEvent(new PointerEvent('pointerdown', point(0)));
      window.dispatchEvent(new PointerEvent('pointermove', point(dx)));
      window.dispatchEvent(new PointerEvent('pointerup', point(dx)));
    };
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    gesture('kitten', 3, 41);
    const kittenReacted =
      document
        .querySelector<HTMLElement>('[data-testid="pet"][data-pet="kitten"]')!
        .getAttribute('data-reacting') === 'true';
    const before = helpers.petRoomPosition('capybara');
    gesture('capybara', 5, 42);
    const after = helpers.petRoomPosition('capybara');
    const capybaraReacted =
      document
        .querySelector<HTMLElement>('[data-testid="pet"][data-pet="capybara"]')!
        .getAttribute('data-reacting') === 'true';
    return {
      kittenReacted,
      capybaraReacted,
      capybaraMoved: after.xCqw - before.xCqw,
    };
  });

  expect(result.kittenReacted).toBe(true);
  expect(result.capybaraReacted).toBe(false);
  expect(result.capybaraMoved).toBeGreaterThan(0.05);
});

test('touch dragging follows the pointer and drop moves the kitten', async ({ page }) => {
  await routeConfig(page, freezePets);
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.ownedItems = ['trampoline'];
    save.placedFurniture = ['rug', 'window', 'trampoline'];
  });

  const kitten = page.getByTestId('pet');
  await expect(kitten).toBeVisible();

  // Drag to a known floor spot away from placed objects and confirm the Pet moved there.
  await startPetDrag(page, 'kitten');
  await waitForRoomImages(page);
  const during = await movePetDragToCqw(page, 'kitten', -75, 84);
  expect(during.xCqw).toBeCloseTo(-75, 1);
  expect(during.yPercent).toBeCloseTo(84, 1);
  await endPetDragAtCqw(page, -75, 84);
  await waitForRoomImages(page);
  const afterDrop = await page.evaluate(() => {
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    return helpers.petRoomPosition('kitten');
  });
  expect(afterDrop.xCqw).toBeCloseTo(-75, 1);
  expect(afterDrop.yPercent).toBeCloseTo(84, 1);

  // Dropping the kitten on the trampoline at its resolved placement starts the
  // interaction and snaps the Pet to the interaction spot.
  const trampoline = catalogPlacement('trampoline');
  await panRoomToCqw(page, trampoline.x + 25);
  await dragPetOnto(page, 'kitten', trampoline.x, trampoline.y);
  const played = await page.evaluate(() => {
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    const pet = document.querySelector<HTMLElement>('[data-testid="pet"]')!;
    return {
      ...helpers.petRoomPosition('kitten'),
      interaction: pet.getAttribute('data-interaction'),
    };
  });
  expect(played.interaction).toBe('trampoline');
  expect(played.xCqw).toBeCloseTo(trampoline.x, 1);
  expect(played.yPercent).toBeCloseTo(trampoline.y - 8, 1);
});

test('touch dragging the room background pans the room', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.ownedItems = ['sofa', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'swing'];
  });

  const kitten = page.getByTestId('pet');
  await expect(kitten).toBeVisible();

  const kittenBoxBefore = await kitten.boundingBox();

  // Drag the room background (not the kitten) to pan the room right.
  const panResult = await page.evaluate(() => {
    const viewport = document.querySelector<HTMLElement>('#room')!;
    const room = document.querySelector<HTMLElement>('[data-testid="room-canvas"]')!;
    const startX = viewport.getBoundingClientRect().left + viewport.getBoundingClientRect().width / 2;
    const startY = viewport.getBoundingClientRect().top + viewport.getBoundingClientRect().height * 0.25;

    const before = getComputedStyle(room).transform;

    // Touch down on the viewport (the room layer passes pointer events through).
    viewport.dispatchEvent(new PointerEvent('pointerdown', {
      pointerId: 11,
      pointerType: 'touch',
      clientX: startX,
      clientY: startY,
      bubbles: true,
    }));
    // Drag right: the room layer translates right, content follows the finger.
    window.dispatchEvent(new PointerEvent('pointermove', {
      pointerId: 11,
      pointerType: 'touch',
      clientX: startX + 300,
      clientY: startY,
      bubbles: true,
    }));
    const after = getComputedStyle(room).transform;
    window.dispatchEvent(new PointerEvent('pointerup', {
      pointerId: 11,
      pointerType: 'touch',
      clientX: startX + 300,
      clientY: startY,
      bubbles: true,
    }));
    return { before, after };
  });

  // Panning right translates the room layer right (translateX increases).
  expect(panResult.after).not.toBe('none');
  expect(translateX(panResult.after)).toBeGreaterThan(translateX(panResult.before));

  // The kitten (fixed in room coordinates) shifted right on screen as the room moved.
  const kittenBoxAfter = await kitten.boundingBox();
  expect(kittenBoxAfter!.x).toBeGreaterThan(kittenBoxBefore!.x);
});

test('touch dragging the room background pans the full drag distance on a phone', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.ownedItems = ['sofa', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'swing'];
  });

  // Real touch events: the browser must not claim the gesture for native
  // scrolling, or it cancels the pointer after the first move and the pan
  // stops after a few pixels.
  const { before, after } = await panRoomWithTouch(page, context, 200);

  // Dragging right translates the room layer right by the full drag distance.
  expect(translateX(after)).toBeCloseTo(translateX(before) + 200, 0);
});

test('mouse dragging the room background pans the room too', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.ownedItems = ['sofa', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'swing'];
  });

  const { before, after } = await panRoomWithMouse(page, 100);
  // Dragging right translates the room layer left by the drag distance.
  expect(translateX(after)).toBeCloseTo(translateX(before) - 100, 0);
});

test('holding the last 8% of the right room edge autoscrolls the room right and stops when released', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 0, y: 84 } });
    save.ownedItems = ['sofa', 'trampoline', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'trampoline', 'swing'];
  });
  await waitForRoomCentered(page);
  const before = await roomTranslateX(page);

  await holdRoomPointWithMouse(page, 0.98);
  await expect
    .poll(() => roomTranslateX(page), { timeout: 2000 })
    .toBeLessThan(before - 30);

  await page.mouse.up();
  await assertAutoscrollStops(page);
});

test('holding the last 8% of the left room edge autoscrolls the room left', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 0, y: 84 } });
    save.ownedItems = ['sofa', 'trampoline', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'trampoline', 'swing'];
  });
  await waitForRoomCentered(page);
  const before = await roomTranslateX(page);

  await holdRoomPointWithMouse(page, 0.02);
  await expect
    .poll(() => roomTranslateX(page), { timeout: 2000 })
    .toBeGreaterThan(before + 30);

  await page.mouse.up();
  await assertAutoscrollStops(page);
});

test('room edge autoscroll only starts inside the last 8% of the room edge', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 0, y: 84 } });
    save.ownedItems = ['sofa', 'trampoline', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'trampoline', 'swing'];
  });
  await waitForRoomCentered(page);

  // 10% from the right edge is outside the last 8%: holding does not scroll.
  const beforeOutside = await roomTranslateX(page);
  await holdRoomPointWithMouse(page, 0.9);
  await page.waitForTimeout(300);
  expect(Math.abs((await roomTranslateX(page)) - beforeOutside)).toBeLessThan(1);
  await page.mouse.up();

  // 6% from the right edge is inside the last 8%: holding scrolls right.
  const beforeInside = await roomTranslateX(page);
  await holdRoomPointWithMouse(page, 0.94);
  await expect
    .poll(() => roomTranslateX(page), { timeout: 2000 })
    .toBeLessThan(beforeInside - 20);
  await page.mouse.up();
  await assertAutoscrollStops(page);
});

test('leaving the last 8% edge stops room edge autoscroll while still pressed', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 0, y: 84 } });
    save.ownedItems = ['sofa', 'trampoline', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'trampoline', 'swing'];
  });
  await waitForRoomCentered(page);
  const roomBox = (await page.locator('#room').boundingBox())!;
  const holdY = roomBox.y + roomBox.height * 0.5;
  const before = await roomTranslateX(page);

  await holdRoomPointWithMouse(page, 0.98);
  await expect
    .poll(() => roomTranslateX(page), { timeout: 2000 })
    .toBeLessThan(before - 30);

  // Move straight out of the edge zone so the drag rebase adds no pan.
  await page.mouse.move(roomBox.x + roomBox.width * 0.6, holdY);
  await assertAutoscrollStops(page);

  // Re-entering the edge zone resumes autoscroll while the pointer is held.
  await page.mouse.move(roomBox.x + roomBox.width * 0.98, holdY);
  const beforeReenter = await roomTranslateX(page);
  await expect
    .poll(() => roomTranslateX(page), { timeout: 2000 })
    .toBeLessThan(beforeReenter - 30);
  await page.mouse.up();
  await assertAutoscrollStops(page);
});

test('touch holding the last 8% of the room edge autoscrolls the room on a phone', async ({ page, context }) => {
  await startFrozenRoom(page, PHONE_VIEWPORT, (save) => {
    growPet(save, { position: { x: 0, y: 84 } });
    save.ownedItems = ['sofa', 'trampoline', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'trampoline', 'swing'];
  });
  await waitForRoomCentered(page);
  const roomBox = (await page.locator('#room').boundingBox())!;
  const before = await roomTranslateX(page);
  const edgeX = roomBox.x + roomBox.width * 0.96;
  // Below the Wardrobe footprint so the touch hits the room background.
  const holdY = roomBox.y + roomBox.height * 0.9;
  const client = await context.newCDPSession(page);

  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: edgeX, y: holdY, id: 1 }],
  });
  await expect
    .poll(() => roomTranslateX(page), { timeout: 2000 })
    .toBeLessThan(before - 30);
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await assertAutoscrollStops(page);
});

test('pointercancel or window blur stops room edge autoscroll', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 0, y: 84 } });
    save.ownedItems = ['sofa', 'trampoline', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'trampoline', 'swing'];
  });
  await waitForRoomCentered(page);
  await page.evaluate(() => {
    window.addEventListener(
      'pointerdown',
      (event) => {
        (window as unknown as { __roomPanPointerId?: number }).__roomPanPointerId =
          event.pointerId;
      },
      { capture: true },
    );
  });

  const before = await roomTranslateX(page);
  await holdRoomPointWithMouse(page, 0.98);
  await expect
    .poll(() => roomTranslateX(page), { timeout: 2000 })
    .toBeLessThan(before - 30);
  const pointerId = await page.evaluate(
    () => (window as unknown as { __roomPanPointerId?: number }).__roomPanPointerId,
  );
  expect(pointerId).toBeGreaterThanOrEqual(0);
  await page.evaluate((id) => {
    window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: id, bubbles: true }));
  }, pointerId);
  await assertAutoscrollStops(page);
  await page.mouse.up();

  const beforeBlur = await roomTranslateX(page);
  await holdRoomPointWithMouse(page, 0.02);
  await expect
    .poll(() => roomTranslateX(page), { timeout: 2000 })
    .toBeGreaterThan(beforeBlur + 30);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await assertAutoscrollStops(page);
  await page.mouse.up();
});

test('holding an interactive control inside the edge zone does not scroll the room', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 0, y: 84 } });
    save.ownedItems = ['sofa', 'trampoline', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'trampoline', 'swing'];
  });
  await waitForRoomCentered(page);

  const tasksBox = (await page.getByTestId('toggle-prompts').boundingBox())!;
  const before = await roomTranslateX(page);
  // Part of the tasks button lies inside the last 8% of the right room edge.
  await page.mouse.move(tasksBox.x + tasksBox.width - 4, tasksBox.y + tasksBox.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(300);
  expect(Math.abs((await roomTranslateX(page)) - before)).toBeLessThan(1);
  await page.mouse.up();

  await expect(page.getByTestId('toggle-prompts')).toHaveAttribute('data-active', 'true');
  await expect(page.locator('.prompt-cards')).toBeVisible();
});

test('a Pet drag blocks starting room edge autoscroll from another pointer', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 0, y: 84 } });
    save.ownedItems = ['sofa', 'trampoline', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'trampoline', 'swing'];
  });
  await waitForRoomCentered(page);
  const before = await roomTranslateX(page);

  await page.evaluate(() => {
    const pet = document.querySelector<HTMLElement>('[data-testid="pet"]')!;
    const petBounds = pet.getBoundingClientRect();
    pet.dispatchEvent(new PointerEvent('pointerdown', {
      pointerId: 41,
      pointerType: 'touch',
      clientX: petBounds.x + petBounds.width / 2,
      clientY: petBounds.y + petBounds.height / 2,
      bubbles: true,
    }));
    window.dispatchEvent(new PointerEvent('pointermove', {
      pointerId: 41,
      pointerType: 'touch',
      clientX: petBounds.x + petBounds.width / 2 + 4,
      clientY: petBounds.y + petBounds.height / 2,
      bubbles: true,
    }));
    const viewport = document.querySelector<HTMLElement>('#room')!;
    const viewportBounds = viewport.getBoundingClientRect();
    viewport.dispatchEvent(new PointerEvent('pointerdown', {
      pointerId: 42,
      pointerType: 'touch',
      clientX: viewportBounds.x + viewportBounds.width * 0.98,
      clientY: viewportBounds.y + viewportBounds.height * 0.5,
      bubbles: true,
    }));
    // Move the second pointer out of the edge zone while the Pet is dragged.
    window.dispatchEvent(new PointerEvent('pointermove', {
      pointerId: 42,
      pointerType: 'touch',
      clientX: viewportBounds.x + viewportBounds.width * 0.5,
      clientY: viewportBounds.y + viewportBounds.height * 0.5,
      bubbles: true,
    }));
  });
  await expect(page.getByTestId('pet')).toHaveAttribute('data-dragging', 'true');

  // Drop the Pet while the second pointer stays held outside the edge zone.
  await page.evaluate(() => {
    const pet = document.querySelector<HTMLElement>('[data-testid="pet"]')!;
    const petBounds = pet.getBoundingClientRect();
    window.dispatchEvent(new PointerEvent('pointerup', {
      pointerId: 41,
      pointerType: 'touch',
      clientX: petBounds.x + petBounds.width / 2,
      clientY: petBounds.y + petBounds.height / 2,
      bubbles: true,
    }));
  });
  await page.waitForTimeout(300);
  expect(Math.abs((await roomTranslateX(page)) - before)).toBeLessThan(1);

  await page.evaluate(() => {
    window.dispatchEvent(new PointerEvent('pointerup', {
      pointerId: 42,
      pointerType: 'touch',
      clientX: 0,
      clientY: 0,
      bubbles: true,
    }));
  });
});

test('dragging a pet to the right edge autoscrolls the room and stops when released', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 0, y: 84 } });
    save.ownedItems = ['sofa', 'trampoline', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'trampoline', 'swing'];
  });
  const { edgeX } = await dragPetToEdgeWithMouse(page, 'right');

  // The pet follows the pointer and stays at the edge while the room pans underneath.
  const petAtEdge = (await page.getByTestId('pet').boundingBox())!;
  expect(petAtEdge.x + petAtEdge.width / 2).toBeGreaterThan(edgeX - 12);

  await page.mouse.up();
  await assertAutoscrollStops(page);
});

test('dragging a pet to the left edge autoscrolls the room the other way', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 0, y: 84 } });
    save.ownedItems = ['sofa', 'trampoline', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'trampoline', 'swing'];
  });
  const { edgeX } = await dragPetToEdgeWithMouse(page, 'left');

  const petAtEdge = (await page.getByTestId('pet').boundingBox())!;
  expect(petAtEdge.x + petAtEdge.width / 2).toBeLessThan(edgeX + 12);

  await page.mouse.up();
  await assertAutoscrollStops(page);
});

test('moving a dragged pet back from the edge stops autoscroll while still held', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 0, y: 84 } });
    save.ownedItems = ['sofa', 'trampoline', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'trampoline', 'swing'];
  });
  const { startY } = await dragPetToEdgeWithMouse(page, 'right');
  const roomBox = (await page.locator('#room').boundingBox())!;

  await page.mouse.move(roomBox.x + roomBox.width / 2, startY, { steps: 5 });
  await assertAutoscrollStops(page);
  await page.mouse.up();
});

test('pointercancel stops a pet edge autoscroll', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 0, y: 84 } });
    save.ownedItems = ['sofa', 'trampoline', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'trampoline', 'swing'];
  });
  await page.evaluate(() => {
    window.addEventListener(
      'pointerdown',
      (event) => {
        (window as unknown as { __petDragPointerId?: number }).__petDragPointerId = event.pointerId;
      },
      { capture: true },
    );
  });
  await dragPetToEdgeWithMouse(page, 'right');
  const pointerId = await page.evaluate(
    () => (window as unknown as { __petDragPointerId?: number }).__petDragPointerId,
  );
  expect(pointerId).toBeGreaterThanOrEqual(0);

  await page.evaluate((id) => {
    window.dispatchEvent(new PointerEvent('pointercancel', { pointerId: id, bubbles: true }));
  }, pointerId);
  await assertAutoscrollStops(page);
  await expect(page.getByTestId('pet')).not.toHaveAttribute('data-dragging', 'true');
  await page.mouse.up();
});

test('holding a pressed pet in the edge zone autoscrolls without pointer movement', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 0, y: 84 } });
    save.ownedItems = ['sofa', 'trampoline', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'trampoline', 'swing'];
  });
  const petCenter = await panPetNearRightEdge(page, 20);
  const before = await roomTranslateX(page);

  await page.mouse.move(petCenter.x, petCenter.y);
  await page.mouse.down();
  // No pointermove between down and the poll: pressing inside the zone starts autoscroll.
  await expect
    .poll(() => roomTranslateX(page), { timeout: 2000 })
    .toBeLessThan(before - 30);

  const roomBox = (await page.locator('#room').boundingBox())!;
  await page.mouse.move(petCenter.x, roomBox.y + roomBox.height * 0.25, { steps: 5 });
  await page.mouse.up();
});

test('touch dragging a pet to the edge autoscrolls the room on a phone', async ({ page, context }) => {
  await startFrozenRoom(page, PHONE_VIEWPORT, (save) => {
    growPet(save, { position: { x: 0, y: 84 } });
    save.ownedItems = ['sofa', 'trampoline', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'trampoline', 'swing'];
  });
  const pet = page.getByTestId('pet');
  await expect(pet).toBeVisible();
  await waitForRoomCentered(page);

  const roomBox = (await page.locator('#room').boundingBox())!;
  const petBox = (await pet.boundingBox())!;
  const before = await roomTranslateX(page);

  const startX = petBox.x + petBox.width / 2;
  const startY = petBox.y + petBox.height / 2;
  const edgeX = roomBox.x + roomBox.width - 6;
  const client = await context.newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: startX, y: startY, id: 1 }],
  });
  for (let step = 1; step <= 10; step++) {
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: startX + ((edgeX - startX) * step) / 10, y: startY, id: 1 }],
    });
  }

  // Touch events must not be cancelled by the browser while the finger holds
  // still at the edge; the room keeps scrolling.
  await expect
    .poll(() => roomTranslateX(page), { timeout: 2000 })
    .toBeLessThan(before - 30);

  const petAtEdge = (await pet.boundingBox())!;
  expect(petAtEdge.x + petAtEdge.width / 2).toBeGreaterThan(edgeX - 12);

  // Move onto the wall band (still inside the edge zone) so releasing does not
  // drop the Pet onto furniture that scrolled under the pointer.
  const wallY = roomBox.y + roomBox.height * 0.25;
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: edgeX, y: wallY, id: 1 }],
  });
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await assertAutoscrollStops(page);
});

test('the HUD, buttons, prompt cards and cookie jar stay fixed while the room pans', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.ownedItems = ['sofa', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'swing'];
  });
  await page.getByTestId('toggle-prompts').click();

  const fixedSelectors = [
    '#hud',
    '[data-testid="snack-box"]',
    '[data-testid="open-catalog"]',
    '[data-testid="open-minigame"]',
    '[data-testid="toggle-prompts"]',
    '.prompt-card',
  ];
  const boxesBefore = await page.evaluate((selectors) => {
    return selectors.map((selector) => {
      const el = document.querySelector<HTMLElement>(selector)!;
      const box = el.getBoundingClientRect();
      return { selector, left: box.left, top: box.top, width: box.width, height: box.height };
    });
  }, fixedSelectors);

  // The jar is painted above the panning room layer (not hidden behind it).
  const jarBefore = boxesBefore.find((box) => box.selector === '[data-testid="snack-box"]')!;
  const topElement = await page.evaluate(({ x, y }) => {
    const el = document.elementFromPoint(x, y);
    return el?.closest('[data-testid="snack-box"]') !== null;
  }, { x: jarBefore.left + jarBefore.width / 2, y: jarBefore.top + jarBefore.height / 2 });
  expect(topElement).toBe(true);

  // The room content moves while the expanded Room is panned.
  const wardrobeBefore = (await page.getByTestId('placed-wardrobe').boundingBox())!;
  const pan = await panRoomWithMouse(page, 100);
  expect(translateX(pan.after)).toBeCloseTo(translateX(pan.before) - 100, 0);
  const wardrobeAfter = (await page.getByTestId('placed-wardrobe').boundingBox())!;
  expect(wardrobeAfter.x).toBeCloseTo(wardrobeBefore.x - 100, 0);

  // Fixed viewport UI did not move with the room.
  const boxesAfter = await page.evaluate((selectors) => {
    return selectors.map((selector) => {
      const el = document.querySelector<HTMLElement>(selector)!;
      const box = el.getBoundingClientRect();
      return { selector, left: box.left, top: box.top, width: box.width, height: box.height };
    });
  }, fixedSelectors);
  for (const before of boxesBefore) {
    const after = boxesAfter.find((box) => box.selector === before.selector)!;
    expect(after.left, before.selector).toBeCloseTo(before.left, 1);
    expect(after.top, before.selector).toBeCloseTo(before.top, 1);
    expect(after.width, before.selector).toBeCloseTo(before.width, 1);
    expect(after.height, before.selector).toBeCloseTo(before.height, 1);
  }
});

test('room panning is drag-only: no wheel, no scrollbar', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.ownedItems = ['sofa', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'swing'];
  });

  const roomLayer = page.locator('[data-testid="room-canvas"]');

  // Dragging the room background pans the expanded Room.
  const pan = await panRoomWithMouse(page, 100);
  expect(translateX(pan.after)).toBeCloseTo(translateX(pan.before) - 100, 0);
  const transformBefore = await roomLayer.evaluate((el) => getComputedStyle(el).transform);

  // Wheel on the room background must not change the pan.
  const viewportBox = (await page.locator('#room').boundingBox())!;
  const startX = viewportBox.x + viewportBox.width / 2;
  const startY = viewportBox.y + viewportBox.height * 0.25;
  await page.mouse.move(startX, startY);
  await page.mouse.wheel(0, -300);
  await page.waitForTimeout(100);
  const transformAfterWheel = await roomLayer.evaluate((el) => getComputedStyle(el).transform);
  expect(transformAfterWheel).toBe(transformBefore);

  // The room viewport must not show a scrollbar and the page does not scroll.
  const viewport = page.locator('#room');
  const overflow = await viewport.evaluate((el) => ({
    x: getComputedStyle(el).overflowX,
    y: getComputedStyle(el).overflowY,
    pageScrolls: document.documentElement.scrollWidth > window.innerWidth,
  }));
  expect(overflow.x).toBe('hidden');
  expect(overflow.y).toBe('hidden');
  expect(overflow.pageScrolls).toBe(false);
});

test('the kitten can be dragged onto the sofa above the walkable floor bounds and wanders back into bounds', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.ownedItems = ['sofa'];
    save.placedFurniture = ['rug', 'window', 'sofa'];
  });

  const kitten = page.getByTestId('pet');
  await expect(kitten).toBeVisible();

  // The sofa renders at 2.33 × pet size (~51% of the viewport on desktop, ~64% on mobile).
  const sofaWidth = await page.evaluate(() => {
    const viewport = document.querySelector<HTMLElement>('#room')!.getBoundingClientRect();
    const sofa = document.querySelector<HTMLElement>('[data-testid="placed-sofa"]')!.getBoundingClientRect();
    return (sofa.width / viewport.width) * 100;
  });
  expect(sofaWidth).toBeGreaterThan(50);

  // Drag the kitten onto the sofa, which sits above the walkable floor bounds (y=66 < 70).
  const dropResult = await page.evaluate(() => {
    const kitten = document.querySelector<HTMLElement>('[data-testid="pet"]')!;
    const kittenBounds = kitten.getBoundingClientRect();

    kitten.dispatchEvent(new PointerEvent('pointerdown', {
      pointerId: 9,
      pointerType: 'touch',
      clientX: kittenBounds.x + kittenBounds.width / 2,
      clientY: kittenBounds.y + kittenBounds.height / 2,
      bubbles: true,
    }));
    // Query the sofa after pointerdown: the tap reaction re-renders the room.
    const sofa = document.querySelector<HTMLElement>('[data-testid="placed-sofa"]')!;
    const sofaBounds = sofa.getBoundingClientRect();
    sofa.dispatchEvent(new PointerEvent('pointermove', {
      pointerId: 9,
      pointerType: 'touch',
      clientX: sofaBounds.x + sofaBounds.width / 2,
      clientY: sofaBounds.y + sofaBounds.height / 2,
      bubbles: true,
    }));
    sofa.dispatchEvent(new PointerEvent('pointerup', {
      pointerId: 9,
      pointerType: 'touch',
      clientX: sofaBounds.x + sofaBounds.width / 2,
      clientY: sofaBounds.y + sofaBounds.height / 2,
      bubbles: true,
    }));

    const after = document.querySelector<HTMLElement>('[data-testid="pet"]')!;
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    return {
      position: helpers.petRoomPosition('kitten'),
      interaction: after.getAttribute('data-interaction'),
    };
  });

  // The nap starts at the sofa's spot, above the walkable floor bounds.
  const sofa = catalogPlacement('sofa');
  expect(dropResult.interaction).toBe('sofa');
  expect(dropResult.position.xCqw).toBeCloseTo(sofa.x, 1);
  expect(dropResult.position.yPercent).toBeCloseTo(sofa.y - 8, 1);

  // Once the nap ends, wandering resumes inside the floor bounds (y >= 70).
  await expect
    .poll(async () => {
      const style = await kitten.getAttribute('style');
      const match = style?.match(/top: ([0-9.]+)%/);
      return match ? Number(match[1]) : null;
    }, { timeout: 8000 })
    .toBeGreaterThanOrEqual(70);
});

test('dragging the kitten over an interactable item highlights it, and dropping still starts the interaction', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.ownedItems = ['sofa', 'trampoline'];
    save.placedFurniture = ['rug', 'window', 'sofa', 'trampoline'];
  });

  const kitten = page.getByTestId('pet');
  await expect(kitten).toBeVisible();
  await expect(page.getByTestId('placed-sofa')).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();

  const highlightResult = await page.evaluate(() => {
    const room = document.querySelector<HTMLElement>('[data-testid="room-canvas"]')!;
    const bounds = room.getBoundingClientRect();
    const kitten = document.querySelector<HTMLElement>('[data-testid="pet"]')!;
    const kittenBounds = kitten.getBoundingClientRect();

    kitten.dispatchEvent(new PointerEvent('pointerdown', {
      pointerId: 10,
      pointerType: 'touch',
      clientX: kittenBounds.x + kittenBounds.width / 2,
      clientY: kittenBounds.y + kittenBounds.height / 2,
      bubbles: true,
    }));
    // The tap reaction re-renders the room; re-query the live room element.
    const liveRoom = document.querySelector<HTMLElement>('[data-testid="room-canvas"]')!;

    const sofa = document.querySelector<HTMLElement>('[data-testid="placed-sofa"]')!;
    const sofaBounds = sofa.getBoundingClientRect();
    const overSofa = new PointerEvent('pointermove', {
      pointerId: 10,
      pointerType: 'touch',
      clientX: sofaBounds.x + sofaBounds.width / 2,
      clientY: sofaBounds.y + sofaBounds.height / 2,
      bubbles: true,
    });
    liveRoom.dispatchEvent(overSofa);
    const sofaHighlighted = sofa.classList.contains('drag-over');

    const trampoline = document.querySelector<HTMLElement>('[data-testid="placed-trampoline"]')!;
    const trampolineBounds = trampoline.getBoundingClientRect();
    const overTrampoline = new PointerEvent('pointermove', {
      pointerId: 10,
      pointerType: 'touch',
      clientX: trampolineBounds.x + trampolineBounds.width / 2,
      clientY: trampolineBounds.y + trampolineBounds.height / 2,
      bubbles: true,
    });
    liveRoom.dispatchEvent(overTrampoline);
    const trampolineHighlighted = trampoline.classList.contains('drag-over');
    const sofaStillHighlighted = sofa.classList.contains('drag-over');

    liveRoom.dispatchEvent(new PointerEvent('pointerup', {
      pointerId: 10,
      pointerType: 'touch',
      clientX: trampolineBounds.x + trampolineBounds.width / 2,
      clientY: trampolineBounds.y + trampolineBounds.height / 2,
      bubbles: true,
    }));

    // The drop re-renders the room, so re-query the placed items.
    const afterSofa = document.querySelector<HTMLElement>('[data-testid="placed-sofa"]')!;
    const afterTrampoline = document.querySelector<HTMLElement>('[data-testid="placed-trampoline"]')!;
    const kittenAfterDrop = document.querySelector<HTMLElement>('[data-testid="pet"]')!;
    return {
      sofaHighlighted,
      trampolineHighlighted,
      sofaStillHighlighted,
      afterDropSofa: afterSofa.classList.contains('drag-over'),
      afterDropTrampoline: afterTrampoline.classList.contains('drag-over'),
      interaction: kittenAfterDrop.getAttribute('data-interaction'),
    };
  });

  expect(highlightResult.sofaHighlighted).toBe(true);
  expect(highlightResult.trampolineHighlighted).toBe(true);
  expect(highlightResult.sofaStillHighlighted).toBe(false);
  expect(highlightResult.afterDropSofa).toBe(false);
  expect(highlightResult.afterDropTrampoline).toBe(false);
  expect(highlightResult.interaction).toBe('trampoline');
});

test('the kitten walks to a placed item and plays with it on its own', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.pet.autonomousInteractionChance = 1;
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));

  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    // Start near the trampoline's resolved spot so the autonomous walk arrives quickly.
    startingPet(save).position = { x: catalogPlacement('trampoline').x + 14, y: 82 };
    save.coins = 5;
    save.ownedItems = ['trampoline'];
    save.placedFurniture = ['rug', 'window', 'trampoline'];
  });

  const kitten = page.getByTestId('pet');
  await expect(kitten).toBeVisible();
  await expect(kitten).toHaveAttribute('data-interaction', 'trampoline', { timeout: 8000 });

  // The kitten's own play awards no coins and does not complete the prompt.
  await expect(page.locator('.coins')).toHaveText('🪙 5');
  await page.getByTestId('toggle-prompts').click();
  await expect(page.getByTestId('prompt-card-try-trampoline')).toBeVisible();
});

test('the kitten walks with a walk cycle and faces its direction of travel', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
  });

  const kitten = page.getByTestId('pet');
  await expect(kitten).toBeVisible();
  await expect(kitten).toHaveAttribute('data-walking', 'true', { timeout: 5000 });
  await expect(kitten).toHaveAttribute('data-facing', /left|right/);
});

/**
 * Samples each Pet's inline left position on animation frames and returns the
 * median leftward speed in Room percent (cqw) per second. Frame-aligned
 * samples on consecutive frames avoid fixed-timer skew when frames stall.
 */
async function measurePetLeftSpeeds(
  page: Page,
  petIds: readonly string[],
  durationMs = 600,
): Promise<Record<string, number>> {
  return page.evaluate(
    async ({ petIds, durationMs }) => {
      const readLeft = (petId: string) =>
        parseFloat(
          document.querySelector<HTMLElement>(`[data-testid="pet"][data-pet="${petId}"]`)!.style
            .left,
        );
      const layerWidth = document
        .querySelector<HTMLElement>('[data-testid="room-canvas"]')!
        .getBoundingClientRect().width;
      const viewportWidth = document.querySelector<HTMLElement>('#room')!.getBoundingClientRect().width;
      const cqwPerLeftPercent = layerWidth / viewportWidth;
      // Let pointer/state changes land before starting the sample window.
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      const speeds: Record<string, number[]> = Object.fromEntries(
        petIds.map((petId): [string, number[]] => [petId, []]),
      );
      let previous: Record<string, { left: number; time: number }> | null = null;
      const start = performance.now();
      await new Promise<void>((resolve) => {
        const sample = (time: number) => {
          const current = Object.fromEntries(
            petIds.map((petId): [string, { left: number; time: number }] => [
              petId,
              { left: readLeft(petId), time },
            ]),
          );
          if (previous) {
            for (const petId of petIds) {
              const seconds = (time - previous[petId].time) / 1000;
              if (seconds > 0) {
                speeds[petId].push(
                  ((previous[petId].left - current[petId].left) * cqwPerLeftPercent) / seconds,
                );
              }
            }
          }
          previous = current;
          const elapsed = performance.now() - start;
          const enoughFrames = petIds.every((petId) => speeds[petId].length >= 5);
          if (elapsed < durationMs || (!enoughFrames && elapsed < 5000)) {
            requestAnimationFrame(sample);
          } else {
            resolve();
          }
        };
        requestAnimationFrame(sample);
      });
      return Object.fromEntries(
        petIds.map((petId): [string, number] => {
          const sorted = [...speeds[petId]].sort((a, b) => a - b);
          return [petId, sorted[Math.floor(sorted.length / 2)] ?? 0];
        }),
      );
    },
    { petIds: [...petIds], durationMs },
  );
}

test('pets move 60% slower while the mouse is over them', async ({ page }) => {
  await page.addInitScript(() => {
    // A fixed wander target far to the left so the pets walk at full speed
    // across the sample window without picking new targets.
    Math.random = () => 0;
  });

  await startWithSave(page, (save) => {
    const pets = save.pets as SavedPet[];
    const kitten = pets[0];
    kitten.stage = 'grown';
    kitten.name = 'Mimi';
    // Keep the kitten in front of the Wardrobe so the pointer hovers the Pet
    // (not the placed fixture painted behind it) while it has a long runway.
    kitten.position = { x: 20, y: 86 };
    pets.push({
      ...kitten,
      id: 'pet-2',
      definitionId: 'capybara',
      name: 'Mocha',
      position: { x: 39, y: 92 },
      ownedOutfits: [],
      equippedOutfits: [],
    });
  });

  const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
  const capybara = page.locator('[data-testid="pet"][data-pet="capybara"]');
  await expect(kitten).toBeVisible();
  await expect(capybara).toBeVisible();
  await expect(kitten).toHaveAttribute('data-walking', 'true', { timeout: 5000 });
  await expect(capybara).toHaveAttribute('data-walking', 'true', { timeout: 5000 });

  await page.mouse.move(5, 5);
  const free = await measurePetLeftSpeeds(page, ['kitten', 'capybara']);

  const box = (await kitten.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const hovered = await measurePetLeftSpeeds(page, ['kitten', 'capybara']);

  await page.mouse.move(5, 5);
  const freeAgain = await measurePetLeftSpeeds(page, ['kitten', 'capybara']);

  const wanderSpeed = gameConfig.pet.wanderSpeed;
  expect(free.kitten).toBeGreaterThan(wanderSpeed * 0.9);
  expect(free.kitten).toBeLessThan(wanderSpeed * 1.1);
  expect(hovered.kitten / free.kitten).toBeGreaterThan(0.25);
  expect(hovered.kitten / free.kitten).toBeLessThan(0.55);
  expect(hovered.capybara / free.capybara).toBeGreaterThan(0.85);
  expect(hovered.capybara / free.capybara).toBeLessThan(1.15);
  expect(freeAgain.kitten / free.kitten).toBeGreaterThan(0.85);
  expect(freeAgain.kitten / free.kitten).toBeLessThan(1.15);
});

test('a pet resumes full-speed wandering after a finger drops it', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0.99;
  });
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    startingPet(save).position = { x: 20, y: 82 };
  });

  const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(kitten).toBeVisible();
  await expect(kitten).toHaveAttribute('data-walking', 'true', { timeout: 5000 });

  await startPetDrag(page, 'kitten', 31);
  await waitForRoomImages(page);
  await movePetDragToCqw(page, 'kitten', -10, 82, 31);
  await endPetDragAtCqw(page, -10, 82, 31);
  await waitForRoomImages(page);

  const speed = await page.evaluate(async () => {
    const readLeft = () =>
      parseFloat(
        document.querySelector<HTMLElement>('[data-testid="pet"][data-pet="kitten"]')!.style.left,
      );
    const layerWidth = document
      .querySelector<HTMLElement>('[data-testid="room-canvas"]')!
      .getBoundingClientRect().width;
    const viewportWidth = document
      .querySelector<HTMLElement>('#room')!
      .getBoundingClientRect().width;
    const cqwPerLeftPercent = layerWidth / viewportWidth;
    const startLeft = readLeft();
    const start = performance.now();
    await new Promise((resolve) => setTimeout(resolve, 400));
    const endLeft = readLeft();
    return (
      (Math.abs(endLeft - startLeft) / (performance.now() - start)) * 1000 * cqwPerLeftPercent
    );
  });

  expect(speed).toBeGreaterThan(5.5);
  expect(speed).toBeLessThan(7.5);
});

test('equipped accessories bob and flip with the pet while it walks', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0.5;
  });
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.pet.wanderSpeed = 20;
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));

  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    startingPet(save).ownedOutfits = ['sunglasses-cool', 'hat-beanie', 'scarf-cozy', 'shoes'];
    startingPet(save).equippedOutfits = ['sunglasses-cool', 'hat-beanie', 'scarf-cozy', 'shoes'];
    startingPet(save).position = { x: 30, y: 80 };
  });

  const pet = page.getByTestId('pet');
  await expect(pet).toBeVisible();
  await expect(pet).toHaveAttribute('data-walking', 'true', { timeout: 5000 });
  await expect(pet).toHaveAttribute('data-facing', 'left');

  const layer = pet.locator('.pet-layer');
  // The shared layer carries the walk cycle and the left-facing mirror, so
  // the sprite and every accessory overlay move and flip together.
  expect(await layer.evaluate((el) => getComputedStyle(el).animationName)).toContain('walk-bob');
  const scaleX = await layer.evaluate((el) => Number(getComputedStyle(el).scale.split(' ')[0]));
  expect(scaleX).toBe(-1);

  // The sprite is visibly mirrored: its tail sits on the left of its center.
  const tailSide = await page.evaluate(() => {
    const wrap = document.querySelector<HTMLElement>('[data-testid="pet"]')!;
    const sprite = wrap.querySelector<HTMLElement>('.pet')!;
    const tail = wrap.querySelector<SVGGElement>('.pet svg .tail')!;
    const s = sprite.getBoundingClientRect();
    const t = tail.getBoundingClientRect();
    return t.left + t.width / 2 - (s.left + s.width / 2);
  });
  expect(tailSide).toBeLessThan(0);

  // Sample the sprite and an accessory overlay while walking: both bob
  // together and the overlay stays anchored to the sprite.
  const samples = await page.evaluate(async () => {
    const wrap = document.querySelector<HTMLElement>('[data-testid="pet"]')!;
    const sprite = wrap.querySelector<HTMLElement>('.pet')!;
    const overlay = wrap.querySelector<HTMLElement>('.pet-overlay-hat-beanie')!;
    const read = () => {
      const s = sprite.getBoundingClientRect();
      const o = overlay.getBoundingClientRect();
      return {
        spriteY: s.top + s.height / 2,
        overlayY: o.top + o.height / 2,
        offsetY: o.top + o.height / 2 - (s.top + s.height / 2),
      };
    };
    const out = [];
    for (let i = 0; i < 8; i++) {
      out.push(read());
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
    return out;
  });
  const range = (values: number[]) => Math.max(...values) - Math.min(...values);
  const spriteRange = range(samples.map((s) => s.spriteY));
  const overlayRange = range(samples.map((s) => s.overlayY));
  expect(spriteRange).toBeGreaterThan(1);
  expect(overlayRange).toBeGreaterThan(1);
  expect(Math.abs(overlayRange - spriteRange)).toBeLessThan(1);
  expect(range(samples.map((s) => s.offsetY))).toBeLessThan(1);

  // When the pet stops, the walk cycle ends and the accessories settle
  // back into their static positions.
  await expect(pet).not.toHaveAttribute('data-walking', 'true', { timeout: 5000 });
  expect(await layer.evaluate((el) => getComputedStyle(el).animationName)).toBe('none');
  const settled = await page.evaluate(() => {
    const wrap = document.querySelector<HTMLElement>('[data-testid="pet"]')!;
    const layer = wrap.querySelector<HTMLElement>('.pet-layer')!;
    const overlay = wrap.querySelector<HTMLElement>('.pet-overlay-hat-beanie')!;
    const layerBox = layer.getBoundingClientRect();
    const box = overlay.getBoundingClientRect();
    return {
      left: (box.left - layerBox.left) / layerBox.width,
      top: (box.top - layerBox.top) / layerBox.height,
      width: box.width / layerBox.width,
    };
  });
  expect(Math.abs(settled.left - 0.29)).toBeLessThan(0.01);
  expect(Math.abs(settled.top - 0.086)).toBeLessThan(0.01);
  expect(Math.abs(settled.width - 0.42)).toBeLessThan(0.01);
});

test('the walk cycle runs on the shared layer with no accessories equipped', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0.5;
  });
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.pet.wanderSpeed = 20;
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));

  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    startingPet(save).position = { x: 30, y: 80 };
  });

  const pet = page.getByTestId('pet');
  await expect(pet).toBeVisible();
  await expect(pet).toHaveAttribute('data-walking', 'true', { timeout: 5000 });
  await expect(pet.locator('.pet-overlay')).toHaveCount(0);
  const layer = pet.locator('.pet-layer');
  expect(await layer.evaluate((el) => getComputedStyle(el).animationName)).toContain('walk-bob');
});

test('the kitten craves a snack and becomes super happy after eating it', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.pet.snackCravingChance = 1;
  config.pet.snackCravingCooldownSeconds = 1;
  config.pet.snackCravingSeconds = 30;
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));

  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
  });

  const kitten = page.getByTestId('pet');
  await expect(kitten).toBeVisible();
  await expect(page.getByTestId('snack-box')).toBeVisible();
  await expect(page.getByTestId('pet-desire')).toBeVisible({ timeout: 5000 });

  // Tap the snack box (touch fallback) to feed the craving.
  await page.getByTestId('snack-box').click();
  await expect(page.getByTestId('pet-desire')).toBeHidden();
  await expect(kitten).toHaveAttribute('data-expression', 'super-happy');
  await expect(kitten.locator('.face-super-happy')).toBeVisible();

  // The super-happy mood plays its own bouncy, sparkly animation on the
  // shared inner layer so the sprite and accessories hop together.
  await expect(kitten.locator('.face-super-happy .sparkle').first()).toBeVisible();
  expect(
    await kitten.locator('.pet-layer').evaluate((el) => getComputedStyle(el).animationName),
  ).toContain('super-happy-hop');
  expect(
    await kitten.locator('.pet svg').evaluate((el) => getComputedStyle(el).animationName),
  ).not.toContain('super-happy-hop');
  expect(
    await kitten.locator('.pet svg .tail').evaluate((el) => getComputedStyle(el).animationName),
  ).toContain('super-tail-wag');

  // The kitten munches a cookie with crumbs falling left and right, and
  // blinking hearts float around its head for a few seconds.
  await expect(page.getByTestId('pet-cookie')).toBeVisible();
  await expect(page.getByTestId('crumb')).toHaveCount(6);
  await expect(page.getByTestId('pet-hearts')).toBeVisible();
  await expect(page.getByTestId('pet-hearts').locator('.pet-heart')).toHaveCount(5);

  // A snack without a craving is still eaten, but only makes the pet happy.
  await page.getByTestId('snack-box').click();
  await expect(kitten).toHaveAttribute('data-expression', 'happy');
  await expect(kitten.locator('.face-happy')).toBeVisible();
  // The super-happy animation stops once the expression reverts.
  expect(
    await kitten.locator('.pet-layer').evaluate((el) => getComputedStyle(el).animationName),
  ).not.toContain('super-happy-hop');
  expect(
    await kitten.locator('.pet svg .tail').evaluate((el) => getComputedStyle(el).animationName),
  ).not.toContain('super-tail-wag');
  await expect(page.getByTestId('pet-cookie')).toBeHidden({ timeout: 5000 });
});

test('equipped accessories hop with the pet during the super-happy expression', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.pet.snackCravingChance = 1;
  config.pet.itemDesireChance = 0;
  config.pet.snackCravingCooldownSeconds = 60;
  config.pet.itemDesireCooldownSeconds = 1;
  config.pet.snackCravingSeconds = 30;
  // Keep the snack mood stable and the Pet in place across the sample window
  // so the app neither re-renders the Pet nor mixes walk motion into the hop.
  config.pet.eatingSeconds = 30;
  config.pet.heartsSeconds = 30;
  config.pet.superHappySeconds = 30;
  config.pet.wanderSpeed = 0;
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));

  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    startingPet(save).ownedOutfits = ['sunglasses-cool', 'hat-beanie', 'scarf-cozy', 'shoes'];
    startingPet(save).equippedOutfits = ['sunglasses-cool', 'hat-beanie', 'scarf-cozy', 'shoes'];
  });

  const pet = page.getByTestId('pet');
  await expect(pet).toBeVisible();
  await expect(page.locator('.pet-overlay')).toHaveCount(4);
  await expect(page.getByTestId('pet-desire')).toBeVisible({ timeout: 5000 });
  await page.getByTestId('snack-box').click();
  await expect(pet).toHaveAttribute('data-expression', 'super-happy');

  // The hop lives on the shared inner layer, not on the sprite or wrapper.
  expect(
    await pet.locator('.pet-layer').evaluate((el) => getComputedStyle(el).animationName),
  ).toContain('super-happy-hop');
  expect(
    await pet.locator('.pet svg').evaluate((el) => getComputedStyle(el).animationName),
  ).not.toContain('super-happy-hop');
  expect(
    await pet.evaluate((el) => getComputedStyle(el).animationName),
  ).not.toContain('super-happy-hop');

  // Sample the hop: the shared layer moves while every accessory stays at a
  // fixed layout position inside that layer, so the accessories hop with the
  // sprite instead of drifting away from it. Re-query the DOM each frame so a
  // re-render cannot leave the sampler holding detached nodes.
  const samples = await page.evaluate(async () => {
    const out: { layerTop: number; offsets: number[][] }[] = [];
    const start = performance.now();
    while (performance.now() - start < 800 || (out.length < 5 && performance.now() - start < 4000)) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const wrap = document.querySelector<HTMLElement>('[data-testid="pet"]');
      const layer = wrap?.querySelector<HTMLElement>('.pet-layer');
      const overlays = wrap ? [...wrap.querySelectorAll<HTMLElement>('.pet-overlay')] : [];
      if (!layer || layer.clientWidth <= 0 || overlays.length !== 4) continue;
      const width = layer.clientWidth;
      out.push({
        layerTop: layer.getBoundingClientRect().top,
        offsets: overlays.map((el) => [el.offsetLeft / width, el.offsetTop / width]),
      });
    }
    return out;
  });

  expect(samples.length).toBeGreaterThan(1);
  const layerTops = samples.map((s) => s.layerTop);
  expect(Math.max(...layerTops) - Math.min(...layerTops)).toBeGreaterThan(1);
  for (let i = 0; i < 4; i++) {
    const xs = samples.map((s) => s.offsets[i][0]);
    const ys = samples.map((s) => s.offsets[i][1]);
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(0.01);
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(0.01);
  }

  // The hop stops when the expression reverts.
  await page.getByTestId('snack-box').click();
  await expect(pet).toHaveAttribute('data-expression', 'happy');
  expect(
    await pet.locator('.pet-layer').evaluate((el) => getComputedStyle(el).animationName),
  ).not.toContain('super-happy-hop');
});

test('cookies deplete, the jar empties and cookies can be bought in the shop', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 2;
  });

  const jar = page.getByTestId('snack-box');
  const indicator = page.getByTestId('cookie-indicator');
  await expect(jar).toHaveAttribute('data-cookies', '3');
  await expect(indicator).toHaveText('🍪 3');

  // Eat all three cookies: the jar empties, the count drops, and feeding stops working.
  for (let i = 0; i < 3; i++) {
    await jar.click();
    await expect(indicator).toHaveText(`🍪 ${2 - i}`);
  }
  await expect(jar).toHaveAttribute('data-cookies', '0');
  await jar.click();
  await expect(page.getByTestId('pet-cookie')).toHaveCount(0);

  // Buy three cookies for one coin in the shop.
  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-category-snacks').click();
  await expect(page.getByTestId('catalog-cookies-count')).toContainText('0');
  await page.getByTestId('catalog-action-cookies').click();
  await expect(page.getByTestId('catalog-cookies-count')).toContainText('3');
  await expect(indicator).toHaveText('🍪 3');
  await page.getByTestId('leave-catalog').click();
  await expect(jar).toHaveAttribute('data-cookies', '3');
  await expect(page.locator('.coins')).toHaveText('🪙 1');
  await expect(indicator).toHaveText('🍪 3');
});

test('the kitten desires a placed item and becomes super happy after playing with it', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.pet.snackCravingChance = 0;
  config.pet.itemDesireChance = 1;
  config.pet.itemDesireCooldownSeconds = 1;
  config.pet.itemDesireSeconds = 30;
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));

  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    startingPet(save).position = { x: catalogPlacement('trampoline').x + 14, y: 82 };
    save.ownedItems = ['trampoline'];
    save.placedFurniture = ['rug', 'window', 'trampoline'];
  });

  const kitten = page.getByTestId('pet');
  await expect(kitten).toBeVisible();
  await expect(page.getByTestId('pet-desire')).toBeVisible({ timeout: 5000 });
  await expect(page.getByTestId('pet-desire').locator('img')).toHaveAttribute(
    'src',
    'assets/items/trampoline.svg',
  );

  // Drag the kitten onto the desired item at its resolved placement.
  const trampoline = catalogPlacement('trampoline');
  await panRoomToCqw(page, trampoline.x);
  await dragPetOnto(page, 'kitten', trampoline.x, trampoline.y);
  await expect(page.getByTestId('pet-desire')).toBeHidden();
  await expect(kitten).toHaveAttribute('data-expression', 'super-happy');
  // The super-happy animation composes with the trampoline bounce: the
  // wrapper keeps bouncing while the tail wags and the sparkles twinkle.
  expect(
    await kitten.locator('.pet svg .tail').evaluate((el) => getComputedStyle(el).animationName),
  ).toContain('super-tail-wag');
  expect(
    await kitten.locator('.face-super-happy .sparkle').first().evaluate(
      (el) => getComputedStyle(el).animationName,
    ),
  ).toContain('super-sparkle');
});

test('the kitten shows facial expressions and becomes very happy after a tap', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.pet.veryHappySeconds = 1;
  config.pet.expressionCooldownSeconds = 1;
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));

  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
  });

  const kitten = page.getByTestId('pet');
  await expect(kitten).toBeVisible();
  await expect(kitten).toHaveAttribute('data-expression', 'neutral');
  await expect(kitten.locator('.face-neutral')).toBeVisible();
  await expect(kitten.locator('.face-very-happy')).toBeHidden();

  // The kitten wanders continuously, so dispatch the tap directly.
  await page.evaluate(() => {
    const pet = document.querySelector<HTMLElement>('[data-testid="pet"]')!;
    const bounds = pet.getBoundingClientRect();
    const point = {
      pointerId: 14,
      pointerType: 'touch',
      clientX: bounds.x + bounds.width / 2,
      clientY: bounds.y + bounds.height / 2,
      bubbles: true,
    };
    pet.dispatchEvent(new PointerEvent('pointerdown', point));
    window.dispatchEvent(new PointerEvent('pointerup', point));
  });
  await expect(kitten).toHaveAttribute('data-expression', 'very-happy');
  await expect(kitten.locator('.face-very-happy')).toBeVisible();
  await expect(kitten.locator('.face-neutral')).toBeHidden();

  // After the very happy window the expression returns to neutral.
  await expect(kitten).toHaveAttribute('data-expression', 'neutral', { timeout: 5000 });
});

test('completing a room prompt shows the celebration', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 5;
  });

  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-action-sofa').click();
  await expect(page.getByTestId('celebration')).toBeVisible({ timeout: 5000 });
});

test('room prompts appear as suggestion cards and mark completion', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 8;
  });

  // The prompt list is hidden until the tasks button is pressed, and the
  // button shows an unread dot while prompts are open.
  await expect(page.getByTestId('prompt-card-try-trampoline')).toBeHidden();
  await expect(page.getByTestId('tasks-badge')).toBeVisible();
  await page.getByTestId('toggle-prompts').click();
  await expect(page.getByTestId('tasks-badge')).toBeHidden();

  // Both prompts are incomplete: friendly cards with description and picture.
  await expect(page.getByTestId('prompt-card-try-trampoline')).toBeVisible();
  await expect(page.getByTestId('prompt-card-try-trampoline')).toContainText('Hüpfe auf dem Trampolin!');
  await expect(page.getByTestId('prompt-card-cozy-corner')).toBeVisible();
  await expect(page.getByTestId('prompt-card-cozy-corner')).toContainText('Gestalte eine gemütliche Ecke mit einem Sofa.');

  // Buying the trampoline owns it but the prompt still needs an interaction.
  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-action-trampoline').click();
  await page.getByTestId('leave-catalog').click();
  await expect(page.getByTestId('prompt-card-try-trampoline')).toBeVisible();
  await expect(page.getByTestId('prompt-card-try-trampoline-done')).toBeHidden();

  // Interacting with the placed trampoline completes the prompt: celebration +
  // the incomplete card is replaced by a completion mark.
  await page.getByTestId('pet').dispatchEvent('dragstart');
  await page.getByTestId('placed-trampoline').dispatchEvent('dragover');
  await page.getByTestId('placed-trampoline').dispatchEvent('drop');
  await expect(page.getByTestId('celebration')).toBeVisible({ timeout: 5000 });
  await expect(page.getByTestId('prompt-card-try-trampoline')).toBeHidden();
  await expect(page.getByTestId('prompt-card-try-trampoline-done')).toBeVisible();

  // Buying the sofa completes the ownership-only prompt immediately.
  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-action-sofa').click();
  await page.getByTestId('leave-catalog').click();
  await expect(page.getByTestId('celebration').first()).toBeVisible({ timeout: 5000 });
  await expect(page.getByTestId('prompt-card-cozy-corner')).toBeHidden();
  await expect(page.getByTestId('prompt-card-cozy-corner-done')).toBeVisible();

  // The swing prompt needs both owning and interacting with the swing.
  await expect(page.getByTestId('prompt-card-try-swing')).toBeVisible();
  await expect(page.getByTestId('prompt-card-try-swing')).toContainText('Schaukel auf der Schaukel!');
  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-action-swing').click();
  await page.getByTestId('leave-catalog').click();
  await expect(page.getByTestId('prompt-card-try-swing')).toBeVisible();
  await page.getByTestId('pet').dispatchEvent('dragstart');
  await page.getByTestId('placed-swing').dispatchEvent('dragover');
  await page.getByTestId('placed-swing').dispatchEvent('drop');
  await expect(page.getByTestId('prompt-card-try-swing')).toBeHidden();
  await expect(page.getByTestId('prompt-card-try-swing-done')).toBeVisible();

  // Dropping the pet on the wardrobe opens the closet and completes the wardrobe prompt.
  await expect(page.getByTestId('prompt-card-visit-wardrobe')).toBeVisible();
  await expect(page.getByTestId('prompt-card-visit-wardrobe')).toContainText('Besuche den Kleiderschrank!');
  await page.getByTestId('pet').dispatchEvent('dragstart');
  await page.getByTestId('placed-wardrobe').dispatchEvent('dragover');
  await page.getByTestId('placed-wardrobe').dispatchEvent('drop');
  await expect(page.getByTestId('closet-stage')).toBeVisible();
  await page.getByTestId('leave-closet').click();
  await expect(page.getByTestId('prompt-card-visit-wardrobe')).toBeHidden();
  await expect(page.getByTestId('prompt-card-visit-wardrobe-done')).toBeVisible();

  // With every prompt done, closing the list leaves no unread dot.
  await page.getByTestId('toggle-prompts').click();
  await expect(page.getByTestId('tasks-badge')).toBeHidden();
});

test('loads cleanly on phone and desktop layouts', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(String(error)));

  await page.setViewportSize({ width: 390, height: 844 });
  await startFresh(page);
  await expect(page.getByTestId('egg')).toBeVisible();
  await expect(page.locator('[data-testid^="placed-"]')).toHaveCount(2);
  for (const id of ['toggle-prompts', 'open-minigame', 'open-catalog']) {
    await expect(page.getByTestId(id)).toBeVisible();
  }

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.reload();
  await expect(page.getByTestId('egg')).toBeVisible();
  await expect(page.locator('[data-testid^="placed-"]')).toHaveCount(2);

  expect(problems).toEqual([]);
});

test('controls sit in the upper area; the HUD shows only counters and settings', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 5;
  });

  // Pet names are not drawn in the HUD or over the Wardrobe; they live in the Closet dialog.
  const hud = page.locator('#hud');
  await expect(hud.getByTestId('pet-name')).toHaveCount(0);
  await expect(hud.getByTestId('name-pet')).toHaveCount(0);
  await expect(page.locator('#room').getByTestId('pet-name')).toHaveCount(0);

  // The settings hamburger sits at the HUD right; language moved into its dialog.
  await expect(hud.getByTestId('open-settings')).toBeVisible();
  await expect(hud.getByTestId('language-selector')).toHaveCount(0);
  await expect(page.locator('#room').getByTestId('settings-overlay')).toHaveCount(0);

  // HUD layout: coins and cookies left, settings right.
  const hudBox = (await hud.boundingBox())!;
  const settingsBox = (await hud.getByTestId('open-settings').boundingBox())!;
  const coinsBox = (await hud.locator('.coins').boundingBox())!;
  const cookiesBox = (await hud.getByTestId('cookie-indicator').boundingBox())!;
  expect(coinsBox.x - hudBox.x).toBeLessThan(30);
  expect(cookiesBox.x).toBeGreaterThanOrEqual(coinsBox.x + coinsBox.width);
  expect(cookiesBox.x + cookiesBox.width).toBeLessThan(settingsBox.x);
  expect(hudBox.x + hudBox.width - (settingsBox.x + settingsBox.width)).toBeLessThan(30);

  // Every action button sits in the upper half of the room.
  const roomBox = await page.locator('#room').boundingBox();
  for (const id of ['toggle-prompts', 'open-minigame', 'open-catalog']) {
    const box = await page.getByTestId(id).boundingBox();
    expect(box, id).not.toBeNull();
    expect(box!.y + box!.height, `${id} must sit above the room's vertical center`).toBeLessThan(
      roomBox!.y + roomBox!.height / 2,
    );
  }

  // The prompt cards sit in the upper half too, clear of the walkable floor.
  await page.getByTestId('toggle-prompts').click();
  const card = await page.getByTestId('prompt-card-try-trampoline').boundingBox();
  expect(card, 'prompt card').not.toBeNull();
  expect(card!.y + card!.height).toBeLessThan(roomBox!.y + roomBox!.height / 2);

  // The window is no longer pre-placed, so no window element should be in the room.
  await expect(page.locator('img[src$="window.svg"]')).toHaveCount(0);

  // The prompt cards must not cover any button (they would block taps).
  const controlIds = ['toggle-prompts', 'open-minigame', 'open-catalog'];
  for (const cardId of ['prompt-card-try-trampoline', 'prompt-card-cozy-corner', 'prompt-card-try-swing']) {
    const cardBox = await page.getByTestId(cardId).boundingBox();
    for (const id of controlIds) {
      const box = await page.getByTestId(id).boundingBox();
      expect(
        box!.x >= cardBox!.x + cardBox!.width ||
          box!.x + box!.width <= cardBox!.x ||
          box!.y >= cardBox!.y + cardBox!.height ||
          box!.y + box!.height <= cardBox!.y,
        `${cardId} must not overlap ${id}`,
      ).toBe(true);
    }
  }
});

test('a fresh save draws its starting pet from all configured pets and shows its egg', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  expect(config.pets.startingPetId).toBeUndefined();
  expect(config.pets.list.map((pet: { id: string }) => pet.id)).toEqual([
    'kitten',
    'capybara',
    'reindeer',
    'zebra',
    'sloth',
    'turtle',
  ]);
  expect(
    config.pets.list.every((pet: { eggPrice?: number }) => (pet.eggPrice ?? 0) > 0),
  ).toBe(true);

  // floor(0.4 * 6) = 2, so this fresh save starts with the reindeer.
  await startFresh(page, { starterRandom: 0.4 });
  await page.waitForFunction((key) => localStorage.getItem(key) !== null, SAVE_KEY);
  const save = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
  expect(save.version).toBe(9);
  expect(save.pets).toHaveLength(1);
  expect((save.pets as { definitionId: string }[])[0].definitionId).toBe('reindeer');
  await expect(page.getByTestId('egg').locator('#rd-egg-shell')).toHaveCount(1);

  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-category-eggs').click();
  await expect(page.getByTestId('catalog-egg-capybara')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-busy-capybara')).toHaveText('Immer nur ein Ei auf einmal!');
  await expect(page.getByTestId('catalog-egg-kitten')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-reindeer')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-zebra')).toBeVisible();
});

test('the Room and Closet render the active pet sprite from config', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  const customSprite = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g class="custom-pet-marker"></g></svg>';
  config.pets.list[0].assets.sprite = 'assets/custom-pet.svg';
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));
  await page.route('**/assets/custom-pet.svg', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: customSprite }),
  );

  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
  });

  const roomPet = page.getByTestId('pet');
  await expect(roomPet).toBeVisible();
  await expect(roomPet.locator('.custom-pet-marker')).toHaveCount(1);

  await openCloset(page);
  await expect(page.locator('.closet-pet .custom-pet-marker')).toHaveCount(1);
});

test('the Starter Egg and Hatchling use the active pet assets from config', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  );
  config.pets.list[0].assets.egg = 'assets/custom-egg.svg';
  config.pets.list[0].assets.hatchling = 'assets/custom-hatchling.svg';
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));
  await page.route('**/assets/custom-egg.svg', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 120"><g class="egg-body"><g class="custom-egg-marker"></g></g></svg>',
    }),
  );
  await page.route('**/assets/custom-hatchling.svg', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g class="hatch"><g class="custom-hatchling-marker"></g></g></svg>',
    }),
  );

  await startFresh(page);
  await expect(page.getByTestId('egg').locator('.custom-egg-marker')).toHaveCount(1);
  const savedCoat = await page.evaluate((key) => {
    const save = JSON.parse(localStorage.getItem(key)!) as {
      pets: { coat: { palette: string; pattern: string; fur: string; belly: string; markings: string } }[];
    };
    return save.pets[0].coat;
  }, SAVE_KEY);

  await page.goto('/?debug');
  page.once('dialog', (dialog) => {
    void dialog.dismiss();
  });
  await page.getByTestId('debug-instant-hatch').click();
  const hatchling = page.getByTestId('hatchling');
  await expect(hatchling.locator('.custom-hatchling-marker')).toHaveCount(1);
  await expect(hatchling).toHaveAttribute('data-palette', savedCoat.palette);
  await expect(hatchling).toHaveAttribute('data-pattern', savedCoat.pattern);
});

test('a drawn coat shows on the Hatchling, Grown Pet, Closet close-up, and Cookie Jump and survives reload', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  ) as Config;
  config.egg = { tapCountRange: [2, 2] };
  config.baby = { feedCountRange: [2, 2] };
  freezePets(config);
  config.pet.expressionCooldownSeconds = 999;
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));

  const kittenPalettes = JSON.parse(
    readFileSync(
      new URL(`../../public/${config.pets.list[0].assets.palettes}`, import.meta.url),
      'utf-8',
    ),
  ) as Record<string, Record<string, string>>;

  // Fresh save draws: starter 0 → kitten, palette 0.25 → ginger, pattern 0.6 → socks.
  // Everything after that deterministically falls back to 0.99 (cookie-jump selection).
  await page.addInitScript(
    ({ key, flag, initialQueue }) => {
      const fresh = !localStorage.getItem(flag);
      if (fresh) {
        localStorage.setItem(flag, '1');
        localStorage.removeItem(key);
      }
      const holder = {
        queue: fresh ? [...initialQueue] : [],
        fallback: 0.99,
      };
      (window as unknown as { __coatRandom?: typeof holder }).__coatRandom = holder;
      Math.random = () => {
        const current = (window as unknown as { __coatRandom: typeof holder }).__coatRandom;
        if (current.queue.length > 0) return current.queue.shift()!;
        return current.fallback;
      };
    },
    { key: SAVE_KEY, flag: CLEAR_FLAG, initialQueue: [0, 0.25, 0.6, 0, 0] },
  );
  await page.goto('/');

  const readSavedCoat = () =>
    page.evaluate((key) => {
      const save = JSON.parse(localStorage.getItem(key)!) as {
        pets: { coat: { palette: string; pattern: string; fur: string; belly: string; markings: string } }[];
      };
      return save.pets[0].coat;
    }, SAVE_KEY);
  const drawnCoat = (palette: string, pattern: string) => ({
    palette,
    pattern,
    fur: palette,
    belly: palette,
    markings: palette,
  });
  const expectPalette = (state: RenderedCoatState, paletteId: string) => {
    expect(state.palette).toBe(paletteId);
    const palette = kittenPalettes[paletteId];
    for (const role of PALETTE_ROLES) {
      expect(state.customProperties[role], `${role} custom property`).toBe(palette[role]);
    }
  };

  await expect(page.getByTestId('egg')).toBeVisible();
  await expect.poll(readSavedCoat).toEqual(drawnCoat('ginger', 'socks'));

  // Hatch naturally so the Hatchling renders with the same coat.
  const egg = page.getByTestId('egg');
  await egg.click();
  await expect(egg).toHaveAttribute('data-cracks', '1');
  await page.waitForTimeout(1100);
  const prompt = captureNextPrompt(page, (dialog) => {
    void dialog.dismiss();
  });
  await egg.click();
  await expect(page.getByTestId('hatchling')).toBeVisible({ timeout: 8000 });
  expect(prompt.defaultValue).not.toBe('');

  const hatchlingState = await renderedCoatState(page, '[data-testid="hatchling"]');
  expect(hatchlingState.pet).toBe('kitten');
  expect(hatchlingState.pattern).toBe('socks');
  expectPalette(hatchlingState, 'ginger');
  expect(hatchlingState.hasInlineSvg).toBe(true);
  expect(hatchlingState.visiblePatterns).toEqual(['socks']);
  expect(hatchlingState.hiddenPatternLayers).toBeGreaterThan(0);
  const hatchBob = await page
    .getByTestId('hatchling')
    .locator('svg .hatch')
    .evaluate((el) => getComputedStyle(el).animationName);
  expect(hatchBob).toContain('bob');
  const hatchEyeAnimation = await page
    .getByTestId('hatchling')
    .locator('svg .eye')
    .first()
    .evaluate((el) => getComputedStyle(el).animationName);
  expect(hatchEyeAnimation).toContain('eye-blink');

  await expect.poll(readSavedCoat).toEqual(drawnCoat('ginger', 'socks'));
  await feedHatchling(page);

  const roomPet = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(roomPet).toBeVisible({ timeout: 8000 });
  const roomState = await renderedCoatState(page, '[data-testid="pet"][data-pet="kitten"]');
  expect(roomState.pet).toBe('kitten');
  expect(roomState.pattern).toBe('socks');
  expectPalette(roomState, 'ginger');
  expect(roomState.visiblePatterns).toEqual(['socks']);
  expect(roomState.hiddenPatternLayers).toBeGreaterThan(0);

  // Reload keeps the saved coat and re-renders the same root state.
  await page.reload();
  await expect(roomPet).toBeVisible();
  const reloadedRoomState = await renderedCoatState(page, '[data-testid="pet"][data-pet="kitten"]');
  expect(reloadedRoomState).toEqual(roomState);
  expect(await readSavedCoat()).toEqual(drawnCoat('ginger', 'socks'));

  // Closet close-up shows the same coat.
  await openCloset(page);
  const closetState = await renderedCoatState(page, '[data-testid="closet-pet"]');
  expect(closetState.pet).toBe('kitten');
  expect(closetState.pattern).toBe('socks');
  expectPalette(closetState, 'ginger');
  expect(closetState.visiblePatterns).toEqual(['socks']);
  expect(closetState.hiddenPatternLayers).toBeGreaterThan(0);
  await page.getByTestId('leave-closet').click();

  // Cookie Jump renders the same active Pet sprite with its coat.
  await page.getByTestId('open-minigame').click();
  await expect(page.getByTestId('cookie-jump-scene')).toBeVisible();
  const cookieState = await renderedCoatState(page, '[data-testid="cookie-jump-pet"]');
  expect(cookieState.pet).toBe('kitten');
  expect(cookieState.pattern).toBe('socks');
  expectPalette(cookieState, 'ginger');
  expect(cookieState.visiblePatterns).toEqual(['socks']);
  expect(cookieState.hasInlineSvg).toBe(true);
  await expect(page.getByTestId('cookie-jump-pet').locator('svg #iris')).toHaveCount(1);
  const cookieJumpPet = page.getByTestId('cookie-jump-pet');
  await expect(cookieJumpPet).toHaveAttribute('aria-label', /.+/);
  const cookieFaces = await cookieJumpPet.evaluate((root) =>
    [...root.querySelectorAll<SVGGElement>('svg .face')]
      .filter((face) => getComputedStyle(face).display !== 'none')
      .map((face) => [...face.classList].find((name) => name.startsWith('face-'))),
  );
  expect(cookieFaces).toEqual(['face-neutral']);
  const cookieEyeAnimation = await cookieJumpPet
    .locator('svg .eye')
    .first()
    .evaluate((el) => getComputedStyle(el).animationName);
  expect(cookieEyeAnimation).toContain('eye-blink');
  await page.getByTestId('leave-minigame').click();
  await expect(page.getByTestId('cookie-jump-scene')).toBeHidden();

  // Reset draws a fresh starter with different randomness and a different coat.
  await page.keyboard.press('d');
  await expect(page.getByTestId('debug-menu')).toBeVisible();
  await page.evaluate((values) => {
    const holder = (window as unknown as {
      __coatRandom?: { queue: number[]; fallback: number };
    }).__coatRandom;
    if (!holder) throw new Error('random holder missing');
    holder.queue = values;
    document.querySelector<HTMLButtonElement>('[data-testid="debug-reset-game"]')!.click();
  }, [0, 0.5, 0.8, 0, 0]);
  await expect(page.getByTestId('egg')).toBeVisible();
  await expect.poll(readSavedCoat).toEqual(drawnCoat('smoke', 'calico'));

  // The reset hatchling renders the freshly drawn coat.
  page.once('dialog', (dialog) => {
    void dialog.dismiss();
  });
  await page.getByTestId('debug-instant-hatch').click();
  await expect(page.getByTestId('hatchling')).toBeVisible();
  const freshHatchlingState = await renderedCoatState(page, '[data-testid="hatchling"]');
  expect(freshHatchlingState.pattern).toBe('calico');
  expectPalette(freshHatchlingState, 'smoke');
  expect(freshHatchlingState.visiblePatterns).toEqual(['calico']);
});

test('a malformed palette asset resolves from the configured Pet asset path and keeps SVG fallbacks', async ({ page }) => {
  await routeConfig(page, (config) => {
    config.pets.list[0].assets.palettes = 'assets/custom-kitten-palettes.json';
  });
  await page.route('**/assets/custom-kitten-palettes.json', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        ginger: { furLight: '#112233', furMid: null, outline: 'not-a-color' },
        broken: 5,
      }),
    }),
  );
  await startWithSave(page, (save) => {
    growPet(save, {
      coat: { palette: 'ginger', pattern: 'plain', fur: 'ginger', belly: 'ginger', markings: 'ginger' },
    });
  });

  const roomPet = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(roomPet).toBeVisible();
  const state = await renderedCoatState(page, '[data-testid="pet"][data-pet="kitten"]');
  expect(state.palette).toBe('ginger');
  expect(state.pattern).toBe('plain');
  expect(state.customProperties.furLight).toBe('#112233');
  for (const role of PALETTE_ROLES) {
    if (role === 'furLight') continue;
    expect(state.customProperties[role], `${role} stays unset for SVG fallback`).toBe('');
  }
  expect(state.visiblePatterns).toEqual([]);
  const furStops = await roomPet.evaluate((root) =>
    [...root.querySelectorAll<SVGStopElement>('svg #fur stop')]
      .slice(0, 2)
      .map((stop) => getComputedStyle(stop).stopColor),
  );
  expect(furStops).toEqual(['rgb(17, 34, 51)', 'rgb(255, 220, 174)']);

  await page.unroute('**/assets/custom-kitten-palettes.json');
  await page.route('**/assets/custom-kitten-palettes.json', (route) =>
    route.fulfill({ contentType: 'application/json', body: 'null' }),
  );
  await page.reload();
  await expect(roomPet).toBeVisible();
  const nullAssetState = await renderedCoatState(page, '[data-testid="pet"][data-pet="kitten"]');
  expect(nullAssetState.palette).toBe('cream');
  expect(nullAssetState.pattern).toBe('plain');
  for (const role of PALETTE_ROLES) {
    expect(nullAssetState.customProperties[role], `${role} unset`).toBe('');
  }
  expect(nullAssetState.visiblePatterns).toEqual([]);
});

test('saved Coat section palettes render on the Grown Pet in the Room and its Closet close-up', async ({ page }) => {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  ) as Config;
  freezePets(config);
  config.pet.expressionCooldownSeconds = 999;
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));

  const kittenPalettes = JSON.parse(
    readFileSync(
      new URL(`../../public/${config.pets.list[0].assets.palettes}`, import.meta.url),
      'utf-8',
    ),
  ) as Record<string, Record<string, string>>;

  await startWithSave(page, (save) => {
    growPet(save, {
      coat: {
        palette: 'ginger',
        pattern: 'tabby',
        fur: 'smoke',
        belly: 'cream',
        markings: 'tuxedo',
      },
    });
  });

  const expectSections = (state: RenderedCoatState) => {
    expect(state.palette).toBe('ginger');
    expect(state.pattern).toBe('tabby');
    for (const role of ['furLight', 'furMid', 'furDark', 'outline'] as const) {
      expect(state.customProperties[role], `${role} from Fur palette`).toBe(
        kittenPalettes.smoke[role],
      );
    }
    for (const role of ['bellyLight', 'bellyDark'] as const) {
      expect(state.customProperties[role], `${role} from Belly palette`).toBe(
        kittenPalettes.cream[role],
      );
    }
    expect(state.customProperties.marking, 'marking from Markings palette').toBe(
      kittenPalettes.tuxedo.marking,
    );
  };

  const roomPet = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(roomPet).toBeVisible();
  const roomState = await renderedCoatState(page, '[data-testid="pet"][data-pet="kitten"]');
  expectSections(roomState);
  expect(roomState.visiblePatterns).toEqual(['tabby']);

  await openCloset(page);
  const closetState = await renderedCoatState(page, '[data-testid="closet-pet"]');
  expectSections(closetState);
  expect(closetState.visiblePatterns).toEqual(['tabby']);
  await page.getByTestId('leave-closet').click();

  await page.reload();
  await expect(roomPet).toBeVisible();
  expectSections(await renderedCoatState(page, '[data-testid="pet"][data-pet="kitten"]'));
  const saved = await savedGame(page);
  expect(saved.pets[0].coat).toEqual({
    palette: 'ginger',
    pattern: 'tabby',
    fur: 'smoke',
    belly: 'cream',
    markings: 'tuxedo',
  });
});

test('each interactable is at least ~2× pet sprite width, stays in the Room canvas, and does not overlap', async ({ page }) => {
  await page.setViewportSize(PHONE_VIEWPORT);
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.ownedItems = ['sofa', 'trampoline', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'trampoline', 'swing'];
  });
  await waitForRoomImages(page);

  const interactables = ['wardrobe', 'sofa', 'trampoline', 'swing'];
  const inspect = () =>
    page.evaluate((ids) => {
      const layerBox = document
        .querySelector<HTMLElement>('[data-testid="room-canvas"]')!
        .getBoundingClientRect();
      const petBox = document.querySelector<HTMLElement>('[data-testid="pet"]')!.getBoundingClientRect();
      const boxes = ids.map((id) => {
        const box = document
          .querySelector<HTMLElement>(`[data-testid="placed-${id}"]`)!
          .getBoundingClientRect();
        return {
          id,
          width: box.width,
          insideCanvas:
            box.left >= layerBox.left - 1 &&
            box.right <= layerBox.right + 1 &&
            box.top >= layerBox.top - 1 &&
            box.bottom <= layerBox.bottom + 1,
        };
      });
      return { petWidth: petBox.width, boxes };
    }, interactables);

  await expect(page.getByTestId('pet')).toBeVisible();
  for (const id of interactables) {
    await expect(page.getByTestId(`placed-${id}`)).toBeVisible();
  }

  for (const viewport of [PHONE_VIEWPORT, DESKTOP_VIEWPORT]) {
    await page.setViewportSize(viewport);
    await expect
      .poll(async () => {
        const result = await inspect();
        return {
          disjoint: intersectingPairs(await measurePlacedBoxes(page, interactables)),
          allInside: result.boxes.every((box) => box.insideCanvas),
        };
      })
      .toEqual({ disjoint: [], allInside: true });
    const result = await inspect();

    for (const box of result.boxes) {
      expect(box.width, `${box.id} width`).toBeGreaterThanOrEqual(result.petWidth * 2 * 0.98);
      expect(box.insideCanvas, `${box.id} inside canvas`).toBe(true);
    }
  }
});

// ---------------------------------------------------------------------------
// Floor depth layering
// ---------------------------------------------------------------------------

/** Routes a test-tuned copy of the game config before the page boots. */
async function routeConfig(page: Page, mutate: (config: Config) => void): Promise<void> {
  const config = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  ) as Config;
  mutate(config);
  await page.route('**/config/game.json', (route) => route.fulfill({ json: config }));
}

/** Freezes wandering and autonomous play so seeded positions stay put. */
function freezePets(config: Config): void {
  config.pet.wanderSpeed = 0;
  config.pet.autonomousInteractionChance = 0;
  config.pet.snackCravingChance = 0;
  config.pet.itemDesireChance = 0;
}

const DESKTOP_VIEWPORT = { width: 1280, height: 720 } as const;
const PHONE_VIEWPORT = { width: 390, height: 844 } as const;

/** Starts a Room with frozen wandering/autonomous play and optional extra config. */
async function startFrozenRoom(
  page: Page,
  viewport: { width: number; height: number },
  seed: (save: Record<string, unknown>) => void,
  configure?: (config: Config) => void,
): Promise<void> {
  await page.setViewportSize(viewport);
  await routeConfig(page, (config) => {
    freezePets(config);
    configure?.(config);
  });
  await startWithSave(page, seed);
}

/** Turns the first seeded Pet into a grown Pet with the given overrides. */
function growPet(
  save: Record<string, unknown>,
  overrides: Partial<SavedPet> = {},
): SavedPet {
  const pet = startingPet(save);
  pet.stage = 'grown';
  pet.name = 'Mimi';
  const { position, ...rest } = overrides;
  Object.assign(pet, rest);
  if (position) pet.position = { ...position };
  return pet;
}

/** Adds the capybara as a second grown Pet cloned from the starting Pet. */
function addSecondPet(
  save: Record<string, unknown>,
  overrides: Partial<SavedPet> = {},
): SavedPet {
  const first = startingPet(save);
  const { position, ...rest } = overrides;
  const pet: SavedPet = {
    ...first,
    id: 'pet-2',
    definitionId: 'capybara',
    name: 'Mocha',
    position: { ...(position ?? { x: -20, y: 82 }) },
    ownedOutfits: [],
    equippedOutfits: [],
    ...rest,
  };
  (save.pets as SavedPet[]).push(pet);
  return pet;
}

/** Adds another Pet with the same Pet Definition as the starting Pet. */
function addSameDefinitionPet(
  save: Record<string, unknown>,
  overrides: Partial<SavedPet> = {},
): SavedPet {
  const first = startingPet(save);
  const count = (save.pets as SavedPet[]).length;
  const { position, ...rest } = overrides;
  const pet: SavedPet = {
    ...first,
    id: `pet-${count + 1}`,
    definitionId: first.definitionId,
    name: 'Luna',
    position: { ...(position ?? { x: 20, y: 82 }) },
    ownedOutfits: [],
    equippedOutfits: [],
    ...rest,
  };
  (save.pets as SavedPet[]).push(pet);
  return pet;
}

/** Waits for all Room images to load and one frame of depth updates to run. */
async function waitForRoomImages(page: Page): Promise<void> {
  await page.waitForFunction(() => {
    const images = [...document.querySelectorAll<HTMLImageElement>('[data-testid="room-canvas"] img')];
    return images.length > 0 && images.every((img) => img.complete && img.naturalWidth > 0);
  });
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
}

/** Waits for ResizeObserver-driven layout updates to run after a viewport change. */
async function waitForLayoutFrames(page: Page): Promise<void> {
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }),
  );
}

/** Rendered bottom edge of an element, used to prove ground-line geometry. */
async function renderedBottom(page: Page, selector: string): Promise<number> {
  return page.evaluate(
    (selector) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().bottom,
    selector,
  );
}

interface OverlapHit {
  overlap: boolean;
  insideOther: boolean;
  targetOnTop: boolean;
  topPet: string | null;
  topPlaced: string | null;
}

function petSelector(petId: string, byPetId = false): string {
  return `[data-testid="pet"][${byPetId ? 'data-pet-id' : 'data-pet'}="${petId}"]`;
}

/**
 * Hit-tests the browser at the center of two elements' overlap (or at the
 * target's center) and reports which Pet or placed object paints on top there.
 */
async function hitAtElementOverlap(
  page: Page,
  targetSelector: string,
  otherSelector: string,
  point: 'overlap-center' | 'target-center' = 'overlap-center',
): Promise<OverlapHit> {
  return page.evaluate(
    ({ targetSelector, otherSelector, point }) => {
      const target = document.querySelector<HTMLElement>(targetSelector);
      const other = document.querySelector<HTMLElement>(otherSelector);
      if (!target || !other) {
        return {
          overlap: false,
          insideOther: false,
          targetOnTop: false,
          topPet: null,
          topPlaced: null,
        };
      }
      const t = target.getBoundingClientRect();
      const o = other.getBoundingClientRect();
      const overlap =
        Math.max(t.left, o.left) < Math.min(t.right, o.right) &&
        Math.max(t.top, o.top) < Math.min(t.bottom, o.bottom);
      const targetCenterX = t.left + t.width / 2;
      const targetCenterY = t.top + t.height / 2;
      const x =
        point === 'target-center'
          ? targetCenterX
          : (Math.max(t.left, o.left) + Math.min(t.right, o.right)) / 2;
      const y =
        point === 'target-center'
          ? targetCenterY
          : (Math.max(t.top, o.top) + Math.min(t.bottom, o.bottom)) / 2;
      const hit = document.elementFromPoint(x, y);
      return {
        overlap,
        insideOther:
          targetCenterX >= o.left &&
          targetCenterX <= o.right &&
          targetCenterY >= o.top &&
          targetCenterY <= o.bottom,
        targetOnTop: Boolean(hit && (hit === target || target.contains(hit))),
        topPet: hit?.closest<HTMLElement>('[data-testid="pet"]')?.dataset.pet ?? null,
        topPlaced:
          hit
            ?.closest<HTMLElement>('[data-testid^="placed-"]')
            ?.dataset.testid?.replace('placed-', '') ?? null,
      };
    },
    { targetSelector, otherSelector, point },
  );
}

/**
 * Hit-tests the center of the overlap between a Pet and a placed object.
 * Returns which Pet (by id) or placed object the browser paints on top there.
 */
async function hitAtOverlapSelector(
  page: Page,
  petId: string,
  itemSelector: string,
): Promise<OverlapHit> {
  return hitAtElementOverlap(page, petSelector(petId), itemSelector);
}

async function hitAtOverlap(page: Page, petId: string, itemId: string): Promise<OverlapHit> {
  return hitAtOverlapSelector(page, petId, `[data-testid="placed-${itemId}"]`);
}

/**
 * Starts a touch-style pointer drag on a visible point of a Pet. The point is
 * found through browser hit-testing, so a Pet partly covered by an object is
 * grabbed only where the player can actually see and touch it.
 */
async function startPetDragFor(
  page: Page,
  petId: string,
  pointerId: number,
  byPetId: boolean,
): Promise<void> {
  const selector = petSelector(petId, byPetId);
  await page.evaluate(
    ({ selector, petId, pointerId, byPetId }) => {
      const pet = document.querySelector<HTMLElement>(selector);
      if (!pet) {
        throw new Error(
          byPetId ? `Pet not found by Pet ID: ${petId}` : `Pet not found: ${petId}`,
        );
      }
      const bounds = pet.getBoundingClientRect();
      const steps = Array.from({ length: 21 }, (_, index) => index / 20);
      // Center-out order finds a visible point near the middle first.
      const scan = [...steps].sort((a, b) => Math.abs(a - 0.5) - Math.abs(b - 0.5));
      let target: HTMLElement | null = null;
      let x = 0;
      let y = 0;
      for (const fy of scan) {
        for (const fx of scan) {
          const px = bounds.left + bounds.width * fx;
          const py = bounds.top + bounds.height * fy;
          const hit = document.elementFromPoint(px, py);
          if (hit?.closest<HTMLElement>('[data-testid="pet"]') === pet) {
            target = hit as HTMLElement;
            x = px;
            y = py;
            break;
          }
        }
        if (target) break;
      }
      if (!target) throw new Error(`No visible point to drag Pet ${petId}`);
      target.dispatchEvent(
        new PointerEvent('pointerdown', {
          pointerId,
          pointerType: 'touch',
          clientX: x,
          clientY: y,
          bubbles: true,
        }),
      );
    },
    { selector, petId, pointerId, byPetId },
  );
}

async function startPetDrag(page: Page, petId = 'kitten', pointerId = 61): Promise<void> {
  await startPetDragFor(page, petId, pointerId, false);
}

async function startPetDragByPetId(page: Page, petId: string, pointerId = 71): Promise<void> {
  await startPetDragFor(page, petId, pointerId, true);
}

async function dropSnackOnPetFor(page: Page, petId: string, byPetId: boolean): Promise<void> {
  const selector = petSelector(petId, byPetId);
  await page.evaluate((selector) => {
    const snack = document.querySelector<HTMLElement>('[data-testid="snack-box"]')!;
    const pet = document.querySelector<HTMLElement>(selector)!;
    snack.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true }));
    pet.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true }));
  }, selector);
}

/** Drops the fixed snack box onto a Pet, feeding that Pet directly. */
async function dropSnackOnPet(page: Page, petId: string): Promise<void> {
  await dropSnackOnPetFor(page, petId, false);
}

async function dropSnackOnPetId(page: Page, petId: string): Promise<void> {
  await dropSnackOnPetFor(page, petId, true);
}

async function dragPetToCqwFor(
  page: Page,
  petId: string,
  xCqw: number,
  yPercent: number,
  byPetId: boolean,
  pointerId: number,
  waitForDrop: boolean,
): Promise<void> {
  await startPetDragFor(page, petId, pointerId, byPetId);
  await waitForRoomImages(page);
  await movePetDragFor(page, petId, xCqw, yPercent, pointerId, byPetId);
  await endPetDragAtCqw(page, xCqw, yPercent, pointerId);
  await waitForRoomImages(page);
  if (!waitForDrop) return;
  await waitForPetAtCqw(page, petId, xCqw, yPercent, byPetId);
}

/** Pointer-drags a Pet to a center-relative cqw position and drops it there. */
async function dragPetOnto(
  page: Page,
  petId: string,
  xCqw: number,
  yPercent: number,
): Promise<void> {
  await dragPetToCqwFor(page, petId, xCqw, yPercent, false, 61, false);
}

/** Pointer-drags a specific duplicate Pet (by unique Pet ID) and drops it at cqw. */
async function dragPetByIdToCqw(
  page: Page,
  petId: string,
  xCqw: number,
  yPercent: number,
  waitForDrop = true,
): Promise<void> {
  await dragPetToCqwFor(page, petId, xCqw, yPercent, true, 71, waitForDrop);
}

/** Waits until a Pet's rendered center has settled at a cqw position. */
async function waitForPetAtCqw(
  page: Page,
  petId: string,
  xCqw: number,
  yPercent: number,
  byPetId = false,
): Promise<void> {
  await page.waitForFunction(
    ({ petId, xCqw, yPercent, byPetId }) => {
      const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
      const position = helpers.petRoomPosition(petId, byPetId);
      return (
        Math.abs(position.xCqw - xCqw) < 0.01 &&
        Math.abs(position.yPercent - yPercent) < 0.01
      );
    },
    { petId, xCqw, yPercent, byPetId },
  );
}

/** Waits until the browser paints a Pet above an object at their overlap. */
async function waitForPetAbove(page: Page, petId: string, itemId: string): Promise<void> {
  await expect
    .poll(async () => (await hitAtOverlap(page, petId, itemId)).topPet)
    .toBe(petId);
}

test('a Grown Pet paints behind an interactable when its ground line is farther back and in front when closer', async ({ page }) => {
  const wardrobe = catalogPlacement('wardrobe');
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: wardrobe.x, y: 72 } });
    addSecondPet(save, { position: { x: wardrobe.x, y: 92 } });
    save.ownedItems = [];
    save.placedFurniture = ['rug', 'wardrobe'];
  });

  await expect(page.getByTestId('pet')).toHaveCount(2);
  await expect(page.getByTestId('placed-wardrobe')).toBeVisible();
  await panRoomToCqw(page, wardrobe.x);

  const behind = await hitAtOverlap(page, 'kitten', 'wardrobe');
  expect(behind.overlap).toBe(true);
  expect(behind.topPlaced).toBe('wardrobe');
  expect(behind.topPet).toBeNull();

  const front = await hitAtOverlap(page, 'capybara', 'wardrobe');
  expect(front.overlap).toBe(true);
  expect(front.topPet).toBe('capybara');
  expect(front.topPlaced).toBeNull();
});

const DEPTH_VIEWPORTS = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'desktop', width: 1280, height: 720 },
] as const;

const DEPTH_ITEMS = [
  { id: 'wardrobe' },
  { id: 'trampoline' },
  { id: 'swing' },
] as const;

for (const viewport of DEPTH_VIEWPORTS) {
  const frontY = viewport.name === 'phone' ? 82 : 92;
  for (const item of DEPTH_ITEMS) {
    test(`on a ${viewport.name} viewport ${item.id} paints over a Pet behind its ground line and under a Pet in front`, async ({ page }) => {
      const placement = catalogPlacement(item.id);
      await startFrozenRoom(page, viewport, (save) => {
        growPet(save, { position: { x: placement.x, y: 72 } });
        addSecondPet(save, { position: { x: placement.x, y: frontY } });
        save.ownedItems = Array.from(new Set(['wardrobe', item.id]));
        save.placedFurniture = Array.from(new Set(['rug', 'wardrobe', item.id]));
      });

      await expect(page.getByTestId('pet')).toHaveCount(2);
      await expect(page.getByTestId(`placed-${item.id}`)).toBeVisible();
      await panRoomToCqw(page, placement.x);

      const behind = await hitAtOverlap(page, 'kitten', item.id);
      expect(behind.overlap).toBe(true);
      expect(behind.topPlaced).toBe(item.id);
      expect(behind.topPet).toBeNull();

      const front = await hitAtOverlap(page, 'capybara', item.id);
      expect(front.overlap).toBe(true);
      expect(front.topPet).toBe('capybara');
      expect(front.topPlaced).toBeNull();
    });
  }

  test(`on a ${viewport.name} viewport a Pet in front of the sofa paints above it`, async ({ page }) => {
    const sofa = catalogPlacement('sofa');
    await startFrozenRoom(page, viewport, (save) => {
      growPet(save, { position: { x: sofa.x, y: 78 } });
      save.ownedItems = ['sofa'];
      save.placedFurniture = ['rug', 'wardrobe', 'sofa'];
    });

    await expect(page.getByTestId('pet')).toBeVisible();
    await expect(page.getByTestId('placed-sofa')).toBeVisible();
    await panRoomToCqw(page, sofa.x);

    const front = await hitAtOverlap(page, 'kitten', 'sofa');
    expect(front.overlap).toBe(true);
    expect(front.topPet).toBe('kitten');
    expect(front.topPlaced).toBeNull();
  });
}

test('on a short landscape viewport a Pet can pass behind the sofa', async ({ page }) => {
  const sofa = catalogPlacement('sofa');
  await startFrozenRoom(page, { width: 844, height: 390 }, (save) => {
    growPet(save, { position: { x: sofa.x, y: 70 } });
    save.ownedItems = ['sofa'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa'];
  });

  await expect(page.getByTestId('pet')).toBeVisible();
  await expect(page.getByTestId('placed-sofa')).toBeVisible();
  await panRoomToCqw(page, sofa.x);

  const behind = await hitAtOverlap(page, 'kitten', 'sofa');
  expect(behind.overlap).toBe(true);
  expect(behind.topPlaced).toBe('sofa');
  expect(behind.topPet).toBeNull();
});

test('a Pet does not cross an interactable item bottom border when no side route is reachable', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await startFrozenRoom(
    page,
    PHONE_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: 0, y: 86 } });
      save.ownedItems = ['trampoline'];
      save.placedFurniture = ['trampoline'];
    },
    (config) => {
      config.starterFurniture = [];
      config.catalog = config.catalog.filter((entry) => entry.id === 'trampoline');
      const trampoline = config.catalog[0];
      trampoline.position = { x: 0, y: 78 };
      trampoline.width = 3;
      config.pet.wanderSpeed = 4;
    },
  );

  const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(kitten).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await waitForRoomImages(page);

  // The trampoline is wider than the walkable floor, so its bottom border
  // spans every reachable x position and the Pet cannot route around it.
  const startPosition = await page.evaluate(() => {
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    return helpers.petRoomPosition('kitten');
  });
  await page.waitForTimeout(2500);

  const geometry = await page.evaluate(() => {
    const pet = document.querySelector<HTMLElement>('[data-testid="pet"][data-pet="kitten"]')!;
    const item = document.querySelector<HTMLElement>('[data-testid="placed-trampoline"]')!;
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    return {
      petBottom: pet.getBoundingClientRect().bottom,
      itemBottom: item.getBoundingClientRect().bottom,
      position: helpers.petRoomPosition('kitten'),
    };
  });
  expect(geometry.position.xCqw).toBeLessThan(startPosition.xCqw - 5);
  expect(geometry.petBottom).toBeGreaterThanOrEqual(geometry.itemBottom - 1);

  const hit = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(hit.overlap).toBe(true);
  expect(hit.topPet).toBe('kitten');
  expect(hit.topPlaced).toBeNull();
});

test('a Pet blocked at an unreachable item bottom border picks a new wander target', async ({ page }) => {
  await page.addInitScript(() => {
    // 0.99 declines autonomous play, then x/y pick a visible target directly
    // behind the border at the left bound (outside the hidden zone), and the
    // follow-up x/y pick a new target in front after the stall.
    const sequence = [0.99, 0, 0, 0.5, 1];
    let call = 0;
    Math.random = () => {
      const value = sequence[Math.min(call, sequence.length - 1)];
      call += 1;
      return value;
    };
  });
  await startFrozenRoom(
    page,
    PHONE_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: -36.25, y: 86 } });
      save.ownedItems = ['trampoline'];
      save.placedFurniture = ['trampoline'];
    },
    (config) => {
      config.starterFurniture = [];
      config.catalog = config.catalog.filter((entry) => entry.id === 'trampoline');
      const trampoline = config.catalog[0];
      trampoline.position = { x: 0, y: 78 };
      trampoline.width = 3;
      config.pet.wanderSpeed = 12;
    },
  );

  const petY = async (): Promise<number> => {
    const position = await page.evaluate(() => {
      const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
      return helpers.petRoomPosition('kitten');
    });
    return position.yPercent;
  };

  await expect(page.getByTestId('pet')).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await waitForRoomImages(page);

  // The first queued target is behind the trampoline's bottom border; the Pet
  // stops at the border, then the second queued target (in front) is chosen.
  await expect.poll(petY, { timeout: 5000 }).toBeLessThan(85);
  await expect.poll(petY, { timeout: 5000 }).toBeGreaterThan(86);
});

test('walking a Pet across an object ground line flips its paint order', async ({ page }) => {
  // A constant Math.random() = 0 targets the left/top of the current walkable
  // bounds: directly above the trampoline on this phone layout.
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  const trampoline = catalogPlacement('trampoline');
  await startFrozenRoom(
    page,
    PHONE_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: -95, y: 82 } });
      save.ownedItems = ['trampoline'];
      save.placedFurniture = ['rug', 'wardrobe', 'trampoline'];
    },
    (config) => {
      config.pet.wanderSpeed = 8;
    },
  );

  const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(kitten).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await panRoomToCqw(page, trampoline.x);

  const initialBox = (await kitten.boundingBox())!;
  const initial = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(initial.overlap).toBe(true);
  expect(initial.topPet).toBe('kitten');
  expect(initial.topPlaced).toBeNull();

  await expect
    .poll(
      async () => {
        const hit = await hitAtOverlap(page, 'kitten', 'trampoline');
        if (!hit.overlap) return 'no-overlap';
        if (hit.topPet === 'kitten') return 'pet';
        return hit.topPlaced === 'trampoline' ? 'trampoline' : 'other';
      },
      { timeout: 12000 },
    )
    .toBe('trampoline');

  const after = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(after.topPlaced).toBe('trampoline');
  expect(after.topPet).toBeNull();
  const afterBox = (await kitten.boundingBox())!;
  expect(afterBox.y).toBeLessThan(initialBox.y - 2);
});

// ---------------------------------------------------------------------------
// Full-hiding avoidance for wandering Pets
// ---------------------------------------------------------------------------

const HIDDEN_VIEWPORTS = [
  { name: 'phone', viewport: PHONE_VIEWPORT },
  { name: 'desktop', viewport: DESKTOP_VIEWPORT },
  { name: 'short landscape', viewport: { width: 844, height: 390 } },
] as const;

function roomHeightCqwForViewport(viewport: { width: number; height: number }): number {
  const roomWidthPx = Math.min(viewport.width, 720) - (viewport.width >= 720 ? 32 : 16);
  // #hud is the 2.8rem settings button plus 0.75rem padding top and bottom.
  const roomHeightPx = viewport.height - 4.3 * 16;
  return (roomHeightPx / roomWidthPx) * 100;
}

function customTrampolineGeometry(
  viewport: { width: number; height: number },
  y: number,
  width: number,
  speed: number,
): {
  configure: (config: Config) => void;
  layout: ReturnType<typeof calculateRoomLayout>;
} {
  const configure = (config: Config): void => {
    config.starterFurniture = [];
    config.catalog = config.catalog.filter((entry) => entry.id === 'trampoline');
    const trampoline = config.catalog[0];
    trampoline.position = { x: 0, y };
    trampoline.width = width;
    config.pet.wanderSpeed = speed;
    config.pet.expressionCooldownSeconds = 60;
  };
  const config = JSON.parse(JSON.stringify(gameConfig)) as Config;
  freezePets(config);
  configure(config);
  const petSize = petSizeForViewport(viewport);
  const layout = calculateRoomLayout(
    config,
    ['trampoline'],
    petSize,
    roomHeightCqwForViewport(viewport),
  );
  return { configure, layout };
}

/** True when browser hit-testing finds any visible point on a Pet's sprite. */
async function petHasVisiblePoint(page: Page, petId = 'kitten'): Promise<boolean> {
  return page.evaluate((petId) => {
    const pet = document.querySelector<HTMLElement>(
      `[data-testid="pet"][data-pet="${petId}"]`,
    );
    if (!pet) return false;
    const bounds = pet.getBoundingClientRect();
    if (bounds.width <= 0 || bounds.height <= 0) return false;
    const steps = Array.from({ length: 25 }, (_, index) => index / 24);
    const scan = [...steps].sort((a, b) => Math.abs(a - 0.5) - Math.abs(b - 0.5));
    for (const fy of scan) {
      for (const fx of scan) {
        const hit = document.elementFromPoint(
          bounds.left + bounds.width * fx,
          bounds.top + bounds.height * fy,
        );
        if (hit?.closest<HTMLElement>('[data-testid="pet"]') === pet) return true;
      }
    }
    return false;
  }, petId);
}

function drawFor(value: number, min: number, max: number): number {
  return max === min ? 0 : (value - min) / (max - min);
}

for (const { name, viewport } of HIDDEN_VIEWPORTS) {
  test(`a wandering Pet detours around a trampoline hidden zone without being completely hidden (${name})`, async ({
    page,
  }) => {
    const speed = 10;
    const { configure, layout } = customTrampolineGeometry(viewport, 88, 2.3, speed);
    const zones = layout.hiddenZones;
    expect(zones).toHaveLength(1);
    const zone = zones[0];
    const bounds = layout.bounds;
    const y = Math.min(
      Math.max((zone.topPercent + zone.bottomPercent) / 2, bounds.minY + 1),
      bounds.maxY - 1,
    );
    const leftSpace = zone.left - bounds.minX;
    const rightSpace = bounds.maxX - zone.right;
    const start = { x: zone.left - Math.min(6, leftSpace - 0.1), y };
    const target = { x: zone.right + Math.min(6, rightSpace - 0.1), y };
    expect(isInHiddenZone(start.x, start.y, zones)).toBe(false);
    expect(isInHiddenZone(target.x, target.y, zones)).toBe(false);
    expect(isInHiddenZone((zone.left + zone.right) / 2, y, zones)).toBe(true);
    const xDraw = drawFor(target.x, bounds.minX, bounds.maxX);
    const yDraw = drawFor(target.y, bounds.minY, bounds.maxY);

    await page.addInitScript(
      ({ xDraw, yDraw }) => {
        let call = 0;
        Math.random = () => {
          call += 1;
          if (call === 1) return 0.5;
          const phase = (call - 2) % 3;
          if (phase === 0) return xDraw;
          if (phase === 1) return yDraw;
          return 0.5;
        };
      },
      { xDraw, yDraw },
    );
    await startFrozenRoom(
      page,
      viewport,
      (save) => {
        growPet(save, { position: start });
        save.ownedItems = ['trampoline'];
        save.placedFurniture = ['trampoline'];
      },
      configure,
    );

    await expect(page.getByTestId('pet')).toBeVisible();
    await expect(page.getByTestId('placed-trampoline')).toBeVisible();
    await waitForRoomImages(page);
    await panRoomToCqw(page, (start.x + target.x) / 2);
    await waitForRoomImages(page);

    const startPosition = await petPosition(page, 'kitten');
    expect(
      Math.hypot(startPosition.xCqw - start.x, startPosition.yPercent - start.y),
    ).toBeLessThan(4);
    expect(await petHasVisiblePoint(page)).toBe(true);

    let reached = false;
    let lastPosition = startPosition;
    let minY = startPosition.yPercent;
    let maxY = startPosition.yPercent;
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      const position = await petPosition(page, 'kitten');
      lastPosition = position;
      minY = Math.min(minY, position.yPercent);
      maxY = Math.max(maxY, position.yPercent);
      expect(
        await petHasVisiblePoint(page),
        `Pet completely hidden at x=${position.xCqw.toFixed(2)} y=${position.yPercent.toFixed(2)}`,
      ).toBe(true);
      if (Math.hypot(position.xCqw - target.x, position.yPercent - target.y) < 2) {
        reached = true;
        break;
      }
      await page.waitForTimeout(40);
    }
    expect(reached, `last=${JSON.stringify(lastPosition)} target=${JSON.stringify(target)}`).toBe(true);
    expect(minY < target.y - 0.5 || maxY > target.y + 0.5).toBe(true);
  });

  test(`a wandering Pet starting completely hidden behind a trampoline moves out and becomes visible (${name})`, async ({
    page,
  }) => {
    const speed = 10;
    const { configure, layout } = customTrampolineGeometry(viewport, 88, 2.3, speed);
    const zones = layout.hiddenZones;
    expect(zones).toHaveLength(1);
    const zone = zones[0];
    const bounds = layout.bounds;
    const y = Math.min(
      Math.max((zone.topPercent + zone.bottomPercent) / 2, bounds.minY + 1),
      bounds.maxY - 1,
    );
    const x = Math.min(
      Math.max((zone.left + zone.right) / 2, bounds.minX + 1),
      bounds.maxX - 1,
    );
    const start = { x, y };
    expect(isInHiddenZone(start.x, start.y, zones)).toBe(true);
    const leftSpace = zone.left - bounds.minX;
    const rightSpace = bounds.maxX - zone.right;
    const target =
      leftSpace >= rightSpace
        ? { x: zone.left - Math.min(8, leftSpace - 0.1), y }
        : { x: zone.right + Math.min(8, rightSpace - 0.1), y };
    expect(isInHiddenZone(target.x, target.y, zones)).toBe(false);
    expect(Math.hypot(target.x - start.x, target.y - start.y)).toBeGreaterThan(1);
    const xDraw = drawFor(target.x, bounds.minX, bounds.maxX);
    const yDraw = drawFor(target.y, bounds.minY, bounds.maxY);

    await page.addInitScript(
      ({ xDraw, yDraw }) => {
        let call = 0;
        Math.random = () => {
          call += 1;
          if (call === 1) return xDraw;
          const phase = (call - 2) % 3;
          if (phase === 0) return yDraw;
          if (phase === 1) return 0.5;
          return xDraw;
        };
      },
      { xDraw, yDraw },
    );
    await startFrozenRoom(
      page,
      viewport,
      (save) => {
        growPet(save, { position: start });
        save.ownedItems = ['trampoline'];
        save.placedFurniture = ['trampoline'];
      },
      configure,
    );

    await expect(page.getByTestId('pet')).toBeVisible();
    await expect(page.getByTestId('placed-trampoline')).toBeVisible();
    await waitForRoomImages(page);
    expect(await petHasVisiblePoint(page)).toBe(false);

    await expect.poll(() => petHasVisiblePoint(page), { timeout: 6000 }).toBe(true);

    let leftHiddenZone = false;
    let reached = false;
    let lastPosition = { xCqw: 0, yPercent: 0 };
    const deadline = Date.now() + 15000;
    while (Date.now() < deadline) {
      const position = await petPosition(page, 'kitten');
      lastPosition = position;
      expect(
        await petHasVisiblePoint(page),
        `Pet hidden again at x=${position.xCqw.toFixed(2)} y=${position.yPercent.toFixed(2)}`,
      ).toBe(true);
      if (!isInHiddenZone(position.xCqw, position.yPercent, zones)) {
        leftHiddenZone = true;
      }
      if (Math.hypot(position.xCqw - target.x, position.yPercent - target.y) < 2) {
        reached = true;
        break;
      }
      await page.waitForTimeout(40);
    }
    expect(leftHiddenZone).toBe(true);
    expect(reached, `last=${JSON.stringify(lastPosition)} target=${JSON.stringify(target)}`).toBe(true);
  });
}

test('a wide trampoline covering most of the floor does not stall wandering Pet target recovery (phone)', async ({
  page,
}) => {
  const speed = 10;
  const { configure, layout } = customTrampolineGeometry(PHONE_VIEWPORT, 80, 3, speed);
  const zones = layout.hiddenZones;
  expect(zones).toHaveLength(1);
  const zone = zones[0];
  const bounds = layout.bounds;
  const start = { x: (zone.left + zone.right) / 2, y: 90 };
  expect(isInHiddenZone(start.x, start.y, zones)).toBe(false);
  const hiddenPoint = { x: (zone.left + zone.right) / 2, y: 81 };
  expect(isInHiddenZone(hiddenPoint.x, hiddenPoint.y, zones)).toBe(true);

  const savedRandom = Math.random;
  Math.random = () => 0.5;
  let expectedTarget: { x: number; y: number };
  try {
    expectedTarget = petWanderTarget(bounds, zones, { from: start, layout });
  } finally {
    Math.random = savedRandom;
  }
  expect(isInHiddenZone(expectedTarget.x, expectedTarget.y, zones)).toBe(false);
  expect(expectedTarget.y).toBeGreaterThan(zone.bottomPercent + 1.5);

  await page.addInitScript(() => {
    Math.random = () => 0.5;
  });
  await startFrozenRoom(
    page,
    PHONE_VIEWPORT,
    (save) => {
      growPet(save, { position: start });
      save.ownedItems = ['trampoline'];
      save.placedFurniture = ['trampoline'];
    },
    configure,
  );

  await expect(page.getByTestId('pet')).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await waitForRoomImages(page);
  expect(await petHasVisiblePoint(page)).toBe(true);

  let reached = false;
  let lastPosition: { xCqw: number; yPercent: number } = {
    xCqw: start.x,
    yPercent: start.y,
  };
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    const position = await petPosition(page, 'kitten');
    lastPosition = { xCqw: position.xCqw, yPercent: position.yPercent };
    expect(
      await petHasVisiblePoint(page),
      `Pet completely hidden at x=${position.xCqw.toFixed(2)} y=${position.yPercent.toFixed(2)}`,
    ).toBe(true);
    expect(
      position.yPercent,
      `Pet stalled at the unreachable border at ${JSON.stringify(position)}`,
    ).toBeGreaterThan(zone.bottomPercent + 1.5);
    if (position.xCqw < expectedTarget.x + 6) {
      reached = true;
      break;
    }
    await page.waitForTimeout(40);
  }
  expect(
    reached,
    `last=${JSON.stringify(lastPosition)} expected=${JSON.stringify(expectedTarget)}`,
  ).toBe(true);
});

const sofaSvg = readFileSync(new URL('../../public/assets/items/sofa.svg', import.meta.url), 'utf-8');

for (const viewport of DEPTH_VIEWPORTS) {
  test(`on a ${viewport.name} viewport any catalog object with an interaction joins depth order, while a non-interactable catalog object stays beneath a Pet whose ground line it covers`, async ({ page }) => {
    await page.route('**/assets/items/custom-bench.svg', (route) =>
      route.fulfill({ contentType: 'image/svg+xml', body: sofaSvg }),
    );
    await page.route('**/assets/items/custom-decoration.svg', (route) =>
      route.fulfill({ contentType: 'image/svg+xml', body: sofaSvg }),
    );
    const benchX = -100;
    const decorationX = 100;
    await startFrozenRoom(
      page,
      { width: viewport.width, height: viewport.height },
      (save) => {
        growPet(save, { position: { x: benchX, y: 72 } });
        addSecondPet(save, { position: { x: decorationX, y: 72 } });
        save.ownedItems = ['custom-bench', 'custom-decoration'];
        save.placedFurniture = ['rug', 'wardrobe', 'custom-bench', 'custom-decoration'];
      },
      (config) => {
        config.catalog.push(
          {
            id: 'custom-bench',
            kind: 'room',
            price: 2,
            position: { x: benchX, y: 76 },
            width: 2.33,
            interaction: 'nap',
          },
          {
            id: 'custom-decoration',
            kind: 'room',
            price: 2,
            position: { x: decorationX, y: 76 },
            width: 2.33,
            interaction: null,
          },
        );
      },
    );

    await expect(page.getByTestId('pet')).toHaveCount(2);
    await expect(page.getByTestId('placed-custom-bench')).toBeVisible();
    await expect(page.getByTestId('placed-custom-decoration')).toBeVisible();

    // Both objects' ground lines sit lower than their Pets' ground lines, so
    // each would cover its Pet if it participated in the depth order.
    expect(await renderedBottom(page, '[data-testid="placed-custom-bench"]')).toBeGreaterThan(
      await renderedBottom(page, petSelector('kitten')),
    );
    expect(await renderedBottom(page, '[data-testid="placed-custom-decoration"]')).toBeGreaterThan(
      await renderedBottom(page, petSelector('capybara')),
    );

    // The catalog object with an interaction covers the Pet behind its ground line.
    await panRoomToCqw(page, benchX);
    const behindInteractable = await hitAtOverlap(page, 'kitten', 'custom-bench');
    expect(behindInteractable.overlap).toBe(true);
    expect(behindInteractable.topPlaced).toBe('custom-bench');
    expect(behindInteractable.topPet).toBeNull();

    // A catalog object without an interaction stays beneath the Pet.
    await panRoomToCqw(page, decorationX);
    const behindDecoration = await hitAtOverlap(page, 'capybara', 'custom-decoration');
    expect(behindDecoration.overlap).toBe(true);
    expect(behindDecoration.topPet).toBe('capybara');
    expect(behindDecoration.topPlaced).toBeNull();
  });
}

test('two interactable objects with overlapping rendered art stack by floor-depth order relative to each other and Pets', async ({ page }) => {
  // Synthetic props whose rendered art is taller/wider than the square fallback
  // footprint the layout uses for unknown asset ids. Their defined placements
  // leave those layout footprints disjoint (so the non-overlap contract still
  // holds), while the rendered boxes still overlap to exercise depth ordering
  // between two interactable objects at an overlap production items never make.
  const tallSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 200"><rect width="100" height="200" fill="#c3b2f2"/></svg>';
  const wideSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#a8dcff"/></svg>';
  await page.route('**/assets/items/tall-prop.svg', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: tallSvg }),
  );
  await page.route('**/assets/items/wide-prop.svg', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: wideSvg }),
  );
  const propX = -80;
  await startFrozenRoom(
    page,
    PHONE_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: propX + 10, y: 70 } });
      addSecondPet(save, { position: { x: propX, y: 92 } });
      save.ownedItems = ['tall-prop', 'wide-prop'];
      save.placedFurniture = ['rug', 'wardrobe', 'tall-prop', 'wide-prop'];
    },
    (config) => {
      config.catalog.push(
        {
          id: 'tall-prop',
          kind: 'room',
          price: 2,
          position: { x: propX, y: 64 },
          width: 1,
          interaction: 'nap',
        },
        {
          id: 'wide-prop',
          kind: 'room',
          price: 2,
          position: { x: propX, y: 81 },
          width: 1.5,
          interaction: 'nap',
        },
      );
    },
  );

  await expect(page.getByTestId('pet')).toHaveCount(2);
  await expect(page.getByTestId('placed-tall-prop')).toBeVisible();
  await expect(page.getByTestId('placed-wide-prop')).toBeVisible();
  await panRoomToCqw(page, propX);
  await waitForRoomImages(page);

  const tallSelector = '[data-testid="placed-tall-prop"]';
  const wideSelector = '[data-testid="placed-wide-prop"]';
  // The lower wide prop has the lower ground line, so it paints in front of
  // the tall prop where their rendered boxes overlap; the front Pet is lower
  // than the wide prop.
  const tallBottom = await renderedBottom(page, tallSelector);
  const wideBottom = await renderedBottom(page, wideSelector);
  expect(wideBottom).toBeGreaterThan(tallBottom);
  expect(await renderedBottom(page, petSelector('kitten'))).toBeLessThan(tallBottom);
  expect(await renderedBottom(page, petSelector('capybara'))).toBeGreaterThan(wideBottom);

  const objectOrder = await hitAtElementOverlap(page, wideSelector, tallSelector);
  expect(objectOrder.overlap).toBe(true);
  expect(objectOrder.targetOnTop).toBe(true);
  expect(objectOrder.topPlaced).toBe('wide-prop');
  expect(objectOrder.topPet).toBeNull();

  // The back Pet is behind both objects; the Pet offset to the side shows it
  // is also behind the wide object where the tall object does not cover it.
  const behindTall = await hitAtOverlap(page, 'kitten', 'tall-prop');
  expect(behindTall.overlap).toBe(true);
  expect(behindTall.topPlaced).toBe('tall-prop');
  expect(behindTall.topPet).toBeNull();
  const behindWide = await hitAtOverlap(page, 'kitten', 'wide-prop');
  expect(behindWide.overlap).toBe(true);
  expect(behindWide.topPlaced).toBe('wide-prop');
  expect(behindWide.topPet).toBeNull();

  // The front Pet paints above the wide interactable.
  const inFront = await hitAtOverlap(page, 'capybara', 'wide-prop');
  expect(inFront.overlap).toBe(true);
  expect(inFront.topPet).toBe('capybara');
  expect(inFront.topPlaced).toBeNull();

  await switchLanguageInPage(page, 'en');
  await waitForRoomImages(page);
  const objectOrderAfterRender = await hitAtElementOverlap(page, wideSelector, tallSelector);
  expect(objectOrderAfterRender.overlap).toBe(true);
  expect(objectOrderAfterRender.topPlaced).toBe('wide-prop');
  const frontAfterRender = await hitAtOverlap(page, 'capybara', 'wide-prop');
  expect(frontAfterRender.overlap).toBe(true);
  expect(frontAfterRender.topPet).toBe('capybara');
});

test('the ruffled rug stays beneath a Pet whose ground line is behind the rug', async ({ page }) => {
  await startFrozenRoom(page, PHONE_VIEWPORT, (save) => {
    growPet(save, { position: { x: RUG_PLACEMENT.x, y: 78 } });
    save.placedFurniture = ['rug', 'wardrobe'];
  });

  await expect(page.getByTestId('pet')).toBeVisible();
  await expect(page.locator('[data-testid="placed-rug"]')).toBeVisible();
  await panRoomToCqw(page, RUG_PLACEMENT.x);

  // The rug's rendered ground line is lower than the Pet's, so it would cover
  // the Pet if it wrongly participated in the depth order.
  expect(await renderedBottom(page, '[data-testid="placed-rug"]')).toBeGreaterThan(
    await renderedBottom(page, petSelector('kitten')),
  );
  const onRug = await hitAtOverlapSelector(page, 'kitten', '[data-testid="placed-rug"]');
  expect(onRug.overlap).toBe(true);
  expect(onRug.topPet).toBe('kitten');
  expect(onRug.topPlaced).toBeNull();
});

test('the window decoration stays beneath a Pet whose ground line it would otherwise cover', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 60, y: 82 } });
    save.placedFurniture = ['rug', 'wardrobe', 'window'];
  });

  const windowSelector = '[data-testid="placed-window"]';
  await expect(page.locator(windowSelector)).toBeVisible();
  await expect(page.getByTestId('pet')).toBeVisible();
  await panRoomToCqw(page, 60);
  await waitForRoomImages(page);

  // The window normally hangs on the wall outside the walkable floor, so move
  // it onto the floor just behind the Pet. Its ground line then sits lower
  // than the Pet's; a participating window would cover it.
  await page.evaluate((selector) => {
    const room = document.querySelector<HTMLElement>('[data-testid="room-canvas"]')!;
    const pet = document.querySelector<HTMLElement>('[data-testid="pet"][data-pet="kitten"]')!;
    const windowEl = document.querySelector<HTMLElement>(selector)!;
    const roomBox = room.getBoundingClientRect();
    const petBox = pet.getBoundingClientRect();
    const centerX = ((petBox.left + petBox.width / 2 - roomBox.left) / roomBox.width) * 100;
    const centerY = ((petBox.top + petBox.height / 2 - roomBox.top) / roomBox.height) * 100;
    windowEl.style.left = `${centerX}%`;
    windowEl.style.top = `${centerY + 1}%`;
  }, windowSelector);
  // Changing the viewport size triggers the Room container's ResizeObserver,
  // which refreshes depth for the newly laid-out decoration.
  await page.setViewportSize({ width: DESKTOP_VIEWPORT.width - 1, height: DESKTOP_VIEWPORT.height });
  await waitForRoomImages(page);

  expect(await renderedBottom(page, windowSelector)).toBeGreaterThan(
    await renderedBottom(page, petSelector('kitten')),
  );
  const onWindow = await hitAtElementOverlap(page, petSelector('kitten'), windowSelector);
  expect(onWindow.overlap).toBe(true);
  expect(onWindow.targetOnTop).toBe(true);
  expect(onWindow.topPet).toBe('kitten');
  expect(onWindow.topPlaced).toBeNull();
});

const tallCoverSvg =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 200"><rect width="100" height="200" fill="#c3b2f2"/></svg>';

test('the egg stays clear of placed objects while its hint paints above overlapping interactables', async ({ page }) => {
  for (const asset of ['egg-cover', 'growth-cover']) {
    await page.route(`**/assets/items/${asset}.svg`, (route) =>
      route.fulfill({ contentType: 'image/svg+xml', body: tallCoverSvg }),
    );
  }
  await startFrozenRoom(
    page,
    PHONE_VIEWPORT,
    (save) => {
      save.ownedItems = ['egg-cover', 'growth-cover'];
      save.placedFurniture = ['rug', 'wardrobe', 'egg-cover', 'growth-cover'];
    },
    (config) => {
      config.catalog.push(
        {
          id: 'egg-cover',
          kind: 'room',
          price: 2,
          position: { x: -22, y: 52 },
          width: 0.75,
          interaction: 'nap',
        },
        {
          id: 'growth-cover',
          kind: 'room',
          price: 2,
          position: { x: 52, y: 30 },
          width: 2,
          interaction: 'nap',
        },
      );
    },
  );

  await expect(page.getByTestId('egg')).toBeVisible();
  await expect(page.getByTestId('egg-hint')).toBeVisible();
  await expect(page.getByTestId('placed-egg-cover')).toBeVisible();
  await expect(page.getByTestId('placed-growth-cover')).toBeVisible();
  await panRoomToCqw(page, 36);

  const eggOverCover = await hitAtElementOverlap(
    page,
    '[data-testid="egg"]',
    '[data-testid="placed-egg-cover"]',
  );
  expect(eggOverCover.overlap).toBe(false);

  const hintOverCover = await hitAtElementOverlap(
    page,
    '[data-testid="egg-hint"]',
    '[data-testid="placed-growth-cover"]',
    'target-center',
  );
  expect(hintOverCover.overlap).toBe(true);
  expect(hintOverCover.insideOther).toBe(true);
  expect(hintOverCover.targetOnTop).toBe(true);
});

test('the Hatchling stays clear of placed objects while its bottle prompt paints above overlapping interactables', async ({ page }) => {
  for (const asset of ['hatch-cover', 'growth-cover']) {
    await page.route(`**/assets/items/${asset}.svg`, (route) =>
      route.fulfill({ contentType: 'image/svg+xml', body: tallCoverSvg }),
    );
  }
  await startFrozenRoom(
    page,
    PHONE_VIEWPORT,
    (save) => {
      const pet = startingPet(save);
      pet.stage = 'hatchling';
      pet.name = 'Mimi';
      pet.babyFeedTarget = 2;
      pet.babyFeedsDone = 0;
      pet.babyPromptDue = true;
      save.ownedItems = ['hatch-cover', 'growth-cover'];
      save.placedFurniture = ['rug', 'wardrobe', 'hatch-cover', 'growth-cover'];
    },
    (config) => {
      config.catalog.push(
        {
          id: 'hatch-cover',
          kind: 'room',
          price: 2,
          position: { x: -22, y: 52 },
          width: 0.75,
          interaction: 'nap',
        },
        {
          id: 'growth-cover',
          kind: 'room',
          price: 2,
          position: { x: 52, y: 30 },
          width: 2,
          interaction: 'nap',
        },
      );
    },
  );

  await expect(page.getByTestId('hatchling')).toBeVisible();
  await expect(page.getByTestId('bottle-prompt')).toBeVisible();
  await expect(page.getByTestId('placed-hatch-cover')).toBeVisible();
  await expect(page.getByTestId('placed-growth-cover')).toBeVisible();
  await panRoomToCqw(page, 36);
  await waitForRoomImages(page);

  const hatchlingOverCover = await hitAtElementOverlap(
    page,
    '[data-testid="hatchling"]',
    '[data-testid="placed-hatch-cover"]',
  );
  expect(hatchlingOverCover.overlap).toBe(false);

  const promptOverCover = await hitAtElementOverlap(
    page,
    '[data-testid="bottle-prompt"]',
    '[data-testid="placed-growth-cover"]',
    'target-center',
  );
  expect(promptOverCover.overlap).toBe(true);
  expect(promptOverCover.insideOther).toBe(true);
  expect(promptOverCover.targetOnTop).toBe(true);
});

test('a dragged Pet paints above the growth layer', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 30, y: 85 } });
    addSecondPet(save, {
      stage: 'hatchling',
      name: 'Mocha',
      position: { x: 0, y: 52 },
      babyFeedTarget: 2,
      babyFeedsDone: 0,
      babyPromptDue: true,
    });
    save.placedFurniture = ['rug', 'wardrobe'];
  });

  await expect(page.getByTestId('hatchling')).toBeVisible();
  await expect(page.getByTestId('bottle-prompt')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await waitForRoomImages(page);

  await startPetDrag(page, 'kitten');
  await waitForRoomImages(page);
  await movePetDragToCqw(page, 'kitten', 0, 52);

  const draggedOverHatchling = await hitAtElementOverlap(
    page,
    petSelector('kitten'),
    '[data-testid="hatchling"]',
  );
  expect(draggedOverHatchling.overlap).toBe(true);
  expect(draggedOverHatchling.topPet).toBe('kitten');
  expect(draggedOverHatchling.targetOnTop).toBe(true);
  expect(draggedOverHatchling.topPlaced).toBeNull();

  await endPetDragAtCqw(page, -30, 85);
  await waitForRoomImages(page);
});

test('two Pets keep painting in front of each other by vertical position', async ({ page }) => {
  await startFrozenRoom(page, PHONE_VIEWPORT, (save) => {
    growPet(save, { position: { x: -30, y: 78 } });
    addSecondPet(save, { position: { x: -30, y: 82 } });
    save.placedFurniture = ['rug', 'wardrobe'];
  });

  await expect(page.getByTestId('pet')).toHaveCount(2);
  await panRoomToCqw(page, -30);

  const frontPet = await hitAtOverlapSelector(
    page,
    'capybara',
    '[data-testid="pet"][data-pet="kitten"]',
  );
  expect(frontPet.overlap).toBe(true);
  expect(frontPet.topPet).toBe('capybara');
});

/** Hit-tests the center of a Pet child visual (accessory, bubble) against an object. */
async function hitAtPetChild(
  page: Page,
  petId: string,
  childSelector: string,
  itemSelector: string,
): Promise<OverlapHit> {
  return hitAtElementOverlap(
    page,
    `${petSelector(petId)} ${childSelector}`,
    itemSelector,
    'target-center',
  );
}

test('the Pet wrapper paints as one unit with its accessories and attached visuals behind and in front of objects', async ({ page }) => {
  const wardrobe = catalogPlacement('wardrobe');
  await startFrozenRoom(
    page,
    DESKTOP_VIEWPORT,
    (save) => {
      growPet(save, {
        position: { x: wardrobe.x, y: 70 },
        ownedOutfits: ['hat-beanie'],
        equippedOutfits: ['hat-beanie'],
      });
      addSecondPet(save, {
        position: { x: wardrobe.x, y: 85 },
        ownedOutfits: ['hat-beanie'],
        equippedOutfits: ['hat-beanie'],
      });
      save.ownedItems = [];
      save.placedFurniture = ['rug', 'wardrobe'];
    },
    (config) => {
      config.pet.snackCravingChance = 1;
      config.pet.snackCravingCooldownSeconds = 0;
      config.pet.itemDesireCooldownSeconds = 0;
      config.pet.snackCravingSeconds = 60;
    },
  );

  await expect(page.getByTestId('pet')).toHaveCount(2);
  await expect(page.getByTestId('pet-desire')).toHaveCount(2);
  await expect(page.getByTestId('placed-wardrobe')).toBeVisible();
  await panRoomToCqw(page, wardrobe.x);

  const wardrobeSelector = '[data-testid="placed-wardrobe"]';
  for (const child of ['.pet-overlay-hat-beanie', '[data-testid="pet-desire"]']) {
    const behind = await hitAtPetChild(page, 'kitten', child, wardrobeSelector);
    expect(behind.overlap).toBe(true);
    expect(behind.insideOther).toBe(true);
    expect(behind.topPlaced).toBe('wardrobe');
    expect(behind.topPet).toBeNull();

    const front = await hitAtPetChild(page, 'capybara', child, wardrobeSelector);
    expect(front.insideOther).toBe(true);
    expect(front.topPet).toBe('capybara');
    expect(front.topPlaced).toBeNull();
  }
});

test('hearts and munching cookie/crumbs paint with the Pet behind and in front of objects', async ({ page }) => {
  const wardrobe = catalogPlacement('wardrobe');
  await startFrozenRoom(
    page,
    DESKTOP_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: wardrobe.x, y: 70 } });
      addSecondPet(save, { position: { x: wardrobe.x, y: 85 } });
      save.ownedItems = [];
      save.placedFurniture = ['rug', 'wardrobe'];
    },
    (config) => {
      config.pet.snackCravingChance = 1;
      config.pet.itemDesireChance = 0;
      config.pet.snackCravingCooldownSeconds = 0;
      config.pet.snackCravingSeconds = 60;
      config.pet.eatingSeconds = 30;
      config.pet.heartsSeconds = 30;
      config.pet.superHappySeconds = 30;
    },
  );

  await expect(page.getByTestId('pet')).toHaveCount(2);
  await expect(page.getByTestId('pet-desire')).toHaveCount(2);
  await expect(page.getByTestId('placed-wardrobe')).toBeVisible();
  await panRoomToCqw(page, wardrobe.x);
  await waitForRoomImages(page);

  await dropSnackOnPet(page, 'kitten');
  await dropSnackOnPet(page, 'capybara');
  await waitForRoomImages(page);
  await expect(page.getByTestId('pet-hearts')).toHaveCount(2);
  await expect(page.getByTestId('pet-cookie')).toHaveCount(2);
  await expect(page.getByTestId('crumb')).toHaveCount(12);

  const wardrobeSelector = '[data-testid="placed-wardrobe"]';
  for (const child of [
    '[data-testid="pet-hearts"]',
    '[data-testid="pet-cookie"]',
    '[data-testid="crumb"]',
  ]) {
    const behind = await hitAtPetChild(page, 'kitten', child, wardrobeSelector);
    expect(behind.insideOther).toBe(true);
    expect(behind.topPlaced).toBe('wardrobe');
    expect(behind.topPet).toBeNull();

    const front = await hitAtPetChild(page, 'capybara', child, wardrobeSelector);
    expect(front.insideOther).toBe(true);
    expect(front.topPet).toBe('capybara');
    expect(front.topPlaced).toBeNull();
  }
});

test('depth order survives Room re-renders and panning, and updates on viewport resize', async ({ page }) => {
  const wardrobe = catalogPlacement('wardrobe');
  await startFrozenRoom(page, PHONE_VIEWPORT, (save) => {
    growPet(save, { position: { x: wardrobe.x, y: 78 } });
    save.ownedItems = ['sofa'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa'];
  });

  await expect(page.getByTestId('pet')).toBeVisible();
  await expect(page.getByTestId('placed-wardrobe')).toBeVisible();
  await panRoomToCqw(page, wardrobe.x);

  // On a tall phone viewport the Pet is in front of the Wardrobe.
  const phoneFront = await hitAtOverlap(page, 'kitten', 'wardrobe');
  expect(phoneFront.overlap).toBe(true);
  expect(phoneFront.topPet).toBe('kitten');

  // Panning horizontally does not change the paint order.
  await panRoomToCqw(page, wardrobe.x + 15);
  const panned = await hitAtOverlap(page, 'kitten', 'wardrobe');
  expect(panned.overlap).toBe(true);
  expect(panned.topPet).toBe('kitten');
  await panRoomToCqw(page, wardrobe.x);

  // A full Room re-render re-applies the depth order immediately.
  await switchLanguage(page, 'en');
  await expect(page.getByTestId('pet')).toBeVisible();
  await waitForRoomImages(page);
  const rerendered = await hitAtOverlap(page, 'kitten', 'wardrobe');
  expect(rerendered.overlap).toBe(true);
  expect(rerendered.topPet).toBe('kitten');

  // At the same Room position on a short desktop viewport the Pet's rendered
  // bottom is behind the Wardrobe's, so the Wardrobe paints over it.
  await page.setViewportSize({ width: 1280, height: 720 });
  await panRoomToCqw(page, wardrobe.x);
  await expect
    .poll(async () => (await hitAtOverlap(page, 'kitten', 'wardrobe')).topPlaced)
    .toBe('wardrobe');
  const desktopBehind = await hitAtOverlap(page, 'kitten', 'wardrobe');
  expect(desktopBehind.topPet).toBeNull();

  // Rotating/resizing back restores the phone ordering without a reload.
  await page.setViewportSize({ width: 390, height: 844 });
  await panRoomToCqw(page, wardrobe.x);
  await expect
    .poll(async () => (await hitAtOverlap(page, 'kitten', 'wardrobe')).topPet)
    .toBe('kitten');
});

interface FixedUiHit {
  hit: boolean;
  overRoomContent: boolean;
}

/** Checks that a fixed viewport UI element paints above room content under its center. */
async function fixedUiHit(page: Page, selector: string): Promise<FixedUiHit> {
  return page.evaluate((selector) => {
    const el = document.querySelector<HTMLElement>(selector);
    const content = document.querySelector<HTMLElement>('[data-testid="placed-giant-play-rug"]');
    if (!el || !content) return { hit: false, overRoomContent: false };
    const r = el.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const c = content.getBoundingClientRect();
    const hit = document.elementFromPoint(x, y);
    return {
      hit: Boolean(hit && hit.closest(selector)),
      overRoomContent:
        content.contains(hit) === false &&
        x >= c.left &&
        x <= c.right &&
        y >= c.top &&
        y <= c.bottom,
    };
  }, selector);
}

test('fixed viewport UI stays above all Room content including interactable objects and Pets', async ({ page }) => {
  await startFrozenRoom(page, PHONE_VIEWPORT, (save) => {
    growPet(save, { position: { x: 0, y: 70 } });
    addSecondPet(save, { stage: 'hatchling', name: 'Mocha', position: { x: 0, y: 60 } });
  });

  await expect(page.getByTestId('pet')).toBeVisible();
  await expect(page.getByTestId('bottle')).toBeVisible();
  await page.getByTestId('toggle-prompts').click();
  await expect(page.locator('.prompt-card').first()).toBeVisible();
  await waitForRoomImages(page);

  // The layout enforces non-overlap between placed objects, so this synthetic
  // full-Room layer stands in for dense Room content under every fixed UI
  // element without contradicting the placement contract.
  await page.evaluate(() => {
    const canvas = document.querySelector<HTMLElement>('[data-testid="room-canvas"]')!;
    const cover = document.createElement('div');
    cover.dataset.testid = 'placed-giant-play-rug';
    cover.style.position = 'absolute';
    cover.style.left = '50%';
    cover.style.top = '50%';
    cover.style.width = '200%';
    cover.style.height = '100%';
    cover.style.transform = 'translate(-50%, -50%)';
    cover.style.pointerEvents = 'auto';
    canvas.appendChild(cover);
  });
  await expect(page.getByTestId('placed-giant-play-rug')).toBeVisible();

  for (const selector of [
    '[data-testid="snack-box"]',
    '[data-testid="bottle"]',
    '[data-testid="open-minigame"]',
    '[data-testid="open-catalog"]',
    '[data-testid="toggle-prompts"]',
    '.prompt-card',
  ]) {
    const result = await fixedUiHit(page, selector);
    expect(result.overRoomContent, `${selector} should overlap room content`).toBe(true);
    expect(result.hit, `${selector} should paint above room content`).toBe(true);
  }
});

// ---------------------------------------------------------------------------
// Dragged and interacting Pet depth exceptions
// ---------------------------------------------------------------------------

const DRAG_BEHIND_CASES = [
  {
    name: 'the Wardrobe',
    viewport: DESKTOP_VIEWPORT,
    itemId: 'wardrobe',
    start: { x: catalogPlacement('wardrobe').x, y: 92 },
    target: { x: catalogPlacement('wardrobe').x, y: 72 },
    drop: { x: catalogPlacement('wardrobe').x - 35, y: 88 },
  },
  {
    name: 'the trampoline',
    viewport: DESKTOP_VIEWPORT,
    itemId: 'trampoline',
    start: { x: catalogPlacement('trampoline').x, y: 92 },
    target: { x: catalogPlacement('trampoline').x, y: 72 },
    drop: { x: catalogPlacement('trampoline').x + 35, y: 88 },
  },
  {
    name: 'the swing',
    viewport: DESKTOP_VIEWPORT,
    itemId: 'swing',
    start: { x: catalogPlacement('swing').x, y: 92 },
    target: { x: catalogPlacement('swing').x, y: 72 },
    drop: { x: catalogPlacement('swing').x + 35, y: 88 },
  },
  {
    name: 'the sofa on a short landscape viewport',
    viewport: { width: 844, height: 390 },
    itemId: 'sofa',
    start: { x: catalogPlacement('sofa').x - 40, y: 70 },
    target: { x: catalogPlacement('sofa').x, y: 70 },
    drop: { x: catalogPlacement('sofa').x - 40, y: 88 },
  },
];

for (const dragCase of DRAG_BEHIND_CASES) {
  test(`while dragged behind ${dragCase.name}, a Pet paints above the object at overlap points`, async ({ page }) => {
    await startFrozenRoom(page, dragCase.viewport, (save) => {
      growPet(save, { position: dragCase.start });
      save.ownedItems = dragCase.itemId === 'wardrobe' ? [] : [dragCase.itemId];
      save.placedFurniture = Array.from(
        new Set(['rug', 'wardrobe', dragCase.itemId]),
      );
    });

    await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
    await expect(page.getByTestId(`placed-${dragCase.itemId}`)).toBeVisible();
    await panRoomToCqw(page, dragCase.target.x);
    await waitForRoomImages(page);

    await startPetDrag(page, 'kitten');
    await waitForRoomImages(page);
    await movePetDragToCqw(page, 'kitten', dragCase.target.x, dragCase.target.y);
    const whileDragging = await hitAtOverlap(page, 'kitten', dragCase.itemId);
    expect(whileDragging.overlap).toBe(true);
    expect(whileDragging.topPet).toBe('kitten');
    expect(whileDragging.topPlaced).toBeNull();

    await endPetDragAtCqw(page, dragCase.drop.x, dragCase.drop.y);
    await waitForRoomImages(page);
  });
}

test('a Pet behind an interactable can still be grabbed by its visible part', async ({ page }) => {
  await page.route('**/assets/items/partial-cover.svg', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: sofaSvg }),
  );
  const coverX = -80;
  await startFrozenRoom(
    page,
    PHONE_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: coverX, y: 72 } });
      save.ownedItems = ['partial-cover'];
      save.placedFurniture = ['rug', 'wardrobe', 'partial-cover'];
    },
    (config) => {
      config.catalog.push({
        id: 'partial-cover',
        kind: 'room',
        price: 2,
        position: { x: coverX, y: 76 },
        width: 1.5,
        interaction: 'nap',
      });
    },
  );

  await expect(page.getByTestId('placed-partial-cover')).toBeVisible();
  await panRoomToCqw(page, coverX);
  await waitForRoomImages(page);

  const behind = await hitAtOverlap(page, 'kitten', 'partial-cover');
  expect(behind.overlap).toBe(true);
  expect(behind.topPlaced).toBe('partial-cover');
  expect(behind.topPet).toBeNull();

  // startPetDrag hit-tests the Pet's visible part, so the Pet must be grab-able
  // even while its center and lower body are covered by the object.
  await startPetDrag(page, 'kitten');
  await waitForRoomImages(page);
  await movePetDragToCqw(page, 'kitten', coverX, 76);
  const dragging = await hitAtOverlap(page, 'kitten', 'partial-cover');
  expect(dragging.overlap).toBe(true);
  expect(dragging.topPet).toBe('kitten');
  expect(dragging.topPlaced).toBeNull();

  await endPetDragAtCqw(page, -30, 85);
  await waitForRoomImages(page);
});

test('a stale HTML5 dragend does not clear another Pet pointer drag', async ({ page }) => {
  const trampoline = catalogPlacement('trampoline');
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: trampoline.x + 45, y: 85 } });
    addSecondPet(save, { position: { x: trampoline.x + 40, y: 85 } });
    save.ownedItems = ['trampoline'];
    save.placedFurniture = ['rug', 'wardrobe', 'trampoline'];
  });

  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await panRoomToCqw(page, trampoline.x);
  await waitForRoomImages(page);

  // Start an HTML5 drag on the kitten and remember its source element.
  await page.evaluate(() => {
    const pet = document.querySelector<HTMLElement>('[data-testid="pet"][data-pet="kitten"]')!;
    (window as unknown as { staleDragSource?: HTMLElement }).staleDragSource = pet;
    pet.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true }));
  });

  await startPetDrag(page, 'capybara');
  await waitForRoomImages(page);
  await movePetDragToCqw(page, 'capybara', trampoline.x, trampoline.y);
  const whileDragging = await hitAtOverlap(page, 'capybara', 'trampoline');
  expect(whileDragging.overlap).toBe(true);
  expect(whileDragging.topPet).toBe('capybara');
  expect(whileDragging.topPlaced).toBeNull();

  // The kitten's stale dragend arrives while the capybara is still dragged.
  await page.evaluate(() => {
    const source = (window as unknown as { staleDragSource?: HTMLElement }).staleDragSource!;
    source.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true }));
  });

  const afterStaleDragEnd = await hitAtOverlap(page, 'capybara', 'trampoline');
  expect(afterStaleDragEnd.overlap).toBe(true);
  expect(afterStaleDragEnd.topPet).toBe('capybara');
  expect(afterStaleDragEnd.topPlaced).toBeNull();

  await endPetDragAtCqw(page, trampoline.x + 40, 85);
  await waitForRoomImages(page);
});

test('the HTML5 drag fallback raises only the dragged Pet above objects and clears on drop and re-render', async ({ page }) => {
  const wardrobe = catalogPlacement('wardrobe');
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: wardrobe.x - 12, y: 72 } });
    addSecondPet(save, { position: { x: wardrobe.x + 12, y: 72 } });
    save.ownedItems = [];
    save.placedFurniture = ['rug', 'wardrobe'];
  });

  const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(kitten).toBeVisible();
  await expect(page.getByTestId('placed-wardrobe')).toBeVisible();
  await panRoomToCqw(page, wardrobe.x);
  await waitForRoomImages(page);

  // Both Pets are behind the Wardrobe before the drag starts.
  const kittenBefore = await hitAtOverlap(page, 'kitten', 'wardrobe');
  expect(kittenBefore.overlap).toBe(true);
  expect(kittenBefore.topPlaced).toBe('wardrobe');
  const capybaraBefore = await hitAtOverlap(page, 'capybara', 'wardrobe');
  expect(capybaraBefore.overlap).toBe(true);
  expect(capybaraBefore.topPlaced).toBe('wardrobe');

  await page.evaluate(() => {
    const pet = document.querySelector<HTMLElement>('[data-testid="pet"][data-pet="kitten"]')!;
    pet.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true }));
  });

  const kittenDragging = await hitAtOverlap(page, 'kitten', 'wardrobe');
  expect(kittenDragging.overlap).toBe(true);
  expect(kittenDragging.topPet).toBe('kitten');
  expect(kittenDragging.topPlaced).toBeNull();
  // The drag exception does not leak to the other Pet behind the Wardrobe.
  const capybaraWhileDragging = await hitAtOverlap(page, 'capybara', 'wardrobe');
  expect(capybaraWhileDragging.overlap).toBe(true);
  expect(capybaraWhileDragging.topPlaced).toBe('wardrobe');
  expect(capybaraWhileDragging.topPet).toBeNull();

  // Drop just beside the Wardrobe, outside its bounding box but close enough
  // that the Pet still overlaps its edge from behind.
  await page.evaluate((dropX) => {
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    const point = helpers.cqwPoint(dropX, 72);
    const roomRoot = document.querySelector<HTMLElement>('#room')!;
    roomRoot.dispatchEvent(
      new DragEvent('drop', {
        bubbles: true,
        cancelable: true,
        clientX: point.x,
        clientY: point.y,
      }),
    );
  }, wardrobe.x - 28);
  await waitForRoomImages(page);

  const kittenAfterDrop = await hitAtOverlap(page, 'kitten', 'wardrobe');
  expect(kittenAfterDrop.overlap).toBe(true);
  expect(kittenAfterDrop.topPlaced).toBe('wardrobe');
  expect(kittenAfterDrop.topPet).toBeNull();
  const capybaraAfterDrop = await hitAtOverlap(page, 'capybara', 'wardrobe');
  expect(capybaraAfterDrop.overlap).toBe(true);
  expect(capybaraAfterDrop.topPlaced).toBe('wardrobe');

  // A Room re-render after the drop keeps the normal floor depth order.
  await switchLanguage(page, 'en');
  await waitForRoomImages(page);
  const kittenAfterRender = await hitAtOverlap(page, 'kitten', 'wardrobe');
  expect(kittenAfterRender.overlap).toBe(true);
  expect(kittenAfterRender.topPlaced).toBe('wardrobe');
  expect(kittenAfterRender.topPet).toBeNull();
});

test('cancelling an HTML5 drag clears the dragged exception', async ({ page }) => {
  const wardrobe = catalogPlacement('wardrobe');
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: wardrobe.x, y: 72 } });
    save.ownedItems = [];
    save.placedFurniture = ['rug', 'wardrobe'];
  });

  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.getByTestId('placed-wardrobe')).toBeVisible();
  await panRoomToCqw(page, wardrobe.x);
  await waitForRoomImages(page);

  const before = await hitAtOverlap(page, 'kitten', 'wardrobe');
  expect(before.overlap).toBe(true);
  expect(before.topPlaced).toBe('wardrobe');

  await page.evaluate(() => {
    const pet = document.querySelector<HTMLElement>('[data-testid="pet"][data-pet="kitten"]')!;
    pet.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true }));
  });
  const dragged = await hitAtOverlap(page, 'kitten', 'wardrobe');
  expect(dragged.overlap).toBe(true);
  expect(dragged.topPet).toBe('kitten');

  await page.evaluate(() => {
    const pet = document.querySelector<HTMLElement>('[data-testid="pet"][data-pet="kitten"]')!;
    pet.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true }));
  });
  const after = await hitAtOverlap(page, 'kitten', 'wardrobe');
  expect(after.overlap).toBe(true);
  expect(after.topPlaced).toBe('wardrobe');
  expect(after.topPet).toBeNull();
});

test('cancelling an HTML5 drag after a mid-drag Room re-render clears the dragged exception and unblocks panning', async ({ page }) => {
  const wardrobe = catalogPlacement('wardrobe');
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: wardrobe.x, y: 72 } });
    save.ownedItems = ['swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'swing'];
  });

  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.getByTestId('placed-wardrobe')).toBeVisible();
  await panRoomToCqw(page, wardrobe.x);
  await waitForRoomImages(page);

  // Keep a reference to the original drag source: the re-render detaches it.
  await page.evaluate(() => {
    const pet = document.querySelector<HTMLElement>('[data-testid="pet"][data-pet="kitten"]')!;
    (window as unknown as { dragSource?: HTMLElement }).dragSource = pet;
    pet.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true }));
  });
  const dragged = await hitAtOverlap(page, 'kitten', 'wardrobe');
  expect(dragged.overlap).toBe(true);
  expect(dragged.topPet).toBe('kitten');
  expect(dragged.topPlaced).toBeNull();

  // A Room re-render mid-drag keeps the live dragged exception on the new Pet.
  await switchLanguageInPage(page, 'en');
  await waitForRoomImages(page);
  const afterRender = await hitAtOverlap(page, 'kitten', 'wardrobe');
  expect(afterRender.overlap).toBe(true);
  expect(afterRender.topPet).toBe('kitten');
  expect(afterRender.topPlaced).toBeNull();

  // Native dragend fires on the detached source, not on the re-rendered Room.
  const sourceWasDetached = await page.evaluate(() => {
    const source = (window as unknown as { dragSource?: HTMLElement }).dragSource!;
    const wasConnected = source.isConnected;
    source.dispatchEvent(new DragEvent('dragend', { bubbles: true, cancelable: true }));
    return wasConnected;
  });
  expect(sourceWasDetached).toBe(false);
  await waitForRoomImages(page);

  const afterCancel = await hitAtOverlap(page, 'kitten', 'wardrobe');
  expect(afterCancel.overlap).toBe(true);
  expect(afterCancel.topPlaced).toBe('wardrobe');
  expect(afterCancel.topPet).toBeNull();

  // A stale drag exception would also leave panning blocked.
  const pan = await panRoomWithMouse(page, -120);
  expect(translateX(pan.after)).not.toBe(translateX(pan.before));
});

test('dragging over an interactable highlights it while the dragged Pet stays painted above it', async ({ page }) => {
  const trampoline = catalogPlacement('trampoline');
  const offX = trampoline.x + 38;
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: offX, y: 85 } });
    save.ownedItems = ['trampoline'];
    save.placedFurniture = ['rug', 'wardrobe', 'trampoline'];
  });

  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await panRoomToCqw(page, trampoline.x);
  await waitForRoomImages(page);

  await startPetDrag(page, 'kitten');
  await waitForRoomImages(page);
  await movePetDragToCqw(page, 'kitten', trampoline.x, trampoline.y);

  const overObject = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(overObject.overlap).toBe(true);
  expect(overObject.topPet).toBe('kitten');
  expect(overObject.topPlaced).toBeNull();
  await expect(page.getByTestId('placed-trampoline')).toHaveClass(/drag-over/);

  await movePetDragToCqw(page, 'kitten', offX, 85);
  await expect(page.getByTestId('placed-trampoline')).not.toHaveClass(/drag-over/);

  await movePetDragToCqw(page, 'kitten', trampoline.x, trampoline.y);
  await expect(page.getByTestId('placed-trampoline')).toHaveClass(/drag-over/);
  const backOver = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(backOver.topPet).toBe('kitten');

  await endPetDragAtCqw(page, offX, 85);
  await waitForRoomImages(page);
  await expect(page.getByTestId('placed-trampoline')).not.toHaveClass(/drag-over/);
});

test('dropping a dragged Pet on the floor returns it behind or in front by its ground line and clears the drag exception', async ({ page }) => {
  const trampoline = catalogPlacement('trampoline');
  // Just outside the trampoline's drop-target box but overlapping its edge.
  const edgeX = trampoline.x + 2.3 * 11 + 2;
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: trampoline.x, y: 90 } });
    save.ownedItems = ['trampoline'];
    save.placedFurniture = ['rug', 'wardrobe', 'trampoline'];
  });

  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await panRoomToCqw(page, trampoline.x + 20);
  await waitForRoomImages(page);

  const before = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(before.overlap).toBe(true);
  expect(before.topPet).toBe('kitten');

  // Drop behind the trampoline's ground line, outside its drop target box so
  // no play interaction starts. The drop point overlaps the trampoline edge.
  await startPetDrag(page, 'kitten');
  await waitForRoomImages(page);
  await movePetDragToCqw(page, 'kitten', edgeX, 72);

  // A Room re-render while the Pet is still held keeps the dragged exception.
  await switchLanguageInPage(page, 'en');
  await waitForRoomImages(page);
  const midDrag = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(midDrag.overlap).toBe(true);
  expect(midDrag.topPet).toBe('kitten');
  expect(midDrag.topPlaced).toBeNull();

  await endPetDragAtCqw(page, edgeX, 72);
  await waitForRoomImages(page);
  const behind = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(behind.overlap).toBe(true);
  expect(behind.topPlaced).toBe('trampoline');
  expect(behind.topPet).toBeNull();

  // Drag the same Pet to a floor point closer to the viewer than the trampoline.
  await startPetDrag(page, 'kitten');
  await waitForRoomImages(page);
  await movePetDragToCqw(page, 'kitten', edgeX, 90);
  await endPetDragAtCqw(page, edgeX, 90);
  await waitForRoomImages(page);
  const front = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(front.overlap).toBe(true);
  expect(front.topPet).toBe('kitten');
  expect(front.topPlaced).toBeNull();

  await switchLanguageInPage(page, 'de');
  await waitForRoomImages(page);
  const frontAfterRender = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(frontAfterRender.overlap).toBe(true);
  expect(frontAfterRender.topPet).toBe('kitten');
});

const PLAY_INTERACTION_ITEMS = [
  { id: 'sofa', ...catalogPlacement('sofa') },
  { id: 'trampoline', ...catalogPlacement('trampoline') },
  { id: 'swing', ...catalogPlacement('swing') },
];

for (const item of PLAY_INTERACTION_ITEMS) {
  test(`dropping a Pet on the ${item.id} starts its play interaction with the Pet painted above it`, async ({ page }) => {
    await startFrozenRoom(
      page,
      DESKTOP_VIEWPORT,
      (save) => {
        growPet(save, { position: { x: item.x, y: 88 } });
        save.ownedItems = [item.id];
        save.placedFurniture = ['rug', 'wardrobe', item.id];
      },
      (config) => {
        config.pet.interactionSeconds = 30;
      },
    );

    const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
    await expect(kitten).toBeVisible();
    await expect(page.getByTestId(`placed-${item.id}`)).toBeVisible();
    await panRoomToCqw(page, item.x);
    await waitForRoomImages(page);

    await dragPetOnto(page, 'kitten', item.x, item.y);
    await waitForPetAbove(page, 'kitten', item.id);

    const whilePlaying = await hitAtOverlap(page, 'kitten', item.id);
    expect(whilePlaying.overlap).toBe(true);
    expect(whilePlaying.topPet).toBe('kitten');
    expect(whilePlaying.topPlaced).toBeNull();

    await waitForPetAtCqw(page, 'kitten', item.x, item.y - 8);
    const playedPosition = await page.evaluate(() => {
      const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
      return helpers.petRoomPosition('kitten');
    });
    expect(playedPosition.xCqw).toBeCloseTo(item.x, 1);
    expect(playedPosition.yPercent).toBeCloseTo(item.y - 8, 1);
  });
}

test('an interacting Pet stays above its object while a Pet in front keeps painting above both', async ({ page }) => {
  const trampoline = catalogPlacement('trampoline');
  await startFrozenRoom(
    page,
    DESKTOP_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: trampoline.x + 15, y: 85 } });
      addSecondPet(save, { position: { x: trampoline.x + 8, y: 90 } });
      save.ownedItems = ['trampoline'];
      save.placedFurniture = ['rug', 'wardrobe', 'trampoline'];
    },
    (config) => {
      config.pet.interactionSeconds = 30;
    },
  );

  const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(kitten).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await panRoomToCqw(page, trampoline.x);
  await waitForRoomImages(page);

  await dragPetOnto(page, 'kitten', trampoline.x, trampoline.y);
  await waitForPetAbove(page, 'kitten', 'trampoline');

  const playing = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(playing.overlap).toBe(true);
  expect(playing.topPet).toBe('kitten');
  expect(playing.topPlaced).toBeNull();

  const frontOverPlaying = await hitAtOverlapSelector(
    page,
    'capybara',
    '[data-testid="pet"][data-pet="kitten"]',
  );
  expect(frontOverPlaying.overlap).toBe(true);
  expect(frontOverPlaying.topPet).toBe('capybara');
  expect(frontOverPlaying.topPlaced).toBeNull();

  const frontOverObject = await hitAtOverlap(page, 'capybara', 'trampoline');
  expect(frontOverObject.overlap).toBe(true);
  expect(frontOverObject.topPet).toBe('capybara');
  expect(frontOverObject.topPlaced).toBeNull();
});

test('an interacting Pet stays above its object while an object in front still paints above it', async ({ page }) => {
  // Tall art whose rendered height exceeds its square layout footprint: the
  // laid-out footprint stays disjoint from the trampoline (non-overlap holds)
  // while the rendered art overlaps the interacting Pet from in front.
  const tallBenchSvg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 800"><rect width="100" height="800" fill="#c3b2f2"/></svg>';
  await page.route('**/assets/items/front-bench.svg', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: tallBenchSvg }),
  );
  const trampoline = catalogPlacement('trampoline');
  await startFrozenRoom(
    page,
    DESKTOP_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: trampoline.x + 15, y: 85 } });
      save.ownedItems = ['trampoline', 'front-bench'];
      save.placedFurniture = ['rug', 'wardrobe', 'trampoline', 'front-bench'];
    },
    (config) => {
      config.pet.interactionSeconds = 30;
      config.catalog.push({
        id: 'front-bench',
        kind: 'room',
        price: 2,
        position: { x: trampoline.x + 15, y: 49 },
        width: 0.75,
        interaction: 'nap',
      });
    },
  );

  const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(kitten).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await expect(page.getByTestId('placed-front-bench')).toBeVisible();
  await panRoomToCqw(page, trampoline.x);
  await waitForRoomImages(page);

  await dragPetOnto(page, 'kitten', trampoline.x, trampoline.y);
  await waitForPetAbove(page, 'kitten', 'trampoline');

  const playing = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(playing.overlap).toBe(true);
  expect(playing.topPet).toBe('kitten');
  expect(playing.topPlaced).toBeNull();

  const objectInFront = await hitAtOverlap(page, 'kitten', 'front-bench');
  expect(objectInFront.overlap).toBe(true);
  expect(objectInFront.topPlaced).toBe('front-bench');
  expect(objectInFront.topPet).toBeNull();
});

test("an interacting Pet's exception does not leak to another Pet behind the same object", async ({ page }) => {
  const trampoline = catalogPlacement('trampoline');
  await startFrozenRoom(
    page,
    DESKTOP_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: trampoline.x + 15, y: 85 } });
      addSecondPet(save, { position: { x: trampoline.x - 15, y: 72 } });
      save.ownedItems = ['trampoline'];
      save.placedFurniture = ['rug', 'wardrobe', 'trampoline'];
    },
    (config) => {
      config.pet.interactionSeconds = 30;
    },
  );

  const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(kitten).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await panRoomToCqw(page, trampoline.x);
  await waitForRoomImages(page);

  await dragPetOnto(page, 'kitten', trampoline.x, trampoline.y);
  await waitForPetAbove(page, 'kitten', 'trampoline');

  const playing = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(playing.overlap).toBe(true);
  expect(playing.topPet).toBe('kitten');

  const otherPet = await hitAtOverlap(page, 'capybara', 'trampoline');
  expect(otherPet.overlap).toBe(true);
  expect(otherPet.topPlaced).toBe('trampoline');
  expect(otherPet.topPet).toBeNull();
});

test('an interaction exception survives a Room re-render while playing and clears when the interaction ends', async ({ page }) => {
  const trampoline = catalogPlacement('trampoline');
  await startFrozenRoom(
    page,
    DESKTOP_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: trampoline.x + 15, y: 85 } });
      save.ownedItems = ['trampoline'];
      save.placedFurniture = ['rug', 'wardrobe', 'trampoline'];
    },
    (config) => {
      config.pet.interactionSeconds = 2;
    },
  );

  const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(kitten).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await panRoomToCqw(page, trampoline.x);
  await waitForRoomImages(page);

  await dragPetOnto(page, 'kitten', trampoline.x, trampoline.y);
  await waitForPetAbove(page, 'kitten', 'trampoline');

  const whilePlaying = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(whilePlaying.overlap).toBe(true);
  expect(whilePlaying.topPet).toBe('kitten');

  await switchLanguageInPage(page, 'en');
  await waitForRoomImages(page);
  const afterRenderWhilePlaying = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(afterRenderWhilePlaying.overlap).toBe(true);
  expect(afterRenderWhilePlaying.topPet).toBe('kitten');
  expect(afterRenderWhilePlaying.topPlaced).toBeNull();

  await expect
    .poll(
      async () => {
        const hit = await hitAtOverlap(page, 'kitten', 'trampoline');
        if (!hit.overlap) return 'no-overlap';
        if (hit.topPlaced === 'trampoline') return 'trampoline';
        return hit.topPet === 'kitten' ? 'kitten' : 'other';
      },
      { timeout: 6000 },
    )
    .toBe('trampoline');
  const afterInteraction = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(afterInteraction.topPlaced).toBe('trampoline');
  expect(afterInteraction.topPet).toBeNull();

  await switchLanguageInPage(page, 'de');
  await waitForRoomImages(page);
  const afterRenderWhenDone = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(afterRenderWhenDone.overlap).toBe(true);
  expect(afterRenderWhenDone.topPlaced).toBe('trampoline');
  expect(afterRenderWhenDone.topPet).toBeNull();
});

test('when an interaction ends the Pet rejoins floor depth and emerges from behind as it walks in front', async ({ page }) => {
  await installRandomQueue(page);
  const trampoline = catalogPlacement('trampoline');
  await startFrozenRoom(
    page,
    PHONE_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: trampoline.x + 15, y: 88 } });
      save.ownedItems = ['trampoline'];
      save.placedFurniture = ['rug', 'wardrobe', 'trampoline'];
    },
    (config) => {
      config.pet.wanderSpeed = 8;
      config.pet.interactionSeconds = 1;
      config.pet.expressionCooldownSeconds = 999;
    },
  );

  const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(kitten).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await panRoomToCqw(page, trampoline.x);
  await waitForRoomImages(page);

  const bounds = await page.evaluate(() => {
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    const viewport = document.querySelector<HTMLElement>('#room')!.getBoundingClientRect();
    const layer = document.querySelector<HTMLElement>('[data-testid="room-canvas"]')!.getBoundingClientRect();
    const hatchX = helpers.hatchCenterX();
    const petSize =
      (document.querySelector<HTMLElement>('[data-testid="pet"]')!.getBoundingClientRect().width /
        viewport.width) *
      100;
    const left = ((layer.left - hatchX) / viewport.width) * 100;
    const right = ((layer.right - hatchX) / viewport.width) * 100;
    return { minX: left + petSize / 2, maxX: right - petSize / 2 };
  });

  // The first wander target after the interaction is directly below the
  // trampoline's interaction spot, out in front of it.
  await queueRandom(page, [
    (trampoline.x - bounds.minX) / (bounds.maxX - bounds.minX),
    (90 - 70) / (92 - 70),
  ]);

  await dragPetOnto(page, 'kitten', trampoline.x, trampoline.y);
  await waitForPetAbove(page, 'kitten', 'trampoline');

  const whilePlaying = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(whilePlaying.overlap).toBe(true);
  expect(whilePlaying.topPet).toBe('kitten');
  expect(whilePlaying.topPlaced).toBeNull();

  await expect
    .poll(
      async () => {
        const hit = await hitAtOverlap(page, 'kitten', 'trampoline');
        if (!hit.overlap) return 'no-overlap';
        if (hit.topPlaced === 'trampoline') return 'trampoline';
        return hit.topPet === 'kitten' ? 'kitten' : 'other';
      },
      { timeout: 8000 },
    )
    .toBe('trampoline');
  const behind = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(behind.topPlaced).toBe('trampoline');
  expect(behind.topPet).toBeNull();

  await expect
    .poll(
      async () => {
        const hit = await hitAtOverlap(page, 'kitten', 'trampoline');
        if (!hit.overlap) return 'no-overlap';
        return hit.topPet === 'kitten' ? 'kitten' : 'covered';
      },
      { timeout: 8000 },
    )
    .toBe('kitten');
  const emerged = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(emerged.topPet).toBe('kitten');
  expect(emerged.topPlaced).toBeNull();
});

interface RenderedCoatState {
  pet: string | undefined;
  palette: string | undefined;
  pattern: string | undefined;
  customProperties: Record<string, string>;
  visiblePatterns: string[];
  hiddenPatternLayers: number;
  hasInlineSvg: boolean;
}

/** Reads the rendered coat attributes, palette properties, and visible pattern layers on a Pet root. */
async function renderedCoatState(page: Page, selector: string): Promise<RenderedCoatState> {
  return page.evaluate(
    ({ selector, roleVars }) => {
      const root = document.querySelector<HTMLElement>(selector);
      if (!root) throw new Error(`No coat root for ${selector}`);
      const style = getComputedStyle(root);
      const layers = [...root.querySelectorAll<SVGGElement>('.coat-pattern')];
      return {
        pet: root.dataset.pet,
        palette: root.dataset.palette,
        pattern: root.dataset.pattern,
        customProperties: Object.fromEntries(
          Object.entries(roleVars).map(([role, cssVar]) => [
            role,
            style.getPropertyValue(cssVar).trim(),
          ]),
        ),
        visiblePatterns: [
          ...new Set(
            layers
              .filter((layer) => getComputedStyle(layer).display !== 'none')
              .flatMap((layer) =>
                [...layer.classList]
                  .filter((name) => name.startsWith('coat-pattern-'))
                  .map((name) => name.slice('coat-pattern-'.length)),
              ),
          ),
        ],
        hiddenPatternLayers: layers.filter((layer) => getComputedStyle(layer).display === 'none')
          .length,
        hasInlineSvg: root.querySelector('svg') !== null,
      };
    },
    { selector, roleVars: PALETTE_CSS_VARS as Record<string, string> },
  );
}

/** Lets a test feed the next values returned by Math.random. */
async function installRandomQueue(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const nativeRandom = Math.random.bind(Math);
    const holder = window as unknown as { __randomQueue?: number[] };
    holder.__randomQueue = [];
    Math.random = () => {
      const queue = holder.__randomQueue;
      if (queue && queue.length > 0) return queue.shift()!;
      return nativeRandom();
    };
  });
}

async function queueRandom(page: Page, values: number[]): Promise<void> {
  await page.evaluate((values) => {
    (window as unknown as { __randomQueue?: number[] }).__randomQueue = values;
  }, values);
}

// ---------------------------------------------------------------------------
// Dynamic center-relative Room layout
// ---------------------------------------------------------------------------

interface MeasuredBox {
  id: string;
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

const ALL_PLACED_IDS = ['rug', 'wardrobe', 'sofa', 'trampoline', 'swing', 'makeup-mirror'];

interface RectBox {
  left: number;
  right: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

interface RoomProbe {
  viewportWidth: number;
  viewportLeft: number;
  viewportRight: number;
  canvasLeft: number;
  canvasRight: number;
  canvasWidth: number;
  canvasHeight: number;
  hatchX: number | null;
  panX: number;
  boxes: Record<string, RectBox | null>;
}

/** Measures rendered Room geometry from public test ids and bounding boxes. */
async function probeRoom(page: Page, ids: readonly string[]): Promise<RoomProbe> {
  return page.evaluate((ids) => {
    const viewport = document.querySelector<HTMLElement>('#room')!.getBoundingClientRect();
    const canvas = document
      .querySelector<HTMLElement>('[data-testid="room-canvas"]')!
      .getBoundingClientRect();
    const anchor =
      document.querySelector<HTMLElement>('[data-testid="egg"]') ??
      document.querySelector<HTMLElement>('[data-testid="hatchling"]');
    let hatchX: number | null = null;
    if (anchor) {
      const rect = anchor.getBoundingClientRect();
      hatchX = rect.left + rect.width / 2;
    }
    const boxes: Record<string, RectBox | null> = {};
    for (const id of ids) {
      const el = document.querySelector<HTMLElement>(`[data-testid="placed-${id}"]`);
      if (!el) {
        boxes[id] = null;
        continue;
      }
      const rect = el.getBoundingClientRect();
      boxes[id] = {
        left: rect.left,
        right: rect.right,
        top: rect.top,
        bottom: rect.bottom,
        width: rect.width,
        height: rect.height,
      };
    }
    return {
      viewportWidth: viewport.width,
      viewportLeft: viewport.left,
      viewportRight: viewport.right,
      canvasLeft: canvas.left,
      canvasRight: canvas.right,
      canvasWidth: canvas.width,
      canvasHeight: canvas.height,
      hatchX,
      panX: viewport.left - canvas.left,
      boxes,
    };
  }, ids);
}

interface RenderedBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface RoomEdgeIndicators {
  viewport: RenderedBox;
  canvas: RenderedBox;
  left: RenderedBox;
  right: RenderedBox;
}

/** Measures the canvas, Room view, and edge indicator boxes in viewport pixels. */
async function measureRoomEdgeIndicators(page: Page): Promise<RoomEdgeIndicators> {
  const canvas = page.getByTestId('room-canvas');
  return {
    viewport: (await page.locator('#room').boundingBox())!,
    canvas: (await canvas.boundingBox())!,
    left: (await canvas.getByTestId('room-edge-left').boundingBox())!,
    right: (await canvas.getByTestId('room-edge-right').boundingBox())!,
  };
}

/** Asserts both edge trims hug the canvas borders across its full height. */
function expectIndicatorsOnCanvasBorders(boxes: RoomEdgeIndicators): void {
  expect(boxes.left.x).toBeCloseTo(boxes.canvas.x, 0);
  expect(boxes.right.x + boxes.right.width).toBeCloseTo(boxes.canvas.x + boxes.canvas.width, 0);
  expect(boxes.left.y).toBeCloseTo(boxes.canvas.y, 0);
  expect(boxes.left.y + boxes.left.height).toBeCloseTo(boxes.canvas.y + boxes.canvas.height, 0);
  expect(boxes.right.y).toBeCloseTo(boxes.canvas.y, 0);
  expect(boxes.right.y + boxes.right.height).toBeCloseTo(boxes.canvas.y + boxes.canvas.height, 0);
}

function requireHatchX(probe: RoomProbe): number {
  if (probe.hatchX === null) throw new Error('Room has no visible egg/hatchling anchor');
  return probe.hatchX;
}

function toCqw(px: number, probe: RoomProbe): number {
  return ((px - requireHatchX(probe)) / probe.viewportWidth) * 100;
}

/** Measures the rendered boxes of placed Room objects in screen pixels. */
async function measurePlacedBoxes(page: Page, ids: string[]): Promise<MeasuredBox[]> {
  const probe = await probeRoom(page, ids);
  return ids.map((id) => {
    const box = probe.boxes[id];
    if (!box) throw new Error(`missing placed box: ${id}`);
    return { id, ...box };
  });
}

/** Names of placed-object pairs whose rendered boxes intersect by more than a tolerance. */
function intersectingPairs(boxes: MeasuredBox[], tolerancePx = 0.5): string[] {
  const overlaps: string[] = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i];
      const b = boxes[j];
      const horizontal = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const vertical = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (horizontal > tolerancePx && vertical > tolerancePx) {
        overlaps.push(`${a.id}-${b.id}`);
      }
    }
  }
  return overlaps;
}

/** Reports overlapping pairs and any placed object outside the horizontal canvas. */
async function layoutViolations(page: Page, ids: string[]): Promise<string[]> {
  const boxes = await measurePlacedBoxes(page, ids);
  const probe = await probeRoom(page, ids);
  const violations = intersectingPairs(boxes);
  for (const box of boxes) {
    const leftCqw = toCqw(box.left, probe);
    const rightCqw = toCqw(box.right, probe);
    const canvasLeftCqw = toCqw(probe.canvasLeft, probe);
    const canvasRightCqw = toCqw(probe.canvasRight, probe);
    if (leftCqw < canvasLeftCqw - 0.5 || rightCqw > canvasRightCqw + 0.5) {
      violations.push(`${box.id} outside canvas`);
    }
  }
  return violations;
}

/**
 * Drags the room background horizontally by roughly `dx` (positive drags move
 * the view toward the right end of the canvas, negative toward the left end),
 * repeating bounded in-viewport drags so large pans clamp at the canvas bounds.
 */
async function dragRoomBackground(page: Page, dx: number): Promise<void> {
  const box = (await page.locator('#room').boundingBox())!;
  const maxStep = Math.max(1, box.width * 0.6);
  const step = Math.sign(dx) * Math.min(Math.abs(dx), maxStep);
  const drags = Math.max(1, Math.ceil(Math.abs(dx) / Math.abs(step)));
  for (let i = 0; i < drags; i++) {
    const startX = box.x + box.width / 2;
    const startY = box.y + box.height * 0.25;
    await page.mouse.move(startX, startY);
    await page.mouse.down();
    await page.mouse.move(startX + step, startY, { steps: 5 });
    await page.mouse.up();
  }
}

/** Rendered Room metrics around the hatch center, for layout assertions. */
async function roomLayoutMetrics(page: Page) {
  const probe = await probeRoom(page, ALL_PLACED_IDS);
  const hatchX = requireHatchX(probe);
  const item = (id: string) => {
    const box = probe.boxes[id];
    if (!box) return null;
    const center = box.left + box.width / 2;
    return {
      offsetCqw: toCqw(center, probe),
      centerX: center,
      left: box.left,
      right: box.right,
    };
  };
  return {
    viewportWidth: probe.viewportWidth,
    viewportLeft: probe.viewportLeft,
    viewportRight: probe.viewportRight,
    layerWidthCqw: (probe.canvasWidth / probe.viewportWidth) * 100,
    layerLeftCqw: toCqw(probe.canvasLeft, probe),
    layerRightCqw: toCqw(probe.canvasRight, probe),
    hatchScreenFraction: (hatchX - probe.viewportLeft) / probe.viewportWidth,
    panX: probe.panX,
    rug: item('rug'),
    wardrobe: item('wardrobe'),
    sofa: item('sofa'),
    trampoline: item('trampoline'),
    swing: item('swing'),
    'makeup-mirror': item('makeup-mirror'),
  };
}

interface CanvasExtents {
  viewportWidth: number;
  layerLeftCqw: number;
  layerRightCqw: number;
  layerWidthCqw: number;
  boxes: { id: string; leftCqw: number; rightCqw: number }[];
}

/** Measures the Room canvas extent and placed object boxes in center-relative cqw. */
async function roomCanvasExtents(page: Page, ids: readonly string[]): Promise<CanvasExtents> {
  const probe = await probeRoom(page, ids);
  requireHatchX(probe);
  return {
    viewportWidth: probe.viewportWidth,
    layerLeftCqw: toCqw(probe.canvasLeft, probe),
    layerRightCqw: toCqw(probe.canvasRight, probe),
    layerWidthCqw: (probe.canvasWidth / probe.viewportWidth) * 100,
    boxes: ids.map((id) => {
      const box = probe.boxes[id];
      if (!box) throw new Error(`missing placed box: ${id}`);
      return { id, leftCqw: toCqw(box.left, probe), rightCqw: toCqw(box.right, probe) };
    }),
  };
}

test('a fresh portrait Room frames the egg and Wardrobe side by side without overlap', async ({ page }) => {
  await page.setViewportSize(PHONE_VIEWPORT);
  await startFresh(page);
  await expect(page.getByTestId('egg')).toBeVisible();
  await expect(page.locator('[data-testid^="placed-"]')).toHaveCount(2);
  await waitForRoomImages(page);

  const metrics = await roomLayoutMetrics(page);
  const boxes = await measurePlacedBoxes(page, ['rug', 'wardrobe']);
  const eggBox = (await page.getByTestId('egg').boundingBox())!;
  const egg = {
    id: 'egg',
    left: eggBox.x,
    right: eggBox.x + eggBox.width,
    top: eggBox.y,
    bottom: eggBox.y + eggBox.height,
    width: eggBox.width,
    height: eggBox.height,
  };

  // The Wardrobe is resolved clear of the egg, widening the starter canvas past
  // one viewport while the canvas still starts at the left minimum bound.
  expect(metrics.layerWidthCqw).toBeGreaterThan(100);
  expect(metrics.layerLeftCqw).toBeCloseTo(-50, 1);
  expect(metrics.rug!.offsetCqw).toBeCloseTo(RUG_PLACEMENT.x, 0);
  expect(metrics.wardrobe!.offsetCqw).toBeCloseTo(catalogPlacement('wardrobe').x, 0);

  // The opening view frames the egg and Wardrobe together with a clear gap.
  expect(egg.left).toBeGreaterThanOrEqual(metrics.viewportLeft - 1);
  expect(egg.right).toBeLessThanOrEqual(metrics.viewportRight + 1);
  expect(boxes[1].left).toBeGreaterThanOrEqual(metrics.viewportLeft - 1);
  expect(boxes[1].right).toBeLessThanOrEqual(metrics.viewportRight + 1);
  expect(egg.right).toBeLessThanOrEqual(boxes[1].left);
  expect(intersectingPairs([egg, boxes[1]])).toEqual([]);
  expect(metrics.hatchScreenFraction).toBeGreaterThan(0.15);
  expect(metrics.hatchScreenFraction).toBeLessThan(0.25);

  // Panning left still reveals the rug at the canvas's left end.
  await dragRoomBackground(page, -2000);
  const atLeft = await roomLayoutMetrics(page);
  expect(atLeft.panX).toBeCloseTo(0, 0);
  const leftBoxes = await measurePlacedBoxes(page, ['rug']);
  expect(leftBoxes[0].left).toBeGreaterThanOrEqual(metrics.viewportLeft - 1);
  expect(leftBoxes[0].right).toBeLessThanOrEqual(metrics.viewportRight + 1);
});

test('the opening view frames the egg, Wardrobe, and Makeup Mirror together at phone and desktop sizes', async ({ page }) => {
  for (const viewport of [PHONE_VIEWPORT, DESKTOP_VIEWPORT]) {
    await page.setViewportSize(viewport);
    await startWithSave(page, (save) => {
      save.ownedItems = ['makeup-mirror'];
      save.placedFurniture = ['rug', 'wardrobe', 'makeup-mirror'];
    });
    await expect(page.getByTestId('egg')).toBeVisible();
    await expect(page.getByTestId('placed-wardrobe')).toBeVisible();
    await expect(page.getByTestId('placed-makeup-mirror')).toBeVisible();
    await waitForRoomImages(page);

    const probe = await probeRoom(page, ['egg', 'wardrobe', 'makeup-mirror']);
    const viewportLeft = probe.viewportLeft;
    const viewportRight = probe.viewportRight;

    const eggBox = (await page.getByTestId('egg').boundingBox())!;
    const egg = {
      left: eggBox.x,
      right: eggBox.x + eggBox.width,
      top: eggBox.y,
      bottom: eggBox.y + eggBox.height,
    };
    const wardrobeBox = (await page.getByTestId('placed-wardrobe').boundingBox())!;
    const wardrobe = {
      left: wardrobeBox.x,
      right: wardrobeBox.x + wardrobeBox.width,
      top: wardrobeBox.y,
      bottom: wardrobeBox.y + wardrobeBox.height,
    };
    const mirrorBox = (await page.getByTestId('placed-makeup-mirror').boundingBox())!;
    const mirror = {
      left: mirrorBox.x,
      right: mirrorBox.x + mirrorBox.width,
      top: mirrorBox.y,
      bottom: mirrorBox.y + mirrorBox.height,
    };

    // Each of egg, Wardrobe, and Makeup Mirror is at least partially within the viewport.
    expect(egg.right).toBeGreaterThanOrEqual(viewportLeft - 1);
    expect(egg.left).toBeLessThanOrEqual(viewportRight + 1);
    expect(wardrobe.right).toBeGreaterThanOrEqual(viewportLeft - 1);
    expect(wardrobe.left).toBeLessThanOrEqual(viewportRight + 1);
    expect(mirror.right).toBeGreaterThanOrEqual(viewportLeft - 1);
    expect(mirror.left).toBeLessThanOrEqual(viewportRight + 1);

    // None of them overlap each other.
    expect(intersectingPairs([
      { id: 'egg', ...egg, width: egg.right - egg.left, height: egg.bottom - egg.top },
      { id: 'wardrobe', ...wardrobe, width: wardrobe.right - wardrobe.left, height: wardrobe.bottom - wardrobe.top },
      { id: 'makeup-mirror', ...mirror, width: mirror.right - mirror.left, height: mirror.bottom - mirror.top },
    ])).toEqual([]);
  }
});

test('the egg stays clear of the Wardrobe at phone and desktop sizes', async ({ page }) => {
  await page.setViewportSize(PHONE_VIEWPORT);
  await startFresh(page);
  await expect(page.getByTestId('egg')).toBeVisible();

  const boxes = async () => {
    await waitForRoomImages(page);
    await waitForLayoutFrames(page);
    const egg = (await page.getByTestId('egg').boundingBox())!;
    const wardrobe = (await page.getByTestId('placed-wardrobe').boundingBox())!;
    return {
      egg: { left: egg.x, right: egg.x + egg.width, top: egg.y, bottom: egg.y + egg.height },
      wardrobe: {
        left: wardrobe.x,
        right: wardrobe.x + wardrobe.width,
        top: wardrobe.y,
        bottom: wardrobe.y + wardrobe.height,
      },
    };
  };

  for (const viewport of [PHONE_VIEWPORT, DESKTOP_VIEWPORT, PHONE_VIEWPORT]) {
    await page.setViewportSize(viewport);
    const { egg, wardrobe } = await boxes();
    const horizontalOverlap =
      Math.min(egg.right, wardrobe.right) - Math.max(egg.left, wardrobe.left);
    const verticalOverlap =
      Math.min(egg.bottom, wardrobe.bottom) - Math.max(egg.top, wardrobe.top);
    expect(
      horizontalOverlap > 0.5 && verticalOverlap > 0.5,
      `egg overlaps Wardrobe at ${viewport.width}x${viewport.height}`,
    ).toBe(false);
  }
});

test('the Room grows around the hatch center as items are placed without moving existing objects', async ({ page }) => {
  await page.setViewportSize(PHONE_VIEWPORT);
  await startWithSave(page, (save) => {
    save.coins = 20;
  });
  await expect(page.getByTestId('egg')).toBeVisible();
  await waitForRoomImages(page);

  const starter = await roomLayoutMetrics(page);
  expect(starter.layerWidthCqw).toBeGreaterThan(100);
  const framedHatchFraction = starter.hatchScreenFraction;
  expect(starter.rug!.offsetCqw).toBeCloseTo(RUG_PLACEMENT.x, 0);
  expect(starter.wardrobe!.offsetCqw).toBeCloseTo(catalogPlacement('wardrobe').x, 0);

  // Buying a right-side Room Item grows the canvas to the right and keeps the
  // framed hatch/Wardrobe view and the existing objects in place.
  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-action-sofa').click();
  await page.getByTestId('leave-catalog').click();
  await expect(page.getByTestId('placed-sofa')).toBeVisible();
  await waitForRoomImages(page);

  const withSofa = await roomLayoutMetrics(page);
  expect(withSofa.layerWidthCqw).toBeGreaterThan(starter.layerWidthCqw + 10);
  expect(withSofa.hatchScreenFraction).toBeCloseTo(framedHatchFraction, 2);
  expect(withSofa.rug!.offsetCqw).toBeCloseTo(starter.rug!.offsetCqw, 1);
  expect(withSofa.wardrobe!.offsetCqw).toBeCloseTo(starter.wardrobe!.offsetCqw, 1);
  expect(withSofa.rug!.centerX).toBeCloseTo(starter.rug!.centerX, 0);
  expect(withSofa.wardrobe!.centerX).toBeCloseTo(starter.wardrobe!.centerX, 0);
  expect(withSofa.sofa!.offsetCqw).toBeCloseTo(catalogPlacement('sofa').x, 0);

  // Buying a left-side Room Item grows the canvas further to the left, again
  // without moving existing objects or the hatch center.
  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-action-trampoline').click();
  await page.getByTestId('leave-catalog').click();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await waitForRoomImages(page);

  const withTrampoline = await roomLayoutMetrics(page);
  expect(withTrampoline.layerWidthCqw).toBeGreaterThan(withSofa.layerWidthCqw);
  expect(withTrampoline.hatchScreenFraction).toBeCloseTo(framedHatchFraction, 2);
  expect(withTrampoline.rug!.offsetCqw).toBeCloseTo(starter.rug!.offsetCqw, 1);
  expect(withTrampoline.wardrobe!.offsetCqw).toBeCloseTo(starter.wardrobe!.offsetCqw, 1);
  expect(withTrampoline.sofa!.offsetCqw).toBeCloseTo(withSofa.sofa!.offsetCqw, 1);
  expect(withTrampoline.rug!.centerX).toBeCloseTo(starter.rug!.centerX, 0);
  expect(withTrampoline.wardrobe!.centerX).toBeCloseTo(starter.wardrobe!.centerX, 0);
  expect(withTrampoline.sofa!.centerX).toBeCloseTo(withSofa.sofa!.centerX, 0);
  expect(withTrampoline.trampoline!.offsetCqw).toBeCloseTo(catalogPlacement('trampoline').x, 0);

  // Panning reaches both ends of the dynamic Room and clamps at the bounds.
  await dragRoomBackground(page, -2000);
  const atLeft = await roomLayoutMetrics(page);
  expect(atLeft.panX).toBeCloseTo(0, 0);
  const leftBoxes = await measurePlacedBoxes(page, ['trampoline']);
  expect(leftBoxes[0].left).toBeGreaterThanOrEqual(withTrampoline.viewportLeft - 1);
  expect(leftBoxes[0].right).toBeLessThanOrEqual(withTrampoline.viewportRight + 1);

  await dragRoomBackground(page, 2000);
  const atRight = await roomLayoutMetrics(page);
  const maxPan = (withTrampoline.layerWidthCqw / 100 - 1) * withTrampoline.viewportWidth;
  expect(atRight.panX).toBeCloseTo(maxPan, 0);
  const rightBoxes = await measurePlacedBoxes(page, ['sofa']);
  expect(rightBoxes[0].left).toBeGreaterThanOrEqual(withTrampoline.viewportLeft - 1);
  expect(rightBoxes[0].right).toBeLessThanOrEqual(withTrampoline.viewportRight + 1);

  // Reloading keeps every item at its defined offset from the hatch center.
  await page.reload();
  await expect(page.getByTestId('egg')).toBeVisible();
  await waitForRoomImages(page);
  const reloaded = await roomLayoutMetrics(page);
  expect(reloaded.layerWidthCqw).toBeCloseTo(withTrampoline.layerWidthCqw, 1);
  expect(reloaded.hatchScreenFraction).toBeCloseTo(framedHatchFraction, 2);
  expect(reloaded.rug!.offsetCqw).toBeCloseTo(RUG_PLACEMENT.x, 0);
  expect(reloaded.wardrobe!.offsetCqw).toBeCloseTo(catalogPlacement('wardrobe').x, 0);
  expect(reloaded.sofa!.offsetCqw).toBeCloseTo(catalogPlacement('sofa').x, 0);
  expect(reloaded.trampoline!.offsetCqw).toBeCloseTo(catalogPlacement('trampoline').x, 0);

  // Resizing to desktop recomputes item sizes and the canvas while keeping the
  // center-derived offsets and the framed hatch/Wardrobe view.
  await page.setViewportSize(DESKTOP_VIEWPORT);
  await expect
    .poll(async () => (await roomLayoutMetrics(page)).layerWidthCqw)
    .toBeLessThan(reloaded.layerWidthCqw - 5);
  const resized = await roomLayoutMetrics(page);
  expect(resized.hatchScreenFraction).toBeCloseTo(framedHatchFraction, 2);
  expect(resized.rug!.offsetCqw).toBeCloseTo(RUG_PLACEMENT.x, 0);
  expect(resized.wardrobe!.offsetCqw).toBeCloseTo(catalogPlacement('wardrobe').x, 0);
  expect(resized.sofa!.offsetCqw).toBeCloseTo(catalogPlacement('sofa').x, 0);
  expect(resized.trampoline!.offsetCqw).toBeCloseTo(catalogPlacement('trampoline').x, 0);
});

test('the Room canvas fits the placed extents with margin, shrinks on reset, and never drops below one viewport', async ({ page }) => {
  await page.setViewportSize(PHONE_VIEWPORT);
  await startWithSave(page, (save) => {
    save.coins = 20;
  });
  await expect(page.getByTestId('egg')).toBeVisible();
  await waitForRoomImages(page);

  const assertFits = async (ids: string[]) => {
    const extents = await roomCanvasExtents(page, ids);
    const minLeft = Math.min(...extents.boxes.map((box) => box.leftCqw));
    const maxRight = Math.max(...extents.boxes.map((box) => box.rightCqw));
    const leftMargin = minLeft - extents.layerLeftCqw;
    const rightMargin = extents.layerRightCqw - maxRight;
    expect(leftMargin).toBeGreaterThanOrEqual(1.5);
    expect(leftMargin).toBeLessThanOrEqual(4.5);
    expect(rightMargin).toBeGreaterThanOrEqual(1.5);
    expect(rightMargin).toBeLessThanOrEqual(4.5);
    expect(extents.layerWidthCqw).toBeGreaterThanOrEqual(99.5);
    expect(extents.layerWidthCqw).toBeCloseTo(extents.layerRightCqw - extents.layerLeftCqw, 1);
    return extents;
  };

  const starter = await assertFits(['rug', 'wardrobe']);
  expect(starter.layerLeftCqw).toBeCloseTo(-50, 1);
  expect(starter.layerRightCqw).toBeCloseTo(
    starter.boxes.find((box) => box.id === 'wardrobe')!.rightCqw + 2,
    1,
  );
  expect(starter.layerWidthCqw).toBeGreaterThan(100);

  // Buying a right-side item grows the right edge by the item extent plus margin.
  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-action-sofa').click();
  await page.getByTestId('leave-catalog').click();
  await expect(page.getByTestId('placed-sofa')).toBeVisible();
  await waitForRoomImages(page);
  const withSofa = await assertFits(['rug', 'wardrobe', 'sofa']);
  const sofaBox = withSofa.boxes.find((box) => box.id === 'sofa')!;
  expect(withSofa.layerLeftCqw).toBeCloseTo(-50, 1);
  expect(withSofa.layerRightCqw).toBeCloseTo(sofaBox.rightCqw + 2, 0);
  expect(withSofa.layerWidthCqw).toBeGreaterThan(100);

  // Buying a left-side item grows only the left edge by the item extent plus margin.
  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-action-trampoline').click();
  await page.getByTestId('leave-catalog').click();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await waitForRoomImages(page);
  const withTrampoline = await assertFits(['rug', 'wardrobe', 'sofa', 'trampoline']);
  const trampolineBox = withTrampoline.boxes.find((box) => box.id === 'trampoline')!;
  expect(withTrampoline.layerLeftCqw).toBeCloseTo(trampolineBox.leftCqw - 2, 0);
  expect(withTrampoline.layerRightCqw).toBeCloseTo(sofaBox.rightCqw + 2, 0);
  expect(withTrampoline.layerWidthCqw).toBeGreaterThan(withSofa.layerWidthCqw);

  // Resizing/orienting the viewport keeps the canvas fitted to the placed extents.
  await page.setViewportSize({ width: 844, height: 390 });
  await expect
    .poll(async () => (await roomCanvasExtents(page, ['rug', 'wardrobe', 'sofa', 'trampoline'])).layerWidthCqw)
    .toBeLessThan(withTrampoline.layerWidthCqw - 5);
  await assertFits(['rug', 'wardrobe', 'sofa', 'trampoline']);
  await page.setViewportSize(PHONE_VIEWPORT);
  await expect
    .poll(async () => (await roomCanvasExtents(page, ['rug', 'wardrobe', 'sofa', 'trampoline'])).layerWidthCqw)
    .toBeCloseTo(withTrampoline.layerWidthCqw, 0);

  // Resetting purchases shrinks the Room back to the one-viewport starter size.
  await page.goto('/?debug');
  await expect(page.getByTestId('debug-reset-purchases')).toBeVisible();
  await page.getByTestId('debug-reset-purchases').click();
  await expect(page.getByTestId('placed-sofa')).toBeHidden();
  await expect(page.getByTestId('placed-trampoline')).toBeHidden();
  // Hide the debug menu so the Room returns to the standard phone height.
  await page.getByTestId('debug-hide').click();
  await waitForRoomImages(page);
  const reset = await assertFits(['rug', 'wardrobe']);
  expect(reset.layerLeftCqw).toBeCloseTo(-50, 1);
  expect(reset.layerRightCqw).toBeCloseTo(starter.layerRightCqw, 1);
  expect(reset.layerWidthCqw).toBeCloseTo(starter.layerWidthCqw, 1);
  const resetMetrics = await roomLayoutMetrics(page);
  expect(Math.abs(resetMetrics.panX)).toBeGreaterThan(0);
  expect(resetMetrics.hatchScreenFraction).toBeGreaterThan(0.15);
  expect(resetMetrics.hatchScreenFraction).toBeLessThan(0.25);
});

const PARTIAL_PLACED_SETS = [
  { name: 'left-side items only', placed: ['rug', 'wardrobe', 'trampoline', 'swing'], left: true },
  { name: 'right-side item only', placed: ['rug', 'wardrobe', 'sofa'], left: false },
];

for (const partial of PARTIAL_PLACED_SETS) {
  test(`a partial seeded Room shrinks to its own extents (${partial.name})`, async ({ page }) => {
    await page.setViewportSize(PHONE_VIEWPORT);
    await startWithSave(page, (save) => {
      save.ownedItems = partial.placed.filter((id) => id !== 'rug' && id !== 'wardrobe');
      save.placedFurniture = [...partial.placed];
    });
    await waitForRoomImages(page);
    const extents = await roomCanvasExtents(page, partial.placed);
    const minLeft = Math.min(...extents.boxes.map((box) => box.leftCqw));
    const maxRight = Math.max(...extents.boxes.map((box) => box.rightCqw));
    expect(extents.layerWidthCqw).toBeGreaterThanOrEqual(99.5);
    expect(minLeft - extents.layerLeftCqw).toBeGreaterThanOrEqual(1.5);
    expect(extents.layerRightCqw - maxRight).toBeGreaterThanOrEqual(1.5);
    const expectedLeft = Math.min(-50, minLeft - 2);
    const expectedRight = Math.max(50, maxRight + 2);
    expect(extents.layerLeftCqw).toBeCloseTo(expectedLeft, 1);
    expect(extents.layerRightCqw).toBeCloseTo(expectedRight, 1);
    expect(extents.layerWidthCqw).toBeCloseTo(expectedRight - expectedLeft, 1);
    if (partial.left) {
      expect(extents.layerLeftCqw).toBeLessThan(-100);
      expect(extents.layerRightCqw).toBeCloseTo(
        extents.boxes.find((box) => box.id === 'wardrobe')!.rightCqw + 2,
        0,
      );
    } else {
      expect(extents.layerLeftCqw).toBeCloseTo(-50, 0);
      expect(extents.layerRightCqw).toBeGreaterThan(100);
    }
  });
}

test('panning reaches every placed item and clamps at the dynamic bounds', async ({ page }) => {
  await page.setViewportSize(PHONE_VIEWPORT);
  await startWithSave(page, (save) => {
    save.ownedItems = ['sofa', 'trampoline', 'swing', 'makeup-mirror'];
    save.placedFurniture = [...ALL_PLACED_IDS];
  });
  await waitForRoomImages(page);

  const initial = await roomLayoutMetrics(page);
  const maxPanPx = (initial.layerWidthCqw / 100 - 1) * initial.viewportWidth;
  expect(maxPanPx).toBeGreaterThan(100);

  await dragRoomBackground(page, -4000);
  expect((await roomLayoutMetrics(page)).panX).toBeCloseTo(0, 0);
  await dragRoomBackground(page, 4000);
  expect((await roomLayoutMetrics(page)).panX).toBeCloseTo(maxPanPx, 0);

  for (const id of ALL_PLACED_IDS) {
    const targetX = id === 'rug' ? RUG_PLACEMENT.x : catalogPlacement(id).x;
    await panRoomToCqw(page, targetX);
    const visible = await page.evaluate((id) => {
      const viewport = document.querySelector<HTMLElement>('#room')!.getBoundingClientRect();
      const selector =
        id === 'rug'
          ? '[data-testid="placed-rug"]'
          : `[data-testid="placed-${id}"]`;
      const box = document.querySelector<HTMLElement>(selector)!.getBoundingClientRect();
      return {
        left: box.left,
        right: box.right,
        viewportLeft: viewport.left,
        viewportRight: viewport.right,
      };
    }, id);
    expect(visible.left, `${id} left`).toBeGreaterThanOrEqual(visible.viewportLeft - 1);
    expect(visible.right, `${id} right`).toBeLessThanOrEqual(visible.viewportRight + 1);
  }
});

test('buying every Room Item keeps offsets stable and keeps a hatchling on the hatch center', async ({ page }) => {
  await page.setViewportSize(PHONE_VIEWPORT);
  await startWithSave(page, (save) => {
    const pet = startingPet(save);
    pet.stage = 'hatchling';
    pet.name = 'Mimi';
    pet.babyFeedTarget = 2;
    pet.babyFeedsDone = 0;
    pet.babyPromptDue = false;
    save.coins = 20;
  });
  await expect(page.getByTestId('hatchling')).toBeVisible();
  await waitForRoomImages(page);

  const baseline = await roomLayoutMetrics(page);
  const framedHatchFraction = baseline.hatchScreenFraction;
  expect(framedHatchFraction).toBeGreaterThan(0.15);
  expect(framedHatchFraction).toBeLessThan(0.25);
  const offsets: Record<string, number> = {
    rug: baseline.rug!.offsetCqw,
    wardrobe: baseline.wardrobe!.offsetCqw,
  };
  const centers: Record<string, number> = {
    rug: baseline.rug!.centerX,
    wardrobe: baseline.wardrobe!.centerX,
  };

  for (const id of ['sofa', 'trampoline', 'swing', 'makeup-mirror'] as const) {
    await page.getByTestId('open-catalog').click();
    await page.getByTestId(`catalog-action-${id}`).click();
    await page.getByTestId('leave-catalog').click();
    await expect(page.getByTestId(`placed-${id}`)).toBeVisible();
    await waitForRoomImages(page);
    const metrics = await roomLayoutMetrics(page);
    // Buying the Makeup Mirror intentionally changes the opening framing to
    // include the mirror's footprint, which shifts the pan; re-anchor the
    // expected hatch fraction and all screen centers before the stability checks.
    if (id === 'makeup-mirror') {
      expect(metrics.hatchScreenFraction).toBeGreaterThan(0.15);
      expect(metrics.hatchScreenFraction).toBeLessThan(0.25);
      for (const prevId of Object.keys(centers)) {
        const current = metrics[prevId as keyof typeof metrics] as { centerX: number };
        centers[prevId] = current.centerX;
      }
    } else {
      expect(metrics.hatchScreenFraction).toBeCloseTo(framedHatchFraction, 2);
    }
    offsets[id] = metrics[id]!.offsetCqw;
    centers[id] = metrics[id]!.centerX;
    for (const [prevId, offset] of Object.entries(offsets)) {
      const current = metrics[prevId as keyof typeof metrics] as { offsetCqw: number; centerX: number };
      expect(current.offsetCqw, `${prevId} offset after buying ${id}`).toBeCloseTo(offset, 1);
      expect(current.centerX, `${prevId} center after buying ${id}`).toBeCloseTo(centers[prevId], 0);
    }
    expect(offsets[id]).toBeCloseTo(catalogPlacement(id).x, 0);
  }

  // Reloading with the mirror placed includes it in the opening-view framing,
  // so the hatch center shifts from the mirror-less opening fraction while every
  // placed offset stays stable.
  await page.reload();
  await expect(page.getByTestId('hatchling')).toBeVisible();
  await waitForRoomImages(page);
  await expect
    .poll(async () => (await roomLayoutMetrics(page)).hatchScreenFraction)
    .toBeGreaterThan(framedHatchFraction + 0.1);
  const reloaded = await roomLayoutMetrics(page);
  expect(reloaded.hatchScreenFraction).toBeLessThan(0.8);
  for (const [id, offset] of Object.entries(offsets)) {
    expect((reloaded[id as keyof typeof reloaded] as { offsetCqw: number }).offsetCqw, id).toBeCloseTo(offset, 1);
  }

  // Resizing keeps the reloaded opening-view hatch center and every offset.
  await page.setViewportSize(DESKTOP_VIEWPORT);
  await expect
    .poll(async () => (await roomLayoutMetrics(page)).layerWidthCqw)
    .toBeLessThan(reloaded.layerWidthCqw - 5);
  const resized = await roomLayoutMetrics(page);
  expect(resized.hatchScreenFraction).toBeCloseTo(reloaded.hatchScreenFraction, 2);
  for (const [id, offset] of Object.entries(offsets)) {
    expect((resized[id as keyof typeof resized] as { offsetCqw: number }).offsetCqw, id).toBeCloseTo(offset, 1);
  }
});

test('the Room background covers the full expanded canvas on phone and desktop, wider than one tile on desktop', async ({ page }) => {
  await page.setViewportSize(PHONE_VIEWPORT);
  await startWithSave(page, (save) => {
    save.ownedItems = ['sofa', 'trampoline', 'swing', 'makeup-mirror'];
    save.placedFurniture = [...ALL_PLACED_IDS];
  });
  await waitForRoomImages(page);

  const assertCovered = async (expectWiderThanTile: boolean) => {
    for (const dx of [-4000, 4000]) {
      await dragRoomBackground(page, dx);
      const probe = await probeRoom(page, ALL_PLACED_IDS);
      expect(probe.canvasLeft).toBeLessThanOrEqual(probe.viewportLeft + 1);
      expect(probe.canvasRight).toBeGreaterThanOrEqual(probe.viewportRight - 1);
      expect(probe.canvasWidth).toBeGreaterThanOrEqual(probe.viewportWidth - 1);
      if (expectWiderThanTile) {
        // The 1200×600 room tile repeats horizontally at full canvas height,
        // so one tile is twice the rendered canvas height wide.
        expect(probe.canvasWidth).toBeGreaterThan(probe.canvasHeight * 2);
      }
    }
  };

  const phone = await probeRoom(page, ALL_PLACED_IDS);
  expect(phone.canvasWidth).toBeGreaterThan(phone.viewportWidth * 1.5);
  await assertCovered(false);

  await page.setViewportSize(DESKTOP_VIEWPORT);
  await expect
    .poll(async () => {
      const probe = await probeRoom(page, ALL_PLACED_IDS);
      return probe.canvasWidth > probe.canvasHeight * 2;
    })
    .toBe(true);
  await assertCovered(true);
});

const NON_OVERLAP_VIEWPORTS = [
  { name: 'desktop', width: 1280, height: 720 },
  { name: 'small portrait phone', width: 375, height: 667 },
  { name: 'compact portrait phone', width: 360, height: 640 },
  { name: 'short portrait phone', width: 390, height: 600 },
  { name: 'landscape phone below the desktop breakpoint', width: 667, height: 375 },
  { name: 'wide landscape phone below the desktop breakpoint', width: 719, height: 400 },
  { name: 'rotated phone above the desktop breakpoint', width: 844, height: 390 },
  { name: 'portrait phone again', width: 390, height: 844 },
];

test('all configured placed objects stay non-overlapping across viewport sizes and after resize', async ({ page }) => {
  await page.setViewportSize(PHONE_VIEWPORT);
  await startWithSave(page, (save) => {
    save.ownedItems = ['sofa', 'trampoline', 'swing', 'makeup-mirror'];
    save.placedFurniture = [...ALL_PLACED_IDS];
  });
  await waitForRoomImages(page);
  expect(await layoutViolations(page, ALL_PLACED_IDS)).toEqual([]);
  const initialProbe = await probeRoom(page, ALL_PLACED_IDS);
  const initialMirror = initialProbe.boxes['makeup-mirror']!;
  expect(toCqw(initialMirror.right, initialProbe)).toBeLessThan(0);

  for (const viewport of NON_OVERLAP_VIEWPORTS) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await waitForLayoutFrames(page);
    await expect
      .poll(async () => layoutViolations(page, ALL_PLACED_IDS), {
        message: `non-overlap at ${viewport.name} (${viewport.width}x${viewport.height})`,
      })
      .toEqual([]);
    const probe = await probeRoom(page, ALL_PLACED_IDS);
    const mirrorBox = probe.boxes['makeup-mirror']!;
    expect(
      toCqw(mirrorBox.right, probe),
      `mirror should sit left of the Hatch Center at ${viewport.name}`,
    ).toBeLessThan(0);
  }

  await page.reload();
  await waitForRoomImages(page);
  expect(await layoutViolations(page, ALL_PLACED_IDS)).toEqual([]);
});

const NON_OVERLAP_SUBSETS: { name: string; placed: string[] }[] = [
  { name: 'starter only', placed: ['rug', 'wardrobe'] },
  { name: 'with sofa', placed: ['rug', 'wardrobe', 'sofa'] },
  { name: 'with trampoline', placed: ['rug', 'wardrobe', 'trampoline'] },
  { name: 'with swing', placed: ['rug', 'wardrobe', 'swing'] },
  { name: 'with sofa and swing', placed: ['rug', 'wardrobe', 'sofa', 'swing'] },
];

for (const subset of NON_OVERLAP_SUBSETS) {
  test(`placed objects do not overlap at phone and desktop sizes (${subset.name})`, async ({ page }) => {
    await page.setViewportSize(PHONE_VIEWPORT);
    await startWithSave(page, (save) => {
      save.ownedItems = subset.placed.filter((id) => id !== 'rug' && id !== 'wardrobe');
      save.placedFurniture = [...subset.placed];
    });
    await waitForRoomImages(page);
    expect(await layoutViolations(page, subset.placed)).toEqual([]);

    await page.setViewportSize(DESKTOP_VIEWPORT);
    await waitForLayoutFrames(page);
    await expect
      .poll(async () => layoutViolations(page, subset.placed))
      .toEqual([]);

    await page.setViewportSize(PHONE_VIEWPORT);
    await waitForLayoutFrames(page);
    await expect
      .poll(async () => layoutViolations(page, subset.placed))
      .toEqual([]);
  });
}

test('opening Settings during a scan stops the camera and resets the scanner controls', async ({
  page,
}) => {
  await page.addInitScript(() => {
    let stops = 0;
    (window as unknown as { __scannerStops: () => number }).__scannerStops = () => stops;
    const fakeTrack = {
      stop() {
        stops += 1;
      },
    };
    MediaStream.prototype.getTracks = () => [fakeTrack as unknown as MediaStreamTrack];
    Object.defineProperty(window, 'BarcodeDetector', { configurable: true, value: undefined });
    HTMLMediaElement.prototype.play = () => Promise.resolve();
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: {
        getUserMedia: async () => new MediaStream(),
      },
    });
  });
  await startWithSave(page, (save) => {
    growPet(save, { position: { x: -20, y: 82 } });
    addSecondPet(save, { stage: 'grown', position: { x: 20, y: 82 } });
  });

  await openExchangeSettings(page);
  await page.getByTestId('exchange-send-action').click();
  await page.getByTestId('exchange-pet').first().click();
  await page.getByTestId('exchange-scan').click();
  await expect(page.getByTestId('exchange-scanner')).toBeVisible();
  await expect(page.getByTestId('exchange-scan')).toBeHidden();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          (document.querySelector('[data-testid="exchange-scanner-video"]') as HTMLVideoElement)
            ?.srcObject !== null,
      ),
    )
    .toBe(true);

  // Opening Settings from the HUD releases the active camera and resets the
  // scan controls underneath, so closing Settings returns to a usable screen.
  await page.getByTestId('open-settings').click();
  await expect(page.getByTestId('settings-overlay')).toBeVisible();
  await expect(page.getByTestId('exchange-scanner')).toHaveCount(0);
  await page.getByTestId('leave-settings').click();
  await expect(page.getByTestId('exchange-scan')).toBeVisible();
  await expect(page.getByTestId('exchange-scanner')).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { __scannerStops: () => number }).__scannerStops())).toBe(1);

  // Scanning again still works after the external stop.
  await page.getByTestId('exchange-scan').click();
  await expect(page.getByTestId('exchange-scanner')).toBeVisible();
  await page.getByTestId('exchange-scan-stop').click();
  await expect(page.getByTestId('exchange-scanner')).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { __scannerStops: () => number }).__scannerStops())).toBe(2);

  // Backing out of an active Receive scan to Settings also releases the camera.
  await page.getByTestId('leave-exchange').click();
  await expect(page.getByTestId('exchange-pet')).toHaveCount(2);
  await page.getByTestId('leave-exchange').click();
  await expect(page.getByTestId('settings-overlay')).toBeVisible();
  await page.getByTestId('exchange-receive-action').click();
  await page.getByTestId('exchange-scan').click();
  await expect(page.getByTestId('exchange-scanner')).toBeVisible();
  await page.getByTestId('leave-exchange').click();
  await expect(page.getByTestId('settings-overlay')).toBeVisible();
  await expect(page.getByTestId('exchange-scanner')).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { __scannerStops: () => number }).__scannerStops())).toBe(3);
});

test('the exchange scanner explains camera failures and keeps code entry functional but hidden', async ({
  page,
}) => {
  await page.addInitScript(() => {
    let mode: 'missing' | 'denied' = 'missing';
    (window as unknown as { __setCameraMode: (next: 'missing' | 'denied') => void }).__setCameraMode =
      (next) => {
        mode = next;
      };
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      get() {
        if (mode === 'missing') return undefined;
        return {
          getUserMedia: () =>
            Promise.reject(Object.assign(new Error('denied'), { name: 'NotAllowedError' })),
        };
      },
    });
  });
  await startWithSave(page, (save) => {
    growPet(save, { position: { x: -20, y: 82 } });
    addSecondPet(save, { stage: 'grown', position: { x: 20, y: 82 } });
  });

  await openExchangeSettings(page);
  await page.getByTestId('exchange-send-action').click();
  await page.getByTestId('exchange-pet').first().click();
  await expect(page.getByTestId('exchange-scan')).toBeVisible();
  await expect(page.getByTestId('exchange-thankyou-input')).toBeHidden();
  await expect(page.getByTestId('exchange-redeem')).toBeHidden();

  await page.getByTestId('exchange-scan').click();
  await expect(page.getByTestId('exchange-scanner-error')).toHaveText(
    'Auf diesem Gerät gibt es keine Kamera.',
  );
  // The hidden code-entry form keeps working after the camera failure.
  await enterCode(page, 'exchange-thankyou-input', 'exchange-redeem', 'NOPE');
  await expect(page.getByTestId('exchange-error')).toHaveText(
    'Dieser Dankeschön-Code passt nicht.',
  );
  await expect(page.getByTestId('exchange-thankyou-input')).toBeHidden();

  await page.evaluate(() => {
    (window as unknown as { __setCameraMode: (next: 'missing' | 'denied') => void }).__setCameraMode(
      'denied',
    );
  });
  await page.getByTestId('exchange-scan').click();
  await expect(page.getByTestId('exchange-scanner-error')).toHaveText(
    'Die Kamera ist nicht erlaubt.',
  );
  await expect(page.getByTestId('exchange-thankyou-input')).toBeHidden();
});

test('a Pet Exchange sends a Grown Pet between two devices with codes', async ({ browser }) => {
  const baseURL = test.info().project.use.baseURL;
  const contextA = await browser.newContext({ baseURL });
  const contextB = await browser.newContext({ baseURL });
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();
  try {
    await routeConfig(pageA, freezePets);
    await routeConfig(pageB, freezePets);

    // Sender A: a grown kitten with outfits and a capybara Hatchling (never sendable).
    await startWithSave(pageA, (save) => {
      const pets = save.pets as SavedPet[];
      const kitten = pets[0];
      kitten.definitionId = 'kitten';
      kitten.stage = 'grown';
      kitten.name = 'mimi';
      kitten.coat = { palette: 'ginger', pattern: 'tabby', fur: 'smoke', belly: 'cream', markings: 'tuxedo' };
      kitten.position = { x: -20, y: 82 };
      kitten.ownedOutfits = ['sunglasses-cool'];
      kitten.equippedOutfits = ['sunglasses-cool'];
      pets.push({
        ...kitten,
        id: 'pet-2',
        definitionId: 'capybara',
        name: 'mocha',
        coat: { palette: 'golden', pattern: 'plain', fur: 'golden', belly: 'golden', markings: 'golden' },
        stage: 'hatchling',
        position: { x: 20, y: 82 },
        babyFeedTarget: 2,
        babyFeedsDone: 0,
        babyPromptDue: false,
        ownedOutfits: [],
        equippedOutfits: [],
      });
      save.coins = 4;
    });

    // Receiver B: one grown reindeer; its UI is switched to English.
    await startWithSave(pageB, (save) => {
      const pets = save.pets as SavedPet[];
      pets[0] = {
        ...pets[0],
        definitionId: 'reindeer',
        name: 'maple',
        coat: { palette: 'fawn', pattern: 'plain', fur: 'fawn', belly: 'fawn', markings: 'fawn' },
        stage: 'grown',
        position: { x: 0, y: 80 },
        ownedOutfits: [],
        equippedOutfits: [],
      };
      save.coins = 2;
    });
    await switchLanguage(pageB, 'en');

    // Settings shows the Send and Receive actions directly; the old Pet Exchange
    // menu button and secondary selection dialog are gone.
    await openExchangeSettings(pageA);
    await expect(pageA.getByTestId('exchange-send-action')).toHaveText('Haustier versenden');
    await expect(pageA.getByTestId('exchange-receive-action')).toHaveText('Haustier empfangen');
    await expect(pageA.getByTestId('open-exchange')).toHaveCount(0);
    await pageA.getByTestId('exchange-send-action').click();
    await expect(pageA.getByTestId('leave-exchange')).toBeVisible();
    await expect(pageA.locator('#room .dialog-title')).toHaveText('Haustier versenden');
    await expect(pageA.getByTestId('leave-exchange')).toHaveAttribute(
      'aria-label',
      'Zurück zu den Einstellungen',
    );

    // Send lists only the eligible Grown Pet; the Hatchling is not listed.
    const petButtons = pageA.getByTestId('exchange-pet');
    await expect(petButtons).toHaveCount(1);
    await expect(petButtons).toHaveAttribute('data-pet', 'kitten');
    await expect(petButtons).toContainText('Mimi');
    // The chooser shows the Pet itself with its Coat.
    const chooserAvatar = petButtons.getByTestId('exchange-pet-avatar');
    await expect(chooserAvatar.locator('svg')).toHaveCount(1);
    await expect(chooserAvatar).toHaveAttribute('data-palette', 'ginger');
    await expect(chooserAvatar).toHaveAttribute('data-pattern', 'tabby');
    // The removed grown-only label and back-to-choices button are gone.
    await expect(pageA.locator('.exchange-content')).not.toContainText(
      'Nur ausgewachsene Haustiere können reisen.',
    );
    await expect(pageA.getByTestId('exchange-menu')).toHaveCount(0);
    await expect(pageA.getByRole('button', { name: 'Zurück zur Auswahl' })).toHaveCount(0);

    // Top-left back from the chooser returns to Settings; reopening Send works.
    await pageA.getByTestId('leave-exchange').click();
    await expect(pageA.getByTestId('settings-overlay')).toBeVisible();
    await expect(pageA.getByTestId('exchange-send-action')).toBeFocused();
    await pageA.getByTestId('exchange-send-action').click();
    await petButtons.click();

    // Top-left back from the code screen returns to the chooser, not Settings.
    await expect(pageA.locator('#room .dialog-title')).toHaveText('Haustier versenden');
    await expect(pageA.getByTestId('leave-exchange')).toHaveAttribute(
      'aria-label',
      'Zurück zur Haustierauswahl',
    );
    await pageA.getByTestId('leave-exchange').click();
    await expect(pageA.getByTestId('exchange-pet')).toHaveCount(1);
    await expect(pageA.getByTestId('leave-exchange')).toHaveAttribute(
      'aria-label',
      'Zurück zu den Einstellungen',
    );
    await petButtons.click();

    const exchangeQr = pageA.getByTestId('exchange-qr');
    await expect(exchangeQr.locator('svg')).toHaveCount(1);
    const exchangeCode = (await exchangeQr.getAttribute('data-code'))!;
    await expect(exchangeCode).toMatch(/^[0-9A-Z]{5}(-[0-9A-Z]{5}){4}$/);
    await expect(exchangeQr).toHaveAttribute('data-code', exchangeCode);
    // The code text box was removed from the code screens.
    await expect(pageA.getByTestId('exchange-code')).toHaveCount(0);
    await expect(pageA.locator('.exchange-code-text')).toHaveCount(0);
    const exchangeLink = await pageA.evaluate(
      (code) => `${location.origin}${location.pathname}?exchange=${code}`,
      exchangeCode,
    );
    await expect(exchangeQr).toHaveAttribute('data-url', exchangeLink);
    await expect(pageA.getByTestId('exchange-scan')).toBeVisible();
    await expect(pageA.getByTestId('exchange-thankyou-input')).toBeHidden();
    await expect(pageA.getByTestId('exchange-redeem')).toBeHidden();

    // Receiver B has only one Pet: Send explains why it cannot be sent.
    await openExchangeSettings(pageB);
    await expect(pageB.getByTestId('exchange-send-action')).toHaveText('Send a pet');
    await expect(pageB.getByTestId('exchange-receive-action')).toHaveText('Receive a pet');
    await pageB.getByTestId('exchange-send-action').click();
    await expect(pageB.locator('#room .dialog-title')).toHaveText('Send a pet');
    await expect(pageB.getByTestId('exchange-empty')).toHaveText(
      'You need at least two pets to send one. At least one always stays with you.',
    );
    await expect(pageB.getByTestId('exchange-pet')).toHaveCount(0);

    // Top-left back returns to Settings; Receive opens directly from there.
    await pageB.getByTestId('leave-exchange').click();
    await expect(pageB.getByTestId('settings-overlay')).toBeVisible();
    await expect(pageB.getByTestId('exchange-send-action')).toBeFocused();
    await pageB.getByTestId('exchange-receive-action').click();
    await expect(pageB.locator('#room .dialog-title')).toHaveText('Receive a pet');
    await expect(pageB.getByTestId('leave-exchange')).toHaveAttribute(
      'aria-label',
      'Back to settings',
    );
    await expect(pageB.getByTestId('exchange-menu')).toHaveCount(0);

    // Receiver B mistypes the code first: rejected without changing state.
    await expect(pageB.getByTestId('exchange-scan')).toBeVisible();
    await expect(pageB.getByTestId('exchange-code-input')).toBeHidden();
    await expect(pageB.getByTestId('exchange-receive')).toBeHidden();
    const typo = `${exchangeCode.slice(0, -1)}${exchangeCode.endsWith('0') ? '1' : '0'}`;
    await enterCode(pageB, 'exchange-code-input', 'exchange-receive', typo);
    await expect(pageB.getByTestId('exchange-error')).toHaveText('That code is not valid.');
    expect((await savedGame(pageB)).pets.map((pet) => pet.definitionId)).toEqual(['reindeer']);

    // Unknown Pet Definitions and future code versions show their own messages.
    await enterCode(
      pageB,
      'exchange-code-input',
      'exchange-receive',
      craftExchangeCode({ petIndex: 99 }),
    );
    await expect(pageB.getByTestId('exchange-error')).toHaveText(
      'This pet is not known in this version of the game.',
    );
    await enterCode(
      pageB,
      'exchange-code-input',
      'exchange-receive',
      craftExchangeCode({ version: 2 }),
    );
    await expect(pageB.getByTestId('exchange-error')).toHaveText(
      'This code needs a newer version of the game.',
    );
    expect((await savedGame(pageB)).pets.map((pet) => pet.definitionId)).toEqual(['reindeer']);

    // Lowercase code input is accepted; the Pet arrives at the Hatch Center.
    await enterCode(pageB, 'exchange-code-input', 'exchange-receive', exchangeCode.toLowerCase());
    await expect(pageB.getByTestId('exchange-arrived')).toHaveText('Mimi arrived!');
    const thankYouQr = pageB.getByTestId('exchange-thankyou-qr');
    await expect(thankYouQr.locator('svg')).toHaveCount(1);
    await expect(thankYouQr).toHaveAttribute('data-code', exchangeCode);
    await expect(pageB.getByTestId('exchange-thankyou-code')).toHaveCount(0);
    await expect(pageB.locator('.exchange-code-text')).toHaveCount(0);
    const thankYouCode = (await thankYouQr.getAttribute('data-code'))!;
    expect(thankYouCode).toBe(exchangeCode);

    const receivedSave = await savedGame(pageB);
    expect(receivedSave.version).toBe(9);
    expect(receivedSave.coins).toBe(2);
    const receivedPet = receivedSave.pets.find((pet) => pet.definitionId === 'kitten')!;
    expect(receivedPet).toMatchObject({
      definitionId: 'kitten',
      name: 'mimi',
      coat: { palette: 'ginger', pattern: 'tabby', fur: 'smoke', belly: 'cream', markings: 'tuxedo' },
      stage: 'grown',
      ownedOutfits: [],
      equippedOutfits: [],
    });
    // The arrival spot is on the Hatch Center's vertical axis; the Room's
    // walkable floor may clamp the y 60 start spot onto the floor.
    expect(receivedPet.position.x).toBeCloseTo(0, 5);
    expect(receivedPet.position.y).toBeGreaterThanOrEqual(60);
    expect(receivedPet.position.y).toBeLessThanOrEqual(92);

    // Top-left back from the received screen returns to Settings, where the
    // arriving Grown Pet stands in the Room underneath once Settings closes.
    await expect(pageB.getByTestId('leave-exchange')).toHaveAttribute(
      'aria-label',
      'Back to settings',
    );
    await pageB.getByTestId('leave-exchange').click();
    await expect(pageB.getByTestId('settings-overlay')).toBeVisible();
    await expect(pageB.getByTestId('exchange-receive-action')).toBeFocused();
    await pageB.getByTestId('leave-settings').click();
    await expect(pageB.getByTestId('leave-exchange')).toHaveCount(0);
    const arrived = pageB.locator('[data-testid="pet"][data-pet="kitten"]');
    await expect(arrived).toBeVisible();
    await expect(arrived).toHaveAttribute('data-palette', 'ginger');
    await expect(arrived).toHaveAttribute('data-pattern', 'tabby');
    await expect(arrived.locator('.pet-overlay-sunglasses-cool')).toHaveCount(0);
    const arrivedPosition = await pageB.evaluate(() => {
      const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
      return helpers.petRoomPosition('kitten');
    });
    expect(arrivedPosition.xCqw).toBeCloseTo(0, 1);
    // The saved arrival spot is y 60; the Room clamps a Grown Pet onto the walkable floor.
    expect(arrivedPosition.yPercent).toBeGreaterThanOrEqual(70 - 0.1);
    expect(arrivedPosition.yPercent).toBeLessThanOrEqual(92 + 0.1);
    await openCloset(pageB);
    await expect(pageB.locator('.dialog-title')).toHaveText('Mimi');
    await pageB.getByTestId('leave-closet').click();

    // Receiving the same code again succeeds: the reusable code creates a duplicate Pet.
    await openExchangeSettings(pageB);
    await pageB.getByTestId('exchange-receive-action').click();
    await enterCode(pageB, 'exchange-code-input', 'exchange-receive', exchangeCode);
    await expect(pageB.getByTestId('exchange-arrived')).toHaveText('Mimi arrived!');
    await expect.poll(async () => (await savedGame(pageB)).pets.length).toBe(3);
    expect((await savedGame(pageB)).pets.map((pet) => pet.definitionId)).toEqual([
      'reindeer',
      'kitten',
      'kitten',
    ]);
    await pageB.getByTestId('leave-exchange').click();
    await expect(pageB.getByTestId('settings-overlay')).toBeVisible();
    await pageB.getByTestId('leave-settings').click();

    // Sender A mistypes the Thank-you Code: nothing changes.
    await enterCode(pageA, 'exchange-thankyou-input', 'exchange-redeem', typo);
    await expect(pageA.getByTestId('exchange-error')).toHaveText(
      'Dieser Dankeschön-Code passt nicht.',
    );
    expect((await savedGame(pageA)).pets.map((pet) => pet.definitionId)).toEqual(['kitten', 'capybara']);
    expect((await savedGame(pageA)).coins).toBe(4);

    // Redeeming removes the Pet and adds the 3-Coin bonus.
    await enterCode(pageA, 'exchange-thankyou-input', 'exchange-redeem', thankYouCode.toLowerCase());
    await expect(pageA.getByTestId('exchange-notice')).toContainText('Mimi');
    await expect(pageA.getByTestId('exchange-notice')).toContainText('3');
    await expect(pageA.locator('.coins')).toHaveText('🪙 7');
    await expect(pageA.getByTestId('exchange-pet')).toHaveCount(0);
    const sentSave = await savedGame(pageA);
    expect(sentSave.coins).toBe(7);
    expect(sentSave.pets.map((pet) => pet.definitionId)).toEqual(['capybara']);

    // Both saves persist after a reload.
    await pageA.reload();
    await expect(pageA.locator('.coins')).toHaveText('🪙 7');
    await expect(pageA.locator('[data-testid="pet"][data-pet="kitten"]')).toHaveCount(0);
    await expect(pageA.getByTestId('hatchling')).toHaveAttribute('data-pet', 'capybara');
    await pageB.reload();
    await expect(pageB.locator('[data-testid="pet"][data-pet="kitten"]')).toHaveCount(2);
    await openCloset(pageB);
    await expect(pageB.locator('.dialog-title')).toHaveText('Mimi');
    await pageB.getByTestId('leave-closet').click();
    await expect(pageB.locator('.coins')).toHaveText('🪙 2');
  } finally {
    await contextA.close();
    await contextB.close();
  }
});

test('an Exchange Code QR link opens the game and receives the Grown Pet directly', async ({
  browser,
}) => {
  const baseURL = test.info().project.use.baseURL;
  const contextA = await browser.newContext({ baseURL });
  const contextB = await browser.newContext({ baseURL });
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();
  try {
    await routeConfig(pageA, freezePets);
    await routeConfig(pageB, freezePets);

    // Sender A: a grown kitten to send plus a second grown Pet to keep it sendable.
    await startWithSave(pageA, (save) => {
      const pets = save.pets as SavedPet[];
      const kitten = pets[0];
      kitten.definitionId = 'kitten';
      kitten.stage = 'grown';
      kitten.name = 'mimi';
      kitten.coat = { palette: 'ginger', pattern: 'tabby', fur: 'ginger', belly: 'ginger', markings: 'ginger' };
      kitten.position = { x: -20, y: 82 };
      pets.push({
        ...kitten,
        id: 'pet-2',
        definitionId: 'capybara',
        name: 'mocha',
        coat: { palette: 'golden', pattern: 'plain', fur: 'golden', belly: 'golden', markings: 'golden' },
        stage: 'grown',
        position: { x: 20, y: 82 },
        ownedOutfits: [],
        equippedOutfits: [],
      });
    });

    // Receiver B: an existing save with a different grown Pet.
    await startWithSave(pageB, (save) => {
      const pets = save.pets as SavedPet[];
      pets[0] = {
        ...pets[0],
        definitionId: 'reindeer',
        name: 'maple',
        coat: { palette: 'fawn', pattern: 'plain', fur: 'fawn', belly: 'fawn', markings: 'fawn' },
        stage: 'grown',
        position: { x: 0, y: 80 },
        ownedOutfits: [],
        equippedOutfits: [],
      };
    });

    await openExchangeSettings(pageA);
    await pageA.getByTestId('exchange-send-action').click();
    await pageA.getByTestId('exchange-pet').first().click();
    const exchangeQr = pageA.getByTestId('exchange-qr');
    const exchangeCode = (await exchangeQr.getAttribute('data-code'))!;
    const expectedUrl = await pageA.evaluate(
      (code) => `${location.origin}${location.pathname}?exchange=${code}`,
      exchangeCode,
    );
    await expect(exchangeQr).toHaveAttribute('data-url', expectedUrl);

    // A normal QR scanner opens the link in the receiver's browser.
    await pageB.goto(expectedUrl);
    await expect(pageB.getByTestId('exchange-arrived')).toHaveText('Mimi ist angekommen!');
    await expect(pageB.getByTestId('exchange-thankyou-qr')).toHaveAttribute(
      'data-code',
      exchangeCode,
    );
    // A link-opened exchange screen's top-left back button closes to the Room.
    await expect(pageB.getByTestId('leave-exchange')).toHaveAttribute(
      'aria-label',
      'Zurück zum Zimmer',
    );
    expect(new URL(pageB.url()).searchParams.has('exchange')).toBe(false);

    const receivedSave = await savedGame(pageB);
    const receivedPet = receivedSave.pets.find((pet) => pet.definitionId === 'kitten')!;
    expect(receivedPet).toMatchObject({
      definitionId: 'kitten',
      name: 'mimi',
      coat: { palette: 'ginger', pattern: 'tabby', fur: 'ginger', belly: 'ginger', markings: 'ginger' },
      stage: 'grown',
      ownedOutfits: [],
      equippedOutfits: [],
    });

    // Done shows the received Grown Pet in the Room; a reload keeps it.
    await pageB.getByTestId('exchange-done').click();
    const arrived = pageB.locator('[data-testid="pet"][data-pet="kitten"]');
    await expect(arrived).toBeVisible();
    await expect(arrived).toHaveAttribute('data-palette', 'ginger');
    await expect(arrived).toHaveAttribute('data-pattern', 'tabby');
    await pageB.reload();
    await expect(pageB.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
    await expect(pageB.getByTestId('leave-exchange')).toHaveCount(0);

    // Reopening the same link receives another independent copy of the Pet.
    await pageB.goto(expectedUrl);
    await expect(pageB.getByTestId('exchange-arrived')).toHaveText('Mimi ist angekommen!');
    await expect.poll(async () => (await savedGame(pageB)).pets.length).toBe(3);
    expect((await savedGame(pageB)).pets.map((pet) => pet.definitionId)).toEqual([
      'reindeer',
      'kitten',
      'kitten',
    ]);
    // Its top-left back button closes the link-opened exchange to the Room.
    await pageB.getByTestId('leave-exchange').click();
    await expect(pageB.getByTestId('leave-exchange')).toHaveCount(0);
    await expect(pageB.getByTestId('settings-overlay')).toHaveCount(0);
    await expect(pageB.locator('[data-testid="pet"][data-pet="kitten"]')).toHaveCount(2);
  } finally {
    await contextA.close();
    await contextB.close();
  }
});

test('a v4 save migrates Pet positions to center-relative v6 coordinates in the browser', async ({ page }) => {
  await page.setViewportSize(PHONE_VIEWPORT);
  await routeConfig(page, freezePets);
  await startWithSave(page, (save) => {
    save.version = 4;
    delete save.nextPetId;
    const template = startingPet(save);
    const starterDefId = template.definitionId;
    const otherDefId = gameConfig.pets.list.find(
      (definition) => definition.id !== starterDefId,
    )!.id;
    const { definitionId: _definitionId, ...legacyPet } = template;
    const starter = {
      ...legacyPet,
      id: starterDefId,
      stage: 'grown' as const,
      name: 'Mimi',
      position: { x: 40, y: 80 },
    };
    const eggPet = {
      ...legacyPet,
      id: otherDefId,
      name: '',
      stage: 'egg' as const,
      position: { x: 50, y: 60 },
      ownedOutfits: [],
      equippedOutfits: [],
    };
    save.pets = [starter, eggPet];
  });
  await expect(page.getByTestId('egg')).toBeVisible();
  await waitForRoomImages(page);

  await expect
    .poll(async () =>
      page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').version, SAVE_KEY),
    )
    .toBe(9);
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
  expect(saved.pets).toHaveLength(2);
  expect(saved.pets[0].name).toBe('mimi');
  expect(saved.pets[1].name).toBe('');
  expect(saved.pets[0].position.x).toBeCloseTo(-30, 5);
  expect(saved.pets[0].position.y).toBe(80);
  expect(saved.pets[1].position.x).toBeCloseTo(0, 5);
  // The v4 → v5 step drew one valid Coat per Pet from its definition.
  expect(saved.pets[0].definitionId).toBe('kitten');
  expect(saved.pets[1].definitionId).not.toBe('kitten');
  const kittenDef = gameConfig.pets.list.find(
    (definition) => definition.id === saved.pets[0].definitionId,
  )!;
  expect(kittenDef.palettes).toContain(saved.pets[0].coat.palette);
  expect(kittenDef.patterns).toContain(saved.pets[0].coat.pattern);
  expect(saved.pets[0].coat.fur).toBe(saved.pets[0].coat.palette);
  expect(saved.pets[0].coat.belly).toBe(saved.pets[0].coat.palette);
  expect(saved.pets[0].coat.markings).toBe(saved.pets[0].coat.palette);
  const otherDef = gameConfig.pets.list.find(
    (definition) => definition.id === saved.pets[1].definitionId,
  )!;
  expect(otherDef.palettes).toContain(saved.pets[1].coat.palette);
  expect(otherDef.patterns).toContain(saved.pets[1].coat.pattern);
  expect(saved.pets[1].coat.fur).toBe(saved.pets[1].coat.palette);
  expect(saved.pets[1].coat.belly).toBe(saved.pets[1].coat.palette);
  expect(saved.pets[1].coat.markings).toBe(saved.pets[1].coat.palette);

  const rendered = await page.evaluate(() => {
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    const petId = document.querySelector<HTMLElement>('[data-testid="pet"]')!.dataset.pet!;
    return helpers.petRoomPosition(petId);
  });
  expect(rendered.xCqw).toBeCloseTo(-30, 1);
  expect(rendered.yPercent).toBeCloseTo(80, 1);
});

test('a v5 Coat save keeps its coat and migrates Pet positions to center-relative v6', async ({ page }) => {
  await page.setViewportSize(PHONE_VIEWPORT);
  await routeConfig(page, freezePets);
  await startWithSave(page, (save) => {
    save.version = 5;
    delete save.nextPetId;
    const template = startingPet(save);
    const { definitionId, ...legacyPet } = template;
    save.pets = [
      {
        ...legacyPet,
        id: definitionId,
        stage: 'grown',
        name: 'Mimi',
        position: { x: 40, y: 80 },
        coat: { palette: 'ginger', pattern: 'socks' },
      },
    ];
  });
  await expect(page.getByTestId('pet')).toBeVisible();
  await waitForRoomImages(page);

  await expect
    .poll(async () =>
      page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}').version, SAVE_KEY),
    )
    .toBe(9);
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
  expect(saved.pets[0].name).toBe('mimi');
  expect(saved.pets[0].position.x).toBeCloseTo(-30, 5);
  expect(saved.pets[0].position.y).toBe(80);
  expect(saved.pets[0].coat).toEqual({
    palette: 'ginger',
    pattern: 'socks',
    fur: 'ginger',
    belly: 'ginger',
    markings: 'ginger',
  });

  const rendered = await page.evaluate(() => {
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    return helpers.petRoomPosition('kitten');
  });
  expect(rendered.xCqw).toBeCloseTo(-30, 1);
  expect(rendered.yPercent).toBeCloseTo(80, 1);
});

test('a restored out-of-bounds Pet is clamped into the dynamic Room walkable bounds', async ({ page }) => {
  await page.setViewportSize(PHONE_VIEWPORT);
  await routeConfig(page, freezePets);
  await startWithSave(page, (save) => {
    save.ownedItems = ['sofa', 'trampoline', 'swing', 'makeup-mirror'];
    save.placedFurniture = [...ALL_PLACED_IDS];
    const template = startingPet(save);
    const defs = gameConfig.pets.list;
    const farRight = {
      ...template,
      id: 'pet-1',
      definitionId: defs[0].id,
      name: 'right',
      stage: 'grown',
      position: { x: 500, y: 100 },
      ownedOutfits: [],
      equippedOutfits: [],
    };
    const farLeft = {
      ...template,
      id: 'pet-2',
      definitionId: defs[1].id,
      name: 'left',
      stage: 'grown',
      position: { x: -500, y: 100 },
      ownedOutfits: [],
      equippedOutfits: [],
    };
    const anchorEgg = {
      ...template,
      id: 'pet-3',
      definitionId: defs[2].id,
      name: '',
      stage: 'egg',
      position: { x: 0, y: 60 },
      ownedOutfits: [],
      equippedOutfits: [],
    };
    save.pets = [farRight, farLeft, anchorEgg];
  });
  await expect(page.getByTestId('egg')).toBeVisible();
  await waitForRoomImages(page);

  const metrics = await roomLayoutMetrics(page);
  const petWidthCqw = await page.evaluate(() => {
    const viewport = document.querySelector<HTMLElement>('#room')!.getBoundingClientRect();
    const pet = document.querySelector<HTMLElement>('[data-testid="pet"]')!.getBoundingClientRect();
    return (pet.width / viewport.width) * 100;
  });
  const expectedMinX = metrics.layerLeftCqw + petWidthCqw / 2;
  const expectedMaxX = metrics.layerRightCqw - petWidthCqw / 2;
  expect(expectedMaxX).toBeGreaterThan(50);

  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
  const right = saved.pets.find((pet: SavedPet) => pet.name === 'right') as SavedPet;
  const left = saved.pets.find((pet: SavedPet) => pet.name === 'left') as SavedPet;
  expect(right.position.x).toBeCloseTo(expectedMaxX, 1);
  expect(right.position.y).toBe(92);
  expect(left.position.x).toBeCloseTo(expectedMinX, 1);
  expect(left.position.y).toBe(92);
});

test('the Room shows decorative edge indicators at its left and right canvas borders', async ({ page }) => {
  await page.setViewportSize(PHONE_VIEWPORT);
  await startFresh(page);
  await expect(page.getByTestId('egg')).toBeVisible();
  await waitForRoomImages(page);

  const canvas = page.getByTestId('room-canvas');
  const left = canvas.getByTestId('room-edge-left');
  const right = canvas.getByTestId('room-edge-right');
  await expect(left).toBeVisible();
  await expect(right).toBeVisible();

  const boxes = await measureRoomEdgeIndicators(page);
  expectIndicatorsOnCanvasBorders(boxes);
  expect(boxes.left.width).toBeGreaterThan(0);
  expect(boxes.left.height).toBeGreaterThan(0);
  expect(boxes.right.width).toBeGreaterThan(0);
  expect(boxes.right.height).toBeGreaterThan(0);

  // Decorative markers: inert to pointer input and hidden from assistive tech.
  for (const indicator of [left, right]) {
    await expect(indicator).toHaveAttribute('aria-hidden', 'true');
    expect(await indicator.evaluate((el) => getComputedStyle(el).pointerEvents)).toBe('none');
  }
});

test('the Room edge indicators pan with the Room and mark the visible canvas end', async ({ page }) => {
  await page.setViewportSize(PHONE_VIEWPORT);
  await startWithSave(page, (save) => {
    save.ownedItems = ['sofa', 'trampoline'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'trampoline'];
  });
  await expect(page.getByTestId('egg')).toBeVisible();
  await waitForRoomImages(page);

  // The placed items make the Room wider than the viewport. The opening view
  // frames the hatch anchor and Wardrobe, so both border indicators sit off-screen.
  const start = await measureRoomEdgeIndicators(page);
  const viewport = start.viewport;
  expect(start.canvas.width).toBeGreaterThan(viewport.width + 50);
  expect(start.canvas.x).toBeLessThan(viewport.x);
  expect(start.canvas.x + start.canvas.width).toBeGreaterThan(viewport.x + viewport.width);
  expect(start.left.x + start.left.width).toBeLessThan(viewport.x);
  expect(start.right.x).toBeGreaterThan(viewport.x + viewport.width);
  expectIndicatorsOnCanvasBorders(start);

  // Panning to the left end brings the left border indicator into view at the
  // viewport's left edge, while the right indicator stays off-screen.
  await dragRoomBackground(page, -3000);
  const leftEnd = await measureRoomEdgeIndicators(page);
  expect(leftEnd.canvas.x).toBeCloseTo(viewport.x, 0);
  expect(leftEnd.left.x).toBeCloseTo(viewport.x, 0);
  expect(leftEnd.right.x).toBeGreaterThan(viewport.x + viewport.width);
  expectIndicatorsOnCanvasBorders(leftEnd);

  // Panning to the right end brings the right border indicator into view at the
  // viewport's right edge, while the left indicator moves off-screen with the canvas.
  await dragRoomBackground(page, 3000);
  const rightEnd = await measureRoomEdgeIndicators(page);
  expect(rightEnd.canvas.x).toBeLessThan(leftEnd.canvas.x - 20);
  expect(rightEnd.right.x + rightEnd.right.width).toBeCloseTo(viewport.x + viewport.width, 0);
  expect(rightEnd.left.x + rightEnd.left.width).toBeLessThan(viewport.x);
  expectIndicatorsOnCanvasBorders(rightEnd);

  // Both indicators shift by the same offset as the canvas (they pan with the
  // Room rather than staying fixed to the viewport).
  expect(rightEnd.left.x - leftEnd.left.x).toBeCloseTo(rightEnd.canvas.x - leftEnd.canvas.x, 0);
  expect(rightEnd.right.x - leftEnd.right.x).toBeCloseTo(rightEnd.canvas.x - leftEnd.canvas.x, 0);

  // Panning back to the left end restores the left indicator at the viewport edge.
  await dragRoomBackground(page, -3000);
  const back = await measureRoomEdgeIndicators(page);
  expect(back.canvas.x).toBeCloseTo(leftEnd.canvas.x, 0);
  expect(back.left.x).toBeCloseTo(viewport.x, 0);
  expect(back.right.x).toBeGreaterThan(viewport.x + viewport.width);
  expectIndicatorsOnCanvasBorders(back);
});

// ---------------------------------------------------------------------------
// Whistle and Pet Call
// ---------------------------------------------------------------------------

const WHISTLE_VIEWPORTS = [
  { name: 'phone', viewport: PHONE_VIEWPORT },
  { name: 'desktop', viewport: DESKTOP_VIEWPORT },
] as const;

function petSizeForViewport(viewport: { width: number }): number {
  return viewport.width >= 720 ? 22 : DEFAULT_PET_SIZE_CQW;
}

function rectsOverlap(
  a: { x: number; y: number; width: number; height: number },
  b: { left: number; top: number; right: number; bottom: number },
  tolerance = 0.5,
): boolean {
  return (
    Math.min(a.x + a.width, b.right) - Math.max(a.x, b.left) > tolerance &&
    Math.min(a.y + a.height, b.bottom) - Math.max(a.y, b.top) > tolerance
  );
}

for (const { name, viewport } of WHISTLE_VIEWPORTS) {
  test(`the Whistle control sits fixed at the bottom-right of the Room without starting panning (${name})`, async ({ page }) => {
    await startFrozenRoom(page, viewport, (save) => {
      growPet(save, { position: { x: 0, y: 84 } });
      addSecondPet(save, {
        stage: 'hatchling',
        name: 'Mocha',
        position: { x: 20, y: 60 },
      });
      save.ownedItems = ['sofa', 'swing'];
      save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'swing'];
    });
    const whistle = page.getByTestId('open-whistle');
    await expect(whistle).toBeVisible();
    expect(await whistle.evaluate((el) => el.tagName)).toBe('BUTTON');
    await expect(whistle).toHaveAttribute('type', 'button');
    await expect(whistle).toHaveAttribute('aria-label', 'Pfeife');
    await expect(whistle).toHaveAttribute('title', 'Pfeife');
    await expect(whistle).toHaveAttribute('aria-haspopup', 'dialog');

    await whistle.focus();
    await expect(whistle).toBeFocused();

    const icon = whistle.locator('img');
    await expect(icon).toHaveAttribute('src', 'assets/icons/whistle.svg');
    expect(
      await icon.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0),
    ).toBe(true);

    const style = await whistle.evaluate((el) => {
      const computed = getComputedStyle(el);
      return {
        borderRadius: computed.borderRadius,
        boxShadow: computed.boxShadow,
      };
    });
    expect(style.borderRadius).toContain('50%');
    expect(style.boxShadow).not.toBe('none');

    const roomBox = (await page.locator('#room').boundingBox())!;
    const box = (await whistle.boundingBox())!;
    expect(box.x).toBeGreaterThan(roomBox.x + roomBox.width * 0.75);
    expect(box.y).toBeGreaterThan(roomBox.y + roomBox.height * 0.75);
    expect(box.x + box.width).toBeLessThanOrEqual(roomBox.x + roomBox.width + 0.5);
    expect(box.y + box.height).toBeLessThanOrEqual(roomBox.y + roomBox.height + 0.5);

    // The whistle paints above the Room artwork.
    expect(
      await page.evaluate(({ x, y }) => {
        const hit = document.elementFromPoint(x, y);
        return Boolean(hit?.closest('[data-testid="open-whistle"]'));
      }, { x: box.x + box.width / 2, y: box.y + box.height / 2 }),
    ).toBe(true);

    // It never overlaps the snack box or any other fixed control.
    await page.getByTestId('toggle-prompts').click();
    await expect(page.locator('.prompt-card').first()).toBeVisible();
    const fixedRects = await page.evaluate(() =>
      [
        '[data-testid="snack-box"]',
        '[data-testid="bottle"]',
        '[data-testid="open-minigame"]',
        '[data-testid="open-catalog"]',
        '[data-testid="toggle-prompts"]',
        '.prompt-card',
      ].flatMap((selector) =>
        [...document.querySelectorAll<HTMLElement>(selector)].map((el) => {
          const rect = el.getBoundingClientRect();
          return {
            selector,
            left: rect.left,
            top: rect.top,
            right: rect.right,
            bottom: rect.bottom,
          };
        }),
      ),
    );
    expect(fixedRects.length).toBeGreaterThan(4);
    for (const rect of fixedRects) {
      expect(rectsOverlap(box, rect), `whistle overlaps ${rect.selector}`).toBe(false);
    }

    // The control does not pan with the Room and keeps its viewport position.
    const pan = await panRoomWithMouse(page, 100);
    expect(translateX(pan.after)).toBeCloseTo(translateX(pan.before) - 100, 0);
    const panBeforeWhistle = await roomTranslateX(page);
    const boxAfterPan = (await whistle.boundingBox())!;
    expect(boxAfterPan.x).toBeCloseTo(box.x, 1);
    expect(boxAfterPan.y).toBeCloseTo(box.y, 1);

    // Pressing inside the right edge zone never starts panning or edge autoscroll;
    // the chooser opens on click after the press ends, never on pointerdown.
    await page.mouse.move(boxAfterPan.x + boxAfterPan.width - 4, boxAfterPan.y + boxAfterPan.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(300);
    await expect(page.getByTestId('leave-whistle')).toHaveCount(0);
    expect(await roomTranslateX(page)).toBeCloseTo(panBeforeWhistle, 0);
    await page.mouse.up();
    await expect(page.getByTestId('leave-whistle')).toBeVisible();
    await page.getByTestId('leave-whistle').click();
    await expect(whistle).toBeVisible();
    expect(await roomTranslateX(page)).toBeCloseTo(panBeforeWhistle, 0);
  });
}

for (const { name, viewport } of WHISTLE_VIEWPORTS) {
  test(`the Whistle is hidden with only an egg or a Hatchling and appears once a Pet is grown (${name})`, async ({ page }) => {
  await page.setViewportSize(viewport);
  await startFresh(page);
  await expect(page.getByTestId('egg')).toBeVisible();
  await expect(page.getByTestId('open-whistle')).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId('egg')).toBeVisible();
  await expect(page.getByTestId('open-whistle')).toHaveCount(0);

  await startWithSave(page, (save) => {
    const pet = startingPet(save);
    pet.stage = 'hatchling';
    pet.name = 'mimi';
    pet.babyFeedTarget = 2;
    pet.babyFeedsDone = 0;
    pet.babyPromptDue = true;
  });
  await expect(page.getByTestId('hatchling')).toBeVisible();
  await expect(page.getByTestId('open-whistle')).toHaveCount(0);

  await feedHatchling(page, 2);
  await expect(page.getByTestId('open-whistle')).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('open-whistle')).toBeVisible();
  });
}

async function openWhistleChooser(page: Page): Promise<void> {
  await page.getByTestId('open-whistle').click();
  await expect(page.getByTestId('leave-whistle')).toBeVisible();
}

async function petPosition(
  page: Page,
  petId: string,
  byPetId = false,
): Promise<{ xCqw: number; yPercent: number }> {
  return page.evaluate(
    ({ petId, byPetId }) => {
      const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
      return helpers.petRoomPosition(petId, byPetId);
    },
    { petId, byPetId },
  );
}

async function petPositionByPetId(
  page: Page,
  petId: string,
): Promise<{ xCqw: number; yPercent: number }> {
  return petPosition(page, petId, true);
}

async function seedWhistlePets(
  page: Page,
  viewport: { width: number; height: number },
): Promise<void> {
  await page.setViewportSize(viewport);
  await routeConfig(page, freezePets);
  await startWithSave(page, (save) => {
    const pets = save.pets as SavedPet[];
    const base = growPet(save, {
      definitionId: 'kitten',
      name: 'mimi',
      coat: { palette: 'ginger', pattern: 'tabby', fur: 'ginger', belly: 'ginger', markings: 'ginger' },
      position: { x: 0, y: 82 },
    });
    pets.push({
      ...base,
      id: 'pet-2',
      definitionId: 'capybara',
      name: 'mocha',
      stage: 'hatchling',
      coat: { palette: 'golden', pattern: 'mottled', fur: 'golden', belly: 'golden', markings: 'golden' },
      position: { x: 0, y: 60 },
      babyFeedTarget: 2,
      babyFeedsDone: 0,
      babyPromptDue: true,
      ownedOutfits: [],
      equippedOutfits: [],
    });
    pets.push({
      ...base,
      id: 'pet-3',
      definitionId: 'reindeer',
      name: 'maple',
      stage: 'grown',
      coat: { palette: 'fawn', pattern: 'dappled', fur: 'fawn', belly: 'fawn', markings: 'fawn' },
      position: { x: 12, y: 84 },
      ownedOutfits: [],
      equippedOutfits: [],
    });
    pets.push({
      ...base,
      id: 'pet-4',
      definitionId: 'zebra',
      name: 'ziggy',
      stage: 'grown',
      coat: { palette: 'snow', pattern: 'stripes', fur: 'snow', belly: 'snow', markings: 'snow' },
      position: { x: -12, y: 80 },
      ownedOutfits: [],
      equippedOutfits: [],
    });
  });
}

for (const { name, viewport } of WHISTLE_VIEWPORTS) {
  test(`the Whistle chooser shares the dialog layout and lists Grown Pets in acquisition order (${name})`, async ({ page }) => {
    await seedWhistlePets(page, viewport);
    const room = page.locator('#room');
    const roomBox = (await room.boundingBox())!;
    const panBefore = await roomTranslateX(page);

    await page.getByTestId('open-whistle').focus();
    await page.keyboard.press('Enter');
    const back = page.getByTestId('leave-whistle');
    await expect(back).toBeVisible();
    await expect(page.getByTestId('open-whistle')).toHaveCount(0);

    // Shared dialog layout: icon-only back button top-left, title, sparkles.
    await expect(back).toHaveText('');
    await expect(back).toHaveAttribute('aria-label', 'Zurück zum Zimmer');
    await expect(back).toHaveAttribute('title', 'Zurück zum Zimmer');
    const backIcon = back.locator('img');
    await expect(backIcon).toHaveAttribute('src', 'assets/icons/arrow-left.svg');
    expect(
      await backIcon.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0),
    ).toBe(true);
    const backBox = (await back.boundingBox())!;
    expect(backBox.x).toBeGreaterThanOrEqual(roomBox.x);
    expect(backBox.y).toBeGreaterThanOrEqual(roomBox.y);
    expect(backBox.x).toBeLessThan(roomBox.x + roomBox.width / 4);
    expect(backBox.y).toBeLessThan(roomBox.y + roomBox.height / 4);

    const heading = room.getByRole('heading', { name: 'Haustier rufen' });
    await expect(heading).toBeVisible();
    const headingBox = (await heading.boundingBox())!;
    expect(headingBox.x).toBeGreaterThanOrEqual(backBox.x + backBox.width);
    expect(Math.abs(headingBox.y + headingBox.height / 2 - (backBox.y + backBox.height / 2))).toBeLessThan(8);

    const decorations = room.getByTestId('dialog-decorations');
    await expect(decorations).toBeVisible();
    await expect(decorations).toHaveAttribute('aria-hidden', 'true');
    expect((await decorations.textContent())?.trim().length).toBeGreaterThan(0);

    // Every Grown Pet in acquisition order, never eggs or Hatchlings.
    const options = page.getByTestId('whistle-pet');
    await expect(options).toHaveCount(3);
    expect(
      await options.evaluateAll((els) => els.map((el) => el.getAttribute('data-pet'))),
    ).toEqual(['kitten', 'reindeer', 'zebra']);
    expect(await options.evaluateAll((els) => els.every((el) => el.tagName === 'BUTTON'))).toBe(true);
    await expect(page.locator('[data-testid="whistle-pet"][data-pet="capybara"]')).toHaveCount(0);

    // Full-width clickable picture options.
    for (const option of await options.all()) {
      const widths = await option.evaluate((el) => ({
        option: el.getBoundingClientRect().width,
        list: el.parentElement!.getBoundingClientRect().width,
      }));
      expect(widths.option).toBeCloseTo(widths.list, 0);
    }

    const kittenOption = page.locator('[data-testid="whistle-pet"][data-pet="kitten"]');
    await expect(kittenOption).toContainText('Mimi');
    await expect(kittenOption).toContainText('Kätzchen');
    await expect(kittenOption).toHaveAccessibleName(/Mimi.*Kätzchen/);
    await kittenOption.focus();
    await expect(kittenOption).toBeFocused();
    await back.focus();
    await expect(back).toBeFocused();
    const kittenCoat = await renderedCoatState(
      page,
      '[data-testid="whistle-pet"][data-pet="kitten"] .pet',
    );
    expect(kittenCoat.hasInlineSvg).toBe(true);
    expect(kittenCoat.palette).toBe('ginger');
    expect(kittenCoat.pattern).toBe('tabby');
    expect(kittenCoat.visiblePatterns).toContain('tabby');
    expect(kittenCoat.customProperties.furMid).not.toBe('');
    expect(
      await kittenOption.locator('.pet').evaluate((el) => {
        const face = el.querySelector<SVGGElement>('.face-neutral');
        return {
          expression: (el as HTMLElement).dataset.expression,
          faceVisible: face !== null && getComputedStyle(face).display !== 'none',
        };
      }),
    ).toEqual({ expression: 'neutral', faceVisible: true });

    const reindeerOption = page.locator('[data-testid="whistle-pet"][data-pet="reindeer"]');
    await expect(reindeerOption).toContainText('Maple');
    await expect(reindeerOption).toContainText('Rentier');
    const reindeerCoat = await renderedCoatState(
      page,
      '[data-testid="whistle-pet"][data-pet="reindeer"] .pet',
    );
    expect(reindeerCoat.palette).toBe('fawn');
    expect(reindeerCoat.pattern).toBe('dappled');
    expect(reindeerCoat.visiblePatterns).toContain('dappled');

    const zebraOption = page.locator('[data-testid="whistle-pet"][data-pet="zebra"]');
    await expect(zebraOption).toContainText('Ziggy');
    await expect(zebraOption).toContainText('Zebra');

    // Back closes to the same Room without moving any Pet or changing the pan.
    await back.click();
    await expect(page.getByTestId('leave-whistle')).toHaveCount(0);
    await expect(page.getByTestId('open-whistle')).toBeVisible();
    expect(await roomTranslateX(page)).toBeCloseTo(panBefore, 1);

    // English localization for the control, chooser title, back button, and species.
    await switchLanguage(page, 'en');
    await expect(page.getByTestId('open-whistle')).toHaveAttribute('aria-label', 'Whistle');
    await expect(page.getByTestId('open-whistle')).toHaveAttribute('title', 'Whistle');
    await openWhistleChooser(page);
    await expect(page.getByTestId('leave-whistle')).toHaveAttribute('aria-label', 'Back to room');
    await expect(page.getByTestId('leave-whistle')).toHaveAttribute('title', 'Back to room');
    await expect(room.getByRole('heading', { name: 'Call a pet' })).toBeVisible();
    await expect(kittenOption).toContainText('Kitten');
    await expect(reindeerOption).toContainText('Reindeer');
    await expect(zebraOption).toContainText('Zebra');
    await page.getByTestId('leave-whistle').click();
    await expect(page.getByTestId('open-whistle')).toBeVisible();
  });
}

for (const { name, viewport } of WHISTLE_VIEWPORTS) {
  test(`the Whistle chooser back button returns to the same Room without calling a Pet (${name})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await routeConfig(page, (config) => {
      config.pet.autonomousInteractionChance = 0;
      config.pet.snackCravingChance = 0;
      config.pet.itemDesireChance = 0;
    });
    await page.addInitScript(() => {
      Math.random = () => 0.5;
    });
    const petSizeCqw = petSizeForViewport(viewport);
    const layout = calculateRoomLayout(gameConfig, gameConfig.starterFurniture, petSizeCqw);
    const midX = (layout.bounds.minX + layout.bounds.maxX) / 2;
    const midY = (layout.bounds.minY + layout.bounds.maxY) / 2;
    await startWithSave(page, (save) => {
      growPet(save, {
        definitionId: 'kitten',
        coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
        position: { x: midX, y: midY },
      });
    });
    await waitForRoomImages(page);
    const before = await petPosition(page, 'kitten');
    const panBefore = await roomTranslateX(page);

    await openWhistleChooser(page);
    await page.getByTestId('leave-whistle').click();
    await expect(page.getByTestId('leave-whistle')).toHaveCount(0);
    await expect(page.getByTestId('open-whistle')).toBeVisible();
    await page.waitForTimeout(400);
    const after = await petPosition(page, 'kitten');
    expect(after.xCqw).toBeCloseTo(before.xCqw, 1);
    expect(after.yPercent).toBeCloseTo(before.yPercent, 1);
    expect(await roomTranslateX(page)).toBeCloseTo(panBefore, 1);
  });
}

test('real touch taps on the Whistle, its back button, and a Pet option do not ghost-tap another control', async ({
  page,
  context,
}) => {
  await page.setViewportSize(PHONE_VIEWPORT);
  await routeConfig(page, freezePets);
  await startWithSave(page, (save) => {
    growPet(save, {
      definitionId: 'kitten',
      coat: { palette: 'ginger', pattern: 'tabby', fur: 'ginger', belly: 'ginger', markings: 'ginger' },
      position: { x: 0, y: 82 },
    });
  });

  await touchTap(page, context, 'open-whistle');
  await page.waitForTimeout(150);
  await expect(page.getByTestId('leave-whistle')).toBeVisible();
  await expect(page.getByTestId('open-whistle')).toHaveCount(0);
  for (const testId of ['leave-minigame', 'leave-catalog', 'leave-closet', 'leave-exchange']) {
    await expect(page.getByTestId(testId)).toHaveCount(0);
  }

  await touchTap(page, context, 'leave-whistle');
  await page.waitForTimeout(150);
  await expect(page.getByTestId('leave-whistle')).toHaveCount(0);
  await expect(page.getByTestId('open-whistle')).toBeVisible();
  for (const testId of ['leave-minigame', 'leave-catalog', 'leave-closet', 'leave-exchange']) {
    await expect(page.getByTestId(testId)).toHaveCount(0);
  }

  await touchTap(page, context, 'open-whistle');
  await page.waitForTimeout(150);
  await expect(page.getByTestId('leave-whistle')).toBeVisible();
  await touchTap(page, context, 'whistle-pet');
  await page.waitForTimeout(150);
  await expect(page.getByTestId('leave-whistle')).toHaveCount(0);
  await expect(page.getByTestId('open-whistle')).toBeVisible();
  for (const testId of [
    'leave-minigame',
    'leave-catalog',
    'leave-closet',
    'leave-exchange',
    'leave-settings',
  ]) {
    await expect(page.getByTestId(testId)).toHaveCount(0);
  }
});

async function callPetViaWhistle(page: Page, petId: string): Promise<void> {
  await openWhistleChooser(page);
  await page.locator(`[data-testid="whistle-pet"][data-pet="${petId}"]`).click();
  await expect(page.getByTestId('leave-whistle')).toHaveCount(0);
  await expect(page.getByTestId('open-whistle')).toBeVisible();
}

async function visibleViewportCenterCqw(page: Page): Promise<number> {
  return page.evaluate(() => {
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    const room = document.querySelector<HTMLElement>('#room')!.getBoundingClientRect();
    return ((room.left + room.width / 2 - helpers.hatchCenterX()) / room.width) * 100;
  });
}

function midFloorPosition(
  placed: string[],
  viewport: { width: number },
): { x: number; y: number } {
  const layout = calculateRoomLayout(gameConfig, placed, petSizeForViewport(viewport));
  return {
    x: (layout.bounds.minX + layout.bounds.maxX) / 2,
    y: (layout.bounds.minY + layout.bounds.maxY) / 2,
  };
}

interface CallRoomOptions {
  random?: number;
  placed?: string[];
  configure?: (config: Config) => void;
  seed: (save: Record<string, unknown>, placed: string[]) => void;
}

async function startCallRoom(
  page: Page,
  viewport: { width: number; height: number },
  options: CallRoomOptions,
): Promise<void> {
  await page.setViewportSize(viewport);
  await routeConfig(page, (config) => {
    config.pet.autonomousInteractionChance = 0;
    config.pet.snackCravingChance = 0;
    config.pet.itemDesireChance = 0;
    options.configure?.(config);
  });
  const random = options.random ?? 0.5;
  await page.addInitScript((value) => {
    Math.random = () => value;
  }, random);
  const placed = options.placed ?? [...gameConfig.starterFurniture];
  await startWithSave(page, (save) => {
    (save as { ownedItems: string[] }).ownedItems = placed.filter(
      (id) => id !== 'rug' && id !== 'wardrobe' && id !== 'window',
    );
    (save as { placedFurniture: string[] }).placedFurniture = [...placed];
    options.seed(save, placed);
  });
}

for (const { name, viewport } of WHISTLE_VIEWPORTS) {
  test(`calling a visible Grown Pet walks it to the viewport centre at wander speed, keeps its drawn floor height, and resumes wandering (${name})`, async ({
    page,
  }) => {
    const placed = [...gameConfig.starterFurniture, 'sofa'];
    const layout = calculateRoomLayout(gameConfig, placed, petSizeForViewport(viewport));
    const mid = { x: layout.bounds.minX, y: layout.bounds.minY };
    await startCallRoom(page, viewport, {
      placed,
      random: 0,
      seed: (save) => {
        growPet(save, {
          definitionId: 'kitten',
          name: 'mimi',
          coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
          position: mid,
        });
        addSecondPet(save, {
          coat: { palette: 'golden', pattern: 'plain', fur: 'golden', belly: 'golden', markings: 'golden' },
          position: mid,
        });
      },
    });
    const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
    const other = page.locator('[data-testid="pet"][data-pet="capybara"]');
    await expect(kitten).toBeVisible();
    await expect(other).toBeVisible();
    await waitForRoomImages(page);

    const start = await petPosition(page, 'kitten');
    const callY = layout.bounds.minY + 0 * (layout.bounds.maxY - layout.bounds.minY);
    const expectedCentre = await visibleViewportCenterCqw(page);
    expect(Math.abs(expectedCentre - start.xCqw)).toBeGreaterThan(5);
    const panBefore = await roomTranslateX(page);
    const direction = expectedCentre > start.xCqw ? 'right' : 'left';

    await installCallProbe(page, 'kitten');
    await callPetViaWhistle(page, 'kitten');
    await page.mouse.move(5, 5);
    await expect(kitten).toHaveAttribute('data-walking', 'true');
    await expect(kitten).toHaveAttribute('data-facing', direction);

    // The Pet wrapper's CSS left/top transition trails the engine state, so
    // the rendered approach settles a couple of cqw short of the centre.
    await waitForCallProbeTrace(page, expectedCentre, {
      near: 3,
      away: 4,
      timeout: 12000,
    });
    const { trace } = await readCallProbe(page);
    expect(trace.length).toBeGreaterThan(10);
    const nearIndex = trace.findIndex(
      (point) => Math.abs(point.x - expectedCentre) < 3,
    );
    expect(nearIndex).toBeGreaterThan(1);
    const ys = trace.slice(0, nearIndex + 1).map((point) => point.y);
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(0.5);
    expect(Math.min(...ys)).toBeCloseTo(callY, 0);
    const speeds: number[] = [];
    for (let index = 1; index <= nearIndex; index++) {
      const dt = (trace[index].t - trace[index - 1].t) / 1000;
      if (dt <= 0.001) continue;
      const dx = Math.abs(trace[index].x - trace[index - 1].x);
      if (dx > 0.001) speeds.push(dx / dt);
    }
    speeds.sort((a, b) => a - b);
    const medianSpeed = speeds[Math.floor(speeds.length / 2)];
    expect(medianSpeed).toBeGreaterThan(gameConfig.pet.wanderSpeed * 0.8);
    expect(medianSpeed).toBeLessThan(gameConfig.pet.wanderSpeed * 1.2);

    expect(await roomTranslateX(page)).toBeCloseTo(panBefore, 1);
    const otherAfter = await petPosition(page, 'capybara');
    expect(otherAfter.xCqw).toBeCloseTo(mid.x, 0);
    expect(otherAfter.yPercent).toBeCloseTo(mid.y, 0);
  });
}

for (const { name, viewport } of WHISTLE_VIEWPORTS) {
  test(`calling a Pet that is partially visible at the viewport edge does not move it before it walks in (${name})`, async ({
    page,
  }) => {
    const placed = [...gameConfig.starterFurniture];
    const layout = calculateRoomLayout(gameConfig, placed, petSizeForViewport(viewport));
    const edgeX = -25;
    const random =
      (edgeX - layout.bounds.minX) / (layout.bounds.maxX - layout.bounds.minX);
    const edgeY =
      layout.bounds.minY + random * (layout.bounds.maxY - layout.bounds.minY);
    await startCallRoom(page, viewport, {
      placed,
      random,
      seed: (save) => {
        growPet(save, {
          definitionId: 'kitten',
          name: 'mimi',
          coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
          position: { x: edgeX, y: edgeY },
        });
      },
    });
    await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
    await waitForRoomImages(page);
    const before = await petPosition(page, 'kitten');
    expect(before.xCqw).toBeCloseTo(edgeX, 0);
    const expectedCentre = await visibleViewportCenterCqw(page);
    expect(expectedCentre).toBeGreaterThan(edgeX + 5);

    await callPetViaWhistle(page, 'kitten');
    await page.mouse.move(5, 5);
    const justAfter = await petPosition(page, 'kitten');
    expect(Math.abs(justAfter.xCqw - edgeX)).toBeLessThan(1.5);
    expect(justAfter.yPercent).toBeCloseTo(edgeY, 0);
    await expect
      .poll(async () => (await petPosition(page, 'kitten')).xCqw, { timeout: 4000 })
      .toBeGreaterThan(edgeX + 2);
    expect((await petPosition(page, 'kitten')).yPercent).toBeCloseTo(edgeY, 0);
  });
}

for (const { name, viewport } of WHISTLE_VIEWPORTS) {
  test(`calling a Pet busy with a Room Item interaction ends the interaction without satisfying its Desire or completing a prompt (${name})`, async ({
    page,
  }) => {
    const placed = [...gameConfig.starterFurniture, 'trampoline'];
    await startCallRoom(page, viewport, {
      placed,
      random: 0,
      configure: (config) => {
        config.pet.wanderSpeed = 15;
        config.pet.autonomousInteractionChance = 1;
        config.pet.itemDesireChance = 1;
        config.pet.snackCravingChance = 0;
        config.pet.itemDesireCooldownSeconds = 0.1;
        config.pet.snackCravingCooldownSeconds = 0.1;
        config.pet.itemDesireSeconds = 60;
        config.pet.interactionSeconds = 30;
        config.pet.expressionCooldownSeconds = 60;
        config.pet.happyChance = 0;
      },
      seed: (save) => {
        growPet(save, {
          definitionId: 'kitten',
          name: 'mimi',
          coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
          position: { x: -75, y: 75 },
        });
        save.coins = 7;
        save.cookies = 4;
      },
    });
    const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
    await expect(kitten).toBeVisible();
    await expect(kitten).toHaveAttribute('data-interaction', 'trampoline', {
      timeout: 5000,
    });
    const desire = page.getByTestId('pet-desire');
    await expect(desire).toBeVisible();
    await expect(desire.locator('img')).toHaveAttribute('src', 'assets/items/trampoline.svg');
    await expect(kitten).toHaveAttribute('data-expression', 'neutral');

    await page.getByTestId('toggle-prompts').click();
    await expect(page.getByTestId('prompt-card-try-trampoline')).toBeVisible();
    await expect(page.getByTestId('prompt-card-try-trampoline-done')).toHaveCount(0);
    await panRoomToCqw(page, -60);
    await waitForRoomImages(page);
    const expectedCentre = await visibleViewportCenterCqw(page);
    const beforeCall = await petPosition(page, 'kitten');

    await callPetViaWhistle(page, 'kitten');
    await page.mouse.move(5, 5);
    await expect(kitten).not.toHaveAttribute('data-interaction', /.*/);
    await page.waitForTimeout(400);
    await expect(kitten).not.toHaveAttribute('data-interaction', /.*/);
    await expect(desire).toBeVisible();
    await expect(desire.locator('img')).toHaveAttribute('src', 'assets/items/trampoline.svg');
    await expect(kitten).toHaveAttribute('data-expression', 'neutral');
    await expect(page.getByTestId('pet-hearts')).toHaveCount(0);
    await expect(page.locator('.coins')).toHaveText('🪙 7');
    await expect(page.getByTestId('cookie-indicator')).toHaveText('🍪 4');
    await expect(page.getByTestId('prompt-card-try-trampoline')).toBeVisible();
    await expect(page.getByTestId('prompt-card-try-trampoline-done')).toHaveCount(0);

    await expect
      .poll(
        async () =>
          Math.abs((await petPosition(page, 'kitten')).xCqw - expectedCentre),
        { timeout: 5000 },
      )
      .toBeLessThan(Math.abs(beforeCall.xCqw - expectedCentre));
  });
}

for (const { name, viewport } of WHISTLE_VIEWPORTS) {
  test(`dragging a called Pet cancels the call (${name})`, async ({ page }) => {
    const placed = [...gameConfig.starterFurniture, 'sofa', 'swing'];
    const mid = midFloorPosition(placed, viewport);
    await startCallRoom(page, viewport, {
      placed,
      seed: (save) => {
        growPet(save, {
          definitionId: 'kitten',
          name: 'mimi',
          coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
          position: mid,
        });
      },
    });
    const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
    await expect(kitten).toBeVisible();
    await waitForRoomImages(page);

    await callPetViaWhistle(page, 'kitten');
    await page.mouse.move(5, 5);
    const expectedCentre = await visibleViewportCenterCqw(page);
    expect(expectedCentre).toBeGreaterThan(mid.x + 5);
    await expect
      .poll(async () => (await petPosition(page, 'kitten')).xCqw, { timeout: 3000 })
      .toBeGreaterThan(expectedCentre - 55);

    // Grab the still-called Pet once it has entered the viewport and drop it
    // between the old midpoint and the call target. If the call were still
    // active it would walk right; the normal wander target is the midpoint, so
    // it must walk left instead.
    await startPetDrag(page, 'kitten');
    await waitForRoomImages(page);
    await movePetDragToCqw(page, 'kitten', 5, 88);
    await endPetDragAtCqw(page, 5, 88);
    await waitForRoomImages(page);
    const dropped = await petPosition(page, 'kitten');
    expect(dropped.xCqw).toBeCloseTo(5, 0);
    await expect
      .poll(async () => (await petPosition(page, 'kitten')).xCqw, { timeout: 4000 })
      .toBeLessThan(3.5);
  });
}

for (const { name, viewport } of WHISTLE_VIEWPORTS) {
  test(`calling the same Pet again after panning recomputes its target (${name})`, async ({
    page,
  }) => {
    const placed = [...gameConfig.starterFurniture, 'sofa'];
    const mid = midFloorPosition(placed, viewport);
    await startCallRoom(page, viewport, {
      placed,
      seed: (save) => {
        growPet(save, {
          definitionId: 'kitten',
          name: 'mimi',
          coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
          position: mid,
        });
      },
    });
    const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
    await expect(kitten).toBeVisible();
    await waitForRoomImages(page);
    const firstCentre = await visibleViewportCenterCqw(page);
    expect(firstCentre).toBeLessThan(mid.x - 5);

    await callPetViaWhistle(page, 'kitten');
    await page.mouse.move(5, 5);
    await expect
      .poll(async () => (await petPosition(page, 'kitten')).xCqw, { timeout: 2000 })
      .toBeLessThan(mid.x - 2);

    // Pan the Room left so the viewport centre moves left of the first target.
    await panRoomWithMouse(page, -100);
    const secondCentre = await visibleViewportCenterCqw(page);
    expect(secondCentre).toBeLessThan(firstCentre - 5);
    const panAfter = await roomTranslateX(page);

    await callPetViaWhistle(page, 'kitten');
    await page.mouse.move(5, 5);
    await expect
      .poll(async () => (await petPosition(page, 'kitten')).xCqw, { timeout: 8000 })
      .toBeLessThan(firstCentre - 4);
    expect(await roomTranslateX(page)).toBeCloseTo(panAfter, 0);
  });
}

for (const { name, viewport } of WHISTLE_VIEWPORTS) {
  test(`calling a second Pet leaves the first call in progress (${name})`, async ({ page }) => {
    const placed = [...gameConfig.starterFurniture, 'sofa'];
    const mid = midFloorPosition(placed, viewport);
    await startCallRoom(page, viewport, {
      placed,
      seed: (save) => {
        growPet(save, {
          definitionId: 'kitten',
          name: 'mimi',
          coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
          position: mid,
        });
        addSecondPet(save, {
          coat: { palette: 'golden', pattern: 'plain', fur: 'golden', belly: 'golden', markings: 'golden' },
          position: mid,
        });
      },
    });
    await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
    await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();
    await waitForRoomImages(page);

    await callPetViaWhistle(page, 'kitten');
    await page.mouse.move(5, 5);
    await expect
      .poll(async () => (await petPosition(page, 'kitten')).xCqw, { timeout: 2000 })
      .toBeLessThan(mid.x - 2);
    const kittenBeforeSecond = (await petPosition(page, 'kitten')).xCqw;

    await callPetViaWhistle(page, 'capybara');
    await page.mouse.move(5, 5);
    await page.waitForTimeout(700);
    expect((await petPosition(page, 'kitten')).xCqw).toBeLessThan(kittenBeforeSecond - 1.5);
    expect((await petPosition(page, 'capybara')).xCqw).toBeLessThan(mid.x - 1.5);
  });
}

for (const { name, viewport } of WHISTLE_VIEWPORTS) {
  test(`calling a Pet has no pan, currency, Desire, expression, prompt, or save side effects (${name})`, async ({
    page,
  }) => {
    const placed = [...gameConfig.starterFurniture, 'sofa'];
    const mid = midFloorPosition(placed, viewport);
    await startCallRoom(page, viewport, {
      placed,
      configure: (config) => {
        config.pet.snackCravingChance = 1;
        config.pet.itemDesireChance = 0;
        config.pet.snackCravingCooldownSeconds = 0.1;
        config.pet.snackCravingSeconds = 60;
        config.pet.expressionCooldownSeconds = 60;
        config.pet.happyChance = 0;
      },
      seed: (save) => {
        growPet(save, {
          definitionId: 'kitten',
          name: 'mimi',
          coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
          position: mid,
        });
        save.coins = 9;
        save.cookies = 2;
      },
    });
    await expect(page.getByTestId('pet-desire')).toBeVisible({ timeout: 3000 });
    await waitForRoomImages(page);
    const panBefore = await roomTranslateX(page);
    await page.getByTestId('toggle-prompts').click();
    await expect(page.locator('.prompt-card').first()).toBeVisible();

    const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
    await callPetViaWhistle(page, 'kitten');
    await page.mouse.move(5, 5);
    await page.waitForTimeout(600);

    await expect(page.locator('.coins')).toHaveText('🪙 9');
    await expect(page.getByTestId('cookie-indicator')).toHaveText('🍪 2');
    await expect(page.getByTestId('pet-desire')).toBeVisible();
    await expect(kitten).toHaveAttribute('data-expression', 'neutral');
    await expect(page.getByTestId('pet-hearts')).toHaveCount(0);
    await expect(page.getByTestId('pet-cookie')).toHaveCount(0);
    await expect(page.locator('[data-testid$="-done"]')).toHaveCount(0);
    expect(await roomTranslateX(page)).toBeCloseTo(panBefore, 1);

    await page.evaluate(() => window.dispatchEvent(new Event('beforeunload')));
    const save = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
    expect(save.version).toBe(9);
    expect(save.coins).toBe(9);
    expect(save.cookies).toBe(2);
    expect(save.completedPrompts).toEqual([]);
    expect(save.interactedItems).toEqual([]);
    const serialized = JSON.stringify(save);
    expect(serialized).not.toMatch(/call|whistle/i);
  });
}

for (const { name, viewport } of WHISTLE_VIEWPORTS) {
  test(`calling a Pet draws a random floor height within the walkable bounds, and repeated calls land at different heights (${name})`, async ({
    page,
  }) => {
    const placed = [...gameConfig.starterFurniture, 'sofa'];
    const layout = calculateRoomLayout(gameConfig, placed, petSizeForViewport(viewport));
    const mid = midFloorPosition(placed, viewport);
    const startY = layout.bounds.minY + 2;
    await startCallRoom(page, viewport, {
      placed,
      random: 0.9,
      configure: (config) => {
        config.pet.wanderSpeed = 20;
      },
      seed: (save) => {
        growPet(save, {
          id: 'kitten',
          name: 'mimi',
          coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
          position: { x: mid.x, y: startY },
        });
      },
    });
    const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
    await expect(kitten).toBeVisible();
    await waitForRoomImages(page);
    const start = await petPosition(page, 'kitten');
    expect(start.yPercent).toBeCloseTo(startY, 0);

    const firstCallY = layout.bounds.minY + 0.9 * (layout.bounds.maxY - layout.bounds.minY);
    await callPetViaWhistle(page, 'kitten');
    await page.mouse.move(5, 5);
    await expect
      .poll(async () => Math.abs((await petPosition(page, 'kitten')).yPercent - firstCallY), {
        timeout: 8000,
      })
      .toBeLessThan(1.5);
    const afterFirst = await petPosition(page, 'kitten');
    expect(Math.abs(afterFirst.yPercent - start.yPercent)).toBeGreaterThan(4);
    expect(afterFirst.yPercent).toBeGreaterThanOrEqual(layout.bounds.minY);
    expect(afterFirst.yPercent).toBeLessThanOrEqual(layout.bounds.maxY);

    await page.evaluate(() => {
      Math.random = () => 0.1;
    });
    const secondCallY = layout.bounds.minY + 0.1 * (layout.bounds.maxY - layout.bounds.minY);
    await callPetViaWhistle(page, 'kitten');
    await page.mouse.move(5, 5);
    await expect
      .poll(async () => Math.abs((await petPosition(page, 'kitten')).yPercent - secondCallY), {
        timeout: 8000,
      })
      .toBeLessThan(1.5);
    const afterSecond = await petPosition(page, 'kitten');
    expect(Math.abs(afterSecond.yPercent - afterFirst.yPercent)).toBeGreaterThan(4);
    expect(afterSecond.yPercent).toBeGreaterThanOrEqual(layout.bounds.minY);
    expect(afterSecond.yPercent).toBeLessThanOrEqual(layout.bounds.maxY);
  });
}

// ---------------------------------------------------------------------------
// Whistle: Calling a Pet from outside the viewport
// ---------------------------------------------------------------------------

const WIDE_CALL_PLACED = [
  ...gameConfig.starterFurniture,
  'sofa',
  'trampoline',
  'swing',
];
type CallSide = 'left' | 'right';

interface CallProbeState {
  clickAt: number | null;
  postCall: { xCqw: number; yPercent: number } | null;
  visibleAt: number | null;
  visibleBox: { left: number; right: number } | null;
  roomWidth: number;
  trace: { t: number; x: number; y: number }[];
}

async function installCallProbe(page: Page, petId: string): Promise<void> {
  await page.evaluate((targetPetId) => {
    const room = document.querySelector<HTMLElement>('#room')!;
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    const probe = {
      clickAt: null as number | null,
      postCall: null as { xCqw: number; yPercent: number } | null,
      visibleAt: null as number | null,
      visibleBox: null as { left: number; right: number } | null,
      roomWidth: room.getBoundingClientRect().width,
      trace: [] as { t: number; x: number; y: number }[],
      running: true,
    };
    (window as unknown as { __callProbe?: typeof probe }).__callProbe = probe;
    const matchesOption = (event: Event) =>
      Boolean((event.target as Element | null)?.closest('[data-testid="whistle-pet"]'));
    window.addEventListener(
      'click',
      (event) => {
        if (!matchesOption(event)) return;
        probe.clickAt = performance.now();
      },
      { capture: true },
    );
    // Bubble phase runs after the option's click handler has called the Pet
    // and re-rendered the Room, so this captures the exact auto-move position.
    window.addEventListener('click', (event) => {
      if (!matchesOption(event) || probe.clickAt === null) return;
      const position = helpers.petRoomPosition(targetPetId);
      probe.postCall = { xCqw: position.xCqw, yPercent: position.yPercent };
    });
    const sample = () => {
      if (!probe.running) return;
      if (probe.clickAt !== null) {
        const pet = document.querySelector<HTMLElement>(
          `[data-testid="pet"][data-pet="${targetPetId}"]`,
        );
        if (pet) {
          const roomRect = room.getBoundingClientRect();
          const rect = pet.getBoundingClientRect();
          if (
            probe.visibleAt === null &&
            rect.right > roomRect.left + 0.01 &&
            rect.left < roomRect.right - 0.01
          ) {
            probe.visibleAt = performance.now();
            probe.visibleBox = {
              left: rect.left - roomRect.left,
              right: rect.right - roomRect.left,
            };
          }
          const position = helpers.petRoomPosition(targetPetId);
          probe.trace.push({
            t: performance.now(),
            x: position.xCqw,
            y: position.yPercent,
          });
        }
      }
      requestAnimationFrame(sample);
    };
    requestAnimationFrame(sample);
  }, petId);
}

async function readCallProbe(page: Page): Promise<CallProbeState> {
  return page.evaluate(() => {
    const holder = window as unknown as {
      __callProbe?: CallProbeState & { running: boolean };
    };
    if (!holder.__callProbe) throw new Error('Missing call probe');
    holder.__callProbe.running = false;
    return holder.__callProbe;
  });
}

async function waitForCallProbe(page: Page, timeout = 5000): Promise<CallProbeState> {
  await page.waitForFunction(
    () => {
      const probe = (
        window as unknown as { __callProbe?: { visibleAt: number | null } }
      ).__callProbe;
      return probe?.visibleAt != null;
    },
    undefined,
    { timeout },
  );
  return readCallProbe(page);
}

interface CallProbeTraceOptions {
  timeout?: number;
  near?: number;
  away?: number;
}

async function waitForCallProbeTrace(
  page: Page,
  centre: number,
  options: CallProbeTraceOptions = {},
): Promise<void> {
  const { timeout = 8000, near = 4, away = 8 } = options;
  await page.waitForFunction(
    ({ centre, near, away }) => {
      const probe = (
        window as unknown as {
          __callProbe?: { trace: { x: number }[] };
        }
      ).__callProbe;
      if (!probe) return false;
      const nearIndex = probe.trace.findIndex(
        (point) => Math.abs(point.x - centre) < near,
      );
      if (nearIndex === -1) return false;
      return probe.trace
        .slice(nearIndex + 1)
        .some((point) => Math.abs(point.x - centre) > away);
    },
    { centre, near, away },
    { timeout },
  );
}

async function petViewportBox(
  page: Page,
  petId: string,
): Promise<{ left: number; right: number; viewportWidth: number }> {
  return page.evaluate((id) => {
    const room = document.querySelector<HTMLElement>('#room')!.getBoundingClientRect();
    const pet = document.querySelector<HTMLElement>(
      `[data-testid="pet"][data-pet="${id}"]`,
    )!;
    const rect = pet.getBoundingClientRect();
    return {
      left: rect.left - room.left,
      right: rect.right - room.left,
      viewportWidth: room.width,
    };
  }, petId);
}

interface WideCallOptions {
  configure?: (config: Config) => void;
  random?: number;
  panCentreCqw?: number;
  seedY?: number;
}

async function startWideCallRoom(
  page: Page,
  viewport: { width: number; height: number },
  side: CallSide,
  options: WideCallOptions = {},
): Promise<{ layout: ReturnType<typeof calculateRoomLayout>; petSize: number }> {
  const petSize = petSizeForViewport(viewport);
  const layout = calculateRoomLayout(gameConfig, WIDE_CALL_PLACED, petSize);
  const petX = side === 'left' ? layout.bounds.minX : layout.bounds.maxX;
  await startCallRoom(page, viewport, {
    placed: WIDE_CALL_PLACED,
    random: options.random ?? 0.5,
    configure: options.configure,
    seed: (save) => {
      growPet(save, {
        definitionId: 'kitten',
        name: 'mimi',
        coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
        position: { x: petX, y: options.seedY ?? 82 },
      });
    },
  });
  await waitForRoomImages(page);
  await panRoomToCqw(
    page,
    options.panCentreCqw ?? (side === 'left' ? layout.right - 50 : layout.left + 50),
  );
  await waitForRoomImages(page);
  return { layout, petSize };
}

function expectEnteredFromSide(
  probe: CallProbeState,
  side: CallSide,
  petSizePx: number,
): void {
  expect(probe.visibleBox).not.toBeNull();
  const box = probe.visibleBox!;
  if (side === 'left') {
    expect(box.left).toBeLessThan(0);
    expect(box.right).toBeGreaterThan(0);
    expect(box.right).toBeLessThan(petSizePx);
  } else {
    expect(box.left).toBeLessThan(probe.roomWidth);
    expect(box.right).toBeGreaterThan(probe.roomWidth);
    expect(box.left).toBeGreaterThan(probe.roomWidth - petSizePx);
  }
}

for (const side of ['left', 'right'] as const) {
  for (const { name, viewport } of WHISTLE_VIEWPORTS) {
    test(`the Whistle auto-moves a Pet wholly ${side} of a panned wide Room just outside the ${side} edge so it is visible within 1 second (${name})`, async ({
      page,
    }) => {
      const { layout, petSize } = await startWideCallRoom(page, viewport, side);
      const before = await petViewportBox(page, 'kitten');
      if (side === 'left') expect(before.right).toBeLessThan(0);
      else expect(before.left).toBeGreaterThan(before.viewportWidth);
      const start = await petPosition(page, 'kitten');
      const panBefore = await roomTranslateX(page);

      await installCallProbe(page, 'kitten');
      await openWhistleChooser(page);
      await page.locator('[data-testid="whistle-pet"][data-pet="kitten"]').click();
      const probe = await waitForCallProbe(page);
      expect(probe.postCall).not.toBeNull();
      expect(probe.clickAt).not.toBeNull();

      const viewportCentre = await visibleViewportCenterCqw(page);
      const edgeX = side === 'left' ? viewportCentre - 50 : viewportCentre + 50;
      const half = petSize / 2;
      const expectedAutoMoveX =
        side === 'left'
          ? edgeX - half - CALL_EDGE_MARGIN_CQW
          : edgeX + half + CALL_EDGE_MARGIN_CQW;
      const callY = layout.bounds.minY + 0.5 * (layout.bounds.maxY - layout.bounds.minY);
      expect(Math.abs(probe.postCall!.xCqw - expectedAutoMoveX)).toBeLessThan(0.25);
      expect(probe.postCall!.xCqw).toBeGreaterThanOrEqual(layout.bounds.minX - 0.01);
      expect(probe.postCall!.xCqw).toBeLessThanOrEqual(layout.bounds.maxX + 0.01);
      expect(Math.abs(probe.postCall!.yPercent - callY)).toBeLessThan(0.5);
      expect(probe.postCall!.yPercent).toBeGreaterThanOrEqual(layout.bounds.minY);
      expect(probe.postCall!.yPercent).toBeLessThanOrEqual(layout.bounds.maxY);
      if (side === 'left') {
        expect(probe.postCall!.xCqw + half).toBeLessThan(edgeX);
        expect(probe.postCall!.xCqw + half).toBeGreaterThan(
          edgeX - CALL_EDGE_MARGIN_CQW - 0.25,
        );
      } else {
        expect(probe.postCall!.xCqw - half).toBeGreaterThan(edgeX);
        expect(probe.postCall!.xCqw - half).toBeLessThan(
          edgeX + CALL_EDGE_MARGIN_CQW + 0.25,
        );
      }

      const elapsed = probe.visibleAt! - probe.clickAt!;
      expect(elapsed).toBeGreaterThanOrEqual(0);
      expect(elapsed).toBeLessThan(1000);
      expectEnteredFromSide(probe, side, (petSize / 100) * probe.roomWidth);

      await expect(
        page.locator('[data-testid="pet"][data-pet="kitten"]'),
      ).toHaveAttribute('data-facing', side === 'left' ? 'right' : 'left');
      const movedIn = expect.poll(
        async () => (await petPosition(page, 'kitten')).xCqw,
        { timeout: 3000 },
      );
      if (side === 'left') await movedIn.toBeGreaterThan(probe.postCall!.xCqw + 2);
      else await movedIn.toBeLessThan(probe.postCall!.xCqw - 2);
      const movedY = (await petPosition(page, 'kitten')).yPercent;
      expect(movedY).toBeGreaterThanOrEqual(Math.min(start.yPercent, callY) - 0.5);
      expect(movedY).toBeLessThanOrEqual(Math.max(start.yPercent, callY) + 0.5);
      expect(await roomTranslateX(page)).toBeCloseTo(panBefore, 1);
    });
  }
}

for (const side of ['left', 'right'] as const) {
  for (const { name, viewport } of WHISTLE_VIEWPORTS) {
    test(`the Whistle walks a called Pet outside the ${side} side of a panned wide Room to the viewport centre at its random floor height, then resumes wandering (${name})`, async ({
      page,
    }) => {
      const { layout, petSize } = await startWideCallRoom(page, viewport, side, {
        configure: (config) => {
          config.pet.wanderSpeed = 20;
        },
      });
      const centre = await visibleViewportCenterCqw(page);
      const panBefore = await roomTranslateX(page);
      const half = petSize / 2;
      const expectedAutoMoveX =
        side === 'left'
          ? Math.max(layout.bounds.minX, centre - 50 - half - CALL_EDGE_MARGIN_CQW)
          : Math.min(layout.bounds.maxX, centre + 50 + half + CALL_EDGE_MARGIN_CQW);
      const callY = layout.bounds.minY + 0.5 * (layout.bounds.maxY - layout.bounds.minY);

      await installCallProbe(page, 'kitten');
      await callPetViaWhistle(page, 'kitten');
      await page.mouse.move(5, 5);
      await waitForCallProbeTrace(page, centre);
      const probe = await readCallProbe(page);
      expect(probe.postCall).not.toBeNull();
      expect(Math.abs(probe.postCall!.xCqw - expectedAutoMoveX)).toBeLessThan(0.25);
      expect(Math.abs(probe.postCall!.yPercent - callY)).toBeLessThan(0.5);
      expect(probe.postCall!.yPercent).toBeGreaterThanOrEqual(layout.bounds.minY);
      expect(probe.postCall!.yPercent).toBeLessThanOrEqual(layout.bounds.maxY);

      const trace = probe.trace;
      expect(trace.length).toBeGreaterThan(10);
      expect(Math.abs(trace[0].x - expectedAutoMoveX)).toBeLessThan(2);
      expect(Math.abs(trace[0].y - probe.postCall!.yPercent)).toBeLessThan(0.5);
      const nearIndex = trace.findIndex((point) => Math.abs(point.x - centre) < 4);
      expect(nearIndex).toBeGreaterThan(1);
      const approach = trace.slice(0, nearIndex + 1);
      const ys = approach.map((point) => point.y);
      expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(0.5);
      expect(Math.min(...ys)).toBeCloseTo(probe.postCall!.yPercent, 0);
      if (side === 'left') expect(approach[nearIndex].x).toBeGreaterThan(approach[0].x);
      else expect(approach[nearIndex].x).toBeLessThan(approach[0].x);
      const after = trace.slice(nearIndex + 1);
      if (side === 'left') expect(after.some((point) => point.x < centre - 8)).toBe(true);
      else expect(after.some((point) => point.x > centre + 8)).toBe(true);
      expect(await roomTranslateX(page)).toBeCloseTo(panBefore, 1);
    });
  }
}

for (const side of ['left', 'right'] as const) {
  for (const { name, viewport } of WHISTLE_VIEWPORTS) {
    test(`the Whistle call at the ${side} canvas edge clamps a Pet outside the viewport into the walkable floor and still walks it to the viewport centre (${name})`, async ({
      page,
    }) => {
      const petSize = petSizeForViewport(viewport);
      const layout = calculateRoomLayout(gameConfig, WIDE_CALL_PLACED, petSize);
      const panCentreCqw =
        side === 'left'
          ? layout.left + petSize + 50.5
          : layout.right - petSize - 50.5;
      const { layout: roomLayout, petSize: size } = await startWideCallRoom(
        page,
        viewport,
        side,
        {
          configure: (config) => {
            config.pet.wanderSpeed = 20;
          },
          random: side === 'left' ? 0 : 1,
          seedY: side === 'left' ? layout.bounds.minY : layout.bounds.maxY,
          panCentreCqw,
        },
      );
      const before = await petViewportBox(page, 'kitten');
      if (side === 'left') expect(before.right).toBeLessThan(0);
      else expect(before.left).toBeGreaterThan(before.viewportWidth);
      const start = await petPosition(page, 'kitten');
      const centre = await visibleViewportCenterCqw(page);
      const edge = side === 'left' ? centre - 50 : centre + 50;
      const half = size / 2;
      const desiredX =
        side === 'left'
          ? edge - half - CALL_EDGE_MARGIN_CQW
          : edge + half + CALL_EDGE_MARGIN_CQW;
      const clampedX = side === 'left' ? roomLayout.bounds.minX : roomLayout.bounds.maxX;
      expect(side === 'left' ? desiredX < clampedX : desiredX > clampedX).toBe(true);
      const panBefore = await roomTranslateX(page);

      await installCallProbe(page, 'kitten');
      await callPetViaWhistle(page, 'kitten');
      await page.mouse.move(5, 5);
      await waitForCallProbeTrace(page, centre);
      const probe = await readCallProbe(page);
      expect(probe.postCall).not.toBeNull();
      expect(Math.abs(probe.postCall!.xCqw - clampedX)).toBeLessThan(0.25);
      expect(probe.postCall!.xCqw).toBeGreaterThanOrEqual(roomLayout.bounds.minX - 0.01);
      expect(probe.postCall!.xCqw).toBeLessThanOrEqual(roomLayout.bounds.maxX + 0.01);
      expect(Math.abs(probe.postCall!.yPercent - start.yPercent)).toBeLessThan(0.5);

      expect(probe.clickAt).not.toBeNull();
      expect(probe.visibleAt).not.toBeNull();
      expect(probe.visibleAt! - probe.clickAt!).toBeLessThan(1000);
      expectEnteredFromSide(probe, side, (size / 100) * probe.roomWidth);

      const trace = probe.trace;
      const nearIndex = trace.findIndex((point) => Math.abs(point.x - centre) < 4);
      expect(nearIndex).toBeGreaterThan(1);
      const ys = trace.slice(0, nearIndex + 1).map((point) => point.y);
      expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(0.5);
      expect(
        trace.slice(nearIndex + 1).some((point) => Math.abs(point.x - centre) > 8),
      ).toBe(true);
      expect(await roomTranslateX(page)).toBeCloseTo(panBefore, 1);
    });
  }
}

// ---------------------------------------------------------------------------
// Whistle: Call all pets
// ---------------------------------------------------------------------------

for (const { name, viewport } of WHISTLE_VIEWPORTS) {
  test(`the Call all pets button is visible with a localized label and is a real button (${name})`, async ({
    page,
  }) => {
    await seedWhistlePets(page, viewport);
    await page.getByTestId('open-whistle').click();
    const callAll = page.getByTestId('whistle-call-all');
    await expect(callAll).toBeVisible();
    expect(await callAll.evaluate((el) => el.tagName)).toBe('BUTTON');
    await expect(callAll).toHaveAttribute('type', 'button');
    await expect(callAll).toHaveAttribute('aria-label', 'Alle rufen');
    await expect(callAll).toHaveAttribute('title', 'Alle rufen');

    await callAll.focus();
    await expect(callAll).toBeFocused();

    // Full width like the chooser buttons.
    const widths = await callAll.evaluate((el) => ({
      button: el.getBoundingClientRect().width,
      list: el.parentElement!.getBoundingClientRect().width,
    }));
    expect(widths.button).toBeCloseTo(widths.list, 0);

    // English localization.
    await switchLanguage(page, 'en');
    await expect(callAll).toHaveAttribute('aria-label', 'Call all pets');
    await expect(callAll).toHaveAttribute('title', 'Call all pets');
    await expect(callAll).toContainText('Call all pets');
  });
}

for (const { name, viewport } of WHISTLE_VIEWPORTS) {
  test(`calling all pets calls every Grown Pet at once with independent heights and each arrives and resumes (${name})`, async ({
    page,
  }) => {
    const placed = [...gameConfig.starterFurniture];
    const layout = calculateRoomLayout(gameConfig, placed, petSizeForViewport(viewport));
    const expectedYs = [
      layout.bounds.minY + 0.2 * (layout.bounds.maxY - layout.bounds.minY),
      layout.bounds.minY + 0.8 * (layout.bounds.maxY - layout.bounds.minY),
    ];
    await startCallRoom(page, viewport, {
      placed,
      configure: (config) => {
        config.pet.expressionCooldownSeconds = 60;
      },
      seed: (save) => {
        growPet(save, {
          id: 'kitten',
          name: 'mimi',
          coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
          position: { x: 0, y: 82 },
        });
        addSecondPet(save, {
          coat: { palette: 'golden', pattern: 'plain', fur: 'golden', belly: 'golden', markings: 'golden' },
          position: { x: 15, y: 84 },
        });
      },
    });
    await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
    await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();
    await waitForRoomImages(page);

    const centre = await visibleViewportCenterCqw(page);
    for (const id of ['kitten', 'capybara']) {
      const start = await petPosition(page, id);
      expect(start.xCqw, `${id} starts left of the viewport centre`).toBeLessThan(centre - 5);
    }

    await page.getByTestId('open-whistle').click();
    const stats = await page.evaluate(
      async ({ centreX, timeoutMs }) => {
        let calls = 0;
        Math.random = () => {
          calls += 1;
          if (calls === 1) return 0.2;
          if (calls === 2) return 0.8;
          return 0;
        };
        const button = document.querySelector<HTMLButtonElement>(
          '[data-testid="whistle-call-all"]',
        );
        if (!button) throw new Error('Missing call-all button');
        button.click();
        const helpers = (window as unknown as {
          __roomTest: { petRoomPosition(id: string): { xCqw: number; yPercent: number } };
        }).__roomTest;
        const ids = ['kitten', 'capybara'];
        const result = ids.map((id) => ({
          id,
          nearDist: Number.POSITIVE_INFINITY,
          yAtMin: 0,
          reached: false,
          resumed: false,
        }));
        const started = performance.now();
        return await new Promise<typeof result>((resolve) => {
          const tick = (): void => {
            for (const entry of result) {
              const position = helpers.petRoomPosition(entry.id);
              const dist = Math.abs(position.xCqw - centreX);
              if (dist < entry.nearDist) {
                entry.nearDist = dist;
                entry.yAtMin = position.yPercent;
              }
              if (dist < 5) entry.reached = true;
              if (entry.reached && Math.abs(position.xCqw - centreX) > 8) {
                entry.resumed = true;
              }
            }
            if (
              result.every((entry) => entry.resumed) ||
              performance.now() - started > timeoutMs
            ) {
              resolve(result);
              return;
            }
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
      },
      { centreX: centre, timeoutMs: 12000 },
    );

    expect(stats[0].id).toBe('kitten');
    expect(stats[1].id).toBe('capybara');
    for (const [index, entry] of stats.entries()) {
      expect(entry.reached, `${entry.id} reached the viewport centre`).toBe(true);
      expect(entry.resumed, `${entry.id} resumed wandering after arrival`).toBe(true);
      expect(entry.nearDist, `${entry.id} near distance`).toBeLessThan(5);
      expect(
        Math.abs(entry.yAtMin - expectedYs[index]),
        `${entry.id} kept its own drawn floor height`,
      ).toBeLessThan(5);
    }
    expect(Math.abs(stats[0].yAtMin - stats[1].yAtMin)).toBeGreaterThan(6);
  });
}

for (const { name, viewport } of WHISTLE_VIEWPORTS) {
  test(`dragging one called pet cancels only that pet's call while the other keeps walking (${name})`, async ({
    page,
  }) => {
    const placed = [...gameConfig.starterFurniture];
    await startCallRoom(page, viewport, {
      placed,
      random: 0,
      configure: (config) => {
        config.pet.expressionCooldownSeconds = 60;
      },
      seed: (save) => {
        growPet(save, {
          id: 'kitten',
          name: 'mimi',
          coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
          position: { x: 0, y: 82 },
        });
        addSecondPet(save, {
          coat: { palette: 'golden', pattern: 'plain', fur: 'golden', belly: 'golden', markings: 'golden' },
          position: { x: 15, y: 84 },
        });
      },
    });
    await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
    await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();
    await waitForRoomImages(page);

    const centre = await visibleViewportCenterCqw(page);
    await page.getByTestId('open-whistle').click();
    await page.evaluate(() => {
      const button = document.querySelector<HTMLButtonElement>(
        '[data-testid="whistle-call-all"]',
      );
      if (!button) throw new Error('Missing call-all button');
      button.click();
    });
    await expect(page.getByTestId('leave-whistle')).toHaveCount(0);

    await expect
      .poll(async () => (await petPosition(page, 'kitten')).xCqw, { timeout: 6000 })
      .toBeGreaterThan(5);
    await expect
      .poll(async () => (await petPosition(page, 'capybara')).xCqw, { timeout: 6000 })
      .toBeGreaterThan(5);

    await startPetDrag(page, 'kitten');
    await waitForRoomImages(page);
    await movePetDragToCqw(page, 'kitten', -5, 88);
    await endPetDragAtCqw(page, -5, 88);
    await waitForRoomImages(page);

    let kittenCancelled = false;
    let capybaraReached = false;
    let minCapybaraDistance = Number.POSITIVE_INFINITY;
    const deadline = Date.now() + 9000;
    while (Date.now() < deadline) {
      const kitten = await petPosition(page, 'kitten');
      const capybara = await petPosition(page, 'capybara');
      if (kitten.xCqw < -8) kittenCancelled = true;
      const distance = Math.abs(capybara.xCqw - centre);
      minCapybaraDistance = Math.min(minCapybaraDistance, distance);
      if (distance < 6) capybaraReached = true;
      if (kittenCancelled && capybaraReached) break;
      await page.waitForTimeout(30);
    }
    expect(kittenCancelled, 'dragged kitten resumes normal wandering away from the call').toBe(true);
    expect(
      capybaraReached,
      `capybara kept walking to the call centre (min distance ${minCapybaraDistance.toFixed(2)})`,
    ).toBe(true);
  });
}

for (const { name, viewport } of WHISTLE_VIEWPORTS) {
  test(`call all pets auto-moves out-of-view pets on both sides and each arrives and resumes (${name})`, async ({
    page,
  }) => {
    const petSize = petSizeForViewport(viewport);
    const layout = calculateRoomLayout(gameConfig, WIDE_CALL_PLACED, petSize);
    await startCallRoom(page, viewport, {
      placed: WIDE_CALL_PLACED,
      configure: (config) => {
        config.pet.wanderSpeed = 20;
        config.pet.expressionCooldownSeconds = 60;
      },
      seed: (save) => {
        growPet(save, {
          id: 'kitten',
          name: 'mimi',
          coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
          position: { x: layout.bounds.minX, y: 82 },
        });
        addSecondPet(save, {
          coat: { palette: 'golden', pattern: 'plain', fur: 'golden', belly: 'golden', markings: 'golden' },
          position: { x: layout.bounds.maxX, y: 84 },
        });
      },
    });
    await waitForRoomImages(page);
    const boundsMid = (layout.bounds.minX + layout.bounds.maxX) / 2;
    await panRoomToCqw(page, boundsMid - 20);
    await waitForRoomImages(page);

    const kittenBox = await petViewportBox(page, 'kitten');
    const capybaraBox = await petViewportBox(page, 'capybara');
    expect(kittenBox.right).toBeLessThan(0);
    expect(capybaraBox.left).toBeGreaterThan(kittenBox.viewportWidth);

    const centre = await visibleViewportCenterCqw(page);
    const expectedY = layout.bounds.minY + 0.5 * (layout.bounds.maxY - layout.bounds.minY);
    await page.getByTestId('open-whistle').click();
    const stats = await page.evaluate(
      async ({ centreX, timeoutMs }) => {
        const room = document.querySelector<HTMLElement>('#room')!;
        const helpers = (window as unknown as {
          __roomTest: { petRoomPosition(id: string): { xCqw: number; yPercent: number } };
        }).__roomTest;
        const button = document.querySelector<HTMLButtonElement>(
          '[data-testid="whistle-call-all"]',
        );
        if (!button) throw new Error('Missing call-all button');
        const started = performance.now();
        button.click();
        const ids = ['kitten', 'capybara'];
        const result = ids.map((id) => ({
          id,
          visibleAtMs: null as number | null,
          nearDist: Number.POSITIVE_INFINITY,
          yAtMin: 0,
          reached: false,
          resumed: false,
        }));
        return await new Promise<typeof result>((resolve) => {
          const tick = (): void => {
            const now = performance.now();
            const roomRect = room.getBoundingClientRect();
            for (const entry of result) {
              const pet = document.querySelector<HTMLElement>(
                `[data-testid="pet"][data-pet="${entry.id}"]`,
              );
              if (pet) {
                const rect = pet.getBoundingClientRect();
                if (
                  entry.visibleAtMs === null &&
                  rect.right > roomRect.left + 0.01 &&
                  rect.left < roomRect.right - 0.01
                ) {
                  entry.visibleAtMs = now - started;
                }
              }
              const position = helpers.petRoomPosition(entry.id);
              const dist = Math.abs(position.xCqw - centreX);
              if (dist < entry.nearDist) {
                entry.nearDist = dist;
                entry.yAtMin = position.yPercent;
              }
              if (dist < 5) entry.reached = true;
              if (entry.reached && Math.abs(position.xCqw - centreX) > 8) {
                entry.resumed = true;
              }
            }
            const complete = result.every(
              (entry) =>
                entry.visibleAtMs !== null && entry.reached && entry.resumed,
            );
            if (complete || now - started > timeoutMs) {
              resolve(result);
              return;
            }
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
      },
      { centreX: centre, timeoutMs: 12000 },
    );

    for (const entry of stats) {
      expect(entry.visibleAtMs, `${entry.id} auto-moved into view`).not.toBeNull();
      expect(entry.visibleAtMs!, `${entry.id} visible soon after the call`).toBeLessThan(1500);
      expect(entry.reached, `${entry.id} reached the viewport centre`).toBe(true);
      expect(entry.nearDist, `${entry.id} near distance`).toBeLessThan(5);
      expect(entry.resumed, `${entry.id} resumed wandering after arrival`).toBe(true);
      expect(
        Math.abs(entry.yAtMin - expectedY),
        `${entry.id} kept the called floor height`,
      ).toBeLessThan(5);
      expect(entry.yAtMin).toBeGreaterThanOrEqual(layout.bounds.minY);
      expect(entry.yAtMin).toBeLessThanOrEqual(layout.bounds.maxY);
    }
  });
}

for (const { name, viewport } of WHISTLE_VIEWPORTS) {
  test(`call all pets has no Coins/Cookies/Desires/prompts side effects and no save fields (${name})`, async ({
    page,
  }) => {
    const placed = [...gameConfig.starterFurniture, 'sofa', 'trampoline'];
    const mid = midFloorPosition(placed, viewport);
    await startCallRoom(page, viewport, {
      placed,
      configure: (config) => {
        config.pet.snackCravingChance = 1;
        config.pet.itemDesireChance = 0;
        config.pet.snackCravingCooldownSeconds = 0.1;
        config.pet.snackCravingSeconds = 60;
        config.pet.expressionCooldownSeconds = 60;
        config.pet.happyChance = 0;
      },
      seed: (save) => {
        growPet(save, {
          id: 'kitten',
          name: 'mimi',
          coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
          position: mid,
        });
        addSecondPet(save, {
          coat: { palette: 'golden', pattern: 'plain', fur: 'golden', belly: 'golden', markings: 'golden' },
          position: mid,
        });
        save.coins = 9;
        save.cookies = 2;
      },
    });
    await expect
      .poll(() => page.getByTestId('pet-desire').count(), { timeout: 3000 })
      .toBe(2);
    await waitForRoomImages(page);
    const panBefore = await roomTranslateX(page);
    await page.getByTestId('toggle-prompts').click();
    await expect(page.locator('.prompt-card').first()).toBeVisible();

    await page.getByTestId('open-whistle').click();
    await page.getByTestId('whistle-call-all').click();
    await page.mouse.move(5, 5);
    await page.waitForTimeout(600);

    await expect(page.locator('.coins')).toHaveText('🪙 9');
    await expect(page.getByTestId('cookie-indicator')).toHaveText('🍪 2');
    await expect(page.getByTestId('pet-desire')).toHaveCount(2);
    await expect(page.getByTestId('pet-desire').first()).toBeVisible();
    await expect(page.getByTestId('pet-hearts')).toHaveCount(0);
    await expect(page.getByTestId('pet-cookie')).toHaveCount(0);
    await expect(page.locator('[data-testid$="-done"]')).toHaveCount(0);
    expect(await roomTranslateX(page)).toBeCloseTo(panBefore, 1);

    await page.evaluate(() => window.dispatchEvent(new Event('beforeunload')));
    const save = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
    expect(save.version).toBe(9);
    expect(save.coins).toBe(9);
    expect(save.cookies).toBe(2);
    expect(save.completedPrompts).toEqual([]);
    expect(save.interactedItems).toEqual([]);
    const serialized = JSON.stringify(save);
    expect(serialized).not.toMatch(/call|whistle/i);
  });
}

// ---------------------------------------------------------------------------
// Multiple Pets of the same Pet Definition
// ---------------------------------------------------------------------------

test('buying the same egg again grows an independent second copy of the animal', async ({ page }) => {
  await page.setViewportSize(DESKTOP_VIEWPORT);
  await routeConfig(page, (config) => {
    freezePets(config);
    config.egg = { tapCountRange: [1, 1] };
    config.baby = { feedCountRange: [1, 1] };
  });
  const kittenDefinition = gameConfig.pets.list.find(
    (definition) => definition.id === 'kitten',
  )!;
  await startWithSave(page, (save) => {
    growPet(save, {
      name: 'Mimi',
      coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
      position: { x: -20, y: 82 },
    });
    save.coins = 8;
  });

  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-category-eggs').click();
  for (const id of ['kitten', 'capybara', 'reindeer', 'zebra', 'sloth', 'turtle']) {
    await expect(page.getByTestId(`catalog-egg-${id}`)).toBeVisible();
  }
  await expect(page.getByTestId('catalog-action-egg-kitten')).toBeEnabled();
  await expect(page.getByTestId('catalog-eggs-empty')).toHaveCount(0);
  await expect(page.locator('.catalog-list')).not.toContainText('Du hast schon alle Haustiere!');

  await page.getByTestId('catalog-action-egg-kitten').click();
  await expect(page.locator('.coins')).toHaveText('🪙 3');
  await expect(page.getByTestId('catalog-egg-kitten')).toBeVisible();
  await expect(page.getByTestId('catalog-action-egg-kitten')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-kitten')).toHaveText(
    'Immer nur ein Ei auf einmal!',
  );
  await expect(page.getByTestId('catalog-eggs-empty')).toHaveCount(0);
  await page.getByTestId('leave-catalog').click();

  const egg = page.getByTestId('egg');
  await expect(egg).toBeVisible();
  await expect(egg.locator('#shell')).toHaveCount(1);
  let promptCount = 0;
  page.on('dialog', (dialog) => {
    promptCount += 1;
    void dialog.accept('Luna');
  });
  await egg.click();
  await expect(page.getByTestId('hatchling')).toHaveAttribute('data-pet', 'kitten');
  await expect.poll(() => promptCount).toBe(1);
  await feedHatchling(page, 1);

  const kittens = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(kittens).toHaveCount(2);
  const ids = await kittens.evaluateAll((els) =>
    els.map((el) => (el as HTMLElement).dataset.petId),
  );
  expect(ids[0]).toBeTruthy();
  expect(ids[1]).toBeTruthy();
  expect(ids[0]).not.toBe(ids[1]);

  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
  const pets = saved.pets as SavedPet[];
  expect(pets.map((entry) => entry.definitionId)).toEqual(['kitten', 'kitten']);
  expect(pets.map((entry) => entry.stage)).toEqual(['grown', 'grown']);
  expect(pets.map((entry) => entry.name)).toEqual(['mimi', 'luna']);
  expect(pets.map((entry) => entry.id)).toEqual(ids);
  for (const entry of pets) {
    expect(kittenDefinition.palettes).toContain(entry.coat.palette);
    expect(kittenDefinition.patterns).toContain(entry.coat.pattern);
    expect(entry.coat.fur).toBe(entry.coat.palette);
    expect(entry.coat.belly).toBe(entry.coat.palette);
    expect(entry.coat.markings).toBe(entry.coat.palette);
  }
  await expect(kittens.nth(0)).toHaveAttribute('data-palette', pets[0].coat.palette);
  await expect(kittens.nth(1)).toHaveAttribute('data-palette', pets[1].coat.palette);

  await page.reload();
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toHaveCount(2);
  const idsAfterReload = await page
    .locator('[data-testid="pet"][data-pet="kitten"]')
    .evaluateAll((els) => els.map((el) => (el as HTMLElement).dataset.petId));
  expect(idsAfterReload).toEqual(ids);
});

test('two same-definition Grown Pets tap, drag, snack, and depth independently', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, {
      name: 'Mimi',
      coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
      position: { x: 0, y: 90 },
    });
    addSameDefinitionPet(save, {
      name: 'Luna',
      coat: { palette: 'ginger', pattern: 'tabby', fur: 'ginger', belly: 'ginger', markings: 'ginger' },
      position: { x: 20, y: 82 },
    });
    save.cookies = 3;
  });

  const first = page.locator('[data-testid="pet"][data-pet-id="pet-1"]');
  const second = page.locator('[data-testid="pet"][data-pet-id="pet-2"]');
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toHaveCount(2);
  await expect(first).toHaveAttribute('data-pet', 'kitten');
  await expect(second).toHaveAttribute('data-pet', 'kitten');
  await expect(first).toHaveAttribute('data-palette', 'cream');
  await expect(second).toHaveAttribute('data-palette', 'ginger');

  await tapPetByPetId(page, 'pet-2');
  await expect(second).toHaveAttribute('data-reacting', 'true');
  await expect(first).not.toHaveAttribute('data-reacting', 'true');

  const firstBefore = await petPositionByPetId(page, 'pet-1');
  const zBefore = await page.evaluate(() => ({
    first: Number(
      (document.querySelector<HTMLElement>('[data-testid="pet"][data-pet-id="pet-1"]')!).style
        .zIndex,
    ),
    second: Number(
      (document.querySelector<HTMLElement>('[data-testid="pet"][data-pet-id="pet-2"]')!).style
        .zIndex,
    ),
  }));
  await startPetDragByPetId(page, 'pet-2');
  await movePetDragByPetIdToCqw(page, 'pet-2', 10, 84);
  const zDuringDrag = await page.evaluate(() => ({
    first: Number(
      (document.querySelector<HTMLElement>('[data-testid="pet"][data-pet-id="pet-1"]')!).style
        .zIndex,
    ),
    second: Number(
      (document.querySelector<HTMLElement>('[data-testid="pet"][data-pet-id="pet-2"]')!).style
        .zIndex,
    ),
  }));
  expect(zDuringDrag.second).toBeGreaterThan(zDuringDrag.first);
  expect(zDuringDrag.first).toBe(zBefore.first);
  await endPetDragAtCqw(page, 10, 84, 71);
  await waitForRoomImages(page);
  await page.waitForFunction(() => {
    const helpers = (window as unknown as { __roomTest: RoomTestHelpers }).__roomTest;
    const position = helpers.petRoomPositionByPetId('pet-2');
    return Math.abs(position.xCqw - 10) < 0.01 && Math.abs(position.yPercent - 84) < 0.01;
  });
  const firstAfterDrag = await petPositionByPetId(page, 'pet-1');
  expect(firstAfterDrag.xCqw).toBeCloseTo(firstBefore.xCqw, 1);
  expect(firstAfterDrag.yPercent).toBeCloseTo(firstBefore.yPercent, 1);
  expect((await petPositionByPetId(page, 'pet-2')).yPercent).toBeCloseTo(84, 1);

  await dropSnackOnPetId(page, 'pet-2');
  await expect(second.getByTestId('pet-cookie')).toBeVisible();
  await expect(first.getByTestId('pet-cookie')).toHaveCount(0);
  await expect(page.getByTestId('cookie-indicator')).toHaveText('🍪 2');
});

test('dropping one of two same-definition Grown Pets on a Room Item interacts only with that duplicate', async ({ page }) => {
  const trampoline = catalogPlacement('trampoline');
  await startFrozenRoom(
    page,
    DESKTOP_VIEWPORT,
    (save) => {
      growPet(save, {
        name: 'Mimi',
        coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
        position: { x: trampoline.x - 15, y: 72 },
      });
      addSameDefinitionPet(save, {
        name: 'Luna',
        coat: { palette: 'ginger', pattern: 'tabby', fur: 'ginger', belly: 'ginger', markings: 'ginger' },
        position: { x: trampoline.x + 15, y: 85 },
      });
      save.ownedItems = ['trampoline'];
      save.placedFurniture = ['rug', 'wardrobe', 'trampoline'];
    },
    (config) => {
      config.pet.interactionSeconds = 30;
    },
  );
  const first = page.locator('[data-testid="pet"][data-pet-id="pet-1"]');
  const second = page.locator('[data-testid="pet"][data-pet-id="pet-2"]');
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await panRoomToCqw(page, trampoline.x);
  await waitForRoomImages(page);
  const firstZBefore = await first.evaluate((el) => Number((el as HTMLElement).style.zIndex));

  await dragPetByIdToCqw(page, 'pet-2', trampoline.x, trampoline.y, false);
  await expect(second).toHaveAttribute('data-interaction', 'trampoline');
  await expect(first).not.toHaveAttribute('data-interaction');
  const depths = await page.evaluate(() => {
    const z = (selector: string) =>
      Number(document.querySelector<HTMLElement>(selector)!.style.zIndex);
    return {
      first: z('[data-testid="pet"][data-pet-id="pet-1"]'),
      second: z('[data-testid="pet"][data-pet-id="pet-2"]'),
      trampoline: z('[data-testid="placed-trampoline"]'),
    };
  });
  expect(depths.first).toBe(firstZBefore);
  expect(depths.second).toBeGreaterThanOrEqual(depths.trampoline);
});

test('two same-definition Grown Pets keep separate Closet names and outfits', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, {
      name: 'Mimi',
      coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
      position: { x: -20, y: 82 },
    });
    addSameDefinitionPet(save, {
      name: 'Luna',
      coat: { palette: 'ginger', pattern: 'tabby', fur: 'ginger', belly: 'ginger', markings: 'ginger' },
      position: { x: 20, y: 82 },
    });
    save.coins = 10;
  });

  const first = page.locator('[data-testid="pet"][data-pet-id="pet-1"]');
  const second = page.locator('[data-testid="pet"][data-pet-id="pet-2"]');
  await waitForRoomImages(page);
  await openClosetByPetId(page, 'pet-2');
  await expect(page.locator('.dialog-title')).toHaveText('Luna');
  page.once('dialog', (dialog) => void dialog.accept('Nori'));
  await page.getByTestId('edit-pet-name').click();
  await expect(page.locator('.dialog-title')).toHaveText('Nori');
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await page.getByTestId('closet-action-sunglasses-cool').click();
  await expect(page.getByTestId('closet-action-sunglasses-cool')).toHaveText('Ablegen');
  await page.getByTestId('leave-closet').click();

  await expect(second.locator('.pet-overlay-sunglasses-cool')).toBeVisible();
  await expect(first.locator('.pet-overlay-sunglasses-cool')).toHaveCount(0);
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
  const pets = saved.pets as SavedPet[];
  expect(pets.map((entry) => entry.name)).toEqual(['mimi', 'nori']);
  expect(pets[0].ownedOutfits).toEqual([]);
  expect(pets[0].equippedOutfits).toEqual([]);
  expect(pets[1].ownedOutfits).toEqual(['sunglasses-cool']);
  expect(pets[1].equippedOutfits).toEqual(['sunglasses-cool']);

  await page.reload();
  await waitForRoomImages(page);
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toHaveCount(2);
  await expect(
    page.locator('[data-testid="pet"][data-pet-id="pet-2"] .pet-overlay-sunglasses-cool'),
  ).toBeVisible();
  await expect(
    page.locator('[data-testid="pet"][data-pet-id="pet-1"] .pet-overlay-sunglasses-cool'),
  ).toHaveCount(0);
  await openClosetByPetId(page, 'pet-2');
  await expect(page.locator('.dialog-title')).toHaveText('Nori');
  await page.getByTestId('leave-closet').click();
});

test('Makeup Mirror edits only the dropped duplicate Pet Coat', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, {
      name: 'Mimi',
      coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
      position: { x: -20, y: 82 },
    });
    addSameDefinitionPet(save, {
      name: 'Luna',
      coat: { palette: 'ginger', pattern: 'tabby', fur: 'ginger', belly: 'ginger', markings: 'ginger' },
      position: { x: 20, y: 82 },
    });
    save.ownedItems = ['makeup-mirror'];
    save.placedFurniture = ['rug', 'wardrobe', 'makeup-mirror'];
  });
  await waitForRoomImages(page);
  await openMakeupMirrorByPetId(page, 'pet-2');
  await expect(page.getByTestId('mirror-pet')).toHaveAttribute('data-pet-id', 'pet-2');
  await page.getByTestId('mirror-category-belly').click();
  await page.getByTestId('mirror-option-belly-tuxedo').click();
  await expect.poll(async () => {
    const save = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
    return (save.pets as SavedPet[])[1].coat.belly;
  }).toBe('tuxedo');
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
  const pets = saved.pets as SavedPet[];
  expect(pets[0].coat).toEqual({
    palette: 'cream',
    pattern: 'plain',
    fur: 'cream',
    belly: 'cream',
    markings: 'cream',
  });
  expect(pets[1].coat).toEqual({
    palette: 'ginger',
    pattern: 'tabby',
    fur: 'ginger',
    belly: 'tuxedo',
    markings: 'ginger',
  });
  await page.getByTestId('leave-mirror').click();
  const palettes = paletteAsset('kitten');
  const colors = await page.evaluate(() => {
    const read = (selector: string) =>
      getComputedStyle(document.querySelector<HTMLElement>(selector)!)
        .getPropertyValue('--pet-belly-dark')
        .trim();
    return {
      first: read('[data-testid="pet"][data-pet-id="pet-1"]'),
      second: read('[data-testid="pet"][data-pet-id="pet-2"]'),
    };
  });
  expect(colors.first).toBe(palettes.cream.bellyDark);
  expect(colors.second).toBe(palettes.tuxedo.bellyDark);
});

test('the Whistle chooser lists both same-definition Grown Pets and calls only the chosen duplicate', async ({ page }) => {
  const petSize = petSizeForViewport(DESKTOP_VIEWPORT);
  const layout = calculateRoomLayout(gameConfig, WIDE_CALL_PLACED, petSize);
  await startCallRoom(page, DESKTOP_VIEWPORT, {
    placed: WIDE_CALL_PLACED,
    random: 0.5,
    configure: (config) => {
      config.pet.wanderSpeed = 0;
    },
    seed: (save) => {
      growPet(save, {
        name: 'Mimi',
        coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
        position: { x: 0, y: 82 },
      });
      addSameDefinitionPet(save, {
        name: 'Luna',
        coat: { palette: 'ginger', pattern: 'tabby', fur: 'ginger', belly: 'ginger', markings: 'ginger' },
        position: { x: layout.bounds.minX, y: 82 },
      });
    },
  });
  await waitForRoomImages(page);
  await panRoomToCqw(page, layout.right - 50);
  await waitForRoomImages(page);
  const startFirst = await petPositionByPetId(page, 'pet-1');
  const startSecond = await petPositionByPetId(page, 'pet-2');

  await openWhistleChooser(page);
  const options = page.locator('[data-testid="whistle-pet"][data-pet="kitten"]');
  await expect(options).toHaveCount(2);
  const optionIds = await options.evaluateAll((els) =>
    els.map((el) => (el as HTMLElement).dataset.petId),
  );
  expect(optionIds).toEqual(['pet-1', 'pet-2']);
  await expect(options.nth(0)).toContainText('Mimi');
  await expect(options.nth(1)).toContainText('Luna');
  await options.nth(1).click();
  await expect(page.getByTestId('leave-whistle')).toHaveCount(0);
  await expect(page.getByTestId('open-whistle')).toBeVisible();
  await page.mouse.move(5, 5);

  const afterFirst = await petPositionByPetId(page, 'pet-1');
  const afterSecond = await petPositionByPetId(page, 'pet-2');
  expect(afterFirst.xCqw).toBeCloseTo(startFirst.xCqw, 1);
  expect(afterFirst.yPercent).toBeCloseTo(startFirst.yPercent, 1);
  expect(Math.abs(afterSecond.xCqw - startSecond.xCqw)).toBeGreaterThan(50);
  expect(afterSecond.yPercent).toBeGreaterThanOrEqual(layout.bounds.minY - 0.1);
  expect(afterSecond.yPercent).toBeLessThanOrEqual(layout.bounds.maxY + 0.1);
});

test('Pet Exchange sends one of two same-definition Grown Pets and leaves the sibling with its outfits', async ({
  browser,
}) => {
  const baseURL = test.info().project.use.baseURL;
  const contextA = await browser.newContext({ baseURL });
  const contextB = await browser.newContext({ baseURL });
  const pageA = await contextA.newPage();
  const pageB = await contextB.newPage();
  try {
    await routeConfig(pageA, freezePets);
    await routeConfig(pageB, freezePets);

    await startWithSave(pageA, (save) => {
      growPet(save, {
        name: 'Mimi',
        coat: { palette: 'ginger', pattern: 'tabby', fur: 'ginger', belly: 'ginger', markings: 'ginger' },
        position: { x: -20, y: 82 },
        ownedOutfits: ['sunglasses-cool'],
        equippedOutfits: ['sunglasses-cool'],
      });
      addSameDefinitionPet(save, {
        name: 'Luna',
        coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
        position: { x: 20, y: 82 },
        ownedOutfits: ['hat-beanie'],
        equippedOutfits: ['hat-beanie'],
      });
      save.coins = 4;
    });

    // Receiver B already owns a grown kitten, so receiving Luna is a duplicate.
    await startWithSave(pageB, (save) => {
      growPet(save, {
        name: 'Coco',
        coat: { palette: 'smoke', pattern: 'socks', fur: 'smoke', belly: 'smoke', markings: 'smoke' },
        position: { x: 0, y: 80 },
        ownedOutfits: ['shoes'],
        equippedOutfits: ['shoes'],
      });
      save.coins = 2;
    });
    await switchLanguage(pageB, 'en');

    await openExchangeSettings(pageA);
    await pageA.getByTestId('exchange-send-action').click();
    const options = pageA.locator('[data-testid="exchange-pet"][data-pet="kitten"]');
    await expect(options).toHaveCount(2);
    const optionIds = await options.evaluateAll((els) =>
      els.map((el) => (el as HTMLElement).dataset.petId),
    );
    expect(optionIds).toEqual(['pet-1', 'pet-2']);
    await expect(options.nth(0)).toContainText('Mimi');
    await expect(options.nth(1)).toContainText('Luna');
    await pageA.locator('[data-testid="exchange-pet"][data-pet-id="pet-2"]').click();
    const exchangeQr = pageA.getByTestId('exchange-qr');
    const exchangeCode = (await exchangeQr.getAttribute('data-code'))!;

    await openExchangeSettings(pageB);
    await pageB.getByTestId('exchange-receive-action').click();
    await enterCode(pageB, 'exchange-code-input', 'exchange-receive', exchangeCode);
    await expect(pageB.getByTestId('exchange-arrived')).toHaveText('Luna arrived!');
    const thankYouQr = pageB.getByTestId('exchange-thankyou-qr');
    await expect(thankYouQr).toHaveAttribute('data-code', exchangeCode);
    const thankYouCode = (await thankYouQr.getAttribute('data-code'))!;

    const receivedSave = await savedGame(pageB);
    const receivedPets = receivedSave.pets;
    expect(receivedPets.map((entry) => entry.definitionId)).toEqual(['kitten', 'kitten']);
    expect(receivedPets[0]).toMatchObject({ id: 'pet-1', name: 'coco', ownedOutfits: ['shoes'] });
    const received = receivedPets[1];
    expect(received.id).not.toBe('pet-1');
    expect(received).toMatchObject({
      definitionId: 'kitten',
      name: 'luna',
      coat: { palette: 'cream', pattern: 'plain', fur: 'cream', belly: 'cream', markings: 'cream' },
      stage: 'grown',
      ownedOutfits: [],
      equippedOutfits: [],
    });
    await pageB.getByTestId('exchange-done').click();

    await enterCode(pageA, 'exchange-thankyou-input', 'exchange-redeem', thankYouCode);
    await expect(pageA.getByTestId('exchange-notice')).toContainText('Luna');
    await expect(pageA.locator('.coins')).toHaveText('🪙 7');
    const sentSave = await savedGame(pageA);
    expect(sentSave.pets).toHaveLength(1);
    expect(sentSave.pets[0]).toMatchObject({
      id: 'pet-1',
      definitionId: 'kitten',
      name: 'mimi',
      ownedOutfits: ['sunglasses-cool'],
      equippedOutfits: ['sunglasses-cool'],
    });

    await pageA.reload();
    await expect(pageA.locator('[data-testid="pet"][data-pet-id="pet-1"]')).toBeVisible();
    await expect(pageA.locator('[data-testid="pet"][data-pet-id="pet-2"]')).toHaveCount(0);
    await expect(
      pageA.locator('[data-testid="pet"][data-pet-id="pet-1"] .pet-overlay-sunglasses-cool'),
    ).toBeVisible();
    await expect(pageA.locator('.coins')).toHaveText('🪙 7');

    await pageB.reload();
    await expect(pageB.locator('[data-testid="pet"][data-pet="kitten"]')).toHaveCount(2);
    const persistedReceiver = await savedGame(pageB);
    expect(persistedReceiver.pets.map((entry) => entry.id)).toEqual(['pet-1', received.id]);
  } finally {
    await contextA.close();
    await contextB.close();
  }
});
