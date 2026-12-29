import { readFileSync } from 'node:fs';
import { expect, test, type BrowserContext, type Dialog, type Page } from '@playwright/test';
import { STORAGE_KEY } from '../../src/engine/storage';
import type { Config, PetDefinition, SavedPet } from '../../src/engine/types';
import { PALETTE_CSS_VARS, PALETTE_ROLES } from '../../src/ui/pet-coat';

const SAVE_KEY = STORAGE_KEY;
const CLEAR_FLAG = 'kitten-game-e2e-cleared';
const SEED_FLAG = 'kitten-game-e2e-seeded';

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
  await page.goto('/');
}

async function startWithSave(
  page: Page,
  mutate: (save: Record<string, unknown>) => void,
): Promise<void> {
  await page.addInitScript(initStartScript, { key: SAVE_KEY });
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

/** Drags a grown Pet onto the always-present Wardrobe to open its Closet. */
async function openCloset(page: Page, petId = 'kitten'): Promise<void> {
  await expect(page.getByTestId('placed-wardrobe')).toBeVisible();
  await expect(page.locator(`[data-testid="pet"][data-pet="${petId}"]`)).toBeVisible();
  await page.evaluate((id) => {
    const pet = document.querySelector<HTMLElement>(`[data-testid="pet"][data-pet="${id}"]`)!;
    const wardrobe = document.querySelector<HTMLElement>('[data-testid="placed-wardrobe"]')!;
    const petBounds = pet.getBoundingClientRect();
    const wardrobeBounds = wardrobe.getBoundingClientRect();
    const start = {
      pointerId: 11,
      pointerType: 'touch',
      clientX: petBounds.x + petBounds.width / 2,
      clientY: petBounds.y + petBounds.height / 2,
      bubbles: true,
    };
    const end = {
      pointerId: 11,
      pointerType: 'touch',
      clientX: wardrobeBounds.x + wardrobeBounds.width / 2,
      clientY: wardrobeBounds.y + wardrobeBounds.height / 2,
      bubbles: true,
    };
    pet.dispatchEvent(new PointerEvent('pointerdown', start));
    window.dispatchEvent(new PointerEvent('pointermove', end));
    window.dispatchEvent(new PointerEvent('pointerup', end));
  }, petId);
  await expect(page.getByTestId('closet-stage')).toBeVisible();
}

/** The starting Pet of a seeded save. */
function startingPet(save: Record<string, unknown>): SavedPet {
  return (save.pets as SavedPet[])[0];
}

/** Drags a grown Pet to a room-percentage position. */
async function dragPetToRoomPosition(
  page: Page,
  petId: string,
  xPercent: number,
  yPercent: number,
): Promise<void> {
  await page.evaluate(
    ({ id, x, y }) => {
      const room = document.querySelector<HTMLElement>('.room')!;
      const roomBounds = room.getBoundingClientRect();
      const pet = document.querySelector<HTMLElement>(`[data-testid="pet"][data-pet="${id}"]`)!;
      const petBounds = pet.getBoundingClientRect();
      const start = {
        pointerId: 13,
        pointerType: 'touch',
        clientX: petBounds.x + petBounds.width / 2,
        clientY: petBounds.y + petBounds.height / 2,
        bubbles: true,
      };
      const end = {
        pointerId: 13,
        pointerType: 'touch',
        clientX: roomBounds.left + roomBounds.width * (x / 100),
        clientY: roomBounds.top + roomBounds.height * (y / 100),
        bubbles: true,
      };
      pet.dispatchEvent(new PointerEvent('pointerdown', start));
      window.dispatchEvent(new PointerEvent('pointermove', end));
      window.dispatchEvent(new PointerEvent('pointerup', end));
    },
    { id: petId, x: xPercent, y: yPercent },
  );
}

/** A Pet's saved name, read back from localStorage. */
async function savedPetName(page: Page, petId = 'kitten'): Promise<string> {
  return page.evaluate(
    ({ key, id }) => {
      const raw = localStorage.getItem(key);
      const save = raw ? JSON.parse(raw) : null;
      const pet = save?.pets?.find((entry: { id: string }) => entry.id === id);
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
  const roomLayer = page.locator('.room');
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
  const roomLayer = page.locator('.room');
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
  await expect(page.locator('.furniture')).toHaveCount(2);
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
  await expect(page.getByTestId('pet-name')).toBeVisible();

  // Accepting resets to a fresh game, closes the dialog, and persists.
  page.once('dialog', (dialog) => void dialog.accept());
  await overlay.getByTestId('reset-game').click();
  await expect(overlay).toHaveCount(0);
  await expect(page.getByTestId('egg')).toBeVisible();
  await expect(page.locator('.coins')).toHaveText('🪙 1');
  await expect(page.getByTestId('pet-name')).toHaveCount(0);
  await expect(page.locator('#room')).toHaveJSProperty('inert', false);
  await expect(settingsButton).toBeFocused();

  await page.reload();
  await expect(page.getByTestId('egg')).toBeVisible();
  await expect(page.locator('.coins')).toHaveText('🪙 1');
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

  // The kitten must show a default name the moment it grows up, without a reload.
  const name = page.getByTestId('pet-name');
  await expect(name).toBeVisible({ timeout: 8000 });
  await expect(name).toHaveText(prompt.defaultValue);

  // The name round-trips through a reload.
  await page.reload();
  await expect(name).toBeVisible();
  await expect(name).toHaveText(prompt.defaultValue);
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
  await expect.poll(() => savedPetName(page)).toBe('Snowball');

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
  expect(await savedPetName(page)).toBe('Snowball');

  // The saved name flows into the Grown Pet's name label.
  await page.keyboard.press('d');
  await page.getByTestId('debug-grow-up').click();
  await expect(page.getByTestId('pet-name')).toHaveText('Snowball');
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
  await expect.poll(() => savedPetName(page)).toBe(prompt.defaultValue);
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
  await expect.poll(() => savedPetName(page)).toBe(prompt.defaultValue);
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
  await expect.poll(() => savedPetName(page)).toBe('Tickly');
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

  const name = page.getByTestId('pet-name');
  await expect(name).toBeVisible({ timeout: 8000 });
  expect(kittenNames).toContain((await name.textContent()) ?? '');
  expect(dialogs).toEqual([]);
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

test('completing the cannon minigame awards one coin', async ({ page }) => {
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
  await expect(page.locator('.coins')).toHaveText('🪙 2');
  await expect(page.getByTestId('minigame-reward')).toBeVisible();
  await expect(page.getByTestId('minigame-reward')).toBeHidden({ timeout: 4000 });
});

test('completing the cookie-jump minigame awards one coin', async ({ page }) => {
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
    // Wait for the jump arc to resolve: either the button re-enables (landed)
    // or the scene disappears (round over).
    await page.waitForFunction(
      () => {
        const jump = document.querySelector<HTMLButtonElement>('[data-testid="cookie-jump-jump"]');
        return !jump || !jump.disabled;
      },
      undefined,
      { timeout: 5000, polling: 16 },
    );
  }

  await expect(page.getByTestId('cookie-jump-scene')).toBeHidden();
  await expect(page.locator('.coins')).toHaveText('🪙 2');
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

  const kittenNames: string[] = JSON.parse(
    readFileSync(new URL('../../public/config/game.json', import.meta.url), 'utf-8'),
  ).pets.list[0].defaultNames;
  const prompt = captureNextPrompt(page, (dialog) => {
    void dialog.dismiss();
  });
  await page.getByTestId('debug-instant-hatch').click();
  await expect(page.getByTestId('hatchling')).toBeVisible();
  expect(kittenNames).toContain(prompt.defaultValue);
  await expect.poll(() => savedPetName(page)).toBe(prompt.defaultValue);

  await page.getByTestId('debug-grow-up').click();
  await expect(page.getByTestId('pet')).toBeVisible();
  await expect(page.getByTestId('pet-name')).toHaveText(prompt.defaultValue);
  // 3 starting cookies + 3 from the debug action = 6, capped display at 3.
  await expect(page.getByTestId('snack-box')).toHaveAttribute('data-cookies', '3');

  await page.reload();
  await expect(page.getByTestId('pet')).toBeVisible();
  await expect(page.locator('.coins')).toHaveText('🪙 6');

  await page.getByTestId('debug-reset-game').click();
  await expect(page.getByTestId('egg')).toBeVisible();
  await expect(page.locator('.coins')).toHaveText('🪙 1');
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

test('buying and removing a room item persists across reload', async ({ page }) => {
  await startWithSave(page, (save) => {
    save.coins = 5;
  });

  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-action-sofa').click();
  await page.getByTestId('leave-catalog').click();
  await expect(page.getByTestId('placed-sofa')).toBeVisible();

  // Clicking a placed item in the room does not remove it.
  await page.getByTestId('placed-sofa').click();
  await expect(page.getByTestId('placed-sofa')).toBeVisible();

  // Removing happens from the shop instead.
  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-action-sofa').click();
  await page.getByTestId('leave-catalog').click();
  await expect(page.getByTestId('placed-sofa')).toBeHidden();

  await page.reload();
  await page.getByTestId('open-catalog').click();
  await expect(page.getByTestId('catalog-action-sofa')).toHaveText('Platzieren');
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
      id: 'capybara',
      name: 'Mocha',
      position: { x: 70, y: 82 },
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
  // Capybara and reindeer are for sale; the starting kitten hatches from the free egg.
  await expect(page.getByTestId('catalog-egg-capybara')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-reindeer')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-reindeer')).toContainText('Rentier');
  await expect(page.getByTestId('catalog-egg-reindeer')).toContainText('🪙 5');
  await expect(page.getByTestId('catalog-egg-kitten')).toHaveCount(0);
  await expect(page.getByTestId('catalog-action-egg-capybara')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-capybara')).toHaveText('Immer nur ein Ei auf einmal!');
  await expect(page.getByTestId('catalog-action-egg-reindeer')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-reindeer')).toHaveText('Immer nur ein Ei auf einmal!');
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
  // The bought pet is no longer offered; the reindeer egg stays for sale and is
  // disabled while the capybara egg waits.
  await expect(page.getByTestId('catalog-egg-capybara')).toHaveCount(0);
  await expect(page.getByTestId('catalog-egg-reindeer')).toBeVisible();
  await expect(page.getByTestId('catalog-action-egg-reindeer')).toBeDisabled();
  await expect(page.getByTestId('catalog-egg-busy-reindeer')).toHaveText('Immer nur ein Ei auf einmal!');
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
  await expect.poll(() => savedPetName(page, 'capybara')).toBe(prompt.defaultValue);
  await feedHatchling(page);

  const capybara = page.locator('[data-testid="pet"][data-pet="capybara"]');
  await expect(capybara).toBeVisible({ timeout: 8000 });
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.getByTestId('pet')).toHaveCount(2);
  // Each Pet renders its own sprite, not the other's.
  await expect(capybara.locator('.pet svg #cy-iris')).toHaveCount(1);
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"] .pet svg #iris')).toHaveCount(1);
  // Both pets have their own name chip in the HUD; the capybara keeps its default.
  await expect(page.getByTestId('pet-name')).toHaveCount(2);
  await expect(page.locator('[data-testid="pet-name"][data-pet="capybara"]')).toHaveText(
    prompt.defaultValue,
  );
  expect(await page.getByTestId('pet-name').allTextContents()).toEqual([
    expect.any(String),
    prompt.defaultValue,
  ]);

  await page.reload();
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet-name"][data-pet="capybara"]')).toHaveText(
    prompt.defaultValue,
  );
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
      id: 'capybara',
      name: 'Mocha',
      position: { x: 70, y: 82 },
      ownedOutfits: [],
      equippedOutfits: [],
    });
    save.coins = 8;
  });

  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-category-eggs').click();
  // Only the reindeer egg is left to buy; the kitten and capybara are already owned.
  await expect(page.getByTestId('catalog-egg-kitten')).toHaveCount(0);
  await expect(page.getByTestId('catalog-egg-capybara')).toHaveCount(0);
  const reindeerCard = page.getByTestId('catalog-egg-reindeer');
  await expect(reindeerCard).toBeVisible();
  await expect(reindeerCard).toContainText('Rentier');
  await expect(reindeerCard).toContainText('🪙 5');
  await expect(reindeerCard.locator('img')).toHaveAttribute('src', reindeerDefinition.assets.egg);
  await page.getByTestId('catalog-action-egg-reindeer').click();
  // The egg costs 5 coins, and owning all three pets empties the Eggs category.
  await expect(page.locator('.coins')).toHaveText('🪙 3');
  await expect(page.getByTestId('catalog-egg-reindeer')).toHaveCount(0);
  await expect(page.getByTestId('catalog-eggs-empty')).toHaveText('Du hast schon alle Haustiere!');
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
  await expect.poll(() => savedPetName(page, 'reindeer')).toBe(reindeerChosenName);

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
  // Every grown Pet has its own name chip in the HUD; the reindeer keeps the name chosen at hatch.
  await expect(page.getByTestId('pet-name')).toHaveCount(3);
  const reindeerName = page.locator('[data-testid="pet-name"][data-pet="reindeer"]');
  await expect(reindeerName).toBeVisible();
  await expect(reindeerName).toHaveText(reindeerChosenName);
  await expect(page.locator('[data-testid="pet-name"][data-pet="kitten"]')).toHaveText('Mimi');
  await expect(page.locator('[data-testid="pet-name"][data-pet="capybara"]')).toHaveText('Mocha');

  // The reindeer's own Closet opens from the Wardrobe, and outfits stay per Pet.
  await openCloset(page, 'reindeer');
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
  await dragPetToRoomPosition(page, 'reindeer', 62, 82);
  const positionBeforeReload = await page
    .locator('[data-testid="pet"][data-pet="reindeer"]')
    .evaluate((el) => ({
      x: Number.parseFloat((el as HTMLElement).style.left),
      y: Number.parseFloat((el as HTMLElement).style.top),
    }));
  expect(positionBeforeReload.x).toBeCloseTo(62, 1);
  expect(positionBeforeReload.y).toBeCloseTo(82, 1);
  const savedPosition = await page.evaluate((key) => {
    const save = JSON.parse(localStorage.getItem(key)!);
    const savedReindeer = save.pets.find((pet: { id: string }) => pet.id === 'reindeer');
    return savedReindeer.position;
  }, SAVE_KEY);
  expect(savedPosition.x).toBeCloseTo(positionBeforeReload.x, 3);
  expect(savedPosition.y).toBeCloseTo(positionBeforeReload.y, 3);

  // All three Pets keep their names, outfits, and the reindeer's position after a reload.
  await page.reload();
  const reloadedReindeer = page.locator('[data-testid="pet"][data-pet="reindeer"]');
  await expect(reloadedReindeer).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();
  await expect(reloadedReindeer.locator('.pet-overlay-sunglasses-cool')).toBeVisible();
  await expect(page.getByTestId('pet-name')).toHaveCount(3);
  await expect(page.locator('[data-testid="pet-name"][data-pet="reindeer"]')).toHaveText(
    reindeerChosenName,
  );
  await expect.poll(() => savedPetName(page, 'reindeer')).toBe(reindeerChosenName);
  await expect(page.locator('.coins')).toHaveText('🪙 1');
  const positionAfterReload = await reloadedReindeer.evaluate((el) => ({
    x: Number.parseFloat((el as HTMLElement).style.left),
    y: Number.parseFloat((el as HTMLElement).style.top),
  }));
  expect(positionAfterReload.x).toBeCloseTo(positionBeforeReload.x, 2);
  expect(positionAfterReload.y).toBeCloseTo(positionBeforeReload.y, 2);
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
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    startingPet(save).name = 'Mimi';
  });

  const room = page.locator('#room');
  const roomBox = (await room.boundingBox())!;
  const titleTops: number[] = [];

  async function expectDialogLayout(testId: string, title: string): Promise<void> {
    const back = page.getByTestId(testId);
    await expect(back).toBeVisible();
    // Icon-only: no visible "Back to room" text.
    await expect(back).toHaveText('');
    await expect(back).toHaveAttribute('aria-label', 'Zurück zum Zimmer');
    await expect(back).toHaveAttribute('title', 'Zurück zum Zimmer');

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

    // The old bottom "Back to room" button is gone: the icon button is the
    // only control named "Zurück zum Zimmer", and no such text is visible.
    await expect(page.getByRole('button', { name: 'Zurück zum Zimmer' })).toHaveCount(1);
    await expect(room).not.toContainText('Zurück zum Zimmer');
  }

  await page.getByTestId('open-catalog').click();
  await expectDialogLayout('leave-catalog', 'Laden');
  await page.getByTestId('leave-catalog').click();
  await expect(page.getByTestId('placed-wardrobe')).toBeVisible();

  await openCloset(page);
  await expectDialogLayout('leave-closet', 'Mimis Schrank');
  await page.getByTestId('leave-closet').click();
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

