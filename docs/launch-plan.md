# Launch plan: the App Store, bathrooms only (Dec 14, 2026 – Jan 10, 2027)

Owner, Dec 14: "I think a solid 4 week plan would be good to work on. that would help me stay on
track." And: "I'm wondering if I should launch with just bathrooms so it can at least be on the app
store and doing its thing while we work on kitchens."

**Goal:** a build sent to Apple for review by about **Jan 10**. The rest of January is room for
fixes if Apple sends it back, so the February goal holds with time to spare.

**Decided (Dec 14):**

- **Bathrooms only at launch.** Kitchens come after, as an update. The store version hides anything
  that says "later" or "coming soon" (Add-ons, the account row, Kitchen settings) instead of greying
  it out: Apple flags placeholders.
- **Accounts and sync come after launch,** as the first big update. No logins means a simpler review
  (no in-app account deletion, no Sign in with Apple). Backup and restore covers the gap. Sync is
  also the natural thing to charge for.
- **The store app opens Home Depot, Lowe's and Amazon** (owner, Dec 14: "we want our app to be able
  to open other apps like amazon, home depot or lowe's ... for adding parts to the user's preferred
  outlet via an existing app"). A part's store link opens that store's app when it's installed, on
  the search for the part, else Safari. A **preferred store** setting puts one tap on the parts list.
  Not possible: adding to a Home Depot or Lowe's cart from outside their apps (they don't offer it).
  Amazon can take a part straight to its cart when the part has Amazon's product number (ASIN).
  Affiliate programs (all three have one) are for after launch.
- **Free or paid:** decide in week 4. Leaning free (or a long free trial) at launch; the backlog
  says to get 5–10 remodelers on it first.

**Already in hand:** the Mac and the LLC.

**Dec 27: Apple delayed again** (owner: "apple has again delayed the account creation until december 31st. so I
don't know when that will get done"). The Apple account now opens Dec 31; the developer enrollment (and the D-U-N-S
number, if Apple asks for it) comes after. Everything below that needs the account slides with it. The work that
doesn't need it (the iPhone project, the store-version switch, icons, store links, privacy and support pages, store
text) can be done now so the first phone build is ready the day the account is. Weeks below are the original dates.

**Jan 2: enrolling.** Apple asks for a work email on the organization's domain. The LLC (**Way Better Designs LLC**)
has no website yet, so enrollment uses **draftthat.app**: the site now names the LLC, and hello@draftthat.app
forwards to the owner.
Jan 2: **enrollment submitted**, in progress with Apple.

**Jan 1: the Apple account for the LLC is open** (owner: "I've got the Apple account for the LLC now which is
good"). Next: enroll it in the Apple Developer Program ($99/year) with the D-U-N-S number, then App Store Connect and
TestFlight. The week dates below are the original ones; the order still holds.

## Solid before launch: a code quality pass (owner, Jan 1)

Owner, Jan 1: "what kind of considerations should we give to the specter of 'vibe coding' and an app that seems to
work but may have coding that isn't up to snuff for an app? ... I just want to make sure what gets built is solid."
Already in place: strict type checking, 557 unit tests and 47 tap checks on every push (nothing deploys if they
fail), the ported math checked against the old tools, one job record with versioned updates. Still to do:

- [ ] **Review pass on the data** (its own PR, no new features): saving, backup and restore, opening a shared job file,
  old jobs opening after updates, the app killed mid-save. Fix what it finds; tests for old-job upgrades and restore.
- [ ] **Shared files can't run anything:** a job file or backup from someone else is opened in the app; check that a
  crafted one can't put code on the page.
- [ ] **A big job on an older iPhone:** a full bath with 40 points and notes, checked for speed.
- [ ] **Error reporting** at launch: errors on customers' phones reported back (a small outside service; a line in
  the privacy policy).
- [ ] **Cleanup PRs now and then,** no visible change: split the largest screens (`floorPlan.ts` about 3,700 lines,
  the wall screen about 1,600) so changes stay cheap and don't break things far away.
- After launch: accounts and sync make security a real design job, planned before it's built, not after.

## The pitch, for the store page (owner, Dec 28)

In the owner's words: "I see this as a tool that can help fill a gap for the smaller businesses that can't afford
full drafting software but honestly don't even need it. but who also don't have the time to sit down and make a
drawing on paper. the only reason people make them on paper is because they can't do it quickly on a computer or a
phone. drawings help everyone communicate better by having something to look at and point to."

Draft lines from it:
- Back up every job and your settings in one file; restore it on a new phone and your defaults come with it
  (owner, Dec 29: "backups include settings. so you can load your defaults").
