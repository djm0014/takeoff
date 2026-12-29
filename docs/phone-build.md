# Making a phone build (the iPhone app)

The iPhone app is the same app as the web version, wrapped so it installs like any other app (Capacitor, Dec 27).
You make a build on the Mac; I make the changes on the branch as always.

**Good news while Apple holds the developer account:** you can put the app on your own iPhone today with a plain
Apple ID, before the developer account exists. The catch: a build made that way stops opening after 7 days, so you
run it again from Xcode. TestFlight and the App Store need the developer account.

## One time: set up the Mac

1. **Xcode:** install it from the Mac App Store (a big download). Open it once and let it install its extra parts.
   When it asks which phones to support, iOS is enough.
2. **Node:** download the LTS installer from nodejs.org (a file like `node-v24….pkg` in Downloads) and double-click
   it to install. To check: in Terminal, type `node -v` and press Return; it should print a version, v22 or newer.
3. **Get the code.** Open Terminal (Applications → Utilities) and paste these lines one at a time:

   ```
   cd ~
   git clone https://github.com/djm0014/takeoff.git
   cd takeoff
   npm ci
   ```

   If the Mac asks to install "command line developer tools" for git, say Install, then run the line again.
   If git says `xcrun: error: invalid active developer path` (Dec 29, it happened here): point the Mac at Xcode with
   `sudo xcode-select --switch /Applications/Xcode.app/Contents/Developer` (your Mac password; nothing shows as you
   type), then `sudo xcodebuild -license accept`, then the clone again.

   `npm ci` ends with warnings (deprecated, vulnerabilities, install scripts, a newer npm): all fine to ignore. Don't
   run `npm audit fix --force`; it changes the app's parts.

## Every build

In Terminal:

```
cd ~/takeoff
git checkout main
git pull
npm ci
npm run ios
npm run ios:open
```

`npm run ios` builds the app and copies it into the iPhone project. `npm run ios:open` opens that project in Xcode.

## In Xcode: put it on your phone

The first time only:

1. In the list on the left, click **App** (the blue icon at the top), then the **Signing & Capabilities** tab.
2. **Team:** pick your name. If it isn't there, choose **Add an Account…** and sign in with your Apple ID. Before the
   developer account it shows as "(Personal Team)". Once the LLC's developer account is ready, pick the LLC here
   instead.
3. Plug the iPhone into the Mac and tap **Trust** on the phone.
4. On the phone: **Settings → Privacy & Security → Developer Mode** → on (the phone restarts). This switch only shows
   up after the phone has been plugged into Xcode once.

Every time:

1. At the top of the Xcode window, pick your iPhone from the list of devices.
2. Press **Run** (the ▶ button). The first build takes a few minutes.
3. The very first time, the phone may say the developer isn't trusted: **Settings → General → VPN & Device
   Management**, tap your Apple ID, **Trust**. Then open the app.

## Your jobs in the app

The app keeps its own jobs, separate from the web version in Safari. To bring them over: in the web version, ☰ →
**Back up all jobs**; then in the app, restore that backup file.

**Not working inside the app yet** (the next step on my side): saving a backup file and sharing a PDF from inside the
app. Restoring a backup should work. Tell me what else acts differently than in Safari.

## Later: TestFlight and the App Store

Once the developer account is ready: in Xcode, set the Team to the LLC, then **Product → Archive**, then **Distribute
App → App Store Connect → Upload**. The build shows up in App Store Connect after 15–30 minutes, ready to send to
TestFlight testers. Each new build needs a higher **Build** number (App target → General → Identity).

## For reference

| | |
|---|---|
| App name on the phone | DraftThat |
| Bundle id | `app.draftthat` for the store (Release, what Archive uploads; can't change once the app is set up in App Store Connect). Builds run from Xcode with ▶ are `app.draftthat.dev` (Debug), so your personal Apple ID never claims the store's id (Dec 29) |
| Phones | iPhone only for now (no iPad: the store would ask for iPad screenshots and review it there too) |
| Icon | Yours (Dec 28), in `assets/icon/`: light, dark and tinted, for each look of the iPhone's home screen |
| Project files | `capacitor.config.ts`, `ios/` (the Xcode project) |