test("the pet's name can be changed by tapping it", async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
  });

  // A default name is assigned at startup, so only the label shows; before
  // the fix the name button was gone and the name could never be edited.
  const label = page.getByTestId('pet-name');
  await expect(label).toBeVisible();
  await expect(page.getByTestId('name-pet')).toBeHidden();

  page.once('dialog', (dialog) => dialog.accept('Snowball'));
  await label.click();
  await expect(label).toHaveText('Snowball');

  await page.reload();
  await expect(page.getByTestId('pet-name')).toHaveText('Snowball');
});

test('two grown pets have their own name, reaction, and drag', async ({ page }) => {
  await startWithSave(page, (save) => {
    const pets = save.pets as SavedPet[];
    const kitten = pets[0];
    kitten.stage = 'grown';
    kitten.name = 'Mimi';
    pets.push({
      ...kitten,
      id: 'capybara',
      name: 'Mocha',
      position: { x: 70, y: 82 },
      ownedOutfits: [],
      equippedOutfits: [],
    });
  });

  const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
  const capybara = page.locator('[data-testid="pet"][data-pet="capybara"]');
  await expect(kitten).toBeVisible();
  await expect(capybara).toBeVisible();
  await expect(page.getByTestId('pet-name')).toHaveText(['Mimi', 'Mocha']);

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

  // Renaming the capybara leaves the kitten's name alone.
  page.once('dialog', (dialog) => dialog.accept('Nori'));
  await page.locator('[data-testid="pet-name"][data-pet="capybara"]').click();
  await expect(page.getByTestId('pet-name')).toHaveText(['Mimi', 'Nori']);

  // Dragging the capybara moves only the capybara.
  const drag = await page.evaluate(() => {
    const room = document.querySelector<HTMLElement>('.room')!;
    const roomBounds = room.getBoundingClientRect();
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
      clientX: roomBounds.left + roomBounds.width * 0.8,
      clientY: roomBounds.y + roomBounds.height * 0.84,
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
  expect(drag.during).toContain('left: 80%');
  expect(drag.after).toContain('left: 80%');
  expect(drag.kittenAfter).toBe(drag.kittenBefore);
});

test('touch dragging follows the pointer and drop moves the kitten', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.ownedItems = ['trampoline'];
    save.placedFurniture = ['rug', 'window', 'trampoline'];
  });

  const kitten = page.getByTestId('pet');
  await expect(kitten).toBeVisible();
  const dragResult = await page.evaluate(() => {
    const room = document.querySelector<HTMLElement>('.room')!;
    const roomBounds = room.getBoundingClientRect();
    const kitten = document.querySelector<HTMLElement>('[data-testid="pet"]')!;
    const kittenBounds = kitten.getBoundingClientRect();

    kitten.dispatchEvent(new PointerEvent('pointerdown', {
      pointerId: 7,
      pointerType: 'touch',
      clientX: kittenBounds.x + kittenBounds.width / 2,
      clientY: kittenBounds.y + kittenBounds.height / 2,
      bubbles: true,
    }));
    // Drag to room-% 80% across the wide room layer.
    window.dispatchEvent(new PointerEvent('pointermove', {
      pointerId: 7,
      pointerType: 'touch',
      clientX: roomBounds.left + roomBounds.width * 0.8,
      clientY: roomBounds.y + roomBounds.height * 0.84,
      bubbles: true,
    }));
    const kittenDuringDrag = document.querySelector<HTMLElement>('[data-testid="pet"]');
    const duringDrag = kittenDuringDrag?.getAttribute('style');

    const kittenEl = document.querySelector<HTMLElement>('[data-testid="pet"]')!;
    kittenEl.dispatchEvent(new PointerEvent('pointerup', {
      pointerId: 7,
      pointerType: 'touch',
      clientX: roomBounds.left + roomBounds.width * 0.8,
      clientY: roomBounds.y + roomBounds.height * 0.84,
      bubbles: true,
    }));
    const afterDrop = document.querySelector<HTMLElement>('[data-testid="pet"]')?.getAttribute('style');

    return { duringDrag, afterDrop };
  });

  expect(dragResult.duringDrag).toMatch(/left: 80%;/);
  expect(dragResult.duringDrag).toMatch(/top: 84%;/);
  expect(dragResult.afterDrop).toMatch(/left: 80%;/);
  expect(dragResult.afterDrop).toMatch(/top: 84%;/);

  const itemResult = await page.evaluate(() => {
    const kitten = document.querySelector<HTMLElement>('[data-testid="pet"]')!;
    const kittenBounds = kitten.getBoundingClientRect();

    kitten.dispatchEvent(new PointerEvent('pointerdown', {
      pointerId: 8,
      pointerType: 'touch',
      clientX: kittenBounds.x + kittenBounds.width / 2,
      clientY: kittenBounds.y + kittenBounds.height / 2,
      bubbles: true,
    }));
    const trampoline = document.querySelector<HTMLElement>('[data-testid="placed-trampoline"]')!;
    const trampolineBounds = trampoline.getBoundingClientRect();
    trampoline.dispatchEvent(new PointerEvent('pointermove', {
      pointerId: 8,
      pointerType: 'touch',
      clientX: trampolineBounds.x + trampolineBounds.width / 2,
      clientY: trampolineBounds.y + trampolineBounds.height / 2,
      bubbles: true,
    }));
    trampoline.dispatchEvent(new PointerEvent('pointerup', {
      pointerId: 8,
      pointerType: 'touch',
      clientX: trampolineBounds.x + trampolineBounds.width / 2,
      clientY: trampolineBounds.y + trampolineBounds.height / 2,
      bubbles: true,
    }));

    const kittenAfterDrop = document.querySelector<HTMLElement>('[data-testid="pet"]')!;
    return {
      style: kittenAfterDrop.getAttribute('style'),
      interaction: kittenAfterDrop.getAttribute('data-interaction'),
    };
  });

  expect(itemResult.interaction).toBe('trampoline');
  expect(itemResult.style).toMatch(/left: 12.5%;/);
  expect(itemResult.style).toMatch(/top: 70%;/);
});

