import { defineConfig } from '@playwright/test';

// Dedicated port so the suite never attaches to a dev server someone is
// playing on; E2E_PORT lets parallel worktree runs take their own port.
const port = process.env.E2E_PORT ?? '5273';

export default defineConfig({
  testDir: 'test/e2e',
  use: {
    // The browser must not route localhost through a proxy.
    baseURL: `http://127.0.0.1:${port}`,
    launchOptions: {
      args: ['--no-proxy-server'],
    },
  },
  webServer: {
    // --bypass-lock: the user's live demo on 5173 holds Vite's project lock.
    command: `npx vite --port ${port} --host 127.0.0.1 --strictPort --bypass-lock`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
  },
});
