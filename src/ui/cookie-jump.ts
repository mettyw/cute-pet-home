import { PET_SCREEN_Y, jumpCookie, tickCookieJump } from '../engine/minigame';
import { displayPetName } from '../engine/pet';
import type { Config, EngineState, PetState } from '../engine/types';
import { translate, type Language } from '../i18n';
import { renderDialogLayout } from './dialog-layout';
import { applyPetCoat } from './pet-coat';
import type { PetView } from './room';

const PET_SIZE = 16; // percent of scene width
const COOKIE_SIZE = 12; // percent of scene width
const MISS_FALL_SECONDS = 0.8;

let activeFrame: number | null = null;

function cancelActiveFrame(): void {
  if (activeFrame !== null) {
    cancelAnimationFrame(activeFrame);
    activeFrame = null;
  }
}

export function renderCookieJumpGame(
  root: HTMLElement,
  state: EngineState,
  config: Config,
  activePet: PetState,
  petView: PetView,
  onComplete: () => void,
  onLeave: () => void,
  language: Language,
): void {
  const current = state.minigame;
  if (!current || current.kind !== 'cookie-jump') return;
  const round = current;

  cancelActiveFrame();

  let finished = false;
  const { content } = renderDialogLayout(root, {
    language,
    title: translate(language, 'cookieJumpTitle'),
    leaveTestId: 'leave-minigame',
    onLeave: () => {
      finished = true;
      cancelActiveFrame();
      onLeave();
    },
  });

  const scene = document.createElement('div');
  scene.className = 'cookie-jump-scene';
  scene.dataset.testid = 'cookie-jump-scene';

  const cookies = document.createElement('div');
  cookies.className = 'cookie-jump-cookies';
  scene.appendChild(cookies);

  const pet = document.createElement('div');
  pet.className = 'cookie-jump-pet';
  pet.dataset.testid = 'cookie-jump-pet';
  pet.dataset.pet = activePet.id;
  pet.dataset.expression = 'neutral';
  pet.setAttribute('role', 'img');
  pet.setAttribute(
    'aria-label',
    displayPetName(activePet.name) || petView.displayName[language] || translate(language, 'pet'),
  );
  applyPetCoat(pet, activePet.coat, petView);
  pet.innerHTML = petView.spriteSvg;
  scene.appendChild(pet);

  content.appendChild(scene);

  let lastFrame: number | null = null;
  let missElapsed = 0;

  const jump = document.createElement('button');
  jump.className = 'cookie-jump-jump';
  jump.textContent = `🐾 ${translate(language, 'cookieJumpJump')}`;
  jump.dataset.testid = 'cookie-jump-jump';
  jump.addEventListener('click', () => {
    jumpCookie(state);
  });
  content.appendChild(jump);

  function renderFrame(): void {
    const target = round.cookies[round.targetCookieIndex];

    cookies.innerHTML = '';
    round.cookies.forEach((cookie, index) => {
      const screenY = cookie.y - round.scrollY;
      if (screenY < -COOKIE_SIZE || screenY > 100 + COOKIE_SIZE) return;
      const el = document.createElement('img');
      el.className = 'cookie-jump-cookie';
      el.dataset.testid = `cookie-jump-cookie-${index}`;
      el.src = 'assets/snack.svg';
      el.alt = '';
      el.draggable = false;
      el.style.left = `${cookie.x}%`;
      el.style.top = `${screenY}%`;
      el.style.width = `${COOKIE_SIZE}%`;
      if (index === round.targetCookieIndex) el.classList.add('target');
      cookies.appendChild(el);
    });

    // The pet sits on the catch line; during a jump it arcs toward the target.
    let petX = round.petX;
    let petY = PET_SCREEN_Y;
    if (round.jumped && target) {
      const from = round.cookies[round.targetCookieIndex - 1] ?? target;
      const p = round.jumpProgress;
      petX = from.x + (target.x - from.x) * p;
      petY = PET_SCREEN_Y - Math.sin(p * Math.PI) * 14;
    }
    if (round.missed) {
      petY = PET_SCREEN_Y + (missElapsed / MISS_FALL_SECONDS) * 70;
    }
    pet.style.left = `${petX}%`;
    pet.style.top = `${petY}%`;
    pet.style.width = `${PET_SIZE}%`;
    pet.dataset.state = round.missed ? 'missed' : round.jumped ? 'jumping' : 'idle';

    jump.disabled = round.jumped || round.missed || round.completed;
  }

  function loop(timestamp: number): void {
    activeFrame = null;
    if (finished || state.minigame !== round) {
      finished = true;
      return;
    }
    const now = timestamp / 1000;
    if (lastFrame !== null) {
      const delta = Math.min(Math.max(now - lastFrame, 0), 0.25);
      tickCookieJump(state, config, delta);
      if (round.missed) missElapsed += delta;
    }
    lastFrame = now;
    renderFrame();

    if (round.completed) {
      finished = true;
      onComplete();
      return;
    }
    if (round.missed && missElapsed >= MISS_FALL_SECONDS) {
      finished = true;
      onLeave();
      return;
    }
    activeFrame = requestAnimationFrame(loop);
  }
  activeFrame = requestAnimationFrame(loop);
}
