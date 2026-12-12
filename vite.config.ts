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

export default defineConfig({
  // Relative base so the app works both at the custom domain root and at
  // djm0014.github.io/takeoff/ before the domain is pointed at it.
  base: './',
  define: { __BUILD__: buildInfo() },
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        // Plumb (owner, Dec 12: "plumb is a good name. 'like plum, with a b'").
        name: 'Plumb',
        short_name: 'Plumb',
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
