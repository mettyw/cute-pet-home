# Spec: Minigames

**Status:** current

> Consolidates the minigame rules from the living game spec. Implements ADR-0005
> (minigame starter registry).

## Overview

Two short, no-pressure minigames (memory and cannon) each award exactly one coin per
completed round. A third minigame (cookie-jump) is also available. The play button starts
a random minigame from the available starters. Each completed round plays a short,
self-dismissing reward animation (coin pop with sparkles and confetti).

## Memory

4 pairs (8 cards) of pet-toy pictures, shuffled each round, no timer, no mismatch penalty.
The player flips cards to find matching pairs.

## Cannon

A ballistic target game: the player sets angle and power, sees a trajectory preview, and
fires at a random target. No timer, no penalty for misses. The scene, launcher, target,
trajectory, and projectile are rendered with cute pastel kawaii SVG art
(`public/assets/minigames/cannon-scene.svg`, `cannon-rocket.svg`, `cannon-target.svg`,
`cannon-projectile.svg`) following `docs/art-style-guide.md`; all gameplay rules,
coordinates, test ids, and hit detection are unchanged.

## Cookie Jump

A timing-based minigame where the pet jumps from cookie to cookie while the cookies
scroll upward. The next cookie moves toward a highlighted landing ring at the pet's
catch line. The Jump button stays disabled with a waiting cue until the highlighted
cookie enters the ring; then the ring and button light up and the button changes to
"Jump now!". Jumping inside the ring lands the pet on that cookie and the next one
becomes the target; letting the cookie pass the ring ends the round. Climbing the
configured number of cookies completes the round and awards one coin. There is no timer
beyond the scroll and no penalty other than the round ending on a miss.

## Rules common to all minigames

- No timer. Misses and mismatches never cost coins; only a completed round awards one
  coin, and a Cookie Jump miss simply ends that round without a coin.
- Each completed round awards exactly one coin regardless of performance.
- Cards/shuffling/targets are randomized each round so replays stay fresh.
- The toy-hunt minigame was removed (ticket 30).
