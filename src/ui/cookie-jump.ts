import {
  PET_SCREEN_Y,
  cookieJumpHalfWindow,
  isCookieJumpInWindow,
  jumpCookie,
  tickCookieJump,
} from '../engine/minigame';
import { displayPetName } from '../engine/pet';
import type { Config, EngineState, PetState } from '../engine/types';
import { translate, type Language } from '../i18n';
import { renderDialogLayout } from './dialog-layout';
import { applyPetSprite } from './pet-coat';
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

  const ring = document.createElement('div');
  ring.className = 'cookie-jump-ring';
  ring.dataset.testid = 'cookie-jump-ring';
  ring.dataset.ready = 'false';
  ring.style.width = `${cookieJumpHalfWindow(config) * 2}%`;
  scene.appendChild(ring);

  const cookies = document.createElement('div');
  cookies.className = 'cookie-jump-cookies';
  scene.appendChild(cookies);

  const cookieEls = round.cookies.map((_, index) => {
    const el = document.createElement('img');
    el.className = 'cookie-jump-cookie';
    el.dataset.testid = `cookie-jump-cookie-${index}`;
    el.src = 'assets/snack.svg';
    el.alt = '';
    el.draggable = false;
    el.style.width = `${COOKIE_SIZE}%`;
    cookies.appendChild(el);
    return el;
  });

  const pet = document.createElement('div');
  pet.className = 'cookie-jump-pet';
  pet.dataset.testid = 'cookie-jump-pet';
  pet.dataset.pet = activePet.definitionId;
  pet.dataset.petId = activePet.id;
  pet.dataset.expression = 'neutral';
  pet.setAttribute('role', 'img');
  pet.setAttribute(
    'aria-label',
    displayPetName(activePet.name) || petView.displayName[language] || translate(language, 'pet'),
  );
  applyPetSprite(pet, activePet.coat, petView, petView.spriteSvg);
  scene.appendChild(pet);

  content.appendChild(scene);

  const hint = document.createElement('p');
  hint.className = 'cookie-jump-hint';
  hint.dataset.testid = 'cookie-jump-hint';
  hint.textContent = translate(language, 'cookieJumpHint');
  content.appendChild(hint);

  let lastFrame: number | null = null;
  let missElapsed = 0;

  const jump = document.createElement('button');
  jump.type = 'button';
  jump.className = 'cookie-jump-jump';
  jump.dataset.testid = 'cookie-jump-jump';
  jump.addEventListener('click', () => {
    if (!isCookieJumpInWindow(round, config)) return;
    jumpCookie(state);
    renderFrame();
  });
  content.appendChild(jump);

  function renderFrame(): void {
    const target = round.cookies[round.targetCookieIndex];
    const ready = isCookieJumpInWindow(round, config);

    round.cookies.forEach((cookie, index) => {
      const el = cookieEls[index];
      const screenY = cookie.y - round.scrollY;
      const visible = screenY >= -COOKIE_SIZE && screenY <= 100 + COOKIE_SIZE;
      el.style.display = visible ? '' : 'none';
      if (!visible) return;
      el.style.left = `${cookie.x}%`;
      el.style.top = `${screenY}%`;
      el.classList.toggle('target', index === round.targetCookieIndex);
    });

    const showRing = Boolean(target) && !round.missed && !round.completed;
    ring.style.display = showRing ? '' : 'none';
    if (showRing && target) {
      ring.style.left = `${target.x}%`;
      ring.style.top = `${PET_SCREEN_Y}%`;
    }
    ring.classList.toggle('ready', ready);
    ring.dataset.ready = String(ready);

    // The pet waits at the catch line; during a jump it arcs onto the target cookie.
    let petX = round.petX;
    let petY = PET_SCREEN_Y;
    if (round.missed) {
      petY = PET_SCREEN_Y + (missElapsed / MISS_FALL_SECONDS) * 70;
    } else if (round.jumped && target) {
      const p = round.jumpProgress;
      const endY = target.y - round.scrollY;
      petX = round.petX + (target.x - round.petX) * p;
      petY = PET_SCREEN_Y + (endY - PET_SCREEN_Y) * p - Math.sin(p * Math.PI) * 14;
    }
    pet.style.left = `${petX}%`;
    pet.style.top = `${petY}%`;
    pet.style.width = `${PET_SIZE}%`;
    pet.dataset.state = round.missed ? 'missed' : round.jumped ? 'jumping' : 'idle';

    jump.disabled = !ready;
    jump.dataset.ready = String(ready);
    jump.classList.toggle('ready', ready);
    if (ready) {
      jump.textContent = `🐾 ${translate(language, 'cookieJumpJumpNow')}`;
    } else if (round.jumped || round.missed || round.completed) {
      jump.textContent = `🐾 ${translate(language, 'cookieJumpJump')}`;
    } else {
      jump.textContent = `⏳ ${translate(language, 'cookieJumpWait')}`;
    }
  }

  renderFrame();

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
