import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'test/e2e',
  use: {
    // Dedicated port so the suite never attaches to a dev server someone
    // is playing on; the browser must not route localhost through a proxy.
    baseURL: 'http://127.0.0.1:5273',
    launchOptions: {
      args: ['--no-proxy-server'],
    },
  },
  webServer: {
    command: 'npx vite --port 5273 --host 127.0.0.1 --strictPort',
    url: 'http://127.0.0.1:5273',
    reuseExistingServer: false,
  },
});
