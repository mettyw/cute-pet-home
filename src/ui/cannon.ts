import { cannonTrajectory, fireCannon, setCannonAim } from '../engine/minigame';
import type { Config, EngineState } from '../engine/types';
import { translate, type Language } from '../i18n';
import { renderDialogLayout } from './dialog-layout';

export function renderCannonGame(
  root: HTMLElement,
  state: EngineState,
  config: Config,
  onAimChange: () => void,
  onFire: () => void,
  onLeave: () => void,
  language: Language,
): void {
  const current = state.minigame;
  if (!current || current.kind !== 'cannon') return;
  const round = current;

  const { content } = renderDialogLayout(root, {
    language,
    title: translate(language, 'cannonTitle'),
    leaveTestId: 'leave-minigame',
    onLeave,
  });

  const scene = document.createElement('div');
  scene.className = 'cannon-scene';
  scene.dataset.testid = 'cannon-scene';

  const target = document.createElement('img');
  target.className = 'cannon-target';
  target.dataset.testid = 'cannon-target';
  target.src = 'assets/minigames/cannon-target.svg';
  target.style.left = `${round.target.x}%`;
  target.style.top = `${round.target.y}%`;
  scene.appendChild(target);

  const cannon = document.createElement('img');
  cannon.className = 'cannon';
  cannon.dataset.testid = 'cannon-cannon';
  cannon.src = 'assets/minigames/cannon-rocket.svg';
  cannon.style.left = `${config.cannon.cannonPosition.x}%`;
  cannon.style.top = `${config.cannon.cannonPosition.y}%`;
  cannon.style.transform = `translateY(-50%) rotate(${-round.angle}deg)`;
  scene.appendChild(cannon);

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('class', 'cannon-trajectory');
  svg.setAttribute('viewBox', '0 0 100 100');
  svg.setAttribute('preserveAspectRatio', 'none');

  const preview = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  preview.setAttribute('class', 'cannon-preview');
  preview.dataset.testid = 'cannon-preview';
  svg.appendChild(preview);

  if (round.lastShot) {
    const shot = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    shot.setAttribute('class', 'cannon-shot');
    shot.dataset.testid = 'cannon-shot';
    shot.setAttribute('points', round.lastShot.path.map((p) => `${p.x},${p.y}`).join(' '));
    svg.appendChild(shot);

    const ball = document.createElement('img');
    ball.className = 'cannon-ball';
    ball.dataset.testid = 'cannon-ball';
    ball.src = 'assets/minigames/cannon-projectile.svg';
    const end = round.lastShot.path[round.lastShot.path.length - 1];
    ball.style.left = `${end.x}%`;
    ball.style.top = `${end.y}%`;
    ball.style.position = 'absolute';
    ball.style.transform = 'translate(-50%, -50%)';
    svg.appendChild(ball);
  }
  scene.appendChild(svg);

  content.appendChild(scene);

  const controls = document.createElement('div');
  controls.className = 'cannon-controls';

  const angleLabel = document.createElement('label');
  angleLabel.textContent = translate(language, 'cannonAngle');
  const angleInput = document.createElement('input');
  angleInput.type = 'range';
  angleInput.min = String(config.cannon.minAngle);
  angleInput.max = String(config.cannon.maxAngle);
  angleInput.value = String(round.angle);
  angleInput.dataset.testid = 'cannon-angle';
  angleLabel.appendChild(angleInput);
  controls.appendChild(angleLabel);

  const powerLabel = document.createElement('label');
  powerLabel.textContent = translate(language, 'cannonPower');
  const powerInput = document.createElement('input');
  powerInput.type = 'range';
  powerInput.min = String(config.cannon.minPower);
  powerInput.max = String(config.cannon.maxPower);
  powerInput.value = String(round.power);
  powerInput.dataset.testid = 'cannon-power';
  powerLabel.appendChild(powerInput);
  controls.appendChild(powerLabel);

  content.appendChild(controls);

  const fire = document.createElement('button');
  fire.className = 'cannon-fire';
  fire.textContent = `💥 ${translate(language, 'cannonFire')}`;
  fire.dataset.testid = 'cannon-fire';
  fire.disabled = round.hit;
  fire.addEventListener('click', () => {
    fireCannon(state, config);
    onFire();
  });
  content.appendChild(fire);

  function updatePreview(): void {
    const { path } = cannonTrajectory(config, round.angle, round.power);
    preview.setAttribute('points', path.map((p) => `${p.x},${p.y}`).join(' '));
  }

  angleInput.addEventListener('input', () => {
    setCannonAim(state, config, Number(angleInput.value), round.power);
    cannon.style.transform = `translateY(-50%) rotate(${-round.angle}deg)`;
    updatePreview();
    onAimChange();
  });
  powerInput.addEventListener('input', () => {
    setCannonAim(state, config, round.angle, Number(powerInput.value));
    updatePreview();
    onAimChange();
  });

  updatePreview();
}
