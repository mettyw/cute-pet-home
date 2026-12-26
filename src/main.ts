import { createEngine, giveBottle, setPaused, tapEgg, tick, toSave } from './engine/engine';
import {
  completeMemoryRound,
  isMemoryRoundComplete,
  leaveMinigame,
  startMemoryRound,
} from './engine/minigame';
import { loadSave, persistSave } from './engine/storage';
import type { Config, EngineState } from './engine/types';
import { renderHud } from './ui/hud';
import { renderMemoryGame } from './ui/memory';
import { renderRoom } from './ui/room';

async function main(): Promise<void> {
  const config = (await fetch('config/game.json').then((r) => r.json())) as Config;
  const state: EngineState = createEngine(config, loadSave(localStorage));

  const roomRoot = document.querySelector<HTMLElement>('#room')!;
  const hudRoot = document.querySelector<HTMLElement>('#hud')!;

  function render(): void {
    if (state.minigame) {
      renderMemoryGame(
        roomRoot,
        state,
        () => {
          if (state.minigame && isMemoryRoundComplete(state.minigame)) {
            completeMemoryRound(state);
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
      );
    } else {
      renderRoom(roomRoot, state);
    }
    renderHud(hudRoot, state);
  }

  function save(): void {
    persistSave(localStorage, toSave(state));
  }

  roomRoot.addEventListener('pointerdown', (event) => {
    const target = event.target as HTMLElement;
    if (target.dataset.testid === 'egg') {
      tapEgg(state, state.eggElapsedSeconds);
      save();
      render();
    }
    if (target.dataset.testid === 'open-minigame') {
      startMemoryRound(state, config);
      save();
      render();
    }
  });

  let draggingBottle = false;
  roomRoot.addEventListener('dragstart', (event) => {
    const target = event.target as HTMLElement;
    if (target.dataset.testid === 'bottle') {
      draggingBottle = true;
      event.dataTransfer?.setData('text/plain', 'bottle');
    }
  });
  roomRoot.addEventListener('dragover', (event) => {
    if (draggingBottle) event.preventDefault();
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
  });
  roomRoot.addEventListener('pointerdown', (event) => {
    // Touch fallback: tapping the bottle feeds the hatchling directly.
    const target = event.target as HTMLElement;
    if (target.dataset.testid === 'bottle' && state.babyPromptDue) {
      giveBottle(state);
      save();
      render();
    }
  });

  document.addEventListener('visibilitychange', () => {
    setPaused(state, document.hidden);
  });

  let last = performance.now();
  function frame(now: number): void {
    const delta = (now - last) / 1000;
    last = now;
    const before = state.stage;
    const tapsBefore = state.eggTapsDone;
    const promptBefore = state.babyPromptDue;
    tick(state, delta);
    if (
      state.stage !== before ||
      state.eggTapsDone !== tapsBefore ||
      state.babyPromptDue !== promptBefore
    ) {
      save();
      render();
    }
    requestAnimationFrame(frame);
  }

  render();
  requestAnimationFrame(frame);
  window.addEventListener('beforeunload', save);
}

void main();
