import { createEngine, giveBottle, resetGame, setPaused, tapEgg, tick, toSave } from './engine/engine';
import {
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
  isItemInUseByOtherPet,
  isPetReacting,
  movePetToward,
  petById,
  petReaction,
  petWanderTarget,
  pickAutonomousInteraction,
  setPetName,
  startPetInteraction,
  updatePetDesire,
  updatePetExpression,
} from './engine/pet';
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
import { loadSave, persistSave } from './engine/storage';
import { buyCookies, buyOutfit, buyPetEgg, buyRoomItem, placeRoomItem, removeRoomItem } from './engine/shop';
import { checkPrompts, recordInteraction } from './engine/prompts';
import type { Config, EngineState, PetState } from './engine/types';
import { renderCatalog, type ShopCategory } from './ui/catalog';
import { renderDebugMenu } from './ui/debug';
import { renderCloset } from './ui/closet';
import { renderHud } from './ui/hud';
import { renderCannonGame } from './ui/cannon';
import { renderCookieJumpGame } from './ui/cookie-jump';
import { renderMemoryGame } from './ui/memory';
import { renderRoom, type PetView, type PetViews } from './ui/room';
import { PET_SELECTOR, PLACED_ITEM_SELECTOR, ROOM_LAYER_SELECTOR } from './ui/room-contract';
import { clearSettings, renderSettings } from './ui/settings';
import { updateRoomDepth } from './ui/room-depth';
import { createPetDragController, petElement } from './ui/pet-drag';
import {
  EDGE_AUTOSCROLL_MAX_FRAME_SECONDS,
  edgeAutoscrollVelocity,
} from './ui/edge-autoscroll';
import { showCelebration, showMinigameReward } from './ui/reward';
import {
  getStoredLanguage,
  setStoredLanguage,
  translate,
  type Language,
} from './i18n';

// Every Pet's sprite is inlined into the page, so all of them are loaded once
// at startup and looked up by Pet Definition id.
async function loadPetViews(config: Config): Promise<PetViews> {
  const entries = await Promise.all(
    config.pets.list.map(async (definition): Promise<[string, PetView]> => [
      definition.id,
      {
        sprite: definition.assets.sprite,
        spriteSvg: await fetch(definition.assets.sprite).then((response) => response.text()),
        egg: definition.assets.egg,
        eggSvg: await fetch(definition.assets.egg).then((response) => response.text()),
        hatchling: definition.assets.hatchling,
        displayName: definition.displayName,
      },
    ]),
  );
  return Object.fromEntries(entries);
}

/** Session-only movement of a Grown Pet; never saved. */
interface PetMotion {
  wanderTarget: { x: number; y: number } | null;
  autonomousTarget: string | null;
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
      motion = { wanderTarget: null, autonomousTarget: null, facing: 'right', lastWalkAt: -1 };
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

  let showCatalog = false;
  let showCloset = false;
  let showPrompts = false;
  let showSettings = false;
  let activeCatalogCategory: ShopCategory = 'room';
  let activeClosetCategory: 'sunglasses' | 'hats' | 'scarfs' | 'shoes' = 'sunglasses';
  /** Centre the Room on the new egg when the shop closes. */
  let centerRoomOnLeave = false;
  /** The Pet whose Closet is open. */
  let closetPetId: string | null = null;

