import { KITTEN_SCREEN_Y, jumpCookie, tickCookieJump } from '../engine/minigame';
import type { Config, EngineState } from '../engine/types';
import { translate, type Language } from '../i18n';

const KITTEN_SIZE = 16; // percent of scene width
const COOKIE_SIZE = 12; // percent of scene width
const MISS_FALL_SECONDS = 0.8;

export function renderCookieJumpGame(
  root: HTMLElement,
  state: EngineState,
  config: Config,
  onComplete: () => void,
  onLeave: () => void,
  language: Language,
): void {
  const current = state.minigame;
  if (!current || current.kind !== 'cookie-jump') return;
  const round = current;

  root.innerHTML = '';

  const wrap = document.createElement('div');
  wrap.className = 'minigame';

  const title = document.createElement('h2');
  title.textContent = translate(language, 'cookieJumpTitle');
  wrap.appendChild(title);

  const scene = document.createElement('div');
  scene.className = 'cookie-jump-scene';
  scene.dataset.testid = 'cookie-jump-scene';

  const cookies = document.createElement('div');
  cookies.className = 'cookie-jump-cookies';
  scene.appendChild(cookies);

  const kitten = document.createElement('img');
  kitten.className = 'cookie-jump-kitten';
  kitten.dataset.testid = 'cookie-jump-kitten';
  kitten.src = 'assets/kitten.svg';
  kitten.alt = '';
  kitten.draggable = false;
  scene.appendChild(kitten);

  wrap.appendChild(scene);

  const jump = document.createElement('button');
  jump.className = 'cookie-jump-jump';
  jump.textContent = `🐾 ${translate(language, 'cookieJumpJump')}`;
  jump.dataset.testid = 'cookie-jump-jump';
  jump.addEventListener('click', () => {
    jumpCookie(state, config);
  });
  wrap.appendChild(jump);

  const leave = document.createElement('button');
  leave.className = 'leave-button';
  leave.textContent = translate(language, 'backToRoom');
  leave.dataset.testid = 'leave-minigame';
  leave.addEventListener('click', onLeave);
  wrap.appendChild(leave);

  root.appendChild(wrap);

  let lastFrame: number | null = null;
  let missElapsed = 0;
  let finished = false;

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

    // Kitten sits on the catch line; during a jump it arcs toward the target.
    let kittenX = round.kittenX;
    let kittenY = KITTEN_SCREEN_Y;
    if (round.jumped && target) {
      const from = round.cookies[round.targetCookieIndex - 1] ?? target;
      const p = round.jumpProgress;
      kittenX = from.x + (target.x - from.x) * p;
      kittenY = KITTEN_SCREEN_Y - Math.sin(p * Math.PI) * 14;
    }
    if (round.missed) {
      kittenY = KITTEN_SCREEN_Y + (missElapsed / MISS_FALL_SECONDS) * 70;
    }
    kitten.style.left = `${kittenX}%`;
    kitten.style.top = `${kittenY}%`;
    kitten.style.width = `${KITTEN_SIZE}%`;
    kitten.dataset.state = round.missed ? 'missed' : round.jumped ? 'jumping' : 'idle';

    jump.disabled = round.jumped || round.missed || round.completed;
  }

  function loop(timestamp: number): void {
    if (finished) return;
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
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
