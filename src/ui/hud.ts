import type { EngineState } from '../engine/types';

export function renderHud(
  root: HTMLElement,
  state: EngineState,
): void {
  root.innerHTML = '';

  const coins = document.createElement('div');
  coins.className = 'coins';
  coins.textContent = `🪙 ${state.coins}`;
  root.appendChild(coins);
}
