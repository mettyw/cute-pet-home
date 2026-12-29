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
fires at a random target. No timer, no penalty for misses.

## Cookie Jump

A timing-based minigame where the pet jumps to catch cookies. No timer, no penalty for
misses.

## Rules common to all minigames

- No timer and no penalty for misses or mismatches.
- Each completed round awards exactly one coin regardless of performance.
- Cards/shuffling/targets are randomized each round so replays stay fresh.
- The toy-hunt minigame was removed (ticket 30).
