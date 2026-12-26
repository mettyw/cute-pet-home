import { createEngine, setPaused, tick, toSave } from './engine/engine';
import { loadSave, persistSave } from './engine/storage';
import type { Config, EngineState } from './engine/types';
import { renderHud } from './ui/hud';
import { renderRoom } from './ui/room';

async function main(): Promise<void> {
  const config = (await fetch('config/game.json').then((r) => r.json())) as Config;
  const state: EngineState = createEngine(config, loadSave(localStorage));

  const roomRoot = document.querySelector<HTMLElement>('#room')!;
  const hudRoot = document.querySelector<HTMLElement>('#hud')!;

  function render(): void {
    renderRoom(roomRoot, state);
    renderHud(hudRoot, state);
  }

  function save(): void {
    persistSave(localStorage, toSave(state));
  }

  document.addEventListener('visibilitychange', () => {
    setPaused(state, document.hidden);
  });

  let last = performance.now();
  function frame(now: number): void {
    const delta = (now - last) / 1000;
    last = now;
    const before = state.stage;
    tick(state, delta);
    if (state.stage !== before) {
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
