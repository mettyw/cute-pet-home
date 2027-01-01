import { catalogItem, isClosetFixture, isMakeupMirrorItem } from './engine/catalog';
import { createEngine, giveBottle, resetGame, setPaused, tapEgg, tick, toSave } from './engine/engine';
import {
  CALL_ARRIVAL_DISTANCE_CQW,
  cancelPetInteraction,
  displayPetName,
  effectiveWanderSpeed,
  endPetInteractionIfDue,
  endPetEatingIfDue,
  endPetHeartsIfDue,
  ensureDefaultName,
  feedSnack,
  feedSnackFromBox,
  grownPets,
  growingPet,
  interactionApproachSpot,
  isInHiddenZone,
  isItemInUseByOtherPet,
  isPetHidden,
  isPetReacting,
  movePetToward,
  petById,
  petReaction,
  petWanderTarget,
  pickAutonomousInteraction,
  planPetCall,
  setPetName,
  setPetPosition,
  startPetInteraction,
  updatePetDesire,
  updatePetExpression,
} from './engine/pet';
import {
  canSendPet,
  encodeExchangeCode,
  EXCHANGE_LINK_PARAM,
  exchangeCodeFromSearch,
  receivePet,
  redeemThankYouCode,
} from './engine/exchange';
import {
  completeCannonRound,
  completeCookieJumpRound,
  completeMemoryRound,
  isCannonRoundComplete,
  isCookieJumpRoundComplete,
  isMemoryRoundComplete,
  leaveMinigame,
  startRandomMinigame,
  tickCookieJump,
} from './engine/minigame';
import { isDebugEnabled } from './engine/debug';
import {
  calculateRoomLayout,
  hatchAnchorFootprint,
  roomXToPercent,
  type RoomLayout,
  type WalkBounds,
} from './engine/room-layout';
import { loadSave, persistSave } from './engine/storage';
import { buyCookies, buyOutfit, buyPetEgg, buyRoomItem, placeRoomItem, removeRoomItem } from './engine/shop';
import { checkPrompts, recordInteraction } from './engine/prompts';
import type { CoatSection, Config, EngineState, PetState } from './engine/types';
import { renderCatalog, type ShopCategory } from './ui/catalog';
import { renderDebugMenu } from './ui/debug';
import { renderCloset } from './ui/closet';
import { renderMakeupMirror } from './ui/makeup-mirror';
import { renderHud } from './ui/hud';
import { renderWhistle } from './ui/whistle';
import { renderCannonGame } from './ui/cannon';
import { renderCookieJumpGame } from './ui/cookie-jump';
import { renderMemoryGame } from './ui/memory';
import {
  applyRoomLayout,
  readPetSizeCqw,
  readRoomHeightCqw,
  renderRoom,
  type PetView,
  type PetViews,
} from './ui/room';
import { sanitizePetPalettes, visibleCoatSections, type PetPalettes } from './ui/pet-coat';
import { PET_SELECTOR, PLACED_ITEM_SELECTOR, ROOM_LAYER_SELECTOR } from './ui/room-contract';
import { clearSettings, renderSettings } from './ui/settings';
import {
  renderExchange,
  stopExchangeScanner,
  type ExchangeHandlers,
  type ExchangeView,
} from './ui/exchange';
import { updateRoomDepth } from './ui/room-depth';
import { createPetDragController, PET_TAP_MAX_MOVE_PX, petElement } from './ui/pet-drag';
import {
  createEdgeAutoscrollRunner,
  edgeAutoscrollVelocity,
} from './ui/edge-autoscroll';
import {
  captureTrustedPointer,
  releasePointerCaptureIfHeld,
} from './ui/pointer-capture';
import { showCelebration, showMinigameReward } from './ui/reward';
import {
  getStoredLanguage,
  setStoredLanguage,
  translate,
  type Language,
  type TranslationKey,
} from './i18n';

async function loadPetPalettes(assetPath: string): Promise<PetPalettes> {
  try {
    const response = await fetch(assetPath);
    if (!response.ok) return {};
    return sanitizePetPalettes(await response.json());
  } catch {
    // Missing or malformed palette art falls back to the SVG defaults.
    return {};
  }
}

// Every Pet's sprite is inlined into the page, so all of them are loaded once
// at startup and looked up by Pet Definition id.
async function loadPetViews(config: Config): Promise<PetViews> {
  const entries = await Promise.all(
    config.pets.list.map(async (definition): Promise<[string, PetView]> => {
      const [spriteSvg, eggSvg, hatchlingSvg, palettes] = await Promise.all([
        fetch(definition.assets.sprite).then((response) => response.text()),
        fetch(definition.assets.egg).then((response) => response.text()),
        fetch(definition.assets.hatchling).then((response) => response.text()),
        loadPetPalettes(definition.assets.palettes),
      ]);
      return [
        definition.id,
        {
          spriteSvg,
          egg: definition.assets.egg,
          eggSvg,
          hatchlingSvg,
          palettes,
          defaultPalette: definition.palettes[0],
          patterns: definition.patterns,
          displayName: definition.displayName,
        },
      ];
    }),
  );
  return Object.fromEntries(entries);
}

/** Session-only movement of a Grown Pet; never saved. */
interface PetMotion {
  wanderTarget: { x: number; y: number } | null;
  autonomousTarget: string | null;
  callTarget: { x: number; y: number } | null;
  facing: 'left' | 'right';
  lastWalkAt: number;
}

