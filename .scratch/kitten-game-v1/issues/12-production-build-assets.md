# 12: Production build includes the game's pictures and config

**What to build:** The production build currently ships a page that cannot start: none of the game's pictures and not the gameplay config are copied into the build output, so a deployed game shows an empty room and never finishes loading. Move the pictures and the gameplay config into the web dev server's public directory so every build contains them; the in-game URLs stay exactly the same.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] The production build output contains every picture and the gameplay config
- [x] Opening the built app shows the room with the starter furniture and egg; the browser console shows no failed requests
- [x] The dev server behaves exactly as before

## Comments

- Implemented in `e15052a` (subagent fix, reviewed directly): `assets/` and `config/` moved into `public/` via `git mv`; `src/style.css` background URL updated to the absolute `/assets/room.svg` (same effective URL); e2e spec reads config from `public/config/game.json`.
- Verified by the coordinator against `vite preview`: dist contains all 17 SVGs and `config/game.json`; the built app renders the room with all 4 starter furniture items and the egg; 0 console errors, 0 failed requests. `tsc --noEmit` clean; 84 engine + 9 e2e tests pass on the dev server.