- The drawing that wasn't getting made: DraftThat makes it in the time it takes to measure the room.
- Not CAD on your phone. Built by a remodeler, in trade language, for people who work off a tape and a pencil.
- Something for the plumber, the electrician, the tile setter and the client to look at and point to.
- For: one- to ten-person remodeling and tile outfits, handymen moving into baths (and kitchens later), kitchen and
  bath salespeople.

Reaching people (owner, Dec 28, "all imaginary at the moment"): parts list links straight to Home Depot items; a
demo table at a store's Pro Desk if a manager allows it; affiliate programs; the free mark on PDFs.

## Week 1 · Dec 14–20 · Set up

**Owner**

- [ ] Apple Developer Program, enrolled as the LLC ($99/year). Look up or request the D-U-N-S
  number first (free from Dun & Bradstreet; can take days to two weeks). Owner, Dec 27: "my llc does have a DUNS
  number. it exists in the DUNS system. so I'll request that". **On hold** (owner, Dec 20: "I won't have an
  apple account where I'll then open a developer account until the 23rd. Apple is making me wait 5 days"): the Apple
  account opens Dec 23, then the developer enrollment; the iPhone-build steps that need it wait until then.
- [x] Install Xcode from the Mac App Store (large download).
- [x] Settle the name: **DraftThat** (owner, Dec 19–20: no USPTO results, no app by that name; a trademark
  check with an attorney before launch is still worth it).
- [x] The app's own domain: **draftthat.app** (owner, Dec 20), live with the waitlist (repository
  `djm0014/draftthat-site`, GitHub Pages; sign-ups in Tally; hello@draftthat.app forwards through ImprovMX).
- [ ] Code check list, ongoing: https://claude.ai/artifact/Vb6SvTY415zDx1rURXZpyu

**Claude**

- [x] The iPhone project (Capacitor) in the repo, one-step build script (Dec 27: Capacitor 8, `ios/`, `npm run ios`; iPhone only, bundle id `app.draftthat`).
- [x] "Make a phone build" guide for the owner (`docs/phone-build.md`, Dec 27; includes running it on your own phone with a plain Apple ID before the developer account).
- [x] App icon and splash screen at Apple's sizes (Dec 28: the owner's logo, light, dark and tinted, in `assets/icon/`).
- [ ] Store-version switch: hide the placeholders (Add-ons, account row, Kitchen settings).
- [x] **The vanity picked from pictures** (owner, Dec 29: "I think it would simplify the measurements and buttons
  to press to get a vanity to show up"), like the shower glass. What it is: vanity on the floor (toe kick), floating
  vanity ("12-15" underneath. easy to clean"; Bottom AFF, 12″ to start, can be changed), wall-mounted sink (no
  cabinet), pedestal. No console ("I don't see many console setups"). The sink, where there's a top: undermount,
  drop-in, vessel (integrated maybe). The picture decides the questions that follow. Floating and wall-mounted:
  no toe kick, the bottom dimensioned, blocking in the rough-in schedule and on Framing, the drain and supplies
  checked against the cabinet's bottom.
  Dec 30: mockup reviewed; a new **Floating vanity** object in the library from the owner's spec sheet (Wyndham
  WC-5555-36: 36″ × 22″ top 1 ½″ thick, 4″ splash; box 34″ × 21 ¾″ × 23″; sink cutout 17 ¾″ × 11 ¾″, 4 ½″ off the
  front; faucet hole on center 2 ¾″ off the back; back of the box: 4 ¾″ hanging rail at the top (blocking), open
  14 ½″ between 3 ¾″ rails (drain and supplies), drawer cut 4 ¾″ wide). Sizes 24″, 30″, 36″, 48″, 60″. Bottom and
  top AFF linked. Owner's answers (Dec 30): **set by the top height** ("nothing requires the space underneath to be a
  certain amount ... whatever is leftover after a top height is chosen"): Top AFF is the field, the space under it
  is shown, not typed. **Blocking shown as the minimum** with a note to follow the manufacturer's mounting
  instructions ("each vanity is going to be different and some situations inside the wall may require different
  mounting methods"). Pictures: side views like the drawings (the vanity: top past the front, toe kick, no
  faucet).
  Built Dec 30: pictures in the floor plan's vanity card, the vanity zone's card and the setup questions; Top AFF in
  the plan's card with "Open under it" for a floating vanity; Cabinet height (23″ to start), hanging rail and
  bottom rail in the zone; blocking (min.) and the open back in the rough-in schedule; blocking (min.) on Framing;
  checks that the drain and supplies come through the open back; library objects Floating vanity and Wall-mounted
  sink. The vanity's top now lives on the plan's vanity, so every drawing draws it at the counter height.