  function render(): void {
    const round = state.minigame;
    const closetPet = showCloset
      ? (petById(state, closetPetId ?? '') ?? grownPets(state)[0])
      : undefined;
    if (round?.kind === 'memory') {
      renderMemoryGame(
        roomRoot,
        state,
        () => {
          if (state.minigame?.kind === 'memory' && isMemoryRoundComplete(state.minigame)) {
            completeMemoryRound(state);
            showMinigameReward();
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
            completeCannonRound(state);
            showMinigameReward();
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
      renderCookieJumpGame(
        roomRoot,
        state,
        config,
        petViews[(grownPets(state)[0] ?? state.pets[0]).id].sprite,
        () => {
          if (state.minigame?.kind === 'cookie-jump' && isCookieJumpRoundComplete(state.minigame)) {
            completeCookieJumpRound(state);
            showMinigameReward();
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
        petViews[closetPet.id],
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
        language,
      );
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
        (petId) => {
          if (buyPetEgg(state, config, petId)) {
            centerRoomOnLeave = true;
            save();
            render();
          }
        },
        () => {
          showCatalog = false;
          save();
          render();
          if (centerRoomOnLeave) {
            centerRoomOnLeave = false;
            centerRoom();
          }
        },
        language,
      );
    } else {
      renderRoom(roomRoot, state, config, petViews, {
        language,
        snackBoxSvg,
        showPrompts,
        onRoomGeometryChange: refreshRoomDepth,
      });
      // renderRoom recreates the .room pan layer, so re-apply the current pan
      // after every render to keep the viewport position stable.
      applyPan();
      refreshRoomDepth();
    }
    renderHud(hudRoot, state, promptPetName, openSettings, language);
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

  function mountSettings(): void {
    renderSettings(settingsRoot, language, {
      onClose: closeSettings,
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

  function setBackgroundInert(inert: boolean): void {
    for (const element of [hudRoot, roomRoot, debugRoot]) {
      element.inert = inert;
    }
  }

  function focusSettingsButton(): void {
    hudRoot.querySelector<HTMLElement>('[data-testid="open-settings"]')?.focus();
  }

  function resetGameToFreshState(): void {
    const settingsWasOpen = showSettings;
    resetGame(state, config);
    motions.clear();
    showCatalog = false;
    showCloset = false;
    showSettings = false;
    closetPetId = null;
    centerRoomOnLeave = false;
    save();
    render();
    centerRoom();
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
    const name = window.prompt(translate(language, 'renamePrompt'), pet.name);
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
    if (target.dataset.testid === 'open-minigame') {
      startRandomMinigame(state, config);
      save();
      render();
    }
    if (target.dataset.testid === 'open-catalog') {
      showCatalog = true;
      render();
    }
    if (target.dataset.testid === 'leave-closet') {
      showCloset = false;
      closetPetId = null;
      save();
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
    if (draggingBottle && target.dataset.testid === 'hatchling') {
      event.preventDefault();
      const growing = growingPet(state);
      if (growing) feedHatchling(growing);
      draggingBottle = false;
      save();
      render();
    }
    // The Snack goes to the Pet it was dropped on.
    const petWrap = target.closest<HTMLElement>(PET_SELECTOR);
    const fedPet = petWrap ? petById(state, petWrap.dataset.pet ?? '') : undefined;
    if (draggingSnack && fedPet) {
      event.preventDefault();
      draggingSnack = false;
      if (feedSnack(state, fedPet, config, elapsed)) {
        save();
        render();
      }
    }
  });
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
    const tappedPet = petWrap ? petById(state, petWrap.dataset.pet ?? '') : undefined;
    if (tappedPet) {
      petReaction(tappedPet, config, elapsed);
      save();
      render();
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
    panRoomBy: panBy,
    // The Wardrobe and any future fixture open a Pet's Closet on drop.
    onDropOnObject: (pet, itemId) => {
      const item = config.catalog.find((entry) => entry.id === itemId);
      if (!item || item.kind !== 'fixture' || item.interaction !== 'closet') return false;
      showCloset = true;
      closetPetId = pet.id;
      recordInteraction(state, itemId);
      checkAndCelebrate();
      return true;
    },
    onDragStateChange: () => refreshRoomDepth(),
  });

  /** Re-applies floor-depth order, including the current drag exception. */
  function refreshRoomDepth(): void {
    updateRoomDepth(roomRoot, petDrag.draggedPet()?.id ?? null);
  }

  // Horizontal pan state: drag or tap-hold on the room background. The .room
  // layer is 3× the viewport wide and is translated within #room (which clips
  // it and stays fixed, so HUD/buttons never scroll). Tapping and holding the
  // last 8% of either side edge autoscrolls the room continuously; drags that
  // start outside the edge zones stay a direct 1:1 pan.
  let panX = 0;
  let panPointerId: number | null = null;
  let panStartClientX = 0;
  let panStartPanX = 0;
  let panStartedInEdge = false;
  let panInEdgeMode = false;
  let edgePointerClientX = 0;
  let edgePanFrame: number | null = null;
  let edgePanLastTime: number | null = null;

  function roomLayer(): HTMLElement | null {
    return roomRoot.querySelector<HTMLElement>(ROOM_LAYER_SELECTOR);
  }

  function maxPan(): number {
    const layer = roomLayer();
    if (!layer) return 0;
    return Math.max(0, layer.getBoundingClientRect().width - roomRoot.getBoundingClientRect().width);
  }

  function clampPanX(): void {
    panX = Math.min(Math.max(panX, 0), maxPan());
  }

  function applyPan(): void {
    const layer = roomLayer();
    if (!layer) return;
    layer.style.transform = `translateX(${-panX}px)`;
  }

  function panBy(deltaX: number): void {
    panX += deltaX;
    clampPanX();
    applyPan();
  }

  /** Shows the middle of the room, where a new egg appears. */
  function centerRoom(): void {
    panX = maxPan() / 2;
    applyPan();
  }

  function edgePanVelocityAt(clientX: number): number {
    return edgeAutoscrollVelocity(clientX, roomRoot.getBoundingClientRect());
  }

  function stopEdgePanAutoscroll(): void {
    if (edgePanFrame !== null) {
      cancelAnimationFrame(edgePanFrame);
      edgePanFrame = null;
    }
    edgePanLastTime = null;
  }

  function stepEdgePanAutoscroll(timestamp: number): void {
    edgePanFrame = null;
    if (panPointerId === null || !panInEdgeMode) {
      edgePanLastTime = null;
      return;
    }
    if (petDrag.isDragging() || draggingBottle || draggingSnack) {
      edgePanLastTime = timestamp;
      edgePanFrame = requestAnimationFrame(stepEdgePanAutoscroll);
      return;
    }
    const velocity = edgePanVelocityAt(edgePointerClientX);
    if (velocity === 0) {
      edgePanLastTime = null;
      return;
    }
    const elapsedSeconds = edgePanLastTime === null
      ? 0
      : Math.min(
          Math.max((timestamp - edgePanLastTime) / 1000, 0),
          EDGE_AUTOSCROLL_MAX_FRAME_SECONDS,
        );
    edgePanLastTime = timestamp;
    if (elapsedSeconds > 0) {
      panBy(velocity * elapsedSeconds);
    }
    edgePanFrame = requestAnimationFrame(stepEdgePanAutoscroll);
  }

  function startEdgePanAutoscroll(): void {
    panInEdgeMode = true;
    if (edgePanFrame !== null) return;
    edgePanLastTime = performance.now();
    edgePanFrame = requestAnimationFrame(stepEdgePanAutoscroll);
  }

  function startPan(event: PointerEvent): void {
    if (panPointerId !== null || !roomLayer()) return;
    panPointerId = event.pointerId;
    panStartClientX = event.clientX;
    panStartPanX = panX;
    panStartedInEdge = event.button === 0 && edgePanVelocityAt(event.clientX) !== 0;
    if (panStartedInEdge) {
      edgePointerClientX = event.clientX;
      startEdgePanAutoscroll();
    } else {
      panInEdgeMode = false;
    }
    if (event.isTrusted) {
      try {
        roomRoot.setPointerCapture(event.pointerId);
      } catch {
        // Synthetic events and pointers that are no longer active cannot be captured.
      }
    }
  }

  function movePan(event: PointerEvent): void {
    if (panPointerId !== event.pointerId) return;
    if (petDrag.isDragging() || draggingBottle || draggingSnack) return;
    const clientX = event.clientX;
    if (panStartedInEdge) {
      if (edgePanVelocityAt(clientX) !== 0) {
        edgePointerClientX = clientX;
        if (!panInEdgeMode || edgePanFrame === null) startEdgePanAutoscroll();
        return;
      }
      if (panInEdgeMode) {
        stopEdgePanAutoscroll();
        panInEdgeMode = false;
        panStartClientX = clientX;
        panStartPanX = panX;
        return;
      }
    }
    panX = panStartPanX + (clientX - panStartClientX);
    clampPanX();
    applyPan();
  }

  function clearPan(): void {
    if (panPointerId === null) return;
    const pointerId = panPointerId;
    panPointerId = null;
    panStartedInEdge = false;
    panInEdgeMode = false;
    stopEdgePanAutoscroll();
    try {
      if (roomRoot.hasPointerCapture(pointerId)) {
        roomRoot.releasePointerCapture(pointerId);
      }
    } catch {
      // The pointer may already be gone (e.g. blur or pointercancel).
    }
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

  // Depth lines depend on rendered layout geometry, so re-apply them when the
  // Room container's layout size changes. The observer also covers viewport
  // resizes and orientation changes, so no separate window listeners are needed.
  new ResizeObserver(() => refreshRoomDepth()).observe(roomRoot);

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
      if (wrap?.dataset.pet) over.add(wrap.dataset.pet);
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

    if (pet.interaction) {
      if (endPetInteractionIfDue(pet, elapsed)) {
        motion.wanderTarget = petWanderTarget();
        motion.autonomousTarget = null;
      }
      return;
    }
    if (petDrag.draggedPet() === pet) {
      motion.autonomousTarget = null;
      return;
    }

    if (!motion.autonomousTarget) {
      const target = motion.wanderTarget;
      if (!target || Math.hypot(target.x - pet.position.x, target.y - pet.position.y) < 1) {
        const picked = pickAutonomousInteraction(state, pet, config);
        if (picked) {
          motion.autonomousTarget = picked;
          motion.wanderTarget = null;
        } else {
          motion.wanderTarget = petWanderTarget();
        }
      }
    }

    if (motion.autonomousTarget) {
      const approachable =
        state.placedFurniture.includes(motion.autonomousTarget) &&
        !isItemInUseByOtherPet(state, pet, motion.autonomousTarget);
      const spot = approachable ? interactionApproachSpot(config, motion.autonomousTarget) : null;
      if (!spot) {
        motion.autonomousTarget = null;
      } else {
        movePetToward(pet, spot, delta, speed);
        if (Math.hypot(spot.x - pet.position.x, spot.y - pet.position.y) < 1) {
          startPetInteraction(state, pet, config, motion.autonomousTarget, elapsed, false);
          motion.autonomousTarget = null;
          motion.wanderTarget = null;
        }
      }
    } else if (motion.wanderTarget) {
      movePetToward(pet, motion.wanderTarget, delta, speed);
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
      el.style.left = `${pet.position.x}%`;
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
      render();
    } else if (mustSave) {
      lastWanderSaveAt = elapsed;
      save();
    }
    requestAnimationFrame(frame);
  }

  render();
  save();

  // Start the viewport centered on the room so the egg/pet at room 50% is
  // visible on load instead of off-screen at pan 0.
  requestAnimationFrame(() => {
    clampPanX();
    centerRoom();
  });

  requestAnimationFrame(frame);
  window.addEventListener('beforeunload', save);
}

void main();
