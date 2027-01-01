# Spec: Game overview

**Status:** current

> This document consolidates the Problem Statement, Solution, and core principles from
> the living game spec (`.scratch/kitten-game-v1/spec.md`) and all implemented feature
> specs. It is the entry point for understanding what the game is and what it is not.

## Problem Statement

A child wants a cozy browser game where they hatch and care for a cute pet, play short
games, and decorate its home. Most similar games are built around monetization: energy
timers, premium currency, ads, and social pressure. The player (an elementary-school
child) wants a game that is simply fun, safe, and theirs — with no accounts, no chat, no
purchases, and no punishment for stepping away.

## Solution

A solo, kawaii 2D browser game. The player receives a free starter egg containing a pet
chosen at random from all available pets — the kitten, capybara, reindeer, zebra, sloth, or turtle — feeds the
hatchling a few bottles, and then keeps a permanently grown pet that wanders a cozy
room. Outfits are bought for a pet in its Closet, which opens when the pet is dropped on
the always-present Wardrobe. The shop sells eggs for every priced pet for coins, including additional copies of an
animal already owned (one egg or Hatchling at a time); bought pets hatch and grow up the
same way, and every grown pet lives in the room together. Two short,
no-pressure minigames (memory and cannon) each award exactly one coin per completed round.
Coins buy stable, always-available cosmetics: pet outfits (sunglasses, shoes, hats,
scarfs — including the cute bow, cool sneakers, funny googly glasses, star and heart
sunglasses, beret and crown, striped and bow scarfs, and boots and sandals), room items
(sofa, trampoline, swing, and the 7-coin permanent Makeup Mirror) that
appear at defined center-relative placements in a Room that grows to fit them without
overlap, pet eggs, and cookies that a pet can eat. Dropping a Grown Pet on the Makeup
Mirror opens a close-up dialog that shares the Closet's close-up stage and lets the player
pick fixed-choice Coat Section colors for free; choosing a color costs no Coins, saves
immediately, and never changes the drawn base Palette or Pattern. The grown pet shows
facial expressions, occasionally develops a snack or item desire, and becomes super happy
with hearts when a desire is fulfilled. The game is available in German (default) and
English, saves automatically in the browser, collects no data, and never nags. All
gameplay numbers and content data live in one developer-maintained JSON config loaded at
startup. Every Pet also has a random, device-local Coat — an animal-appropriate drawn
Palette and Pattern plus a chosen Palette per Coat Section (Fur, Belly, Markings) that
starts equal to the drawn Palette — stored in the save; the Coat shows on its Hatchling,
its Grown Pet in the Room, its Closet and Makeup Mirror close-ups, the Pet Exchange send
chooser, and the Cookie Jump Minigame, while eggs keep their species-standard shell. The Settings dialog directly offers **Send a Pet** and **Receive a Pet** for a **Pet Exchange**: one **Grown Pet** can move to another device through a self-contained **Exchange Code** shown as a QR code encoding a game link built from the current page URL, so a normal QR scanner opens the game with the **Pet** received directly (the in-game camera can scan it too), and redeeming the **Thank-you Code** QR shown by the receiver removes the **Pet** from the sending device and awards thank-you **Coins**. Any number of **Pets** of the same **Pet Definition** can be owned together: each **Pet** has its own unique **Pet ID** and independent name, **Coat**, outfits, stage, progress, and position, the shop always lists every priced egg (even for owned animals and the starter's species), and **Pet Exchange** accepts duplicate receipts with reusable codes. A debug menu is available only with the `?debug` GET parameter.

## Core principles

- **No monetization pressure:** no decay, streaks, scarcity, caps, ads, or paid currency.
  Every mechanic that would normally extract engagement or money is deliberately excluded.
- **Active-play time only:** timers advance only while the page is visible; closing the
  game loses nothing. The egg and Baby Stage have no timers.
- **Species-agnostic engine:** game rules never branch on pet species. New pets are pure
  content (a Pet Definition plus SVG assets).
- **Config-driven content:** all gameplay numbers and content live in
  `public/config/game.json`, loaded at startup and not editable in-game.
- **Local-first persistence:** saves live in browser `localStorage`; no server, no
  accounts, no general export/import. One **Grown Pet** can move between two devices
  through a **Pet Exchange** using a self-contained **Exchange Code** (ADR-0016); the send
  QR encodes a client-built game link carrying that code, and no server stores it.

## Out of scope

- Breeding or more pet types beyond the kitten, capybara, and reindeer.
- Additional rooms and room-unlock milestones.
- General save export/import (QR code, file, or text) — the only cross-device transfer is the one-way **Pet Exchange** carrying a single **Grown Pet** via an **Exchange Code** (its send QR is a client-built game link carrying that code; server-backed share links remain out of scope).
- Accounts, cloud sync, chat, or other user-to-user features — the **Pet Exchange** is the single, deliberate device-to-device transfer and needs no server; two-way swaps are out of scope.
- Ads, in-app purchases, subscriptions, paid currency, or any monetization.
- Analytics, telemetry, or personal data collection.
- Daily caps, login streaks, timed offers, loot boxes, or any time-limited content.
- Sound design and music.
- Additional languages beyond German and English.
- Choosing a specific starting Pet for a new save or rerolling the starting Pet.
- Arbitrary **Coat** color editing, a free color wheel or hex input, new palette values or
  option lists beyond each **Pet Definition**'s existing **Palettes**, **Pattern**
  selection, reroll, or display of palette/pattern names; the **Coat**'s base **Palette**
  and **Pattern** stay a random saved look and only the fixed-choice per-section
  **Palette** picker in the **Makeup Mirror** is allowed.
- Coat inheritance or breeding, a shared global or cross-species palette pool.
