// A short, self-dismissing reward animation shown when a minigame round is
// completed: a coin pops up with sparkles and confetti around it, visibly
// communicating the awarded coin count.
export function showMinigameReward(coinCount: number): void {
  const reward = document.createElement('div');
  reward.className = 'minigame-reward';
  reward.dataset.testid = 'minigame-reward';

  const coin = document.createElement('div');
  coin.className = 'reward-coin';
  coin.textContent = coinCount === 1 ? '🪙' : `🪙 ×${coinCount}`;
  reward.appendChild(coin);

  for (let i = 0; i < 8; i++) {
    const sparkle = document.createElement('span');
    sparkle.className = `reward-sparkle reward-sparkle-${i + 1}`;
    sparkle.textContent = i % 2 === 0 ? '✨' : '⭐';
    reward.appendChild(sparkle);
  }
  for (let i = 0; i < 6; i++) {
    const confetti = document.createElement('span');
    confetti.className = `reward-confetti reward-confetti-${i + 1}`;
    reward.appendChild(confetti);
  }

  document.body.appendChild(reward);
  setTimeout(() => reward.remove(), 1600);
}

// A small celebration shown when a room prompt is completed.
export function showCelebration(): void {
  const celebration = document.createElement('div');
  celebration.className = 'celebration';
  celebration.dataset.testid = 'celebration';
  celebration.textContent = '🎉';
  document.body.appendChild(celebration);
  setTimeout(() => celebration.remove(), 2000);
}