test('touch dragging the room background pans the room', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
  });

  const kitten = page.getByTestId('pet');
  await expect(kitten).toBeVisible();

  // The kitten starts centered in the viewport (room 50%, viewport centered on load).
  const kittenBoxBefore = await kitten.boundingBox();

  // Drag the room background (not the kitten) to pan the room right.
  const panResult = await page.evaluate(() => {
    const viewport = document.querySelector<HTMLElement>('#room')!;
    const room = document.querySelector<HTMLElement>('.room')!;
    const roomBounds = room.getBoundingClientRect();
    const startX = roomBounds.left + roomBounds.width / 2;
    const startY = roomBounds.top + roomBounds.height / 2;

    // Touch down on the viewport (the room layer passes pointer events through).
    viewport.dispatchEvent(new PointerEvent('pointerdown', {
      pointerId: 11,
      pointerType: 'touch',
      clientX: startX,
      clientY: startY,
      bubbles: true,
    }));
    // Drag right: the room layer translates left, content shifts left on screen.
    window.dispatchEvent(new PointerEvent('pointermove', {
      pointerId: 11,
      pointerType: 'touch',
      clientX: startX + 300,
      clientY: startY,
      bubbles: true,
    }));
    const transform = getComputedStyle(room).transform;
    window.dispatchEvent(new PointerEvent('pointerup', {
      pointerId: 11,
      pointerType: 'touch',
      clientX: startX + 300,
      clientY: startY,
      bubbles: true,
    }));
    return { transform };
  });

  // Panning right translates the room layer left (negative translateX).
  expect(panResult.transform).not.toBe('none');
  expect(panResult.transform).toContain('-');

  // The kitten (fixed in room coordinates) shifted left on screen as the room moved.
  const kittenBoxAfter = await kitten.boundingBox();
  expect(kittenBoxAfter!.x).toBeLessThan(kittenBoxBefore!.x);
});

test('touch dragging the room background pans the full drag distance on a phone', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
  });

  // Real touch events: the browser must not claim the gesture for native
  // scrolling, or it cancels the pointer after the first move and the pan
  // stops after a few pixels.
  const { before, after } = await panRoomWithTouch(page, context, 200);

  // Dragging right translates the room layer left by the full drag distance.
  expect(translateX(after)).toBeCloseTo(translateX(before) - 200, 0);
});

test('mouse dragging the room background pans the room too', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
  });

  const { before, after } = await panRoomWithMouse(page, 100);
  // Dragging right translates the room layer left by the drag distance.
  expect(translateX(after)).toBeCloseTo(translateX(before) - 100, 0);
});

test('dragging a pet to the right edge autoscrolls the room and stops when released', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 50, y: 84 } });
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
    growPet(save, { position: { x: 50, y: 84 } });
  });
  const { edgeX } = await dragPetToEdgeWithMouse(page, 'left');

  const petAtEdge = (await page.getByTestId('pet').boundingBox())!;
  expect(petAtEdge.x + petAtEdge.width / 2).toBeLessThan(edgeX + 12);

  await page.mouse.up();
  await assertAutoscrollStops(page);
});

test('moving a dragged pet back from the edge stops autoscroll while still held', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 50, y: 84 } });
  });
  const { startY } = await dragPetToEdgeWithMouse(page, 'right');
  const roomBox = (await page.locator('#room').boundingBox())!;

  await page.mouse.move(roomBox.x + roomBox.width / 2, startY, { steps: 5 });
  await assertAutoscrollStops(page);
  await page.mouse.up();
});

test('pointercancel stops a pet edge autoscroll', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 50, y: 84 } });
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
    growPet(save, { position: { x: 50, y: 84 } });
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
    growPet(save, { position: { x: 50, y: 84 } });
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

test('the cookie jar stays fixed bottom-left while the room pans', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
  });

  const jar = page.getByTestId('snack-box');
  await expect(jar).toBeVisible();
  const jarBefore = (await jar.boundingBox())!;

  // The jar is painted above the panning room layer (not hidden behind it).
  const topElement = await page.evaluate(({ x, y }) => {
    const el = document.elementFromPoint(x, y);
    return el?.closest('[data-testid="snack-box"]') !== null;
  }, { x: jarBefore.x + jarBefore.width / 2, y: jarBefore.y + jarBefore.height / 2 });
  expect(topElement).toBe(true);

  // Pan the room with a mouse drag on the background.
  await panRoomWithMouse(page, 100);

  // The jar did not move with the room.
  const jarAfter = (await jar.boundingBox())!;
  expect(jarAfter.x).toBeCloseTo(jarBefore.x, 1);
  expect(jarAfter.y).toBeCloseTo(jarBefore.y, 1);
});

