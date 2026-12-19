import { defineConfig, devices } from '@playwright/test';

/**
 * Tap checks in a browser (owner, Dec 19: "spot checking and noticing bugs/errors etc is much more work than I had
 * imagined"): the tap sequences the owner found bugs with, run on every push. Chromium on an iPhone 13 screen; it
 * isn't Safari, so Safari-only behavior still needs the phone.
 */
export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: { baseURL: 'http://localhost:4318/', trace: 'off', colorScheme: 'dark' },
  // Chromium on the iPhone 13's screen (the preset alone asks for WebKit).
  projects: [{ name: 'iphone', use: { ...devices['iPhone 13'], browserName: 'chromium' } }],
  webServer: {
    command: 'npx vite build --logLevel error && npx vite preview --port 4318 --strictPort',
    url: 'http://localhost:4318/',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  },
});
