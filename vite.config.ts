import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';
import { execSync } from 'node:child_process';

/** Which build is running, shown on the jobs screen: the date it was built and the commit. */
function buildInfo(): string {
  let sha = (process.env.GITHUB_SHA ?? '').slice(0, 7);
  if (!sha) {
    try {
      sha = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    } catch {
      sha = 'local';
    }
  }
  return JSON.stringify({ at: new Date().toISOString(), sha });
}

/** The iPhone app's build (`npm run ios`): see capacitor.config.ts and docs/phone-build.md. */
const native = process.env.NATIVE === '1';

export default defineConfig({
  // Relative base so the app works both at the custom domain root and at
  // djm0014.github.io/takeoff/ before the domain is pointed at it.
  base: './',
  define: { __BUILD__: buildInfo(), __NATIVE__: JSON.stringify(native) },
  plugins: [
    VitePWA({
      // No service worker in the iPhone app: its files are on the phone, and updates come through the App Store.
      disable: native,
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        // DraftThat (owner, Dec 19–20; it was Plumb from Dec 12), the App Store name and draftthat.app.
        name: 'DraftThat',
        short_name: 'DraftThat',
        description: 'Field layout tools for bathroom remodels.',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#eceeed',
        theme_color: '#1c2321',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // The old tools under /legacy are reference copies, not part of the app.
        globIgnores: ['legacy/**'],
        navigateFallbackDenylist: [/^\/legacy\//],
      },
    }),
  ],
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
    // Some tests check the tile planner on hundreds of walls; GitHub's runner is
    // slower than a laptop, and a timed-out test blocks the deploy.
    testTimeout: 60000,
  },
});
