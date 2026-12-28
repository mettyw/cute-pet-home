import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Relative base so the built site works both at a domain root and under a
  // GitHub Pages project subpath (https://<user>.github.io/<repo>/).
  base: './',
  test: {
    include: ['test/**/*.test.ts'],
  },
});