test('room panning is drag-only: no wheel, no scrollbar', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
  });

  const roomLayer = page.locator('.room');

  // The room starts centered on load, so it already has a non-none transform.
  const transformBefore = await roomLayer.evaluate((el) => getComputedStyle(el).transform);

  // Wheel on the room background must not change the pan.
  const roomBox = await roomLayer.boundingBox();
  const startX = roomBox!.x + roomBox!.width / 2;
  const startY = roomBox!.y + roomBox!.height / 2;
  await page.mouse.move(startX, startY);
  await page.mouse.wheel(0, -300);
  await page.waitForTimeout(100);
  const transformAfterWheel = await roomLayer.evaluate((el) => getComputedStyle(el).transform);
  expect(transformAfterWheel).toBe(transformBefore);

  // The room viewport must not show a scrollbar.
  const viewport = page.locator('#room');
  const overflow = await viewport.evaluate((el) => getComputedStyle(el).overflow);
  expect(overflow).toContain('hidden');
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
  // Measure against the viewport width (#room), not the 3× .room pan layer.
  const sofaWidth = await page.evaluate(() => {
    const viewport = document.querySelector<HTMLElement>('#room')!.getBoundingClientRect();
    const sofa = document.querySelector<HTMLElement>('[data-testid="placed-sofa"]')!.getBoundingClientRect();
    return (sofa.width / viewport.width) * 100;
  });
  expect(sofaWidth).toBeGreaterThan(50);

  // Drag the kitten onto the sofa, which sits above the walkable floor bounds (y=66 < 70).
  const dropResult = await page.evaluate(() => {
    const room = document.querySelector<HTMLElement>('.room')!;
    const bounds = room.getBoundingClientRect();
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
    return {
      style: after.getAttribute('style'),
      interaction: after.getAttribute('data-interaction'),
    };
  });

  // The nap starts at the sofa's spot, above the walkable floor bounds.
  expect(dropResult.interaction).toBe('sofa');
  expect(dropResult.style).toMatch(/left: 63.7%;/);
  expect(dropResult.style).toMatch(/top: 58%;/);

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
    const room = document.querySelector<HTMLElement>('.room')!;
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
    const liveRoom = document.querySelector<HTMLElement>('.room')!;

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
    kitten.position = { x: 58, y: 82 };
    pets.push({
      ...kitten,
      id: 'capybara',
      name: 'Mocha',
      position: { x: 42, y: 75 },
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

  // Room-% per second along each pet's leftward walk.
  const measureSpeeds = () =>
    page.evaluate(async () => {
      const readLeft = (petId: string) =>
        parseFloat(
          document.querySelector<HTMLElement>(`[data-testid="pet"][data-pet="${petId}"]`)!.style
            .left,
        );
      const before = { kitten: readLeft('kitten'), capybara: readLeft('capybara') };
      const start = performance.now();
      await new Promise((resolve) => setTimeout(resolve, 400));
      const after = { kitten: readLeft('kitten'), capybara: readLeft('capybara') };
      const seconds = (performance.now() - start) / 1000;
      return {
        kitten: (before.kitten - after.kitten) / seconds,
        capybara: (before.capybara - after.capybara) / seconds,
      };
    });

  await page.mouse.move(5, 5);
  const free = await measureSpeeds();

  const box = (await kitten.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const hovered = await measureSpeeds();

  await page.mouse.move(5, 5);
  const freeAgain = await measureSpeeds();

  expect(free.kitten).toBeGreaterThan(5.8);
  expect(free.kitten).toBeLessThan(7.3);
  expect(hovered.kitten / free.kitten).toBeGreaterThan(0.25);
  expect(hovered.kitten / free.kitten).toBeLessThan(0.55);
  expect(hovered.capybara / free.capybara).toBeGreaterThan(0.85);
  expect(hovered.capybara / free.capybara).toBeLessThan(1.15);
  expect(freeAgain.kitten / free.kitten).toBeGreaterThan(0.85);
  expect(freeAgain.kitten / free.kitten).toBeLessThan(1.15);
});

test('a pet resumes full-speed wandering after a finger drops it', async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    startingPet(save).position = { x: 58, y: 82 };
  });

  const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(kitten).toBeVisible();
  await expect(kitten).toHaveAttribute('data-walking', 'true', { timeout: 5000 });

  await page.evaluate(() => {
    const room = document.querySelector<HTMLElement>('.room')!;
    const bounds = room.getBoundingClientRect();
    const pet = document.querySelector<HTMLElement>('[data-testid="pet"][data-pet="kitten"]')!;
    const box = pet.getBoundingClientRect();
    const start = {
      pointerId: 31,
      pointerType: 'touch',
      clientX: box.x + box.width / 2,
      clientY: box.y + box.height / 2,
      bubbles: true,
    };
    const end = {
      pointerId: 31,
      pointerType: 'touch',
      clientX: bounds.left + bounds.width * 0.5,
      clientY: bounds.top + bounds.height * 0.82,
      bubbles: true,
    };
    pet.dispatchEvent(new PointerEvent('pointerdown', start));
    window.dispatchEvent(new PointerEvent('pointermove', end));
    document
      .querySelector<HTMLElement>('[data-testid="pet"][data-pet="kitten"]')!
      .dispatchEvent(new PointerEvent('pointerup', end));
  });

  const speed = await page.evaluate(async () => {
    const readLeft = () =>
      parseFloat(
        document.querySelector<HTMLElement>('[data-testid="pet"][data-pet="kitten"]')!.style.left,
      );
    const startLeft = readLeft();
    const start = performance.now();
    await new Promise((resolve) => setTimeout(resolve, 400));
    const endLeft = readLeft();
    return ((startLeft - endLeft) / (performance.now() - start)) * 1000;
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
    startingPet(save).position = { x: 88, y: 80 };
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
    startingPet(save).position = { x: 88, y: 80 };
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
  // sprite instead of drifting away from it.
  const samples = await page.evaluate(async () => {
    const wrap = document.querySelector<HTMLElement>('[data-testid="pet"]')!;
    const layer = wrap.querySelector<HTMLElement>('.pet-layer')!;
    const overlays = [...wrap.querySelectorAll<HTMLElement>('.pet-overlay')];
    const out: { layerTop: number; offsets: number[][] }[] = [];
    const start = performance.now();
    while (performance.now() - start < 800) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const width = layer.clientWidth;
      out.push({
        layerTop: layer.getBoundingClientRect().top,
        offsets: overlays.map((el) => [el.offsetLeft / width, el.offsetTop / width]),
      });
    }
    return out;
  });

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
  await expect(jar).toHaveAttribute('data-cookies', '3');

  // Eat all three cookies: the jar empties and feeding stops working.
  for (let i = 0; i < 3; i++) {
    await jar.click();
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
  await page.getByTestId('leave-catalog').click();
  await expect(jar).toHaveAttribute('data-cookies', '3');
  await expect(page.locator('.coins')).toHaveText('🪙 1');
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

  // Drag the kitten onto the desired item to satisfy the desire.
  await page.evaluate(() => {
    const pet = document.querySelector<HTMLElement>('[data-testid="pet"]')!;
    const trampoline = document.querySelector<HTMLElement>('[data-testid="placed-trampoline"]')!;
    const petBounds = pet.getBoundingClientRect();
    const trampolineBounds = trampoline.getBoundingClientRect();
    const start = {
      pointerId: 12,
      pointerType: 'touch',
      clientX: petBounds.x + petBounds.width / 2,
      clientY: petBounds.y + petBounds.height / 2,
      bubbles: true,
    };
    const end = {
      pointerId: 12,
      pointerType: 'touch',
      clientX: trampolineBounds.x + trampolineBounds.width / 2,
      clientY: trampolineBounds.y + trampolineBounds.height / 2,
      bubbles: true,
    };
    pet.dispatchEvent(new PointerEvent('pointerdown', start));
    window.dispatchEvent(new PointerEvent('pointermove', end));
    window.dispatchEvent(new PointerEvent('pointerup', end));
  });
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
  await expect(page.locator('.furniture')).toHaveCount(2);
  for (const id of ['toggle-prompts', 'open-minigame', 'open-catalog']) {
    await expect(page.getByTestId(id)).toBeVisible();
  }

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.reload();
  await expect(page.getByTestId('egg')).toBeVisible();
  await expect(page.locator('.furniture')).toHaveCount(2);

  expect(problems).toEqual([]);
});

test('controls sit in the upper area; the name label joins the coin row', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.coins = 5;
  });

  // The name label lives in the HUD row next to the coins, not inside the room.
  const hud = page.locator('#hud');
  await expect(hud.getByTestId('pet-name')).toBeVisible();
  await expect(page.locator('#room').getByTestId('pet-name')).toHaveCount(0);

  // The settings hamburger sits at the HUD right; language moved into its dialog.
  await expect(hud.getByTestId('open-settings')).toBeVisible();
  await expect(hud.getByTestId('language-selector')).toHaveCount(0);
  await expect(page.locator('#room').getByTestId('settings-overlay')).toHaveCount(0);

  // HUD layout: coins left, name centered, settings right.
  const hudBox = (await hud.boundingBox())!;
  const nameBox = (await hud.getByTestId('pet-name').boundingBox())!;
  const settingsBox = (await hud.getByTestId('open-settings').boundingBox())!;
  const coinsBox = (await hud.locator('.coins').boundingBox())!;
  const nameCenter = nameBox.x + nameBox.width / 2;
  expect(Math.abs(nameCenter - (hudBox.x + hudBox.width / 2))).toBeLessThan(30);
  expect(settingsBox.x).toBeGreaterThan(nameBox.x + nameBox.width);
  expect(coinsBox.x).toBeLessThan(nameBox.x);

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

  // The rename flow still works from the HUD row.
  page.once('dialog', (dialog) => dialog.accept('Snowball'));
  await hud.getByTestId('pet-name').click();
  await expect(hud.getByTestId('pet-name')).toHaveText('Snowball');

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
  expect(config.pets.list.map((pet: { id: string }) => pet.id)).toEqual(['kitten', 'capybara', 'reindeer']);
  expect(
    config.pets.list.every((pet: { eggPrice?: number }) => (pet.eggPrice ?? 0) > 0),
  ).toBe(true);

  // floor(0.4 * 3) = 1, so this fresh save starts with the capybara.
  await startFresh(page, { starterRandom: 0.4 });
  await page.waitForFunction((key) => localStorage.getItem(key) !== null, SAVE_KEY);
  const save = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), SAVE_KEY);
  expect(save.version).toBe(5);
  expect(save.pets).toHaveLength(1);
  expect((save.pets as { id: string }[])[0].id).toBe('capybara');
  await expect(page.getByTestId('egg').locator('#cy-shell')).toHaveCount(1);

  await page.getByTestId('open-catalog').click();
  await page.getByTestId('catalog-category-eggs').click();
  await expect(page.getByTestId('catalog-egg-capybara')).toHaveCount(0);
  await expect(page.getByTestId('catalog-egg-kitten')).toBeVisible();
  await expect(page.getByTestId('catalog-egg-reindeer')).toBeVisible();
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
      pets: { coat: { palette: string; pattern: string } }[];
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
        pets: { coat: { palette: string; pattern: string } }[];
      };
      return save.pets[0].coat;
    }, SAVE_KEY);
  const expectPalette = (state: RenderedCoatState, paletteId: string) => {
    expect(state.palette).toBe(paletteId);
    const palette = kittenPalettes[paletteId];
    for (const role of PALETTE_ROLES) {
      expect(state.customProperties[role], `${role} custom property`).toBe(palette[role]);
    }
  };

  await expect(page.getByTestId('egg')).toBeVisible();
  await expect.poll(readSavedCoat).toEqual({ palette: 'ginger', pattern: 'socks' });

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

  await expect.poll(readSavedCoat).toEqual({ palette: 'ginger', pattern: 'socks' });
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
  expect(await readSavedCoat()).toEqual({ palette: 'ginger', pattern: 'socks' });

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
  await expect.poll(readSavedCoat).toEqual({ palette: 'smoke', pattern: 'calico' });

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
    growPet(save, { coat: { palette: 'ginger', pattern: 'plain' } });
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

