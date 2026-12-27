import type { CapacitorConfig } from '@capacitor/cli';

/**
 * The iPhone app (launch plan, Dec 14: "an App Store app later by wrapping this code with Capacitor (no rewrite)").
 * The same web app, built into dist/ and copied into ios/ by `npm run ios` (see docs/phone-build.md).
 * appId is the App Store bundle id: it can't change once the app is set up in App Store Connect.
 */
const config: CapacitorConfig = {
  appId: 'app.draftthat',
  appName: 'DraftThat',
  webDir: 'dist',
  ios: {
    // The app paints under the notch and home bar itself (env(safe-area-inset-*) in the CSS).
    contentInset: 'never',
    backgroundColor: '#1c2321',
  },
};

export default config;