async function main(): Promise<void> {
  const config = (await fetch('config/game.json').then((r) => r.json())) as Config;
  const state: EngineState = createEngine(config, loadSave(localStorage, config));
  const petViews = await loadPetViews(config);
  const snackBoxSvg = await fetch('assets/snack-box.svg').then((r) => r.text());
  for (const pet of grownPets(state)) {
    ensureDefaultName(config, pet);
  }

  function snapshotStages(): Map<string, PetState['stage']> {
    return new Map(state.pets.map((pet) => [pet.id, pet.stage]));
  }
  let knownStages = snapshotStages();
  const motions = new Map<string, PetMotion>();

  function motionFor(pet: PetState): PetMotion {
    let motion = motions.get(pet.id);
    if (!motion) {
      motion = {
        wanderTarget: null,
        autonomousTarget: null,
        callTarget: null,
        facing: 'right',
        lastWalkAt: -1,
      };
      motions.set(pet.id, motion);
    }
    return motion;
  }

  let elapsed = 0;
  let lastWanderSaveAt = 0;

  const roomRoot = document.querySelector<HTMLElement>('#room')!;
  const hudRoot = document.querySelector<HTMLElement>('#hud')!;
  const debugRoot = document.querySelector<HTMLElement>('#debug')!;
  const settingsRoot = document.querySelector<HTMLElement>('#settings')!;
  const debugEnabled = isDebugEnabled(window.location.search);
  let debugVisible = debugEnabled;
  let language: Language = getStoredLanguage(localStorage);
  /** The shared layout and the viewport width it was computed for. */
  let roomView: { layout: RoomLayout; viewportWidth: number } | null = null;

  let showCatalog = false;
  let showCloset = false;
  let showMirror = false;
  let showWhistle = false;
  let showPrompts = false;
  let showSettings = false;
  let showExchange = false;
  let exchangeView: ExchangeView = { screen: 'send-list', notice: null };
  /** Whether leaving a top-level exchange screen returns to Settings. */
  let exchangeReturnToSettings = false;
  let activeCatalogCategory: ShopCategory = 'room';
  let activeClosetCategory: 'sunglasses' | 'hats' | 'scarfs' | 'shoes' = 'sunglasses';
  /** The Makeup Mirror's active Coat Section; session-only, defaults to Fur. */
  let activeMirrorSection: CoatSection = 'fur';
  /** Frame the new egg and Wardrobe together when the shop closes. */
  let frameOpeningOnLeave = false;
  /** The Pet whose Closet is open. */
  let closetPetId: string | null = null;
  /** The Pet being edited in the Makeup Mirror dialog. */
  let mirrorPetId: string | null = null;

  function render(): void {
    const round = state.minigame;
    const closetPet = showCloset
      ? (petById(state, closetPetId ?? '') ?? grownPets(state)[0])
      : undefined;
    const mirrorPet = showMirror
      ? (petById(state, mirrorPetId ?? '') ?? grownPets(state)[0])
      : undefined;
    if (showExchange) {
      renderExchange(
        roomRoot,
        state,
        config,
        petViews,
        exchangeView,
        exchangeHandlers(),
        language,
      );
    } else if (round?.kind === 'memory') {
      renderMemoryGame(
        roomRoot,
        state,
        () => {
          if (state.minigame?.kind === 'memory' && isMemoryRoundComplete(state.minigame)) {
            completeMemoryRound(state, config);
            showMinigameReward(config.memory.rewardCoins);
          }
          save();
          render();
        },
        () => {
          save();
          render();
        },
        () => {
          leaveMinigame(state);
          save();
          render();
        },
        language,
      );
    } else if (round?.kind === 'cannon') {
      renderCannonGame(
        roomRoot,
        state,
        config,
        () => {
          save();
        },
        () => {
          if (state.minigame?.kind === 'cannon' && isCannonRoundComplete(state.minigame)) {
            completeCannonRound(state, config);
            showMinigameReward(config.cannon.rewardCoins);
          }
          save();
          render();
        },
        () => {
          leaveMinigame(state);
          save();
          render();
        },
        language,
      );
    } else if (round?.kind === 'cookie-jump') {
      const activePet = grownPets(state)[0] ?? state.pets[0];
      renderCookieJumpGame(
        roomRoot,
        state,
        config,
        activePet,
        petViews[activePet.definitionId],
        () => {
          if (state.minigame?.kind === 'cookie-jump' && isCookieJumpRoundComplete(state.minigame)) {
            completeCookieJumpRound(state, config);
            showMinigameReward(config.cookieJump.rewardCoins);
          }
          save();
          render();
        },
        () => {
          leaveMinigame(state);
          save();
          render();
        },
        language,
      );
    } else if (closetPet) {
      renderCloset(
        roomRoot,
        state,
        config,
        activeClosetCategory,
        (category) => {
          activeClosetCategory = category;
        },
        closetPet,
        petViews[closetPet.definitionId],
        (id) => {
          buyOutfit(state, closetPet, config, id);
          checkAndCelebrate();
          save();
          render();
        },
        () => {
          save();
          render();
        },
        () => {
          showCloset = false;
          closetPetId = null;
          save();
          render();
        },
        promptPetName,
        language,
      );
    } else if (mirrorPet) {
      const mirrorView = petViews[mirrorPet.definitionId];
      const visibleSections = visibleCoatSections(mirrorPet.coat, mirrorView);
      if (!visibleSections.includes(activeMirrorSection)) {
        activeMirrorSection = visibleSections[0] ?? 'fur';
      }
      renderMakeupMirror(roomRoot, {
        state,
        config,
        activeSection: activeMirrorSection,
        onSectionChange: (section) => {
          activeMirrorSection = section;
        },
        pet: mirrorPet,
        petView: mirrorView,
        onColorChange: () => {
          save();
          render();
        },
        onLeave: () => {
          showMirror = false;
          mirrorPetId = null;
          save();
          render();
        },
        language,
      });
    } else if (showCatalog) {
      renderCatalog(
        roomRoot,
        state,
        config,
        petViews,
        activeCatalogCategory,
        (category) => {
          activeCatalogCategory = category;
        },
        (id) => {
          buyRoomItem(state, config, id);
          checkAndCelebrate();
          save();
          render();
        },
        (id) => {
          removeRoomItem(state, config, id);
          save();
          render();
        },
        (id) => {
          placeRoomItem(state, id);
          checkAndCelebrate();
          save();
          render();
        },
        () => {
          buyCookies(state, config);
          save();
          render();
        },
        (definitionId) => {
          if (buyPetEgg(state, config, definitionId)) {
            frameOpeningOnLeave = true;
            save();
            render();
          }
        },
        () => {
          showCatalog = false;
          save();
          render();
          if (frameOpeningOnLeave) {
            frameOpeningOnLeave = false;
            frameOpeningView();
          }
        },
        language,
      );
    } else if (showWhistle) {
      renderWhistle(
        roomRoot,
        state,
        config,
        petViews,
        {
          onLeave: () => {
            showWhistle = false;
            render();
          },
          onCallPet: (petId) => {
            callPet(petId);
          },
          onCallAllPets: () => {
            callAllPets();
          },
        },
        language,
      );
    } else {
      const { previous, previousViewportWidth, layout } = refreshRoomLayout();
      renderRoom(roomRoot, state, config, petViews, {
        language,
        snackBoxSvg,
        showPrompts,
        layout,
        onRoomGeometryChange: refreshRoomDepth,
      });
      // renderRoom recreates the .room pan layer, so synchronize the pan to
      // the new layout (preserving the hatch center's place in the view) after
      // every render to keep the viewport stable.
      syncPanToLayout(previous, previousViewportWidth, layout);
      refreshRoomDepth();
    }
    renderHud(hudRoot, state, openSettings, language);
    if (debugVisible) {
      renderDebugMenu(
        debugRoot,
        state,
        config,
        {
          onChange: () => {
            save();
            render();
          },
          onResetGame: resetGameToFreshState,
          onDeletePet: () => {
            save();
            render();
          },
          onHide: () => {
            debugVisible = false;
            debugRoot.innerHTML = '';
          },
        },
        language,
      );
    } else {
      debugRoot.innerHTML = '';
    }
    if (showSettings) {
      mountSettings();
    } else {
      clearSettings(settingsRoot);
    }
    setBackgroundInert(showSettings);
    promptNewHatchlings();
  }

  function callPet(petId: string): void {
    const pet = petById(state, petId);
    if (!pet || pet.stage !== 'grown') return;
    applyPetCall(pet);
    showWhistle = false;
    render();
  }

  /** Calls every Grown Pet independently, then closes the chooser and renders once. */
  function callAllPets(): void {
    const layout = activeLayout();
    const viewportWidthPx = roomRoot.getBoundingClientRect().width;
    const petSizeCqw = readPetSizeCqw();
    for (const pet of grownPets(state)) {
      applyPetCall(pet, layout, viewportWidthPx, petSizeCqw);
    }
    showWhistle = false;
    render();
  }

  /**
   * Applies a single Pet Call to one Grown Pet: ends any active Room Item
   * interaction without satisfying a Desire or completing a prompt, auto-moves an
   * out-of-view Pet to just outside the nearer viewport edge at a random floor height
   * drawn once per call, sets its call target to the viewport centre at that height,
   * and resets its wander/autonomous targets. Each Pet gets its own plan and its own
   * call target; the call is session-only with no Coins/Cookies/Desires/prompts/save
   * side effects.
   */
  function applyPetCall(
    pet: PetState,
    layout: RoomLayout = activeLayout(),
    viewportWidthPx: number = roomRoot.getBoundingClientRect().width,
    petSizeCqw: number = readPetSizeCqw(),
  ): void {
    if (pet.stage !== 'grown') return;
    const plan = planPetCall(
      pet,
      layout,
      panX,
      viewportWidthPx,
      petSizeCqw,
    );
    const motion = motionFor(pet);
    // Calling stops an active Room Item interaction without satisfying a
    // Desire or completing a prompt.
    cancelPetInteraction(pet);
    if (plan.position) {
      setPetPosition(pet, plan.position.x, plan.position.y, layout.bounds);
    }
    motion.callTarget = { ...plan.target };
    motion.wanderTarget = null;
    motion.autonomousTarget = null;
  }

  /**
   * The Settings overlay lives outside the Room container, so it cannot use
   * Room container units. Measure the Room's top action row (play/shop buttons
   * at a 4% inset) and feed it to the Settings dialog header so the back
   * button occupies the same row as the buttons it replaces.
   */
  function syncSettingsDialogPaddings(): void {
    const room = roomRoot.getBoundingClientRect();
    if (room.width <= 0 || room.height <= 0) return;
    const insetX = room.width * 0.04;
    const insetY = room.height * 0.04;
    settingsRoot.style.setProperty('--settings-dialog-padding-top', `${room.top + insetY}px`);
    settingsRoot.style.setProperty('--settings-dialog-padding-left', `${room.left + insetX}px`);
    settingsRoot.style.setProperty(
      '--settings-dialog-padding-right',
      `${Math.max(0, window.innerWidth - room.right) + insetX}px`,
    );
  }

  function mountSettings(): void {
    syncSettingsDialogPaddings();
    renderSettings(settingsRoot, language, {
      onClose: closeSettings,
      onSendPet: () => openExchangeFromSettings('send'),
      onReceivePet: () => openExchangeFromSettings('receive'),
      onLanguageChange: (selectedLanguage) => {
        language = selectedLanguage;
        setStoredLanguage(localStorage, selectedLanguage);
        render();
        settingsRoot
          .querySelector<HTMLElement>(`[data-testid="language-${selectedLanguage}"]`)
          ?.focus();
      },
      onResetGame: resetGameToFreshState,
    });
  }

  function openSettings(): void {
    stopExchangeScanner();
    showSettings = true;
    mountSettings();
    setBackgroundInert(true);
    settingsRoot.querySelector<HTMLElement>('[data-testid="leave-settings"]')?.focus();
  }

  function closeSettings(): void {
    showSettings = false;
    clearSettings(settingsRoot);
    setBackgroundInert(false);
    focusSettingsButton();
  }

  function exchangeBackLabelKey(): TranslationKey {
    if (exchangeView.screen === 'send-code') return 'exchangeBackToChooser';
    return exchangeReturnToSettings ? 'exchangeBackToSettings' : 'backToRoom';
  }

  function exchangeHandlers(): ExchangeHandlers {
    return {
      onBack: exchangeBack,
      backLabelKey: exchangeBackLabelKey(),
      onChoosePet: (petId) => {
        const pet = state.pets.find((entry) => entry.id === petId);
        if (!pet || !canSendPet(state, config, petId)) return;
        exchangeView = {
          screen: 'send-code',
          petId,
          code: encodeExchangeCode(config, pet),
          input: '',
          error: null,
        };
        render();
      },
      onRedeem: (petId, exchangeCode, input) => {
        const sent = state.pets.find((entry) => entry.id === petId);
        const sentName = sent?.name ?? '';
        const result = redeemThankYouCode(state, config, petId, exchangeCode, input);
        if (result.ok) {
          save();
          exchangeView = {
            screen: 'send-list',
            notice: { petName: sentName, coins: config.exchange.thankYouCoins },
          };
        } else {
          exchangeView = {
            screen: 'send-code',
            petId,
            code: exchangeCode,
            input,
            error: result.reason,
          };
        }
        render();
      },
      onReceive: (input) => {
        const result = receivePet(state, config, input);
        if (result.ok) {
          save();
          exchangeView = {
            screen: 'received',
            petName: result.pet.name,
            code: encodeExchangeCode(config, result.pet),
          };
        } else {
          exchangeView = { screen: 'receive', input, error: result.reason };
        }
        render();
      },
      onDone: closeExchange,
    };
  }

  function openExchangeFromSettings(mode: 'send' | 'receive'): void {
    showSettings = false;
    clearSettings(settingsRoot);
    showExchange = true;
    exchangeReturnToSettings = true;
    exchangeView =
      mode === 'send'
        ? { screen: 'send-list', notice: null }
        : { screen: 'receive', input: '', error: null };
    render();
    roomRoot.querySelector<HTMLElement>('[data-testid="leave-exchange"]')?.focus();
  }

  function exchangeBack(): void {
    stopExchangeScanner();
    if (exchangeView.screen === 'send-code') {
      exchangeView = { screen: 'send-list', notice: null };
      render();
      roomRoot.querySelector<HTMLElement>('[data-testid="leave-exchange"]')?.focus();
      return;
    }
    if (exchangeReturnToSettings) {
      const focusTestId =
        exchangeView.screen === 'send-list'
          ? 'exchange-send-action'
          : 'exchange-receive-action';
      showExchange = false;
      exchangeReturnToSettings = false;
      exchangeView = { screen: 'send-list', notice: null };
      showSettings = true;
      render();
      settingsRoot.querySelector<HTMLElement>(`[data-testid="${focusTestId}"]`)?.focus();
      return;
    }
    closeExchange();
  }

  function closeExchange(): void {
    stopExchangeScanner();
    showExchange = false;
    exchangeReturnToSettings = false;
    exchangeView = { screen: 'send-list', notice: null };
    render();
  }

  /** Takes an Exchange Code from the page URL and removes it from the address bar. */
  function takeExchangeLinkCode(): string | null {
    const url = new URL(window.location.href);
    const code = exchangeCodeFromSearch(url.search);
    if (code === null) return null;
    url.searchParams.delete(EXCHANGE_LINK_PARAM);
    window.history.replaceState(window.history.state, '', url.toString());
    return code;
  }

  function applyExchangeLink(rawCode: string): void {
    const result = receivePet(state, config, rawCode);
    showSettings = false;
    clearSettings(settingsRoot);
    showExchange = true;
    exchangeReturnToSettings = false;
    exchangeView = result.ok
      ? {
          screen: 'received',
          petName: result.pet.name,
          code: encodeExchangeCode(config, result.pet),
        }
      : { screen: 'receive', input: rawCode, error: result.reason };
  }

  function setBackgroundInert(inert: boolean): void {
    for (const element of [hudRoot, roomRoot, debugRoot]) {
      element.inert = inert;
    }
  }

  function focusSettingsButton(): void {
    hudRoot.querySelector<HTMLElement>('[data-testid="open-settings"]')?.focus();
  }

  function resetGameToFreshState(): void {
    stopExchangeScanner();
    const settingsWasOpen = showSettings;
    resetGame(state, config);
    motions.clear();
    showCatalog = false;
    showCloset = false;
    showMirror = false;
    showWhistle = false;
    showSettings = false;
    showExchange = false;
    exchangeReturnToSettings = false;
    exchangeView = { screen: 'send-list', notice: null };
    closetPetId = null;
    mirrorPetId = null;
    activeMirrorSection = 'fur';
    frameOpeningOnLeave = false;
    save();
    render();
    frameOpeningView();
    if (settingsWasOpen) focusSettingsButton();
  }

  // Every egg → Hatchling transition (egg tap, tick, or debug instant hatch)
  // re-renders, so comparing against the last rendered stages catches them all.
  function promptNewHatchlings(): void {
    const hatched = state.pets.filter(
      (pet) => knownStages.get(pet.id) === 'egg' && pet.stage === 'hatchling',
    );
    // Refresh before prompting so the render after answering never re-prompts.
    knownStages = snapshotStages();
    for (const pet of hatched) {
      ensureDefaultName(config, pet);
      promptPetName(pet);
    }
  }

  function toggleDebugMenu(): void {
    debugVisible = !debugVisible;
    render();
  }

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && showSettings) {
      closeSettings();
      return;
    }
    if (event.key === 'Escape' && showExchange) {
      closeExchange();
      return;
    }
    if (event.repeat) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key.toLowerCase() !== 'd') return;
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.tagName === 'SELECT' ||
        target.isContentEditable)
    ) {
      return;
    }
    toggleDebugMenu();
  });

  function save(): void {
    persistSave(localStorage, toSave(state));
  }

  function promptPetName(pet: PetState): void {
    const name = window.prompt(translate(language, 'renamePrompt'), displayPetName(pet.name));
    if (name !== null) setPetName(pet, name);
    save();
    render();
  }

  function checkAndCelebrate(): void {
    const completed = checkPrompts(state, config);
    if (completed.length > 0) {
      showCelebration();
    }
  }

  function boundsChanged(a: WalkBounds, b: WalkBounds): boolean {
    return (
      Math.abs(a.minX - b.minX) > 1e-6 ||
      Math.abs(a.maxX - b.maxX) > 1e-6 ||
      Math.abs(a.minY - b.minY) > 1e-6 ||
      Math.abs(a.maxY - b.maxY) > 1e-6
    );
  }

  /** Keeps restored and wandering Grown Pets inside the current walkable floor. */
  function clampGrownPetsToBounds(bounds: WalkBounds): void {
    for (const pet of grownPets(state)) {
      if (pet.interaction) continue;
      setPetPosition(pet, pet.position.x, pet.position.y, bounds);
    }
  }

  function computeRoomLayout(): RoomLayout {
    return calculateRoomLayout(
      config,
      state.placedFurniture,
      readPetSizeCqw(),
      readRoomHeightCqw(roomRoot),
    );
  }

  /**
   * Recomputes the shared layout for the current placed set and viewport, stores
   * it with the viewport width, and clamps Pets when the walkable bounds change.
   */
  function refreshRoomLayout(): {
    previous: RoomLayout | null;
    previousViewportWidth: number;
    layout: RoomLayout;
  } {
    const previous = roomView;
    const layout = computeRoomLayout();
    if (!previous || boundsChanged(previous.layout.bounds, layout.bounds)) {
      clampGrownPetsToBounds(layout.bounds);
    }
    roomView = { layout, viewportWidth: roomRoot.getBoundingClientRect().width };
    return {
      previous: previous?.layout ?? null,
      previousViewportWidth: previous?.viewportWidth ?? 0,
      layout,
    };
  }

  function activeLayout(): RoomLayout {
    if (!roomView) refreshRoomLayout();
    return roomView!.layout;
  }

  function feedHatchling(pet: PetState): void {
    giveBottle(pet);
    if (pet.stage === 'grown') ensureDefaultName(config, pet);
  }

  roomRoot.addEventListener('pointerdown', (event) => {
    const target = event.target as HTMLElement;
    if (target.dataset.testid === 'egg') {
      const growing = growingPet(state);
      if (growing) tapEgg(growing, elapsed);
      save();
      render();
      const egg = roomRoot.querySelector<HTMLElement>('.egg');
      if (egg) {
        egg.classList.add('egg-tapped');
        egg.addEventListener('animationend', () => egg.classList.remove('egg-tapped'), {
          once: true,
        });
      }
    }
    if (target.dataset.testid === 'toggle-prompts') {
      showPrompts = !showPrompts;
      render();
    }
  });

  // Screen-opening buttons activate on click, after the tap has finished:
  // re-rendering the Room on pointerdown lets the tap's trailing click land
  // on the new dialog's back button and dismiss it immediately.
  roomRoot.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    if (target.dataset.testid === 'open-minigame') {
      startRandomMinigame(state, config);
      save();
      render();
    }
    if (target.dataset.testid === 'open-catalog') {
      showCatalog = true;
      render();
    }
    if (target.closest('[data-testid="open-whistle"]')) {
      showWhistle = true;
      render();
    }
  });

  // Only the bottle, the snack box and the pets are draggable game pieces;
  // every other image/asset must never start a native browser drag.
  document.addEventListener('dragstart', (event) => {
    const target = event.target as HTMLElement;
    const allowed =
      target.dataset?.testid === 'bottle' ||
      target.dataset?.testid === 'snack-box' ||
      Boolean(target.closest?.(PET_SELECTOR));
    if (!allowed) event.preventDefault();
    pendingPetTap = null;
  });

  let draggingBottle = false;
  let draggingSnack = false;
  roomRoot.addEventListener('dragstart', (event) => {
    const target = event.target as HTMLElement;
    if (target.dataset.testid === 'bottle') {
      draggingBottle = true;
      event.dataTransfer?.setData('text/plain', 'bottle');
    }
    if (target.dataset.testid === 'snack-box') {
      draggingSnack = true;
      event.dataTransfer?.setData('text/plain', 'snack');
    }
  });
  roomRoot.addEventListener('dragover', (event) => {
    if (draggingBottle || draggingSnack) event.preventDefault();
  });
  roomRoot.addEventListener('drop', (event) => {
    const target = event.target as HTMLElement;
    const hatchling = target.closest?.('[data-testid="hatchling"]');
    if (draggingBottle && hatchling) {
      event.preventDefault();
      const growing = growingPet(state);
      if (growing) feedHatchling(growing);
      draggingBottle = false;
      save();
      render();
    }
    // The Snack goes to the Pet it was dropped on.
    const petWrap = target.closest<HTMLElement>(PET_SELECTOR);
    const fedPet = petWrap ? petById(state, petWrap.dataset.petId ?? '') : undefined;
    if (draggingSnack && fedPet) {
      event.preventDefault();
      draggingSnack = false;
      if (feedSnack(state, fedPet, config, elapsed)) {
        save();
        render();
      }
    }
  });
  let pendingPetTap: {
    pet: PetState;
    pointerId: number;
    startX: number;
    startY: number;
  } | null = null;

  roomRoot.addEventListener('pointerdown', (event) => {
    const target = event.target as HTMLElement;
    // Touch fallback: tapping the bottle feeds the hatchling directly.
    const growing = growingPet(state);
    if (target.dataset.testid === 'bottle' && growing?.babyPromptDue) {
      feedHatchling(growing);
      save();
      render();
    }
    if (target.dataset.testid === 'snack-box') {
      if (feedSnackFromBox(state, config, elapsed)) {
        save();
        render();
      }
    }
    const petWrap = target.closest<HTMLElement>(PET_SELECTOR);
    const tappedPet = petWrap ? petById(state, petWrap.dataset.petId ?? '') : undefined;
    if (tappedPet) {
      pendingPetTap = {
        pet: tappedPet,
        pointerId: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
      };
    }
  });

  // Frame clock: reset when the page becomes visible again so the first frame
  // after a hidden period does not feed the entire hidden duration into the
  // stage timers at once (no timer catch-up).
  let last = performance.now();
  document.addEventListener('visibilitychange', () => {
    setPaused(state, document.hidden);
    if (!document.hidden) {
      last = performance.now();
    }
  });

  const petDrag = createPetDragController(roomRoot, state, config, {
    getLayout: () => activeLayout(),
    getElapsed: () => elapsed,
    onInteraction: () => checkAndCelebrate(),
    onDrop: () => {
      save();
      render();
    },
    onWanderTarget: (pet, target) => {
      motionFor(pet).wanderTarget = target;
    },
    onAutonomousTarget: (pet, target) => {
      motionFor(pet).autonomousTarget = target;
    },
    onDragStart: (pet) => {
      motionFor(pet).callTarget = null;
    },
    panRoomBy: panBy,
    // The Wardrobe and Makeup Mirror open their close-up dialogs on drop.
    onDropOnObject: (pet, itemId) => {
      const item = catalogItem(config, itemId);
      if (isClosetFixture(item)) {
        showCatalog = false;
        showMirror = false;
        mirrorPetId = null;
        showCloset = true;
        closetPetId = pet.id;
        recordInteraction(state, itemId);
        checkAndCelebrate();
        return true;
      }
      if (isMakeupMirrorItem(item)) {
        showCatalog = false;
        showCloset = false;
        closetPetId = null;
        showMirror = true;
        mirrorPetId = pet.id;
        recordInteraction(state, itemId);
        return true;
      }
      return false;
    },
    onDragStateChange: () => refreshRoomDepth(),
  });

  // A Pet only reacts to a tap, not to picking it up for a drag: defer the
  // reaction until pointerup when the pointer has not moved. This keeps a
  // drag-and-drop (e.g. onto the Makeup Mirror) free of a tap reaction.
  window.addEventListener('pointermove', (event) => {
    if (!pendingPetTap || event.pointerId !== pendingPetTap.pointerId) return;
    if (
      Math.hypot(event.clientX - pendingPetTap.startX, event.clientY - pendingPetTap.startY) >
      PET_TAP_MAX_MOVE_PX
    ) {
      pendingPetTap = null;
    }
  });
  window.addEventListener('pointerup', (event) => {
    if (!pendingPetTap || event.pointerId !== pendingPetTap.pointerId) return;
    const tappedPet = pendingPetTap.pet;
    pendingPetTap = null;
    if (showMirror || showWhistle || showCloset || showCatalog || showExchange || showSettings) return;
    if (state.minigame) return;
    petReaction(tappedPet, config, elapsed);
    save();
    render();
  });
  window.addEventListener('pointercancel', (event) => {
    if (pendingPetTap && event.pointerId === pendingPetTap.pointerId) pendingPetTap = null;
  });
  window.addEventListener('blur', () => {
    pendingPetTap = null;
  });

  /** Re-applies floor-depth order, including the current drag exception. */
  function refreshRoomDepth(): void {
    updateRoomDepth(roomRoot, petDrag.draggedPet()?.id ?? null);
  }

  // Horizontal pan state: drag or tap-hold on the room background. The .room
  // layer is as wide as the placed objects require (at least the viewport) and
  // is translated within #room (which clips it and stays fixed, so HUD/buttons
  // never scroll). Tapping and holding the last 8% of either side edge
  // autoscrolls the room continuously; drags that start outside the edge zones
  // stay a direct 1:1 pan.
  let panX = 0;
  let panPointerId: number | null = null;
  let panStartClientX = 0;
  let panStartPanX = 0;
  let panStartedInEdge = false;
  let panInEdgeMode = false;
  let edgePointerClientX = 0;

  function roomLayer(): HTMLElement | null {
    return roomRoot.querySelector<HTMLElement>(ROOM_LAYER_SELECTOR);
  }

  function maxPan(): number {
    const layer = roomLayer();
    if (!layer) return 0;
    return Math.max(0, layer.getBoundingClientRect().width - roomRoot.getBoundingClientRect().width);
  }

  function clampPanX(): void {
    if (!roomLayer()) return;
    panX = Math.min(Math.max(panX, 0), maxPan());
  }

  function applyPan(): void {
    clampPanX();
    const layer = roomLayer();
    if (!layer) return;
    layer.style.transform = `translateX(${-panX}px)`;
  }

  /**
   * Adapts the pan when the layout changes so the hatch center keeps its place
   * in the view (centered stays centered, a panned view does not jump), then
   * clamps to the new pan bounds.
   */
  function syncPanToLayout(
    previous: RoomLayout | null,
    previousViewportWidth: number,
    next: RoomLayout,
  ): void {
    const viewportWidth = roomRoot.getBoundingClientRect().width;
    if (viewportWidth > 0 && previous && previousViewportWidth > 0) {
      const oldHatchPx = (previousViewportWidth * -previous.left) / 100;
      const oldHatchScreenFraction = (oldHatchPx - panX) / previousViewportWidth;
      const newHatchPx = (viewportWidth * -next.left) / 100;
      panX = newHatchPx - oldHatchScreenFraction * viewportWidth;
    }
    applyPan();
  }

  function panBy(deltaX: number): void {
    panX += deltaX;
    clampPanX();
    applyPan();
  }

  /**
   * Frames the growth-stage anchor together with the Wardrobe when the view
   * opens, falling back to the hatch center if no Wardrobe is resolved.
   */
  function frameOpeningView(): void {
    const layout = activeLayout();
    const layer = roomLayer();
    if (!layer) return;
    const layerWidth = layer.getBoundingClientRect().width;
    const viewportWidth = roomRoot.getBoundingClientRect().width;
    const wardrobe = layout.items.find((item) => {
      const entry = catalogItem(config, item.id);
      return entry !== undefined && isClosetFixture(entry);
    });
    const mirror = layout.items.find((item) => {
      const entry = catalogItem(config, item.id);
      return entry !== undefined && isMakeupMirrorItem(entry);
    });
    let focusX = 0;
    if (wardrobe || mirror) {
      const anchor = hatchAnchorFootprint(readPetSizeCqw(), readRoomHeightCqw(roomRoot));
      let left = anchor.left;
      let right = anchor.right;
      if (wardrobe) {
        left = Math.min(left, wardrobe.footprint.left);
        right = Math.max(right, wardrobe.footprint.right);
      }
      if (mirror) {
        left = Math.min(left, mirror.footprint.left);
        right = Math.max(right, mirror.footprint.right);
      }
      focusX = (left + right) / 2;
    }
    const focusPx = (roomXToPercent(focusX, layout) / 100) * layerWidth;
    panX = Math.min(Math.max(focusPx - viewportWidth / 2, 0), maxPan());
    applyPan();
  }

  function edgePanVelocityAt(clientX: number): number {
    return edgeAutoscrollVelocity(clientX, roomRoot.getBoundingClientRect());
  }

  const edgePanAutoscroll = createEdgeAutoscrollRunner({
    velocity: () =>
      panPointerId !== null && panInEdgeMode ? edgePanVelocityAt(edgePointerClientX) : 0,
    onPan: (deltaX) => panBy(deltaX),
    isPaused: () => petDrag.isDragging() || draggingBottle || draggingSnack,
  });

  function startPan(event: PointerEvent): void {
    if (panPointerId !== null || !roomLayer()) return;
    if (petDrag.isDragging() || draggingBottle || draggingSnack) return;
    panPointerId = event.pointerId;
    panStartClientX = event.clientX;
    panStartPanX = panX;
    panStartedInEdge = event.button === 0 && edgePanVelocityAt(event.clientX) !== 0;
    if (panStartedInEdge) {
      panInEdgeMode = true;
      edgePointerClientX = event.clientX;
      edgePanAutoscroll.start();
    } else {
      panInEdgeMode = false;
    }
    captureTrustedPointer(roomRoot, event);
  }

  function movePan(event: PointerEvent): void {
    if (panPointerId !== event.pointerId) return;
    const clientX = event.clientX;
    const blocked = petDrag.isDragging() || draggingBottle || draggingSnack;
    if (panStartedInEdge) {
      if (edgePanVelocityAt(clientX) !== 0) {
        edgePointerClientX = clientX;
        panInEdgeMode = true;
        edgePanAutoscroll.start();
        return;
      }
      if (panInEdgeMode) {
        edgePanAutoscroll.stop();
        panInEdgeMode = false;
        panStartClientX = clientX;
        panStartPanX = panX;
        return;
      }
    }
    if (blocked) {
      // Rebase so a later move continues from the current pointer/pan.
      panStartClientX = clientX;
      panStartPanX = panX;
      return;
    }
    // Touch pointers pan with the finger (content follows the swipe); mouse
    // keeps the existing direction (dragging right translates the layer left).
    const dx = clientX - panStartClientX;
    panX = panStartPanX + (event.pointerType === 'touch' ? -dx : dx);
    applyPan();
  }

  function clearPan(): void {
    if (panPointerId === null) return;
    const pointerId = panPointerId;
    panPointerId = null;
    panStartedInEdge = false;
    panInEdgeMode = false;
    edgePanAutoscroll.stop();
    releasePointerCaptureIfHeld(roomRoot, pointerId);
  }

  function handlePanEnd(event: PointerEvent): void {
    if (panPointerId !== event.pointerId) return;
    clearPan();
  }

  // Drag or tap-hold panning of the room background. Interactive elements
  // (buttons, pets, bottle, snack-box, egg, prompt cards, hatchling) never
  // start a pan or edge autoscroll.
  roomRoot.addEventListener('pointerdown', (event) => {
    const target = event.target as HTMLElement;
    const interactive =
      target.closest(PET_SELECTOR) ||
      target.closest('[data-testid="bottle"]') ||
      target.closest('[data-testid="snack-box"]') ||
      target.closest('[data-testid="egg"]') ||
      target.closest('[data-testid="hatchling"]') ||
      target.closest(PLACED_ITEM_SELECTOR) ||
      target.closest('.minigame-button') ||
      target.closest('.tasks-button') ||
      target.closest('.prompt-card') ||
      target.closest('.prompt-bubble');
    if (interactive) return;
    startPan(event);
  });

  window.addEventListener('pointermove', movePan);
  window.addEventListener('pointerup', handlePanEnd);
  window.addEventListener('pointercancel', handlePanEnd);
  window.addEventListener('blur', clearPan);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearPan();
  });

  // The Room container's size drives both the dynamic layout (pet-size
  // breakpoint, canvas width) and rendered floor-depth geometry. The observer
  // covers viewport resizes and orientation changes, so no separate window
  // listeners are needed.
  new ResizeObserver(() => {
    const viewportWidth = roomRoot.getBoundingClientRect().width;
    if (viewportWidth <= 0) return;
    const { previous, previousViewportWidth, layout } = refreshRoomLayout();
    if (roomLayer()) {
      applyRoomLayout(roomRoot, state, layout);
      syncPanToLayout(previous, previousViewportWidth, layout);
    }
    refreshRoomDepth();
    if (showSettings) syncSettingsDialogPaddings();
  }).observe(roomRoot);

  // Last known pointer positions, used to slow a Pet while the mouse or a
  // finger is over it. A mouse or pen stays tracked while it hovers; a touch
  // is tracked only while the finger is down.
  const pointers = new Map<number, { x: number; y: number; type: string }>();
  function trackPointer(event: PointerEvent): void {
    pointers.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
      type: event.pointerType,
    });
  }
  window.addEventListener('pointermove', trackPointer);
  window.addEventListener('pointerdown', trackPointer);
  function releasePointer(event: PointerEvent): void {
    if (event.pointerType === 'touch') pointers.delete(event.pointerId);
  }
  window.addEventListener('pointerup', releasePointer);
  window.addEventListener('pointercancel', releasePointer);
  document.documentElement.addEventListener('pointerleave', () => {
    for (const [id, pointer] of pointers) {
      if (pointer.type !== 'touch') pointers.delete(id);
    }
  });

  function pointerOverPetIds(): Set<string> {
    const over = new Set<string>();
    for (const pointer of pointers.values()) {
      const target = document.elementFromPoint(pointer.x, pointer.y);
      const wrap = target instanceof Element
        ? target.closest<HTMLElement>(PET_SELECTOR)
        : null;
      if (wrap?.dataset.petId) over.add(wrap.dataset.petId);
    }
    return over;
  }

  // Follow the Pet wrapper's left/top transition from the stylesheet so the
  // depth refresh covers the full ease instead of mirroring its duration.
  const petPositionTransitionSeconds =
    Number.parseFloat(
      getComputedStyle(document.documentElement).getPropertyValue('--pet-position-transition'),
    ) || 0.2;
  const DEPTH_SETTLE_SECONDS = petPositionTransitionSeconds + 0.1;
  let lastDepthMotionAt = -Infinity;

  /** Advances one Grown Pet's wandering, moods and play for a time step. */
  function stepGrownPet(
    pet: PetState,
    motion: PetMotion,
    delta: number,
    pointerOver: boolean,
  ): void {
    const speed = effectiveWanderSpeed(config, pointerOver);
    updatePetExpression(pet, config, elapsed);
    updatePetDesire(state, pet, config, elapsed);
    endPetEatingIfDue(pet, elapsed);
    endPetHeartsIfDue(pet, elapsed);

    const layout = activeLayout();
    const bounds = layout.bounds;
    const hiddenZones = layout.hiddenZones;
    if (pet.interaction) {
      if (endPetInteractionIfDue(pet, elapsed)) {
        motion.wanderTarget = petWanderTarget(bounds, hiddenZones, {
          from: pet.position,
          layout,
          requireReachableRandom: true,
        });
        motion.autonomousTarget = null;
      }
      return;
    }
    if (petDrag.draggedPet() === pet) {
      motion.callTarget = null;
      motion.autonomousTarget = null;
      return;
    }
    if (motion.callTarget) {
      const target = motion.callTarget;
      const arrived = () =>
        Math.hypot(target.x - pet.position.x, target.y - pet.position.y) <
        CALL_ARRIVAL_DISTANCE_CQW;
      if (!arrived()) {
        const moved = movePetToward(pet, target, delta, speed, bounds, layout);
        if (!arrived() && (moved || speed * delta === 0)) return;
      }
      motion.callTarget = null;
      motion.wanderTarget = null;
      motion.autonomousTarget = null;
    }

    // Wandering must leave a completely-hidden position instead of lingering
    // or starting a new autonomous approach from behind the item. An already
    // active autonomous approach keeps its existing behavior.
    const hidden = isPetHidden(layout, pet.position);
    if (!motion.autonomousTarget) {
      const target = motion.wanderTarget;
      const needsTarget =
        !target ||
        isInHiddenZone(target.x, target.y, hiddenZones) ||
        Math.hypot(target.x - pet.position.x, target.y - pet.position.y) <
          CALL_ARRIVAL_DISTANCE_CQW;
      if (hidden) {
        if (needsTarget) {
          motion.wanderTarget = petWanderTarget(bounds, hiddenZones, {
            from: pet.position,
            layout,
            requireReachableRandom: true,
          });
        }
      } else if (needsTarget) {
        const picked = pickAutonomousInteraction(state, pet, config);
        if (picked) {
          motion.autonomousTarget = picked;
          motion.wanderTarget = null;
        } else {
          motion.wanderTarget = petWanderTarget(bounds, hiddenZones, {
            from: pet.position,
            layout,
          });
        }
      }
    }

    if (motion.autonomousTarget) {
      const approachable =
        state.placedFurniture.includes(motion.autonomousTarget) &&
        !isItemInUseByOtherPet(state, pet, motion.autonomousTarget);
      const spot = approachable
        ? interactionApproachSpot(config, motion.autonomousTarget, bounds, layout)
        : null;
      if (!spot) {
        motion.autonomousTarget = null;
      } else {
        const moved = movePetToward(pet, spot, delta, speed, bounds, layout);
        if (
          Math.hypot(spot.x - pet.position.x, spot.y - pet.position.y) <
          CALL_ARRIVAL_DISTANCE_CQW
        ) {
          startPetInteraction(
            state,
            pet,
            config,
            motion.autonomousTarget,
            elapsed,
            false,
            layout,
          );
          motion.autonomousTarget = null;
          motion.wanderTarget = null;
        } else if (!moved && speed * delta > 0) {
          motion.autonomousTarget = null;
          motion.wanderTarget = petWanderTarget(bounds, hiddenZones);
        }
      }
    } else if (motion.wanderTarget) {
      const moved = movePetToward(
        pet,
        motion.wanderTarget,
        delta,
        speed,
        bounds,
        layout,
        { avoidHiddenZones: true },
      );
      if (!moved && speed * delta > 0) {
        motion.wanderTarget = petWanderTarget(bounds, hiddenZones, {
          from: pet.position,
          layout,
          requireReachableRandom: true,
        });
      }
    }
  }

  /** Keeps a Pet's Room element in sync with its state; returns whether it moved. */
  function syncPetElement(pet: PetState, motion: PetMotion, xBefore: number, yBefore: number): boolean {
    if (pet.position.x < xBefore - 0.01) motion.facing = 'left';
    else if (pet.position.x > xBefore + 0.01) motion.facing = 'right';
    const moved = Math.hypot(pet.position.x - xBefore, pet.position.y - yBefore);
    const walking = petDrag.draggedPet() !== pet && !pet.interaction && moved > 0.01;
    if (walking) motion.lastWalkAt = elapsed;

    const el = petElement(roomRoot, pet);
    if (el) {
      el.style.left = `${roomXToPercent(pet.position.x, activeLayout())}%`;
      el.style.top = `${pet.position.y}%`;
      el.dataset.expression = pet.expression;
      el.dataset.facing = motion.facing;
      if (elapsed - motion.lastWalkAt < 0.15) el.dataset.walking = 'true';
      else delete el.dataset.walking;
      if (isPetReacting(pet, elapsed)) el.dataset.reacting = 'true';
      else delete el.dataset.reacting;
    }
    return moved > 0.5;
  }

  function frame(now: number): void {
    // Clamp the time step so a hidden tab (or clock skew) cannot fast-forward
    // stage timers: negative deltas become 0, gaps are capped at 0.25s.
    const delta = Math.min(Math.max((now - last) / 1000, 0), 0.25);
    last = now;
    elapsed += delta;
    const growing = growingPet(state);
    const growingBefore = growing
      ? { stage: growing.stage, taps: growing.eggTapsDone, prompt: growing.babyPromptDue }
      : null;
    tick(state, delta);

    // A Pet that grows up mid-session gets its default name immediately,
    // so it is never shown nameless until the next reload.
    for (const pet of state.pets) {
      if (pet.stage === 'grown') ensureDefaultName(config, pet);
    }

    // A stage change, a new bottle prompt, a new desire, eating or hearts must
    // appear immediately; wandering is saved periodically.
    let mustRender = false;
    let mustSave = false;
    let anyPetMoved = false;
    if (growing && growingBefore) {
      if (growing.stage !== growingBefore.stage || growing.babyPromptDue !== growingBefore.prompt) {
        mustRender = true;
      } else if (growing.eggTapsDone !== growingBefore.taps) {
        mustSave = true;
      }
    }

    if (!state.paused) {
      const overPetIds = pointerOverPetIds();
      for (const pet of grownPets(state)) {
        const motion = motionFor(pet);
        const xBefore = pet.position.x;
        const yBefore = pet.position.y;
        const desireBefore = pet.desire;
        const eatingBefore = pet.eating;
        const heartsBefore = pet.hearts;
        const interactionBefore = pet.interaction;
        stepGrownPet(pet, motion, delta, overPetIds.has(pet.id));
        if (pet.position.x !== xBefore || pet.position.y !== yBefore) {
          anyPetMoved = true;
        }
        const moved = syncPetElement(pet, motion, xBefore, yBefore);
        if (
          pet.desire !== desireBefore ||
          pet.eating !== eatingBefore ||
          pet.hearts !== heartsBefore ||
          pet.interaction !== interactionBefore
        ) {
          mustRender = true;
        } else if (moved && elapsed - lastWanderSaveAt >= 2) {
          mustSave = true;
        }
      }
      // While dragging, the pointer can move the Pet outside this loop; while
      // walking, the Pet's CSS left/top transition keeps easing for a moment
      // after its state position stops changing. Skip refreshes when nothing
      // moved to avoid recomputing rendered geometry every idle frame.
      if (petDrag.isDragging() || anyPetMoved || elapsed - lastDepthMotionAt < DEPTH_SETTLE_SECONDS) {
        if (anyPetMoved) lastDepthMotionAt = elapsed;
        refreshRoomDepth();
      }
    }

    if (mustRender) {
      save();
      // The exchange and Whistle dialogs hide the Room; keep their UI intact.
      if (!showExchange && !showWhistle) render();
    } else if (mustSave) {
      lastWanderSaveAt = elapsed;
      save();
    }
    requestAnimationFrame(frame);
  }

  // A restored or fresh Grown Pet is clamped into the walkable floor once the
  // current dynamic Room bounds are known; interacting Pets keep their spots.
  const initialLayout = computeRoomLayout();
  clampGrownPetsToBounds(initialLayout.bounds);
  roomView = {
    layout: initialLayout,
    viewportWidth: roomRoot.getBoundingClientRect().width,
  };

  const linkedExchangeCode = takeExchangeLinkCode();
  if (linkedExchangeCode !== null) applyExchangeLink(linkedExchangeCode);

  render();
  save();

  // Frame the egg/Hatchling anchor and the Wardrobe together so the new egg
  // and fixture open side by side instead of overlapping at pan 0.
  requestAnimationFrame(() => {
    frameOpeningView();
  });

  requestAnimationFrame(frame);
  window.addEventListener('beforeunload', save);
}

void main();