test('each interactable is at least ~2× pet sprite width, stays in room, and does not overlap', async ({ page }) => {
  await startWithSave(page, (save) => {
    startingPet(save).stage = 'grown';
    save.ownedItems = ['sofa', 'trampoline', 'swing'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa', 'trampoline', 'swing'];
  });

  const interactables = ['wardrobe', 'sofa', 'trampoline', 'swing'];

  await expect(page.getByTestId('pet')).toBeVisible();
  for (const id of interactables) {
    await expect(page.getByTestId(`placed-${id}`)).toBeVisible();
  }

  const result = await page.evaluate((ids) => {
    const viewport = document.querySelector<HTMLElement>('#room')!;
    const viewportBox = viewport.getBoundingClientRect();
    const pet = document.querySelector<HTMLElement>('[data-testid="pet"]')!;
    const petBox = pet.getBoundingClientRect();
    const petWidth = petBox.width;

    // The room canvas is 300% wide and maps to 100% of the viewport width, so
    // 1 room-% = 3% of the viewport width = 3cqw. A furniture width in cqw is
    // its screen width as a percent of the viewport width.
    const boxes: Record<string, { left: number; right: number; top: number; bottom: number; width: number; roomX: number; roomWidth: number }> = {};
    for (const id of ids) {
      const el = document.querySelector<HTMLElement>(`[data-testid="placed-${id}"]`);
      if (!el) continue;
      const b = el.getBoundingClientRect();
      const roomX = Number((el.style.left ?? '0').replace('%', ''));
      // Width in cqw = screen width as % of viewport width; room-% = cqw / 3.
      const roomWidth = ((b.width / viewportBox.width) * 100) / 3;
      boxes[id] = {
        left: b.left,
        right: b.right,
        top: b.top,
        bottom: b.bottom,
        width: b.width,
        roomX,
        roomWidth,
      };
    }

    // Each interactable must be at least ~2× the pet sprite width.
    const minWidth = petWidth * 2;
    const tooNarrow: string[] = [];
    for (const [id, box] of Object.entries(boxes)) {
      if (box.width < minWidth) tooNarrow.push(id);
    }

    // Each interactable's room position must stay within the room canvas (0–100%).
    const outOfRoom: string[] = [];
    for (const [id, box] of Object.entries(boxes)) {
      const half = box.roomWidth / 2;
      if (box.roomX - half < 0 || box.roomX + half > 100) outOfRoom.push(id);
    }

    // No two interactables may horizontally overlap (in room coordinates).
    const overlapping: string[] = [];
    const sorted = Object.entries(boxes).sort((a, b) => a[1].roomX - b[1].roomX);
    for (let i = 0; i < sorted.length - 1; i++) {
      const [idA, boxA] = sorted[i];
      const [idB, boxB] = sorted[i + 1];
      if (boxA.roomX + boxA.roomWidth / 2 > boxB.roomX - boxB.roomWidth / 2) overlapping.push(`${idA}-${idB}`);
    }

    return { tooNarrow, outOfRoom, overlapping, boxes };
  }, interactables);

  expect(result.tooNarrow).toEqual([]);
  expect(result.outOfRoom).toEqual([]);
  expect(result.overlapping).toEqual([]);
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
    id: 'capybara',
    name: 'Mocha',
    position: { ...(position ?? { x: 70, y: 82 }) },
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
    const images = [...document.querySelectorAll<HTMLImageElement>('.room img')];
    return images.length > 0 && images.every((img) => img.complete && img.naturalWidth > 0);
  });
  await page.evaluate(() => new Promise<void>((resolve) => requestAnimationFrame(() => resolve())));
}

/** Rendered bottom edge of an element, used to prove ground-line geometry. */
async function renderedBottom(page: Page, selector: string): Promise<number> {
  return page.evaluate(
    (selector) => document.querySelector<HTMLElement>(selector)!.getBoundingClientRect().bottom,
    selector,
  );
}

/** Pans the room horizontally so a room-x percentage sits as near center as possible. */
async function panRoomToX(page: Page, roomXPercent: number): Promise<void> {
  await waitForRoomImages(page);
  const metrics = await page.evaluate(() => {
    const viewport = document.querySelector<HTMLElement>('#room')!;
    const layer = document.querySelector<HTMLElement>('.room')!;
    const viewportRect = viewport.getBoundingClientRect();
    return {
      layerWidth: layer.getBoundingClientRect().width,
      viewportWidth: viewportRect.width,
      viewportLeft: viewportRect.left,
      viewportTop: viewportRect.top,
      viewportHeight: viewportRect.height,
      transform: getComputedStyle(layer).transform,
    };
  });
  const maxPan = Math.max(0, metrics.layerWidth - metrics.viewportWidth);
  const targetPan = Math.min(
    Math.max((roomXPercent / 100) * metrics.layerWidth - metrics.viewportWidth / 2, 0),
    maxPan,
  );
  const delta = targetPan - -translateX(metrics.transform);
  if (Math.abs(delta) < 0.5) return;
  await page.evaluate(
    ({ startX, startY, delta }) => {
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
    },
    {
      startX: metrics.viewportLeft + metrics.viewportWidth / 2,
      startY: metrics.viewportTop + metrics.viewportHeight * 0.25,
      delta,
    },
  );
}

interface OverlapHit {
  overlap: boolean;
  insideOther: boolean;
  targetOnTop: boolean;
  topPet: string | null;
  topPlaced: string | null;
}

function petSelector(petId: string): string {
  return `[data-testid="pet"][data-pet="${petId}"]`;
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
async function startPetDrag(page: Page, petId = 'kitten', pointerId = 61): Promise<void> {
  await page.evaluate(
    ({ petId, pointerId }) => {
      const pet = document.querySelector<HTMLElement>(`[data-testid="pet"][data-pet="${petId}"]`);
      if (!pet) throw new Error(`Pet not found: ${petId}`);
      const bounds = pet.getBoundingClientRect();
      const steps = [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.1, 0.9, 0.05, 0.95];
      let target: HTMLElement | null = null;
      let x = 0;
      let y = 0;
      for (const fy of steps) {
        for (const fx of steps) {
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
    { petId, pointerId },
  );
}

/** Moves an active Pet pointer drag to room-percentage coordinates. */
async function movePetDragTo(
  page: Page,
  petId: string,
  x: number,
  y: number,
  pointerId = 61,
): Promise<void> {
  await page.evaluate(
    ({ x, y, pointerId }) => {
      const layer = document.querySelector<HTMLElement>('.room')!;
      const bounds = layer.getBoundingClientRect();
      window.dispatchEvent(
        new PointerEvent('pointermove', {
          pointerId,
          pointerType: 'touch',
          clientX: bounds.left + (bounds.width * x) / 100,
          clientY: bounds.top + (bounds.height * y) / 100,
          bubbles: true,
        }),
      );
    },
    { x, y, pointerId },
  );
  // The Pet wrapper eases towards the pointer, so wait until it has settled.
  await page.waitForFunction(
    ({ petId, x, y }) => {
      const layer = document.querySelector<HTMLElement>('.room');
      const pet = document.querySelector<HTMLElement>(
        `[data-testid="pet"][data-pet="${petId}"]`,
      );
      if (!layer || !pet) return false;
      const l = layer.getBoundingClientRect();
      const p = pet.getBoundingClientRect();
      if (l.width === 0 || l.height === 0 || p.width === 0) return false;
      const cx = ((p.left + p.width / 2 - l.left) / l.width) * 100;
      const cy = ((p.top + p.height / 2 - l.top) / l.height) * 100;
      return Math.abs(cx - x) < 0.3 && Math.abs(cy - y) < 0.3;
    },
    { petId, x, y },
  );
}

/** Releases an active Pet pointer drag at room-percentage coordinates. */
async function endPetDragAt(
  page: Page,
  x: number,
  y: number,
  pointerId = 61,
): Promise<void> {
  await page.evaluate(
    ({ x, y, pointerId }) => {
      const layer = document.querySelector<HTMLElement>('.room')!;
      const bounds = layer.getBoundingClientRect();
      window.dispatchEvent(
        new PointerEvent('pointerup', {
          pointerId,
          pointerType: 'touch',
          clientX: bounds.left + (bounds.width * x) / 100,
          clientY: bounds.top + (bounds.height * y) / 100,
          bubbles: true,
        }),
      );
    },
    { x, y, pointerId },
  );
}

/** Drops the fixed snack box onto a Pet, feeding that Pet directly. */
async function dropSnackOnPet(page: Page, petId: string): Promise<void> {
  await page.evaluate((petId) => {
    const snack = document.querySelector<HTMLElement>('[data-testid="snack-box"]')!;
    const pet = document.querySelector<HTMLElement>(
      `[data-testid="pet"][data-pet="${petId}"]`,
    )!;
    snack.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true }));
    pet.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true }));
  }, petId);
}

/** Pointer-drags a Pet to room-percentage coordinates and drops it there. */
async function dragPetOnto(page: Page, petId: string, x: number, y: number): Promise<void> {
  await startPetDrag(page, petId);
  await waitForRoomImages(page);
  await movePetDragTo(page, petId, x, y);
  await endPetDragAt(page, x, y);
  await waitForRoomImages(page);
}

/** Waits until the browser paints a Pet above an object at their overlap. */
async function waitForPetAbove(page: Page, petId: string, itemId: string): Promise<void> {
  await expect
    .poll(async () => (await hitAtOverlap(page, petId, itemId)).topPet)
    .toBe(petId);
}

test('a Grown Pet paints behind an interactable when its ground line is farther back and in front when closer', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 88, y: 72 } });
    addSecondPet(save, { position: { x: 88, y: 92 } });
    save.ownedItems = [];
    save.placedFurniture = ['rug', 'wardrobe'];
  });

  await expect(page.getByTestId('pet')).toHaveCount(2);
  await expect(page.getByTestId('placed-wardrobe')).toBeVisible();
  await panRoomToX(page, 88);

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
  { id: 'wardrobe', x: 88 },
  { id: 'trampoline', x: 12.5 },
  { id: 'swing', x: 38 },
] as const;

