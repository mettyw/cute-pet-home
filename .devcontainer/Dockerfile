FROM mcr.microsoft.com/devcontainers/typescript-node:24-bookworm

# Install the Chromium build Playwright uses for end-to-end tests, matching the
# version pinned in package-lock.json, plus the system libraries it needs.
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
COPY package.json package-lock.json /tmp/playwright/
RUN cd /tmp/playwright \
    && npm ci --ignore-scripts --cache /tmp/npm-cache \
    && ./node_modules/.bin/playwright install --with-deps chromium \
    && rm -rf /tmp/playwright /tmp/npm-cache \
    && chmod -R a+rX /ms-playwright
