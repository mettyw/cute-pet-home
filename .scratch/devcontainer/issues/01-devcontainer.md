# 01: Add a development container

**What to build:** Add a VS Code Dev Container configuration that provides Node.js 24 and Playwright Chromium so `npm run dev` and `npm run test:all` work inside the container, document it in the README, and verify the full suite passes inside the container.

**Blocked by:** None (can start immediately).

**Status:** done

- [x] `.devcontainer/devcontainer.json` builds from `mcr.microsoft.com/devcontainers/typescript-node:24-bookworm`, runs as the `node` user, forwards port 5173, and runs `npm ci` after creation
- [x] `.devcontainer/Dockerfile` installs Chromium and its OS dependencies using the Playwright version from `package-lock.json`
- [x] `.dockerignore` keeps host build outputs and worktrees out of the image build context
- [x] README explains opening the checkout in the container and the Git worktree requirements
- [x] Full `npm run test:all` passes inside the container
- [x] Git operations work inside the container from a linked worktree

## Comments

Implemented: `.devcontainer/devcontainer.json` and `.devcontainer/Dockerfile` (built from the repo root so Chromium matches the locked Playwright version), plus a root `.dockerignore`. README documents the Dev Container workflow and the relative-gitdir / VS Code setting needed for linked worktrees. Verified with the Dev Container CLI (`devcontainer up` and `devcontainer exec`) from a linked worktree: typecheck, unit tests, build, and Playwright end-to-end tests pass, and `git status` / `git log` work inside the container.
