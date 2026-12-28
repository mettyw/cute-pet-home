import { createEngine, giveBottle, setPaused, tapEgg, tick, toSave } from './engine/engine';
import {
  endPetInteractionIfDue,
  isPetReacting,
  movePetToward,
  petReaction,
  petWanderTarget,
  updatePetExpression,
  updatePetDesire,
  feedSnack,
  endPetEatingIfDue,
  endPetHeartsIfDue,
  pickAutonomousInteraction,
  pickDefaultName,
  activePet,
  setPetName,
  startPetInteraction,
  interactionApproachSpot,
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
import { buyCookies, buyItem, buyRoomItem, placeRoomItem, removeRoomItem } from './engine/shop';
import { checkPrompts } from './engine/prompts';
import type { Config, EngineState } from '../src/engine/types';
import { renderCatalog, type ShopCategory } from './ui/catalog';
import { renderDebugMenu } from './ui/debug';
import { renderCloset } from './ui/closet';
import { renderHud } from './ui/hud';
import { renderCannonGame } from './ui/cannon';
import { renderCookieJumpGame } from './ui/cookie-jump';
import { renderMemoryGame } from './ui/memory';
import { renderRoom, type PetView } from './ui/room';
import { createPetDragController } from './ui/pet-drag';
import { showCelebration, showMinigameReward } from './ui/reward';
import {
  getStoredLanguage,
  setStoredLanguage,
  translate,
  type Language,
} from './i18n';

async function main(): Promise<void> {
  const config = (await fetch('config/game.json').then((r) => r.json())) as Config;
  const state: EngineState = createEngine(config, loadSave(localStorage, config));
  const pet = activePet(config, state);
  const petSvg = await fetch(pet.assets.sprite).then((r) => r.text());
  const petView: PetView = {
    spriteSvg: petSvg,
    egg: pet.assets.egg,
    hatchling: pet.assets.hatchling,
    displayName: pet.displayName,
  };
  const snackBoxSvg = await fetch('assets/snack-box.svg').then((r) => r.text());
  if (state.stage === 'grown' && !state.petName) {
    state.petName = pickDefaultName(config, state);
  }

  let wanderTarget: { x: number; y: number } | null = null;
  let autonomousTarget: string | null = null;
  let elapsed = 0;
  let lastWanderSaveAt = 0;
  let lastWalkAt = -1;
  let facing: 'left' | 'right' = 'right';

  const roomRoot = document.querySelector<HTMLElement>('#room')!;
  const hudRoot = document.querySelector<HTMLElement>('#hud')!;
  const debugRoot = document.querySelector<HTMLElement>('#debug')!;
  const debugEnabled = isDebugEnabled(window.location.search);
  let debugVisible = debugEnabled;
  let language: Language = getStoredLanguage(localStorage);

  let showCatalog = false;
  let showCloset = false;
  let showPrompts = false;
  let activeCatalogCategory: ShopCategory = 'room';
  let activeClosetCategory: 'sunglasses' | 'hats' | 'scarfs' | 'shoes' = 'sunglasses';

  function render(): void {
    const round = state.minigame;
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
        pet.assets.sprite,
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
    } else if (showCloset) {
      renderCloset(
        roomRoot,
        state,
        config,
        activeClosetCategory,
        (category) => {
          activeClosetCategory = category;
        },
        petSvg,
        (id) => {
          buyItem(state, config, id);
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
          removeRoomItem(state, id);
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
        () => {
          showCatalog = false;
          save();
          render();
        },
        language,
      );
    } else {
      renderRoom(roomRoot, state, config, petView, snackBoxSvg, language, showPrompts);
      // renderRoom recreates the .room pan layer, so re-apply the current pan
      // after every render to keep the viewport position stable.
      applyPan();
    }
    renderHud(hudRoot, state, renamePet, (selectedLanguage) => {
      language = selectedLanguage;
      setStoredLanguage(localStorage, selectedLanguage);
      render();
    }, language);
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
          onResetGame: () => {
            wanderTarget = null;
            autonomousTarget = null;
            showCatalog = false;
            showCloset = false;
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
  }

  function toggleDebugMenu(): void {
    debugVisible = !debugVisible;
    render();
  }

  window.addEventListener('keydown', (event) => {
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

  function renamePet(): void {
    const name = window.prompt(translate(language, 'renamePrompt'), state.petName);
    if (name !== null) {
      setPetName(state, name);
      save();
      render();
    }
  }

  function checkAndCelebrate(): void {
    const completed = checkPrompts(state, config);
    if (completed.length > 0) {
      showCelebration();
    }
  }

  roomRoot.addEventListener('pointerdown', (event) => {
    const target = event.target as HTMLElement;
    if (target.dataset.testid === 'egg') {
      tapEgg(state, elapsed);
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
    if (target.dataset.testid === 'open-closet') {
      showCloset = true;
      render();
    }
    if (target.dataset.testid === 'leave-closet') {
      showCloset = false;
      save();
      render();
    }
  });

  // Only the bottle, the snack box and the pet are draggable game pieces;
  // every other image/asset must never start a native browser drag.
  document.addEventListener('dragstart', (event) => {
    const target = event.target as HTMLElement;
    const allowed =
      target.dataset?.testid === 'bottle' ||
      target.dataset?.testid === 'snack-box' ||
      Boolean(target.closest?.('[data-testid="pet"]'));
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
      giveBottle(state);
      draggingBottle = false;
      save();
      render();
    }
    if (draggingSnack && target.closest('[data-testid="pet"]')) {
      event.preventDefault();
      draggingSnack = false;
      if (feedSnack(state, config, elapsed)) {
        save();
        render();
      }
    }
  });
  roomRoot.addEventListener('pointerdown', (event) => {
    // Touch fallback: tapping the bottle feeds the hatchling directly.
    const target = event.target as HTMLElement;
    if (target.dataset.testid === 'bottle' && state.babyPromptDue) {
      giveBottle(state);
      save();
      render();
    }
    if (target.dataset.testid === 'snack-box') {
      if (feedSnack(state, config, elapsed)) {
        save();
        render();
      }
    }
    if (target.dataset.testid === 'pet') {
      petReaction(state, config, elapsed);
      save();
      render();
    }
    if (target.dataset.testid === 'name-pet') {
      renamePet();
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
    onWanderTarget: (target) => {
      wanderTarget = target;
    },
    onAutonomousTarget: (target) => {
      autonomousTarget = target;
    },
  });

  // Horizontal pan state: touch drag on the room background only. The .room
  // layer is 3× the viewport wide and is translated within #room (which clips
  // it and stays fixed, so HUD/buttons never scroll).
  let panX = 0;
  let isPanning = false;
  let panStartClientX = 0;
  let panStartPanX = 0;

  function roomLayer(): HTMLElement | null {
    return roomRoot.querySelector<HTMLElement>('.room');
  }

  function clampPanX(): void {
    const layer = roomLayer();
    const rootBox = roomRoot.getBoundingClientRect();
    if (!layer) return;
    const maxPan = Math.max(0, layer.getBoundingClientRect().width - rootBox.width);
    panX = Math.min(Math.max(panX, 0), maxPan);
  }

  function applyPan(): void {
    const layer = roomLayer();
    if (!layer) return;
    layer.style.transform = `translateX(${-panX}px)`;
  }

  function startPan(clientX: number): void {
    isPanning = true;
    panStartClientX = clientX;
    panStartPanX = panX;
  }

  function movePan(clientX: number): void {
    if (!isPanning || petDrag.isDragging() || draggingBottle || draggingSnack) return;
    panX = panStartPanX + (clientX - panStartClientX);
    clampPanX();
    applyPan();
  }

  function endPan(): void {
    isPanning = false;
  }

  // Touch-drag panning of the room background. Interactive elements (buttons,
  // pet, bottle, snack-box, egg, prompt cards, hatchling) never start a pan.
  roomRoot.addEventListener('pointerdown', (event) => {
    const target = event.target as HTMLElement;
    const interactive =
      target.closest('[data-testid="pet"]') ||
      target.closest('[data-testid="bottle"]') ||
      target.closest('[data-testid="snack-box"]') ||
      target.closest('[data-testid="egg"]') ||
      target.closest('[data-testid="hatchling"]') ||
      target.closest('[data-testid^="placed-"]') ||
      target.closest('.minigame-button') ||
      target.closest('.tasks-button') ||
      target.closest('.prompt-card') ||
      target.closest('.prompt-bubble');
    if (interactive) return;
    startPan(event.clientX);
  });

  window.addEventListener('pointermove', (event) => {
    movePan(event.clientX);
  });

  window.addEventListener('pointerup', endPan);
  window.addEventListener('pointercancel', endPan);

  function frame(now: number): void {
    // Clamp the time step so a hidden tab (or clock skew) cannot fast-forward
    // stage timers: negative deltas become 0, gaps are capped at 0.25s.
    const delta = Math.min(Math.max((now - last) / 1000, 0), 0.25);
    last = now;
    elapsed += delta;
    const before = state.stage;
    const tapsBefore = state.eggTapsDone;
    const promptBefore = state.babyPromptDue;
    const desireBefore = state.petDesire;
    const eatingBefore = state.petEating;
    const heartsBefore = state.petHearts;
    const positionBefore = { ...state.petPosition };
    tick(state, delta);

    // A pet that grows up mid-session gets its default name immediately,
    // so it is never shown nameless until the next reload.
    if (state.stage === 'grown' && before !== 'grown' && !state.petName) {
      state.petName = pickDefaultName(config, state);
    }

    if (state.stage === 'grown' && !state.paused) {
      updatePetExpression(state, config, elapsed);
      updatePetDesire(state, config, elapsed);
      if (endPetEatingIfDue(state, elapsed)) {
        save();
        render();
      }
      if (endPetHeartsIfDue(state, elapsed)) {
        save();
        render();
      }
      if (state.petInteraction) {
        if (endPetInteractionIfDue(state, elapsed)) {
          wanderTarget = petWanderTarget();
          autonomousTarget = null;
          save();
          render();
        }
      } else if (petDrag.isDragging()) {
        autonomousTarget = null;
      } else if (autonomousTarget) {
        const spot = state.placedFurniture.includes(autonomousTarget)
          ? interactionApproachSpot(config, autonomousTarget)
          : null;
        if (!spot) {
          autonomousTarget = null;
        } else {
          movePetToward(state, spot, delta, config.pet.wanderSpeed);
          if (Math.hypot(spot.x - state.petPosition.x, spot.y - state.petPosition.y) < 1) {
            startPetInteraction(state, config, autonomousTarget, elapsed, false);
            autonomousTarget = null;
            wanderTarget = null;
            save();
            render();
          }
        }
      } else {
        if (!wanderTarget || Math.hypot(
          wanderTarget.x - state.petPosition.x,
          wanderTarget.y - state.petPosition.y,
        ) < 1) {
          const picked = pickAutonomousInteraction(state, config);
          if (picked) {
            autonomousTarget = picked;
            wanderTarget = null;
          } else {
            wanderTarget = petWanderTarget();
          }
        }
        if (autonomousTarget) {
          const spot = interactionApproachSpot(config, autonomousTarget);
          if (spot) movePetToward(state, spot, delta, config.pet.wanderSpeed);
        } else if (wanderTarget) {
          movePetToward(state, wanderTarget, delta, config.pet.wanderSpeed);
        }
      }
    }

    const reacting = isPetReacting(state, elapsed);
    const moved = Math.hypot(
      state.petPosition.x - positionBefore.x,
      state.petPosition.y - positionBefore.y,
    );
    if (state.petPosition.x < positionBefore.x - 0.01) facing = 'left';
    else if (state.petPosition.x > positionBefore.x + 0.01) facing = 'right';
    const walking =
      state.stage === 'grown' &&
      !petDrag.isDragging() &&
      !state.petInteraction &&
      moved > 0.01;
    if (walking) lastWalkAt = elapsed;
    const pet = roomRoot.querySelector<HTMLElement>('[data-testid="pet"]');
    if (pet) {
      pet.style.left = `${state.petPosition.x}%`;
      pet.style.top = `${state.petPosition.y}%`;
      pet.dataset.expression = state.petExpression;
      pet.dataset.facing = facing;
      if (elapsed - lastWalkAt < 0.15) pet.dataset.walking = 'true';
      else delete pet.dataset.walking;
      if (reacting) pet.dataset.reacting = 'true';
      else delete pet.dataset.reacting;
    }

    if (
      state.stage !== before ||
      state.babyPromptDue !== promptBefore ||
      state.petDesire !== desireBefore ||
      state.petEating !== eatingBefore ||
      state.petHearts !== heartsBefore
    ) {
      // A stage change, a new bottle prompt or a snack craving must appear immediately.
      save();
      render();
    } else if (state.eggTapsDone !== tapsBefore) {
      save();
    } else if (
      Math.hypot(
        state.petPosition.x - positionBefore.x,
        state.petPosition.y - positionBefore.y,
      ) > 0.5 &&
      elapsed - lastWanderSaveAt >= 2
    ) {
      lastWanderSaveAt = elapsed;
      save();
    }
    requestAnimationFrame(frame);
  }

  render();
  save();

  // Start the viewport centered on the room so the egg/kitten at room 50% is
  // visible on load instead of off-screen at pan 0.
  requestAnimationFrame(() => {
    clampPanX();
    const layer = roomLayer();
    const rootBox = roomRoot.getBoundingClientRect();
    if (!layer) return;
    const maxPan = Math.max(0, layer.getBoundingClientRect().width - rootBox.width);
    panX = maxPan / 2;
    applyPan();
  });

  requestAnimationFrame(frame);
  window.addEventListener('beforeunload', save);
}

void main();
