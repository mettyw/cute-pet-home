# 12: Production build includes the game's pictures and config

**What to build:** The production build currently ships a page that cannot start: none of the game's pictures and not the gameplay config are copied into the build output, so a deployed game shows an empty room and never finishes loading. Move the pictures and the gameplay config into the web dev server's public directory so every build contains them; the in-game URLs stay exactly the same.

**Blocked by:** None (can start immediately).

**Status:** ready-for-agent

- [ ] The production build output contains every picture and the gameplay config
- [ ] Opening the built app shows the room with the starter furniture and egg; the browser console shows no failed requests
- [ ] The dev server behaves exactly as before

## Comments
