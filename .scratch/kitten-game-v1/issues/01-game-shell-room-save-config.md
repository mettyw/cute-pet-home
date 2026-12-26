# 01: Game shell: room, save, config

**What to build:** The game opens in a browser to a cozy Room with its starter furniture (bed, rug, window, toy) already in place, shown portrait-first on a phone and wider on desktop. A brand-new save starts with the free Starter Egg visible and one Coin. All gameplay numbers come from the developer JSON config loaded at startup. Progress saves automatically to the browser and is restored on reload.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] A fresh visit shows the Room with starter furniture and the Starter Egg, without any account or setup
- [ ] The layout works portrait-first on a phone and wider on desktop, touch and mouse
- [ ] The developer JSON config loads at startup and supplies the values the shell uses (starting coins, starter furniture, egg presence)
- [ ] Progress auto-saves to browser local storage and is restored after reload
- [ ] The core state engine exists as a headless module and the shell renders from it (engine tests cover save/restore round-trip and config-driven values)
- [ ] No analytics, network calls, or personal data collection