- [ ] **Reopen where you left off** (owner, Dec 29: "the refresh phenomenon. where you are working on a particular
  thing in the app and if it is left running in the background for some time idle, the app refreshes and goes back
  to a home screen"). iPhone shuts idle apps down for memory; work is saved, but the app starts on Home. Remember
  the last screen (job, wall, view) and reopen it on a fresh start, in viewing (not Build), within 12 hours; Home if
  that job is gone. Bookmark and app alike. After saving backups and sharing PDFs in the app.
- [ ] Fix: the next-wall arrow covers the "Lights" chip in landscape.

## Week 2 · Dec 21–27 · First build on the phone (light week, holiday)

**Owner**

- [x] First build on your own phone from Xcode (Dec 29: it opened as an app on the phone).
- [ ] Restore your jobs from a backup into it (the app and the web version keep separate storage).
- [ ] Use it on a real job; send notes.

**Claude**

- [ ] What works differently inside an app than in Safari: sharing the PDF and the backup file
  (Capacitor's share tool; **built Jan 2**, `src/lib/shareFile.ts`, waiting on the owner's phone test), screen edges at the notch, the status bar, links that open Safari.
- [ ] Store links open the Home Depot, Lowe's and Amazon apps; preferred store setting. (Dec 29, owner: "inside the
  actual app, the link to home depot and amazon open the actual store apps. that's confirmed." Lowe's not tried
  yet; the preferred store setting still to do.)
- [ ] Privacy policy and support page: **on draftthat.app** (Jan 2: `privacy.html` and `support.html` in
  `djm0014/draftthat-site`, drafts from Dec 19; the site names **Way Better Designs LLC**, the LLC, so Apple's
  enrollment ties the domain to it). Still to do: update them for the store app (backups, error reporting, Pro).

## Week 3 · Dec 28 – Jan 3 · TestFlight

**Owner**

- [ ] Set up the app in App Store Connect (name, bundle id, age rating).
- [ ] Upload the first TestFlight build; invite 3–5 remodelers.

**Claude**

- [ ] Fix what testers find.
- [ ] Terms of use; the "reminders, not a code review" line in the app (My numbers, drawings notes page).
- [ ] **Your rules, not code** (owner, Jan 1): reword the plan checks and Bath settings → My numbers as your own
  rules ("Your rules. DraftThat doesn't check code; confirm with your local inspector."); the starter numbers labeled
  a starting point, each editable or off.
- [ ] Draft the store description and keywords; screenshots of the main screens.
- [ ] **DraftThat Pro** (owner, Dec 28): Apple's in-app subscription with a free trial (RevenueCat or StoreKit
  directly), no accounts needed; the free mark on PDFs and prints; one job of your own free (the sample doesn't
  count). Testers on TestFlight never pay.
- [ ] **Sample job on first open** (owner, Dec 28): a finished "Sample bath" on Home (plan, fixtures, walls, MEP
  points, a set of drawings) so people see what the app makes before measuring anything, and Apple's reviewer
  sees the drawings without measuring a room. Can be deleted like any job.
- [ ] **First-time tips** (owner, Dec 28): one line the first time, gone once used (e.g. "Tap + to add a door, tub or
  toilet" on the first empty plan). A handful, on the floor plan and the walls. No tutorial slideshow.

## Week 4 · Jan 4–10 · Ready for the store

**Owner**

- [ ] Tester feedback: ready or not.
- [ ] Free or paid. **Plan (owner, Dec 28):** free to try, pay to deliver. Free: the sample job and one job of
  your own, every drawing on screen, PDFs marked "Made with DraftThat (free)". DraftThat Pro, a subscription with a
  free trial: clean PDFs and prints, unlimited jobs; sync, sharing, kitchens and more join Pro later. Price to pick
  (Dec 28 look around: single-person drawing apps mostly $10–$20 a month or $60–$130 a year).
- [ ] Submit for review.

**Claude**

- [ ] Last fixes and a final pass on every screen; release checklist.
- [ ] The starter rules: about 20 common numbers and rules of thumb from the code check list, labeled a starting
  point, not code (owner, Jan 1: the list is the starter set's source, no longer kept current).

## After launch, in order

1. Whatever Apple sends back.
2. Accounts and sync (Milestone 8): jobs on every device, the real fix for lost jobs.
3. **Your own rules** (owner, Jan 1): checklist items tied to a fixture or a stage, checked off like the punch list;
   then shared company rule sets (needs sync; Pro).
4. Kitchens.
5. Store affiliate programs; automatic builds (Xcode Cloud) or live updates (e.g. Capgo).

## How a release works (for reference)

Work stays the same: Claude develops on the branch, a PR, the owner merges, the web version deploys
to djm0014.github.io/takeoff. A phone build is made on the Mac: pull, run the build script, open
Xcode, Run (own phone) or Archive → Upload (TestFlight, about 15–30 minutes to process). Every change
needs a new build to reach installed apps; TestFlight builds weekly or after a batch of fixes. A
store release goes through Apple's review (usually about a day).
