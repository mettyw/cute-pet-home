# Spec: Development container

**Status:** implemented

> Developer tooling only: no game behaviour changes.

## Problem Statement

Development currently depends on tools installed on the host machine: Node.js, npm, and a Playwright Chromium browser with its system libraries. A fresh machine or a new worktree needs manual setup before `npm run test:all` passes, and a broken host installation can block work.

## Solution

A VS Code Dev Container configuration in `.devcontainer/` gives every checkout a reproducible Node.js 24 environment that matches CI and can run the full verification suite, including the Playwright end-to-end tests, out of the box. The image installs Chromium with its system dependencies using the Playwright version pinned in `package-lock.json`; creating the container runs `npm ci` and forwards the Vite dev server port (5173).

Linked Git worktrees keep working inside the container: worktree metadata uses relative gitdir paths, and VS Code mounts the shared Git directory when `dev.containers.experimentalMountGitWorktreeCommonDir` is enabled.
