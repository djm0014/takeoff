/** Build time (ISO) and commit, set in vite.config.ts. */
declare const __BUILD__: { at: string; sha: string };
/** The iPhone app's build (`npm run ios`, NATIVE=1): no service worker, the app's files are on the phone already. */
declare const __NATIVE__: boolean;