for (const viewport of DEPTH_VIEWPORTS) {
  const frontY = viewport.name === 'phone' ? 90 : 92;
  for (const item of DEPTH_ITEMS) {
    test(`on a ${viewport.name} viewport ${item.id} paints over a Pet behind its ground line and under a Pet in front`, async ({ page }) => {
      await startFrozenRoom(page, viewport, (save) => {
        growPet(save, { position: { x: item.x, y: 72 } });
        addSecondPet(save, { position: { x: item.x, y: frontY } });
        save.ownedItems = Array.from(new Set(['wardrobe', item.id]));
        save.placedFurniture = Array.from(new Set(['rug', 'wardrobe', item.id]));
      });

      await expect(page.getByTestId('pet')).toHaveCount(2);
      await expect(page.getByTestId(`placed-${item.id}`)).toBeVisible();
      await panRoomToX(page, item.x);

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
    await startFrozenRoom(page, viewport, (save) => {
      growPet(save, { position: { x: 63.7, y: 78 } });
      save.ownedItems = ['sofa'];
      save.placedFurniture = ['rug', 'wardrobe', 'sofa'];
    });

    await expect(page.getByTestId('pet')).toBeVisible();
    await expect(page.getByTestId('placed-sofa')).toBeVisible();
    await panRoomToX(page, 63.7);

    const front = await hitAtOverlap(page, 'kitten', 'sofa');
    expect(front.overlap).toBe(true);
    expect(front.topPet).toBe('kitten');
    expect(front.topPlaced).toBeNull();
  });
}

test('on a short landscape viewport a Pet can pass behind the sofa', async ({ page }) => {
  await startFrozenRoom(page, { width: 844, height: 390 }, (save) => {
    growPet(save, { position: { x: 63.7, y: 70 } });
    save.ownedItems = ['sofa'];
    save.placedFurniture = ['rug', 'wardrobe', 'sofa'];
  });

  await expect(page.getByTestId('pet')).toBeVisible();
  await expect(page.getByTestId('placed-sofa')).toBeVisible();
  await panRoomToX(page, 63.7);

  const behind = await hitAtOverlap(page, 'kitten', 'sofa');
  expect(behind.overlap).toBe(true);
  expect(behind.topPlaced).toBe('sofa');
  expect(behind.topPet).toBeNull();
});

test('walking a Pet across an object ground line flips its paint order', async ({ page }) => {
  // Every wander target lands directly above the trampoline: x = 5 + r * 90,
  // y = 70 + r * 22 for the same constant r.
  await page.addInitScript(() => {
    Math.random = () => (12.5 - 5) / 90;
  });
  await startFrozenRoom(
    page,
    PHONE_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: 12.5, y: 88 } });
      save.ownedItems = ['trampoline'];
      save.placedFurniture = ['rug', 'wardrobe', 'trampoline'];
    },
    (config) => {
      config.pet.wanderSpeed = 2;
    },
  );

  const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(kitten).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await panRoomToX(page, 12.5);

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

const sofaSvg = readFileSync(new URL('../../public/assets/items/sofa.svg', import.meta.url), 'utf-8');

for (const viewport of DEPTH_VIEWPORTS) {
  test(`on a ${viewport.name} viewport any catalog object with an interaction joins depth order, while a non-interactable catalog object stays beneath a Pet whose ground line it covers`, async ({ page }) => {
    await page.route('**/assets/items/custom-bench.svg', (route) =>
      route.fulfill({ contentType: 'image/svg+xml', body: sofaSvg }),
    );
    await page.route('**/assets/items/custom-decoration.svg', (route) =>
      route.fulfill({ contentType: 'image/svg+xml', body: sofaSvg }),
    );
    await startFrozenRoom(
      page,
      { width: viewport.width, height: viewport.height },
      (save) => {
        growPet(save, { position: { x: 42, y: 72 } });
        addSecondPet(save, { position: { x: 58, y: 72 } });
        save.ownedItems = ['custom-bench', 'custom-decoration'];
        save.placedFurniture = ['rug', 'wardrobe', 'custom-bench', 'custom-decoration'];
      },
      (config) => {
        config.catalog.push(
          {
            id: 'custom-bench',
            kind: 'room',
            price: 2,
            position: { x: 42, y: 76 },
            width: 2.33,
            interaction: 'nap',
          },
          {
            id: 'custom-decoration',
            kind: 'room',
            price: 2,
            position: { x: 58, y: 76 },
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
    const behindInteractable = await hitAtOverlap(page, 'kitten', 'custom-bench');
    expect(behindInteractable.overlap).toBe(true);
    expect(behindInteractable.topPlaced).toBe('custom-bench');
    expect(behindInteractable.topPet).toBeNull();

    // A catalog object without an interaction stays beneath the Pet.
    const behindDecoration = await hitAtOverlap(page, 'capybara', 'custom-decoration');
    expect(behindDecoration.overlap).toBe(true);
    expect(behindDecoration.topPet).toBe('capybara');
    expect(behindDecoration.topPlaced).toBeNull();
  });
}

test('two interactable objects sharing a spot stack by floor-depth order relative to each other and Pets', async ({ page }) => {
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
  await startFrozenRoom(
    page,
    PHONE_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: 59, y: 72 } });
      addSecondPet(save, { position: { x: 50, y: 88 } });
      save.ownedItems = ['tall-prop', 'wide-prop'];
      save.placedFurniture = ['rug', 'wardrobe', 'tall-prop', 'wide-prop'];
    },
    (config) => {
      config.catalog.push(
        {
          id: 'tall-prop',
          kind: 'room',
          price: 2,
          position: { x: 50, y: 74 },
          width: 1.5,
          interaction: 'nap',
        },
        {
          id: 'wide-prop',
          kind: 'room',
          price: 2,
          position: { x: 50, y: 74 },
          width: 2.4,
          interaction: 'nap',
        },
      );
    },
  );

  await expect(page.getByTestId('pet')).toHaveCount(2);
  await expect(page.getByTestId('placed-tall-prop')).toBeVisible();
  await expect(page.getByTestId('placed-wide-prop')).toBeVisible();
  await panRoomToX(page, 50);
  await waitForRoomImages(page);

  const tallSelector = '[data-testid="placed-tall-prop"]';
  const wideSelector = '[data-testid="placed-wide-prop"]';
  // The taller art has the lower ground line, so it paints in front of the
  // other object at their shared spot; the front Pet is lower than both.
  const tallBottom = await renderedBottom(page, tallSelector);
  const wideBottom = await renderedBottom(page, wideSelector);
  expect(tallBottom).toBeGreaterThan(wideBottom);
  expect(await renderedBottom(page, petSelector('kitten'))).toBeLessThan(wideBottom);
  expect(await renderedBottom(page, petSelector('capybara'))).toBeGreaterThan(tallBottom);

  const objectOrder = await hitAtElementOverlap(page, tallSelector, wideSelector);
  expect(objectOrder.overlap).toBe(true);
  expect(objectOrder.targetOnTop).toBe(true);
  expect(objectOrder.topPlaced).toBe('tall-prop');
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

  // The front Pet paints above both overlapping interactables.
  for (const itemId of ['tall-prop', 'wide-prop']) {
    const inFront = await hitAtOverlap(page, 'capybara', itemId);
    expect(inFront.overlap).toBe(true);
    expect(inFront.topPet).toBe('capybara');
    expect(inFront.topPlaced).toBeNull();
  }

  await switchLanguageInPage(page, 'en');
  await waitForRoomImages(page);
  const objectOrderAfterRender = await hitAtElementOverlap(page, tallSelector, wideSelector);
  expect(objectOrderAfterRender.overlap).toBe(true);
  expect(objectOrderAfterRender.topPlaced).toBe('tall-prop');
  const frontAfterRender = await hitAtOverlap(page, 'capybara', 'tall-prop');
  expect(frontAfterRender.overlap).toBe(true);
  expect(frontAfterRender.topPet).toBe('capybara');
});

test('the ruffled rug stays beneath a Pet whose ground line is behind the rug', async ({ page }) => {
  await startFrozenRoom(page, PHONE_VIEWPORT, (save) => {
    growPet(save, { position: { x: 30, y: 72 } });
    save.placedFurniture = ['rug', 'wardrobe'];
  });

  await expect(page.getByTestId('pet')).toBeVisible();
  await expect(page.locator('img.furniture[src$="rug.svg"]')).toBeVisible();
  await panRoomToX(page, 30);

  // The rug's rendered ground line is lower than the Pet's, so it would cover
  // the Pet if it wrongly participated in the depth order.
  expect(await renderedBottom(page, 'img.furniture[src$="rug.svg"]')).toBeGreaterThan(
    await renderedBottom(page, petSelector('kitten')),
  );
  const onRug = await hitAtOverlapSelector(page, 'kitten', 'img.furniture[src$="rug.svg"]');
  expect(onRug.overlap).toBe(true);
  expect(onRug.topPet).toBe('kitten');
  expect(onRug.topPlaced).toBeNull();
});

test('the window decoration stays beneath a Pet whose ground line it would otherwise cover', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 50, y: 82 } });
    save.placedFurniture = ['rug', 'wardrobe', 'window'];
  });

  const windowSelector = 'img.furniture[src$="window.svg"]';
  await expect(page.locator(windowSelector)).toBeVisible();
  await expect(page.getByTestId('pet')).toBeVisible();
  await panRoomToX(page, 50);
  await waitForRoomImages(page);

  // The window normally hangs on the wall outside the walkable floor, so move
  // it onto the floor just behind the Pet. Its ground line then sits lower
  // than the Pet's; a participating window would cover it.
  await page.evaluate((selector) => {
    const room = document.querySelector<HTMLElement>('.room')!;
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

test('the egg and its hint paint above overlapping interactable objects', async ({ page }) => {
  await page.route('**/assets/items/growth-cover.svg', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: sofaSvg }),
  );
  await startFrozenRoom(
    page,
    PHONE_VIEWPORT,
    (save) => {
      save.ownedItems = ['swing', 'growth-cover'];
      save.placedFurniture = ['rug', 'wardrobe', 'swing', 'growth-cover'];
    },
    (config) => {
      config.catalog.push({
        id: 'growth-cover',
        kind: 'room',
        price: 2,
        position: { x: 58, y: 30 },
        width: 4,
        interaction: 'nap',
      });
    },
  );

  await expect(page.getByTestId('egg')).toBeVisible();
  await expect(page.getByTestId('egg-hint')).toBeVisible();
  await expect(page.getByTestId('placed-swing')).toBeVisible();
  await expect(page.getByTestId('placed-growth-cover')).toBeVisible();
  await panRoomToX(page, 50);

  const eggOverSwing = await hitAtElementOverlap(
    page,
    '[data-testid="egg"]',
    '[data-testid="placed-swing"]',
  );
  expect(eggOverSwing.overlap).toBe(true);
  expect(eggOverSwing.targetOnTop).toBe(true);

  await panRoomToX(page, 65);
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

test('the Hatchling and its bottle prompt paint above overlapping interactable objects', async ({ page }) => {
  await page.route('**/assets/items/hatch-cover.svg', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: sofaSvg }),
  );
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
      save.ownedItems = ['swing', 'hatch-cover'];
      save.placedFurniture = ['rug', 'wardrobe', 'swing', 'hatch-cover'];
    },
    (config) => {
      config.catalog.push({
        id: 'hatch-cover',
        kind: 'room',
        price: 2,
        position: { x: 58, y: 30 },
        width: 4,
        interaction: 'nap',
      });
    },
  );

  await expect(page.getByTestId('hatchling')).toBeVisible();
  await expect(page.getByTestId('bottle-prompt')).toBeVisible();
  await expect(page.getByTestId('placed-swing')).toBeVisible();
  await expect(page.getByTestId('placed-hatch-cover')).toBeVisible();
  await panRoomToX(page, 50);
  await waitForRoomImages(page);

  const hatchlingOverSwing = await hitAtElementOverlap(
    page,
    '[data-testid="hatchling"]',
    '[data-testid="placed-swing"]',
  );
  expect(hatchlingOverSwing.overlap).toBe(true);
  expect(hatchlingOverSwing.targetOnTop).toBe(true);

  await panRoomToX(page, 65);
  const promptOverCover = await hitAtElementOverlap(
    page,
    '[data-testid="bottle-prompt"]',
    '[data-testid="placed-hatch-cover"]',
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
      position: { x: 50, y: 52 },
      babyFeedTarget: 2,
      babyFeedsDone: 0,
      babyPromptDue: true,
    });
    save.placedFurniture = ['rug', 'wardrobe'];
  });

  await expect(page.getByTestId('hatchling')).toBeVisible();
  await expect(page.getByTestId('bottle-prompt')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await panRoomToX(page, 45);
  await waitForRoomImages(page);

  await startPetDrag(page, 'kitten');
  await waitForRoomImages(page);
  await movePetDragTo(page, 'kitten', 50, 52);

  const draggedOverHatchling = await hitAtElementOverlap(
    page,
    petSelector('kitten'),
    '[data-testid="hatchling"]',
  );
  expect(draggedOverHatchling.overlap).toBe(true);
  expect(draggedOverHatchling.topPet).toBe('kitten');
  expect(draggedOverHatchling.targetOnTop).toBe(true);
  expect(draggedOverHatchling.topPlaced).toBeNull();

  await endPetDragAt(page, 20, 85);
  await waitForRoomImages(page);
});

test('two Pets keep painting in front of each other by vertical position', async ({ page }) => {
  await startFrozenRoom(page, PHONE_VIEWPORT, (save) => {
    growPet(save, { position: { x: 50, y: 78 } });
    addSecondPet(save, { position: { x: 50, y: 82 } });
    save.placedFurniture = ['rug', 'wardrobe'];
  });

  await expect(page.getByTestId('pet')).toHaveCount(2);
  await panRoomToX(page, 50);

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
  await startFrozenRoom(
    page,
    DESKTOP_VIEWPORT,
    (save) => {
      growPet(save, {
        position: { x: 88, y: 72 },
        ownedOutfits: ['hat-beanie'],
        equippedOutfits: ['hat-beanie'],
      });
      addSecondPet(save, {
        position: { x: 88, y: 92 },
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
  await panRoomToX(page, 88);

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
  await startFrozenRoom(
    page,
    DESKTOP_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: 88, y: 72 } });
      addSecondPet(save, { position: { x: 88, y: 92 } });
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
  await panRoomToX(page, 88);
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
  await startFrozenRoom(page, PHONE_VIEWPORT, (save) => {
    growPet(save, { position: { x: 88, y: 82 } });
    save.placedFurniture = ['rug', 'wardrobe'];
  });

  await expect(page.getByTestId('pet')).toBeVisible();
  await expect(page.getByTestId('placed-wardrobe')).toBeVisible();
  await panRoomToX(page, 88);

  // On a tall phone viewport the Pet is in front of the Wardrobe.
  const phoneFront = await hitAtOverlap(page, 'kitten', 'wardrobe');
  expect(phoneFront.overlap).toBe(true);
  expect(phoneFront.topPet).toBe('kitten');

  // Panning horizontally does not change the paint order.
  await panRoomToX(page, 82);
  const panned = await hitAtOverlap(page, 'kitten', 'wardrobe');
  expect(panned.overlap).toBe(true);
  expect(panned.topPet).toBe('kitten');
  await panRoomToX(page, 88);

  // A full Room re-render re-applies the depth order immediately.
  await switchLanguage(page, 'en');
  await expect(page.getByTestId('pet')).toBeVisible();
  await waitForRoomImages(page);
  const rerendered = await hitAtOverlap(page, 'kitten', 'wardrobe');
  expect(rerendered.overlap).toBe(true);
  expect(rerendered.topPet).toBe('kitten');

  // At the same room position on a short desktop viewport the Pet's rendered
  // bottom is behind the Wardrobe's, so the Wardrobe paints over it.
  await page.setViewportSize({ width: 1280, height: 720 });
  await panRoomToX(page, 88);
  await expect
    .poll(async () => (await hitAtOverlap(page, 'kitten', 'wardrobe')).topPlaced)
    .toBe('wardrobe');
  const desktopBehind = await hitAtOverlap(page, 'kitten', 'wardrobe');
  expect(desktopBehind.topPet).toBeNull();

  // Rotating/resizing back restores the phone ordering without a reload.
  await page.setViewportSize({ width: 390, height: 844 });
  await panRoomToX(page, 88);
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
  await page.route('**/assets/items/giant-play-rug.svg', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: sofaSvg }),
  );
  await startFrozenRoom(
    page,
    PHONE_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: 50, y: 70 } });
      addSecondPet(save, { stage: 'hatchling', name: 'Mocha', position: { x: 50, y: 60 } });
      save.ownedItems = ['giant-play-rug'];
      save.placedFurniture = ['rug', 'wardrobe', 'giant-play-rug'];
    },
    (config) => {
      config.catalog.push({
        id: 'giant-play-rug',
        kind: 'room',
        price: 2,
        position: { x: 50, y: 50 },
        width: 14,
        interaction: 'nap',
      });
    },
  );

  await expect(page.getByTestId('pet')).toBeVisible();
  await expect(page.getByTestId('bottle')).toBeVisible();
  await expect(page.getByTestId('placed-giant-play-rug')).toBeVisible();
  await page.getByTestId('toggle-prompts').click();
  await expect(page.locator('.prompt-card').first()).toBeVisible();
  await waitForRoomImages(page);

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
    viewport: { width: 1280, height: 720 },
    itemId: 'wardrobe',
    start: { x: 75, y: 85 },
    target: { x: 88, y: 72 },
  },
  {
    name: 'the trampoline',
    viewport: { width: 1280, height: 720 },
    itemId: 'trampoline',
    start: { x: 26, y: 85 },
    target: { x: 12.5, y: 72 },
  },
  {
    name: 'the swing',
    viewport: { width: 1280, height: 720 },
    itemId: 'swing',
    start: { x: 50, y: 85 },
    target: { x: 38, y: 72 },
  },
  {
    name: 'the sofa on a short landscape viewport',
    viewport: { width: 844, height: 390 },
    itemId: 'sofa',
    start: { x: 76, y: 65 },
    target: { x: 63.7, y: 70 },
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
    await panRoomToX(page, dragCase.target.x);
    await waitForRoomImages(page);

    await startPetDrag(page, 'kitten');
    await waitForRoomImages(page);
    await movePetDragTo(page, 'kitten', dragCase.target.x, dragCase.target.y);
    const whileDragging = await hitAtOverlap(page, 'kitten', dragCase.itemId);
    expect(whileDragging.overlap).toBe(true);
    expect(whileDragging.topPet).toBe('kitten');
    expect(whileDragging.topPlaced).toBeNull();

    await endPetDragAt(page, 50, 85);
    await waitForRoomImages(page);
  });
}

test('a Pet behind an interactable can still be grabbed by its visible part', async ({ page }) => {
  await page.route('**/assets/items/partial-cover.svg', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: sofaSvg }),
  );
  await startFrozenRoom(
    page,
    PHONE_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: 50, y: 72 } });
      save.ownedItems = ['partial-cover'];
      save.placedFurniture = ['rug', 'wardrobe', 'partial-cover'];
    },
    (config) => {
      config.catalog.push({
        id: 'partial-cover',
        kind: 'room',
        price: 2,
        position: { x: 50, y: 76 },
        width: 1.5,
        interaction: 'nap',
      });
    },
  );

  await expect(page.getByTestId('placed-partial-cover')).toBeVisible();
  await panRoomToX(page, 50);
  await waitForRoomImages(page);

  const behind = await hitAtOverlap(page, 'kitten', 'partial-cover');
  expect(behind.overlap).toBe(true);
  expect(behind.topPlaced).toBe('partial-cover');
  expect(behind.topPet).toBeNull();

  // startPetDrag hit-tests the Pet's visible part, so the Pet must be grab-able
  // even while its center and lower body are covered by the object.
  await startPetDrag(page, 'kitten');
  await waitForRoomImages(page);
  await movePetDragTo(page, 'kitten', 50, 76);
  const dragging = await hitAtOverlap(page, 'kitten', 'partial-cover');
  expect(dragging.overlap).toBe(true);
  expect(dragging.topPet).toBe('kitten');
  expect(dragging.topPlaced).toBeNull();

  await endPetDragAt(page, 20, 85);
  await waitForRoomImages(page);
});

test('a stale HTML5 dragend does not clear another Pet pointer drag', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 30, y: 85 } });
    addSecondPet(save, { position: { x: 25, y: 85 } });
    save.ownedItems = ['trampoline'];
    save.placedFurniture = ['rug', 'wardrobe', 'trampoline'];
  });

  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.locator('[data-testid="pet"][data-pet="capybara"]')).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await panRoomToX(page, 21);
  await waitForRoomImages(page);

  // Start an HTML5 drag on the kitten and remember its source element.
  await page.evaluate(() => {
    const pet = document.querySelector<HTMLElement>('[data-testid="pet"][data-pet="kitten"]')!;
    (window as unknown as { staleDragSource?: HTMLElement }).staleDragSource = pet;
    pet.dispatchEvent(new DragEvent('dragstart', { bubbles: true, cancelable: true }));
  });

  await startPetDrag(page, 'capybara');
  await waitForRoomImages(page);
  await movePetDragTo(page, 'capybara', 12.5, 78);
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

  await endPetDragAt(page, 27, 85);
  await waitForRoomImages(page);
});

test('the HTML5 drag fallback raises only the dragged Pet above objects and clears on drop and re-render', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 83, y: 72 } });
    addSecondPet(save, { position: { x: 93, y: 72 } });
    save.ownedItems = [];
    save.placedFurniture = ['rug', 'wardrobe'];
  });

  const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(kitten).toBeVisible();
  await expect(page.getByTestId('placed-wardrobe')).toBeVisible();
  await panRoomToX(page, 88);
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

  // Drop on the floor beside the Wardrobe, outside its bounding box.
  await page.evaluate(() => {
    const layer = document.querySelector<HTMLElement>('.room')!;
    const bounds = layer.getBoundingClientRect();
    const roomRoot = document.querySelector<HTMLElement>('#room')!;
    roomRoot.dispatchEvent(
      new DragEvent('drop', {
        bubbles: true,
        cancelable: true,
        clientX: bounds.left + bounds.width * 0.78,
        clientY: bounds.top + bounds.height * 0.72,
      }),
    );
  });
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
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 88, y: 72 } });
    save.ownedItems = [];
    save.placedFurniture = ['rug', 'wardrobe'];
  });

  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.getByTestId('placed-wardrobe')).toBeVisible();
  await panRoomToX(page, 88);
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
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 88, y: 72 } });
    save.ownedItems = [];
    save.placedFurniture = ['rug', 'wardrobe'];
  });

  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.getByTestId('placed-wardrobe')).toBeVisible();
  await panRoomToX(page, 88);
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
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 25, y: 85 } });
    save.ownedItems = ['trampoline'];
    save.placedFurniture = ['rug', 'wardrobe', 'trampoline'];
  });

  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await panRoomToX(page, 12.5);
  await waitForRoomImages(page);

  await startPetDrag(page, 'kitten');
  await waitForRoomImages(page);
  await movePetDragTo(page, 'kitten', 12.5, 78);

  const overObject = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(overObject.overlap).toBe(true);
  expect(overObject.topPet).toBe('kitten');
  expect(overObject.topPlaced).toBeNull();
  expect(await boxShadowOf(page, '[data-testid="placed-trampoline"]')).not.toBe('none');

  await movePetDragTo(page, 'kitten', 27, 85);
  expect(await boxShadowOf(page, '[data-testid="placed-trampoline"]')).toBe('none');

  await movePetDragTo(page, 'kitten', 12.5, 78);
  expect(await boxShadowOf(page, '[data-testid="placed-trampoline"]')).not.toBe('none');
  const backOver = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(backOver.topPet).toBe('kitten');

  await endPetDragAt(page, 27, 85);
  await waitForRoomImages(page);
  expect(await boxShadowOf(page, '[data-testid="placed-trampoline"]')).toBe('none');
});

test('dropping a dragged Pet on the floor returns it behind or in front by its ground line and clears the drag exception', async ({ page }) => {
  await startFrozenRoom(page, DESKTOP_VIEWPORT, (save) => {
    growPet(save, { position: { x: 12.5, y: 90 } });
    save.ownedItems = ['trampoline'];
    save.placedFurniture = ['rug', 'wardrobe', 'trampoline'];
  });

  await expect(page.locator('[data-testid="pet"][data-pet="kitten"]')).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await panRoomToX(page, 19.4);
  await waitForRoomImages(page);

  const before = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(before.overlap).toBe(true);
  expect(before.topPet).toBe('kitten');

  // Drop behind the trampoline's ground line, outside its drop target box so
  // no play interaction starts. The drop point overlaps the trampoline edge.
  await startPetDrag(page, 'kitten');
  await waitForRoomImages(page);
  await movePetDragTo(page, 'kitten', 21.5, 72);

  // A Room re-render while the Pet is still held keeps the dragged exception.
  await switchLanguageInPage(page, 'en');
  await waitForRoomImages(page);
  const midDrag = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(midDrag.overlap).toBe(true);
  expect(midDrag.topPet).toBe('kitten');
  expect(midDrag.topPlaced).toBeNull();

  await endPetDragAt(page, 21.5, 72);
  await waitForRoomImages(page);
  const behind = await hitAtOverlap(page, 'kitten', 'trampoline');
  expect(behind.overlap).toBe(true);
  expect(behind.topPlaced).toBe('trampoline');
  expect(behind.topPet).toBeNull();

  // Drag the same Pet to a floor point closer to the viewer than the trampoline.
  await startPetDrag(page, 'kitten');
  await waitForRoomImages(page);
  await movePetDragTo(page, 'kitten', 21.5, 90);
  await endPetDragAt(page, 21.5, 90);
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
  { id: 'sofa', x: 63.7, y: 66 },
  { id: 'trampoline', x: 12.5, y: 78 },
  { id: 'swing', x: 38, y: 74 },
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
    await panRoomToX(page, item.x);
    await waitForRoomImages(page);

    await dragPetOnto(page, 'kitten', item.x, item.y);
    await waitForPetAbove(page, 'kitten', item.id);

    const whilePlaying = await hitAtOverlap(page, 'kitten', item.id);
    expect(whilePlaying.overlap).toBe(true);
    expect(whilePlaying.topPet).toBe('kitten');
    expect(whilePlaying.topPlaced).toBeNull();
  });
}

test('an interacting Pet stays above its object while a Pet in front keeps painting above both', async ({ page }) => {
  await startFrozenRoom(
    page,
    DESKTOP_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: 25, y: 85 } });
      addSecondPet(save, { position: { x: 18, y: 83 } });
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
  await panRoomToX(page, 12.5);
  await waitForRoomImages(page);

  await dragPetOnto(page, 'kitten', 12.5, 78);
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
  await page.route('**/assets/items/front-bench.svg', (route) =>
    route.fulfill({ contentType: 'image/svg+xml', body: sofaSvg }),
  );
  await startFrozenRoom(
    page,
    DESKTOP_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: 25, y: 85 } });
      save.ownedItems = ['trampoline', 'front-bench'];
      save.placedFurniture = ['rug', 'wardrobe', 'trampoline', 'front-bench'];
    },
    (config) => {
      config.pet.interactionSeconds = 30;
      config.catalog.push({
        id: 'front-bench',
        kind: 'room',
        price: 2,
        position: { x: 22, y: 80 },
        width: 2.33,
        interaction: 'nap',
      });
    },
  );

  const kitten = page.locator('[data-testid="pet"][data-pet="kitten"]');
  await expect(kitten).toBeVisible();
  await expect(page.getByTestId('placed-trampoline')).toBeVisible();
  await expect(page.getByTestId('placed-front-bench')).toBeVisible();
  await panRoomToX(page, 12.5);
  await waitForRoomImages(page);

  await dragPetOnto(page, 'kitten', 12.5, 78);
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
  await startFrozenRoom(
    page,
    DESKTOP_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: 25, y: 85 } });
      addSecondPet(save, { position: { x: 7, y: 72 } });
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
  await panRoomToX(page, 12.5);
  await waitForRoomImages(page);

  await dragPetOnto(page, 'kitten', 12.5, 78);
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
  await startFrozenRoom(
    page,
    DESKTOP_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: 25, y: 85 } });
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
  await panRoomToX(page, 12.5);
  await waitForRoomImages(page);

  await dragPetOnto(page, 'kitten', 12.5, 78);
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
  await startFrozenRoom(
    page,
    PHONE_VIEWPORT,
    (save) => {
      growPet(save, { position: { x: 12.5, y: 88 } });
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
  await panRoomToX(page, 12.5);
  await waitForRoomImages(page);

  // The first wander target after the interaction is (12.5, 90): directly
  // below the trampoline's interaction spot, out in front of it.
  await queueRandom(page, [
    (12.5 - 5) / (95 - 5),
    (90 - 70) / (92 - 70),
  ]);

  await dragPetOnto(page, 'kitten', 12.5, 78);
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

/** Returns the computed box-shadow of an element, used to observe the drag-over highlight. */
async function boxShadowOf(page: Page, selector: string): Promise<string> {
  return page.evaluate((selector) => {
    const el = document.querySelector<HTMLElement>(selector);
    return el ? getComputedStyle(el).boxShadow : 'missing';
  }, selector);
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
